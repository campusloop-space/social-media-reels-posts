"""Small synthesized sound effects. MAKERS maps a name to a function of the script's fx entry.

One sound is a recording: assets/piano.flac holds three notes of an upright piano (C#4, D#4 and G4, 2.8 s each) from the
Versilian Community Sample Library, https://github.com/sgossner/VCSL, public domain (CC0 1.0).
"""
import os

import numpy as np
from scipy import signal

SR = 48000
r = np.random.default_rng(5)


def secs(d):
    return np.arange(int(d * SR)) / SR


def band(x, lo, hi):
    return signal.sosfilt(signal.butter(3, [lo, hi], "band", fs=SR, output="sos"), x)


def noise(t):
    return r.normal(size=len(t))


def slurp(d=0.72):  # chai through a small gap: rising band noise, wobbling
    t = secs(d); x = np.zeros_like(t); n = noise(t)
    for k in range(6):
        c = 900 + 260 * k; w = np.exp(-((t / d - k / 6 - 0.08) / 0.16) ** 2); x += band(n, c * 0.8, c * 1.3) * w
    return x * (0.6 + 0.4 * np.sin(2 * np.pi * (24 + 16 * t) * t)) * np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.05)


def tick(f=2600):
    t = secs(0.05); return np.sin(2 * np.pi * f * t) * np.exp(-t * 130) + band(noise(t), 2500, 7000) * np.exp(-t * 240) * 0.5


def boom(d=1.1, f0=78):
    t = secs(d); return np.tanh(2.2 * np.sin(2 * np.pi * (28 * t + (f0 - 28) / 7 * (1 - np.exp(-7 * t)))) * np.exp(-3.4 * t)) + band(noise(t), 60, 900) * np.exp(-12 * t) * 0.5


def rustle(d=1.0):
    t = secs(d); g = np.abs(band(noise(t), 6, 22)); return band(noise(t), 1800, 8000) * (g / g.max()) * np.sin(np.pi * t / d)


def whoosh(d=0.34):
    t = secs(d); n = noise(t); k = np.sin(np.pi * t / d) ** 2; return (band(n, 500, 1800) * (1 - t / d) + band(n, 1500, 6000) * t / d) * k * 0.9


def pop():
    t = secs(0.09); return np.sin(2 * np.pi * (420 * t + 900 * t ** 2 * 6)) * np.exp(-t * 46) * 0.8


def bell(f, d=1.4, k=3.2):
    t = secs(d); return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k * (1 + i * 0.7)) for i, (m, a) in enumerate([(1, 0.5), (2.01, 0.25), (3.02, 0.16), (4.2, 0.09)]))


def ding():
    x = bell(1318, 1.2, 4); y = bell(1760, 1.1, 4); out = np.zeros(int(1.4 * SR)); out[:len(x)] += x; a = int(0.12 * SR); out[a:a + len(y)] += y; return out * 0.7


def knock(n=3):
    out = np.zeros(int((0.32 * n + 0.3) * SR))
    for i in range(n):
        t = secs(0.16); x = (np.sin(2 * np.pi * 145 * t) + 0.5 * np.sin(2 * np.pi * 310 * t)) * np.exp(-t * 38) + band(noise(t), 300, 1500) * np.exp(-t * 90) * 0.6; a = int(i * 0.3 * SR); out[a:a + len(x)] += x
    return out


def buzz(d=0.4):
    t = secs(d); return np.sign(np.sin(2 * np.pi * 160 * t)) * 0.18 * (np.sin(2 * np.pi * 31 * t) > 0) + band(noise(t), 2000, 9000) * 0.16 * (np.sin(2 * np.pi * 23 * t) > 0.2)


def brass(f=466, d=0.5):
    """a wedding band trumpet, close and too loud: it scoops into the note, gets brighter as it gets louder, two players not quite in tune"""
    t = secs(d); level = np.minimum(1, t / 0.035) * (0.82 + 0.18 * np.minimum(1, t / (d * 0.7))) * np.minimum(1, (d - t) / 0.06); y = np.zeros(len(t))
    for detune, late in ((1.0, 0.0), (1.011, 0.6)):
        pitch = f * detune * (1 - 0.07 * np.exp(-t / 0.03)) * (1 + 0.007 * np.sin(2 * np.pi * 5.6 * t + late) * np.minimum(1, t / 0.25)); phase = 2 * np.pi * np.cumsum(pitch) / SR
        for k in range(1, 23):
            if k * f < 15000: y += np.sin(k * phase + late * k) * k ** -0.75 * level ** (1 + 0.32 * k) * (1.5 if 900 < k * f < 2600 else 1)
    return (y / 5.5 + band(noise(t), 1500, 7000) * 0.02 * level) * 0.3


def alarm(d=1.1):
    t = secs(d); return (np.sin(2 * np.pi * 1950 * t) + 0.6 * np.sin(2 * np.pi * 2620 * t)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 17 * t))) * 0.34 * np.minimum(1, (d - t) / 0.05)


def school(d=1.3):
    t = secs(d); return (np.sin(2 * np.pi * 890 * t) + 0.7 * np.sin(2 * np.pi * 1410 * t) + 0.4 * np.sin(2 * np.pi * 2230 * t)) * (0.55 + 0.45 * np.sin(2 * np.pi * 26 * t)) * 0.26 * np.minimum(1, (d - t) / 0.3)


def riser(d=1.2):
    t = secs(d); k = (t / d) ** 2; return (band(noise(t), 800, 7000) * 0.5 + 0.3 * np.sin(2 * np.pi * (180 * t + 340 * t ** 2))) * k


