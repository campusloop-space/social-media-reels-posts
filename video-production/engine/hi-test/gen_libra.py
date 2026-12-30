"""python gen_libra.py <out>: Libra-TTS (8 fixed voices, 12 styles)."""
import sys

from libra_tts import LibraTTS

from common import TAKES, Folder, lines

WHO = {"girl": "nina", "boy": "jon", "narrator": "omar", "professor": "bob"}
MOODS = {"teasing": "wry", "embarrassed": "tender", "whispering": "whispering", "tired": "sad", "panic": "frightened", "deadpan": "calm", "tender": "tender", "stern": "serious", "sarcastic": "wry"}

model = LibraTTS(backend="onnx", threads=4)
_, wanted = lines()
for spelling in ("hi", "mix"):
    box = Folder(sys.argv[1], "libra-" + spelling)
    for line in wanted:
        for take in range(TAKES):
            box.take(line["id"], take, lambda: (model.synthesize(line[spelling], voice=WHO[line["who"]], lang="hi", style=MOODS[line["mood"]], seed=take), model.sample_rate), line[spelling])
