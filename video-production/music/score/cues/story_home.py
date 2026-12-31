"""story-home: a small upright piano and somebody who has only practised on a painted one. Fingers on a table, three notes, a
pause, four notes. At the turn a guitar and strings sit down beside it and the tune is suddenly whole. In C, white keys only."""
from engine import Cue
from notes import Tempo, chords, line

from . import kit
from .themes import HOME_A, HOME_B, HOME_C, HOME_WARM

LATE = .012          # everybody plays a hair after the bar line, so that a cut on the bar never clips a note


def write():
    tempo = Tempo([(0, 80), (52, 80), (60, 74), (64, 60), (64, 70), (80, 72), (90, 66), (92, 62), (100, 60)], 100,
                  phrases=[(8, 24, .03), (24, 40, .03), (40, 56, .03), (64, 80, .04), (80, 92, .04)],
                  holds=[(15, .16), (38, .12), (62, .3), (92, .15)], pins=[(64, 49.5), (100, 82.0)])
    c = Cue('story-home', 82, tempo)
    c.space = dict(size=0.7, rt=1.6, late=-12.0, early=-7.0)
    T = c.track
    piano = kit.felt_piano(c, 6, dark=6200, wet=0, loose=.006, lag=LATE)
    taps = T('fingers', 'cajon_hi', gain=6, pan=.22, depth=.1, wet=-3, tune=4, high=2200, loose=.006, lag=LATE)
    guitar = T('guitar', 'strum', gain=1, pan=.32, depth=.18, width=.8, wet=0, high=5000, dip=-3, loose=.007, lag=LATE)
    low = T('low_plucks', 'vcl_pizz', gain=2, pan=.2, depth=.2, wet=0, high=4000, loose=.007, lag=LATE)
    st = kit.strings(c, -3)
    for tr in vars(st).values():
        tr.lag = LATE

    # ---- 0 to 49 s: one hand, then two. The table answers where the piano does not dare.
    right = [(0, .44), (8, .46), (24, .50), (40, .54), (52, .46), (62, .30)]
    left = [(0, .32), (24, .34), (40, .38), (56, .30), (62, .22)]
    piano('C4:1 E4:1 D4:2 | r:2 B3:1 D4:1', 0, right, ring=2.4)
    piano('C3:4 | G2:4', 0, left, ring=3.0)
    taps.groove('cajon_hi', '......45|5.5.....', 0, .5, 1, .75, ring=.12)
    piano('|'.join((HOME_A, HOME_B, HOME_C)), 8, right, ring=2.4, every=1)
    piano('C3:2 G3:2 | A2:2 E3:2 | F2:2 C3:2 | G2:2 D3:1 B2:1', 8, left, ring=2.6)
    piano('C3:1 G3:1 E3:1 G3:1 | A2:1 E3:1 C3:1 E3:1 | D3:1 A3:1 G2:1 F3:1 | C3:1 G3:1 E3:2', 24, left, ring=2.2)
    piano('A2:1 E3:1 C4:1 E3:1 | E2:1 B2:1 G3:1 B2:1 | F2:1 C3:1 A3:1 C3:1 | G2:1 D3:1 B3:1 D3:1', 40, left, ring=2.4)
    for b, pat in ((8, '.....4.5'), (20, '......44'), (36, '.....445'), (52, '......34')):
        taps.groove('cajon_hi', pat, b, .5, 1, .7, ring=.12)
    # strings like the light in a doorway, from the third phrase on
    c.choir(chords('- A2 E3 - :4 / - G2 E3 - :4 / - A2 F3 - :4 / - G2 D3 - :4', 40), [None, st.vc, st.va, None], [(40, .04), (50, .20), (56, .06)], bow=False)
    # it begins once more, and stops before the note that it does not know
    piano('C4:1 E4:1 D4:2 | C4:1 E4:1.6', 56, right, ring=2.6)
    piano('C3:2 G3:2 | G2:2', 56, left, ring=2.6)
    taps.groove('cajon_hi', '......34|....3...', 56, .5, 1, .6, ring=.12)

    # ---- 49 to 82 s: the piano is real now
    tune = [(64, .50), (76, .58), (80, .68), (88, .52), (92, .36)]
    piano(HOME_WARM, 64, tune, ring=2.8, every=1)
    piano('[C2 G2]:3.9 r:.1 | [A1 E2]:3.9 r:.1 | [F2 C3]:3.9 r:.1 | [G1 D2]:3.9 r:.1 | [E2 C3]:3.9 r:.1 | [F2 C3]:3.9 r:.1 | [D2 A2]:1.9 r:.1 [G1 D2]:1.9 r:.1',
          64, [(64, .36), (80, .46), (92, .32)], ring=3.6)
    piano('r:2 G3:1 E3:1 | r:2 C4:1 A3:1 | r:2 C4:1 A3:1 | r:2 D4:1 B3:1 | r:1 G4:1 E4:1 C4:1 | r:1 A3:1 C4:1 A3:1 | r:4', 64, .26, ring=2.0)
    picks = 'G3 C4 E4 G4 E4 C4 E4|A3 C4 E4 A4 E4 C4 E4|A3 C4 F4 A4 F4 C4 F4|G3 B3 D4 G4 D4 B3 D4|G3 C4 E4 G4 E4 C4 E4|A3 C4 F4 A4 F4 C4 F4'
    for i, bar in enumerate(picks.split('|')):
        guitar.hit(line('r:.5 ' + ' '.join(f'{n}:.5' for n in bar.split()), 64 + 4 * i), [(64, .40), (80, .50), (88, .42)], ring=1.7, damp=.2, every=4)
    guitar.hit(line('r:.5 A3:.5 D4:.5 F4:.5 r:.5 G3:.5 B3:.5 F4:.5', 88), .40, ring=1.4, damp=.2, every=2)
    low.hit(line('C2:2.5 G2:1.5 | A2:2.5 E2:1.5 | F2:2.5 C2:1.5 | G2:2.5 D2:1.5 | E2:2.5 C2:1.5 | F2:2.5 C2:1.5 | D2:2 G2:2', 64), .48, ring=1.8, damp=.3, every=4)
    grow = [(64, .16), (72, .34), (79, .50), (81, .66), (86, .60), (92, .34), (97, .12), (99.5, .02)]
    c.choir(chords('C2 G2 E3 C4 :4 / A1 A2 E3 C4 :4 / F1 A2 F3 C4 :4 / G1 G2 D3 B3 :4 / E2 G2 C4 E4 :4 / F1 A2 C4 F4 :4 / D2 A2 D4 F4 :2 / G1 B2 D4 F4 :2 / C2 G2 C4 E4 :8', 64),
            [st.cb, st.vc, st.va, st.v2], grow, bow=False)
    high = 'C5:1~ E5:1~ D5:1~ G5:1~ | F5:1.5~ E5:.5~ C5:2 | D5:1.5~ C5:.5~ B4:1~ D5:1~ | C5:5'
    shape = [(80, .56), (83, .72), (86, .60), (91, .42), (94, .26), (97, .04)]
    st.v1.sing(line(high, 80), shape, fade=.10, release=.6, detach=.98, arch=.06)
    st.leader.sing(line(high, 80), shape, fade=.09, release=.6, detach=.97, arch=.06, scoop=.12)
    st.v1low.sing(line(high, 80, -12), shape, fade=.10, release=.6, detach=.98, arch=.06)
    st.vct.sing(line('r:2 G3:1~ E3:1~ | A3:2~ G3:1~ E3:1 | A3:2~ C4:2~ | B3:1.5~ D4:.5~ B3:2~', 64), [(64, .20), (76, .46), (80, .4)], fade=.12, release=.5, arch=.06)
    # the last chord, and the first three notes once more, like a question that has its answer
    piano('[C2 G2 E3]:7', 92, .34, ring=8)
    piano('C5:1.5 C4:.75 E4:.75 G4:4', 92, [(92, .40), (96, .24)], ring=7, every=8)
    guitar.hit(line('r:.3 [G3 C4 E4]:7', 92), .34, ring='free', spread=.05)
    low.hit(line('C2:6', 92), .44, ring=5, damp=.8)

    c.voice_room = [(0, 82, -3.0)]
    for name, a, b, what in (('fingers', 0, 8, 'three piano notes, fingertips on a table'), ('one-hand', 8, 24, 'the tune, note by note, with pauses'),
                             ('two-hands', 24, 40, 'the left hand dares to walk'), ('higher', 40, 56, 'the same three notes higher, strings far away'),
                             ('not-yet', 56, 64, 'it begins again and stops before the note it does not know'), ('whole', 64, 80, 'the whole tune: piano, guitar, low strings'),
                             ('home', 80, 92, 'an octave higher, all strings'), ('soft-end', 92, 100, 'last chord, three notes, it rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(8), 'what': 'the tune begins'}, {'at': 49.5, 'what': 'the tune is whole'}, {'at': t(80), 'what': 'all strings'}, {'at': t(92), 'what': 'last chord'}]
    c.stops = [{'from': t(62.6), 'to': 49.5, 'what': 'one note waits'}]
    c.about = {'key': 'C major', 'bpm': [80, 70], 'turn': 49.5, 'melody': 'C E D, C E D G, F E D C D', 'use': 'a poor home, a father, a first letter: small and unsure, then warm', 'glue': (0.0, 1.9)}
    return c
