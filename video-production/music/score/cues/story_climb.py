"""story-climb: stairs that grow. A celesta and plucked strings go up three steps at a time and always stop one step below the
top. At the turn the stairs are gone, nothing is under the feet, and it floats. The missing step, an E, is the last note."""
from engine import Cue
from notes import Tempo, chords, line, shifted

from . import kit, made
from .themes import CLIMB_FALL, CLIMB_FAR, CLIMB_FLOAT, CLIMB_LOW, CLIMB_STEPS

LATE = .012          # everybody plays a hair after the bar line, so that a cut on the bar never clips a note
# (bass, three strings over it) for each half bar
UP = [('E2', 'B3 E4 G#4'), ('F#2', 'A#3 C#4 F#4'), ('G#2', 'B3 D#4 G#4'), ('B2', 'B3 D#4 F#4')]
FALL = [('A2', 'C#4 E4 G#4'), ('F#2', 'A3 C#4 F#4'), ('B2', 'B3 D#4 F#4'), ('B1', 'B3 D#4 F#4')]
FAR = UP[:3] + [('A#2', 'A#3 C#4 F#4'), ('B2', 'B3 D#4 F#4'), ('B2', 'B3 D#4 F#4'), ('B2', 'B3 D#4 F#4'), ('B1', 'B3 D#4 A4')]
LOW = [('C#2', 'G#3 C#4 E4'), ('D#2', 'F#3 B3 D#4'), ('E2', 'G#3 B3 E4'), ('G#2', 'G#3 B3 D#4'), ('A2', 'A3 C#4 E4'), ('F#2', 'A3 C#4 F#4'), ('B2', 'F#3 B3 E4'), ('B1', 'F#3 B3 D#4')]
TOP = [('B2', 'B3 D#4 F#4'), ('B2', 'B3 D#4 F#4'), ('B2', 'B3 D#4 F#4')]