def glass():
    t = secs(0.9); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2900, 9), (4150, 12), (5300, 16), (6700, 20)]) * 0.18 + band(noise(t), 3000, 11000) * np.exp(-t * 22) * 0.5


def heart():
    out = np.zeros(int(0.7 * SR))
    for a, g in [(0, 1), (0.22, 0.7)]:
        t = secs(0.2); x = np.sin(2 * np.pi * (58 * t - 40 * t ** 2)) * np.exp(-t * 18) * g; i = int(a * SR); out[i:i + len(x)] += x
    return out * 1.3


def crowd(d=2.0):
    t = secs(d); g = 0.6 + 0.4 * np.abs(band(noise(t), 1, 6)) / 0.02; return band(noise(t), 400, 2600) * np.clip(g, 0, 1.6) * 0.5 * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.5)


def steps(n=5):
    out = np.zeros(int((n * 0.42 + 0.2) * SR))
    for i in range(n):
        t = secs(0.12); x = band(noise(t), 90, 900) * np.exp(-t * 45) + np.sin(2 * np.pi * 85 * t) * np.exp(-t * 40) * 0.8; a = int(i * 0.42 * SR); out[a:a + len(x)] += x
    return out


def rain(d):
    t = secs(d); return band(noise(t), 500, 7500) * 0.045 * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.15)


def scatter(d, gap, make, seed):
    """Small sounds at random moments, about `gap` seconds apart."""
    q, out, at = np.random.default_rng(seed), np.zeros(int(d * SR)), 0.4
    while at < d:
        x = make(q); a = int(at * SR); x = x[: len(out) - a]; out[a:a + len(x)] += x; at += q.exponential(gap) + 0.15
    return out


def chirp(q):  # a cricket: a few fast pulses
    t = secs(0.34); return np.sin(2 * np.pi * (4300 + q.uniform(-250, 250)) * t) * np.clip(np.sin(2 * np.pi * 15 * t), 0, 1) ** 2 * np.sin(np.pi * t / 0.34) * q.uniform(0.4, 1)


def bird(q):
    t = secs(0.16); f = q.uniform(2600, 3900); return np.sin(2 * np.pi * (f * t + q.uniform(-4000, 5000) * t ** 2)) * np.sin(np.pi * t / 0.16) * q.uniform(0.3, 1)


def clink(q):
    t = secs(0.25); f = q.uniform(2300, 4300); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.53 * t)) * np.exp(-t * 26) * q.uniform(0.3, 1)


PIANO = {277.18: 0, 311.13: 1, 392.0: 2}   # pitch of each recorded note, in the order of the file


def piano(f, d=1.6):
    """One note of a real upright piano. It is meant for the octave above middle C, where a recorded note is close."""
    import soundfile as sf
    x = sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "piano.flac"))[0]
    near = min(PIANO, key=lambda p: abs(np.log2(f / p))); size = len(x) // len(PIANO); note = x[PIANO[near] * size:(PIANO[near] + 1) * size]
    t = secs(d); n = np.interp(np.arange(len(t)) * f / near, np.arange(size), note, right=0.0)
    return n * np.minimum(1, (d - t) / 0.12)


def ambience(kind, d):
    """The sound of the place under a conversation, about 15 to 25 dB below the voices."""
    t = secs(d); hum = band(noise(t), 60, 260); air = band(noise(t), 300, 2400)
    x = {"room": lambda: hum * 0.02 * (1 + 0.25 * np.sin(2 * np.pi * 3.1 * t)) + air * 0.004,
         "night": lambda: air * 0.004 + scatter(d, 0.55, chirp, 11) * 0.012,
         "cafe": lambda: band(noise(t), 250, 1500) * 0.022 * (1 + 0.5 * np.sin(2 * np.pi * 0.37 * t) * np.sin(2 * np.pi * 0.91 * t)) + scatter(d, 0.9, clink, 12) * 0.02,
         "quad": lambda: air * 0.008 + scatter(d, 0.8, bird, 13) * 0.014}[kind]()
    return x * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)


MAKERS = {
    **{"amb_" + k: (lambda e, k=k: ambience(k, e["secs"])) for k in ("room", "night", "cafe", "quad")},
    "rain": lambda e: rain(e["secs"] + 0.15),
    "tick": lambda e: tick(e.get("freq", 2600)), "slurp": lambda e: slurp(e.get("secs", 0.72)), "piano": lambda e: piano(e.get("freq", 261.63), e.get("secs", 1.6)), "boom": lambda e: boom(e.get("secs", 1.1), e.get("freq", 78)), "rustle": lambda e: rustle(e.get("secs", 1.0)),
    "whoosh": lambda e: whoosh(), "pop": lambda e: pop(), "ding": lambda e: ding(), "knock": lambda e: knock(), "buzz": lambda e: buzz(), "alarm": lambda e: alarm(), "brass": lambda e: brass(e.get("freq", 466), e.get("secs", 0.5)), "bell": lambda e: school(), "school": lambda e: school(e.get("secs", 1.3)), "bird": lambda e: scatter(0.9, 0.2, bird, 5), "riser": lambda e: riser(), "glass": lambda e: glass(),
    "click": lambda e: tick(1500), "heart": lambda e: heart(), "crowd": lambda e: crowd(), "steps": lambda e: steps(), "chime": lambda e: bell(e.get("freq", 196), 3.4, 1.0), "shimmer": lambda e: scatter(e["secs"], 0.05, clink, 21) * np.linspace(1, 0.1, len(secs(e["secs"]))),
    "splash": lambda e: boom(0.5, 200) * 0.3 + band(noise(secs(0.5)), 700, 6000) * np.exp(-secs(0.5) * 9),
}
