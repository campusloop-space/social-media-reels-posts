"""story-romance: two people who both know and both say nothing. Plucked steel strings and warm bowed ones, in D."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from . import kit
from .themes import ROMANCE_A, ROMANCE_B


def write():
    tempo = Tempo([(0, 72), (8, 74), (40, 74), (56, 74), (64, 62), (64, 70), (84, 72), (92, 64), (100, 60)], 100,
                  phrases=[(8, 24, .04), (24, 40, .04), (40, 56, .04), (64, 76, .05), (76, 88, .05)],
                  holds=[(24, .12), (64, .35), (92, .2)], pins=[(40, 32.6), (64, 52.8), (100, 84.0)])
    c = Cue('story-romance', 84, tempo)
    c.space = dict(size=0.95, rt=2.0, late=-11.0, early=-8.0)
    T = c.track
    tune = T('plucked_tune', 'strum', gain=5, pan=-.12, depth=.14, width=.7, wet=1, loose=.007, high=8000, dip=-2)
    arp = T('plucked_chords', 'strum', gain=0, pan=.3, depth=.2, width=.8, wet=1, loose=.007, high=6500, dip=-3)
    low = T('low_plucks', 'vcl_pizz', gain=2, pan=.2, depth=.2, wet=1, loose=.008, high=5000)
    st = kit.strings(c, -3)
    harp = kit.harp(c, -2)
    one = T('one_cello', 'vcl', gain=-1, pan=.2, depth=.22, width=.4, wet=2, high=5200)

    def shimmer(text, at, dyn, every=.25):
        """A long plucked note is kept alive with light hammers, softer and softer."""
        for e in line(text, at):
            k, b = 1, e.beat + 2 * every
            while b < e.beat + e.dur - every:
                tune.strike(tune.when(b), e.midi[0], max(.05, dyn * .82 ** k), .5, .15)
                b, k = b + every, k + 1

    def pick(prog, at, dyn, ring=1.9):
        """A picked chord: thumb on the cello, three strings over it in eighth notes."""
        for i, chord in enumerate(prog.split('/')):
            root, a, b, d = chord.split()
            t = at + 4 * i
            low.hit(line(f'{root}:2.5 {root}:1.5', t), dyn + .06, ring=1.9, damp=.3)
            arp.hit(line(f'r:.5 {a}:.5 {b}:.5 {d}:.5 r:.5 {a}:.5 {b}:.5 {d}:.5', t), dyn - .06, ring=ring, damp=.2, every=4)

    # 0-7 s: only plucks
    pick('D2 A3 D4 E4 / D2 A3 D4 F#4', 0, .44)
    tune.hit(line('r:4 | r:2 A4:2', 0), .32, ring=2.6)
    # 7-33 s: the tune, plucked, eight bars
    pick('D2 A3 D4 F#4 / B2 B3 D4 F#4 / G2 B3 D4 G4 / A2 A3 C#4 E4 / F#2 A3 D4 F#4 / G2 B3 D4 G4 / E2 B3 D4 G4', 8, .46)
    low.hit(line('D2:2.5 A2:1.5', 36), .5, ring=2, damp=.3)
    arp.hit(line('r:.5 A3:.5 D4:.5 E4:.5 F#4:2', 36), .38, ring=2)
    tune.hit(line(ROMANCE_A + '|' + ROMANCE_B, 8), [(8, .50), (20, .58), (28, .62), (38, .44)], ring=2.4, damp=.2, every=1, vary=.04)
    shimmer('F#4:3', 12, .34)
    shimmer('A4:3', 20, .36)
    shimmer('D4:3', 36, .28)
    c.choir(chords('- D3 A3 - :4 / - B2 F#3 - :4 / - G2 D3 - :4 / - A2 E3 - :4 / - F#2 D3 A3 :4 / - G2 D3 B3 :4 / - E2 B2 G3 :4 / - D3 A3 F#4 :4', 8), [None, st.vc, st.va, st.v2],
            [(8, .02), (20, .14), (30, .26), (40, .26)], bow=False)
    # 33-46 s: a low string answers, a little braver
    pick('B1 B3 D4 F#4 / F#2 A3 C#4 F#4 / G2 B3 D4 G4 / A2 A3 C#4 E4', 40, .46)
    one.sing(line('F#4:1.5~ E4:.5~ D4:1~ B3:1~ | C#4:3 r:1 | D4:1.5~ E4:.5~ D4:1~ B3:1~ | A3:1~ B3:.5~ C#4:2 r:.5', 40), [(40, .46), (44, .58), (49, .62), (54, .46)],
             arch=.09, fade=.10, release=.6, scoop=.15, slide=.18)
    tune.hit(line('r:4 | r:2 A4:.5 B4:.5 A4:1 | r:4 | r:2 r:.5 E4:.5 F#4:1', 40), .40, ring=2)
    c.choir(chords('- B2 F#3 D4 :4 / - A2 F#3 C#4 :4 / - B2 G3 D4 :4 / - A2 E3 C#4 :4', 40), [None, None, st.va, st.v2], [(40, .16), (48, .28), (55, .20)], bow=False)
    # 46-53 s: both want to say something
    arp.hit(line('r:.5 B3:.5 D4:.5 A4:1.5 r:1 | r:.5 A3:.5 D4:.5 E4:1.5', 56), [(56, .36), (62, .26)], ring=2.2)
    low.hit(line('G2:4 | A2:3', 56), .42, ring=2.4, damp=.4)
    tune.hit(line('F#4:1.5 E4:.5', 58), .34, ring=2)

    # 53-73 s: nobody has to say it: all strings, the tune whole
    warm = [(64, .46), (70, .62), (72, .70), (77, .80), (84, .62), (88, .40)]
    song = line('F#4:1.5~ E4:.5~ D4:1~ A4:1~ | F#4:3 A4:1~ | G4:1.5~ F#4:.5~ E4:1~ B4:1~ | A4:2~ F#4:1~ D5:1 | E4:1.5~ F#4:.5~ G4:1~ C#4:1~ | D4:3', 64)
    for tr, by, k in ((st.v1, 12, .06), (st.leader, 12, .10), (st.v1low, 0, 0), (st.vct, -12, .04)):
        tr.sing(shifted(song, semis=by), [(b, v - k) for b, v in warm], fade=.10, release=.6, detach=.98, arch=.06, scoop=.1 if tr is st.leader else 0)
    c.choir(chords('D2 A2 F#3 D4 :4 / B1 F#2 D3 D4 :4 / G1 G2 D3 B3 :4 / F#1 A2 D3 A3 :2 / B1 F#2 D3 B3 :2 / E2 G2 B2 G3 :2 / A1 E2 C#3 G3 :2 / D2 A2 F#3 A3 :4', 64),
            [st.cb, st.vc, st.va, st.v2], [(b, v - .08) for b, v in warm])
    pick('D2 A3 D4 F#4 / B1 B3 D4 F#4 / G2 B3 D4 G4', 64, .46)
    low.hit(line('F#2:2 B1:2 | E2:2 A1:2 | D2:4', 76), .5, ring=1.9, damp=.3)
    arp.hit(line('r:.5 A3:.5 D4:.5 F#4:.5 r:.5 B3:.5 D4:.5 F#4:.5 | r:.5 B3:.5 E4:.5 G4:.5 r:.5 A3:.5 C#4:.5 G4:.5 | r:.5 A3:.5 D4:.5 E4:.5 F#4:2', 76), .40, ring=1.8, every=2)
    harp('D2:.5 A2:.5 D3:.5 F#3:.5 A3:2 | B1:.5 F#2:.5 B2:.5 D3:.5 F#3:2 | G2:.5 D3:.5 G3:.5 B3:.5 D4:2 | F#2:.5 D3:.5 A3:.5 D4:.5 B2:.5 F#3:.5 B3:.5 D4:.5 | '
         'E2:.5 B2:.5 E3:.5 G3:.5 A2:.5 E3:.5 G3:.5 C#4:.5 | D2:.5 A2:.5 D3:.5 F#3:.5 A3:2', 64, [(64, .30), (76, .40), (86, .28)], every=2)
    # 73-84 s: the first line once more, plucked; the last chord rings
    c.choir(chords('- G2 D3 B3 :4 / - D3 A3 F#4 :6', 88), [None, st.vc, st.va, st.v2], [(88, .28), (92, .18), (97, .02)], bow=False)
    pick('G2 B3 D4 E4', 88, .36)
    tune.hit(line('F#4:1.5 E4:.5 D4:1 A4:1', 88), .38, ring=2.4, every=1)
    low.hit(line('D2:6', 92), .40, ring=5, damp=.8)
    arp.hit(line('[A3 D4]:6', 92), .30, ring='free', spread=.06)
    tune.hit(line('r:.4 F#4:6', 92), .36, ring='free')
    tune.hit(line('r:1.5 A4:5', 92), .22, ring='free')

    c.voice_room = [(0, 84, -3.0)]
    for name, a, b, what in (('plucks', 0, 8, 'picked steel strings, nothing else'), ('tune', 8, 40, 'the tune plucked, with small tremolos, strings like breath'),
                             ('low-answer', 40, 56, 'a cello line, a little braver'), ('almost', 56, 64, 'plucks that stop in the middle of a sentence'),
                             ('together', 64, 88, 'all strings with the tune, harp under it'), ('soft-end', 88, 100, 'the first line once more, last chord rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(8), 'what': 'the tune begins'}, {'at': 52.8, 'what': 'all strings'}, {'at': t(76), 'what': 'top of the melody'}, {'at': t(92), 'what': 'last chord'}]
    c.stops = [{'from': t(61.8), 'to': 52.8, 'what': 'one plucked note dies away'}]
    c.about = {'key': 'D major', 'bpm': [74, 70], 'turn': 52.8, 'melody': 'F# E D A F#, G F# E B A', 'use': 'slow, shy love', 'glue': (0.0, 1.9)}
    return c
