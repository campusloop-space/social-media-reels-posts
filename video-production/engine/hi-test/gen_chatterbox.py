"""python gen_chatterbox.py <out> <model folder> <references folder>: the Hindi finetune of Chatterbox Multilingual V3."""
import os
import sys

import torch
from chatterbox.models.s3gen import S3Gen
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

from common import TAKES, Folder, lines

ACT = {"teasing": 0.7, "embarrassed": 0.6, "whispering": 0.4, "tired": 0.4, "panic": 0.9, "deadpan": 0.35, "tender": 0.4, "stern": 0.6, "sarcastic": 0.5}

out, folder, refs = sys.argv[1:4]
load = S3Gen.load_state_dict  # the V3 file leaves out two tables that the program works out itself
S3Gen.load_state_dict = lambda self, state, strict=True: print("s3gen", load(self, state, strict=False))
model = ChatterboxMultilingualTTS.from_local(folder, "cpu", t3_model="t3_hi.safetensors")
_, wanted = lines()
for spelling, guide in (("hi", 0.5), ("mix", 0.5), ("hi", 0.3)):
    box = Folder(out, f"chatterbox-{spelling}-{guide}")
    for line in wanted:
        for take in range(TAKES):
            def speak():
                torch.manual_seed(100 + take)
                return model.generate(line[spelling], "hi", audio_prompt_path=os.path.join(refs, f"{line['who']}.0.wav"), exaggeration=ACT[line["mood"]], cfg_weight=guide).numpy(), model.sr
            box.take(line["id"], take, speak, line[spelling])
