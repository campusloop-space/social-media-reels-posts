"""Compile a story (reels/<reel>/story.txt) into reels/<reel>/script.json.

usage: python timeline.py <reel dir> [--voice <dir with L00.wav ...>]

Without --voice the line lengths are estimated, which is enough for layout stills.
With `style: talk` in the header people act out their lines: see talk.py.
One shot per line:   set.light | camera | cast | extras | words
"." repeats the previous set or cast. See stories/README.md for the full syntax.
"""
import json
import os
import re
import sys

import soundfile as sf

import talk
from mouth import shapes

BPM = {"eerie": 78, "phonk": 130, "lofi": 84, "trap": 140, "funny": 116, "romance": 76, "epic": 92, "desi": 100}
VOICES = {
    "vo": ("am_puck", 1.12), "me": ("am_puck", 1.1), "caped": ("am_puck", 1.1), "pal": ("am_fenrir", 1.12), "her": ("af_heart", 1.08), "her2": ("af_bella", 1.08), "topper": ("am_eric", 1.1),
    "senior": ("am_michael", 1.06), "fresher": ("am_liam", 1.12), "sis": ("af_sarah", 1.1), "prof": ("bm_george", 1.05), "guard": ("bm_lewis", 1.0), "cook": ("am_onyx", 1.05), "hr": ("bf_emma", 1.08),
    "hr2": ("bm_daniel", 1.05), "twin": ("am_echo", 1.0), "old": ("am_michael", 0.98), "gamer": ("am_liam", 1.15), "thali": ("am_onyx", 1.1), "owl": ("af_bella", 1.1), "jugaad": ("am_fenrir", 1.18), "deadline": ("am_adam", 0.98),
    "dev": ("am_michael", 1.0), "mom": ("hf_alpha", 1.0), "papa": ("hm_omega", 0.98), "proxy": ("am_echo", 0.92), "giant": ("am_adam", 1.0), "hi_m": ("hm_omega", 0.98), "hi_f": ("hf_alpha", 0.98),
}
SEMITONES = {"giant": -3, "deadline": -3, "proxy": -2, "guard": -1}
TEXT_KEYS = {"board", "sign", "menu", "led"}
CAST = re.compile(r"^(\+?[^@]+)@([^:~^#*]+)((?::[a-z0-9_]+)*)(?:~([\w.,-]+))?(?:\^(-?\d+))?(?:#(\w+))?(?:\*([\d.]+))?$")
FX_SOUND = {"drop": ("boom", 0.9), "boom": ("boom", 0.8), "crack": ("boom", 1.0), "glitch": ("buzz", 0.35), "flash": ("click", 0.6)}
TAIL = 0.9
END_CARD = 2.6      # an episode of a series ends on a still picture with the name of the next one
GAP = 0.09
INTERRUPT = 0.42   # how far a line that starts with ^ moves up: the voices overlap by about 0.17 s
FRAME = 1 / 30
AMBIENCE = 2.6     # level of the room tone under a conversation


def fail(message):
    sys.exit("story error: " + message)


def parse_cast(token):
    m = CAST.match(token)
    if not m:
        fail(f"bad cast entry {token!r}")
    who, where, acting, look, yaw, hat, scale = m.groups()
    start, _, end = where.partition(">")
    acting = [a for a in acting.split(":") if a]
    entry = {"who": who.replace("_", " "), "from": start}
    if who.startswith("+"):
        entry["giant"] = who[1:].replace("_", " ")
    if end:
        entry["to"] = end
    if acting:
        entry["pose"] = acting[0]
    if len(acting) > 1:
        entry["face"] = acting[1]
    if entry.get("pose") == "_":
        del entry["pose"]
    for key, value in (("look", look), ("hat", hat), ("yaw", yaw and int(yaw)), ("scale", scale and float(scale))):
        if value is not None:
            entry[key] = value
    return entry


def parse_cam(text):
    if text[:3] in ("at:", "go:"):
        spec, *moves = text[3:].split()
        path, _, fov = spec.partition(":")
        return {"type": text[:2], "a": path, "fov": float(fov or 44), "moves": moves}
    kind, *rest = text.split()
    cam = {"type": kind, "moves": []}
    for token in rest:
        if re.fullmatch(r"-?\d+", token):
            cam["ang"] = int(token)
        elif re.fullmatch(r"x\d*\.\d+", token):
            cam["dist"] = float(token[1:])
        elif token in {"in", "out", "orbit", "orbitL", "rise", "fall", "tilt", "up", "hand", "whip", "snap", "dutch"}:
            cam["moves"].append(token)
        else:
            cam["b" if "a" in cam else "a"] = token.replace("_", " ")
    return cam


