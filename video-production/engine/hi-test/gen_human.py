"""python gen_human.py <out> <dev.tsv> <audio folder>: real people reading Hindi (FLEURS, CC-BY-4.0), to see how the judges score a human voice."""
import csv
import json
import os
import shutil
import sys

out, table, sounds = sys.argv[1:4]
folder, texts = os.path.join(out, "human-hindi"), {}
os.makedirs(folder, exist_ok=True)
with open(table, encoding="utf-8") as file:
    for number, row in enumerate(list(csv.reader(file, delimiter="\t", quoting=csv.QUOTE_NONE))[::12][:20]):
        shutil.copyfile(os.path.join(sounds, row[1]), os.path.join(folder, f"h{number}.0.wav"))
        texts[f"h{number}"] = row[2]
with open(os.path.join(folder, "texts.json"), "w", encoding="utf-8") as file:
    json.dump(texts, file, ensure_ascii=False, indent=1)
