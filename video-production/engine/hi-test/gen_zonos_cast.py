"""python gen_zonos_cast.py <out> <zonos folder> <references folder>: ZONOS in the voices of our cast: with and without acting, voice given as one
vector or as a whole recording, and Hinglish in Latin letters."""
import os
import sys

import soundfile as sf

from common import TAKES, Folder, lines

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import speak_hi  # noqa: E402

out, folder, refs = sys.argv[1], os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3])
speak_hi.REFS = refs
speaker, codes = speak_hi.Speaker(folder), {}
_, wanted = lines()
HIDDEN = ("mood.", "emotions.", "delivery.", "disfluency.", "expressive.")


def copied(line, mood, seed):
    """The voice as a whole recording instead of one vector."""
    ref = f"{line['who']}.0.wav"
    if ref not in codes:
        codes[ref] = os.path.join(speaker.room.name, ref + ".codes.npy")
        speaker.run("--tts", "नमस्ते।", os.path.join(speaker.room.name, "unused.wav"), "--clone", os.path.join(refs, ref), "--speaker-mode", "reference", "--save-reference", codes[ref], "--seed", 1)
    wav = os.path.join(speaker.room.name, "take.wav")
    more = [part for name, much in speak_hi.MOODS[mood].items() if name.startswith(HIDDEN) for part in ("--control", f"{name}={much}")] if mood else []
    speaker.run("--tts", line["hi"], wav, "--reference-codes", codes[ref], "--seed", seed, *more)
    return sf.read(wav, dtype="float32")


speak_hi.MOODS["none"] = {}
for name, speak in (("zcast-acted", lambda line, seed: speaker.say(line["hi"], f"{line['who']}.0.wav", line["mood"], 0.5, seed)),
                    ("zcast-none", lambda line, seed: speaker.say(line["hi"], f"{line['who']}.0.wav", "none", 0.5, seed)),
                    ("zcast-mix", lambda line, seed: speaker.say(line["mix"], f"{line['who']}.0.wav", line["mood"], 0.5, seed)),
                    ("zcast-rom", lambda line, seed: speaker.say(line["rom"], f"{line['who']}.0.wav", "none", 0.5, seed)),
                    ("zcopy-none", lambda line, seed: copied(line, None, seed)),
                    ("zcopy-acted", lambda line, seed: copied(line, line["mood"], seed))):
    box = Folder(out, name)
    for line in wanted:
        for take in range(TAKES):
            box.take(line["id"], take, lambda: speak(line, 100 + take), line["rom" if name.endswith("rom") else "mix" if name.endswith("mix") else "hi"])
