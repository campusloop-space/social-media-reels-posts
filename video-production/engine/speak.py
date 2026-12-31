"""Speak every line in script.json with Chatterbox (ONNX, offline). It acts a line, where Kokoro in tts.py reads it.

usage: python speak.py <script.json> <voice out dir> <chatterbox dir> [line ids]     (TAKES=5 for more takes)

A voice in script.json: {"ref": a wav in voices/, "act": 0.3 calm to 0.9 wild, "seed"}. A line may have "say", how it is spelled for
the voice, and "act" or "seed" of its own. Each line is spoken several times; the take that fits its slot best is kept, and every take
stays in takes/ for hear.py, which picks by ear.
"""
import json
import os
import sys

import numpy as np
import onnxruntime as ort
import soundfile as sf
from scipy import signal
from tokenizers import Tokenizer

RATE, START, STOP = 24000, 6561, 6562
LAYERS, HEADS, WIDTH = 30, 16, 64
TAKES = int(os.environ.get("TAKES", 3))
TOKENS = 25  # in one second
REFS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "voices")
SILENCE, LEAD_IN, TAIL, PAD = 0.006, 300, 2400, 600


class Speaker:
    def __init__(self, folder):
        options = ort.SessionOptions()
        options.intra_op_num_threads = int(os.environ.get("THREADS", 4))
        def open_(name):
            return ort.InferenceSession(os.path.join(folder, "onnx", name + ".onnx"), options, providers=["CPUExecutionProvider"])
        self.encode, self.embed, self.think, self.decode = open_("speech_encoder"), open_("embed_tokens"), open_("language_model_q4"), open_("conditional_decoder")
        self.words, self.known = Tokenizer.from_file(os.path.join(folder, "tokenizer.json")), {}

    def voice(self, ref):
        if ref not in self.known:
            sound, rate = sf.read(os.path.join(REFS, ref), dtype="float32")
            sound = signal.resample_poly(sound, RATE, rate).astype(np.float32) if rate != RATE else sound
            self.known[ref] = self.encode.run(None, {"audio_values": sound[None, : RATE * 10]})
        return self.known[ref]

    def say(self, text, ref, act, seed, heat=0.7):
        chance = np.random.default_rng(seed)
        condition, prompt, speaker, features = self.voice(ref)
        ids = np.array([self.words.encode(text).ids], dtype=np.int64)
        places = np.where(ids >= START, 0, np.arange(ids.shape[1])[None] - 1)
        given = {"input_ids": ids, "position_ids": places, "exaggeration": np.array([act], dtype=np.float32)}
        past = {f"past_key_values.{layer}.{kv}": np.zeros([1, HEADS, 0, WIDTH], dtype=np.float32) for layer in range(LAYERS) for kv in ("key", "value")}
        spoken, seen = [START], 0
        for step in range(longest(text)):
            inside = self.embed.run(None, given)[0]
            if not step:
                inside = np.concatenate((condition, inside), axis=1)
            seen += inside.shape[1]
            scores, *present = self.think.run(None, {"inputs_embeds": inside, "attention_mask": np.ones((1, seen), dtype=np.int64), **past})
            token = self.pick(scores[0, -1].astype(np.float64), spoken, heat, chance)
            spoken.append(token)
            if token == STOP:
                break
            given = {**given, "input_ids": np.array([[token]], dtype=np.int64), "position_ids": np.array([[step + 1]], dtype=np.int64)}
            past = dict(zip(past, present))
        tokens = np.array([[t for t in spoken[1:] if t < START]], dtype=np.int64)
        return self.decode.run(None, {"speech_tokens": np.concatenate([prompt, tokens], axis=1), "speaker_embeddings": speaker, "speaker_features": features})[0].squeeze()

    @staticmethod
    def pick(scores, spoken, heat, chance, penalty=1.2, keep=0.95):
        used = np.unique(spoken)
        scores[used] = np.where(scores[used] < 0, scores[used] * penalty, scores[used] / penalty)
        order = np.argsort(-scores)
        odds = np.exp((scores[order] - scores[order[0]]) / heat)
        odds /= odds.sum()
        last = int(np.searchsorted(np.cumsum(odds), keep)) + 1
        return int(chance.choice(order[:last], p=odds[:last] / odds[:last].sum()))


def longest(text):
    """When a take is given up, in tokens. It must leave a slow speaker time for the last word: a fixed five seconds cut long lines off."""
    return int(TOKENS * (2.5 + 0.1 * len(text)))


def trim(sound):
    loud = np.where(np.abs(sound) > SILENCE)[0]
    if not len(loud):
        return None
    return np.concatenate([sound[max(0, loud[0] - LEAD_IN): loud[-1] + TAIL], np.zeros(PAD, dtype=sound.dtype)])


def main(script_path, out, folder, *only):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    os.makedirs(os.path.join(out, "takes"), exist_ok=True)
    speaker = Speaker(folder)
    for line in script["lines"]:
        voice = script["voices"][line["who"]]
        if voice.get("lang", "en") != "en" or (only and line["id"] not in only):  # speak_hi.py speaks the Hindi lines
            continue
        text = line.get("say") or line["text"].replace("*", "").replace("…", "...")
        seed = line.get("seed", voice.get("seed", 1))
        takes = [trim(speaker.say(text, voice["ref"], line.get("act", voice.get("act", 0.5)), seed + take)) for take in range(1 if "seed" in line else TAKES)]
        takes = [take for take in takes if take is not None]
        # A take that is too long was drawn out, a very short one lost a word.
        expected = 0.12 + 0.062 * len(text)
        best = min(takes, key=lambda take: abs(np.log(len(take) / RATE / expected)))
        sf.write(os.path.join(out, line["id"] + ".wav"), best, RATE)
        for number, take in enumerate(takes):
            sf.write(os.path.join(out, "takes", f"{line['id']}.{number}.wav"), take, RATE)
        print(line["id"], repr(text), "takes", [f"{len(take) / RATE:.2f}" for take in takes], f"kept {len(best) / RATE:.2f}s, slot {line.get('max', '-')}s", flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
