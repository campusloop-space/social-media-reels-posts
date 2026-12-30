"""Writing music as text: notes, chords, and a tempo that breathes.

A line is written as "D4:1 G4:1~ A4:.5 | D5:3 r:1 [D4 F4 A4]:2". The number is the length in beats and stays until it
changes. Marks after it: ~ slur to the next note, / slide to the next note, . short, > accent, , a breath after it,
? softer.
"""
import re
from collections import namedtuple

import numpy as np

Ev = namedtuple('Ev', 'beat dur midi tags')
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
TOKEN = re.compile(r'(\[[^\]]+\]|[A-G][#b]?-?\d|r)(?::(\d*\.?\d+(?:/\d+)?))?([~/.>,?]*)$')


def midi(name):
    m = re.match(r'([A-G])([#b]?)(-?\d)$', name)
    if not m:
        raise ValueError(f'not a note: {name}')
    return 12 * (int(m[3]) + 1) + PC[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]


def beats(text):
    a, _, b = text.partition('/')
    return float(a) / float(b) if b else float(a)


def line(text, at=0.0, shift=0):
    """The events of a written line that starts at beat `at`, moved by `shift` semitones."""
    out, b, d = [], float(at), 1.0
    for tok in re.findall(r'\[[^\]]+\]\S*|[^\s|]+', text):
        m = TOKEN.match(tok)
        if not m:
            raise ValueError(f'cannot read {tok!r}')
        d = beats(m[2]) if m[2] else d
        if m[1] != 'r':
            names = m[1].strip('[]').split()
            out.append(Ev(b, d, tuple(midi(n) + shift for n in names), m[3]))
        b += d
    return out


def length(text):
    d, s = 1.0, 0.0
    for tok in re.findall(r'\[[^\]]+\]\S*|[^\s|]+', text):
        m = TOKEN.match(tok)
        d = beats(m[2]) if m[2] else d
        s += d
    return s


def chords(text, at=0.0):
    """Chords for a choir of players, low to high: "D2 A2 F3 A3 D4 :4 / Bb1 ... :4". '-' is a silent player."""
    out, b = [], float(at)
    for part in text.replace('\n', ' ').split('/'):
        names, _, d = part.partition(':')
        if not names.strip():
            continue
        d = float(d)
        out.append((b, d, [None if n == '-' else midi(n) for n in names.split()]))
        b += d
    return out


def shifted(evs, beats_=0.0, semis=0, stretch=1.0):
    t0 = evs[0].beat if evs else 0
    return [Ev(t0 + (e.beat - t0) * stretch + beats_, e.dur * stretch, tuple(m + semis for m in e.midi), e.tags) for e in evs]


def curve(points):
    """A line through (beat, value) points, as a function."""
    xs, ys = zip(*points)
    return lambda b: np.interp(b, xs, ys)


class Tempo:
    """Beats to seconds.

    marks:   (beat, bpm) points; the tempo moves in a straight line between them (the same beat twice is a jump).
    phrases: (first beat, last beat, depth): a little slower at both ends of the phrase, faster in the middle.
    holds:   (beat, seconds): the music waits this long before that beat, spread over the beat before it.
    pins:    (beat, second): that beat falls on exactly that second.
    """
    STEP = 1 / 48

    def __init__(self, marks, end, phrases=(), holds=(), pins=()):
        b = np.arange(0, end + 16, self.STEP)
        mid = b + self.STEP / 2
        xs = [m[0] + i * 1e-7 for i, m in enumerate(marks)]
        spb = 60 / np.interp(mid, xs, [m[1] for m in marks])
        for a, z, depth in phrases:
            u = (mid - a) / (z - a)
            spb *= np.where((u >= 0) & (u < 1), 1 + depth * np.cos(2 * np.pi * u), 1)
        for at, sec in holds:
            w = np.where((mid < at) & (mid > at - 1), np.sin(np.pi / 2 * (mid - at + 1)) ** 2, 0)
            spb += w * sec / (w.sum() * self.STEP)
        t = np.concatenate([[0], np.cumsum(spb * self.STEP)])
        self.b = np.concatenate([b, [b[-1] + self.STEP]])
        if pins:
            pins = [(0, 0.0)] + [p for p in pins if p[0] > 0]
            raw = [np.interp(p[0], self.b, t) for p in pins]
            want = [p[1] for p in pins]
            k = (want[-1] - want[-2]) / (raw[-1] - raw[-2])
            raw.append(t[-1] + 1)
            want.append(want[-1] + (raw[-1] - raw[-2]) * k)
            self.warps = [round((want[i + 1] - want[i]) / (raw[i + 1] - raw[i]), 3) for i in range(len(want) - 1)]
            t = np.interp(t, raw, want)
        self.t = t

    def __call__(self, beat):
        return np.interp(beat, self.b, self.t)

    def beat(self, sec):
        return np.interp(sec, self.t, self.b)
