"""python gen_zonos.py <out> <gguf folder> <zonos3-cli> <Hindi voices folder>: ZONOS3-Mini with its delivery controls."""
import os
import subprocess
import sys
import tempfile

import soundfile as sf

from common import TAKES, Folder, lines

WHO = {"girl": ("Ananya_hi_F_1", {"identity.age": -1}), "boy": ("Arjun_hi_M_1", {"identity.age": -1}),
       "narrator": ("Arjun_hi_M_1", {"texture.deep": 2}), "professor": ("Arjun_hi_M_1", {"identity.age": 2, "texture.deep": 2, "texture.authoritative": 2})}
MOODS = {"teasing": {"delivery.conversational": 3, "emotions.happy": 2}, "embarrassed": {"emotions.embarrassed": 4, "delivery.conversational": 3}, "whispering": {"delivery.whisper": 1.5},
         "tired": {"mood.arousal": -3, "delivery.tempo": -0.5}, "panic": {"mood.arousal": 3, "emotions.scared": 4}, "deadpan": {"mood.arousal": -2, "delivery.conversational": 2},
         "tender": {"emotions.serene": 4, "delivery.tempo": -0.5}, "stern": {"emotions.angry": 3}, "sarcastic": {"delivery.conversational": 3, "delivery.tempo": -0.5}}

out, folder, program, voices = sys.argv[1:5]
_, wanted = lines()


def speak(line, spelling, seed, acted):
    voice, person = WHO[line["who"]]
    controls = {**person, **(MOODS[line["mood"]] if acted else {})}
    with tempfile.TemporaryDirectory() as room:
        wav = os.path.join(room, "a.wav")
        command = [program, os.path.join(folder, "backbone-ptq.gguf"), "--tts", line[spelling], wav, "--language", "hi", "--seed", str(seed),
                   "--speaker-embedding", os.path.join(voices, voice + ".embedding.npy")]
        for name, dose in controls.items():
            command += ["--control", f"{name}={dose}"]
        done = subprocess.run(command, capture_output=True, text=True)
        if done.returncode:
            raise RuntimeError(done.stderr[-400:])
        return sf.read(wav, dtype="float32")


for name, spelling, acted in (("zonos-hi", "hi", True), ("zonos-mix", "mix", True), ("zonos-plain", "hi", False)):
    box = Folder(out, name)
    for line in wanted:
        for take in range(TAKES):
            box.take(line["id"], take, lambda: speak(line, spelling, 100 + take, acted), line[spelling])
