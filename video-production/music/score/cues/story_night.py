"""story-night: two in the morning in the hostel. A felt piano alone, a tape machine, and later somebody sits down too."""
from engine import Cue
from notes import Tempo, chords, line

from . import kit, made
from .themes import NIGHT


def write():
    tempo = Tempo([(0, 66), (8, 69), (44, 69), (52, 62), (56, 56), (56, 63), (76, 66), (84, 60), (90, 56)], 90,
                  phrases=[(8, 16, .05), (16, 24, .05), (24, 32, .05), (32, 40, .05), (40, 48, .05), (56, 64, .04), (64, 76, .05)],
                  holds=[(32, .15), (56, .4)], pins=[(32, 28.0), (56, 51.0), (90, 83.0)])
    c = Cue('story-night', 83, tempo)
    c.space = dict(size=0.8, rt=1.9, late=-11.0, early=-9.0)
    piano = kit.felt_piano(c, 7, dark=3600, wet=1)
    st = kit.strings(c, -1, 1)
    pd = c.track('pad', 'vla', gain=-8, pan=0, depth=.6, width=1.0, wet=3, high=1800)
    tape = c.track('tape', 'vla', gain=0, pan=0, depth=0, width=1.0, wet=-40)
    vib = c.track('vibes', 'vibes', gain=-5, pan=-.3, depth=.5, wet=4, high=5000)
    viola = c.track('second_voice', 'solo_vln', gain=2, pan=.16, depth=.2, width=.5, wet=2, shift=5, high=5200)

    made.hiss(tape, 0, 83, -71)
    # 0-7 s: a room at night
    made.pad(pd, line('[B3 E4]:8 | [B3 E4]:4 | [G3 E4]:4 | [B3 D4]:4 | [A3 D4]:4 | [G3 E4]:4 | [A3 E4]:4', 0), [(0, .30), (8, .38), (32, .42)])
    piano('[E2 B2]:7', 0, .26, ring=6)
    piano('r:3 B4:1 | r:2.5 A4:.5 B4:1', 0, .27, ring=3.4)
    # 7-28 s: the piano alone; the tune always comes a beat late
    piano(NIGHT + ' | r:1 B4:1 A4:.5 G4:1 F#4:.5 | E4:2.5 r:1.5', 8, [(8, .37), (13, .32), (17, .41), (21, .34), (25, .39), (30, .28)], ring=3.0, every=2)
    piano('[E2 B2]:3.9 r:.1 | [C2 G2]:3.9 r:.1 | [G1 D2]:3.9 r:.1 | [F#2 D3]:3.9 r:.1 | [E2 B2]:3.9 r:.1 | [A1 E2]:3.9', 8, .26, ring=3.6)
    piano('r:2.5 G3:.5 r:1 | r:1.5 E3:.5 B3:1 r:1 | r:2.5 B3:.5 r:1 | r:1.5 A3:.5 D4:1 r:1 | r:2.5 G3:.5 r:1 | r:1.5 G3:.5 C4:1 r:1', 8, .22, ring=2.4)
    vib.hit(line('r:3 D5:1 | r:4 | r:4 | r:3 E5:1', 12), .34, ring=4, damp=.5)
    # 28-42 s: higher, a question four times, less sure each time
    made.pad(pd, line('[E3 B3]:4 | [D3 B3]:4 | [E3 C4]:4 | [F#3 E4]:2 [F#3 D#4]:2', 32), [(32, .42), (40, .44), (48, .30)])
    piano('r:.5 E5:1.5 D5:1 B4:1 | D5:2.5 r:1.5 | r:.5 C5:1.5 B4:1 G4:1 | F#4:2 E4:.5 F#4:1.5', 32, [(32, .40), (37, .34), (41, .37), (47, .25)], ring=2.8, every=1)
    piano('[C2 G2]:3.9 r:.1 | [B1 G2]:3.9 r:.1 | [A1 E2]:3.9 r:.1 | [B1 F#2]:3.9', 32, .26, ring=3.6)
    piano('r:1 E3:.5 G3:.5 B3:1 r:1 | r:1 D3:.5 G3:.5 B3:1 r:1 | r:1 E3:.5 G3:.5 C4:1 r:1 | r:1 E3:1 B3:1 D#4:1', 32, .22, ring=2.2)
    c.choir(chords('- G2 E3 - :4 / - G2 D3 - :4 / - A2 E3 - :4 / - B2 F#3 - :4', 32), [None, st.vc, st.va, None], [(32, .04), (40, .16), (47, .12), (48, .04)], bow=False)
    # 42-51 s: only single notes, and then not even those
    piano('E4:2 r:2 | B3:1 r:3', 48, [(48, .28), (52, .20)], ring=3.0)
    piano('[E2 B2]:3', 48, .22, ring=4)
    made.pad(pd, line('[B3 E4]:5', 48), [(48, .30), (52, .16)], attack=.8, release=1.2)

    # 51-83 s: a second voice; the piano makes room and answers
    made.pad(pd, line('[D3 B3]:4 | [A3 D4]:4 | [G3 B3 E4]:4 | [G3 B3 E4]:4 | [G3 D4]:2 [F#3 C4]:2 | [G3 E4]:4 | [D3 G3 B3]:5.5', 56), [(56, .30), (62, .46), (78, .40), (83, .20), (85.5, .06)])
    viola.sing(line('B3:1~ A3:.5~ B3:1.5~ D4:1~ | F#4:1.5~ E4:.5~ D4:2 | G4:1.5~ F#4:.5~ E4:1~ D4:1~ | E4:1~ D4:.5~ B3:2 r:.5 | '
                    'D4:1~ E4:.5~ D4:1.5~ C4:1~ | B3:3', 56), [(56, .40), (61, .60), (65, .72), (70, .52), (73, .62), (79, .36)],
               arch=.09, fade=.10, release=.6, scoop=.2, slide=.2)
    piano('[G1 D2]:3.9 r:.1 | [F#2 D3]:3.9 r:.1 | [E2 B2]:3.9 r:.1 | [C2 G2]:3.9 r:.1 | [D2 A2]:3.9 r:.1 | [C2 G2]:3.9', 56, .33, ring=3.6)
    piano('r:.5 G3:.5 B3:.5 D4:.5 r:2 | r:.5 A3:.5 D4:.5 F#4:.5 r:2 | r:.5 G3:.5 B3:.5 E4:.5 r:2 | r:.5 G3:.5 B3:.5 E4:.5 r:2 | '
          'r:.5 G3:.5 B3:.5 D4:.5 r:.5 F#3:.5 C4:1 | r:.5 G3:.5 B3:.5 E4:.5 r:2', 56, [(56, .24), (66, .30), (78, .24)], ring=2.2)
    piano('r:2 B4:.5 A4:.5 B4:1 | r:2 A4:1 D5:1 | r:2 r:.5 B4:1.5 | r:2 G4:.5 A4:.5 B4:1 | r:4 | r:2 D5:.5 B4:1.5', 56, [(56, .32), (66, .36), (78, .28)], ring=2.8, every=1)
    c.choir(chords('- G2 D3 - :4 / - A2 F#3 - :4 / - B2 G3 D4 :4 / - C3 G3 E4 :4 / - D3 G3 B3 :2 / - D3 F#3 C4 :2 / - C3 G3 E4 :4 / - D3 G3 B3 :5.5', 56),
            [None, st.vc, st.va, st.v2], [(56, .05), (62, .26), (68, .38), (76, .32), (82, .18), (85.5, .02)], bow=False)
    piano(NIGHT.split('|')[0], 80, .30, ring=3.4)
    piano('[G1 D2]:3.9', 80, .26, ring=4)
    piano('[G2 D3 B3]:4', 84, .24, ring=5)
    piano('r:.6 G4:.6 B4:3', 84, .23, ring=5)
    viola.sing(line('G3:2', 84.2), [(84, .18), (85, .32), (86.2, .04)], arch=0, release=.9, lead=.4)
    for tr in (piano.track, vib):
        made.wow(tr, 4.5)

    c.voice_room = [(0, 83, -2.5)]
    for name, a, b, what in (('room', 0, 8, 'tape noise, a pad, three piano notes'), ('alone', 8, 32, 'felt piano alone with the tune'), ('question', 32, 48, 'higher, less and less sure'),
                             ('stairs', 48, 56, 'two single notes, then nothing'), ('two', 56, 76, 'a viola takes the tune, the piano answers'),
                             ('quiet-end', 76, 90, 'the tune once more, a low viola note under the last chord')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': 51.0, 'what': 'the second voice enters'}, {'at': t(84), 'what': 'last chord'}]
    c.stops = [{'from': t(53.8), 'to': 51.0, 'what': 'only the tape and what is left of one note'}]
    c.about = {'key': 'E minor, G major from the turn', 'bpm': [69, 64], 'turn': 51.0, 'melody': 'B A B G, B A D A', 'use': '2 a.m., empty places, somebody alone who does not stay alone', 'glue': (0.0, 1.9)}
    return c
