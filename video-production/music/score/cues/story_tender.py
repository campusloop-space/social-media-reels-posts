"""story-tender: a sarcastic little walk in F, and then the soft heart under it."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from .themes import STORY


def walk(cue, prog, dyn):
    """The strut: a bass on 1 and 3, dry chords on 2 and 4. prog: (bar, bass on 1, bass on 3, chord)."""
    for bar, b1, b3, ch in prog:
        t = 4 * (bar - 1)
        for beat, n in ((0, b1), (2, b3)):
            if n != '-':
                cue.tracks['bass'].hit(line(f'{n}:1', t + beat), dyn, ring=0.9, damp=0.2)
                cue.tracks['cello_pizz'].hit(line(f'{n}:1', t + beat, 12), dyn - 0.12, ring=0.7, damp=0.18)
        if ch != '-':
            lo, *hi = ch.split()
            for beat in (1, 3):
                cue.tracks['viola_pizz'].hit(line(f'{lo}:.5', t + beat), dyn - 0.13, ring=0.55, vary=.07)
                cue.tracks['violin_pizz'].hit(line(f'[{" ".join(hi)}]:.5', t + beat), dyn - 0.15, ring=0.55, spread=0.016, vary=.07)


def write():
    tempo = Tempo([(0, 97), (54, 97), (60, 92), (64, 78), (64, 61), (76, 62), (88, 60), (96, 54), (104, 50)], 104,
                  phrases=[(8, 16, .02), (16, 24, .02), (24, 32, .02), (32, 40, .02), (67, 75, .07), (76, 84, .05), (84, 92, .05)],
                  holds=[(63.5, .25), (92, .12)], pins=[(64, 40.0), (76, 52.0), (104, 80.0)])
    c = Cue('story-tender', 80, tempo)
    c.space = dict(size=0.85, rt=1.9, late=-11.0, early=-8.0)
    c.track('bass', 'cbs_pizz', gain=3, pan=.45, depth=.2, wet=0, loose=.010)
    c.track('cello_pizz', 'vcl_pizz', gain=3, pan=.38, depth=.2, air=5, wet=0, loose=.010)
    c.track('viola_pizz', 'vla_pizz', gain=3, pan=.2, depth=.2, air=7, wet=0, loose=.010)
    c.track('violin_pizz', 'vln_pizz', gain=2, pan=-.35, depth=.2, air=7, wet=0, loose=.010)
    c.track('tune_pizz', 'vln_pizz', gain=3, pan=-.5, depth=.18, air=7, wet=0, loose=.010)
    cl = c.track('clarinet', 'clar', gain=0, pan=.08, depth=.3, width=.5, lag=.004, air=4)
    ce = c.track('celesta', 'glock', gain=1, pan=-.42, depth=.45, high=7000, shift=12)
    tri = c.track('triangle', 'tri', gain=-6, pan=.5, depth=.6)
    pn = c.track('piano', 'piano', gain=3, pan=-.05, depth=.12, width=.8, wet=1, loose=.004)
    v1 = c.track('violins1', 'vln', gain=-1.5, pan=-.55, depth=.4)
    lead = c.track('leader', 'solo_vln', gain=-6.5, pan=-.42, depth=.3, wet=1, tune=.01)
    v1b = c.track('violins1_low', 'vln', gain=-6.5, pan=-.35, depth=.45, tune=.03, shift=2)
    v2 = c.track('violins2', 'vln', gain=-6, pan=-.25, depth=.45, tune=-.02)
    va = c.track('violas', 'vla', gain=-5, pan=.22, depth=.42)
    vc = c.track('cellos', 'vcl', gain=-4, pan=.5, depth=.4)
    vt = c.track('cellos_tune', 'vcl', gain=-7, pan=.42, depth=.4, tune=.02)
    cb = c.track('basses', 'cbs', gain=-6, pan=.62, depth=.5)

    def celesta(evs, dyn, **kw):
        """A celesta made of the softest glockenspiel an octave down, felt on the hammer."""
        ce.hit(evs, dyn, dark=4200, damp=.35, **kw)

    # ---- the walk, 0 to 40 s
    walk(c, [(1, 'F1', 'C2', 'A3 C4 F4'), (2, 'F1', '-', 'A3 C4 F4')], .5)
    c.tracks['bass'].hit(line('C2:.5 D2:.5 E2:.5', 6), .42, ring=.35)
    celesta(line('r:3.5 C6:.5 | r:1.5 A5:.5 r:1 F5:.5', 0), .42)
    walk(c, [(3, 'F1', 'C2', 'A3 C4 F4'), (4, 'E1', 'C2', 'Bb3 C4 G4'), (5, 'G1', 'D2', 'Bb3 D4 F4'), (6, 'F#1', 'D2', 'C4 D4 A4'),
             (7, 'Bb1', 'F1', 'Bb3 D4 F4'), (8, 'C2', 'F#1', 'A3 C4 F4'), (9, 'G1', 'C2', 'Bb3 D4 F4'), (10, 'F1', '-', 'A3 C4 F4')], .55)
    cl.sing(line(STORY, 8), .62, stac='clar_stac', release=.12)
    cl.sing(shifted(line(STORY, 16), semis=2)[:1] + line('G4:.5. Bb4:1 A4:.5. G#4:.5. A4:.5. E5:.5~ D5:1.5', 16.5), .64, stac='clar_stac', release=.12)
    cl.sing(line('D5:.5. C5:.5. Bb4:1 r:.5 D5:.5. C5:.5. Bb4:.5. | A4:.75~ Bb4:.25~ C5:.5. F5:.5. E5:.5~ D5:1 r:.5 | '
                 'Bb4:.5. A4:.5. G4:.5. D5:.5~ C5:1 E4:.5. G4:.5. | F4:1', 24), .63, stac='clar_stac', release=.12)
    c.tracks['tune_pizz'].hit(line('r:2 G5:.5 E5:.5 C5:1', 12), .5, ring=.5)
    c.tracks['tune_pizz'].hit(line('r:2 A5:.5 F#5:.5 D5:1', 20), .5, ring=.5)
    c.tracks['tune_pizz'].hit(line('r:2 [A4 C5]:.5 r:.5 F5:.5', 36), .56, ring=.5)
    tri.groove('tri', '......3.......2.', 24, .5, 1)
    # the middle: the celesta takes the tune, the clarinet slinks underneath
    walk(c, [(11, 'D2', 'A1', 'A3 D4 F4'), (12, 'C2', 'B1', 'G3 D4 F4'), (13, 'Bb1', 'F1', 'A3 D4 F4'), (14, 'C2', 'G1', 'Bb3 E4 G4')], .5)
    celesta(line('C5:.5 F5:.5 A5:1 G5:.5 F#5:.5 G5:.5 D6:.5 | C6:1.5 B5:.5 r:1 G5:.5 B5:.5 | '
                 'D6:.5 C6:.5 A5:1 F5:.5 E5:.5 F5:.5 A5:.5 | G5:1.5 E5:.5 r:.5 C6:.5 Bb5:.5 G5:.5', 40), .58)
    c.tracks['tune_pizz'].hit(line('C5:.5 F5:.5 A5:1 G5:.5 F#5:.5 G5:.5 D6:.5 | C6:1', 40), .3, ring=.4)
    cl.sing(line('F4:2~ E4:1~ D4:1~ | D4:1.5~ F4:.5~ D4:1 r:1 | A3:1.5~ Bb3:.5~ C4:1~ D4:1~ | E4:2 r:2', 40), .44, release=.2)
    # the question: everybody stops, one wrong note hangs in the air
    walk(c, [(15, 'G1', '-', 'Bb3 D4 F4')], .45)
    c.tracks['bass'].hit(line('C2:1', 60), .42, ring=1.2)
    cl.sing(line('C4:.5. F4:.5. A4:1.5~ G4:.75~ F#4:2.6', 58), [(58, .6), (61, .55), (64, .3)], stac='clar_stac', release=.35, swell=.02)
    celesta(line('C6:.5', 62.5), .34)

    # ---- the heart, 40 to 80 s
    def piano(text, at, dyn, **kw):
        pn.hit(line(text, at), dyn, dark=3600, spread=.028, damp=.22, vary=.03, **{**dict(every=2), **kw})

    piano('[F2 C3]:3.9 r:.1 | [D2 A2 F3]:3.8 r:.2 | [Bb1 F2 D3]:1.9 r:.1 [C2 G2]:1.9', 64, .34, ring=3.6)
    piano('r:1 G3:1 A3:1 r:1 | r:2 B3:1 A3:1 | r:1 F3:1 Bb3:1', 64, .27, ring=2.6)
    piano('C4:.5 F4:.5 | A4:2 G4:.5 F#4:.5 G4:.5 D5:.5 | C5:3', 67, [(67, .4), (69, .48), (75, .44)], ring=2.8, every=.5)
    strings = [cb, vc, va, v2]
    c.choir(chords('- - A3 - :4 / - A2 A3 D4 :2 / - G2 B3 D4 :2 / Bb1 F2 A3 D4 :2 / C2 G2 Bb3 F4 :2 / '
                   'F2 C3 A3 C5 :2 / F2 D3 B3 D5 :2 / E2 G2 G3 C5 :2 / A1 E3 G3 C5 :2 / Bb1 F2 A3 D5 :2 / G1 D3 Bb3 D5 :2 / '
                   'C2 G2 A3 D5 :2 / C2 G2 Bb3 C5 :2 / F1 C3 A3 C5 :4 / F1 C3 G3 A4 :5', 64), strings,
            [(64, .12), (70, .30), (72, .36), (75.5, .74), (76, .84), (80, .74), (84, .70), (88, .55), (92, .36), (97, .12), (100, .02)])
    sweep = [(75, .66), (76, .92), (79, .82), (81, .74), (84, .80), (88, .60), (92, .40), (95, .22)]
    tune = 'C5:.5~ F5:.5 | A5:2 G5:.5~ F#5:.5~ G5:.5~ D6:.5 | C6:3 A5:1~ | D6:1.5~ C6:.5 Bb5:1~ A5:1 | G5:1.5~ A5:.5 G5:1~ E5:1 | F5:3'
    v1.sing(line(tune, 75), sweep, arch=.06, fade=.09, release=.6, detach=.98)
    lead.sing(line(tune, 75), sweep, arch=.06, fade=.08, release=.6, detach=.97, scoop=.15)
    v1b.sing(line(tune, 75, -12), sweep, arch=.06, fade=.10, release=.6, detach=.98)
    vt.sing(line('C4:.5~ F4:.5~ | A4:2~ G4:.5~ F#4:.5~ G4:.5~ D4:.5~ | E4:3', 75), sweep, arch=.05, fade=.12, release=.6)
    piano('[F2 C3 A3]:2 [F2 D3 B3]:2 | [E2 C3 G3]:2 [A2 E3 G3]:2 | [Bb1 F2 D3]:2 [G2 D3 F3]:2 | [C2 G2 F3]:2 [C2 G2 E3]:2', 76, [(76, .5), (92, .32)], ring=2.2)
    piano('r:.5 C4:.5 F4:.5 A4:.5 r:.5 D4:.5 G4:.5 B4:.5 | r:.5 C4:.5 E4:.5 G4:.5 r:.5 C4:.5 E4:.5 G4:.5 | '
          'r:.5 D4:.5 F4:.5 A4:.5 r:.5 Bb3:.5 D4:.5 F4:.5 | r:.5 A3:.5 D4:.5 r:.5 r:.5 Bb3:.5 C4:.5', 76, [(76, .42), (92, .26)], ring=1.6)
    piano('[F1 C2 A2]:4 | [F1 C2]:4 [F1 C2 G2 A2]:4', 92, .30, ring=4.2)
    piano('r:3 C4:.5 F4:.5 | A4:2.2 G4:.8 F4:1', 92, [(92, .36), (99, .28)], ring=3.4, every=4)
    celesta(line('C6:.5 F6:.5 A6:1', 97.5), .26)
    piano('[C4 G4 A4 C5]:4', 100, .24, ring=5)

    c.voice_room = [(0, 40, -2.5), (40, 50.5, -2.5), (62, 80, -2.5)]
    c.section('walk-intro', 0, 8, 'pizzicato strut, two celesta drops')
    c.section('walk-melody', 8, 40, 'clarinet melody over the strut')
    c.section('walk-middle', 40, 56, 'celesta takes the melody, clarinet slinks under it')
    c.section('question', 56, 64, 'the band stops, one wrong note hangs: room for a punchline')
    c.section('heart-piano', 64, 74, 'felt piano, first strings')
    c.section('swell', 74, 92, 'full strings with the melody, the peak is at 52.0 s')
    c.section('quiet-end', 92, 104, 'piano, three celesta notes, last chord')
    c.hits = [{'at': 52.0, 'what': 'swell, top of the melody'}, {'at': round(float(tempo(100)), 2), 'what': 'last chord'}]
    c.stops = [{'from': round(float(tempo(62.8)), 2), 'to': 40.0, 'what': 'only a held clarinet, dying away'}]
    c.about = {'key': 'F major', 'bpm': [96, 60], 'melody': 'C F A G F# G D C', 'use': 'sarcastic stories with a soft heart'}
    return c