def parse_extras(text):
    out = {"fx": [], "props": [], "texts": {}, "sfx": []}
    for token in filter(None, (t.strip() for t in text.strip("- ").split(";"))):
        key, _, value = token.partition("=")
        head, _, place0 = key.partition("@")
        if key == "fx":
            out["fx"] = value.split(",")
        elif key == "sfx":
            out["sfx"] = value.split(",")
        elif key in TEXT_KEYS:
            out["texts"]["board" if key == "board" else key] = value
        elif key in {"big", "tag", "hold", "bigat", "dark", "bigk"}:
            out[key] = value if key in ("big", "tag") else float(value)
        elif key == "wire":
            out["wire"] = value.split(",")
        else:
            arg, _, place = value.rpartition("@") if "=" in token else ("", "", place0)
            m = re.fullmatch(r"([^*!]*)(?:\*([\d.]+))?(!?)", place)
            if not m:
                fail(f"bad prop {token!r}")
            prop = {"kind": head, "arg": "" if arg == "x" else arg, "at": m[1]}
            if m[2]:
                prop["scale"] = float(m[2])
            if m[3]:
                prop["show"] = True
            out["props"].append(prop)
    return out


def clean(words):
    return re.sub(r"\s+", " ", words.replace("*", "")).strip()


def weight(word):
    return len(re.sub(r"[^\w]", "", word)) + 1.2 + (3.2 if re.search(r"[.?!…]$", word) else 1.8 if re.search(r"[,:;—]$", word) else 0)


def chunk(text, at, secs, size=15):
    """Split a line into short captions, timed by word length."""
    words, star = [], False
    for raw in text.split():
        star = star or raw.startswith("*")
        words.append((raw.replace("*", ""), star))
        if raw.rstrip(".,?!…:;").endswith("*") and len(raw) > 1:
            star = False
    total = sum(weight(w) for w, _ in words) or 1
    out, now, group = [], at, []
    for i, (word, star) in enumerate(words):
        group.append((word, star, now))
        now += secs * weight(word) / total
        nxt = words[i + 1] if i + 1 < len(words) else None
        length = len(" ".join(w for w, _, _ in group))
        if not nxt or re.search(r"[.?!,…:;]$", word) or length + 1 + len(nxt[0]) > size or len(group) == 3 or (nxt[1] != star):
            out.append({"at": round(group[0][2], 3), "until": round(now, 3), "text": " ".join(w for w, _, _ in group), "star": group[0][1]})
            group = []
    out[-1]["until"] = round(at + secs + 0.12, 3)
    return out


