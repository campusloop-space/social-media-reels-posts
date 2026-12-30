"""python gen_voxcpm.py <out> <model folder>: voices designed from a description, then the lines in those voices with a style note."""
import os
import sys

import torch
from voxcpm import VoxCPM

from common import TAKES, Folder, lines

STYLES = {"teasing": "playful, teasing, a smile in the voice", "embarrassed": "embarrassed, hesitant, nervous little laugh", "whispering": "whispering, secretive, very quiet",
          "tired": "tired, sleepy, slow, sighing", "panic": "panicking, fast, high pitched", "deadpan": "deadpan, calm, dry, slow", "tender": "soft, tender, slow, intimate",
          "stern": "stern, angry, firm", "sarcastic": "sarcastic, slow, mocking"}
PASSAGE = "अच्छा सुनो, आज कॉलेज में एक बात हुई। पहले तो मुझे यकीन ही नहीं हुआ, लेकिन फिर सबने कहा कि सच है। अब तुम ही बताओ, मैं क्या करूँ?"

out, folder = sys.argv[1:3]
model = VoxCPM.from_pretrained(folder, load_denoiser=False, optimize=False, device="cpu")
rate = model.tts_model.sample_rate
people, wanted = lines()


def speak(text, seed, **more):
    torch.manual_seed(seed)
    return model.generate(text=text, cfg_value=2.0, inference_timesteps=int(os.environ.get("STEPS", 10)), **more), rate


refs = Folder(out, "refs")
for who, person in people.items():
    for take in range(int(os.environ.get("DESIGNS", 2))):
        refs.take(who, take, lambda: speak(f"({person['design']}){PASSAGE}", 40 + take), PASSAGE)
for spelling in ("hi", "mix"):
    box = Folder(out, "voxcpm-" + spelling)
    for line in wanted:
        ref = os.path.join(refs.path, line["who"] + ".0.wav")
        for take in range(TAKES):
            box.take(line["id"], take, lambda: speak(f"({STYLES[line['mood']]}){line[spelling]}", 100 + take, reference_wav_path=ref), line[spelling])
