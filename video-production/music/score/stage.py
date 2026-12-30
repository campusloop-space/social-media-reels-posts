"""The hall, the seats and the last mix.

The hall is computed: early reflections from a shoebox room (image sources, one set per seat on the stage) and a late
tail of noise that dies away faster at the top than at the bottom. Then glue compression, a dip where a voice speaks,
loudness to -16 LUFS and a true-peak limiter.
"""
import numpy as np
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt

from engine import SR, db
from samples import k_weight

ROOM = np.array([26.0, 36.0, 14.0])
MICS = [(np.array([12.55, 19.0, 3.6]), -0.95), (np.array([13.45, 19.0, 3.6]), 0.95)]


def seat(pan, depth):
    return np.array([13.0 + 8.0 * pan * (0.75 + 0.25 * depth), 13.5 - 8.0 * depth, 1.4 + 0.6 * depth])


def early(pan, depth, size=1.0, bounce=0.80, span=0.115):
    """Left and right early reflections of one seat, without the direct sound, at unit energy."""
    n = int((span + 0.02) * SR)
    src = seat(pan, depth)
    out = np.zeros((n, 2))
    order_max = 5
    for ch, (mic, face) in enumerate(MICS):
        d0 = np.linalg.norm(src - mic)
        layers = np.zeros((order_max + 1, n))
        for i in range(-3, 4):
            for j in range(-3, 4):
                for k in range(-3, 4):
                    order = abs(i) + abs(j) + abs(k)
                    if order == 0 or order > order_max:
                        continue
                    img = np.array([(q * L + (p if q % 2 == 0 else L - p)) for q, L, p in zip((i, j, k), ROOM, src)])
                    v = img - mic
                    d = np.linalg.norm(v)
                    t = (d - d0) / 343.0 * size
                    if t <= 0.0005 or t > span:
                        continue
                    ang = np.arctan2(v[0], -v[1]) if v[1] < 0 else np.arctan2(v[0], abs(v[1])) * 0.9
                    g = (0.55 + 0.45 * np.cos(ang - face)) * d0 / d * bounce ** order * (0.8 if k else 1)
                    x = t * SR
                    a = int(x)
                    layers[order, a] += g * (1 - (x - a))
                    layers[order, a + 1] += g * (x - a)
        for o in range(1, order_max + 1):
            sos = butter(1, 11000 / (1 + 0.6 * o), fs=SR, output='sos')
            out[:, ch] += sosfilt(sos, layers[o])
    t = np.arange(n) / SR
    out *= np.clip((span + 0.015 - t) / 0.05, 0, 1)[:, None]
    return (out / np.sqrt((out ** 2).sum(0).mean())).astype(np.float32)


def late(rt=2.1, size=1.0, seed=7):
    """The tail: eight bands of noise, each with its own decay, that grow in under the early reflections."""
    rng = np.random.default_rng(seed)
    n = int(SR * min(4.5, rt * 1.6))
    t = np.arange(n) / SR
    edges = [40, 130, 260, 520, 1050, 2100, 4200, 8000, 15000]
    decay = np.array([1.20, 1.15, 1.06, 1.0, 0.90, 0.70, 0.46, 0.28]) * rt
    level = np.array([0.9, 1.0, 1.0, 0.95, 0.85, 0.66, 0.42, 0.2])
    out = np.zeros((n, 2))
    for lo, hi, d, g in zip(edges, edges[1:], decay, level):
        x = sosfiltfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rng.normal(0, 1, (n, 2)), axis=0)
        x /= np.sqrt((x ** 2).mean())
        out += x * (g * np.exp(-6.91 * t / d))[:, None]
    grow = np.clip((t - 0.022 * size) / (0.075 * size), 0, 1) ** 1.5
    out *= (grow * np.clip((n - np.arange(n)) / (0.3 * SR), 0, 1))[:, None]
    return (out / np.sqrt((out ** 2).sum(0).mean())).astype(np.float32)


