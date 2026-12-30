"""daksha-wonder: the forest opens. The melody finds its missing third; at 45 s, after one beat of silence, everything."""
from engine import Cue
from notes import Ev, Tempo, chords, line, shifted

from . import kit
from .themes import DAKSHA_A, DAKSHA_B, DAKSHA_C, DAKSHA_D

MIXO = {2, 4, 6, 7, 9, 11, 0}


def write():
    tempo = Tempo([(0, 104), (24, 107), (60, 110), (81, 108), (120, 110), (129, 104), (135, 92), (144, 84)], 144,
                  phrases=[(0, 12, .03), (12, 24, .03), (24, 36, .03), (36, 48, .03)], pins=[(81, 45.0), (129, 71.7), (144, 80.0)])
    c = Cue('daksha-wonder', 80, tempo, meter=3)
    c.space = dict(size=1.2, rt=2.5, late=-9.5, early=-8.0)
    st, harp, flute = kit.strings(c), kit.harp(c, 4), kit.bansuri(c, 4, pan=-.05, wet=3)
    st.cb.gain += 3
    horn = c.track('horns', 'horn', gain=0, pan=-.3, depth=.6, width=.9)
    horn2 = c.track('horns2', 'horn', gain=-3, pan=-.15, depth=.65, width=.9, shift=-3, tune=.03)
    glk = c.track('glock', 'glock', gain=1, pan=-.4, depth=.5, wet=2)
    vib = c.track('vibraphone', 'vibes', gain=2, pan=.35, depth=.4, wet=2)
    timp = c.track('timpani', 'timp', gain=7, pan=.15, depth=.6)
    roll = c.track('timpani_roll', 'timp_roll', gain=-5, pan=.15, depth=.6)
    bd = c.track('bass_drum', 'bd_big', gain=9, pan=.05, depth=.6)
    cym = c.track('cymbal', 'cym', gain=0, pan=.4, depth=.6, low=250)
    cresc = c.track('cymbal_swell', 'cym_cresc', gain=0, pan=.4, depth=.6, low=250)
    mark = c.track('chimes', 'mark', gain=-5, pan=-.5, depth=.5, wet=3)
    trm = c.track('violins_tremolo', 'vln_trem', gain=-5, pan=-.45, depth=.5, wet=2)
    vtr = c.track('violas_tremolo', 'vla_trem', gain=-6, pan=.2, depth=.5, wet=2)

    # 0-13 s: leaves of light: harp, bells, a flute with the first four notes
    fig = ['D3 A3 D4 E4 A4 D5', 'D3 A3 D4 F#4 A4 E5', 'C3 G3 D4 E4 G4 D5', 'A2 E3 A3 D4 E4 A4']
    for i in range(8):
        harp(' '.join(f'{n}:.5' for n in fig[i % 4].split()), 3 * i, .40 + .02 * i)
    vib.hit(line('A5:3 | F#5:3 | G5:3 | E5:3 | A5:3 | F#5:3 | G5:1.5 D5:1.5 | E5:3', 0), .34, ring=2.5, every=3)
    glk.hit(line('r:2.5 D6:.5 | r:3 | r:1.5 G6:.5 r:1 | r:3 | r:2.5 A6:.5 | r:3 | r:.5 D6:.5 G6:.5 r:1.5', 0), .40)
    flute(line('D4:1~ G4:1~ A4:.8~ C5:.2~ | D5:3.5 r:2.5 | r:3 | D4:1~ G4:1~ A4:1/ | E5:2~ D5:1~ | C5:.7~ D5:.3~ C5:.5/ A4:1.5', 3), [(3, .46), (12, .4), (18, .56), (24, .4)])
    trm.sing(line('A5:24', 0), [(0, .02), (12, .2), (24, .3)], arch=0, lead=.6)
    # 13-27 s: horns from far away take it, the strings lay the ground
    first = line(DAKSHA_A + '|' + DAKSHA_B, 24)
    horn.sing(first, [(24, .44), (36, .54), (45, .56), (48, .46)], fade=.07, release=.45, detach=.96)
    c.choir(chords('D2 A2 D3 A3 D4 :3 / D2 A2 F#3 A3 D4 :3 / C2 G2 E3 G3 E4 :3 / A1 A2 E3 G3 C#4 :3 / G1 D3 B3 D4 G4 :3 / C2 G2 E3 C4 G4 :3 / A1 E3 C4 E4 A4 :3 / D2 A2 F#3 D4 A4 :3', 24),
            [st.cb, st.vc, st.va, st.v2, st.v1], [(24, .32), (36, .46), (48, .50)])
    for i in range(8):
        harp(' '.join(f'{n}:.5' for n in ['D3 A3 D4 F#4 A4 D5', 'D3 A3 D4 F#4 A4 D5', 'C3 G3 C4 E4 G4 C5', 'A2 E3 A3 C#4 E4 A4', 'G2 D3 G3 B3 D4 G4',
                                                                 'C3 G3 C4 E4 G4 D5', 'A2 E3 A3 C4 E4 A4', 'D3 A3 D4 F#4 A4 D5'][i].split()), 24 + 3 * i, .44)
    timp.hit(line('r:9 A2:3 | r:6 A2:2 D3:1', 24), .36)
    glk.hit(line('r:5 A6:1 | r:5 E6:1 | r:5 G6:1 | r:5 F#6:1', 24), .4)
    # 27-45 s: the climb; every four bars higher, everything starts to shake
    st.v1.sing(line(DAKSHA_C, 48), [(48, .55), (60, .62)], fade=.09, release=.5, detach=.98)
    st.leader.sing(line(DAKSHA_C, 48), [(48, .55), (60, .62)], fade=.08, release=.5, detach=.97, scoop=.15)
    st.vct.sing(line(DAKSHA_C, 48, -12), [(48, .5), (60, .6)], fade=.09, release=.5, detach=.98)
    flute(shifted(line('r:2 E5:.5~ F#5:.5~ | G5:.5~ A5:.5~ B5:1/ A5:1', 51)), .5)
    c.choir(chords('- A2 E3 A3 E4 :3 / - F#2 F#3 A3 D4 :3 / - E2 E3 G3 B3 :3 / - G2 D3 B3 D4 :3 / Bb1 F2 F3 Bb3 D4 :3 / C2 G2 G3 C4 E4 :3 / Bb1 F2 D4 F4 Bb4 :3 / C2 G2 E4 G4 C5 :3 / '
                   'A1 E3 E4 A4 C#5 :3 / A1 E3 E4 G4 D5 :3 / A1 E3 E4 A4 E5 :2', 48), [st.cb, st.vc, st.va, st.v2, None], [(48, .4), (60, .5), (72, .62), (79, .82), (80, .86)])
    horn.sing(line('Bb3:3 | C4:1.5~ E4:1.5 | F4:3 | G4:1.5~ E4:1.5 | A4:3 | A4:1 A4:1 A4:1 | A4:1 A4:.9', 60), [(60, .46), (72, .60), (79, .80)], fade=.07, release=.16, detach=.9)
    horn2.sing(line('F3:3 | G3:3 | Bb3:3 | C4:3 | E4:3 | D4:1 D4:1 D4:1 | E4:1 E4:.9', 60), [(60, .42), (72, .56), (79, .76)], fade=.07, release=.16, detach=.9)
    st.v1.sing(line('D5:1~ E5:1~ F5:1~ | G5:1.5~ E5:1.5 | F5:1~ G5:1~ Bb5:1~ | C6:1.5~ G5:1.5 | A5:3 | B5:3~ | C#6:1.9', 60), [(60, .55), (72, .70), (79, .86)], fade=.09, release=.14, detach=1)
    trm.sing(line('Bb5:3 | C6:3 | D6:3 | E6:3 | E6:3 | D6:3 | E6:1.9', 60), [(60, .25), (79, .85)], arch=0, release=.14)
    vtr.sing(line('F4:3 | G4:3 | Bb4:3 | C5:3 | C#5:3 | D5:3 | E5:1.9', 60), [(60, .25), (79, .85)], arch=0, release=.14)
    for i, ch in enumerate(['Bb2 F3 Bb3 D4 F4 Bb4', 'C3 G3 C4 E4 G4 C5', 'Bb2 F3 Bb3 D4 F4 Bb4', 'C3 G3 C4 E4 G4 C5', 'A2 E3 A3 C#4 E4 A4', 'A2 E3 A3 D4 E4 A4']):
        harp(' '.join(f'{n}:.5' for n in ch.split()), 60 + 3 * i, .5 + .04 * i)
    roll.sing(line('A2:7.9', 72), [(72, .1), (79.6, .95)], arch=0, lead=.3, release=.12)
    swell = float(c.time(80))
    cresc.rise(swell - .05, .6, 3.9, cut=.02, damp=.05)
    # one beat of silence (44.44 to 45 s), and then the whole valley
    whole = line('|'.join((DAKSHA_A, DAKSHA_B, DAKSHA_C, DAKSHA_D)), 81)
    big = [(81, .97), (93, .90), (99, .98), (105, .94), (109, 1.0), (117, .96), (120, 1.0), (126, .80), (129, .6)]
    less = lambda k: [(b, v - k) for b, v in big]
    high = shifted(whole[:len(line(DAKSHA_A + '|' + DAKSHA_B))], semis=12) + [e for e in whole if e.beat >= 105]
    for tr, ev, d in ((st.v1, high, big), (st.leader, high, less(.05)), (st.v1low, whole, less(.05)), (horn, whole, less(.02)), (st.vct, [e._replace(midi=(e.midi[0] - 12,)) for e in whole], less(.05))):
        tr.sing([e._replace(tags=e.tags.replace('~', '~' if i % 3 else '')) for i, e in enumerate(ev)], d, fade=.08, release=.4, detach=.97)
    horn2.sing([Ev(e.beat, e.dur, (e.midi[0] - 12,), e.tags) for e in whole if e.beat < 105], less(.08), fade=.08, release=.4)
    c.choir(chords('D2 A2 A3 D4 D4 :3 / D2 A2 F#3 A3 D5 :3 / C2 G2 E3 G3 E4 :3 / A1 E3 E4 A4 C#5 :3 / G1 D3 B3 D4 B4 :3 / C2 G2 E4 G4 C5 :3 / F1 C3 A3 C4 F4 :3 / D2 A2 F#3 A3 D4 :3 / '
                   'A1 E3 A3 E4 A4 :3 / F#1 F#2 D4 F#4 A4 :3 / E2 G2 B3 E4 G4 :3 / G1 G2 D4 G4 B4 :3 / Bb1 F2 Bb3 D4 Bb4 :3 / F1 C3 A3 F4 A4 :3 / A1 E3 G3 C#4 A4 :3 / D2 A2 F#3 A3 D4 :3', 81),
            [st.cb, st.vc, st.va, st.v2, None], less(.06))
    chd = ['D3 A3 D4 E4 A4 D5', 'D3 A3 D4 F#4 A4 D5', 'C3 G3 C4 E4 G4 C5', 'A2 E3 A3 C#4 E4 A4', 'G2 D3 G3 B3 D4 G4', 'C3 G3 C4 E4 G4 C5', 'F2 C3 F3 A3 C4 F4', 'D3 A3 D4 F#4 A4 D5',
           'A2 E3 A3 B3 E4 A4', 'F#2 D3 F#3 A3 D4 F#4', 'E2 B2 E3 G3 B3 E4', 'G2 D3 G3 B3 D4 G4', 'Bb2 F3 Bb3 D4 F4 Bb4', 'F2 C3 F3 A3 C4 F4', 'A2 E3 A3 C#4 E4 A4', 'D3 A3 D4 F#4 A4 D5']
    for i, ch in enumerate(chd):
        up = ch.split()
        harp(' '.join(f'{n}:.5' for n in up), 81 + 3 * i, .72)
        harp(' '.join(f'{n}:.5' for n in up[::-1]), 81 + 3 * i, .5, shift=12)
    harp.gliss(kit.scale(50, 86, MIXO), 78.3, 1.6, .5, .95)
    for b, v in ((81, .95), (93, .7), (105, .85), (117, .8)):
        cym.strike(float(c.time(b)), None, v, ring=5, damp=.6)
        bd.strike(float(c.time(b)), None, v * .85)
    timp.hit(line('D3:2 A2:1 | D3:3 | C3:3 | A2:1 A2:1 A2:1 | G2:3 | C3:3 | F3:3 | D3:2 A2:1 | A2:3 | F#2:3 | r:3 | G2:3 | Bb2:3 | F3:3 | A2:1 A2:1 A2:1 | D3:3', 81), .72)
    glk.hit(line('r:3 | D6:.5 F#6:.5 A6:.5 D7:.5 r:1 | r:3 | r:1 E6:.5 A6:.5 r:1 | r:3 | r:2 E6:.5 G6:.5 | r:3 | F#6:.5 A6:.5 D7:.5 r:1.5 | r:3 | A6:.5 F#6:.5 D6:.5 r:1.5', 81), .62)
    mark.strike(float(c.time(81)), None, .7, ring=6)
    # 72-80 s: afterglow
    c.choir(chords('D2 A2 F#3 A3 E4 :6 / D2 A2 F#3 A3 D4 :9', 129), [st.cb, st.vc, st.va, st.v2], [(129, .46), (135, .30), (142, .04)], bow=False)
    st.v1.sing(line('F#5:3~ E5:3~ | D5:8', 129), [(129, .46), (136, .32), (143, .04)], fade=.12, release=1.0)
    for i, ch in enumerate(['D3 A3 D4 E4 A4 D5', 'D3 A3 E4 F#4 A4 E5', 'D3 A3 D4 F#4 A4 D5']):
        harp(' '.join(f'{n}:.5' for n in ch.split()), 129 + 3 * i, .42 - .05 * i)
    harp('[D3 A3 F#4 D5]:4', 138, .32, ring=5, spread=.09)
    glk.hit(line('D6:1 A6:1 | r:4 E6:1 | r:2 A6:1', 131), .3)
    flute(line('D4:1~ G4:1~ A4:1~ | D5:3.5', 133), [(133, .4), (138, .3), (141, .1)], release=.9)

    c.hush = [(swell + .02, 45.0)]
    c.voice_room = [(0, 41, -2.5), (72, 80, -2.0)]
    for name, a, b, what in (('light', 0, 24, 'harp, vibraphone, glockenspiel, flute with the first notes'), ('horns-far', 24, 48, 'horns with the melody, warm strings'),
                             ('climb', 48, 80, 'every four bars higher, tremolo, timpani roll'), ('silence', 80, 81, 'one beat of nothing'),
                             ('wonder', 81, 129, 'the full orchestra with the whole melody'), ('afterglow', 129, 144, 'harp, flute, high strings, a long D major')):
        c.section(name, a, b, what)
    c.hits = [{'at': 45.0, 'what': 'the big moment'}] + [{'at': round(float(tempo(b)), 2), 'what': w} for b, w in ((93, 'second phrase'), (105, 'third phrase'), (117, 'last phrase'))]
    c.stops = [{'from': round(float(tempo(80)), 2), 'to': 45.0, 'what': 'silence before the big moment'}]
    c.about = {'key': 'D major with a flat seventh', 'bpm': 108, 'meter': '3/4', 'melody': 'D G A D C A G E, the third (F#) arrives', 'use': 'Daksha sees something wonderful'}
    return c
