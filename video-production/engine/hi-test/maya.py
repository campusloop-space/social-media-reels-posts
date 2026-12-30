"""Maya 2 Native (maya-research/maya2-native, Apache-2.0) on a plain CPU. The published engine needs an NVIDIA card; this is the same
arithmetic with ordinary PyTorch layers: a Qwen3 backbone predicts the first of 32 sound codes per 80 ms, a small "depth" network
predicts the other 31, Mimi turns the codes into 24 kHz sound.

    voice = Maya(folder)                      # folder: the model repository, with kyutai/mimi in <folder>/mimi
    sound = voice.say("कभी नहीं।", "Vrinda", seed=1)
"""
import json
import math
import os

import numpy as np
import torch
import torch.nn.functional as F
from safetensors import safe_open
from tokenizers import Tokenizer
from torch import nn

RATE, FRAME_HZ = 24000, 12.5
BOOKS, CODES, STOP = 32, 2048, 2048          # code books, codes in each, the extra class that ends the line
LEVEL_GROUP = [None] + list(range(8)) + [8] * 8 + [9] * 8 + [10] * 7
DEPTH, DEPTH_HEADS, DEPTH_LAYERS = 1024, 16, 4
STOP_SURE, STOP_SUM = 0.35, 0.6              # stop when it is this likely in one step, or this likely over the last steps
RECENT, FRESH = 12, 0.8                      # sounds of the last second are made a little less likely, against stuck vowels
FRAMES_BASE, FRAMES_PER_LETTER = 5.65, 0.7644  # Hindi, from configs/text_frames_prior.json of the published engine


class Block(nn.Module):
    """One Qwen3 layer with its own memory of earlier steps."""

    def __init__(self, c):
        super().__init__()
        self.heads, self.kv, self.size = c["num_attention_heads"], c["num_key_value_heads"], c["head_dim"]
        wide, eps = c["hidden_size"], c["rms_norm_eps"]
        self.input_layernorm, self.post_attention_layernorm = nn.RMSNorm(wide, eps), nn.RMSNorm(wide, eps)
        attention = nn.Module()
        attention.q_proj = nn.Linear(wide, self.heads * self.size, bias=False)
        attention.k_proj = nn.Linear(wide, self.kv * self.size, bias=False)
        attention.v_proj = nn.Linear(wide, self.kv * self.size, bias=False)
        attention.o_proj = nn.Linear(self.heads * self.size, wide, bias=False)
        attention.q_norm, attention.k_norm = nn.RMSNorm(self.size, eps), nn.RMSNorm(self.size, eps)
        self.self_attn, self.mlp = attention, nn.Module()
        for name, a, b in (("gate_proj", wide, c["intermediate_size"]), ("up_proj", wide, c["intermediate_size"]), ("down_proj", c["intermediate_size"], wide)):
            setattr(self.mlp, name, nn.Linear(a, b, bias=False))

    def forward(self, x, turn, memory):
        steps, at = x.shape[0], self.self_attn
        y = self.input_layernorm(x)
        q = at.q_norm(at.q_proj(y).view(steps, self.heads, self.size)).transpose(0, 1)
        k = at.k_norm(at.k_proj(y).view(steps, self.kv, self.size)).transpose(0, 1)
        v = at.v_proj(y).view(steps, self.kv, self.size).transpose(0, 1)
        q, k = rotate(q, turn), rotate(k, turn)
        if memory:
            k, v = torch.cat((memory[0], k), 1), torch.cat((memory[1], v), 1)
        memory[:] = [k, v]
        several = self.heads // self.kv
        out = F.scaled_dot_product_attention(q[None], k.repeat_interleave(several, 0)[None], v.repeat_interleave(several, 0)[None], is_causal=steps > 1)[0]
        x = x + at.o_proj(out.transpose(0, 1).reshape(steps, -1))
        y = self.post_attention_layernorm(x)
        return x + self.mlp.down_proj(F.silu(self.mlp.gate_proj(y)) * self.mlp.up_proj(y))


def rotate(x, turn):
    cos, sin = turn
    a, b = x.chunk(2, -1)
    return x * cos + torch.cat((-b, a), -1) * sin


