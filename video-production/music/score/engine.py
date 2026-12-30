"""The players: they turn written notes into recorded notes.

A Cue holds a tempo and tracks. A Track is one player or section with its own seat on the stage. Struck and plucked
notes are played with `hit`, melodies on held instruments with `sing`, chords for sections with `choir`, rhythms with
`groove`. Levels are in dB and dynamics run from 0 (a breath) to 1 (all they have).
"""
import json
import os
from collections import OrderedDict

import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, lfilter, resample_poly, sosfiltfilt

import notes as N
import samples

SR = 48000
REF = -23.0                 # loudness (K-weighted dB) every recording is brought to before its dynamics
RANGE_HIT, RANGE_SUS = 26.0, 24.0


def db(x):
    return 10 ** (np.asarray(x) / 20)


def smooth(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


class Bank:
    """The recordings, kept twice oversampled (in cache/, next to the samples) so that they can be bent cleanly."""

    def __init__(self):
        self.index = json.load(open(samples.INDEX))
        self.mem, self.last = {}, {}

    def audio(self, s):
        p = s['path']
        if p in self.mem:
            return self.mem[p]
        kept = os.path.join(samples.HOME, 'cache', p + '.npy')
        if not os.path.exists(kept):
            x, sr = sf.read(os.path.join(samples.ROOT, p), always_2d=True, dtype='float32')
            x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
            x = x - x.mean(0)
            if s['kind'] == 'sus':
                x = self.even(x, sr, s)
            y = np.pad(resample_poly(x, 2, 1, axis=0).astype(np.float32), ((2, 4), (0, 0)))
            os.makedirs(os.path.dirname(kept), exist_ok=True)
            part = f'{kept}.{os.getpid()}.npy'
            np.save(part, y)
            os.replace(part, kept)
        self.mem[p] = (np.load(kept, mmap_mode='r'), s['sr'] * 2)
        return self.mem[p]

    @staticmethod
    def even(x, sr, s, amount=0.75):
        """Take most of the slow swelling out of a held recording, so that the written dynamics lead."""
        hop = sr // 100
        m = x.mean(1)[: len(x) // hop * hop].reshape(-1, hop)
        e = np.sqrt((m ** 2).mean(1)) + 1e-9
        e = np.exp(gaussian_filter1d(np.log(e), 22, mode='nearest'))
        a, b = int(s['att'] * 100) + 20, max(int(s['end'] * 100) - 25, int(s['att'] * 100) + 40)
        a, b = min(a, len(e) - 2), min(b, len(e) - 1)
        mid = np.median(e[a:b])
        g = np.clip((mid / e) ** amount, 0.4, 2.5)
        g[:a] = g[a]
        g[b:] = g[b]
        t = (np.arange(len(g)) + 0.5) * hop
        return x * np.interp(np.arange(len(x)), t, g).astype(np.float32)[:, None]

    def pick(self, inst, midi, vel, rng, layer_shift=0.0):
        """The recording for a note: the nearest pitch, the layer for its force, never the same take twice running."""
        ss = self.index[inst]
        if ss[0]['kind'] == 'drum':
            order = sorted(ss, key=lambda s: s['loud'])
            k = vel * (len(order) - 1)
            near = sorted(range(len(order)), key=lambda i: abs(i - k))[:3 if len(order) > 4 else 2]
            pool = [order[i] for i in near]
        else:
            d = min(abs(s['true'] - midi) for s in ss)
            zone = [s for s in ss if abs(s['true'] - midi) <= d + 0.4]
            if self.last.get(inst, [None])[-1] in [s['path'] for s in zone] and ss[0]['kind'] == 'hit':
                more = [s for s in ss if abs(s['true'] - midi) <= d + 2.3]        # borrow the neighbour's take
                zone = more if len({(s['path']) for s in more}) > len(zone) else zone
            layers = sorted({s['layer'] for s in zone})
            want = layers[min(len(layers) - 1, int(np.clip(vel + layer_shift, 0, 0.999) * len(layers)))]
            pool = [s for s in zone if s['layer'] == want]
        used = self.last.setdefault(inst, [])
        fresh = [s for s in pool if s['path'] not in used[-2:]] or [s for s in pool if s['path'] != (used or [0])[-1]] or pool
        s = fresh[int(rng.integers(len(fresh)))]
        used.append(s['path'])
        return s


BANK = None


def bank():
    global BANK
    BANK = BANK or Bank()
    return BANK


def read(s, start, ratio, n):
    """n output samples of recording s from `start` seconds, at a playing speed that may change (Hermite)."""
    y, rate = bank().audio(s)
    step = np.broadcast_to(np.asarray(ratio, dtype=np.float64), (n,)) * (rate / SR)
    pos = 2 + start * rate + np.concatenate([[0], np.cumsum(step[:-1])])
    ok = pos < len(y) - 3
    i = np.minimum(pos.astype(np.int64), len(y) - 3)
    f = (pos - i).astype(np.float32)[:, None]
    lo = int(i[0]) - 1
    y = np.asarray(y[lo:int(i[-1]) + 3])
    i = i - lo
    a, b, c, d = y[i - 1], y[i], y[i + 1], y[i + 2]
    out = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
    out[~ok] = 0
    return out


class Track:
    """One player or section. pan: -1 left to 1 right; depth: 0 near to 1 at the back; wet: hall in dB."""

    def __init__(self, cue, name, inst, gain=0.0, pan=0.0, depth=0.4, wet=0.0, width=0.8, low=30, high=None,
                 dip=0.0, air=0.0, lag=0.0, loose=0.006, tune=0.0, shift=0):
        self.cue, self.name, self.inst = cue, name, inst
        self.gain, self.pan, self.depth, self.wet, self.width = gain, pan, depth, wet, width
        self.low, self.high, self.dip, self.air = low, high, dip, air
        self.lag, self.loose, self.tune = lag, loose, tune
        self.shift = shift            # take the recording this many semitones away and bend it back: another colour
        self.buf = np.zeros((cue.n, 2), np.float32)
        self.rng = np.random.default_rng(abs(hash_(cue.name + name)))
        self.drift = 0.0
        self.onsets = []

    def when(self, beat):
        """The moment a human plays that beat: a little off, and the error wanders instead of jumping."""
        self.drift = 0.6 * self.drift + self.rng.normal(0, self.loose) * 0.8
        t = float(self.cue.time(beat)) + self.lag + float(np.clip(self.drift, -0.022, 0.022))
        return t if self.cue.loop else max(0.004, t)          # the first note must not lose its attack

    def add(self, sig, t):
        i = int(round(t * SR))
        if i < 0:
            sig, i = sig[-i:], 0
        if self.cue.loop:
            i %= self.cue.n
            while len(sig):
                k = min(len(sig), self.cue.n - i)
                self.buf[i:i + k] += sig[:k]
                sig, i = sig[k:], 0
            return
        k = min(len(sig), self.cue.n - i)
        if k > 0:
            self.buf[i:i + k] += sig[:k]

    # ---- struck, plucked and short notes -----------------------------------------------------------------------
    def strike(self, t, midi, vel, ring=None, damp=0.12, dark=None, inst=None, bend=None, gain=0.0, soft=0.0):
        """One struck note at t seconds. ring: seconds until it is damped; dark: a low-pass in Hz (felt)."""
        inst = inst or self.inst
        vel = float(np.clip(vel, 0.03, 1))
        s = bank().pick(inst, midi if midi is None else midi + self.shift, vel, self.rng)
        semis = 0.0 if midi is None else midi - s['true'] + self.tune + self.rng.normal(0, 0.025)
        if midi is None:
            semis = self.tune + self.rng.normal(0, 0.12)
        ratio = 2 ** (semis / 12)
        life = (s['end'] - s['on']) / ratio
        n_s = min(life, (ring if ring is not None else 60) + 5 * damp)
        n = max(64, int(n_s * SR))
        r = ratio if bend is None else ratio * 2 ** (np.interp(np.arange(n) / SR, *bend) / 12)
        x = read(s, s['on'], r, n)
        t_ax = np.arange(n) / SR
        env = np.ones(n, np.float32)
        if ring is not None:
            env *= np.where(t_ax > ring, np.exp(-(t_ax - ring) / damp), 1)
        env *= np.minimum(1, (n - np.arange(n)) / max(1, min(n // 3, int(0.03 * SR))))
        if soft:
            env *= smooth(t_ax / soft)
        x = x * (env * db(REF - s['loud'] - (1 - vel) * RANGE_HIT + gain)).astype(np.float32)[:, None]
        if dark:
            c = np.exp(-2 * np.pi * dark / SR)
            for _ in range(2):
                x = lfilter([1 - c], [1, -c], x, axis=0).astype(np.float32)
        self.add(x, t)
        self.onsets.append(round(t, 4))

    def rise(self, t, vel, seconds=None, cut=None, damp=0.08):
        """A recorded crescendo whose loudest moment falls on t. seconds: how long it grows; cut: when it is choked."""
        pool = bank().index[self.inst]
        want = seconds if seconds else 4.0
        s = min(pool, key=lambda q: abs(q['top'] - q['on'] - want) + (2.0 if q['path'] in self.cue.used else 0))
        self.cue.used.add(s['path'])
        ratio = 2 ** (self.tune / 12)
        lead = min((s['top'] - s['on']) / ratio, seconds or 60)
        start = s['top'] - lead * ratio
        n = int(min((s['end'] - start) / ratio, (lead + cut + 5 * damp) if cut is not None else 60) * SR)
        t_ax = np.arange(n) / SR
        env = np.minimum(1, t_ax / min(1.0, 0.4 * lead)) ** 2 * np.minimum(1, (n - np.arange(n)) / (0.03 * SR))
        if cut is not None:
            env = env * np.where(t_ax > lead + cut, np.exp(-np.maximum(0, t_ax - lead - cut) / damp), 1)
        x = read(s, start, ratio, n) * (env * db(REF - s['loud'] - (1 - vel) * RANGE_HIT)).astype(np.float32)[:, None]
        self.add(x, t - lead)
        self.onsets.append(round(t - lead, 4))

    def hit(self, evs, dyn=0.6, stress=0.06, spread=0.0, ring=None, stac=0.45, damp=0.12, dark=None, vary=0.05,
            inst=None, soft=0.0, up=True, every=None):
        """Play events on a struck or plucked instrument. dyn: a number or (beat, value) points. every: the harmony
        changes on this grid of beats, and the player damps what still rings."""
        f = N.curve(dyn) if not np.isscalar(dyn) else (lambda b: dyn)
        for e in evs:
            t = self.when(e.beat)
            v = float(f(e.beat)) + self.rng.normal(0, vary) + stress * self.cue.weight(e.beat)
            v += 0.14 * ('>' in e.tags) - 0.16 * ('?' in e.tags)
            hold = float(self.cue.time(e.beat + e.dur)) - t
            if '.' in e.tags:
                hold *= stac
            r = hold if ring is None else (None if ring == 'free' else ring)
            if every and r:
                edge = max(e.beat + e.dur, (np.floor(e.beat / every + 1e-6) + 1) * every)
                r = max(0.1, min(r, float(self.cue.time(edge)) - t + 0.06))
            order = e.midi if up else e.midi[::-1]
            for k, m in enumerate(order):
                top = k == len(order) - 1
                self.strike(t + k * spread * (1 + self.rng.normal(0, 0.12)), m, v - (0 if top or len(order) == 1 else 0.05),
                            r, damp, dark, inst, soft=soft)

    def groove(self, inst, pattern, at, step=0.25, times=1, dyn=1.0, swing=0.0, ring=None, damp=0.1, bend=None, midi=None):
        """A rhythm as text: 1-9 is a hit of that force, x is 6, a dot is a rest. swing delays every second step."""
        f = N.curve(dyn) if not np.isscalar(dyn) else (lambda b: dyn)
        pat = pattern.replace(' ', '').replace('|', '')
        for r in range(times):
            for i, c in enumerate(pat):
                if c == '.':
                    continue
                b = at + (r * len(pat) + i + (swing if i % 2 else 0)) * step
                v = (0.67 if c == 'x' else int(c) / 9) * float(f(b)) + self.rng.normal(0, 0.035)
                self.strike(self.when(b), midi, v, ring, damp, inst=inst, bend=bend)

    # ---- held notes --------------------------------------------------------------------------------------------
    def sing(self, evs, dyn=0.6, arch=0.10, swell=0.08, fade=0.09, release=0.28, lead=0.20, slide=0.16, scoop=0.0,
             vib=None, layer=0.0, inst=None, tie=False, detach=0.92, breath=0.0, stac=None):
        """A melody on a held instrument: slurs overlap, slides bend, phrases rise and fall.

        arch: how much a phrase grows towards its middle; swell: the same inside a long note; vib: (Hz, cents, delay)
        for recordings without vibrato; breath: how much of a breath noise comes with every tongued note; stac: the
        instrument with the real short notes, used for the notes marked with a dot.
        """
        inst = inst or self.inst
        f = N.curve(dyn) if not np.isscalar(dyn) else (lambda b: np.full(np.shape(b), float(dyn)))
        evs = sorted(evs, key=lambda e: e.beat)
        if tie:
            evs = tied(evs)
        if stac:
            self.hit([e._replace(tags=e.tags.replace('.', '')) for e in evs if '.' in e.tags], dyn, inst=stac, stress=0.04)
            evs = [e for e in evs if '.' not in e.tags]
        phrases, cur = [], []
        for e in evs:
            if cur and (e.beat > cur[-1].beat + cur[-1].dur + 0.02 or ',' in cur[-1].tags):
                phrases.append(cur)
                cur = []
            cur.append(e)
        phrases += [cur] if cur else []
        for ph in phrases:
            if breath:
                self.hiss(ph, f, breath)
            self.phrase(ph, f, inst, arch, swell, fade, release, lead, slide, scoop, vib, layer, detach, breath)

    def phrase(self, ph, f, inst, arch, swell, fade, release, lead, slide, scoop, vib, layer, detach, breath):
        cue = self.cue
        ts = [self.when(e.beat) for e in ph]
        tz = float(cue.time(ph[-1].beat + ph[-1].dur))
        mean = np.mean([e.midi[0] for e in ph])
        for k, e in enumerate(ph):
            slur_in = k > 0 and any(c in ph[k - 1].tags for c in '~/')
            slur_out = k < len(ph) - 1 and any(c in e.tags for c in '~/')
            nxt = ts[k + 1] if k < len(ph) - 1 else tz
            m, v0 = e.midi[0], float(f(e.beat + e.dur * 0.4))
            v0 += 0.10 * ('>' in e.tags) - 0.12 * ('?' in e.tags)
            s = bank().pick(inst, m + self.shift, float(np.clip(v0 + self.rng.normal(0, 0.03), 0, 1)), self.rng, layer)
            if slur_in:
                src, t0, fin = min(s['att'] + self.rng.uniform(0.05, 0.3), max(s['att'], s['end'] - 1.5)), ts[k] - fade / 2, fade
            else:
                ld = min(s['att'] - s['on'], lead)
                cut = s['att'] - s['on'] > lead
                src, t0, fin = s['att'] - ld, ts[k] - 0.7 * ld, (0.6 * ld if cut else 0.006)
            if slur_out:
                t1, fout = nxt + fade / 2, fade
            else:
                body = (nxt - ts[k]) * (0.5 if '.' in e.tags else (detach if k < len(ph) - 1 else 1.0))
                fout = release if not '.' in e.tags else release * 0.6
                t1 = ts[k] + body + fout * 0.8
            n = int(max(t1 - t0, fin + fout + 0.02) * SR)
            t = t0 + np.arange(n) / SR
            bend = np.zeros(n)
            if slur_in:
                g = slide * min(1.5, 0.6 + abs(m - ph[k - 1].midi[0]) / 8) if '/' in ph[k - 1].tags else min(0.05, fade * 0.7)
                bend += (ph[k - 1].midi[0] - m) * (1 - smooth((t - ts[k] + g / 2) / g))
            elif scoop:
                bend -= scoop * np.exp(-np.maximum(0, t - t0) / 0.05)
            if slur_out:
                g = slide * min(1.5, 0.6 + abs(ph[k + 1].midi[0] - m) / 8) if '/' in e.tags else min(0.05, fade * 0.7)
                bend += (ph[k + 1].midi[0] - m) * smooth((t - nxt + g / 2) / g)
            if vib:
                hz, cents, delay = vib
                on = smooth((t - ts[k] - delay) / 0.6)
                ph0 = np.cumsum(hz * (1 + 0.06 * np.sin(2 * np.pi * 0.7 * t + k)) / SR) * 2 * np.pi
                bend += on * cents / 100 * np.sin(ph0)
            wander = np.interp(t, np.linspace(t0, t0 + n / SR, 6), self.rng.normal(0, 0.022, 6))
            semis = m - s['true'] + self.tune + bend + wander
            x = self.hold(s, src, 2 ** (semis / 12), n)
            b = cue.beat(np.linspace(t[0], t[-1], 64))
            lev = f(b)
            u = np.clip((np.linspace(t[0], t[-1], 64) - ts[0]) / max(0.2, tz - ts[0]), 0, 1)
            lev = lev + arch * (np.sin(np.pi * u ** 1.15) - 0.6) + np.clip((m - mean) * 0.008, -0.05, 0.06)
            if e.dur > 1:
                w = np.clip((np.linspace(t[0], t[-1], 64) - ts[k]) / max(0.2, nxt - ts[k]), 0, 1)
                lev = lev + swell * (np.sin(np.pi * w ** 0.9) - 0.5)
            lev = np.clip(lev + 0.10 * ('>' in e.tags) - 0.10 * ('?' in e.tags), 0.02, 1.08)
            g = np.interp(t, np.linspace(t[0], t[-1], 64), REF - s['loud'] - (1 - lev) * RANGE_SUS)
            env = np.sin(np.pi / 2 * np.clip((t - t0) / fin, 0, 1))
            env = env * np.cos(np.pi / 2 * np.clip((t - (t[-1] - fout)) / fout, 0, 1))
            self.add((x * (env * db(g)).astype(np.float32)[:, None]), t0)
            self.onsets.append(round(ts[k], 4))
            if breath and not slur_in:
                self.puff(ts[k], breath * (0.5 + v0))

    def hold(self, s, src, ratio, n):
        """A held note of any length: when the recording runs out, a second bow enters under the first."""
        out = np.zeros((n, 2), np.float32)
        ratio = np.broadcast_to(ratio, (n,))
        i, xf = 0, int(0.45 * SR)
        first = True
        while i < n:
            r = float(np.mean(ratio[i:i + SR]))
            have = int(max(0.6, (s['end'] - 0.15 - src) / r) * SR)
            k = min(n - i, have)
            y = read(s, src, ratio[i:i + k], k)
            if not first:
                w = min(xf, k)
                y[:w] *= np.sin(np.linspace(0, np.pi / 2, w))[:, None].astype(np.float32)
            last = i + k >= n
            if not last:
                w = min(xf, k)
                y[-w:] *= np.cos(np.linspace(0, np.pi / 2, w))[:, None].astype(np.float32)
            out[i:i + k] += y
            if last:
                break
            i += k - min(xf, k)
            src = min(s['att'] + self.rng.uniform(0.3, 0.9), max(s['att'], s['end'] - 2.0))
            first = False
        return out

    def hiss(self, ph, f, level):
        """The air that runs beside the tone of a wooden flute, for one phrase."""
        a, b = float(self.cue.time(ph[0].beat)) - 0.10, float(self.cue.time(ph[-1].beat + ph[-1].dur)) + 0.25
        n = int((b - a) * SR)
        x = sosfiltfilt(butter(1, [1400, 4200], 'band', fs=SR, output='sos'), self.rng.normal(0, 1, (n, 2)), axis=0)
        t = np.linspace(a, b, max(40, int((b - a) * 40)))
        lev = np.asarray(f(self.cue.beat(t)), dtype=float) + gaussian_filter1d(self.rng.normal(0, 0.5, len(t)), 4)
        for e in ph:                  # each tone starts with more air than it keeps
            lev = lev + 0.35 * np.exp(-np.maximum(0, t - float(self.cue.time(e.beat))) / 0.25) * (t >= float(self.cue.time(e.beat)) - 0.03) - 0.05
        env = np.interp(np.arange(n), np.linspace(0, n, len(t)), db(REF - 19 - (1 - lev) * 22) * level)
        env = env * smooth(np.arange(n) / (0.16 * SR)) * smooth((n - np.arange(n)) / (0.5 * SR))
        self.add((x * env[:, None]).astype(np.float32), a)

    def puff(self, t, level):
        n = int(0.16 * SR)
        x = self.rng.normal(0, 1, (n, 2)).astype(np.float32)
        x = sosfiltfilt(butter(2, [900, 5200], 'band', fs=SR, output='sos'), x, axis=0)
        u = np.arange(n) / n
        self.add((x * (np.sin(np.pi * u ** 0.6) ** 2)[:, None] * db(REF - 14) * level).astype(np.float32), t - 0.05)


def tied(evs):
    """Join a note to the next one when it is the same pitch without a gap, so that common tones stay."""
    out = []
    for e in evs:
        if out and out[-1].midi == e.midi and abs(out[-1].beat + out[-1].dur - e.beat) < 0.01 and '>' not in e.tags:
            out[-1] = out[-1]._replace(dur=out[-1].dur + e.dur, tags=e.tags)
        else:
            out.append(e)
    return out


def hash_(text):
    h = 2166136261
    for c in text.encode():
        h = (h ^ c) * 16777619 % 2 ** 32
    return h


class Cue:
    def __init__(self, name, seconds, tempo, meter=4, loop=False):
        self.used = set()
        self.name, self.seconds, self.tempo, self.meter, self.loop = name, seconds, tempo, meter, loop
        self.n = int(round(seconds * SR))
        self.tracks, self.sections, self.hits, self.stops = OrderedDict(), [], [], []
        self.space = dict(size=1.0, rt=2.1, late=-15.0, early=-9.0)
        self.voice_room = []          # (from second, to second, dB): a dip at 1-4 kHz where a voice speaks
        self.hush = []                # (from second, to second): real silence, also in the hall
        self.about = {}

    def time(self, beat):
        return self.tempo(beat)

    def beat(self, sec):
        return self.tempo.beat(sec)

    def weight(self, beat):
        """How much a beat leans: the first of a bar most, off-beats least."""
        x = beat % self.meter
        return 1.0 if x < 0.02 else (0.35 if abs(x - self.meter / 2) < 0.02 else (0.0 if abs(x % 1) < 0.02 else -0.5))

    def track(self, name, inst=None, **kw):
        self.tracks[name] = Track(self, name, inst or name, **kw)
        return self.tracks[name]

    def choir(self, prog, seats, dyn, bow=True, **kw):
        """Chords for a section. seats: one track per voice, low to high; common tones are held. bow: every change is
        a new stroke (it speaks), otherwise a slur (it melts)."""
        for v, tr in enumerate(seats):
            if tr is None:
                continue
            evs = []
            for b, d, ms in prog:
                if v < len(ms) and ms[v] is not None:
                    evs.append(N.Ev(b, d, (ms[v],), '' if bow else '~'))
            if evs:
                tr.sing(evs, dyn=dyn, tie=True, **{**dict(arch=0.03, swell=0.05, fade=0.16, release=0.38, lead=0.3, detach=1.0), **kw})

    def section(self, name, a, b, what, beats=True):
        """Name a part of the cue, from beat a to beat b (or seconds)."""
        ta, tb = (float(self.time(a)), float(self.time(b))) if beats else (a, b)
        self.sections.append({'name': name, 'start': round(ta, 3), 'end': round(min(tb, self.seconds), 3), 'what': what})
