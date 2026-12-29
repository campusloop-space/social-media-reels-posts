"""Compile a story (reels/<reel>/story.txt) into reels/<reel>/script.json.

usage: python timeline.py <reel dir> [--voice <dir with L00.wav ...>]

Without --voice the line lengths are estimated, which is enough for layout stills.
One shot per line:   set.light | camera | cast | extras | words
"." repeats the previous set or cast. See stories/README.md for the full syntax.
"""
import json
import os
import re
import sys

import soundfile as sf

BPM = {"eerie": 78, "phonk": 130, "lofi": 84, "trap": 140, "funny": 116, "romance": 76, "epic": 92, "desi": 100}
VOICES = {
    "vo": ("am_puck", 1.12), "me": ("am_puck", 1.1), "caped": ("am_puck", 1.1), "pal": ("am_fenrir", 1.12), "her": ("af_heart", 1.08), "her2": ("af_bella", 1.08), "topper": ("am_eric", 1.1),
    "senior": ("am_michael", 1.06), "fresher": ("am_liam", 1.12), "sis": ("af_sarah", 1.1), "prof": ("bm_george", 1.05), "guard": ("bm_lewis", 1.0), "cook": ("am_onyx", 1.05), "hr": ("bf_emma", 1.08),
    "hr2": ("bm_daniel", 1.05), "twin": ("am_echo", 1.0), "old": ("am_michael", 0.98), "gamer": ("am_liam", 1.15), "thali": ("am_onyx", 1.1), "owl": ("af_bella", 1.1), "jugaad": ("am_fenrir", 1.18), "deadline": ("am_adam", 0.98),
    "proxy": ("am_echo", 0.92), "giant": ("am_adam", 1.0), "hi_m": ("hm_omega", 0.98), "hi_f": ("hf_alpha", 0.98),
}
SEMITONES = {"giant": -3, "deadline": -3, "proxy": -2, "guard": -1}
TEXT_KEYS = {"board", "sign", "menu", "led"}
CAST = re.compile(r"^(\+?[^@]+)@([^:~^#*]+)((?::[a-z0-9]+)*)(?:~([\w.,-]+))?(?:\^(-?\d+))?(?:#(\w+))?(?:\*([\d.]+))?$")
FX_SOUND = {"drop": ("boom", 0.9), "boom": ("boom", 0.8), "crack": ("boom", 1.0), "glitch": ("buzz", 0.35), "flash": ("click", 0.6)}
TAIL = 0.9
GAP = 0.09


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
    if text.startswith("at:"):
        spec, *moves = text[3:].split()
        path, _, fov = spec.partition(":")
        return {"type": "at", "a": path, "fov": float(fov or 44), "moves": moves}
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
        elif key in {"big", "hold", "bigat", "dark", "bigk"}:
            out[key] = value if key == "big" else float(value)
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
    return meta, [l for l in body.splitlines() if l.strip() and not l.startswith("//")]