class DepthBlock(nn.Module):
    def __init__(self):
        super().__init__()
        self.n1, self.n2 = nn.LayerNorm(DEPTH), nn.LayerNorm(DEPTH)
        self.qkv, self.o = nn.Linear(DEPTH, 3 * DEPTH, bias=False), nn.Linear(DEPTH, DEPTH, bias=False)
        self.f1, self.f2 = nn.Linear(DEPTH, 3 * DEPTH, bias=False), nn.Linear(3 * DEPTH, DEPTH, bias=False)

    def forward(self, x, memory):
        steps = x.shape[0]
        q, k, v = (part.view(steps, DEPTH_HEADS, -1).transpose(0, 1) for part in self.qkv(self.n1(x)).chunk(3, -1))
        if memory:
            k, v = torch.cat((memory[0], k), 1), torch.cat((memory[1], v), 1)
        memory[:] = [k, v]
        out = F.scaled_dot_product_attention(q[None], k[None], v[None], is_causal=steps > 1)[0]
        x = x + self.o(out.transpose(0, 1).reshape(steps, DEPTH))
        return x + self.f2(F.gelu(self.f1(self.n2(x))))


class Maya:
    def __init__(self, folder, threads=None):
        from transformers import MimiModel
        torch.set_num_threads(threads or os.cpu_count())
        torch.set_grad_enabled(False)
        with open(os.path.join(folder, "backbone", "config.json")) as file:
            c = json.load(file)
        self.words = Tokenizer.from_file(os.path.join(folder, "backbone", "tokenizer.json"))
        self.audio_mark = self.words.token_to_id("<|audio|>")
        with open(os.path.join(folder, "model.safetensors.index.json")) as file:
            where = json.load(file)["weight_map"]
        files = {name: safe_open(os.path.join(folder, name), "pt") for name in set(where.values())}
        def weight(name):
            return files[where["model." + name if "model." + name in where else name]].get_tensor("model." + name if "model." + name in where else name)
        def fill(module, prefix):
            for name, _ in list(module.named_parameters()):
                owner = module.get_submodule(name.rpartition(".")[0]) if "." in name else module
                setattr(owner, name.rpartition(".")[2], nn.Parameter(weight(prefix + name).float(), requires_grad=False))
            return module
        with torch.device("meta"):
            blocks = [Block(c) for _ in range(c["num_hidden_layers"])]
            groups = [[DepthBlock() for _ in range(DEPTH_LAYERS)] for _ in range(11)]
            norm, feed_norm, depth_norm = nn.RMSNorm(c["hidden_size"], c["rms_norm_eps"]), nn.RMSNorm(c["hidden_size"]), nn.LayerNorm(DEPTH)
        self.blocks = [fill(block, f"backbone.lm.model.layers.{i}.") for i, block in enumerate(blocks)]
        self.norm, self.feed_norm = fill(norm, "backbone.lm.model.norm."), fill(feed_norm, "audio_in.norm.")
        self.letters, self.first = weight("backbone.lm.model.embed_tokens.weight"), weight("backbone.cb0_head.weight").float()
        self.sounds, self.sound_end = weight("audio_in.table.weight"), weight("audio_in.aeos_in").float()
        self.nobody = F.gelu(F.linear(weight("speaker_anchor.null_vec").float(), weight("speaker_anchor.fc1.weight").float(), weight("speaker_anchor.fc1.bias").float()))
        self.nobody = F.linear(self.nobody, weight("speaker_anchor.fc2.weight").float(), weight("speaker_anchor.fc2.bias").float())
        self.groups = [[fill(block, f"depth.groups.{g}.{i}.") for i, block in enumerate(group)] for g, group in enumerate(groups)]
        self.depth_norm = fill(depth_norm, "depth.norm.")
        self.into, self.levels = weight("depth.in_proj.weight").float(), weight("depth.level_emb.weight").float()
        self.low, self.up = weight("depth.code_lo.weight").float(), weight("depth.code_up.weight").float()
        self.heads = [weight(f"depth.heads.{i}.weight").float() for i in range(BOOKS - 1)]
        # The speaker memory of the depth network is one fixed token for the named voices. Attention over one token returns that token,
        # whatever the question, so each cross-attention layer adds one constant vector.
        silent = weight("depth.null_mem").float()[0, 0]
        self.cross = [F.linear(F.linear(silent, weight(f"depth.cross.{i}.kv.weight").float())[DEPTH:], weight(f"depth.cross.{i}.o.weight").float()) for i in range(DEPTH_LAYERS)]
        size = c["head_dim"]
        self.speeds = 1.0 / c["rope_parameters"]["rope_theta"] ** (torch.arange(0, size, 2).float() / size)
        self.mimi = MimiModel.from_pretrained(os.path.join(folder, "mimi")).eval()

    def think(self, x, memories, start):
        angles = torch.outer(torch.arange(start, start + x.shape[0]).float(), self.speeds)
        angles = torch.cat((angles, angles), -1)
        turn = angles.cos(), angles.sin()
        for block, memory in zip(self.blocks, memories):
            x = block(x, turn, memory)
        return self.norm(x[-1])

    def frame(self, thought, code, heat, keep, chance):
        """The other 31 codes of a frame."""
        codes, seen = [code], [F.linear(thought, self.into) + self.levels[0]]
        for level in range(1, BOOKS):
            k = level - 1
            seen.append(F.linear(self.low[codes[k] + k * CODES], self.up) + self.levels[level])
            group = LEVEL_GROUP[level]
            if group != LEVEL_GROUP[level - 1]:
                memories, x = [[] for _ in range(DEPTH_LAYERS)], torch.stack(seen)
            else:
                x = seen[-1][None]
            for block, memory, extra in zip(self.groups[group], memories, self.cross):
                x = block(x, memory) + extra
            codes.append(pick(F.linear(self.depth_norm(x[-1]), self.heads[k]) / heat, keep, chance))
        return codes

    def feed(self, codes):
        """Sound codes (frames, 32) as the backbone hears them."""
        rows = self.sounds[codes + torch.arange(BOOKS) * CODES].float()
        return self.feed_norm(rows.sum(1) / math.sqrt(BOOKS))

    def text(self, words, lang):
        ids = ([self.words.token_to_id(f"<|lang:{lang}|>")] if lang else []) + self.words.encode(words, add_special_tokens=False).ids + [self.audio_mark]
        rows = self.letters[torch.tensor(ids)].float()
        rows[-1] += self.nobody
        return rows

    def listen(self, sound):
        """The codes of a recording (24 kHz), for say(..., example=(codes, its words))."""
        return self.mimi.encode(torch.as_tensor(sound, dtype=torch.float32)[None, None], num_quantizers=BOOKS).audio_codes[0].T

    def say(self, words, name=None, seed=1, lang="hi", heat=0.9, depth_heat=0.7, keep=64, example=None):
        chance = torch.Generator().manual_seed(seed)
        told = f"{{{name}}}: {words.strip()}" if name else words.strip()
        if example is not None:
            codes, its_words = example
            prompt = torch.cat((self.text(its_words, lang), self.feed(codes), self.feed_norm(self.sound_end)[None], self.text(told, None)))
        else:
            prompt = self.text(told, lang)
        likely = FRAMES_BASE + FRAMES_PER_LETTER * len(words)
        least, most = max(4, int(0.5 * (likely - FRAMES_BASE))), int(2.2 * likely) + 15
        memories, position, doubt, frames = [[] for _ in self.blocks], prompt.shape[0], 0.0, []
        thought = self.think(prompt, memories, 0)
        for step in range(most):
            scores = F.linear(thought, self.first) / heat
            for code in {frame[0] for frame in frames[-RECENT:]}:
                scores[code] -= FRESH
            scores[scores < scores.topk(keep).values[-1]] = -torch.inf
            odds = scores.softmax(-1)
            stop = float(odds[STOP])
            if step >= least:
                doubt = 1 - (1 - doubt) * (1 - stop)
                if int(odds.argmax()) == STOP or stop >= STOP_SURE or doubt >= STOP_SUM:
                    break
            scores[STOP] = -torch.inf
            code = int(torch.multinomial(scores.softmax(-1), 1, generator=chance))
            frames.append(self.frame(thought, code, depth_heat, keep, chance))
            thought = self.think(self.feed(torch.tensor(frames[-1:])), memories, position)
            position += 1
        return self.mimi.decode(torch.tensor(frames).T[None]).audio_values[0, 0].numpy().astype(np.float32)


def pick(scores, keep, chance):
    best, where = scores.topk(keep)
    return int(where[torch.multinomial(best.softmax(-1), 1, generator=chance)])
