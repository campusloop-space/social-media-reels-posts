"""Listen to every take of speak.py and keep the one that is understood best.

usage: python hear.py <script.json> <voice dir>

Writes <voice dir>/<line>.wav and heard.json, which says for every line what speech recognition heard. A made-up spelling ("say") is
compared with both the spelling and the real words, since the listener may write either.
"""
import json
import math
import os
import re
import shutil
import sys
from difflib import SequenceMatcher
from glob import glob

import soundfile as sf
from faster_whisper import WhisperModel

MODEL = os.environ.get("HEAR_MODEL", "small.en")
PACE = 0.35  # how much a take that is too long or too short for its slot loses


def plain(text):
    return re.sub(r"[^a-z0-9 ]", "", text.lower().replace("-", " ")).strip()


def likeness(heard, wanted):
    return max(SequenceMatcher(None, plain(heard), plain(text)).ratio() for text in wanted)


def judge(path, heard, line):
    """How good a take is: 1 is understood word for word and fits its slot."""
    wanted = [line["text"], line.get("say") or line["text"]]
    seconds = sf.info(path).duration
    late = max(0.0, math.log(seconds / line["max"]))
    return likeness(heard, wanted) - PACE * late


def main(script_path, folder):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    model = WhisperModel(MODEL, device="cpu", compute_type="int8")
    report = {}
    for line in script["lines"]:
        takes = []
        for path in sorted(glob(os.path.join(folder, "takes", line["id"] + ".*.wav"))):
            parts, _ = model.transcribe(path, language="en", beam_size=5, condition_on_previous_text=False)
            heard = " ".join(part.text.strip() for part in parts)
            takes.append((judge(path, heard, line), path, heard))
        if not takes:
            raise SystemExit(f"no takes of {line['id']}")
        score, path, heard = max(takes)
        shutil.copyfile(path, os.path.join(folder, line["id"] + ".wav"))
        report[line["id"]] = {"wanted": line["text"], "heard": heard, "score": round(score, 2), "take": os.path.basename(path), "all": [take[2] for take in takes]}
        print(line["id"], f"{score:.2f}", repr(line["text"]), "->", repr(heard), flush=True)
    with open(os.path.join(folder, "heard.json"), "w", encoding="utf-8") as file:
        json.dump(report, file, indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main(*sys.argv[1:])