def compile_story(folder, voice_dir=None):
    meta, rows = read_story(os.path.join(folder, "story.txt"))
    mood, step = meta["mood"], 30 / BPM[meta["mood"]]
    voices = dict(VOICES)
    for pair in filter(None, meta.get("voices", "").split()):
        who, _, spec = pair.partition("=")
        name, _, speed = spec.partition("/")
        voices[who] = (name, float(speed or 1.1))
    shots, lines, captions, sounds, used, now = [], [], [], [], {}, 0.0
    prev_set, prev_cast, cast_text = None, [], ""
    for n, row in enumerate(rows):
        parts = [p.strip() for p in row.split("|")]
        if len(parts) != 5:
            fail(f"{folder}: shot {n + 1} has {len(parts)} fields, expected 5: {row[:80]}")
        where, cam, cast, extras, words = parts
        prev_set = prev_set if where == "." else where.split(".")
        if cast != ".":
            cast_text = cast
        entry = {"set": prev_set[0], "light": prev_set[1], "cam": parse_cam(cam), "cast": [parse_cast(c) for c in cast_text.split() if c != "-"], **parse_extras(extras)}
        if n == 0:
            entry.pop("big", None)  # the hook label owns the first shot
        start, begin = now, now
        spoken = re.match(r"^(\+?[\w%?]+):\s+(.*)$", words)
        who, text = (spoken[1], spoken[2]) if spoken and (spoken[1] in voices or spoken[1].startswith("+") or any(c["who"] == spoken[1].replace("_", " ") for c in entry["cast"])) else ("vo", words)
        pause = re.fullmatch(r"\[([\d.]+)\]", text)
        if pause or not text:
            now += float(pause[1]) if pause else 1.2
        else:
            hindi, silent_caption = bool(re.search(r"[\u0900-\u097f]", text)), "nocap" in entry["fx"]
            speaker = "giant" if who.startswith("+") else who
            if hindi:
                speaker = "hi_f" if speaker in {"her", "her2", "sis", "hr", "owl"} else "hi_m"
            speaker = speaker if speaker in voices else "vo"
            used[speaker] = {"voice": voices[speaker][0], "speed": voices[speaker][1], "semitones": SEMITONES.get(speaker, 0), "giant": speaker in ("giant", "deadline"), "lang": "hi" if voices[speaker][0][0] == "h" else "en-gb" if voices[speaker][0][0] == "b" else "en-us"}
            line_id, plain = f"L{len(lines):02d}", clean(text)
            secs = sf.info(os.path.join(voice_dir, line_id + ".wav")).duration if voice_dir else 0.35 + len(plain) * 0.058
            lead = entry.pop("lead", 0.06)
            lines.append({"id": line_id, "who": speaker, "text": plain, "at": round(now + lead, 3), "max": round(secs, 3)})
            caps = chunk(text, now + lead, secs - 0.1)
            if not silent_caption:
                captions += caps
            if who != "vo":
                entry["speak"] = {"who": who.replace("_", " "), "spans": [[c["at"], c["until"] - 0.03] for c in caps]}
            now += lead + secs + GAP
        now += entry.pop("hold", 0)
        now = max(now, start + 0.5)
        now = -(-now // step) * step if now % step > 0.03 else now
        entry.update(at=round(start, 3), end=round(now, 3))
        if "bigat" in entry:
            entry["bigAt"] = entry.pop("bigat")
        for f in entry["fx"]:
            if f in FX_SOUND:
                sounds.append({"fx": FX_SOUND[f][0], "at": round(begin, 3), "gain": FX_SOUND[f][1]})
        if "whip" in entry["cam"]["moves"] or "snap" in entry["cam"]["moves"]:
            sounds.append({"fx": "whoosh", "at": round(begin, 3), "gain": 0.5})
        if "big" in entry:
            sounds.append({"fx": "pop", "at": round(begin + entry.get("bigAt", 0.05) + 0.1, 3), "gain": 0.45})
        if "rain" in entry["fx"]:
            sounds.append({"fx": "rain", "at": round(begin, 3), "secs": round(now - start, 3), "gain": 0.5})
        for s in entry.pop("sfx"):
            name, _, off = s.partition("+")
            sounds.append({"fx": name, "at": round(begin + float(off or 0), 3), "gain": 0.8})
        if not entry["texts"]:
            del entry["texts"]
        shots.append(entry)
    shots[-1]["end"] = round(shots[-1]["end"] + TAIL, 3)
    total = shots[-1]["end"]
    for s in sounds:
        if s["fx"] == "rain" and s["at"] >= shots[-1]["at"] - 0.01:
            s["secs"] = round(total - s["at"], 3)
    sounds = [s for s in sounds if s["at"] < total - 0.05]
    cover = next((s for s in shots if "cover" in s["fx"]), shots[0])
    return {
        "slug": meta["slug"], "title": meta["title"], "story": True, "fps": 30, "duration": total, "mood": mood, "bpm": BPM[mood], "hook": meta.get("hook", ""), "hookFor": round(min(shots[0]["end"], 3.2), 2), "font": "Cinzel" if mood in ("epic",) else "Baloo 2",
        "coverAt": round(cover["at"] + (cover["end"] - cover["at"]) * 0.55, 2), "drops": [s["at"] for s in shots if "drop" in s["fx"]], "voices": used, "lines": lines, "words": captions, "fx": sounds, "shots": shots,
    }


if __name__ == "__main__":
    folder = sys.argv[1]
    script = compile_story(folder, sys.argv[sys.argv.index("--voice") + 1] if "--voice" in sys.argv else None)
    with open(os.path.join(folder, "script.json"), "w", encoding="utf-8") as f:
        json.dump(script, f, ensure_ascii=False, indent=1)
    print(script["slug"], f"{script['duration']:.1f}s", len(script["shots"]), "shots", sum(len(l["text"].split()) for l in script["lines"]), "words")
