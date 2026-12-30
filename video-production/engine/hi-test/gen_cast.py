"""python gen_cast.py <out> <model folder>: an audition. Every named voice of Maya 2 says the same passage, to cast the characters from."""
import json
import os
import sys

from common import TAKES, Folder
from maya import RATE, Maya

VOICES = "Ahana Charvi Vrinda Vaidehi Jahnavi Nivedita Ishwari Tanushree Kayal Malini Nakul Satvik Shaunak Anirban Siddhant Abhay Ritvik Sreekar Akshat Vasant".split()
PASSAGE = "अच्छा सुनो, आज कॉलेज में एक बात हुई। पहले तो मुझे यकीन ही नहीं हुआ, लेकिन फिर सबने कहा कि सच है। अब तुम ही बताओ, मैं क्या करूँ?"

out, folder = sys.argv[1:3]
speaker, box = Maya(folder), Folder(out, "cast")
with open(os.path.join(box.path, "texts.json"), "w", encoding="utf-8") as file:
    json.dump({voice: PASSAGE for voice in VOICES}, file, ensure_ascii=False)
for take in range(TAKES):
    for voice in VOICES:
        box.take(voice, take, lambda: (speaker.say(PASSAGE, voice, seed=7 + take), RATE), PASSAGE)
