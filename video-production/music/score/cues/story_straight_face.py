"""story-straight-face: a very serious march for very silly rules. Three stamps on a form, a nose in the air, a bell on the
counter, everything exactly on time. At the turn it takes its hat off, and the three stamps are three kind words."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from . import kit
from .themes import STRAIGHT_A, STRAIGHT_B, STRAIGHT_C, STRAIGHT_D, STRAIGHT_E, STRAIGHT_F, STRAIGHT_WARM

LATE = .010          # everybody plays a hair after the bar line, so that a cut on the bar never clips a note
EXACT = dict(loose=.0015, lag=LATE)
# (four steps of the bass, the chord of the first and of the second half) for each bar
MARCH_A = [('Bb1 F2 Bb1 F2', 'D4 F4', 'D4 F4'), ('F1 A1 Bb1 D2', 'Eb4 A4', 'D4 F4'), ('C2 G2 C2 G2', 'Eb4 G4', 'Eb4 G4'), ('F2 C2 F1 A1', 'Eb4 A4', 'Eb4 A4')]
MARCH_B = [('Bb1 F2 Bb1 F2', 'D4 F4', 'D4 F4'), ('Bb1 Ab1 G1 Eb2', 'D4 F4', 'Eb4 Bb4'), ('C2 Eb2 F2 D2', 'Eb4 G4', 'D4 F4'), ('F1 A1 Bb1 F1', 'Eb4 A4', 'D4 F4')]
MARCH_C = [('G1 D2 G1 D2', 'D4 G4', 'D4 G4'), ('C2 E2 F2 C2', 'E4 Bb4', 'F4 A4'), ('Eb2 Bb1 Eb2 Bb1', 'Eb4 G4', 'Eb4 G4'), ('C2 E2 F2 A1', 'E4 Bb4', 'F4 A4')]


def write():
    tempo = Tempo([(0, 112), (80, 112), (84, 98), (88, 66), (88, 67), (104, 68), (114, 62), (116, 59), (124, 58)], 124,
                  phrases=[(88, 104, .04), (104, 116, .04)], holds=[(88, .6), (116, .15)], pins=[(88, 49.8), (124, 83.0)])
    c = Cue('story-straight-face', 83, tempo)
    c.space = dict(size=0.75, rt=1.4, late=-13.0, early=-8.0)
    T = c.track
    bsn = T('bassoon', 'bsn', gain=3, pan=.06, depth=.14, width=.5, wet=-1, air=2, **EXACT)
    clr = T('clarinet', 'clar', gain=-2, pan=-.18, depth=.22, width=.5, wet=-1, air=1, **EXACT)
    flt = T('flute', 'flute_stac', gain=-7, pan=-.3, depth=.3, width=.5, dip=-3, **EXACT)
    brass = T('horns', 'horn_stac', gain=-3, pan=-.3, depth=.35, width=.8, high=3500, **EXACT)
    bass = T('bass', 'cbs_pizz', gain=2, pan=.3, depth=.15, wet=-3, air=3, **EXACT)
    low = T('cello_pizz', 'vcl_pizz', gain=2, pan=.38, depth=.18, wet=-2, air=3, **EXACT)
    vio = T('viola_pizz', 'vla_pizz', gain=0, pan=.16, depth=.2, wet=-2, air=3, **EXACT)
    tun = T('tune_pizz', 'vln_pizz', gain=0, pan=-.42, depth=.18, wet=-1, air=3, **EXACT)
    stamp = T('stamp', 'wood_lo', gain=6, pan=.24, depth=.14, wet=-3, tune=-3, dip=-4, **EXACT)
    drum = T('side_drum', 'cajon_hi', gain=0, pan=-.12, depth=.24, wet=-3, tune=3, dip=-5, **EXACT)
    boot = T('boots', 'frame_lo', gain=0, pan=0, depth=.22, wet=-3, **EXACT)
    bell = T('counter_bell', 'glock', gain=-2, pan=.45, depth=.25, wet=1, **EXACT)
    harp = kit.harp(c, 0, 1)
    harp.track.lag = LATE
    st = kit.strings(c, -3)
    for tr in vars(st).values():
        tr.lag = LATE
    dry = dict(stac='bsn_stac', release=.10, fade=.04, detach=.8, arch=.04)
    reed = dict(stac='clar_stac', release=.10, fade=.04, detach=.8, arch=.04)

    def march(bars, at, dyn, chord=True):
        """Left, right, left, right, and the violas a nod behind every second step."""
        for i, (steps, one, two) in enumerate(bars):
            b = at + 4 * i
            text = ' '.join(f'{n}:1' for n in steps.split())
            bass.hit(line(text, b), dyn, ring=.34, damp=.07, vary=.02)
            low.hit(line(text, b, 12), kit.less(dyn, .14), ring=.24, damp=.06, vary=.02)
            if chord:
                vio.hit(line(f'r:1.5 [{one}]:.5 r:1.5 [{two}]:.5', b, -12 if one.startswith('E4') else 0), kit.less(dyn, .16), ring=.18, spread=.003, vary=.02)

    def office(at, bars, dyn, boots=True):
        """Three stamps, a step, and the drum that announces the next form."""
        for i in range(bars):
            b = at + 4 * i
            stamp.groove('wood_lo', '777...4.' if i % 2 == 0 else '4.4.7...', b, .5, 1, dyn, ring=.16, damp=.04)
            drum.groove('cajon_hi', '......4.45......' if i % 2 == 0 else '..........4.4455', b, .25, 1, dyn, ring=.09, damp=.03)
            if boots:
                boot.groove('frame_lo', '6...5...', b, .5, 1, dyn, ring=.22, damp=.06)

    # 0-4 s: the bell on the counter, three stamps, the nose, the bell
    first = 'Bb3:.5. Bb3:.5. Bb3:.5. r:.5 F4:.75 E4:.25 F4:1. | Bb3:.5. Bb3:.5. Bb3:.5. r:.5 F3:1. r:1'
    bsn.sing(line(first, 0, -12), .70, **dry)
    march([MARCH_A[0], ('Bb1 r F1 A1'.replace('r', 'D2'), 'D4 F4', 'Eb4 A4')], 0, .56, chord=False)
    office(0, 2, .80, boots=False)
    bell.hit(line('F6:1 | r:3 F6:1', 0), .46, ring=1.6, damp=.2)
    # 4-21 s: the form is read aloud, once in the cellar and once with a clerk an octave higher
    march(MARCH_A + MARCH_B, 8, .60)
    office(8, 8, .80, boots=False)
    low_part, high_part = STRAIGHT_A + '|' + STRAIGHT_B, STRAIGHT_C + '|' + STRAIGHT_D
    bsn.sing(line(low_part, 8, -12), .70, **dry)
    bsn.sing(line(high_part, 24, -12), .72, **dry)
    clr.sing(line(high_part, 24), .60, **reed)
    bell.hit(line('r:3 F6:1', 20), .44, ring=1.6, damp=.2)
    bell.hit(line('r:3 Bb6:1', 36), .42, ring=1.6, damp=.2)
    # 21-30 s: paragraph two
    march(MARCH_C, 40, .58)
    office(40, 4, .74, boots=False)
    second = STRAIGHT_E + '|' + STRAIGHT_F
    clr.sing(line(second, 40), .60, **reed)
    tun.hit(line(second, 40), .46, ring=.24, vary=.02)
    bsn.sing(line('G2:.5. r:1.5 D3:.5. r:1.5 | C3:.5. r:1.5 F3:.5. C3:.5. A2:.5. r:.5 | Eb3:.5. r:1.5 Bb2:.5. r:1.5 | C3:.5. r:1.5 F3:.5. Eb3:.5. C3:.5. r:.5', 40), .58, **dry)
    # 30-39 s: everybody, much too proud
    march(MARCH_A, 56, .66)
    office(56, 4, .90)
    bsn.sing(line(low_part, 56, -12), .78, **dry)
    clr.sing(line(low_part, 56), .66, **reed)
    tun.hit(line(low_part, 56), .56, ring=.26, vary=.02)
    flt.hit(line(low_part, 56, 12), .50, ring=.3, vary=.02)
    brass.hit(line('[F3 D4]:.5 r:1.5 [F3 D4]:.5 r:1.5 | [Eb3 A3]:.5 r:1.5 [D3 Bb3]:.5 r:1.5 | [G3 Eb4]:.5 r:1.5 [G3 Eb4]:.5 r:1.5 | [F3 Eb4]:.5 r:1.5 [F3 Eb4]:.5 r:1.5', 56), .54, ring=.2)
    bell.hit(line('r:3 F6:1', 68), .46, ring=1.6, damp=.2)
    # 39-50 s: once more, but somebody has looked up from the paper
    march(MARCH_A[:2], 72, .56)
    office(72, 2, .74, boots=False)
    bsn.sing(line(STRAIGHT_A, 72, -12), .66, **dry)
    bass.hit(line('C2:1 r:1 C2:1 r:1', 80), [(80, .46), (84, .36)], ring=.4, damp=.1)
    stamp.groove('wood_lo', '55......', 80, .5, 1, .62, ring=.16, damp=.04)          # the third stamp does not come
    bsn.sing(line('C3:.5. C3:.5. r:1 G3:1.2~ F3:.8 | Eb3:1~ C3:1.4', 80), [(80, .56), (86, .34)], stac='bsn_stac', release=.25, fade=.06, arch=.02)
    vio.hit(line('[F3 A3 Eb4]:1', 84), .34, ring=.6, spread=.02)

    # 50-83 s: the hat is off
    song = line(STRAIGHT_WARM, 88)
    warm = [(88, .50), (96, .60), (103, .54), (107, .74), (112, .58), (116, .44), (119, .10)]
    bsn.sing(song, warm, fade=.09, release=.5, detach=.95, arch=.07, swell=.08)
    c.choir(chords('Bb1 F2 D3 Bb3 :4 / G1 G2 D3 Bb3 :4 / Eb2 G2 Eb3 Bb3 :4 / F1 A2 Eb3 C4 :4 / D2 Bb2 F3 D4 :4 / Eb2 Bb2 G3 Eb4 :4 / C2 G2 Bb3 C4 :2 / F1 A2 F3 Eb4 :2 / Bb1 F2 F3 D4 :8', 88),
            [st.cb, st.vc, st.va, st.v2], [(88, .24), (96, .38), (102, .40), (107, .62), (112, .50), (116, .36), (123, .02)], bow=False)
    upper = [e for e in song if e.beat >= 104]
    more = [(104, .44), (108, .62), (112, .46), (116, .30), (120, .04)]
    st.v1.sing(shifted(upper, semis=12), more, fade=.10, release=.6, detach=.98, arch=.06)
    st.leader.sing(shifted(upper, semis=12), more, fade=.09, release=.6, detach=.97, arch=.06, scoop=.12)
    st.v1low.sing(upper, more, fade=.10, release=.6, detach=.98, arch=.06)
    clr.sing(line('r:2 D4:2~ | Bb3:3 r:1 | r:2 Bb3:2~ | A3:3 r:1', 88), [(88, .36), (104, .44)], fade=.10, release=.5, arch=.05)
    for i, bar in enumerate(('Bb2 F3 Bb3 D4 F4 D4 Bb3 F3', 'G2 D3 G3 Bb3 D4 Bb3 G3 D3', 'Eb3 G3 Bb3 Eb4 G4 Eb4 Bb3 G3', 'F2 C3 F3 A3 Eb4 C4 A3 F3', 'D3 F3 Bb3 D4 F4 D4 Bb3 F3',
                             'Eb3 G3 Bb3 Eb4 G4 Eb4 Bb3 G3', 'C3 G3 Bb3 C4 F2 C3 A3 Eb4')):
        harp(' '.join(f'{n}:.5' for n in bar.split()), 88 + 4 * i, [(88, .38), (107, .50), (115, .38)], ring=2.0, every=4 if i < 6 else 2)
    bass.hit(line('Bb1:4 | G1:4 | Eb2:4 | F1:4 | D2:4 | Eb2:4 | C2:2 F1:2 | Bb1:6', 88), .42, ring=2.2, damp=.4)
    harp('[Bb2 F3 D4]:6', 116, .38, ring=7, spread=.07)
    harp('r:2 F4:.5 Bb4:4', 116, .28, ring=6)
    stamp.groove('wood_lo', '333.', 117, .5, 1, .55, ring=.2, damp=.05)               # three small stamps: approved

    c.voice_room = [(0, 83, -3.5)]
    for name, a, b, what in (('stamps', 0, 8, 'three stamps, a nose in the air, a counter bell'), ('the-form', 8, 40, 'the bassoon reads the rule, the clarinet repeats it'),
                             ('paragraph-two', 40, 56, 'clarinet and plucked violins, a grumbling bassoon'), ('proud', 56, 72, 'everybody, with horns and boots'),
                             ('looks-up', 72, 88, 'once more, slower; the third stamp does not come'), ('hat-off', 88, 104, 'the same tune, sung, with low strings and harp'),
                             ('kind', 104, 116, 'violins join'), ('approved', 116, 124, 'last chord, three small stamps, it rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(8), 'what': 'the tune begins'}, {'at': t(56), 'what': 'everybody'}, {'at': 49.8, 'what': 'the hat comes off'}, {'at': t(104), 'what': 'violins'}, {'at': t(116), 'what': 'last chord'}]
    c.stops = [{'from': t(86.8), 'to': 49.8, 'what': 'nobody stamps'}]
    c.about = {'key': 'B flat major', 'bpm': [112, 67], 'turn': 49.8, 'melody': 'Bb Bb Bb, F E F, Eb D C D Bb', 'use': 'silly rules told with a straight face, then kind', 'glue': (0.0, 1.9)}
    return c
