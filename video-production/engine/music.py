"""Compose an original backing track for a story: python music.py <script.json> <out.wav>

Everything is synthesized here, so no reel carries anyone else's recording. The key, chords and melody come from
the slug, the arrangement from the story: a thin intro, a full beat from the first "drop" (or 25% in), a stop at the end.
"""
import json
import sys

import numpy as np
import soundfile as sf
from scipy import signal

from sfx import SR, band, boom

script = json.load(open(sys.argv[1], encoding="utf-8"))
MOOD, BPM, TOTAL = script["mood"], script["bpm"], script["duration"]
rnd = np.random.default_rng(sum(ord(c) * (i + 3) for i, c in enumerate(script["slug"])))
BEAT, N = 60 / BPM, int((TOTAL + 2.5) * SR)
DROP = next((d for d in script["drops"] if 2 < d < TOTAL * 0.45), TOTAL * 0.25)
buses = {k: np.zeros((N, 2)) for k in ("drums", "bass", "lead", "pad")}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
sec = lambda d: np.arange(max(1, int(d * SR))) / SR


def put(bus, x, at, g=1.0, pan=0.0):
    a = int(at * SR)
    if a < 0 or a >= N:
        return
    x = x[: N - a]
    buses[bus][a:a + len(x), 0] += x * g * min(1, 1 - pan)
    buses[bus][a:a + len(x), 1] += x * g * min(1, 1 + pan)


def adsr(t, d, a=0.005, rel=0.05):
    return np.minimum(1, t / a) * np.clip((d - t) / rel, 0, 1)


def low(x, f):
    return signal.sosfilt(signal.butter(2, f, "low", fs=SR, output="sos"), x)


# ---- instruments ----
cache = {}


def memo(fn):
    def run(*a):
        key = (fn.__name__,) + a
        if key not in cache:
            cache[key] = fn(*a)
        return cache[key]
    return run


@memo
def kick(hard=1.0):
    t = sec(0.4); return np.tanh(1.8 * hard * np.sin(2 * np.pi * (46 * t + 11 * (1 - np.exp(-28 * t)))) * np.exp(-8 * t)) + band(np.random.default_rng(1).normal(size=len(t)), 1500, 6000) * np.exp(-t * 300) * 0.3


@memo
def clap():
    t = sec(0.25); n = np.random.default_rng(2).normal(size=len(t)); e = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, 0.011, 0.022)); return band(n, 900, 5200) * (e * 0.35 + np.exp(-t * 18) * 0.35)


@memo
def snare():
    t = sec(0.22); return (np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28) * 0.6 + band(np.random.default_rng(3).normal(size=len(t)), 1200, 9000) * np.exp(-t * 20) * 0.55)


@memo
def hat(op):
    d = 0.28 if op else 0.05; t = sec(d); return band(np.random.default_rng(4).normal(size=len(t)), 6500, 15000) * np.exp(-t * (14 if op else 85)) * 0.5


@memo
def rim():
    t = sec(0.06); return np.sin(2 * np.pi * 1700 * t) * np.exp(-t * 90) * 0.6


@memo
def tabla(high):
    t = sec(0.3); f = 330 if high else 92; return (np.sin(2 * np.pi * (f * t + (0 if high else 9) * (1 - np.exp(-t * 12)))) + 0.4 * np.sin(2 * np.pi * f * 1.52 * t)) * np.exp(-t * (16 if high else 9)) * 0.7


@memo
def bass808(m, d, dirt):
    t = sec(d + 0.1); x = np.sin(2 * np.pi * (hz(m) * t + 3 * (1 - np.exp(-t * 30)))) * adsr(t, d + 0.1, 0.004, 0.12) * np.exp(-t * 0.9); return np.tanh(x * dirt) * 0.8


@memo
def cowbell(m, d):
    t = sec(d); f = hz(m); x = signal.square(2 * np.pi * f * t) + signal.square(2 * np.pi * f * 1.504 * t); return np.tanh(band(x, f * 0.9, f * 5) * 1.5) * np.exp(-t * 7) * 0.45


@memo
def pluck(m, d, tone):  # plucked string
    n = int(SR / hz(m)); buf = np.random.default_rng(m).uniform(-1, 1, n); buf = low(buf, tone); L = int(d * SR); x = np.zeros(L + n); x[:n] = buf
    y = signal.lfilter([1], np.concatenate([[1], np.zeros(n - 1), [-0.4975, -0.4975]]), np.concatenate([buf, np.zeros(L)])); return y[:L] * adsr(sec(d)[:L], d, 0.002, 0.08) * 1.1


@memo
def epiano(m, d):
    t = sec(d); f = hz(m); return np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t * 5) * np.sin(2 * np.pi * f * 2 * t) + 0.3 * np.exp(-t * 14) * np.sin(2 * np.pi * f * 7 * t)) * adsr(t, d, 0.006, 0.2) * np.exp(-t * 1.3) * 0.4


