"""story-mischief: somebody with a plan and soft shoes, dry and swung, in D minor. The plan turns out to be kind."""
from engine import Cue
from notes import Tempo, chords, line

from . import kit, made
from .themes import MISCHIEF, MISCHIEF_UP, MISCHIEF_WARM

# (four walking bass notes, a dry chord) for each bar
TUNE_BARS = [('D2 F2 A2 F2', 'A3 D4 F4'), ('E2 C#2 A1 C#2', 'G3 C#4 E4'), ('G1 Bb1 D2 Bb1', 'Bb3 D4 G4'), ('A1 C#2 E2 G2', 'G3 C#4 E4'),
             ('F2 D2 A1 C2', 'A3 D4 F4'), ('Bb1 D2 F2 D2', 'Bb3 D4 F4'), ('E2 G2 Bb2 C#2', 'Bb3 D4 E4')]
CHASE_BARS = [('G1 Bb1 D2 E2', 'Bb3 D4 E4'), ('G2 D2 Bb1 G1', 'Bb3 D4 E4'), ('D2 F2 A2 F2', 'A3 D4 F4'), ('D2 A1 D2 C2', 'A3 D4 F4'),
              ('E2 G#2 B2 G#2', 'G#3 D4 E4'), ('A1 C#2 E2 C#2', 'G3 C#4 E4'), ('D2 C2 Bb1 G#1', 'A3 D4 F4')]


