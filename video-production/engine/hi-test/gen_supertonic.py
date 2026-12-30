"""python gen_supertonic.py <out>: Supertonic 3 (fixed voices, no acting controls)."""
import sys

from supertonic import TTS

from common import TAKES, Folder, lines

WHO = {"girl": "F1", "boy": "M1", "narrator": "M2", "professor": "M3"}

model = TTS(auto_download=True)
styles = {who: model.get_voice_style(voice_name=name) for who, name in WHO.items()}
_, wanted = lines()
box = Folder(sys.argv[1], "supertonic-hi")
for line in wanted:
    for take in range(TAKES):
        box.take(line["id"], take, lambda: (model.synthesize(line["hi"], voice_style=styles[line["who"]], lang="hi")[0], getattr(model, "sample_rate", 44100)), line["hi"])
