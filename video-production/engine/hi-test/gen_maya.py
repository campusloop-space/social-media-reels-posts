"""python gen_maya.py <out> <model folder>: the named voices of Maya 2, in three spellings."""
import json
import os
import sys

from common import TAKES, Folder, lines
from maya import RATE, Maya

VOICES = json.loads(os.environ.get("VOICES") or '{"girl": "Vrinda", "boy": "Shaunak", "narrator": "Akshat", "professor": "Vasant"}')
TAGS = {"teasing": "[laughs] ", "embarrassed": "[laughs] ", "whispering": "[whispers] ", "tired": "[sighs] ", "panic": "[excited] ", "tender": "", "deadpan": "", "stern": "", "sarcastic": ""}

out, folder = sys.argv[1:3]
speaker = Maya(folder)
_, wanted = lines()
for spelling in ("hi", "mix"):
    box = Folder(out, "maya-" + spelling)
    for line in wanted:
        for take in range(TAKES):
            box.take(line["id"], take, lambda: (speaker.say(line[spelling], VOICES[line["who"]], seed=100 + take), RATE), line[spelling])
box = Folder(out, "maya-tag")
for line in wanted:
    for take in range(TAKES if TAGS[line["mood"]] else 0):
        text = TAGS[line["mood"]] + line["hi"]
        box.take(line["id"], take, lambda: (speaker.say(text, VOICES[line["who"]], seed=100 + take), RATE), text)