def write():
    tempo = Tempo([(0, 120), (88, 120), (92, 112), (96, 78), (96, 66), (112, 67), (122, 62), (124, 60), (132, 60)], 132,
                  phrases=[(96, 112, .04), (112, 124, .04)], holds=[(96, .5), (124, .2)], pins=[(96, 50.0), (132, 84.0)])
    c = Cue('story-climb', 84, tempo)
    c.space = dict(size=1.05, rt=2.2, late=-11.0, early=-8.0)
    T = c.track
    cel = T('celesta', 'glock', gain=2, pan=-.3, depth=.3, high=6500, shift=12, wet=1, dip=-2, loose=.005, lag=LATE)
    tun = T('tune_pizz', 'vln_pizz', gain=2, pan=-.4, depth=.16, wet=0, air=4, loose=.006, lag=LATE)
    vio = T('viola_pizz', 'vla_pizz', gain=0, pan=.18, depth=.2, wet=0, air=4, loose=.006, lag=LATE)
    low = T('cello_pizz', 'vcl_pizz', gain=2, pan=.4, depth=.2, wet=0, air=3, loose=.006, lag=LATE)
    bass = T('bass', 'cbs_pizz', gain=1, pan=.3, depth=.2, wet=-2, loose=.006, lag=LATE)
    spic = T('viola_spic', 'vla_spic', gain=-4, pan=.1, depth=.26, wet=0, dip=-3, loose=.005, lag=LATE)
    ting = T('triangle', 'tri', gain=-9, pan=.5, depth=.5, loose=.004, lag=LATE)
    harp = kit.harp(c, 0, 1)
    harp.track.lag = LATE
    flute = T('flute', 'flute', gain=0, pan=.08, depth=.26, width=.5, wet=3, high=6000, lag=LATE)
    air = T('pad', 'vla', gain=-7, pan=0, depth=.6, width=1.0, wet=3, high=2200)
    glass = T('glass', 'glass', gain=-17, pan=-.35, depth=.7, width=1.0, wet=4)
    st = kit.strings(c, -3, 1)
    for tr in vars(st).values():
        tr.lag = LATE

    def celesta(text, at, dyn, shift=12, ring=.8):
        cel.hit(line(text, at, shift), dyn, ring=ring, damp=.3, dark=4200, vary=.03)

    def stairs(bars, at, dyn, bassline=True, inner=True, bows=False):
        """Each half bar one stair: the bass on it, its octave after it, three strings that hop over it."""
        for i, (root, three) in enumerate(bars):
            b, (x, y, z) = at + 2 * i, three.split()
            harp(f'{x}:.5 {y}:.5 {z}:.5 {y}:.5', b, kit.less(dyn, .10), ring=1.1, every=2)
            if bassline:
                bass.hit(line(f'{root}:1 r:1', b), dyn, ring=.7, damp=.12)
                low.hit(line(f'{root}:1 {root}:.5. r:.5', b, 12), kit.less(dyn, .10), ring=.4, damp=.1)
            if inner:
                vio.hit(line(f'r:.5 [{x} {y}]:.5 r:.5 [{y} {z}]:.5', b), kit.less(dyn, .16), ring=.26, spread=.006)
            if bows:
                spic.hit(line(' '.join(f'{n}:.25{m}' for n, m in zip((x, z, y, z, x, z, y, z), '>???>???')), b), kit.less(dyn, .20), ring=.10, damp=.04, vary=.03)

    # 0-4 s: only a celesta that tries the stairs
    celesta(CLIMB_STEPS, 0, .50)
    stairs(UP, 0, .44, bassline=False, inner=False)
    low.hit(line('E3:2 F#3:2 | G#3:2 B3:2', 0), .36, ring=.7, damp=.12)
    # 4-20 s: up, and down again; up a little further, and stuck on the last step but one
    stairs(UP + FALL, 8, .50, inner=False)
    stairs(FAR, 24, .54)
    for text, at, v in ((CLIMB_STEPS + '|' + CLIMB_FALL, 8, .54), (CLIMB_FAR, 24, .57)):
        tun.hit(line(text, at), v, ring=.6)
        celesta(text, at, v - .08)
    celesta('r:2 D#5:.5 B4:.5 F#4:.5 D#4:.5', 36, .40)
    # 20-28 s: another staircase, in the shade
    stairs(LOW, 40, .50, inner=False)
    tun.hit(line(CLIMB_LOW, 40), .56, ring=.6)
    low.hit(line(CLIMB_LOW, 40, -12), .44, ring=.5)
    celesta('r:3 E5:.5 F#5:.5 | r:3 G#5:.5 B5:.5 | r:4 | r:2 F#5:.5 D#5:.5 B4:1', 40, .38, shift=0)
    # 28-44 s: everybody climbs
    stairs(UP + FALL, 56, .58, bows=True)
    stairs(FAR, 72, .62, bows=True)
    for text, at, v in ((CLIMB_STEPS + '|' + CLIMB_FALL, 56, .62), (CLIMB_FAR, 72, .66)):
        tun.hit(line(text, at), v, ring=.6)
        celesta(text, at, v - .06)
    for b in (56, 64, 72, 80):
        ting.groove('tri', '4.......', b, .5, 1, .8, ring=1.2)
    c.choir(chords('- E3 B3 E4 :2 / - F#3 A#3 F#4 :2 / - G#3 B3 G#4 :2 / - B3 D#4 F#4 :2 / - A3 C#4 E4 :2 / - F#3 A3 C#4 :2 / - B2 F#3 D#4 :4 / '
                   '- E3 B3 E4 :2 / - F#3 A#3 F#4 :2 / - G#3 B3 G#4 :2 / - A#3 C#4 F#4 :2 / - B3 D#4 F#4 :8', 56), [None, st.vc, st.va, st.v2],
            [(56, .10), (70, .28), (72, .30), (80, .46), (87, .50)], bow=False)
    celesta('r:2 D#5:.5 B4:.5 F#4:.5 D#4:.5', 84, .46)
    # 44-50 s: the last step again and again. It is not there.
    stairs(TOP, 88, [(88, .60), (94, .44)], bows=False)
    tun.hit(line('B4:.5 C#5:.5 D#5:1 B4:.5 C#5:.5 D#5:1 | B4:.5 C#5:.5 D#5:2', 88), [(88, .62), (94, .42)], ring=.7)
    celesta('B4:.5 C#5:.5 D#5:1 B4:.5 C#5:.5 D#5:1 | B4:.5 C#5:.5 D#5:2.5', 88, [(88, .56), (94, .44)], ring=2.2)
    c.choir(chords('- B3 D#4 F#4 :6.5', 88), [None, st.vc, st.va, st.v2], [(88, .44), (94.5, .06)], bow=False, release=.3)

    # 50-84 s: no ground. No bass at all until the last chord.
    made.pad(air, line('[C#4 E4 G#4]:4 | [B3 E4 G#4]:4 | [C#4 E4 A4]:4 | [B3 D#4 F#4]:4 | [C#4 E4 G#4]:4 | [C#4 E4 A4]:4 | [C#4 F#4 A4]:2 [B3 D#4 F#4]:2 | [B3 E4 G#4]:6', 96),
             [(96, .34), (112, .46), (120, .40), (124, .30), (131, .04)], attack=.5, release=1.0)
    rise = [(96, .46), (104, .60), (110, .50), (116, .74), (121, .66), (124, .52), (128, .10)]
    song = line(CLIMB_FLOAT, 96)
    flute.sing(song, rise, fade=.10, release=.6, detach=.98, arch=.06, swell=.10)
    st.v1low.sing(song, [(b, v - .12) for b, v in rise], fade=.12, release=.7, detach=.98, arch=.05)
    upper = [e for e in song if e.beat >= 112]
    st.v1.sing(shifted(upper, semis=12), [(b, v - .22) for b, v in rise], fade=.12, release=.7, detach=.98, arch=.05)
    st.leader.sing(upper, [(b, v - .06) for b, v in rise], fade=.10, release=.7, detach=.98, arch=.05, scoop=.12)
    c.choir(chords('- C#3 A3 E4 :4 / - B2 G#3 E4 :4 / - C#3 A3 E4 :4 / - D#3 F#3 B3 :4 / - C#3 G#3 E4 :4 / - C#3 A3 E4 :4 / - C#3 A3 F#4 :2 / - D#3 A3 F#4 :2 / E2 B2 G#3 E4 :7', 96),
            [st.cb, st.vc, st.va, st.v2], [(96, .22), (104, .36), (110, .32), (116, .54), (121, .48), (124, .38), (131, .02)], bow=False)
    for i, up in enumerate(('E3 A3 C#4 G#4 C#4 A3 C#4 E4', 'E3 G#3 B3 E4 G#4 E4 B3 G#3', 'F#3 A3 C#4 E4 A4 E4 C#4 A3', 'F#3 B3 D#4 F#4 B4 F#4 D#4 B3',
                            'E3 G#3 C#4 E4 G#4 E4 C#4 G#3', 'E3 A3 C#4 E4 A4 E4 C#4 A3', 'F#3 A3 C#4 F#4 F#3 B3 D#4 F#4')):
        harp(' '.join(f'{n}:.5' for n in up.split()), 96 + 4 * i, [(96, .36), (116, .48), (123, .36)], ring=2.2, every=4 if i < 6 else 2)
    celesta('r:2 E5:.5 G#5:.5 B5:1 | r:3 E5:.5 G#5:.5 | r:2 E5:.5 A5:.5 B5:1 | r:2 F#5:.5 B5:1.5 | r:3 G#5:.5 B5:.5 | r:2 A5:.5 B5:1.5 | r:4', 96, .30, shift=0, ring=2.4)
    glass.sing(line('E5:9 r:5 | G#5:6', 98), .5, arch=.1, lead=1.0, release=1.6)
    # the step that was missing
    harp('[E2 B2 G#3 E4]:6', 124, .40, ring=7, spread=.07)
    celesta('E5:1 r:.5 B4:.5 E5:4', 124, .34, ring=5)
    bass.hit(line('E2:5', 124), .50, ring=4, damp=.8)

    c.voice_room = [(0, 84, -4.0)]
    for name, a, b, what in (('first-step', 0, 8, 'a celesta tries three stairs at a time'), ('stairs', 8, 40, 'plucked strings climb with it, the last step is missing'),
                             ('shade', 40, 56, 'another staircase, lower'), ('higher', 56, 88, 'everybody climbs, short bows and a triangle'),
                             ('missing-step', 88, 96, 'the last step again and again, then nothing under the feet'), ('float', 96, 112, 'low flute, pad and harp, no bass'),
                             ('higher-still', 112, 124, 'violins carry it, one step below the top'), ('arrived', 124, 132, 'the missing note, the ground is back, it rings')):
        c.section(name, a, b, what)
    t = lambda b: round(float(tempo(b)), 2)
    c.hits = [{'at': t(8), 'what': 'the bass steps in'}, {'at': t(56), 'what': 'everybody climbs'}, {'at': 50.0, 'what': 'the ground falls away'}, {'at': t(124), 'what': 'last chord, the missing step'}]
    c.stops = [{'from': t(94.6), 'to': 50.0, 'what': 'one step hangs in the air'}]
    c.about = {'key': 'E major with a raised fourth, plain E major from the turn', 'bpm': [120, 66], 'turn': 50.0, 'melody': 'E F# G#, F# G# A#, G# A# B, D#', 'use': 'wonder and stubbornness: stairs to the moon, a promise, a sea in colour', 'glue': (0.0, 1.9)}
    return c
