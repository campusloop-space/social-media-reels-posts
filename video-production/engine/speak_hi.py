"""Speak every Hindi or Hinglish line in script.json with ZONOS3-Mini (Apache-2.0, on the CPU, offline). speak.py is for English.

usage: python speak_hi.py <script.json> <voice out dir> <zonos dir> [line ids]     (TAKES=5 for more takes)

It speaks the lines whose voice has "lang": "hi" and leaves the others to speak.py. A voice in script.json:

    "meher": {"lang": "hi", "ref": "hi_meher.wav", "mood": "plain", "act": 0.5, "seed": 1}

"ref" is a wav in voices/, "mood" one of MOODS below, "act" how far the mood goes: 0.3 a hint, 0.5 as written, 0.9 wild. A line may have
"mood", "act" or "seed" of its own, and "say", how it is written for the voice:

    {"id": "n1", "who": "meher", "text": "Tu *proxy* laga dega meri?", "say": "तू *proxy* लगा देगा मेरी?", "mood": "teasing", "max": 3}

Hindi words must be in Devanagari in "say" (or "text"); English words may stay in Latin letters. Stars put the stress on a word. Every
take stays in takes/ for hear_hi.py, which picks by ear. <zonos dir> holds zonos3-cli and the gguf files (see get_zonos.sh).
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

import hindi

HERE = os.path.dirname(os.path.abspath(__file__))
REFS = os.path.join(HERE, "voices")
TAKES = int(os.environ.get("TAKES", 3))
SILENCE, LEAD_IN, TAIL, PAD = 0.006, 0.0125, 0.1, 0.025  # level, seconds
SYLLABLE, EDGES = 0.2, 0.25  # seconds; what a line is expected to take
STRESS = {"emphasis_nv_nodur.emphasis": 4, "mood.arousal": 1}
# The acting: directions of the model's steering file and how far to go. The model breaks when a dose doubles, so "act" is capped below.
MOODS = {
    "plain": {"delivery.conversational": 2},
    "teasing": {"delivery.conversational": 3, "emotions.happy": 1.5, "expressive.expressive": 4},
    "happy": {"delivery.conversational": 2, "emotions.happy": 2.5},
    "excited": {"mood.arousal": 2.5, "emotions.happy": 2, "delivery.tempo": 0.4},
    "embarrassed": {"delivery.conversational": 2, "emotions.embarrassed": 2, "disfluency.disfluent": 4},
    "whispering": {"delivery.whisper": 1.5},
    "tired": {"mood.arousal": -3, "delivery.tempo": -0.4, "delivery.conversational": 2},
    "panic": {"mood.arousal": 2, "emotions.scared": 4, "delivery.tempo": 0.4},
    "deadpan": {"mood.arousal": -1.5, "expressive.expressive": -4, "delivery.conversational": 1},
    "tender": {"emotions.serene": 3, "delivery.tempo": -0.3},
    "sad": {"emotions.sad": 4, "delivery.tempo": -0.3},
    "stern": {"emotions.angry": 1.5, "expressive.expressive": 2},
    "angry": {"emotions.angry": 3},
    "sarcastic": {"delivery.conversational": 3, "expressive.expressive": 4, "delivery.tempo": -0.4},
}
ACT, WILDEST = 0.5, 1.5


class Speaker:
    def __init__(self, folder):
        self.program = os.path.join(folder, "zonos3-cli")
        self.model = os.path.join(folder, "gguf", "backbone-ptq.gguf")
        self.known, self.room = {}, tempfile.TemporaryDirectory()

    def run(self, *more):
        done = subprocess.run([self.program, self.model, "--cpu", *map(str, more)], capture_output=True, text=True)
        if done.returncode:
            raise RuntimeError(f"zonos3-cli failed: {done.stderr[-600:]}")

    def voice(self, ref):
        """The voice of a recording as the model knows it; worked out once a run."""
        if ref not in self.known:
            path = os.path.join(self.room.name, re.sub(r"\W", "_", ref) + ".npy")
            self.run("--tts", "नमस्ते।", os.path.join(self.room.name, "unused.wav"), "--clone", os.path.join(REFS, ref), "--save-speaker-embedding", path, "--seed", 1)
            self.known[ref] = path
        return self.known[ref]

    def say(self, text, ref, mood, act, seed):
        words, stressed = stress(text)
        wav, dose = os.path.join(self.room.name, "take.wav"), min(act / ACT, WILDEST)
        more = [part for name, much in MOODS[mood].items() for part in ("--control", f"{name}={much * dose:.3g}")]
        more += [part for start, end in stressed for part in ("--control-span", f"{start}:{end}:" + ",".join(f"{name}={much}" for name, much in STRESS.items()))]
        self.run("--tts", words, wav, "--speaker-embedding", self.voice(ref), "--seed", seed, *more)
        return sf.read(wav, dtype="float32")


def stress(text):
    """The text without its *stars*, and where the starred words were."""
    words, spans = "", []
    for number, part in enumerate(text.split("*")):
        if number % 2 and part and text.count("*") % 2 == 0:
            spans.append((len(words), len(words) + len(part)))
        words += part
    return words, spans


def spelled(line):
    """The line as the voice should read it: Hindi in Devanagari, numbers in words."""
    text = (line.get("say") or line["text"]).replace("…", "...").strip()
    if not re.search(r"[\u0900-\u097f]", text):
        raise SystemExit(f'{line["id"]}: write "say" in Devanagari; the voice reads {text!r} as English')
    return re.sub(r"\d+", lambda number: hindi.NUMBERS[int(number[0])] if int(number[0]) <= 100 else number[0], text.replace("%", " परसेंट"))


def trim(sound, rate):
    loud = np.where(np.abs(sound) > SILENCE)[0]
    if not len(loud):
        return None
    return np.concatenate([sound[max(0, loud[0] - int(LEAD_IN * rate)): loud[-1] + int(TAIL * rate)], np.zeros(int(PAD * rate), dtype=sound.dtype)])


def main(script_path, out, folder, *only):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    os.makedirs(os.path.join(out, "takes"), exist_ok=True)
    speaker = Speaker(folder)
    for line in script["lines"]:
        voice = script["voices"][line["who"]]
        if voice.get("lang") != "hi" or (only and line["id"] not in only):
            continue
        text, seed = spelled(line), line.get("seed", voice.get("seed", 1))
        mood, act = line.get("mood", voice.get("mood", "plain")), line.get("act", voice.get("act", ACT))
        takes = []
        for number in range(1 if "seed" in line else TAKES):
            sound, rate = speaker.say(text, voice["ref"], mood, act, seed + number)
            takes.append(trim(sound, rate))
        takes = [take for take in takes if take is not None]
        if not takes:
            raise SystemExit(f"{line['id']}: every take is silent")
        # A take that is too long was drawn out, a very short one lost a word.
        expected = EDGES + SYLLABLE * hindi.syllables(text)
        best = min(takes, key=lambda take: abs(np.log(len(take) / rate / expected)))
        sf.write(os.path.join(out, line["id"] + ".wav"), best, rate)
        for number, take in enumerate(takes):
            sf.write(os.path.join(out, "takes", f"{line['id']}.{number}.wav"), take, rate)
        print(line["id"], repr(text), mood, "takes", [f"{len(take) / rate:.2f}" for take in takes], f"kept {len(best) / rate:.2f}s, slot {line.get('max', 'open')}", flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