def convolve(x, ir, loop):
    y = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in range(2)], 1).astype(np.float32)
    n = len(x)
    if loop:
        tail = y[n:]
        y = y[:n].copy()
        y[:len(tail)] += tail[:n]
        return y
    return y[:n]


def bell(x, f0, gain_db, q):
    """A bell-shaped cut or lift without phase shift (run forwards and backwards at half the gain)."""
    a, w = 10 ** (gain_db / 80), 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * a, -2 * np.cos(w), 1 - al * a])
    c = np.array([1 + al / a, -2 * np.cos(w), 1 - al / a])
    return sosfiltfilt(np.concatenate([b, c])[None] / c[0], x, axis=0).astype(np.float32)


def place(tr):
    """Clean one track, seat it on the stage. Returns its dry sound and its send to the hall."""
    x = tr.buf
    if tr.low:
        x = sosfilt(butter(2, tr.low, 'high', fs=SR, output='sos'), x, axis=0)
    top = tr.high or (18000 - 9000 * tr.depth)
    x = sosfilt(butter(1, top, fs=SR, output='sos'), x, axis=0)
    if tr.dip:
        x = bell(x, 2300, tr.dip, 0.6)
    if tr.air:
        x = x + sosfilt(butter(1, 4000, 'high', fs=SR, output='sos'), x, axis=0) * (10 ** (tr.air / 20) - 1)
    x = x.astype(np.float32) * float(db(tr.gain))
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * tr.width
    th = (np.clip(tr.pan, -1, 1) * 0.72 + 1) * np.pi / 4
    left, right = np.cos(th) * np.sqrt(2) * m, np.sin(th) * np.sqrt(2) * m
    k = int(abs(tr.pan) * 0.00028 * SR)
    if k:
        far = left if tr.pan > 0 else right
        far[:] = np.concatenate([np.zeros(k, np.float32), far[:-k]])
    return np.stack([left + s, right - s], 1).astype(np.float32)


def mix(cue):
    """All tracks into one room. Returns the mix and the loudness of each track (for balancing)."""
    sp = cue.space
    n = cue.n
    dry, send = np.zeros((n, 2), np.float32), np.zeros((n, 2), np.float32)
    early_sum = np.zeros((n, 2), np.float32)
    report = {}
    for tr in cue.tracks.values():
        if not np.any(tr.buf):
            continue
        x = place(tr)
        report[tr.name] = loud_when_playing(x)
        dry += x * float(db(-2.5 * tr.depth))
        w = tr.wet + 5.0 * tr.depth - 2.0
        early_sum += convolve(x, early(tr.pan, tr.depth, sp['size']), cue.loop) * float(db(sp['early'] + w))
        send += x * float(db(sp['late'] + w))
        tr.buf = None
    send = sosfilt(butter(1, 150, 'high', fs=SR, output='sos'), send, axis=0).astype(np.float32)
    wet = convolve(send, late(sp['rt'], sp['size']), cue.loop)
    out = dry + early_sum + wet
    for a, b in cue.hush:             # a held breath: the hall is caught, not only the players
        u = np.clip((np.arange(n) / SR - a) / (b - a - 0.12), 0, 1) * (np.arange(n) / SR < b - 0.012)
        out *= db(-55 * u ** 0.8).astype(np.float32)[:, None]
    return out, report


def loud_when_playing(x):
    p = blocks(x)
    p = p[p > p.max() - 25]
    return round(float(10 * np.log10(np.mean(10 ** (p / 10)))), 1)


def blocks(x, win=0.4, hop=0.1):
    """BS.1770 loudness of 400 ms blocks."""
    y = k_weight(x.astype(np.float64), SR)
    c = np.cumsum(np.concatenate([[0.0], (y ** 2).sum(1)]))
    p = np.arange(0, len(x) - int(win * SR) + 1, int(hop * SR))
    return -0.691 + 10 * np.log10((c[p + int(win * SR)] - c[p]) / int(win * SR) + 1e-12)


def lufs(x):
    p = blocks(x)
    p = p[p > -70]
    if not len(p):
        return -70.0
    rel = 10 * np.log10(np.mean(10 ** (p / 10))) - 10
    return float(10 * np.log10(np.mean(10 ** (p[p > rel] / 10))))


