"""Speak every line in script.json with Kokoro, offline.

usage: python tts.py <script.json> <voice out dir> [models dir]

Lines with hand-written "ipa" need no espeak. Other lines are phonemized from "text" in the voice's "lang".
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SILENCE = 0.004      # below this level a sample counts as silent
LEAD_IN = 300        # samples kept before the first sound
TAIL = 2400          # samples kept after the last sound, so endings are not clipped
PAD = 600            # silent samples added at the end

script_path, out_dir = sys.argv[1:3]
models = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models")
with open(script_path, encoding="utf-8") as f:
    script = json.load(f)
os.makedirs(out_dir, exist_ok=True)
kokoro = Kokoro(os.path.join(models, "kokoro-v1.0.int8.onnx"), os.path.join(models, "voices-v1.0.bin"))



def blend(name):
    """`am_puck+hm_psi` is the average of two voices."""
    return np.mean([kokoro.get_voice_style(part) for part in name.split("+")], axis=0, dtype=np.float32) if "+" in name else name


for line in script["lines"]:
    voice = script["voices"][line["who"]]
    audio, rate = kokoro.create(line.get("ipa") or line["text"], voice=blend(voice["voice"]), speed=line.get("speed", voice["speed"]), lang=voice.get("lang", "en-us"), is_phonemes="ipa" in line)
    loud = np.where(np.abs(audio) > SILENCE)[0]
    trimmed = np.concatenate([audio[max(0, loud[0] - LEAD_IN):loud[-1] + TAIL], np.zeros(PAD, dtype=audio.dtype)])
    sf.write(os.path.join(out_dir, line["id"] + ".wav"), trimmed, rate)
    print(line["id"], f"{len(trimmed) / rate:.2f}s, slot {line['max']}s")
