"""Mix a reel's soundtrack: instrumental stem + new voice lines + a few synthesized effects.

usage: python mix.py <script.json> <instrumental.wav> <voice dir> <out.wav>

Effects come from "fx" in script.json: {"fx": a name in sfx.MAKERS, "at", "gain", "pan", "secs", "freq"}.
"""
import json, subprocess, sys, tempfile, os
import numpy as np, soundfile as sf
from scipy import signal

from sfx import MAKERS

SR = 48000
MUSIC_RMS = 0.15   # loud part of a composed track, next to a voice at 0.17
script, music_path, vo_dir, out = sys.argv[1:5]
S = json.load(open(script)); N = int(S["duration"] * SR)


def load(path, filt=None):
    with tempfile.NamedTemporaryFile(suffix=".wav") as t:
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", path] + (["-af", filt] if filt else []) + ["-ar", str(SR), "-ac", "2", t.name]
        subprocess.run(cmd, check=True)
        return sf.read(t.name)[0]


def band(x, lo, hi):
    return signal.sosfilt(signal.butter(3, [lo, hi], "band", fs=SR, output="sos"), x)


def reverb(x, secs, wet, seed=1):
    n = int(secs * SR); r = np.random.default_rng(seed)
    ir = np.stack([r.normal(size=n) * np.exp(-6.0 * np.arange(n) / n) for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0))
    tail = np.stack([signal.fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1)
    dry = np.vstack([x, np.zeros((n - 1, 2))]); return dry + tail * wet


music = load(music_path)[:N]; music = np.vstack([music, np.zeros((max(0, N - len(music)), 2))])
if S.get("mood"):  # composed tracks: bring every mood to the same level under the voice
    windows = np.sqrt((music[: N // SR * SR] ** 2).mean(1).reshape(-1, SR).mean(1)); music *= MUSIC_RMS / max(1e-6, np.percentile(windows, 80)) * S.get("music", 1)
voice = np.zeros((N + SR * 3, 2)); duck = np.zeros(N)
for l in S["lines"]:
    v = S["voices"][l["who"]]; src = os.path.join(vo_dir, l["id"] + ".wav"); info = sf.info(src)
    f = 2 ** (v.get("semitones", 0) / 12); tempo = max(1.0, (info.duration - 0.11) / l["max"]) / f; chain = f"asetrate={int(info.samplerate * f)},aresample={SR},atempo={tempo:.4f}"
    if v.get("giant"):
        chain += ",bass=g=4:f=110,equalizer=f=2600:t=q:w=1:g=4,acompressor=threshold=-18dB:ratio=4:makeup=3"
    else:
        chain += ",highpass=f=85,equalizer=f=3200:t=q:w=1:g=3,acompressor=threshold=-18dB:ratio=3:makeup=2"
    if l.get("phone"):  # the other end of a call
        chain += ",highpass=f=420,lowpass=f=3100,acompressor=threshold=-22dB:ratio=6:makeup=2"
    x = load(src, chain); x /= np.sqrt((x[np.abs(x).max(1) > 0.02] ** 2).mean()) / 0.17
    if v.get("giant"):
        x = np.tanh(x * 1.15) * 0.95; x = reverb(x, 1.4 if l["who"].startswith("giant") else 0.5, 0.32 if l["who"].startswith("giant") else 0.14)
    else:
        x = reverb(x, 0.35, 0.12)
    a = int(l["at"] * SR); x = x[: len(voice) - a]; voice[a:a + len(x)] += x * v.get("gain", 1.0) * l.get("gain", 1.0)
    b = min(N, a + int(min(info.duration, l["max"]) * SR)); duck[a:b] = 1

env = signal.sosfiltfilt(signal.butter(2, 5, fs=SR, output="sos"), duck).clip(0, 1)
fx = np.zeros((N, 2)); r = np.random.default_rng(5)


def put(x, at, g=1.0, pan=0.0):
    a = int(at * SR); x = x[: N - a]; fx[a:a + len(x), 0] += x * g * (1 - max(0, pan)); fx[a:a + len(x), 1] += x * g * (1 + min(0, pan))


for e in S.get("fx", []):
    if not 0 <= e["at"] < S["duration"]:
        sys.exit(f"effect {e['fx']} at {e['at']}s is outside the reel")
    put(MAKERS[e["fx"]](e), e["at"], e.get("gain", 1.0), e.get("pan", 0.0))

mix = music * (1 - 0.5 * env)[:, None] + voice[:N] * 0.95 + fx
fade = np.ones(N); k = int(0.12 * SR); fade[-k:] = np.linspace(1, 0, k); mix *= fade[:, None]
sf.write(out + ".raw.wav", mix * 0.7, SR, subtype="FLOAT")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out + ".raw.wav", "-af", "alimiter=limit=0.84:attack=3:release=60:level=false,loudnorm=I=-14:TP=-1.5:LRA=9:linear=true", "-ar", str(SR), out], check=True)
os.remove(out + ".raw.wav"); print("mixed", out)
