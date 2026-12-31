"""The seats that several cues share: strings, felt piano, harp, a wooden flute, a tanpura."""
from types import SimpleNamespace

import numpy as np

from notes import line


def strings(c, gain=0.0, wet=0.0):
    """Violins left, violas and cellos right, basses behind; a leader and a second desk give the violins a face."""
    t = c.track
    return SimpleNamespace(
        v1=t('violins1', 'vln', gain=gain + 1, pan=-.55, depth=.4, wet=wet),
        leader=t('leader', 'solo_vln', gain=gain - 5, pan=-.42, depth=.3, wet=wet + 1, tune=.01),
        v1low=t('violins1_low', 'vln', gain=gain - 4, pan=-.35, depth=.45, wet=wet, tune=.03, shift=2),
        v2=t('violins2', 'vln', gain=gain - 4, pan=-.25, depth=.45, wet=wet, tune=-.02),
        va=t('violas', 'vla', gain=gain - 3, pan=.22, depth=.42, wet=wet),
        vc=t('cellos', 'vcl', gain=gain - 2, pan=.5, depth=.4, wet=wet),
        vct=t('cellos_tune', 'vcl', gain=gain - 3, pan=.42, depth=.38, wet=wet, tune=.02),
        cb=t('basses', 'cbs', gain=gain - 4, pan=.62, depth=.5, wet=wet))


def felt_piano(c, gain=2, dark=3800, wet=1.0, **kw):
    """An upright with felt between hammer and string: soft layer, dark, chords rolled a little."""
    tr = c.track('piano', 'piano', **{**dict(gain=gain, pan=-.05, depth=.12, width=.8, wet=wet, loose=.004), **kw})

    def play(text, at, dyn, ring=2.8, spread=.028, shift=0, **k):
        k = {**dict(dark=dark, spread=spread, damp=.22, vary=.03, ring=ring, every=None if ring >= 4 else c.meter), **k}
        tr.hit(line(text, at, shift), dyn, **k)
    play.track = tr
    return play


def harp(c, gain=0, wet=1.0):
    tr = c.track('harp', 'harp', gain=gain, pan=-.6, depth=.38, wet=wet)

    def play(text, at, dyn, ring=2.4, shift=0, **k):
        tr.hit(line(text, at, shift), dyn, **{**dict(ring=ring, damp=.2, spread=.045, vary=.04, every=None if ring >= 4 else c.meter), **k})

    def gliss(notes, at, beats_, dyn0, dyn1):
        """A sweep over the strings, note after note."""
        for i, m in enumerate(notes):
            u = i / max(1, len(notes) - 1)
            tr.strike(float(c.time(at + beats_ * u ** .9)) + tr.rng.normal(0, .004), m, dyn0 + (dyn1 - dyn0) * u, 1.8, .3)
    play.track, play.gliss = tr, gliss
    return play


def scale(first, last, steps):
    """MIDI notes from first to last that belong to the pitch classes in steps."""
    r = range(first, last + 1) if last >= first else range(first, last - 1, -1)
    return [m for m in r if m % 12 in steps]


def bansuri(c, gain=0, pan=.12, wet=4.0, name='flute'):
    """A breathy wooden flute that slides: a tenor recorder with air added, and a quiet concert flute under it."""
    a = c.track(name, 'recorder', gain=gain, pan=pan, depth=.3, width=.5, wet=wet, high=7500, lag=.01)
    b = c.track(name + '_under', 'flute_nv', gain=gain - 7, pan=pan + .05, depth=.34, width=.5, wet=wet, high=6500, lag=.014)

    def play(evs, dyn, **k):
        k = {**dict(fade=.07, release=.35, slide=.17, scoop=.35, arch=.10, swell=.12, detach=.98), **k}
        a.sing(evs, dyn, breath=1.0, **k)
        b.sing(evs, dyn, vib=(4.9, 14, .35), **k)
    return play


def tanpura(c, gain=-6, root=38, wet=2.0):
    """Four strings, over and over: fifth, octave, octave, low root. A strummed stick zither with a buzzing bridge."""
    tr = c.track('tanpura', 'strum', gain=gain, pan=-.22, depth=.25, wet=wet, high=6000, loose=.012)

    def play(at, beats_, period, dyn, fifth=7):
        f = np.interp
        k = 0
        steps = [root + fifth, root + 12, root + 12, root]
        while k * period / 4 < beats_:
            b = at + k * period / 4
            d = dyn if np.isscalar(dyn) else float(f(b, *zip(*dyn)))
            tr.strike(tr.when(b), steps[k % 4], d - (.1 if k % 4 in (1, 2) else 0), 60, .4, soft=.012, dark=3400)
            k += 1
    play.track = tr
    return play


def less(dyn, by):
    """Written dynamics (a number or points), a little softer."""
    return [(b, v - by) for b, v in dyn] if isinstance(dyn, list) else dyn - by
