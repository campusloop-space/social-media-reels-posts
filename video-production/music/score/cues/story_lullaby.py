"""story-lullaby: a waltz that cannot keep its eyes open. A low horn and a plucked bass sway, a bassoon snores at the start of
every phrase, a vibraphone nods off in half steps. At the turn the snoring is breathing, and the same tune is a real lullaby."""
from engine import Cue
from notes import Tempo, chords, line

from . import kit
from .themes import LULLABY_A, LULLABY_B, LULLABY_C

LATE = .012          # everybody plays a hair after the bar line, so that a cut on the bar never clips a note
# (bass note, the two notes on beats two and three) for each bar
SWAY_A = [('Ab1', 'C4 Eb4'), ('Bb1', 'Db4 F4'), ('C2', 'C4 Eb4'), ('Eb2', 'Bb3 Db4')]
SWAY_B = [('F2', 'Ab3 C4'), ('Db2', 'Ab3 C4'), ('Eb2', 'Bb3 Db4'), ('Ab1', 'C4 Eb4')]
SWAY_C = [('Db2', 'Ab3 F4'), ('Ab1', 'C4 Eb4'), ('Bb1', 'Ab3 D4'), ('Eb2', 'G3 Db4')]


def write():
    tempo = Tempo([(0, 96), (66, 96), (72, 84), (77, 62), (78, 58), (78, 74), (102, 75), (109, 68), (111, 63), (120, 61)], 120, meter_phrases(),
                  holds=[(78, .35), (111, .2)], pins=[(78, 51.0), (119, 86.0)])
    c = Cue('story-lullaby', 86, tempo, meter=3)
    c.space = dict(size=0.85, rt=1.9, late=-12.0, early=-8.0)
    T = c.track
    vib = T('vibraphone', 'vibes', gain=4, pan=-.2, depth=.18, width=.7, wet=0, high=6000, dip=-2, loose=.008, lag=LATE)
    tuba = T('low_horn', 'horn_stac', gain=1, pan=.2, depth=.25, width=.6, wet=-1, high=2500, loose=.007, lag=LATE)
    bass = T('bass', 'cbs_pizz', gain=-1, pan=.3, depth=.2, wet=-2, loose=.007, lag=LATE)
    pah = T('viola_pizz', 'vla_pizz', gain=0, pan=.15, depth=.22, wet=0, air=2, loose=.008, lag=LATE)
    bsn = T('bassoon', 'bsn', gain=1, pan=.12, depth=.16, width=.5, wet=-1, air=1, loose=.006, lag=LATE)
    rasp = T('snore_in', 'vcl_trem', gain=1, pan=.12, depth=.16, width=.4, wet=-2, high=700, lag=LATE)
    clr = T('clarinet', 'clar', gain=-2, pan=-.06, depth=.22, width=.5, wet=0, loose=.006, lag=LATE)
    brush = T('brush', 'shaker', gain=-15, pan=-.4, depth=.25, wet=-3, loose=.006, lag=LATE)
    wood = T('nose', 'wood_lo', gain=-5, pan=.35, depth=.25, wet=-2, loose=.004, lag=LATE)
    horn = T('horn', 'horn', gain=-4, pan=-.25, depth=.45, width=.8, wet=1, high=3000, lag=LATE)
    harp = kit.harp(c, 1, 1)
    harp.track.lag = LATE
    st = kit.strings(c, -3)
    for tr in vars(st).values():
        tr.lag = LATE

    def snore(b, v=.6, take=True):
        """In: a shaking low string slides up. Out: the bassoon sinks from the fifth to A flat, with a breath of air."""
        if take:
            rasp.sing(line('Eb2:.7/ Ab2:.75', b - 1.5), [(b - 1.5, v - .35), (b - .1, v)], arch=0, swell=0, slide=.55, release=.07, lead=.1)
        bsn.sing(line('Eb3:.45/ Ab2:1.6', b), [(b, v + .05), (b + 2, v - .35)], arch=0, swell=0, slide=.5, release=.25, scoop=.3)
        bsn.puff(float(c.time(b + .35)), .5)

    def sway(bars, at, dyn, brushes=True):
        for i, (root, two) in enumerate(bars):
            b = at + 3 * i
            tuba.hit(line(f'{root}:.8', b), dyn, ring=.42, damp=.1)
            bass.hit(line(f'{root}:1', b), dyn, ring=.8, damp=.15)
            pah.hit(line(f'r:1 [{two}]:.5 [{two}]:.5', b)[:1] + line(f'[{two}]:.5', b + 2), kit.less(dyn, .16), ring=.32, spread=.01)
            if brushes:
                brush.groove('shaker', '..5.35', b, .5, 1, .7)

    def nod(text, at, dyn, **k):
        vib.hit(line(text, at), dyn, **{**dict(damp=.28, vary=.03), **k})

    # 0-4 s: somebody is asleep already
    snore(0, .66, take=False)
    snore(6, .62)
    sway([SWAY_A[0], SWAY_A[3]], 0, .54)
    nod('r:1 Eb5:1 C5:1 | r:1 Db5:1 Bb4:1', 0, .44)
    # 4-19 s: the vibraphone nods off, one half step after the other
    sway(SWAY_A + SWAY_B, 6, .54)
    nod(LULLABY_A, 6, .56)
    nod(LULLABY_B, 18, .54)
    snore(18, .56)
    # 19-26 s: the bassoon talks in its sleep
    sway(SWAY_C, 30, .54)
    bsn.sing(line('Db3:1. F3:1. Ab3:1. | C4:2~ Ab3:1. | D3:1. F3:1. Bb3:1. | G3:2~ Eb3:.6', 30), .58, stac='bsn_stac', release=.14, fade=.06, detach=.85)
    nod('r:3 | r:1 Eb5:1 C5:1 | r:3 | r:1 Db5:1 Bb4:1', 30, .42)
    wood.groove('wood_lo', '....4.|......|....4.|......', 30, .5, 1, .6)
    # 26-41 s: two of them now
    snore(42, .60)
    sway(SWAY_A + SWAY_B, 42, .56)
    clr.sing(line('Eb4:2~ D4:1 | Db4:2~ Bb3:1 | C4:2~ B3:1 | Bb3:3 | Ab3:1~ C4:1~ F4:1 | Eb4:2~ C4:1 | Db4:1~ Bb3:1~ G3:1 | Ab3:2.5', 42), .52, fade=.07, release=.25, detach=.92)
    nod(LULLABY_A, 42, .52)
    nod(LULLABY_B, 54, .54)
    snore(54, .56)
    # 41-51 s: slower, slower, and then nobody is awake
    snore(66, .52)
    sway([SWAY_A[0], SWAY_A[1]], 66, [(66, .48), (72, .38)])
    sway([SWAY_A[2]], 72, .34, brushes=False)
    nod(LULLABY_A.split('|')[0] + '|' + LULLABY_A.split('|')[1], 66, [(66, .48), (72, .38)])
    nod('C5:3', 72, .34)
    bass.hit(line('Eb2:2', 75), .34, ring=1.4, damp=.3)
    nod('Bb4:2', 75, .26)

    # 51-86 s: the same tune, for somebody
    sing = [(78, .44), (88, .50), (90, .54), (100, .62), (105, .52), (111, .36)]
    nod(LULLABY_A, 78, sing)
    nod(LULLABY_C, 90, [(90, .34), (102, .36)])
    nod(LULLABY_B, 102, sing)
    rock = ('Ab2 Eb3 Ab3 C4 Ab3 Eb3|Bb2 F3 Ab3 Db4 Ab3 F3|C3 Eb3 Ab3 C4 Ab3 Eb3|Eb3 G3 Bb3 Db4 Bb3 G3|Ab2 Eb3 Ab3 C4 Ab3 Eb3|Db3 F3 Ab3 Db4 Ab3 F3|'
            'C3 Eb3 Ab3 C4 Ab3 Eb3|Bb2 F3 Ab3 Eb3 G3 Bb3|F2 C3 Ab3 C4 Ab3 C3|Db3 F3 Ab3 C4 Ab3 F3|Eb3 G3 Bb3 Db4 Bb3 G3')
    for i, bar in enumerate(rock.split('|')):
        harp(' '.join(f'{n}:.5' for n in bar.split()), 78 + 3 * i, [(78, .40), (98, .50), (110, .38)], ring=2.0, every=1.5 if i == 7 else 3)
    c.choir(chords('Ab1 Eb3 Ab3 C4 :3 / Bb1 F3 Ab3 Db4 :3 / C2 Eb3 Ab3 C4 :3 / Eb2 Bb2 G3 Db4 :3 / Ab1 Eb3 Ab3 C4 :3 / Db2 Ab2 Ab3 F4 :3 / C2 Ab2 Ab3 Eb4 :3 / '
                   'Bb1 Bb2 F3 Db4 :1.5 / Eb2 Bb2 G3 Db4 :1.5 / F2 C3 Ab3 C4 :3 / Db2 Ab2 F3 C4 :3 / Eb2 Bb2 G3 Db4 :3 / Ab1 Eb3 Ab3 C4 :8', 78),
            [st.cb, st.vc, st.va, st.v2], [(78, .18), (88, .34), (94, .52), (102, .46), (108, .38), (111, .30), (118, .02)], bow=False)
    line_a = 'Eb4:2~ D4:1~ | Db4:2~ Bb3:1~ | C4:2~ B3:1~ | Bb3:3'
    clr.sing(line(line_a, 78), [(78, .34), (84, .44), (90, .34)], fade=.10, release=.5, detach=.98, arch=.06)
    top = 'Eb5:2~ F5:1~ | Ab5:2~ F5:1~ | Eb5:2~ C5:1~ | Db5:2~ Bb4:1 | Ab4:1~ C5:1~ F5:1~ | Eb5:2~ C5:1~ | Db5:1~ Bb4:1~ G4:1~ | Ab4:4'
    swell = [(90, .46), (94, .64), (99, .54), (104, .60), (110, .40), (113, .22), (115, .04)]
    st.v1.sing(line(top, 90), swell, fade=.11, release=.7, detach=.98, arch=.06)
    st.leader.sing(line(top, 90), [(b, v - .04) for b, v in swell], fade=.10, release=.7, detach=.98, arch=.06, scoop=.12)
    st.v1low.sing(line(top, 90, -12), swell, fade=.11, release=.7, detach=.98, arch=.06)
    horn.sing(line('Eb3:3~ | F3:3~ | Eb3:3~ | G3:2 r:1 | Eb3:3~ | F3:3~ | Eb3:3~ | F3:1.5~ G3:1.5 | Ab3:3~ | F3:3~ | G3:3 | Ab3:4', 78), [(78, .24), (94, .44), (105, .40), (114, .06)],
              fade=.14, release=.7, detach=1, arch=.04)
    bass.hit(line('Ab1:3 | Bb1:3 | C2:3 | Eb2:3 | Ab1:3 | Db2:3 | C2:3 | Bb1:1.5 Eb2:1.5 | F2:3 | Db2:3 | Eb2:3 | Ab1:6', 78), [(78, .40), (98, .48), (111, .42)], ring=2.0, damp=.4)
    # what was a snore is breath now: in, and out
    bsn.sing(line('Ab2:2.4 r:3.6 | Ab2:2.4 r:3.6 | Ab2:2.4 r:3.6 | Ab2:2.4 r:3.6 | r:3 | r:3 | r:3 | r:3', 84), .30, arch=.16, release=.6, lead=.4)
    harp('[Ab2 Eb3 C4]:6', 111, .36, ring=7, spread=.08)
    nod('r:1.5 Eb5:.75 C5:.75 Ab5:4', 111, .26, ring=6)
    bsn.sing(line('Eb3:.5/ Ab2:2.2', 113.5), [(113.5, .34), (116.2, .06)], arch=0, slide=.6, release=.5, lead=.3)          # one last snore, answered

    c.voice_room = [(0, 86, -3.0)]
    for name, a, b, what in (('asleep', 0, 6, 'a snore and a swaying bass'), ('nodding', 6, 30, 'the tune on the vibraphone, a snore at every phrase'),
                             ('talks-in-its-sleep', 30, 42, 'the bassoon answers'), ('two-of-them', 42, 66, 'clarinet and vibraphone'),
                             ('nobody-awake', 66, 78, 'slower, softer, then nothing'), ('lullaby', 78, 90, 'the same tune, true: vibraphone, harp, low strings'),
                             ('for-somebody', 90, 111, 'violins carry it, the snore is breath'), ('soft-end', 111, 119, 'last chord, one small snore, it rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(6), 'what': 'the tune begins'}, {'at': 51.0, 'what': 'the lullaby begins'}, {'at': t(90), 'what': 'violins'}, {'at': t(111), 'what': 'last chord'}]
    c.stops = [{'from': t(76.6), 'to': 51.0, 'what': 'nobody is awake'}]
    c.about = {'key': 'A flat major', 'bpm': [96, 74], 'meter': '3/4', 'turn': 51.0, 'melody': 'Eb D Db Bb, C B Bb', 'use': 'sleep, snoring, somebody who stays awake for somebody', 'glue': (0.0, 1.9)}
    return c


def meter_phrases():
    return [(6, 18, .03), (18, 30, .03), (30, 42, .02), (42, 54, .03), (54, 66, .03), (78, 90, .05), (90, 102, .05), (102, 111, .04)]
