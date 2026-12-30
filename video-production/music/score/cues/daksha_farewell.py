"""daksha-farewell: the melody alone on a piano, then everybody, then one violin that will not let go."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from . import kit
from .themes import DAKSHA_A, DAKSHA_B, DAKSHA_C, DAKSHA_D


def write():
    tempo = Tempo([(0, 56), (12, 59), (24, 60), (48, 63), (60, 62), (69, 56), (72, 58), (90, 60)], 90,
                  phrases=[(0, 12, .10), (12, 24, .09), (24, 36, .06), (36, 48, .05), (48, 60, .04), (60, 72, .06)],
                  holds=[(12, .25), (24, .3), (48, .35), (69, .3)], pins=[(24, 24.0), (48, 48.0), (72, 72.0), (90, 90.0)])
    c = Cue('daksha-farewell', 90, tempo, meter=3)
    c.space = dict(size=1.2, rt=2.6, late=-9.0, early=-8.0)
    piano, harp, flute, st = kit.felt_piano(c, 9, dark=5200, wet=1), kit.harp(c, 0), kit.bansuri(c, 1, pan=.1), kit.strings(c)
    horn = c.track('horns', 'horn', gain=0, pan=-.3, depth=.6, width=.9)
    horn2 = c.track('horns2', 'horn', gain=-3, pan=-.15, depth=.62, width=.9, shift=-3, tune=.03)
    timp, bd = c.track('timpani', 'timp', gain=4, pan=.15, depth=.6), c.track('bass_drum', 'bd_big', gain=2, pan=0, depth=.6)
    roll = c.track('timpani_roll', 'timp_roll', gain=-7, pan=.15, depth=.6)
    cym, cresc = c.track('cymbal', 'cym', gain=-7, pan=.4, depth=.6, low=250), c.track('cymbal_swell', 'cym_cresc', gain=-3, pan=.4, depth=.6, low=250)
    glk = c.track('glock', 'glock', gain=-3, pan=-.4, depth=.5, wet=2)
    last = c.track('one_violin', 'solo_vln', gain=10, pan=-.12, depth=.22, width=.6, wet=4, high=9000)

    # 0-24 s: the piano, alone; it waits before the high note
    piano(DAKSHA_A, 0, [(0, .40), (3, .50), (6, .42), (9, .34)], ring=3.0)
    piano(DAKSHA_B, 12, [(12, .42), (15, .56), (18, .44), (21, .36)], ring=3.0)
    piano('r:3 | r:1 F4:1 A4:1 | r:3 | r:1 G3:1 C4:1 | r:3 | r:2 C4:1 | r:3 | r:1 B3:.5 G3:.5 D4:1', 0, .24, ring=2.4)
    piano('D3:3 | [Bb2 F3]:3 | [A2 F3]:3 | [G2 E3]:3 | [F2 D3]:3 | [E2 C3 G3]:3 | [F2 C3]:3 | [G2 D3]:3', 0, .28, ring=2.9)
    # 24-48 s: somebody sits down beside it; the flute has the tune, then the violins
    flute(line('D4:1~ G4:1~ A4:.85~ C5:.15~ | D5:3 | C5:1~ A4:.8~ G4:.2~ G4:1/ | E4:2.8', 24), [(24, .5), (28, .66), (35, .46)])
    piano('[D2 A2 F3]:3 | [Bb1 F2 D3]:3 | [F2 C3 A3]:3 | [C2 G2 E3]:3 | [D2 A2 F3]:3 | [E2 G2 C3]:3 | [F2 C3 A3]:3 | [G1 D2 B2]:3', 24, .34, ring=2.8)
    piano('r:1.5 A3:.5 D4:.5 F4:.5 | r:1.5 A3:.5 D4:.5 F4:.5 | r:1.5 C4:.5 F4:.5 A4:.5 | r:1.5 C4:.5 E4:.5 G4:.5', 24, .24, ring=2)
    c.choir(chords('- A2 F3 A3 :3 / - F2 D3 A3 :3 / - F2 C4 F4 :3 / - G2 C4 E4 :3 / D2 A2 F3 A3 :3 / E2 G2 E4 G4 :3 / F2 C3 F4 A4 :3 / G1 D3 B3 G4 :3', 24),
            [st.cb, st.vc, st.va, st.v2], [(24, .10), (33, .26), (36, .36), (45, .56), (48, .7)])
    mid = [(36, .46), (40, .62), (48, .70)]
    st.v1.sing(line(DAKSHA_B, 36, 12), mid, fade=.10, release=.5, detach=.98)
    st.leader.sing(line(DAKSHA_B, 36, 12), mid, fade=.08, release=.5, detach=.97, scoop=.15)
    horn.sing(line('A3:3 | G3:3 | A3:1.5~ C4:1.5~ | D4:1.5~ G4:1.5', 36), [(36, .2), (48, .7)], fade=.10, release=.3)
    harp('F2:.5 A2:.5 D3:.5 F3:.5 A3:.5 D4:.5 | E2:.5 G2:.5 C3:.5 E3:.5 G3:.5 C4:.5 | F2:.5 C3:.5 F3:.5 A3:.5 C4:.5 F4:.5 | G2:.5 D3:.5 G3:.5 B3:.5 D4:.5 G4:.5', 36, [(36, .4), (48, .62)])
    cresc.rise(48, .6, 3.9)
    roll.sing(line('D3:3', 45), [(45, .05), (48, .75)], arch=0, lead=.3, release=.2)
    # 48-72 s: everything they had
    big = [(48, .96), (55, .92), (60, .97), (64, .98), (67, .80), (70, .50), (73, .2)]
    tune = line(DAKSHA_C + '|' + DAKSHA_D, 48)
    for tr, by, k in ((st.v1, 0, 0), (st.leader, 0, .05), (horn, 0, .04), (st.vct, -12, .04), (horn2, -12, .10)):
        tr.sing(shifted(tune, semis=by), [(b, v - k) for b, v in big], fade=.09, release=.6, detach=.98)
    st.v1low.sing(shifted(tune[:3], semis=12) + shifted(tune[4:], semis=0), [(b, v - .1) for b, v in big], fade=.09, release=.6, detach=.98)
    c.choir(chords('A1 E3 C4 E4 :3 / F1 C3 A3 F4 :3 / E2 G3 C4 E4 :3 / G1 D3 B3 G4 :3 / Bb1 F3 Bb3 D4 :3 / A1 F3 C4 F4 :3 / A1 E3 G3 C#4 :3 / D2 A2 F#3 A3 :4', 48),
            [st.cb, st.vc, st.va, st.v2], [(b, v - .06) for b, v in big])
    harp('A2:.5 E3:.5 A3:.5 C4:.5 E4:.5 A4:.5 | F2:.5 C3:.5 F3:.5 A3:.5 C4:.5 F4:.5 | E2:.5 C3:.5 G3:.5 C4:.5 E4:.5 G4:.5 | G2:.5 D3:.5 G3:.5 B3:.5 D4:.5 G4:.5 | '
         'Bb2:.5 F3:.5 Bb3:.5 D4:.5 F4:.5 Bb4:.5 | A2:.5 F3:.5 A3:.5 C4:.5 F4:.5 A4:.5 | A2:.5 E3:.5 G3:.5 C#4:.5 E4:.5 G4:.5 | [D3 A3 F#4 D5]:3', 48, [(48, .68), (66, .6), (69, .4)])
    piano('[A1 A2]:3 | [F1 F2]:3 | [E1 E2]:3 | [G1 G2]:3 | [Bb1 Bb2]:3 | [A1 A2]:3 | [A1 A2]:3 | [D2 A2 F#3]:3', 48, [(48, .55), (69, .3)], ring=2.8)
    timp.hit(line('A2:3 | F2:3 | r:3 | G2:2 G2:1 | Bb2:3 | A2:3 | A2:1 A2:1 A2:1 | D3:3', 48), [(48, .66), (66, .5), (69, .28)])
    glk.hit(line('r:1 E6:1 A6:1 | r:3 | r:1 G6:1 E6:1 | r:3 | r:2 G6:1', 48), .5)
    for b, v in ((48, .8), (60, .85)):
        cym.strike(float(c.time(b)), None, v, ring=5, damp=.8)
        bd.strike(float(c.time(b)), None, v)
    # 69-90 s: they leave one by one; the third that the melody never had stays, on one violin
    last.sing(line('F#5:19.6', 69), [(69, .30), (72, .52), (76, .56), (82, .44), (86, .28), (88.8, .06)], arch=0, swell=0, lead=.5, release=1.0)

    c.voice_room = [(0, 34, -2.5), (73, 90, -2.0)]
    for name, a, b, what in (('alone', 0, 24, 'the melody on felt piano, nothing else'), ('beside-her', 24, 48, 'flute, then violins, everybody comes in'),
                             ('everything', 48, 69, 'the full orchestra, the peak at the start and at 60 s'), ('leaving', 69, 73, 'the last chord goes'),
                             ('one-violin', 73, 90, 'a single held violin note, F sharp, into silence')):
        c.section(name, a, b, what)
    c.hits = [{'at': 48.0, 'what': 'everything'}, {'at': round(float(tempo(60)), 2), 'what': 'second wave'}, {'at': round(float(tempo(72)), 2), 'what': 'only the violin is left'}]
    c.about = {'key': 'D minor that ends in D major', 'bpm': 60, 'meter': '3/4', 'melody': 'D G A D C A G E', 'use': 'the goodbye', 'glue': (-1.0, 2.2)}
    return c
