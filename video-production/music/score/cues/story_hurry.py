"""story-hurry: the clock is faster than your legs. C minor, ticking and pushing; it stops in the middle of a chord, and
the same five notes come back slowly in E flat."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from . import kit
from .themes import HURRY

# (cello note, viola pattern of three notes) for each bar
RUN = [('C3', 'G3 C4 Eb4'), ('C3', 'G3 C4 D4'), ('Ab2', 'Ab3 C4 Eb4'), ('Ab2', 'Ab3 C4 D4'), ('F2', 'Ab3 C4 F4'), ('F2', 'Ab3 C4 D4'), ('G2', 'G3 B3 F4'), ('G2', 'G3 B3 D4')]
LATE = [('C3', 'G3 C4 Eb4'), ('Bb2', 'G3 Bb3 Eb4'), ('Ab2', 'Ab3 C4 Eb4'), ('F2', 'Ab3 C4 F4'), ('G2', 'G3 C4 Eb4'), ('G2', 'G3 B3 D4'), ('Ab2', 'Ab3 C4 Eb4'), ('G2', 'G3 B3 F4')]
RUSH = [('Ab2', 'Ab3 C4 Eb4'), ('Bb2', 'Bb3 D4 F4'), ('C3', 'C4 Eb4 G4'), ('C#3', 'C#4 F4 G#4'), ('D3', 'D4 F4 G#4'), ('G2', 'D4 F4 B4')]


def write():
    tempo = Tempo([(0, 132), (80, 132), (104, 138), (105, 138), (108, 90), (108, 65), (128, 65), (140, 58)], 140,
                  phrases=[(108, 116, .05), (116, 128, .05)], pins=[(80, 36.36), (104, 47.0), (108, 49.0), (140, 80.0)])
    c = Cue('story-hurry', 80, tempo)
    c.space = dict(size=0.8, rt=1.6, late=-14.0, early=-8.0)
    T = c.track
    tick = T('tick', 'wood_hi', gain=3, pan=.3, depth=.15, wet=-4, tune=-9.46, loose=.001, dip=-8)  # G5: under the clear band of a voice
    tock = T('tock', 'wood_hi', gain=4, pan=.3, depth=.15, wet=-4, tune=-16.45, loose=.001, dip=-8)  # C5
    vcs, vas = T('cello_spic', 'vcl_spic', gain=2, pan=.4, depth=.2, wet=-2, air=2), T('viola_spic', 'vla_spic', gain=0, pan=.12, depth=.24, wet=-2)
    vns, cbs = T('violin_spic', 'vln_spic', gain=-5, pan=-.45, depth=.26, wet=-2), T('bass_pizz', 'cbs_pizz', gain=3, pan=.5, depth=.2, wet=-3)
    tun, clr = T('tune_pizz', 'vln_pizz', gain=0, pan=-.4, depth=.16, wet=-1, air=3), T('clarinet', 'clar', gain=0, pan=.05, depth=.24, width=.5)
    drum, box = T('frame_drum', 'frame_lo', gain=3, pan=-.1, depth=.2, wet=-3), T('cajon', 'cajon_hi', gain=2, pan=.1, depth=.2, wet=-3, dip=-5)
    hand, shk = T('hands', 'conga_mute', gain=2, pan=.32, depth=.2, wet=-3, dip=-3), T('shaker', 'shaker', gain=-10, pan=-.5, depth=.25, wet=-5)
    bd = T('bass_drum', 'bd', gain=1, pan=0, depth=.35, wet=-2)
    st = kit.strings(c, -2, -1)
    piano = kit.felt_piano(c, 7, dark=4400)

    def clock(at, beats, dyn, fast=False):
        tick.groove('wood_hi', '6.' if not fast else '6.4.', at, .5 if not fast else .25, beats, dyn)
        tock.groove('wood_hi', '.5' if not fast else '.3.3', at, .5 if not fast else .25, beats, dyn)

    def run(bars, at, dyn, high=False):
        """Eighth notes that never sit down: the lean moves through the bar."""
        less = [(b, v - .05) for b, v in dyn] if isinstance(dyn, list) else dyn - .05
        for i, (low, three) in enumerate(bars):
            a, b, d = three.split()
            t = at + 4 * i
            lean = '>??>??>?' if i % 2 == 0 else '>??>?>??'
            vas.hit(line(' '.join(f'{n}:.5{m}' for n, m in zip((a, b, d, a, b, d, a, b), lean)), t), dyn, ring=.13, damp=.05, stress=.08, vary=.04)
            vcs.hit(line(f'{low}:.5> r:.5 {low}:.5 {low}:.5? r:.5 {low}:.5 {low}:.5> {low}:.5?', t), less, ring=.16, damp=.05)
            cbs.hit(line(f'{low}:1 r:1.5 {low}:.5 {low}:1', t, -12), dyn, ring=.4, damp=.1)
            if high:
                vns.hit(line(' '.join(f'{n}:.5?' for n in (d, b, d, b, d, b, d, b)), t), less, ring=.11, damp=.05)

    # 0-7 s: a clock, and somebody who looks at it
    clock(0, 16, [(0, .75), (16, .85)])
    cbs.hit(line('C2:4 | C2:4 | C2:3 C2:1 | C2:2 B1:2', 0), .5, ring=.5)
    vcs.hit(line('r:4 | r:2.5 C3:.5 C3:1 | r:.5 C3:.5 r:1.5 C3:.5 C3:1 | C3:.5 C3:.5 C3:.5 C3:.5 B2:.5 B2:.5 B2:.5 B2:.5', 0), [(0, .36), (16, .56)], ring=.16, damp=.05)
    tun.hit(line('r:4 | r:2 G4:.5 r:.5 C5:1 | r:4 | r:2 D5:.5 B4:.5 G4:1', 0), .44, ring=.3)
    # 7-22 s: late
    clock(16, 32, .8)
    run(RUN, 16, .56)
    drum.groove('frame_lo', '6..4..3.', 16, .5, 8, .85, ring=.5)
    box.groove('cajon_hi', '..3...4.', 16, .5, 8, .75, ring=.2)
    lines = [(line(HURRY, 16), 0), (line('r:.5 Ab4:.5. C5:.5. D5:.5. Eb5:1. F5:.5. Eb5:.5. | C5:1. Ab4:1. r:2', 24), 0),
             (line('r:.5 F4:.5. Ab4:.5. C5:.5. D5:1. C5:.5. Ab4:.5. | C5:1. F4:1. r:2', 32), 0), (line('r:.5 G4:.5. B4:.5. D5:.5. F5:1. D5:.5. B4:.5. | D5:1. G4:1. r:2', 40), 0)]
    for evs, _ in lines:
        tun.hit(evs, .56, ring=.3)
        clr.sing(shifted(evs, semis=-12), .60, stac='clar_stac', release=.1, fade=.05, detach=.8)
    st.va.sing(line('r:2 Eb4:2 | r:2 D4:2 | r:2 C4:2 | r:2 F4:2', 20)[:1] + line('r:2 C4:2', 28) + line('r:2 Ab3:2', 36) + line('r:2 B3:2', 44), .42, release=.25)
    # 22-36 s: later; the violins push
    bd.strike(float(c.time(48)), None, .6)
    clock(48, 32, .85)
    run(LATE, 48, .62)
    drum.groove('frame_lo', '7..5..4.|7..5.54.', 48, .5, 4, .9, ring=.5)
    box.groove('cajon_hi', '..4...4.|..4...45', 48, .5, 4, .8, ring=.2)
    hand.groove('conga_mute', '..3.4.3.', 48, .5, 8, .7)
    shk.groove('shaker', '4353', 48, .25, 32, .6)
    push = line('C5:4~ | Bb4:2~ Eb5:2~ | C5:3~ Eb5:1~ | F5:4 | Eb5:2~ G5:2~ | F5:2~ D5:2~ | Eb5:3~ C5:1~ | D5:4', 48)
    grow = [(48, .40), (60, .58), (64, .52), (80, .70)]
    st.v1.sing(push, grow, fade=.10, release=.3, detach=.98)
    st.v1low.sing(shifted(push, semis=-12), grow, fade=.10, release=.3, detach=.98)
    st.vct.sing(shifted(push, semis=-12), [(b, v - .08) for b, v in grow], fade=.10, release=.3, detach=.98)
    for at in (52, 60, 68):
        tun.hit(line('r:1.5 G4:.5 C5:.5 D5:.5 Eb5:1' if at != 60 else 'r:1.5 F4:.5 Ab4:.5 C5:.5 D5:1', at), .48, ring=.28)
    # 36-47 s: now it runs by itself
    bd.strike(float(c.time(80)), None, .7)
    clock(80, 24, [(80, .85), (104, 1.0)], fast=True)
    run(RUSH, 80, [(80, .66), (104, .86)], high=True)
    drum.groove('frame_lo', '7..6..6.|7.6.6.6.', 80, .5, 3, [(80, .9), (104, 1.0)], ring=.4)
    box.groove('cajon_hi', '..4...4.|..4.4.45', 80, .5, 3, [(80, .8), (104, 1.0)], ring=.2)
    hand.groove('conga_mute', '4.334.33', 80, .25, 12, [(80, .7), (104, .95)])
    shk.groove('shaker', '5353', 80, .25, 24, [(80, .6), (104, .9)])
    climb = line('Eb5:4~ | D5:2~ F5:2~ | G5:4~ | F5:2~ G#5:2~ | G#5:4~ | G5:2~ F5:1~ D5:1', 80)
    peak = [(80, .58), (96, .80), (103.8, .94)]
    st.v1.sing(climb, peak, fade=.08, release=.12, detach=.98, arch=.02)
    st.v1low.sing(shifted(climb, semis=-12), peak, fade=.08, release=.12, detach=.98, arch=.02)
    st.vct.sing(shifted(climb, semis=-12), [(b, v - .06) for b, v in peak], fade=.08, release=.12, detach=.98, arch=.02)
    c.choir(chords('Ab1 Eb3 C4 Eb4 :4 / Bb1 F3 Bb3 F4 :4 / C2 G2 C4 Eb4 :4 / C#2 G#2 C#4 F4 :4 / D2 G#2 B3 F4 :4 / G1 G2 B3 F4 :3.9', 80), [st.cb, st.vc, st.va, st.v2],
            [(80, .36), (103.8, .74)], release=.12)
    # 47-49 s: the wall
    for tr, note in ((vas, '[G3 B3]'), (vcs, '[G2 D3]'), (vns, '[F4 B4]'), (tun, 'D5')):
        tr.hit(line(f'{note}:.4>', 104), .86, ring=.12, damp=.05)
    cbs.hit(line('G1:.4', 104), .8, ring=.2, damp=.06)
    drum.groove('frame_mute', '8', 104, .5, 1, .9, ring=.25)
    box.groove('cajon_lo', '7', 104, .5, 1, .8, ring=.2)

    # 49-80 s: the same five notes with time in them
    answer = ('r:.5 Bb4:.5 Eb5:.5 F5:.5 G5:1.5 F5:.5 | F5:.5 Eb5:.5 F5:1 Bb4:2 | r:.5 C5:.5 Eb5:.5 F5:.5 G5:1 Bb5:1 | Ab5:1 G5:.5 Eb5:2.5 | '
              'r:.5 C5:.5 Eb5:.5 F5:.5 G5:1 D5:1 | Eb5:3 r:1')
    piano(answer, 108, [(108, .36), (117, .48), (124, .42), (130, .30)], ring=2.8, every=1)
    piano('[Eb2 Bb2]:3.9 r:.1 | [D2 Bb2]:3.9 r:.1 | [C2 G2]:3.9 r:.1 | [Ab1 Eb2]:3.9 r:.1 | [F2 C3]:1.9 r:.1 [Bb1 F2]:1.9 r:.1 | [Ab1 Eb2]:3.9', 108, .32, ring=3.6)
    piano('r:1 G3:.5 Bb3:.5 Eb4:1 r:1 | r:1 F3:.5 Bb3:.5 D4:1 r:1 | r:1 G3:.5 C4:.5 Eb4:1 r:1 | r:1 Eb3:.5 Ab3:.5 C4:1 r:1 | r:1 Ab3:1 r:.5 F3:.5 Ab3:1 | r:1 Eb3:.5 Ab3:.5 C4:1 r:1',
          108, .23, ring=2.2)
    c.choir(chords('- Bb2 G3 Eb4 :4 / - Bb2 F3 D4 :4 / - C3 G3 Eb4 :4 / Ab1 Eb3 Ab3 C4 :4 / F2 C3 Ab3 C4 :2 / Bb1 D3 Ab3 Bb3 :2 / Ab1 Eb3 Ab3 C4 :4 / Eb2 Bb2 G3 Eb4 :6', 108),
            [st.cb, st.vc, st.va, st.v2], [(108, .06), (112, .24), (120, .46), (124, .50), (130, .30), (134, .16), (138, .02)], bow=False)
    clr.sing(line('G4:2~ F4:1~ Eb4:1~ | C4:1.5~ Eb4:.5~ C4:2 | Ab4:1~ G4:1~ F4:2 | G4:3', 116), [(116, .30), (121, .46), (128, .32), (130, .2)], fade=.10, release=.5, arch=.06)
    piano('[Eb2 Bb2 G3]:7', 132, .26, ring=8)
    piano('r:1 Bb4:1 Eb5:4', 132, .24, ring=8)

    c.voice_room = [(0, 80, -4.5)]
    for name, a, b, what in (('clock', 0, 16, 'a clock, a low string that looks at it'), ('late', 16, 48, 'running strings, light drums, short tune'), ('later', 48, 80, 'the violins push over it'),
                             ('rush', 80, 104, 'the clock runs twice as fast, everything climbs'), ('wall', 104, 108, 'one dry blow in the middle of a chord, silence'),
                             ('answer', 108, 128, 'the same tune slowly, felt piano and strings'), ('rest', 128, 140, 'the last chord rings, no clock')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(48), 'what': 'violins enter'}, {'at': t(80), 'what': 'double speed'}, {'at': 47.0, 'what': 'the wall'}, {'at': 49.0, 'what': 'the gentle answer'}, {'at': t(132), 'what': 'last chord'}]
    c.stops = [{'from': t(104.4), 'to': 49.0, 'what': 'silence'}]
    c.about = {'key': 'C minor, E flat major from the turn', 'bpm': [132, 65], 'turn': 49.0, 'melody': 'G C D Eb D C, D G', 'use': 'exams, placements, running late, and then somebody is kind'}
    return c
