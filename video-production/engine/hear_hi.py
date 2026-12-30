"""Listen to every take of speak_hi.py and keep the one that is understood best: hear.py for Hindi and Hinglish.

usage: python hear_hi.py <script.json> <voice dir> [line ids]

Hears the lines whose voice has "lang": "hi" and leaves the others to hear.py. Writes <voice dir>/<line>.wav and adds the lines to
heard.json. Words are compared by sound, so college and कॉलेज, or 75% and पचहत्तर परसेंट, count as the same (hindi.py).

After a very short line the voice often babbles on ("नहीं, तू से..."). Such a take is cut in the pause after the last word that belongs
to the line, and is heard once more.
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
SCAR = 0.03          # what a cut costs, so that a take that ended by itself wins
REACH, WINDOW, FADE, PAD = 0.12, 0.02, 0.02, 0.06  # seconds: how far around the word's end the quietest spot is searched, and how the cut ends


def judge(heard, wanted, seconds, slot=None):
    """How good a take is: 1 is understood word for word, at a natural pace, and fits its slot (if the clock has given it one)."""
    wrong_words, wrong_letters = min(hindi.errors(text, heard) for text in wanted)
    pace = hindi.syllables(wanted[0]) / seconds
    odd = max(0.0, math.log(SLOW / pace), math.log(pace / FAST))
    return 1 - (wrong_words + wrong_letters) / 2 - LATE * max(0.0, math.log(seconds / (slot or seconds))) - ODD_PACE * odd


def sound(path):
    wave, rate = sf.read(path, dtype="float32")
    return signal.resample_poly(wave, RATE, rate).astype(np.float32)


def listen(model, wave):
    """What is said, and each word with its end and the start of the next one."""
    parts, _ = model.transcribe(wave, language="hi", beam_size=5, condition_on_previous_text=False, word_timestamps=True)
    parts = list(parts)
    words = [word for part in parts for word in part.words or ()]
    return " ".join(part.text.strip() for part in parts), [(w.word, w.end, after.start if after else None) for w, after in zip(words, [*words[1:], None])]


def babble(words, wanted, seconds):
    """Where the line is over although the take goes on: (end of its last word, start of the next), or None."""
    if len(words) < 2:
        return None
    scores = [judge(" ".join(word for word, *_ in words[:n]), wanted, end) for n, (_, end, _) in enumerate(words[:-1], 1)]
    best = max(scores)
    if best <= judge(" ".join(word for word, *_ in words), wanted, seconds) + SCAR:
        return None
    return words[scores.index(best)][1:]


def cut(wave, rate, end, following):
    """The take up to the quietest spot between two words, faded out."""
    first, last = max(0, int((end - REACH / 2) * rate)), min(len(wave), int((max(following, end) + REACH / 2) * rate))
    size = int(WINDOW * rate)
    spots = range(first, max(first + 1, last - size), size // 4)
    middle = min(spots, key=lambda i: float((wave[i: i + size] ** 2).mean())) + size // 2
    kept, fade = wave[:middle].copy(), min(int(FADE * rate), middle)
    kept[-fade:] *= np.linspace(1, 0, fade, dtype=kept.dtype)
    return np.concatenate([kept, np.zeros(int(PAD * rate), dtype=kept.dtype)])


def weigh(model, path, wanted, slot):
    """(score, file, what is heard) for a take; for one that babbles on, the same for its first part, saved next to it."""
    heard, words = listen(model, sound(path))
    seconds = sf.info(path).duration
    whole = (judge(heard, wanted, seconds, slot), path, heard)
    over = babble(words, wanted, seconds)
    if not over:
        return whole
    wave, rate = sf.read(path, dtype="float32")
    shorter = path[:-len(".wav")] + ".cut.wav"
    sf.write(shorter, cut(wave, rate, *over), rate)
    heard, _ = listen(model, sound(shorter))
    return max(whole, (judge(heard, wanted, sf.info(shorter).duration, slot) - SCAR, shorter, heard))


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
        files = [path for path in sorted(glob(os.path.join(folder, "takes", line["id"] + ".*.wav"))) if not path.endswith(".cut.wav")]
        takes = [weigh(model, path, wanted, line.get("max")) for path in files]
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
