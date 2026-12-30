"""seventyfive-comedy: somebody who should not be here walks past on tiptoe. Five times eight bars, then it loops."""
from engine import Cue
from notes import Tempo, line, shifted

from .themes import SEVENTYFIVE, SEVENTYFIVE_UP

# (bass on 1, bass on 2-and, two walking notes, dry chord on top) for the walking bars
A_BARS = [('A1', 'E2', 'A2 G#2', 'A4 C5 E5'), ('G#1', 'E2', 'B1 G#1', 'G#4 B4 E5'), ('B1', 'F2', 'E2 G#1', 'B4 D5 F5'),
          ('A1', 'E2', 'C2 B1', 'A4 C5 E5'), ('A1', 'E2', 'A2 G2', 'A4 C5 E5'), ('G#1', 'E2', 'E1 G1', 'G#4 B4 E5'),
          ('F1', 'C2', 'F2 D#2', 'A4 C5 F5')]
B_BARS = [('D2', 'A2', 'D2 F2', 'A4 D5 F5'), ('G1', 'D2', 'G2 F2', 'B4 D5 F5'), ('C2', 'G2', 'C2 E2', 'G4 C5 E5'),
          ('F1', 'C2', 'F2 E2', 'A4 C5 F5'), ('B1', 'F2', 'B1 D2', 'A4 B4 F5'), ('E2', 'B2', 'E2 D2', 'G#4 B4 D5'),
          ('C2', 'A1', 'F1 D#2', 'A4 C5 F5')]


