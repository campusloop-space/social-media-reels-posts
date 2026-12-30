"""python gen_human_studio.py <out>: a woman and a man reading Hindi in a studio (IndicTTS of IIT Madras, CC-BY-4.0): what clean human Hindi scores."""
import json
import os
import sys
import urllib.parse
import urllib.request

PAGE = "https://datasets-server.huggingface.co/rows?" + urllib.parse.urlencode({"dataset": "SPRINGLab/IndicTTS-Hindi", "config": "default", "split": "train"})
folder, texts = os.path.join(sys.argv[1], "human-studio"), {}
os.makedirs(folder, exist_ok=True)
for offset in (100, 9000):
    with urllib.request.urlopen(f"{PAGE}&offset={offset}&length=12", timeout=60) as answer:
        rows = json.load(answer)["rows"]
    for row in rows:
        name = f"h{row['row_idx']}"
        with urllib.request.urlopen(row["row"]["audio"][0]["src"], timeout=60) as sound, open(os.path.join(folder, f"{name}.0.wav"), "wb") as file:
            file.write(sound.read())
        texts[name] = row["row"]["text"]
with open(os.path.join(folder, "texts.json"), "w", encoding="utf-8") as file:
    json.dump(texts, file, ensure_ascii=False, indent=1)
