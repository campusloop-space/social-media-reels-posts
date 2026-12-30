"""Turn the episode scripts in series/<name>/eNN.json into reel folders: script.json, caption.txt and shots.md.

usage: python series/build.py [name] [--again]

A folder that exists is left alone, because the clock, the effects and the picture were added to it. --again rewrites the
spoken lines, the cover and the caption of such a folder and keeps the rest.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REELS = HERE.parent / "reels"
EARLY = False  # True as soon as campusloop.space shows the next episode a day early: only then may a caption promise it

SERIES = {
    "daksha": {"tags": "#daksha #animatedseries #collegelife #storytime #lovestory", "mark": "dk", "badge": "DAKSHA", "fps": 24, "language": "text", "voices": {
        "n": {"ref": "am_michael.wav", "act": 0.45, "semitones": -0.3}, "prince": {"ref": "am_michael.wav", "act": 0.55, "semitones": 0.6},
        "parrot": {"ref": "af_heart.wav", "act": 0.35, "semitones": 1.8}, "daksha": {"ref": "af_heart.wav", "act": 0.45, "semitones": 0},
        "zyn": {"ref": "af_heart.wav", "act": 0.25, "semitones": -0.8}, "meera": {"ref": "af_bella.wav", "act": 0.6, "semitones": 0.4},
        "uncle": {"ref": "bm_george.wav", "act": 0.4, "semitones": -1}, "veer": {"ref": "am_fenrir.wav", "act": 0.6, "semitones": 0},
        "scout": {"ref": "am_onyx.wav", "act": 0.3, "semitones": -2, "giant": True}, "chronos": {"ref": "am_onyx.wav", "act": 0.35, "semitones": -3, "giant": True}}},
    "seventy-five": {"tags": "#seventyfive #attendance #collegelife #btechlife #lovestory", "mark": "sf", "badge": "SEVENTY-FIVE", "fps": 30, "language": "say", "voices": {}},
}
WILD = re.compile(r"shout|angry|loud|excited|panic|furious|scream|bright|laugh", re.I)
STILL = re.compile(r"flat|quiet|calm|whisper|soft|low|plain|dry|cold|empty", re.I)


def slug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower().replace("'", "")).strip("-")


def two_rows(cover):
    """Break the cover words into two rows of about the same length; captions.js breaks at the slash."""
    words = cover.split()
    if len(words) < 3:
        return cover
    best = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:]))))
    return " ".join(words[:best]) + "/" + " ".join(words[best:])


def spoken(line, voices):
    act = voices.get(line["who"], {}).get("act", 0.5)
    feel = line.get("feel", "")
    if WILD.search(feel):
        act = min(0.8, act + 0.15)
    elif STILL.search(feel):
        act = max(0.25, act - 0.1)
    kept = {k: line[k] for k in ("id", "who", "text", "gap", "say", "voice", "phone") if k in line}
    # The stop goes inside the star, so that a caption never ends in a white dot behind a yellow word.
    kept["text"] = re.sub(r"\*([^*]+)\*([.,!?…]+)", r"*\1\2*", kept["text"])
    return {**kept, "act": round(act, 2)}


def caption(text):
    if EARLY:
        return text
    return re.sub(r"\. (?=[^.\n]*\bday early\b)[^\n]*", ". Follow @campusloop.space for the next one.", text)


def build(name, again):
    spec = SERIES[name]
    for path in sorted((HERE / name).glob("e*.json")):
        episode = json.loads(path.read_text(encoding="utf-8"))
        number, total = episode["episode"], len(list((HERE / name).glob("e*.json")))
        folder = REELS / f"{spec['mark']}-{episode['season']}{number:02d}-{slug(episode['title'])}"
        file, old = folder / "script.json", {}
        if file.exists():
            if not again:
                continue
            old = json.loads(file.read_text(encoding="utf-8"))
        folder.mkdir(exist_ok=True)
        following = f"Episode {number + 1} is next" if number < total else "Season 2 is coming"
        script = {**{"slug": slug(episode["title"]), "fps": spec["fps"], "coverAt": 1, "beat": {"first": 0, "interval": 0.5, "drops": [0, 60]}, "fx": [],
                     "plain": True, "handle": "@campusloop.space", "tail": 3.4, "card": 1.9, "badgeFor": 3}, **old,
                  "title": two_rows(episode["cover"]), "name": episode["title"], "series": spec["badge"], "episode": f"S{episode['season']} E{number}",
                  "next": f"TO BE CONTINUED/{following}", "voices": spec["voices"], "lines": [spoken(l, spec["voices"]) for l in episode["lines"]]}
        file.write_text(json.dumps(script, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        (folder / "caption.txt").write_text(re.sub(r"\n#[^\n]*\s*$", "\n" + spec["tags"], caption(episode["caption"]).strip()) + "\n", encoding="utf-8")
        shots = [f"# {episode['title']}", "", episode["logline"], "", f"Planted: {'; '.join(episode.get('planted', []))}", f"Hangs on: {episode.get('hangs_on', '')}", ""]
        text = {l["id"]: l["text"] for l in episode["lines"]}
        for i, s in enumerate(episode["shots"], 1):
            where = ", ".join(str(s[k]) for k in ("place", "time", "size", "camera") if s.get(k))
            shots.append(f"{i}. **{s['line']}** “{text.get(s['line'], '')}” ({where}): {s['see']} Sound: {s.get('sound', '-')}")
        for key in ("counter", "percent"):
            if key in episode:
                shots += ["", f"{key}: {json.dumps(episode[key], ensure_ascii=False)}"]
        (folder / "shots.md").write_text("\n".join(shots) + "\n", encoding="utf-8")
        print("wrote", folder.name)


if __name__ == "__main__":
    names = [a for a in sys.argv[1:] if not a.startswith("--")] or [n for n, s in SERIES.items() if s["voices"]]
    for each in names:
        build(each, "--again" in sys.argv)