def series_header(name):
    """The shared header of a series, from stories/series/<name>.txt."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "stories", "series", name + ".txt")
    with open(path, encoding="utf-8") as f:
        return dict(re.findall(r"^(\w+):\s*(.*)$", f.read(), re.M))


def read_story(path):
    with open(path, encoding="utf-8") as f:
        head, _, body = f.read().partition("\n---\n")
    meta, key = {}, None
    for line in head.splitlines():
        m = re.match(r"^(\w+):\s?(.*)$", line)
        if m and not line.startswith(" "):
            key = m[1]
            meta[key] = m[2]
        elif key:
            meta[key] += "\n" + line.strip()
    if "series" in meta:  # what all episodes share; the episode's own header wins
        meta = {**series_header(meta["series"]), **{k: v for k, v in meta.items() if k != "series"}}
    return meta, [l for l in body.splitlines() if l.strip() and not l.startswith("//")]


def people_of(rows):
    """Everybody who is on screen at some point, so that they can also be heard from outside the picture."""
    casts = [row.split("|")[2].split() for row in rows if row.count("|") == 4]
    return {parse_cast(token)["who"] for cast in casts for token in cast if token not in {"-", "."}}


def speaker_of(words, voices, people):
    """("pal", "Bro, stop.") for `pal: Bro, stop.`; lines without a name belong to the narrator."""
    spoken = re.match(r"^(\+?[\w%?]+):\s+(.*)$", words)
    known = spoken and (spoken[1] in voices or spoken[1].startswith("+") or spoken[1].replace("_", " ") in people)
    return (spoken[1], spoken[2]) if known else ("vo", words)


def voice_of(who, text, voices):
    """The voice that reads this line. Devanagari needs a Hindi voice."""
    speaker = "giant" if who.startswith("+") else who
    if re.search(r"[\u0900-\u097f]", text):
        speaker = "hi_f" if speaker in {"her", "her2", "sis", "hr", "owl", "mom"} else "hi_m"
    return speaker if speaker in voices else "vo"


def voice_entry(speaker, voices):
    name, speed = voices[speaker]
    lang = {"b": "en-gb", "h": "hi" if speaker.startswith("hi_") else "en-us"}.get(name[0], "en-us")
    return {"voice": name, "speed": speed, "semitones": SEMITONES.get(speaker, 0), "giant": speaker in ("giant", "deadline"), "lang": lang}


def pairs(text):
    return dict(p.split("=", 1) for p in (text or "").split())


class Reel:
    """Collects lines, captions and sounds while the shots are laid out one after the other."""

    def __init__(self, meta, voice_dir, people=()):
        self.voice_dir, self.talk, self.people = voice_dir, meta.get("style") == "talk", people
        self.phone = set(meta.get("phone", "").split())
        self.voices = dict(VOICES)
        for who, spec in pairs(meta.get("voices")).items():
            name, _, speed = spec.partition("/")
            self.voices[who] = (name, float(speed or 1.1))
        self.lines, self.captions, self.sounds, self.used = [], [], [], {}

    def say(self, words, entry, now):
        """Place one spoken line (or a pause) at `now` and return when it is over."""
        who, text = speaker_of(words, self.voices, self.people)
        pause = re.fullmatch(r"\[([\d.]+)\]", text)
        if pause or not text:
            return now + (float(pause[1]) if pause else 1.2)
        style = re.match(r"^(\^?)(?:\{([\d.]+)\}\s*)?(.*)$", text)
        speed, text = style[2] and float(style[2]), style[3]
        if style[1]:
            now = max(entry["at"], now - INTERRUPT)
        speaker = voice_of(who, text, self.voices)
        self.used[speaker] = voice_entry(speaker, self.voices)
        line_id, plain = f"L{len(self.lines):02d}", clean(text)
        wav = self.voice_dir and os.path.join(self.voice_dir, line_id + ".wav")
        secs = sf.info(wav).duration if wav else 0.35 + len(plain) * 0.058
        at = now + 0.06
        line = {"id": line_id, "who": speaker, "text": plain, "at": round(at, 3), "max": round(secs, 3)}
        if speed:
            line["speed"] = round(self.voices[speaker][1] * speed, 3)
        if who in self.phone and not any(c["who"] == who for c in entry["cast"]):
            line["phone"] = True
        self.lines.append(line)
        captions = chunk(text, at, secs - 0.1)
        if style[1]:  # the words of whoever interrupts replace the ones on screen
            self.captions = [{**c, "until": min(c["until"], round(at, 3))} for c in self.captions if c["at"] < at]
        if "nocap" not in entry["fx"]:
            self.captions += [{**c, "who": who} for c in captions]
        if who != "vo":
            entry["speaks"].append({"who": who.replace("_", " "), "at": round(at, 3), "until": round(at + secs - 0.1, 3), "mouth": shapes(wav) if wav else talk.guess_mouth(secs), "beats": talk.beats(captions), "stress": [c["at"] for c in captions if c["star"]]})
        return at + secs + GAP

    def sound_of(self, entry, start):
        """Sounds that belong to picture effects, camera moves and the shot's own sfx list."""
        def add(name, at=start, **more):
            self.sounds.append({"fx": name, "at": round(at, 3), **more})
        for f in entry["fx"]:
            if f in FX_SOUND:
                add(FX_SOUND[f][0], gain=FX_SOUND[f][1])
        if {"whip", "snap"} & set(entry["cam"]["moves"]):
            add("whoosh", gain=0.5)
        if "big" in entry:
            add("pop", start + entry.get("bigAt", 0.05) + 0.1, gain=0.45)
        if "tag" in entry:
            add("pop", start + 0.2, gain=0.3)
        if "rain" in entry["fx"]:
            add("rain", secs=round(entry["end"] - start, 3), gain=0.5)
        for s in entry.pop("sfx"):
            name, _, off = s.partition("+")
            add(name, start + float(off or 0), gain=0.8)