def write():
    tempo = Tempo([(0, 108), (72, 108), (80, 98), (88, 76), (88, 71), (112, 70), (124, 64)], 124,
                  phrases=[(88, 96, .05), (96, 112, .04)], holds=[(88, .2)], pins=[(72, 40.0), (88, 50.0), (124, 81.0)])
    c = Cue('story-mischief', 81, tempo)
    c.space = dict(size=0.7, rt=1.5, late=-13.0, early=-8.0)
    T = c.track
    bass = T('bass', 'cbs_pizz', gain=2, pan=.25, depth=.12, wet=-3, air=5, loose=.008)
    low = T('cello_pizz', 'vcl_pizz', gain=4, pan=.35, depth=.18, wet=-1, air=5, loose=.009)
    chv = T('viola_pizz', 'vla_pizz', gain=0, pan=.15, depth=.2, wet=-1, air=6, loose=.009)
    chk = T('violin_pizz', 'vln_pizz', gain=-1, pan=-.4, depth=.2, wet=-1, air=6, loose=.009)
    tun = T('tune_pizz', 'vln_pizz', gain=1, pan=-.48, depth=.15, wet=-1, air=5, loose=.009)
    mar = T('marimba', 'vibes', gain=3, pan=-.2, depth=.18, width=.6, wet=-1, loose=.007)
    clr = T('clarinet', 'clar', gain=0, pan=.1, depth=.2, width=.5, air=3)
    snap = T('snaps', 'clap', gain=-6, pan=-.12, depth=.1, low=900, wet=-2, tune=8, loose=.003, air=1, dip=4)
    shk = T('shaker', 'shaker', gain=-13, pan=.5, depth=.25, wet=-5, loose=.004)
    wood = T('wood', 'wood_lo', gain=-1, pan=.4, depth=.25, wet=-2, loose=.004)
    piano = kit.felt_piano(c, 4, dark=4600)
    st = kit.strings(c, -3)
    reed = dict(stac='clar_stac', release=.10, fade=.045, detach=.8)

    def stroll(bars, at, dyn, on_top=True):
        for i, (walk, ch) in enumerate(bars):
            b = at + 4 * i
            text = ' '.join(f'{n}:1' for n in walk.split())
            bass.hit(line(text, b), dyn, ring=.42, damp=.1)
            low.hit(line(text, b, 12), dyn - .17, ring=.3, damp=.08)
            if on_top:
                lo, *hi = ch.split()
                for k in ((5 / 3, 3) if i % 2 == 0 else (1, 8 / 3)):
                    chv.hit(line(f'{lo}:.3', b + k), dyn - .14, ring=.25)
                    chk.hit(line(f'[{" ".join(hi)}]:.3', b + k), dyn - .16, ring=.25, spread=.006)

    def stop(b, root, top, v=.78):
        """Everybody on one dry chord, then nothing."""
        bass.hit(line(f'{root}:.3', b), v)
        low.hit(line(f'{root}:.3', b, 12), v - .08)
        chv.hit(line('G3:.3', b), v - .1, ring=.22)
        chk.hit(line(f'[{top}]:.3', b), v - .08, ring=.22, spread=.004)

    # 0-4 s: bass and fingers
    bass.hit(line('D2:1 r:1 A1:1 r:1 | D2:1 r:1 A1:2/3 B1:1/3 C#2:1', 0), .56, ring=.5, damp=.12)
    low.hit(line('D3:1 r:1 A2:1 r:1 | D3:1 r:1 A2:2/3 B2:1/3 C#3:1', 0), .38, ring=.35)
    snap.groove('clap', '.6.6', 0, 1, 9, .78, ring=.03, damp=.025)
    made.marimba(mar, line('r:3 r:2/3 A3:1/3 | r:1 G#3:2/3. A3:1/3. r:2', 0), .40, ring=.5)
    # 4-22 s: a low clarinet tells it, first deep down, then an octave higher; the first stop
    stroll(TUNE_BARS, 8, .58)
    clr.sing(line(MISCHIEF, 8, -12), .66, **reed)
    clr.sing(line(MISCHIEF_UP, 16, -12), .67, **reed)
    clr.sing(line('D4:2/3. F4:1/3. A4:1. r:2/3 G#4:1/3. A4:2/3. C5:1/3~ | C5:1 Bb4:2/3. A4:1/3. F4:1. r:1 | '
                  'E4:2/3. G4:1/3. Bb4:2/3. A4:1/3. G4:2/3. E4:1/3. C#4:1.', 24), .62, **reed)
    made.marimba(mar, line('r:2 A3:2/3. G#3:1/3. A3:1. | r:4 | r:2 E3:2/3. G3:1/3. C#4:1.', 12), .42, ring=.4)
    stop(36, 'A1', 'C#4 E4')
    snap.groove('clap', '...7', 36, 1, 1, .8, ring=.03, damp=.025)            # one pair of fingers in the silence
    # 22-40 s: the chase on tiptoe: plucked violins and a marimba run, the clarinet has an opinion; the second stop
    stroll(CHASE_BARS, 40, .61)
    snap.groove('clap', '.6.6', 40, 1, 7, .82, ring=.03, damp=.025)
    shk.groove('shaker', '5.35.35.35.3', 40, 1 / 3, 7, .7)
    run = ('r:1 G4:2/3. Bb4:1/3. D5:1. C#5:2/3. D5:1/3. | Bb4:1. G4:2/3. E4:1/3. r:2 | r:1 F4:2/3. A4:1/3. D5:1. C#5:2/3. D5:1/3. | '
           'A4:1. F4:2/3. D4:1/3. r:2 | r:1 E4:2/3. G#4:1/3. B4:1. A#4:2/3. B4:1/3. | C#5:1. A4:2/3. G4:1/3. E4:2/3. G4:1/3. C#4:1. | '
           'D4:2/3. F4:1/3. A4:1. Bb4:2/3. A4:1/3. G#4:1.')
    tun.hit(line(run, 40), .58, ring=.32)
    made.marimba(mar, line(run, 40, -12), .56, ring=.45)
    clr.sing(line('r:2 D4:2/3. C#4:1/3. D4:1. | r:4 | r:2 A3:2/3. G#3:1/3. A3:1.', 44), .56, **reed)
    clr.sing(line('D3:2/3. F3:1/3. A3:1. Bb3:2/3. A3:1/3. G#3:1.', 64), .60, **reed)
    stop(68, 'A1', 'C#4 E4', .84)
    clr.sing(line('D3:.6.>', 70), .52, **reed)                                 # a short rude answer
    # 40-50 s: slower and slower, one shoe after the other, and then nobody breathes
    bass.hit(line('D2:2 C#2:2 | C2:2 B1:2 | Bb1:4 | A1:1', 72), [(72, .50), (84, .40)], ring=.5, damp=.1)
    low.hit(line('D3:2 C#3:2 | C3:2 B2:2 | Bb2:4 | A2:1', 72), [(72, .42), (84, .32)], ring=.45, damp=.1)
    made.marimba(mar, line('r:1 [F3 A3]:1. r:1 [E3 A3]:1. | r:1 [F#3 A3]:1. r:1 [F3 G#3]:1.', 72), [(72, .42), (80, .34)], ring=.4)
    wood.groove('wood_lo', '..3...2.', 72, 1, 1, .6)
    clr.sing(line('A3:2/3. D4:1/3. F4:1.4', 81), .44, stac='clar_stac', release=.2, fade=.05)
    chv.hit(line('[G3 C#4]:.4', 84), .34, ring=.5)

    # 50-81 s: the same tune, warm, in F
    prog = ('F1 C3 A3 C4 :4 / D2 A2 A3 F4 :4 / Bb1 F2 Bb3 D4 :4 / C2 G2 Bb3 F4 :2 / C2 G2 Bb3 E4 :2 / A1 F2 A3 C4 :4 / '
            'G1 D3 Bb3 F4 :2 / C2 G2 Bb3 E4 :2 / F1 C3 A3 C4 :4 / F1 C3 A3 C4 :6')
    c.choir(chords(prog, 88), [st.cb, st.vc, st.va, st.v2], [(88, .10), (94, .34), (104, .52), (110, .44), (114, .26), (118, .12), (122, .02)], bow=False)
    clr.sing(line(MISCHIEF_WARM + ' | D5:1.5~ C5:.5~ Bb4:1~ A4:1 | G4:3 r:1 | F4:1~ A4:.5~ C5:1~ F5:1.5~ | D5:1~ C5:1~ Bb4:1~ G4:1~ | A4:3', 88),
             [(88, .46), (97, .60), (103, .48), (106, .66), (112, .42), (115, .28)], fade=.09, release=.4, detach=.97, arch=.08)
    piano('[F2 C3]:3.9 r:.1 | [D2 A2]:3.9 r:.1 | [Bb1 F2]:3.9 r:.1 | [C2 G2]:3.9 r:.1 | [A1 F2]:3.9 r:.1 | [G1 D2]:1.9 r:.1 [C2 G2]:1.9 r:.1 | [F1 C2]:3.9', 88, .34, ring=3.4)
    piano('r:.5 A3:.5 C4:.5 F4:.5 r:.5 A3:.5 C4:1 | r:.5 A3:.5 D4:.5 F4:.5 r:.5 A3:.5 C4:1 | r:.5 Bb3:.5 D4:.5 F4:.5 r:.5 Bb3:.5 D4:1 | '
          'r:.5 Bb3:.5 D4:.5 F4:.5 r:.5 Bb3:.5 C4:.5 E4:.5 | r:.5 A3:.5 C4:.5 F4:.5 r:.5 A3:.5 C4:1 | r:.5 Bb3:.5 D4:.5 F4:.5 r:.5 Bb3:.5 C4:.5 E4:.5 | '
          'r:.5 A3:.5 C4:.5 F4:.5 A4:2', 88, [(88, .24), (106, .32), (112, .24)], ring=1.7)
    bass.hit(line('F1:4 | D2:4 | Bb1:4 | C2:4 | A1:4 | G1:2 C2:2 | F1:4 | F1:4', 88), [(88, .34), (104, .42), (116, .28)], ring=1.6, damp=.3)
    piano('[F2 C3 A3]:4', 116, .28, ring=6)
    piano('r:1 G#4:1/3 A4:2/3 C5:2', 116, .25, ring=5)                         # the wrong note once more, as a wink
    made.marimba(mar, line('r:3 F3:1', 116), .26, ring=1.6)

    c.voice_room = [(0, 81, -3.0)]
    for name, a, b, what in (('tiptoe', 0, 8, 'bass, finger snaps, a low marimba'), ('low-clarinet', 8, 40, 'the tune deep down, then an octave up; stops at bar 10'),
                             ('chase', 40, 72, 'plucked violins and marimba run, the clarinet answers; stops at bar 18'), ('slower', 72, 88, 'one step after the other, then silence'),
                             ('warm', 88, 112, 'the same tune in F: clarinet, felt piano, strings'), ('soft-end', 112, 124, 'piano, one wrong note as a wink, the last chord rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(36), 'what': 'stop chord'}, {'at': t(68), 'what': 'stop chord'}, {'at': 50.0, 'what': 'the warm turn'}, {'at': t(116), 'what': 'last chord'}]
    c.stops = [{'from': t(36.5), 'to': t(40), 'what': 'silence for a punchline, one snap at %.2f s' % t(39)},
               {'from': t(68.5), 'to': t(72), 'what': 'silence for a punchline, one low clarinet note at %.2f s' % t(70)},
               {'from': t(85.2), 'to': 50.0, 'what': 'nobody breathes'}]
    c.about = {'key': 'D minor, F major from the turn', 'bpm': [108, 71], 'turn': 50.0, 'melody': 'D F A G# A F D C#', 'use': 'dry, sneaky, funny stories that turn warm'}
    return c
