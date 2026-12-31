"""Listen to a finished film and tell which spoken lines get lost under the music and the effects.

usage: python hear_film.py <script.json> <film.mp4>

Cuts every line out of the mixed sound and lets speech recognition write down what it hears. Prints a score for each line (1 is word for
word; numbers written as digits cost a little) and ends with an error when a line is below LOST.
"""
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

import hear
import hear_hi

LOST = 0.55
BEFORE, AFTER = 0.12, 0.2  # seconds around a line
SILENCE = 0.3              # the listener wants a little nothing at both ends


def soundtrack(film):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-ac", "1", "-ar", str(hear.RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def piece(sound, line):
    """The sound of one line with silence around it."""
    first = max(0, int((line["at"] - BEFORE) * hear.RATE))
    quiet = np.zeros(int(SILENCE * hear.RATE), np.float32)
    return np.concatenate([quiet, sound[first: int((line["at"] + line["secs"] + AFTER) * hear.RATE)], quiet])


def understood(model, wave, line, hindi):
    """(score, what was heard)"""
    wanted = [text.replace("*", "") for text in (line.get("say") or line["text"], line["text"])]
    parts, _ = model.transcribe(wave, language="hi" if hindi else "en", beam_size=5, condition_on_previous_text=False)
    heard = " ".join(part.text.strip() for part in parts)
    return (hear_hi.judge(heard, wanted, line["secs"]) if hindi else hear.likeness(heard, wanted)), heard


def main(script_path, film):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    sound, models, lost = soundtrack(film), {}, []
    for line in script["lines"]:
        hindi = script["voices"][line["who"]].get("lang") == "hi"
        if hindi not in models:
            models[hindi] = WhisperModel(hear_hi.MODEL if hindi else hear.MODEL, device="cpu", compute_type="int8")
        score, heard = understood(models[hindi], piece(sound, line), line, hindi)
        print("LOST" if score < LOST else "    ", line["id"], f"{score:.2f}", line["text"], "->", heard, flush=True)
        lost += [line["id"]] if score < LOST else []
    sys.exit(f"hard to understand: {', '.join(lost)}" if lost else 0)


if __name__ == "__main__":
    main(*sys.argv[1:])