@memo
def musicbox(m, d):
    t = sec(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.exp(-t * 3.2) * 0.4


@memo
def pizz(m):
    t = sec(0.28); f = hz(m); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) * np.exp(-t * 14) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 26)) * np.exp(-t * 15) * 0.7


@memo
def strings(m, d, cut):
    t = sec(d); x = sum(signal.sawtooth(2 * np.pi * hz(m + c) * t + p) for c, p in ((-0.07, 0), (0.0, 1.3), (0.08, 2.6))); return low(x, cut) * adsr(t, d, 0.35, 0.5) * 0.13


@memo
def flute(m, d):
    t = sec(d); f = hz(m); v = 0.012 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.3); return (np.sin(2 * np.pi * f * t + v * f / 5.2 * 0.2) + 0.22 * np.sin(4 * np.pi * f * t) + band(np.random.default_rng(6).normal(size=len(t)), 1500, 5000) * 0.03) * adsr(t, d, 0.06, 0.14) * 0.32


@memo
def brass(m, d):
    t = sec(d); x = sum(signal.sawtooth(2 * np.pi * hz(m + c) * t) for c in (-0.1, 0, 0.1, 12.03)); return np.tanh(low(x, 900) * 0.7) * adsr(t, d, 0.03, 0.4) * np.exp(-t * 0.9) * 0.5