def write():
    c = Cue('seventyfive-comedy', 75, Tempo([(0, 128)], 160), loop=True)
    c.space = dict(size=0.6, rt=1.1, late=-14.0, early=-8.0)
    T = c.track
    bass = T('bass', 'cbs_pizz', gain=2, pan=.3, depth=.12, wet=-4, air=6)
    low = T('cello_pizz', 'vcl_pizz', gain=0, pan=.35, depth=.15, wet=-1, air=6, loose=.009)
    chk = T('violin_pizz', 'vln_pizz', gain=-1, pan=-.4, depth=.2, wet=-1, air=7, loose=.009)
    chv = T('viola_pizz', 'vla_pizz', gain=-1, pan=.15, depth=.2, wet=-1, air=7, loose=.009)
    tun = T('tune_pizz', 'vln_pizz', gain=1, pan=-.5, depth=.15, wet=-1, air=7, loose=.009)
    bsn = T('bassoon', 'bsn', gain=0, pan=.12, depth=.2, width=.5, air=6)
    clr = T('clarinet', 'clar', gain=-3, pan=-.15, depth=.22, width=.5, air=5)
    flt = T('flute', 'flute_stac', gain=-4, pan=-.25, depth=.3, width=.5, air=3)
    glk = T('glock', 'glock', gain=-1, pan=-.35, depth=.4)
    snap = T('snaps', 'clap', gain=-5, pan=-.12, depth=.1, low=900, wet=-2, tune=8, loose=.003, air=2, dip=7)
    wd = T('wood', 'wood_hi', gain=1, pan=.45, depth=.25, wet=-2, loose=.004)
    wl = T('wood_low', 'wood_lo', gain=3, pan=.3, depth=.25, wet=-2, loose=.004)
    hand = T('hands', 'conga', gain=2, pan=.2, depth=.15, wet=-3, air=3, loose=.004)
    dar = T('darbuka', 'dar1', gain=2, pan=-.3, depth=.15, wet=-3, loose=.004)
    shk = T('shaker', 'shaker', gain=-9, pan=.5, depth=.2, wet=-6, loose=.004)
    box = T('cajon', 'cajon_lo', gain=0, pan=0, depth=.12, wet=-5, loose=.003)

    def strut(bars, first, dyn=.6, on_top=True, skip=()):
        for i, (one, two, walk, top) in enumerate(bars):
            b = 4 * (first - 1 + i)
            if i in skip:
                continue
            w1, w2 = walk.split()
            t = f'{one}:.7 r:.8 {two}:.6 r:.9 {w1}:.4 r:.1 {w2}:.4'
            bass.hit(line(t, b), dyn, ring=None)
            low.hit(line(t, b, 12), dyn - .15)
            if on_top:
                lo, *hi = top.split()
                for k in (1, 2.5, 3.5) if i % 2 else (1, 3):
                    chv.hit(line(f'{lo}:.3', b + k), dyn - .12)
                    chk.hit(line(f'[{" ".join(hi)}]:.3', b + k), dyn - .14, spread=.006)

    def stop(bar, low_note='E1', top='[G#4 D5 E5]:.3'):
        """The whole band on one dry chord, then nothing."""
        b = 4 * (bar - 1)
        bass.hit(line(f'{low_note}:.4', b), .85)
        low.hit(line(f'{low_note}:.4', b, 12), .8)
        chk.hit(line(top, b), .85, spread=.004)
        chv.hit(line('B3:.3', b), .8)
        box.groove('cajon_lo', '7', b)

    def snaps(first, bars, dyn=.8):
        snap.groove('clap', '..x...x.', 4 * (first - 1), .5, bars, dyn, ring=.03, damp=.025)

    dry = dict(stac='bsn_stac', release=.10, fade=.05, detach=.8)
    reed = dict(stac='clar_stac', release=.10, fade=.04, detach=.8)
    tune = [(SEVENTYFIVE, 0), (SEVENTYFIVE_UP, 8), (SEVENTYFIVE, 16)]
    run = 'A3:.5. B3:.5. C4:.5. D4:.5. D#4:.5. E4:.5. F4:.5. D#4:.5. | E4:.5.>'

    # 1-8: bass, snaps, and the bassoon tells the tune
    strut(A_BARS, 1, .56, on_top=False)
    snaps(1, 7)
    for text, at in tune:
        bsn.sing(line(text, at), .68, **dry)
    bsn.sing(line(run, 24), .72, **dry)
    wd.groove('wood_hi', '......3.......35', 4, .5, 3, .8, ring=.3)
    chk.hit(line('[A4 C5]:.3 r:3.7 [G#4 B4]:.3 r:3.7', 13), .42)
    stop(8)
    wl.groove('wood_lo', '4.5.', 30, .5, 1, .6)

    # 9-16: hand drums; clarinet and pizzicato have the tune, the bassoon grumbles under it; a long stop
    strut(A_BARS, 9, .62, skip=(6,))
    snaps(9, 6, .75)
    hand.groove('conga', '7..4..64|7..3.565', 32, .5, 3, .8)
    dar.groove('dar3', '..3...3.|..3..3.4', 32, .5, 3, .7)
    shk.groove('shaker', '4364', 32, .25, 24, .7)
    for text, at in tune:
        clr.sing(line(text, 32 + at, 12), .66, **reed)
        tun.hit(line(text, 32 + at, 12), .56, ring=.35)
    bsn.sing(line('r:1.5 E3:.5. A2:.5. r:1.5 | r:1.5 E3:.5. G#2:.5. r:1.5 | r:1.5 D3:.5. B2:.5. r:1.5 | '
                  'r:1.5 E3:.5. C3:.5. B2:.5. A2:.5. r:.5 | r:1.5 E3:.5. A2:.5. r:1.5 | r:1.5 E3:.5. E2:.5. r:1.5', 32), .6, **dry)
    stop(15, 'F1', '[A4 D#5 F5]:.3')
    bsn.sing(line('E2:.6.>', 60.5), .5, **dry)                       # one small rude answer in the silence
    wd.groove('wood_hi', '3.4', 62.5, .5, 1, .7)

    # 17-24: the chase, in the sun: flute and clarinet run after each other
    strut(B_BARS, 17, .64)
    snaps(17, 7, .8)
    hand.groove('quinto', '7..5.5.4', 64, .5, 7, .85)
    hand.groove('tumba', '6....5..', 64, .5, 7, .8)
    dar.groove('dar3', '..4..4.4', 64, .5, 7, .75)
    dar.groove('dar1', '5.....3.', 64, .5, 7, .7)
    shk.groove('shaker', '5364', 64, .25, 28, .8)
    flt.hit(line('A5:.5 F5:.5 A5:.5 D6:.5 C6:.5 A5:.5 G5:.5 F5:.5 | G5:.5 r:1.5 B5:.5 A5:.5 G5:.5 F5:.5 | '
                 'E5:.5 G5:.5 C6:.5 r:.5 E5:.5 F#5:.5 G5:.5 r:.5 | A5:.5 r:1.5 C6:.5 A5:.5 F5:.5 r:.5 | '
                 'B5:.5 A5:.5 G#5:.5 A5:.5 F5:1 r:1 | G#5:.5 B5:.5 D6:.5 r:.5 F5:.5 E5:.5 D5:.5 r:.5 | '
                 'C5:.5 D5:.5 E5:.5 F5:.5 G5:.5 A5:.5 B5:.5 C6:.5', 64), .68, ring=.4)
    clr.sing(line('r:4 | r:.5 D5:.5. F5:.5. D5:.5. r:2 | r:1.5 G4:.5. C5:1.5~ E5:.5 | r:.5 F5:.5. C5:.5. A4:.5. r:2 | '
                  'r:2 D5:.5. C5:.5. B4:.5. A4:.5. | r:1.5 G#4:.5. B4:1.5~ D5:.5 | '
                  'E4:.5. F4:.5. G4:.5. A4:.5. B4:.5. C5:.5. D5:.5. D#5:.5.', 64), .64, **reed)
    bsn.sing(line('D3:.5. r:1.5 A2:.5. r:1.5 | G2:.5. r:1.5 D3:.5. r:1.5 | C3:.5. r:1.5 G2:.5. r:1.5 | F2:.5. r:1.5 C3:.5. r:1.5 | '
                  'B2:.5. r:1.5 F2:.5. r:1.5 | E3:.5. r:1.5 B2:.5. r:1.5', 64), .58, **dry)
    glk.hit(line('r:3 D6:.5 F6:.5 | r:3.5 G6:.5 | r:8 | r:3 E6:.5 G#6:.5', 64), .5)
    stop(24)
    glk.hit(line('E6:.5', 94.5), .34)

    # 25-32: only fingers, bass and a whisper; the longest stop
    strut(A_BARS, 25, .5, on_top=False, skip=(6,))
    snaps(25, 6, .7)
    wl.groove('wood_lo', '3..3..3.|3..3.4.3', 96, .5, 3, .6)
    hand.groove('conga_mute', '..3..3..', 96, .5, 6, .7)
    bsn.sing(line(SEVENTYFIVE, 96, -12) + line(SEVENTYFIVE_UP, 104, -12), .52, **dry)
    clr.sing(line('r:2 B3:.5~ C4:.5~ A3:.5~ G#3:1.5', 96), .40, release=.15, fade=.05)
    clr.sing(line('r:2 C4:.5~ D4:.5~ B3:.5~ A3:1.5', 104), .40, release=.15, fade=.05)
    tun.hit(line(SEVENTYFIVE, 112, 12), .42, ring=.3)
    glk.hit(line('r:3.5 C6:.5 | r:3.5 B5:.5', 112), .3)
    stop(31, 'F1', '[A4 D#5 F5]:.3')
    wd.groove('wood_hi', '4', 126, .5, 1, .7)

    # 33-40: everybody at once, and a stop into the beginning
    strut(A_BARS, 33, .72)
    snaps(33, 7, .95)
    hand.groove('conga', '8..5..75', 128, .5, 7, .9)
    hand.groove('tumba', '7...5...', 128, .5, 7, .85)
    dar.groove('dar1', '6..4..4.', 128, .5, 7, .8)
    dar.groove('dar3', '..5..5.5', 128, .5, 7, .8)
    shk.groove('shaker', '6365', 128, .25, 28, .9)
    box.groove('cajon_lo', '7.....5.', 128, .5, 7, .8)
    wd.groove('wood_hi', '..4..4..', 128, .5, 7, .8)
    for text, at in tune + [(run, 24)]:
        bsn.sing(line(text, 128 + at), .78, **dry)
        clr.sing(line(text, 128 + at, 12), .74, **reed)
        tun.hit(line(text, 128 + at, 12), .7, ring=.35)
        flt.hit(shifted(line(text, 128 + at, 12), semis=12), .6, ring=.4)
    glk.hit(line('r:2.5 G#6:.5 r:1 | r:3 E6:.5 r:.5 | r:2.5 A6:.5 r:1 | r:3 C6:.5 r:.5 | r:2.5 G#6:.5', 132), .42)
    stop(40)

    c.voice_room = [(0, 75, -2.5)]
    t = c.time
    names = [('tiptoe', 'bassoon tune over bass and snaps'), ('two-of-them', 'clarinet and pizzicato tune, hand drums'),
             ('chase', 'major key, flute and clarinet run'), ('whisper', 'only fingers, bass and a low bassoon'),
             ('everybody', 'the full band, then back to the top')]
    for i, (n, what) in enumerate(names):
        c.section(n, 32 * i, 32 * (i + 1), what)
    for bar, end in ((8, 32), (15, 64), (24, 96), (31, 128), (40, 160)):
        a = 4 * (bar - 1)
        c.hits.append({'at': round(float(t(a)), 3), 'what': 'stop chord'})
        c.stops.append({'from': round(float(t(a + .6)), 3), 'to': round(float(t(end)), 3), 'what': 'silence for a joke'})
    c.stops[1]['what'] = 'silence for a joke, one low bassoon note at %.2f s' % t(60.5)
    c.about = {'key': 'A minor', 'bpm': 128, 'melody': 'A E D C B C A G#', 'use': 'comedy of seventyfive; loops from 75.0 s to 0'}
    return c
