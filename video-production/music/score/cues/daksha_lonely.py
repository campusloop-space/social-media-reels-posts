"""daksha-lonely: a girl alone in the forest at night. A drone, a breathy flute, and at 25 s her melody on a piano."""
from engine import Cue
from notes import Tempo, chords, line

from . import kit
from .themes import DAKSHA_A, DAKSHA_B


def write():
    tempo = Tempo([(0, 70), (30, 72), (54, 73), (78, 70), (87, 64), (96, 58)], 96, meter_phrases(),
                  holds=[(42, .12), (66, .12), (78, .3)], pins=[(30, 25.0), (78, 65.0), (96, 80.0)])
    c = Cue('daksha-lonely', 80, tempo, meter=3)
    c.space = dict(size=1.25, rt=2.7, late=-9.0, early=-9.0)
    tan, flute, piano = kit.tanpura(c, 2), kit.bansuri(c, 0), kit.felt_piano(c, 3, dark=5200, wet=3)
    st = kit.strings(c, 0, 2)
    glass = c.track('glass', 'glass', gain=-13, pan=-.3, depth=.7, wet=5, width=1.0)
    drum = c.track('drum', 'frame_lo', gain=6, pan=.15, depth=.55, wet=3)
    bow = c.track('bowed_vibes', 'vibes_bow', gain=-11, pan=.4, depth=.6, wet=4)

    # the night: a drone of four plucked strings, bowed glass, one deep bass note
    tan(0, 90, 6, [(0, .34), (24, .42), (54, .46), (78, .34), (92, .2)])
    st.cb.sing(line('D2:12 | D2:12 | D2:12 | D2:12 | D2:12 | D2:12 | D2:12 | D2:10', 0), [(0, .05), (8, .22), (60, .30), (84, .16), (94, .02)], arch=0, lead=.5, release=1.2)
    glass.sing(line('A5:9 r:12 D6:9 r:18 A5:9 r:15 A5:9', 3), .5, arch=.15, lead=1.2, release=2.0)
    bow.sing(line('D4:6 r:21 A4:6 r:24 G4:6 r:15 D4:6', 12), .5, arch=.1, lead=1.5, release=2.0)
    # the flute looks for a tune and does not find it yet: slides, held notes, silence
    flute(line('A4:3.5 r:.5 G4:.5/ A4:1.5 | r:1 C5:.4/ A4:1.6~ G4:.5~ E4:.5/ D4:3 r:2 | '
               'D4:.6~ G4:.6/ A4:2.3/ C5:.5/ A4:2 r:1.5 | G4:.5~ A4:.25~ G4:.25~ E4:1/ D4:2.5', 3), [(3, .36), (12, .5), (18, .42), (24, .5), (30, .3)])
    piano('r:2 D5:1 | r:3 | r:2 A4:1 | r:3 | r:2 [D4 A4]:1 | r:3 | r:2 E5:1', 3, .26, ring=4)
    # 25 s: her melody, eight notes, on the piano
    piano('[D2 A2]:3 | [D2 A2]:3 | [F2 C3]:3 | [A1 E2]:3 | [D2 A2]:3 | [Bb1 F2]:3 | [F2 C3]:3 | [G1 D2]:1.5 [A1 E2]:1.5', 30, .30, ring=2.9)
    piano('r:1 F3:1 A3:1 | r:1 F3:1 A3:1 | r:1 F3:1 C4:1 | r:1 G3:1 C4:1 | r:1 F3:1 A3:1 | r:1 D3:1 A3:1 | r:1 F3:1 A3:1 | r:.5 G3:1 E3:.5 G3:1', 30, .22, ring=2.2)
    piano(DAKSHA_A + '|' + DAKSHA_B, 30, [(30, .44), (33, .52), (39, .40), (42, .46), (45, .56), (53, .40)], ring=2.8, shift=0)
    piano('r:9 r:1 E5:.4 G5:1.6 | r:9 A5:.5 F5:.5 D5:2', 30, .22, ring=3)
    # 45 s: the flute has learned it; strings come up around it like mist
    flute(line('D4:1~ G4:1~ A4:.85~ C5:.15~ | D5:3 | C5:.8~ D5:.2~ C5:.25/ A4:.75~ G4:1/ | E4:3 | D4:1~ G4:1~ A4:1/ | E5:2~ D5:1 | '
               'C5:1~ A4:.8~ G4:.2~ A4:1/ | D4:3.5', 54), [(54, .56), (57, .70), (63, .52), (66, .60), (69, .74), (76, .44)])
    c.choir(chords('D3 A3 F4 :3 / D3 A3 F4 :3 / F3 C4 F4 :3 / E3 C4 G4 :3 / F3 A3 D4 :3 / C3 G3 E4 :3 / F3 A3 D4 :3 / A2 E3 A3 :3 / D3 A3 E4 :6 / F3 A3 D4 :6 / D3 A3 - :6', 54),
            [st.vc, st.va, st.v2], [(54, .08), (60, .30), (69, .42), (75, .30), (84, .16), (94, .02)], bow=False)
    piano('[D2 A2]:3 | [Bb1 F2]:3 | [F2 C3]:3 | [C2 G2]:3 | [D2 A2]:3 | [C2 G2]:3 | [Bb1 F2]:3 | [A1 E2]:3', 54, .32, ring=2.9)
    piano('r:1.5 F4:.5 A4:1 | r:1.5 F4:.5 Bb4:1 | r:1.5 A4:.5 F4:1 | r:1.5 G4:.5 C5:1 | r:1.5 A4:.5 F4:1 | r:1.5 G4:.5 E4:1 | r:1.5 F4:.5 D4:1 | r:1.5 E4:.5 A3:1', 54, .22, ring=2.2)
    drum.groove('frame_lo', '4....2', 54, 1, 6, [(54, .5), (66, .8), (84, .3)])
    # 65 s: alone again
    piano('[D2 A2]:6 | [Bb1 F2]:6', 78, .28, ring=6)
    piano('r:1 D4:1 G4:1 | A4:4 r:2 | D5:1.2 A4:3', 78, [(78, .36), (90, .24)], ring=5)
    flute(line('A4:1.5/ G4:.5~ E4:1/ D4:3.5', 84.5), [(84, .40), (90, .18)], release=.9)

    c.voice_room = [(0, 80, -2.0)]
    for name, a, b, what in (('night', 0, 30, 'drone, breathy flute that searches, single piano notes'), ('her-melody', 30, 54, 'the Daksha melody for the first time, felt piano'),
                             ('flute-learns-it', 54, 78, 'the flute plays it with slides, soft strings'), ('alone-again', 78, 96, 'four piano notes, last breath of the flute')):
        c.section(name, a, b, what)
    c.hits = [{'at': 25.0, 'what': 'the melody begins'}, {'at': round(float(tempo(57)), 2), 'what': 'flute on top'}]
    c.about = {'key': 'D, no third (D minor under it)', 'bpm': 72, 'meter': '3/4', 'melody': 'D G A D C A G E', 'use': 'Daksha alone, night, forest'}
    return c


def meter_phrases():
    return [(3, 18, .06), (18, 30, .06), (30, 42, .06), (42, 54, .06), (54, 66, .05), (66, 78, .05)]