# ---- harmony ----
ROOT = int(rnd.integers(-3, 4)) + 57
MINOR, MAJOR = [0, 2, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 11]
SCALE = MAJOR if MOOD in ("romance", "desi", "funny") and rnd.random() < 0.75 else MINOR
PROG = {"minor": [[0, 5, 2, 6], [0, 3, 4, 0], [0, 5, 3, 4], [0, 2, 5, 4]], "major": [[0, 4, 5, 3], [0, 5, 3, 4], [3, 4, 2, 5], [0, 2, 3, 4]]}["major" if SCALE is MAJOR else "minor"][int(rnd.integers(0, 4))]
deg = lambda d, base=0: base + ROOT + SCALE[d % 7] + 12 * (d // 7)
chord = lambda bar: [deg(PROG[bar % 4] + i) for i in (0, 2, 4)]
BARS = int(np.ceil(TOTAL / (BEAT * 4))) + 1
MOTIF = [int(x) for x in rnd.choice([0, 1, 2, 4, 5, 7], 8)]
RHYTHM = [[0, 1.5, 3, 4, 5.5, 7], [0, 1, 2.5, 4, 5, 6.5], [0, 2, 3, 4, 6, 7], [0, 0.5, 2, 3.5, 4, 6]][int(rnd.integers(0, 4))]
full = lambda t: t >= DROP - 0.02


def swing(k, s):
    return k * BEAT / 2 + (s * BEAT / 2 if k % 2 else 0)


def bar_eerie(b, t0):
    put("pad", strings(deg(PROG[b % 4], -24), BEAT * 4.4, 500), t0, 1.1, -0.2); put("pad", strings(deg(PROG[b % 4] + 2, -12), BEAT * 4.4, 700), t0, 0.7, 0.3)
    for i, r in enumerate(RHYTHM):
        if i % 2 == 0 or full(t0):
            put("lead", musicbox(deg(MOTIF[(i + b) % 8], 12), 1.6), t0 + r * BEAT / 2, 0.5, 0.35 * (-1) ** i)
    for q in (0, 2):
        put("drums", kick(0.7), t0 + q * BEAT, 0.45); put("drums", kick(0.6), t0 + (q + 0.28) * BEAT, 0.28)
    if full(t0):
        put("bass", bass808(deg(PROG[b % 4], -24), BEAT * 2.6, 1.6), t0, 0.8); put("drums", snare(), t0 + 2 * BEAT, 0.5)
        for k in range(8):
            put("drums", hat(False), t0 + k * BEAT / 2, 0.22, 0.3)


def bar_phonk(b, t0):
    on = full(t0)
    for i, r in enumerate(RHYTHM):
        put("lead", cowbell(deg(MOTIF[(i + 2 * (b % 2)) % 8], 12), 0.3), t0 + r * BEAT / 2, 0.55 if on else 0.3, 0.12 * (-1) ** i)
    if on:
        for q in (0, 0.75, 1.5, 2, 2.75, 3.5):
            put("drums", kick(1.5), t0 + q * BEAT, 0.8); put("bass", bass808(deg(PROG[b % 4], -24), BEAT * 0.62, 5.0), t0 + q * BEAT, 0.62)
        for q in (1, 3):
            put("drums", clap(), t0 + q * BEAT, 0.95)
        for k in range(16):
            put("drums", hat(k % 8 == 6), t0 + k * BEAT / 4, 0.34 if k % 2 == 0 else 0.2, 0.25)
    else:
        put("bass", bass808(deg(PROG[b % 4], -24), BEAT * 3.4, 2.0), t0, 0.45); put("drums", rim(), t0 + 2 * BEAT, 0.4)


def bar_lofi(b, t0):
    c = chord(b) + [deg(PROG[b % 4] + 6)]
    for i, m in enumerate(c):
        put("pad", epiano(m, BEAT * 3.6), t0 + i * 0.018, 0.55, -0.25 + i * 0.17); put("pad", epiano(m, BEAT * 1.2), t0 + 2.5 * BEAT, 0.32)
    put("bass", bass808(deg(PROG[b % 4], -24), BEAT * 1.6, 1.3), t0, 0.62); put("bass", bass808(deg(PROG[b % 4] + 4, -24), BEAT * 0.9, 1.3), t0 + 2.5 * BEAT, 0.5)
    for i, r in enumerate(RHYTHM[:4 if b % 2 else 6]):
        put("lead", pluck(deg(MOTIF[(i + b) % 8], 12), 0.9, 3200), t0 + swing(r, 0.12) if float(r).is_integer() else t0 + r * BEAT / 2, 0.34, 0.3)
    if full(t0) or b > 0:
        for q in (0, 2.5):
            put("drums", kick(0.9), t0 + q * BEAT, 0.6)
        for q in (1, 3):
            put("drums", snare(), t0 + q * BEAT, 0.42)
        for k in range(8):
            put("drums", hat(False), t0 + swing(k, 0.16), 0.26, 0.2)


def bar_trap(b, t0):
    on = full(t0)
    for i, r in enumerate(RHYTHM):
        put("lead", pluck(deg(MOTIF[(i + b % 2 * 3) % 8], 12), 0.8, 6000), t0 + r * BEAT / 2, 0.5, 0.2 * (-1) ** i)
    put("pad", strings(deg(PROG[b % 4], -12), BEAT * 4.3, 800), t0, 0.7)
    if on:
        for q in (0, 1.5, 2.75) if b % 2 else (0, 0.75, 2.5):
            put("drums", kick(1.3), t0 + q * BEAT, 0.8); put("bass", bass808(deg(PROG[b % 4], -24), BEAT * 1.1, 3.0), t0 + q * BEAT, 0.72)
        put("drums", clap(), t0 + 2 * BEAT, 1.0); put("drums", snare(), t0 + 2 * BEAT, 0.4)
        for k in range(16):
            put("drums", hat(False), t0 + k * BEAT / 4, 0.3 if k % 4 == 0 else 0.18, 0.2)
        for k in range(6):
            put("drums", hat(False), t0 + (3 + k / 6) * BEAT, 0.12 + 0.03 * k, -0.2)


def bar_funny(b, t0):
    c = chord(b)
    for k in range(4):
        put("bass", pizz(deg(PROG[b % 4] + (4 if k % 2 else 0), -24)), t0 + k * BEAT, 0.95); put("pad", pizz(c[1]), t0 + (k + 0.5) * BEAT, 0.45, -0.3); put("pad", pizz(c[2]), t0 + (k + 0.5) * BEAT, 0.45, 0.3)
    for i, r in enumerate(RHYTHM):
        put("lead", pizz(deg(MOTIF[(i + b) % 8], 12)), t0 + r * BEAT / 2, 0.6, 0.2); full(t0) and put("lead", musicbox(deg(MOTIF[(i + b) % 8], 24), 0.5), t0 + r * BEAT / 2, 0.16, -0.2)
    if full(t0):
        for q in (0, 2):
            put("drums", kick(0.9), t0 + q * BEAT, 0.6)
        for q in (1, 3):
            put("drums", clap(), t0 + q * BEAT, 0.6)
        for k in range(8):
            put("drums", hat(k == 7), t0 + k * BEAT / 2, 0.2, 0.25)
    else:
        put("drums", rim(), t0 + BEAT, 0.5); put("drums", rim(), t0 + 3 * BEAT, 0.5)


def bar_romance(b, t0):
    c = chord(b) + [deg(PROG[b % 4] + 7)]
    for k, i in enumerate([0, 1, 2, 3, 2, 1, 2, 1]):
        put("lead", pluck(c[i], 1.8, 4200), t0 + k * BEAT / 2, 0.55 if k else 0.7, 0.25 * (-1) ** k)
    put("bass", pluck(deg(PROG[b % 4], -24), 2.6, 1200), t0, 1.0)
    for i, m in enumerate(chord(b)):
        put("pad", strings(m, BEAT * 4.5, 1500), t0, 0.55 if full(t0) else 0.3, -0.35 + 0.35 * i)
    if b >= 1:
        for i, r in enumerate([0, 3, 4, 6] if b % 2 else [0, 2, 5]):
            put("lead", flute(deg(MOTIF[(i + b * 2) % 8], 12), BEAT * (1.3 if i % 2 == 0 else 0.9)), t0 + r * BEAT / 2, 0.5, -0.12)
    if full(t0):
        for q, h in ((0, 0), (0.75, 1), (1.5, 1), (2, 0), (2.5, 1), (3, 1), (3.5, 1)):
            put("drums", tabla(h), t0 + q * BEAT, 0.42 if h else 0.6, 0.15 if h else -0.1)


def bar_epic(b, t0):
    on, c = full(t0), chord(b)
    for k in range(16 if on else 8):
        s = BEAT / 4 if on else BEAT / 2; put("lead", strings(c[[0, 2, 1, 2][k % 4]], s * 1.6, 2600), t0 + k * s - 0.03, 1.0 if k % 4 == 0 else 0.6, 0.2 * (-1) ** k)
    put("pad", brass(deg(PROG[b % 4], -24), BEAT * 4), t0, 0.95 if on else 0.4); on and put("pad", brass(c[2] - 12, BEAT * 4), t0, 0.4)
    for q in (0, 0.75, 1.5, 2, 3, 3.5) if on else (0, 2):
        put("drums", boom(0.7, 90), t0 + q * BEAT, 0.62 if on else 0.35); on and put("drums", kick(1.2), t0 + q * BEAT, 0.4)
    if on:
        for q in (1, 3):
            put("drums", clap(), t0 + q * BEAT, 0.7)


def bar_desi(b, t0):
    c = chord(b)
    for q, h in ((0, 0), (0.5, 1), (0.75, 1), (1.25, 0), (1.5, 1), (2, 0), (2.5, 1), (2.75, 1), (3.25, 0), (3.5, 1), (3.75, 1)):
        put("drums", tabla(h), t0 + q * BEAT, 0.8 if not h else 0.55, 0.2 if h else -0.1); (not h) and full(t0) and put("drums", kick(1.1), t0 + q * BEAT, 0.6)
    for i, r in enumerate(RHYTHM):
        put("lead", pluck(deg(MOTIF[(i + b) % 8], 12), 0.7, 9000), t0 + r * BEAT / 2, 0.6, 0.15)
    put("bass", bass808(c[0] - 24, BEAT * 1.4, 1.6), t0, 0.6); put("bass", bass808(c[0] - 24, BEAT * 1.0, 1.6), t0 + 2.5 * BEAT, 0.5)
    for m in c:
        put("pad", strings(m, BEAT * 4.3, 1400), t0, 0.4)
    if full(t0):
        for q in (1, 3):
            put("drums", clap(), t0 + q * BEAT, 0.7)


for b in range(BARS):
    globals()["bar_" + MOOD](b, b * BEAT * 4)


def room(x, length=1.6, wet=0.25, seed=3):
    n = int(length * SR); r = np.random.default_rng(seed); ir = np.stack([low(r.normal(size=n), 5000) * np.exp(-5.5 * np.arange(n) / n) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0)); return x + np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1) * wet