def true_peak(x):
    return float(20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-9))


def glue(x, over=1.0, ratio=1.8, attack=0.03, release=0.30):
    """Gentle bus compression, from `over` dB above the programme's own loudness."""
    side = k_weight(x.astype(np.float64), SR)
    hop = 48
    e = uniform_filter1d((side ** 2).sum(1), int(0.02 * SR))[::hop]
    lev = 10 * np.log10(e + 1e-10)
    thr = lufs(x) + over
    want = -np.maximum(0, lev - thr) * (1 - 1 / ratio)
    g, out = 0.0, np.empty(len(want))
    ca, cr = np.exp(-hop / SR / attack), np.exp(-hop / SR / release)
    for i, w in enumerate(want):
        c = ca if w < g else cr
        g = c * g + (1 - c) * w
        out[i] = g
    gain = np.interp(np.arange(len(x)), np.arange(len(out)) * hop, out)
    return x * db(gain).astype(np.float32)[:, None], float(out.min())


def limit(x, ceiling=-2.0, look=0.004, release=0.09):
    """A true-peak limiter that sees the peak coming."""
    over = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)
    pk = maximum_filter1d(over, 9)[::4][:len(x)]
    need = np.minimum(1, float(db(ceiling)) / np.maximum(pk, 1e-9))
    n = int(look * SR)
    need = minimum_filter1d(need, 2 * n + 1)
    hop = 24
    slow = need[: len(need) // hop * hop].reshape(-1, hop).min(1)
    c, g = np.exp(-hop / SR / release), 1.0
    for i, w in enumerate(slow):
        g = min(w, 1 - (1 - g) * c)
        slow[i] = g
    g = np.interp(np.arange(len(x)), (np.arange(len(slow)) + 0.5) * hop, slow)
    g = np.minimum(uniform_filter1d(np.minimum(g, need), n), 1)
    return x * g.astype(np.float32)[:, None], float(20 * np.log10(g.min()))


def voice_dip(x, spans):
    """Thin the band of speech in the spans (from, to, dB) of the cue, with slow edges."""
    for a, b, gain in spans:
        t = np.arange(len(x)) / SR
        w = np.clip((t - a) / 1.0 + 0.5, 0, 1) * np.clip((b - t) / 1.0 + 0.5, 0, 1)
        if a <= 0:
            w = np.clip((b - t) / 1.0 + 0.5, 0, 1)
        x = x + (bell(x, 2100, gain, 0.55) - x) * w.astype(np.float32)[:, None]
    return x


def ease(cue, x, start=0.004, end=0.35):
    """No click at either end. A loop keeps its ends open but for a hair."""
    n = len(x)
    a, b = int(start * SR), int((0.004 if cue.loop else end) * SR)
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a))[:, None].astype(np.float32) ** 2
    x[n - b:] *= np.cos(np.linspace(0, np.pi / 2, b))[:, None].astype(np.float32) ** 2
    return x


def master(cue, x, target=-16.0, ceiling=-2.2):
    x = sosfilt(butter(2, 28, 'high', fs=SR, output='sos'), x, axis=0).astype(np.float32)
    rng = np.random.default_rng(3)
    air = sosfilt(butter(1, [80, 3000], 'band', fs=SR, output='sos'), rng.normal(0, 1, x.shape), axis=0)
    x = voice_dip(x, cue.voice_room)
    x *= float(db(target - lufs(x)))
    x, squeeze = glue(x, *cue.about.get('glue', (1.0, 1.8)))
    cut = 0.0
    for _ in range(4):
        x *= float(db(target - lufs(x)))
        x, c = limit(x, ceiling)
        cut = min(cut, c)
        if abs(lufs(x) - target) < 0.1:
            break
    x = ease(cue, x + (air * db(-78) / air.std()).astype(np.float32))
    return x, {'glue_db': round(squeeze, 1), 'limit_db': round(cut, 1)}
