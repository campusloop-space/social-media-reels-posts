"""daksha-dark: something that has no heart comes closer. A metal pulse that never hurries, low strings, a hit at 60 s."""
from engine import Cue
from notes import Tempo, chords, line

# her melody with the fourth and the sixth bent: D G# A D C Ab G Eb
BENT = 'D4:2~ G#4:2~ A4:2~ D5:4 C5:2~ Ab4:2~ G4:2~ Eb4:4'


def write():
    c = Cue('daksha-dark', 80, Tempo([(0, 96)], 128))
    c.space = dict(size=1.3, rt=2.9, late=-10.0, early=-8.0)
    T = c.track
    metal = T('metal', 'brake', gain=6, pan=-.2, depth=.3, wet=2, tune=-17, loose=0, low=120)
    metal2 = T('metal_far', 'anvil', gain=-3, pan=.45, depth=.7, wet=5, tune=-9, loose=0, low=200)
    thud = T('thud', 'bd', gain=2, pan=0, depth=.4, loose=0)
    boom = T('boom', 'bd_big', gain=4, pan=0, depth=.5, loose=0)
    cs = T('cello_spic', 'vcl_spic', gain=0, pan=.4, depth=.25, wet=-1, air=4, loose=.002)
    bs = T('bass_spic', 'cbs_spic', gain=0, pan=.55, depth=.3, wet=-1, air=4, loose=.002)
    bt, ct = T('bass_trem', 'cbs_trem', gain=-3, pan=.5, depth=.5), T('cello_trem', 'vcl_trem', gain=-3, pan=.35, depth=.5)
    vt, nt = T('viola_trem', 'vla_trem', gain=-2, pan=.1, depth=.45), T('violin_trem', 'vln_trem', gain=-5, pan=-.4, depth=.5)
    cel = T('cellos', 'vcl', gain=-2, pan=.35, depth=.4, high=3500)
    bss = T('basses', 'cbs', gain=0, pan=.55, depth=.45)
    scrape, bowm = T('scrape', 'gong_scrape', gain=-4, pan=-.5, depth=.6, wet=4), T('bowed_metal', 'brake_bow', gain=-6, pan=.5, depth=.6, wet=5, tune=-13)
    bowc = T('bowed_cymbal', 'cym_bow', gain=-2, pan=-.35, depth=.6, wet=4)
    gong, cresc = T('gong', 'gong', gain=4, pan=-.1, depth=.6, wet=2, tune=-3), T('cymbal_swell', 'cym_cresc', gain=0, pan=.3, depth=.6)
    roll = T('timpani_roll', 'timp_roll', gain=-4, pan=.1, depth=.6)
    horn = T('horns_low', 'horn_stac', gain=0, pan=-.3, depth=.5, wet=2)
    low_h = T('horn_growl', 'horn', gain=-2, pan=-.25, depth=.5, wet=2)
    vib = T('cold_bells', 'vibes_bow', gain=-7, pan=.2, depth=.7, wet=6)

    # the pulse: every beat, with a second machine five steps against four
    metal.groove('brake', '6...', 0, .25, 72, [(0, .72), (24, .78), (72, .95)])
    metal.groove('brake', '6.4.', 72, .25, 24, [(72, .85), (95, 1.1)])
    metal2.groove('anvil', '5....', 8, .25, 70, [(8, .5), (48, .8), (95, 1.1)], ring=.5)
    thud.groove('bd', '7.......5.......', 16, .25, 14, [(16, .6), (72, 1)])
    thud.groove('bd', '8..5..5.', 72, .25, 12, [(72, .8), (95, 1.1)])
    # the floor: two notes a half step apart, never still
    flat = dict(arch=0, swell=.03, lead=.5, release=.8)
    bt.sing(line('D2:16 | D2:16 | D2:16 | D2:16 | D2:12 | D2:8 | E2:4 | F2:4 | G#2:3.9', 0), [(0, .30), (16, .42), (48, .5), (72, .66), (95, .9)], **flat)
    ct.sing(line('Eb2:8 | r:8 | Eb2:8 | r:4 | Eb2:12 | r:4 | Eb2:16 | D3:12 | Eb3:8 | F3:4 | F#3:4 | A3:3.9', 4), [(4, .15), (12, .38), (48, .5), (72, .66), (95, .9)], **flat)
    bss.sing(line('D2:15 r:1 | D2:15 r:1 | Eb2:15 r:1', 24), [(24, .3), (48, .5), (72, .6)], **flat)
    scrape.strike(5.0, None, .7, ring=9)
    bowm.strike(12.5, None, .6, ring=5, soft=.8)
    bowm.strike(33.0, None, .7, ring=5, soft=.8)
    bowc.strike(21.5, None, .6, ring=7, soft=.5)
    bowc.strike(41.0, None, .7, ring=7, soft=.5)
    # 15 s: the engine starts
    eng = 'D3:.5 D3:.5 D3:.5 Eb3:.5 D3:.5 D3:.5 Ab3:.5 G3:.5'
    eng2 = 'D3:.5 D3:.5 Eb3:.5 D3:.5 F3:.5 Eb3:.5 Ab3:.5 G3:.5'
    grow = [(24, .34), (48, .55), (72, .74), (95, 1.0)]
    for bar in range(6, 24):
        t = 4 * bar
        k = 0 if bar < 18 else (0, 0, 1, 1, 3, 4)[bar - 18]
        text = eng if bar % 2 == 0 else eng2
        cs.hit(line(text, t, k), grow, ring=.28, vary=.02, stress=.1)
        if bar >= 9:
            bs.hit(line(text, t, k - 12), grow, ring=.3, vary=.02, stress=.1)
    # her melody, bent, in shivering violas; then the cellos crawl after it
    vt.sing(line(BENT, 28), [(28, .34), (36, .52), (48, .4)], fade=.12, release=.8, arch=.05)
    vt.sing(line(BENT, 52, 0), [(52, .46), (60, .62), (72, .5)], fade=.12, release=.8, arch=.05)
    cel.sing(line(BENT, 56, -12), [(56, .42), (66, .55), (76, .45)], fade=.14, release=.8, arch=.05, slide=.3)
    nt.sing(line('A5:10 | Ab5:10 | A5:4', 48), [(48, .15), (60, .3), (72, .4)], **flat)
    # 45 s: it is here
    c.choir(chords('Eb4 A4 D5 :8 / F4 B4 E5 :6 / G4 C#5 F5 :4 / Ab4 D5 G5 :3 / A4 Eb5 Ab5 :2.9', 72), [vt, nt, None], [(72, .4), (84, .65), (95, 1.05)], bow=False, release=.1)
    nt.sing(line('Eb5:8 | F5:6 | G5:4 | Ab5:3 | B5:2.9', 72), [(72, .4), (84, .65), (95, 1.05)], arch=0, release=.1, lead=.3)
    roll.sing(line('D3:15.9', 80), [(80, .05), (95.5, 1)], arch=0, lead=.4, release=.1)
    low_h.sing(line('D3:4 r:4 | Eb3:4 r:2 | F3:2~ F#3:2 | Ab3:3.8', 72), [(72, .5), (95, 1.0)], arch=0, release=.12, fade=.1)
    cresc.rise(59.62, .9, 7.0, cut=.02, damp=.03)
    # 60 s: the hit
    boom.strike(60, None, 1)
    thud.strike(60, None, 1)
    gong.strike(60, None, 1, ring=14, damp=1.5)
    metal.strike(60, None, 1)
    metal2.strike(60, None, 1, gain=2)
    horn.hit(line('[D2 D3 G#3 A3]:1', 96), .86, ring=1.2)
    cs.hit(line('[D2 A2 Eb3]:1', 96), 1, ring=1.0)
    bs.hit(line('D2:1', 96), 1, ring=1.0)
    bss.sing(line('D2:18', 96), [(96, .95), (100, .6), (114, .2)], arch=0, swell=0, release=2.5)
    nt.sing(line('Ab5:9', 96.5), [(96, .5), (105, .12)], arch=0, release=2)
    # what is left: one machine, far apart, and cold bells that almost remember her
    metal.groove('brake', '4...............', 104, .25, 5, [(104, .8), (124, .35)])
    thud.groove('bd', '4...............', 106, .25, 4, [(104, .8), (124, .3)])
    vib.sing(line('D5:4 | Ab4:4 | A4:9', 106), .5, arch=.05, lead=1.0, release=2.5)
    ct.sing(line('Eb2:14', 108), [(108, .1), (114, .3), (124, .02)], **flat)

    c.hush = [(59.66, 60.0)]
    c.voice_room = [(0, 44, -2.5), (62, 80, -2.0)]
    for name, a, b, what in (('pulse', 0, 24, 'metal pulse, low tremolo, scrapes'), ('machine', 24, 48, 'spiccato engine, bent melody in tremolo violas'),
                             ('closer', 48, 72, 'basses join, cellos crawl after the melody'), ('it-is-here', 72, 96, 'clusters climb, everything grows'),
                             ('hit', 96, 104, 'gong, drums, silence of the machine'), ('empty', 104, 128, 'one slow metal beat, cold bells')):
        c.section(name, a, b, what)
    c.hits = [{'at': 60.0, 'what': 'the hit'}]
    c.stops = [{'from': 59.66, 'to': 60.0, 'what': 'a gasp of silence before the hit'}]
    c.about = {'key': 'D with E flat and A flat', 'bpm': 96, 'melody': 'D G# A D C Ab G Eb (the Daksha melody, bent)', 'use': 'the villain, machines, danger', 'glue': (0.0, 2.0)}
    return c