WET = {"eerie": 0.5, "romance": 0.38, "epic": 0.4, "lofi": 0.18}.get(MOOD, 0.14)
gains = {"drums": 1.0, "bass": 0.9, "lead": 0.9, "pad": 0.8}
for k in buses:  # level the buses so no key or motif dominates
    rms = np.sqrt((buses[k][: int(TOTAL * SR)] ** 2).mean()) + 1e-6
    buses[k] *= {"drums": 0.12, "bass": 0.11, "lead": 0.06, "pad": 0.05}[k] / rms * gains[k]
mix = buses["drums"] + buses["bass"] + room(buses["lead"] + buses["pad"], 1.9, WET)
if MOOD == "lofi":
    mix += (band(np.random.default_rng(9).normal(size=N), 300, 7000) * 0.004 + (np.random.default_rng(8).random(N) > 0.99985) * 0.05)[:, None]
if MOOD == "phonk":
    mix = np.tanh(mix * 2.0) / 1.7
# breath before the drop, and a clean stop under the last line
t = np.arange(N) / SR
dip = 1 - 0.75 * ((t > DROP - BEAT * 0.75) & (t < DROP - 0.01))
end = np.clip((TOTAL - 0.15 - t) / 0.9, 0, 1)
mix *= (signal.sosfiltfilt(signal.butter(1, 60, fs=SR, output="sos"), dip) * end)[:, None]
mix = mix[: int(TOTAL * SR)]
sf.write(sys.argv[2], mix / np.abs(mix).max() * 0.8, SR)
print("music", MOOD, f"{TOTAL:.1f}s drop {DROP:.1f}s key {ROOT}")
