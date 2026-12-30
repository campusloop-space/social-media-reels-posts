"""seventyfive-love: the same eight notes, slowly. It never gets home: the last chord is a question."""
from engine import Cue
from notes import Tempo, chords, line

from . import kit
from .themes import SEVENTYFIVE_SLOW

SECOND = 'F4:2~ E4:.5~ D4:.5~ C4:.5~ D4:.5~ | B3:2~ A3:2'


def write():
    tempo = Tempo([(0, 62), (8, 64), (24, 65), (40, 67), (56, 64), (68, 60), (76, 56), (80, 56)], 80,
                  phrases=[(7, 15, .06), (15, 24, .05), (24, 32, .05), (32, 40, .05), (40, 48, .04), (48, 56, .04), (56, 68, .06)],
                  holds=[(24, .15), (72, .35)], pins=[(40, 37.5), (80, 75.0)])
    c = Cue('seventyfive-love', 75, tempo)
    c.space = dict(size=1.0, rt=2.2, late=-10.0, early=-8.0)
    st = kit.strings(c, -1)
    piano, harp = kit.felt_piano(c, 5, dark=5200), kit.harp(c, 1)
    viola = c.track('solo_viola', 'solo_vln', gain=1, pan=.12, depth=.18, width=.5, wet=2, shift=5, high=6500)

    # 1-2: harp and two piano chords
    harp('F2:.5 C3:.5 A3:.5 E4:.5 G4:.5 A4:.5 E4:.5 C4:.5 | E2:.5 B2:.5 G#3:.5 D4:.5 F4:.5 E4:.5 D4:.5 B3:.5', 0, .42)
    piano('[F2 C3 E4]:3.9 r:.1 | [E2 B2 D4]:3', 0, .30, ring=3.8)
    # 3-6: the piano alone with the tune
    piano('A4:1', 7, .38)
    piano(SEVENTYFIVE_SLOW + ' | ' + SECOND, 8, [(8, .46), (14, .38), (16, .50), (22, .36)], shift=12, ring=2.4, every=.5)
    piano('[F2 C3]:2 [G2 D3]:2 | [A2 E3]:2 [G#2 E3]:2 | [D2 A2]:2 [G2 D3]:2 | [C2 G2]:2 [A2 E3]:2', 8, .32, ring=2.3, every=2)
    piano('r:.5 A3:.5 C4:.5 A3:.5 r:.5 B3:.5 D4:.5 B3:.5 | r:.5 B3:.5 C4:1 r:.5 B3:.5 D4:1 | '
          'r:.5 F3:.5 C4:.5 A3:.5 r:.5 F3:.5 B3:.5 D4:.5 | r:.5 E3:.5 G3:.5 D4:.5 r:.5 G3:.5 C4:1', 8, .26, ring=1.4, every=2)
    # 7-10: a viola answers, the harp under it, strings like breath
    viola.sing(line('A3:1~ | ' + SEVENTYFIVE_SLOW + '~ | ' + SECOND, 23),
               [(23, .5), (26, .66), (31, .52), (34, .7), (39, .45)], arch=.10, fade=.10, release=.5, scoop=.25, slide=.2)
    harp('A2:.5 E3:.5 B3:.5 C4:.5 B2:.5 G3:.5 D4:.5 G4:.5 | F2:.5 C3:.5 A3:.5 E4:.5 E2:.5 B2:.5 G#3:.5 D4:.5 | '
         'Bb2:.5 F3:.5 A3:.5 D4:.5 G2:.5 F3:.5 B3:.5 D4:.5 | C3:.5 G3:.5 B3:.5 E4:.5 A2:.5 E3:.5 G3:.5 C#4:.5', 24, .40, every=2)
    soft = [None, st.vc, st.va, st.v2]
    c.choir(chords('- A2 E3 C4 :2 / - B2 G3 D4 :2 / - F2 C4 E4 :2 / - E2 B3 D4 :2 / - Bb2 F3 D4 :2 / - G2 F3 D4 :2 / - C3 G3 E4 :2 / - A2 G3 C#4 :2', 24),
            soft, [(24, .10), (30, .22), (34, .28), (38, .34), (40, .5)], bow=False)
    # 11-14: everybody, the tune an octave up
    big = [(39, .55), (41, .80), (46, .72), (48, .88), (52, .74), (56, .5)]
    tune = 'A4:1~ | E5:2 D5:.5~ C5:.5~ B4:.5~ C5:.5 | A4:2~ G#4:1 B4:1~ | F5:2 E5:.5~ D5:.5~ C5:.5~ D5:.5 | B4:2~ A4:2'
    st.v1.sing(line(tune, 39), big, fade=.09, release=.6, detach=.98)
    st.leader.sing(line(tune, 39), big, fade=.08, release=.6, detach=.97, scoop=.15)
    st.v1low.sing(line(tune, 39, 12), [(b, v - .22) for b, v in big], fade=.1, release=.6, detach=.98)
    st.vct.sing(line(tune, 39, -12), [(b, v - .06) for b, v in big], fade=.1, release=.6, detach=.98)
    c.choir(chords('F1 C3 A3 C5 :2 / G1 D3 B3 D5 :2 / A1 E3 A3 C5 :2 / G#1 E3 B3 D5 :2 / D2 F3 A3 C5 :2 / G1 F3 B3 D5 :2 / C2 E3 G3 E5 :2 / A1 E3 G3 C#5 :2', 40),
            [st.cb, st.vc, st.va, st.v2], [(b, v - .08) for b, v in big])
    harp('F2:.5 C3:.5 A3:.5 C4:.5 G2:.5 D3:.5 B3:.5 D4:.5 | A2:.5 E3:.5 A3:.5 C4:.5 G#2:.5 E3:.5 B3:.5 D4:.5 | '
         'D3:.5 F3:.5 A3:.5 C4:.5 G2:.5 F3:.5 B3:.5 D4:.5 | C3:.5 G3:.5 E4:.5 G4:.5 A2:.5 G3:.5 C#4:.5 E4:.5', 40, .55, every=2)
    piano('[F1 F2]:2 [G1 G2]:2 | [A1 A2]:2 [G#1 G#2]:2 | [D2 D3]:2 [G1 G2]:2 | [C2 C3]:2 [A1 A2]:2', 40, .46, ring=2.2, every=2)
    # 15-17: the wave runs out; piano and viola share the falling line
    c.choir(chords('- D3 A3 F4 :4 / - B2 F3 D4 :4 / - E2 B3 D4 :4', 56), soft, [(56, .42), (64, .22), (68, .14)], bow=False)
    piano('[D2 A2]:3.9 r:.1 | [B1 F2]:3.9 r:.1 | [E2 B2]:3.9', 56, .32, ring=3.8)
    piano('r:.5 A3:.5 C4:.5 F4:.5 A4:2 | r:.5 F3:.5 B3:.5 D4:.5 F4:2 | r:.5 E3:.5 G#3:.5 B3:.5 D4:2', 56, .30, ring=2.4)
    viola.sing(line('C4:.5~ B3:.5~ C4:.5~ A3:1.5 | r:1 A3:.5~ B3:.5~ D4:2~ | B3:1.5~ A3:.5~ G#3:1.5', 57), [(57, .56), (62, .50), (67, .38)],
               fade=.10, release=.5, scoop=.25)
    # 18-20: the tune once more, slower, and the chord that does not close
    piano('A4:1', 67, .32)
    piano('E5:2 D5:.5 C5:.5 B4:.5 C5:.5 | A4:3 r:1 | G#4:4', 68, [(68, .42), (72, .32), (76, .26)], ring=4.5, every=.5)
    piano('[F2 C3 A3]:3.9 r:.1 | [B1 F2 D3]:3.9 r:.1 | [E2 B2 D3]:4', 68, .28, ring=4.4)
    c.choir(chords('- F2 C4 E4 :4 / B1 F3 A3 D4 :4 / E1 B2 F4 G#4 :6', 68), [st.cb, st.vc, st.va, st.v2],
            [(68, .10), (72, .26), (76, .40), (78, .30), (79.6, .12), (80, .02)], bow=False)
    harp('E3:.6 B3:.6 D4:.6 F4:.6 G#4:.6 D5:1', 76.4, .30, ring=5)

    c.voice_room = [(0, 37, -3.0), (52.5, 75, -3.0)]
    for name, a, b, what in (('opening', 0, 7, 'harp and two felt piano chords'), ('piano-tune', 7, 23, 'the tune alone on felt piano'),
                             ('viola-answer', 23, 39, 'solo viola over harp and quiet strings'), ('open-heart', 39, 56, 'all strings, the peak'),
                             ('falling', 56, 67, 'piano and viola, less and less'), ('question', 67, 80, 'the tune once more, then an open E7 with a flat ninth')):
        c.section(name, a, b, what)
    c.hits = [{'at': 37.5, 'what': 'strings open'}, {'at': round(float(tempo(76)), 2), 'what': 'the chord that does not close'}]
    c.about = {'key': 'A minor', 'bpm': 64, 'melody': 'A E D C B C A G#', 'use': 'the love line of seventyfive; the end hangs, for a cliffhanger', 'glue': (0.0, 2.0)}
    return c
