"""Listen to every take of speak_hi.py and keep the one that is understood best: hear.py for Hindi and Hinglish.

usage: python hear_hi.py <script.json> <voice dir> [line ids]

Hears the lines whose voice has "lang": "hi" and leaves the others to hear.py. Writes <voice dir>/<line>.wav and adds the lines to
heard.json. Words are compared by sound, so college and कॉलेज, or 75% and पचहत्तर परसेंट, count as the same (hindi.py).
"""
import json
import math
import os
import shutil
import sys
from glob import glob

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from scipy import signal

import hindi

MODEL = os.environ.get("HEAR_MODEL", "large-v3")  # the small models do not understand Hindi well enough to judge it
RATE = 16000
LATE = 0.35          # how much a take that is too long for its slot loses
SLOW, FAST = 2.2, 8  # syllables a second; outside this a take is drawn out or swallowed
ODD_PACE = 0.3


def judge(heard, wanted, seconds, slot=None):
    """How good a take is: 1 is understood word for word, at a natural pace, and fits its slot (if the clock has given it one)."""
    wrong_words, wrong_letters = min(hindi.errors(text, heard) for text in wanted)
    pace = hindi.syllables(wanted[0]) / seconds
    odd = max(0.0, math.log(SLOW / pace), math.log(pace / FAST))
    return 1 - (wrong_words + wrong_letters) / 2 - LATE * max(0.0, math.log(seconds / (slot or seconds))) - ODD_PACE * odd


def sound(path):
    wave, rate = sf.read(path, dtype="float32")
    return signal.resample_poly(wave, RATE, rate).astype(np.float32)


def main(script_path, folder, *only):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    lines = [line for line in script["lines"] if script["voices"][line["who"]].get("lang") == "hi" and (not only or line["id"] in only)]
    model = WhisperModel(MODEL, device="cpu", compute_type="int8")
    notes = os.path.join(folder, "heard.json")
    report = {}
    if os.path.exists(notes):
        with open(notes, encoding="utf-8") as file:
            report = json.load(file)
    for line in lines:
        wanted = [line.get("say") or line["text"].replace("*", ""), line["text"].replace("*", "")]
        takes = []
        for path in sorted(glob(os.path.join(folder, "takes", line["id"] + ".*.wav"))):
            parts, _ = model.transcribe(sound(path), language="hi", beam_size=5, condition_on_previous_text=False)
            heard = " ".join(part.text.strip() for part in parts)
            takes.append((judge(heard, wanted, sf.info(path).duration, line.get("max")), path, heard))
        if not takes:
            raise SystemExit(f"no takes of {line['id']}")
        score, path, heard = max(takes)
        shutil.copyfile(path, os.path.join(folder, line["id"] + ".wav"))
        report[line["id"]] = {"wanted": line["text"], "heard": heard, "score": round(score, 2), "take": os.path.basename(path), "all": [take[2] for take in takes]}
        print(line["id"], f"{score:.2f}", repr(line["text"]), "->", repr(heard), flush=True)
    with open(notes, "w", encoding="utf-8") as file:
        json.dump(report, file, indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main(*sys.argv[1:])
