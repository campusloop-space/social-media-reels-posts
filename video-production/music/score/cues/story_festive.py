"""story-festive: a winter evening with a fire or a sky full of kites. A shuffle for a big two-headed drum, claps and a
high plucked string. Then everything stops and one string sings alone, until the drums come back to it."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from . import kit, made
from .themes import FESTIVE_A, FESTIVE_B, FESTIVE_C, FESTIVE_D

THIRD = 1 / 3
RIFF = {'G': 'G4:2/3 D5:1/3 B4:2/3 G4:1/3 A4:2/3 D5:1/3 B4:1', 'F': 'F4:2/3 C5:1/3 A4:2/3 F4:1/3 G4:2/3 C5:1/3 A4:1',
        'C': 'G4:2/3 E5:1/3 C5:2/3 G4:1/3 A4:2/3 E5:1/3 C5:1', 'D': 'F#4:2/3 D5:1/3 A4:2/3 F#4:1/3 G4:2/3 D5:1/3 A4:1',
        'Am': 'A4:2/3 E5:1/3 C5:2/3 A4:1/3 B4:2/3 E5:1/3 C5:1', 'Em': 'G4:2/3 E5:1/3 B4:2/3 G4:1/3 A4:2/3 E5:1/3 B4:1'}
DRONE = {'G': '[G3 D4]', 'F': '[F3 C4]', 'C': '[G3 C4 E4]', 'D': '[F#3 A3 D4]', 'Am': '[A3 C4 E4]', 'Em': '[G3 B3 E4]'}
ROOT = {'G': 'G1', 'F': 'F1', 'C': 'C2', 'D': 'D2', 'Am': 'A1', 'Em': 'E1'}


def write():
    tempo = Tempo([(0, 100), (72, 101), (80, 98), (80, 86), (92, 84), (100, 88), (104, 98), (108, 102), (128, 102), (136, 100)], 136,
                  phrases=[(80, 88, .05), (88, 96, .05)], holds=[(80, .45)], pins=[(80, 48.5), (136, 83.0)])
    c = Cue('story-festive', 83, tempo)
    c.space = dict(size=0.95, rt=1.6, late=-13.0, early=-8.0)
    T = c.track
    dhol = T('dhol_low', 'giant', gain=3, pan=-.08, depth=.18, wet=-3, tune=-1, loose=.004)
    hand = T('dhol_hand', 'giant_hand', gain=3, pan=-.12, depth=.18, wet=-3, loose=.004)
    stick = T('dhol_stick', 'tom_hi_st', gain=5, pan=.14, depth=.2, wet=-3, tune=5, loose=.004, dip=-5, low=160)
    tab = T('tabla_low', 'conga', gain=3, pan=.3, depth=.2, wet=-2, tune=-4, loose=.004)
    dar = T('tabla_high', 'dar3', gain=5, pan=.36, depth=.2, wet=-2, loose=.004, dip=-4)
    clp = T('claps', 'claps', gain=3, pan=-.35, depth=.3, wet=0, loose=.006, dip=-6)
    clp2 = T('clap_near', 'clap', gain=0, pan=.45, depth=.28, wet=0, loose=.010, dip=-6)
    ting = T('small_cymbals', 'tri', gain=-7, pan=.5, depth=.4, tune=4, loose=.004)
    tumbi = T('tumbi', 'strum', gain=3, pan=-.42, depth=.18, wet=-1, loose=.005, shift=-3, dip=-5, high=7500)
    pluck = T('plucked_tune', 'strum', gain=2, pan=.28, depth=.2, wet=0, loose=.006, dip=-3, high=8500)
    bass = T('bass', 'cbs_pizz', gain=2, pan=.1, depth=.18, wet=-3, loose=.006)
    harm = T('harmonium', 'vla', gain=-5, pan=.12, depth=.32, width=.8, wet=0, high=3800)
    lead = T('harmonium_tune', 'vla', gain=-6, pan=.2, depth=.3, width=.6, wet=0, high=3800)
    sar = T('one_string', 'solo_vln', gain=-1, pan=-.06, depth=.2, width=.5, wet=3, shift=4, high=4200, dip=-2)
    st = kit.strings(c, -3, -1)
    flute = kit.bansuri(c, -2, pan=-.2, wet=2)

    def beat(at, bars, dyn, full=True):
        """A long-short shuffle: the deep head on 1, before 3 and on 4, the thin stick on all the others."""
        low, high = ('9....67..6..', '9..6..7..6.5'), ('..45.4.45.43', '..45.4.45.44')
        for i in range(bars):
            b = at + 4 * i
            dhol.groove('giant', low[i % 2], b, THIRD, 1, dyn, ring=.45, damp=.14)
            hand.groove('giant_hand', low[i % 2].replace('6', '4'), b, THIRD, 1, dyn, ring=.3, damp=.1)
            if full:
                stick.groove('tom_hi_st', high[i % 2], b, THIRD, 1, dyn, ring=.09, damp=.03)

    def tablas(at, bars, dyn):
        for i in range(bars):
            b = at + 4 * i
            tab.groove('conga', '7....45..4..' if i % 2 == 0 else '7..4..5..4.4', b, THIRD, 1, dyn, ring=.4, bend=([0, .10], [-1.5, 0]))
            dar.groove('dar3', '..3.43..3.43', b, THIRD, 1, dyn, ring=.2)

    def claps(at, bars, dyn, pat='...6.....6..'):
        for tr, kind in ((clp, 'claps'), (clp2, 'clap')):
            tr.groove(kind, pat, at, THIRD, bars, dyn, ring=.12, damp=.05)

    def ground(prog, at, dyn, riff=.0, reeds=.0):
        for i, name in enumerate(prog.split()):
            b = at + 4 * i
            r = ROOT[name]
            bass.hit(line(f'{r}:1 r:.667 {r}:.333 {r}:1 r:1' if i % 2 == 0 else f'{r}:1 r:1 {r}:1 {r}:1', b, 0 if r[0] in 'CD' else 12), dyn, ring=.5, damp=.12)
            if riff:
                tumbi.hit(line(RIFF[name], b), riff, ring=.26, damp=.07)
            if reeds:
                made.harmonium(harm, line(f'{DRONE[name]}:4', b), reeds)

    # 0-5 s: a high plucked string calls, hands answer
    for b in (0, 4):
        tumbi.hit(line(RIFF['G'], b), .56, ring=.3, damp=.08)
    made.harmonium(harm, line('[G3 D4]:8', 0), [(0, .30), (8, .46)], attack=.5)
    claps(0, 2, .72)
    dhol.groove('giant', '............|......6.7899', 0, THIRD, 1, .72, ring=.4)
    # 5-24 s: the dance
    beat(8, 7, [(8, .74), (36, .84)])
    claps(8, 7, .8)
    ground('G G F G G C D', 8, .62, riff=.36, reeds=.42)
    tune = '|'.join((FESTIVE_A, FESTIVE_B, FESTIVE_C, FESTIVE_D))
    pluck.hit(line(tune, 8), .62, ring=.7, vary=.06)
    made.harmonium(lead, line(tune, 8), .52, attack=.05, release=.09)
    for b in (8, 16, 24, 32):
        ting.groove('tri', '......3.....', b, THIRD, 1, .8, ring=.35)
    for tr, text in ((pluck, 'G4:1 r:1 [G4 D5]:1 r:1'), (bass, 'G2:1 r:1 G2:1 r:1')):        # everybody lands together
        tr.hit(line(text, 36), .74, ring=.6)
    beat(36, 1, .9, full=False)
    claps(36, 1, .95, '6..6..6.....')
    dhol.groove('giant', '.........678', 36, THIRD, 1, .8, ring=.35)
    # 24-43 s: the kites: small drums, long notes over them
    tablas(40, 8, [(40, .72), (68, .84)])
    claps(40, 8, .6, '.........5..')
    ground('C G Am D C G Am D', 40, .56, riff=.28, reeds=.40)
    high = 'G4:1~ C5:1~ E5:2 | D5:3~ B4:1 | C5:1~ B4:1~ A4:1~ C5:1 | A4:3 r:1 | G4:1~ C5:1~ E5:1~ G5:1 | D5:2~ B4:1~ G4:1 | A4:1~ C5:1~ B4:1~ A4:1 | F#4:2 r:2'
    flute(line(high, 40), [(40, .56), (56, .62), (60, .74), (70, .5)])
    c.choir(chords('- G2 C4 E4 :4 / - G2 B3 D4 :4 / - A2 C4 E4 :4 / - F#2 A3 D4 :4 / - G2 C4 E4 :4 / - G2 B3 D4 :4 / - A2 C4 E4 :4 / - A2 C4 D4 :4', 40),
            [None, st.vc, st.va, st.v2], [(40, .16), (60, .40), (72, .46)], bow=False)
    beat(56, 4, [(56, .52), (71, .82)], full=False)
    # 43-48 s: up, up, and stop
    beat(72, 1, .9)
    claps(72, 1, .9, '6..6..6..6..')
    ground('D', 72, .66, riff=.42, reeds=.5)
    dhol.groove('giant', '7..7..7.7789', 76, THIRD, 1, .9, ring=.35)
    stick.groove('tom_hi_st', '445445545566', 76, THIRD, 1, .8, ring=.09, damp=.03)
    tumbi.hit(line('F#4:1/3 A4:1/3 D5:1/3 F#4:1/3 A4:1/3 D5:1/3 G4:1/3 A4:1/3 D5:1/3 F#5:1/3 D5:1/3 A4:1/3', 76), [(76, .38), (80, .5)], ring=.24)
    c.choir(chords('D2 A2 F#3 C4 :7.6', 72), [st.cb, st.vc, st.va, st.v2], [(72, .24), (79.4, .78)], arch=0, release=.12)
    made.harmonium(harm, line('[F#3 A3 D4]:3.5', 76), [(76, .5), (79.5, .66)], release=.1)

    # 48-65 s: one string, one drone. Everything else listens.
    made.harmonium(harm, line('[G2 D3]:8 | [G2 D3]:4 | [F2 C3]:4 | [G2 D3]:4 | [C3 G3]:4 | [D3 A3]:4', 78 + 2.4), [(80.4, .16), (84, .40), (100, .46), (108, .40)], attack=.6)
    quiet = ('r:1 D4:.5~ G4:.5~ B4:2 | A4:.5~ G4:.5~ B4:1/ D5:2 | C5:.75/ B4:.25~ A4:1~ G4:.5/ F4:.5~ A4:1~ | G4:3 r:1 | '
             'D5:1~ E5:.4/ D5:.6~ B4:1~ G4:1~ | A4:1.5~ B4:.5~ A4:2')
    sar.sing(line(quiet, 80), [(80, .44), (86, .66), (92, .50), (97, .74), (103, .84)], arch=.10, fade=.08, release=.5, scoop=.35, slide=.2, swell=.12)
    pluck.hit(line('r:3.5 D4:.5 | r:3 r:.5 G4:.5 | r:4 | r:1 D4:.5 G4:.5 B4:2 | r:4', 80), .30, ring=2.4)
    tablas(96, 2, [(96, .34), (104, .72)])
    dhol.groove('giant', '4.....3.....|4..4..5.5678', 96, THIRD, 1, [(96, .5), (104, .9)], ring=.4)
    claps(100, 1, .6, '......4..566')
    # 65-79 s: everybody comes back to it
    beat(104, 6, [(104, .86), (127, .96)])
    claps(104, 5, .85)
    claps(124, 1, 1.0, '6..6..6..566')
    ground('G G C D G D', 104, .7, riff=.38, reeds=.5)
    back = '|'.join((FESTIVE_A, FESTIVE_C.split('|')[1], FESTIVE_D, FESTIVE_A.split('|')[0], 'D5:2/3 E5:1/3 D5:1 A4:2/3 B4:1/3 A4:1'))
    pluck.hit(line(back, 104), .66, ring=.7, vary=.06)
    made.harmonium(lead, line(back, 104), .56, attack=.05, release=.09)
    slow = line(back, 104)
    sar.sing([e._replace(tags='~') for e in slow], .84, fade=.06, release=.3, detach=.95, arch=.05)
    st.v1low.sing(shifted(slow, semis=-12), .62, fade=.07, release=.3, detach=.95, arch=.04)
    c.choir(chords('G1 D3 B3 D4 :8 / C2 G2 C4 E4 :4 / D2 A2 C4 D4 :4 / G1 D3 B3 D4 :4 / D2 A2 C4 D4 :4', 104), [st.cb, st.vc, st.va, st.v2], [(104, .40), (126, .62)])
    for b in (104, 112, 120):
        ting.groove('tri', '......3.....', b, THIRD, 1, .8, ring=.35)
    # 79-83 s: one blow, and the evening rings
    dhol.groove('giant', '9', 128, 1, 1, 1)
    hand.groove('giant_hand', '7', 128, 1)
    clp.groove('claps', '8', 128, 1, 1, .9)
    pluck.hit(line('[G3 D4 G4 B4]:7', 128), .60, ring='free', spread=.03)
    tumbi.hit(line('G4:6', 128), .42, ring=3)
    bass.hit(line('G2:5', 128), .72, ring=3, damp=.6)
    made.harmonium(harm, line('[G2 D3 G3 B3]:4.4', 128), [(128, .54), (131, .40), (133, .14)], release=1.4)
    sar.sing(line('G4:3.6', 128), [(128, .66), (131.6, .10)], arch=0, release=1.0, scoop=.2)

    c.voice_room = [(0, 83, -4.0)]
    for name, a, b, what in (('call', 0, 8, 'a high plucked string and claps'), ('dance', 8, 40, 'shuffle on the big drum, plucked strings and harmonium have the tune'),
                             ('kites', 40, 72, 'small drums, a wooden flute with long notes'), ('lift', 72, 80, 'everything pushes up and stops'),
                             ('one-string', 80, 104, 'one bowed string over a harmonium drone'), ('all-again', 104, 128, 'the drums return, everybody has the tune'),
                             ('last-blow', 128, 136, 'one blow, one chord, it rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(8), 'what': 'the dance begins'}, {'at': t(36), 'what': 'three claps together'}, {'at': t(104), 'what': 'the drums return'}, {'at': t(128), 'what': 'last blow'}]
    c.stops = [{'from': t(79.5), 'to': 48.5, 'what': 'everybody stops, only the hall rings'}]
    c.about = {'key': 'G with a flat seventh', 'bpm': [100, 86, 102], 'turn': 48.5, 'melody': 'D G B A G B, D B G', 'use': 'Lohri, kites, Pongal, wedding halls', 'glue': (0.0, 2.0)}
    return c
