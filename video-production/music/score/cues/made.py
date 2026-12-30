"""Sounds that are computed, because no recording of them is in the sample folder: a low marimba, a harmonium, a warm
pad and the hiss and wow of a tape machine. They are played on a normal Track, so they sit in the same hall."""
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

from engine import RANGE_HIT, RANGE_SUS, REF, SR, db, smooth
from notes import curve
from samples import k_weight


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def level(x, want):
    """Bring a sound to `want` dB, measured like the recordings: K-weighted, over its loudest 150 ms."""
    n = min(len(x), int(0.15 * SR))
    p = np.convolve((k_weight(x, SR) ** 2), np.ones(n) / n, 'valid')
    return x * float(db(want - 10 * np.log10(2 * p.max() + 1e-12)))


def at(b, dyn):
    return float(dyn if np.isscalar(dyn) else curve(dyn)(b))


# ---- a wooden bar over a tube ----------------------------------------------------------------------------------
def bar(midi, vel, ring, rng):
    """One marimba note: three modes of a tuned bar (1 : 4 : 9.8), a soft mallet, a tube that lets the low one live."""
    n = int((ring + 0.25) * SR)
    t = np.arange(n) / SR
    f = hz(midi + rng.normal(0, 0.015))
    life = 1.5 * (165 / f) ** 0.5
    x = np.zeros(n)
    for ratio, amp, t60 in ((1, 1.0, life), (3.96, 0.10 + 0.16 * vel, 0.32 * life), (9.7, 0.02 + 0.07 * vel, 0.10)):
        if f * ratio < 6000:
            x += amp * np.sin(2 * np.pi * f * ratio * t + rng.uniform(0, 0.4)) * np.exp(-6.91 * t / t60)
    felt = sosfilt(butter(1, [120, 900], 'band', fs=SR, output='sos'), rng.normal(0, 1, n)) * np.exp(-t / 0.006)
    x = (x + 0.8 * felt) * smooth(t / 0.0025)
    return x * np.where(t > ring, np.exp(-(t - ring) / 0.05), 1) * smooth((n / SR - t) / 0.03)


def marimba(tr, evs, dyn, ring=0.9, vary=0.05):
    for e in evs:
        t = tr.when(e.beat)
        v = float(np.clip(at(e.beat, dyn) + tr.rng.normal(0, vary) + 0.14 * ('>' in e.tags) + 0.05 * tr.cue.weight(e.beat), 0.05, 1))
        for m in e.midi:
            x = level(bar(m, v, 0.16 if '.' in e.tags else ring, tr.rng), REF - (1 - v) * RANGE_HIT)
            tr.add(np.repeat(x[:, None], 2, 1).astype(np.float32), t)
        tr.onsets.append(round(t, 4))


# ---- free reeds and bellows ------------------------------------------------------------------------------------
def reeds(midi, seconds, rng, partials=16):
    """Two reeds a hair apart and one an octave up. The bellows breathe. Mellow: the top is rolled off for a voice."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for k, (shift, amp) in enumerate(((-0.018, 1.0), (0.018, 0.9), (12.004, 0.32))):
        f = hz(midi + shift)
        wander = np.interp(t, np.linspace(0, seconds, max(3, int(seconds * 2))), rng.normal(0, 0.0006, max(3, int(seconds * 2))))
        ph = 2 * np.pi * np.cumsum(f * (1 + wander)) / SR + rng.uniform(0, 6)
        for h in range(1, partials + 1):
            if f * h > 5200:
                break
            a = amp / h ** 0.9 * (1 + 0.8 * np.exp(-((f * h - 620) / 300) ** 2)) / (1 + (f * h / 1500) ** 2)
            s = a * np.sin(h * ph + 0.5 * h)
            out[:, 0] += s * (1.0, 0.7, 0.85)[k]
            out[:, 1] += s * (0.7, 1.0, 0.85)[k]
    breath = 1 + 0.07 * np.sin(2 * np.pi * 0.31 * t + rng.uniform(0, 6)) + 0.04 * np.sin(2 * np.pi * 0.83 * t)
    return out * breath[:, None]


def warm(midi, seconds, rng):
    """A pad: three soft voices a few cents apart, almost only the first partials, each one swelling in its own time."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for shift, pan in ((-0.05, 0.25), (0.0, 0.5), (0.05, 0.75)):
        f = hz(midi + shift)
        slow = 0.8 + 0.2 * np.sin(2 * np.pi * rng.uniform(0.07, 0.16) * t + rng.uniform(0, 6))
        v = sum(a * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6)) for h, a in ((1, 1.0), (2, 0.30), (3, 0.13), (4, 0.05)))
        out += (v * slow)[:, None] * np.array([np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)])
    return out


def held(tr, evs, dyn, voice, attack, release):
    """Long computed notes with written dynamics; each chord fades into the next one."""
    cue = tr.cue
    for e in evs:
        a, b = float(cue.time(e.beat)), float(cue.time(e.beat + e.dur))
        n_s = b - a + release
        for m in e.midi:
            x = voice(m, n_s, tr.rng)
            t = np.arange(len(x)) / SR
            p = (k_weight(x, SR) ** 2).mean(0).sum()
            grid = np.linspace(0, n_s, 80)
            lev = np.array([at(cue.beat(a + g), dyn) for g in grid])
            env = np.sin(np.pi / 2 * np.clip(t / attack, 0, 1)) * np.cos(np.pi / 2 * np.clip((t - (b - a)) / release, 0, 1))
            g = db(np.interp(t, grid, REF - 10 * np.log10(p + 1e-12) - (1 - lev) * RANGE_SUS)) * env
            tr.add((x * g[:, None]).astype(np.float32), a)
        tr.onsets.append(round(a, 4))


def harmonium(tr, evs, dyn, attack=0.14, release=0.22):
    held(tr, evs, dyn, reeds, attack, release)


def pad(tr, evs, dyn, attack=1.4, release=2.0):
    held(tr, evs, dyn, warm, attack, release)


# ---- a tape machine --------------------------------------------------------------------------------------------
def hiss(tr, a, b, loud=-52.0, rise=1.5, fall=4.0):
    """Tape noise from second a to second b, without crackles: soft at the top, a little uneven like an old motor."""
    n = int((b - a) * SR)
    t = np.arange(n) / SR
    x = sosfiltfilt(butter(1, [160, 3800], 'band', fs=SR, output='sos'), tr.rng.normal(0, 1, (n, 2)), axis=0)
    x *= float(db(loud)) / x.std()
    env = smooth(t / rise) * smooth((b - a - t) / fall) * (1 + 0.10 * np.sin(2 * np.pi * 0.45 * t))
    tr.add((x * env[:, None]).astype(np.float32), a)


def wow(tr, cents=5.0, slow=0.55, fast=5.3):
    """Let the finished track run over a tape that is not quite steady: a slow drift and a hint of flutter."""
    n = len(tr.buf)
    t = np.arange(n) / SR
    depth = np.log(2) / 1200 * cents
    late = depth / (2 * np.pi * slow) * np.sin(2 * np.pi * slow * t) + 0.18 * depth / (2 * np.pi * fast) * np.sin(2 * np.pi * fast * t)
    pos = np.clip(np.arange(n) - late * SR, 0, n - 1)
    tr.buf = np.stack([np.interp(pos, np.arange(n), tr.buf[:, c]) for c in range(2)], 1).astype(np.float32)