def compile_story(folder, voice_dir=None):
    meta, rows = read_story(os.path.join(folder, "story.txt"))
    mood, reel = meta["mood"], Reel(meta, voice_dir, people_of(rows))
    step = FRAME if reel.talk else 30 / BPM[mood]  # a conversation follows the voices, everything else the beat
    shots, now, prev_set, cast_text = [], 0.0, None, ""
    for n, row in enumerate(rows):
        parts = [p.strip() for p in row.split("|")]
        if len(parts) != 5:
            fail(f"{folder}: shot {n + 1} has {len(parts)} fields, expected 5: {row[:80]}")
        where, cam, cast, extras, words = parts
        prev_set = prev_set if where == "." else where.split(".")
        cast_text = cast_text if cast == "." else cast
        start = now
        entry = {"at": round(start, 3), "set": prev_set[0], "light": prev_set[1], "cam": parse_cam(cam), "cast": [parse_cast(c) for c in cast_text.split() if c != "-"], **parse_extras(extras), "speaks": []}
        if n == 0:
            entry.pop("big", None)  # the hook label owns the first shot
        for segment in words.split(" // "):
            now = reel.say(segment.strip(), entry, now)
        now = max(now + entry.pop("hold", 0), start + 0.5)
        now = -(-now // step) * step if now % step > (0.001 if reel.talk else 0.03) else now
        entry["end"] = round(now, 3)
        if "bigat" in entry:
            entry["bigAt"] = entry.pop("bigat")
        reel.sound_of(entry, start)
        if not entry["texts"]:
            del entry["texts"]
        shots.append(entry)
    card = {}
    if "next" in meta:
        card = {"series": meta["series"], "episode": meta["episode"], "next": meta["next"], "endAt": round(shots[-1]["end"] + 0.15, 3)}
        reel.sounds.append({"fx": "boom", "at": card["endAt"], "gain": 0.9})
    shots[-1]["end"] = round(shots[-1]["end"] + (END_CARD if card else TAIL), 3)
    total = shots[-1]["end"]
    for s in reel.sounds:
        if s["fx"] == "rain" and s["at"] >= shots[-1]["at"] - 0.01:
            s["secs"] = round(total - s["at"], 3)
    sounds = [s for s in reel.sounds if s["at"] < total - 0.05]
    if "amb" in meta:
        sounds.append({"fx": "amb_" + meta["amb"], "at": 0, "secs": total, "gain": AMBIENCE})
    cover = next((s for s in shots if "cover" in s["fx"]), shots[0])
    return {
        "slug": meta["slug"], "title": meta["title"], "story": True, "talk": reel.talk, "track": meta.get("track", ""), "fps": 30, "duration": total, "mood": mood, "bpm": BPM[mood], "hook": meta.get("hook", ""), "hookFor": round(min(shots[0]["end"], 3.2), 2), "font": "Cinzel" if mood == "epic" and "series" not in meta else "Baloo 2",
        "names": {k: v.replace("_", " ") for k, v in pairs(meta.get("names")).items()}, "overlay": meta.get("overlay", ""), "music": float(meta.get("music", 1)),
        "coverAt": round(cover["at"] + (cover["end"] - cover["at"]) * 0.55, 2), "drops": [s["at"] for s in shots if "drop" in s["fx"]], "voices": reel.used, **card, "lines": reel.lines, "words": reel.captions, "fx": sounds, "shots": shots,
    }


if __name__ == "__main__":
    folder = sys.argv[1]
    script = compile_story(folder, sys.argv[sys.argv.index("--voice") + 1] if "--voice" in sys.argv else None)
    with open(os.path.join(folder, "script.json"), "w", encoding="utf-8") as f:
        json.dump(script, f, ensure_ascii=False, indent=1)
    print(script["slug"], f"{script['duration']:.1f}s", len(script["shots"]), "shots", sum(len(l["text"].split()) for l in script["lines"]), "words")
