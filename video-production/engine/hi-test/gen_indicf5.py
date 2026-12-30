"""python gen_indicf5.py <out> <model folder> <references folder>: IndicF5 finetuned for mixed Hindi and English."""
import json
import os
import sys

import torch

from common import TAKES, Folder, lines

out, folder, refs = sys.argv[1:4]
sys.path.insert(0, os.path.dirname(os.path.abspath(folder)))
IndicF5 = __import__(os.path.basename(folder) + ".model", fromlist=["IndicF5Hinglish"]).IndicF5Hinglish
model = IndicF5.from_pretrained(folder, device="cpu")
_, wanted = lines()
with open(os.path.join(refs, "speed.json"), encoding="utf-8") as file:
    said = {take["line"]: take["text"] for take in json.load(file)["takes"]}
for spelling in ("hi", "mix"):
    box = Folder(out, "indicf5-" + spelling)
    for line in wanted:
        for take in range(TAKES):
            def speak():
                torch.manual_seed(100 + take)
                return model.generate(line[spelling], ref_audio=os.path.join(refs, f"{line['who']}.0.wav"), ref_text=said[line["who"]])
            box.take(line["id"], take, speak, line[spelling])
