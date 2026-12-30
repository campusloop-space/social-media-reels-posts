"""daksha-battle: the melody with a sword in its hand. One bar is one second; it breaks at 40 s and returns bigger at 48."""
from engine import Cue
from notes import Ev, Tempo, line, shifted

from . import kit
from .themes import DAKSHA_A, DAKSHA_B, DAKSHA_C_DARK

HOME = 'D5:1~ E5:1~ F5:1~ | A5:2~ G5:1 | F5:1.5~ E5:.5~ D5:.5~ E5:.5~ | D5:3'
TUNE = '|'.join((DAKSHA_A, DAKSHA_B, DAKSHA_C_DARK, HOME))
# one chord a bar under the sixteen bars of the tune (three notes, from the cellos' low D up)
CH = ['D3 F3 A3', 'Bb2 D3 F3', 'C3 E3 G3', 'A2 C#3 E3', 'D3 F3 A3', 'C3 E3 G3', 'F3 A3 C4', 'D3 F3 A3',
      'A2 C3 E3', 'F2 A2 C3', 'C3 E3 G3', 'F2 A2 C3', 'G2 Bb2 D3', 'F2 A2 C3', 'A2 C#3 E3', 'D3 F3 A3']


def write():
    c = Cue('daksha-battle', 80, Tempo([(0, 180)], 240), meter=3)
    c.space = dict(size=1.05, rt=1.7, late=-16.0, early=-8.0)
    T = c.track
    vcs, vas = T('cello_spic', 'vcl_spic', gain=4, pan=.42, depth=.22, wet=-2, air=5), T('viola_spic', 'vla_spic', gain=3, pan=.18, depth=.25, wet=-2, air=5)
    vns, cbs = T('violin_spic', 'vln_spic', gain=1, pan=-.45, depth=.22, wet=-2, air=4), T('bass_spic', 'cbs_spic', gain=5, pan=.55, depth=.28, wet=-2, air=4)
    horn = T('horns', 'horn', gain=1, pan=-.3, depth=.45, width=.9, air=3)
    horn2 = T('horns2', 'horn', gain=0, pan=-.15, depth=.5, width=.9, shift=-3, tune=.03, air=3)
    stab = T('horn_stabs', 'horn_stac', gain=0, pan=-.25, depth=.5, air=3)
    st = kit.strings(c, 0, -2)
    tk, tk2 = T('taiko', 'giant', gain=11, pan=.05, depth=.2, tune=-2, wet=-3, air=3), T('taiko_left', 'giant', gain=10, pan=-.5, depth=.25, tune=1, wet=-3, air=3)
    tom, tomh = T('drum_right', 'tom_lo', gain=8, pan=.5, depth=.35, tune=-3), T('drum_high', 'tom_hi', gain=9, pan=-.35, depth=.35, tune=-3)
    snapst, snapst2 = T('taiko_sticks', 'giant_st', gain=13, pan=.05, depth=.2, wet=-3, air=5, low=90), T('taiko_sticks_left', 'giant_st', gain=11, pan=-.5, depth=.22, tune=2, wet=-3, air=5, low=90)
    rim, bd = T('sticks', 'giant_rim', gain=9, pan=.3, depth=.3), T('bass_drum', 'bd_big', gain=8, pan=0, depth=.45)
    timp, roll = T('timpani', 'timp', gain=6, pan=.15, depth=.55), T('timpani_roll', 'timp_roll', gain=-5, pan=.15, depth=.55)
    cym, cresc = T('cymbal', 'cym', gain=0, pan=.4, depth=.55, low=300), T('cymbal_swell', 'cym_cresc', gain=0, pan=.4, depth=.55, low=250)
    anv = T('anvil', 'anvil', gain=-10, pan=-.4, depth=.5, tune=-4)
    flute, frame = kit.bansuri(c, 0, wet=6), T('heart', 'frame_lo', gain=9, pan=0, depth=.4, wet=3)

    def drive(bars, at, dyn, shift=0, top=False, basses=True):
        """Eighth notes that lean 3+3 in one bar and 2+2+2 in the next."""
        for i, ch in enumerate(bars):
            a, b, d = ch.split()
            t, lean = at + 3 * i, ('>??>??', '>?>?>?')[i % 2]
            for tr, order, by in ((vcs, (a, a, d, a, a, b), 0), (vas, (d, b, d, d, b, d), 12), (vns, (b, d, b, d, b, d), 24 if top else 12)):
                if tr is vns and not top:
                    continue
                text = ' '.join(f'{n}:.5{"" if m == "." else m}' for n, m in zip(order, lean))
                tr.hit(line(text, t, shift + by), dyn, ring=.12, damp=.05, stress=.10, vary=.04)
            if basses:
                text = f'{a}:1.5> {a}:1.5' if i % 2 == 0 else f'{a}:1> {a}:1 {a}:1'
                cbs.hit(line(text, t, shift - (12 if line(a)[0].midi[0] >= 45 else 0)), dyn, ring=.22, damp=.08)

    def drums(at, bars, dyn, full=True):
        """Two big drums that answer each other, a low one that walks, sticks between."""
        for i in range(bars):
            t, even = at + 3 * i, i % 2 == 0
            last = i % 8 == 7
            one, two = ('9..6..' if even else '8.7.7.') if not last else '9.8899', ('..4.55' if even else '.4.5.6') if not last else '77.777'
            for tr, kind, pat in ((tk, 'giant', one), (snapst, 'giant_st', one), (tk2, 'giant', two), (snapst2, 'giant_st', two)):
                tr.groove(kind, pat, t, .5, 1, dyn, ring=.32, damp=.12)
            if full:
                tom.groove('tom_lo', '6..5.4' if even else '6.5.55', t, .5, 1, dyn, ring=.4)
                tomh.groove('tom_hi_st', '...4.5' if even else '..5..6', t, .5, 1, dyn, ring=.3)
                rim.groove('giant_rim', '.3.3.3', t, .5, 1, dyn)

    # 0-8 s: feet on the ground
    drive(['D3 F3 A3'] * 4 + ['D3 F3 A3', 'D3 F3 Bb3', 'D3 E3 A3', 'C3 E3 G3'], 0, [(0, .58), (24, .8)], basses=False)
    drums(0, 8, [(0, .62), (12, .75), (24, .95)], full=False)
    st.cb.sing(line('D2:12 | D2:9 | C2:3', 0), [(0, .35), (24, .6)], arch=0)
    stab.hit(line('[D3 A3]:1 r:5 [D3 A3]:.5 [D3 A3]:.5 r:1 [C3 G3]:1', 12), .66, ring=.4)
    # 8-24 s: horns
    drive(CH, 24, .66)
    drums(24, 16, .84)
    horn.sing(line(TUNE, 24), [(24, .74), (48, .82), (60, .90), (72, .8)], fade=.05, release=.25, detach=.93, arch=.04)
    horn2.sing(line(DAKSHA_A + '|' + DAKSHA_B, 24, -12), .66, fade=.05, release=.25, detach=.93)
    for b, v in ((24, .8), (48, .7)):
        cym.strike(c.time(b), None, v, ring=4, damp=.5)
        bd.strike(c.time(b), None, .9)
    # 24-40 s: a step higher, violins on top, horns push from below
    drive(CH, 72, .74, 2, top=True)
    drums(72, 16, .95)
    hi = shifted(line(DAKSHA_A + '|' + DAKSHA_B, 72, 2), semis=12) + line(DAKSHA_C_DARK + '|' + HOME, 96, 2)
    for tr, k in ((st.v1, 0), (st.leader, .04)):
        tr.sing(hi, [(72, .92 - k), (120, 1.0 - k)], fade=.06, release=.25, detach=.95, arch=.03)
    st.v1low.sing(line(TUNE, 72, 2), .86, fade=.06, release=.25, detach=.95)
    st.vct.sing(line(TUNE, 72, -10), .86, fade=.06, release=.25, detach=.95)
    horn.sing(line('E4:3 G4:3 | A4:3 F#4:3 | G4:3 A4:3 | B4:3 E4:3 | B4:3 A4:3 | G4:3 B4:3 | A4:3 B4:3 | C#5:3 E5:2.8', 72), [(72, .7), (120, .95)], fade=.06, release=.2, arch=.02)
    horn2.sing(line('E3:3 G3:3 | D4:3 C#4:3 | E4:3 F#4:3 | G4:3 B3:3 | E4:3 D4:3 | D4:3 D4:3 | E4:3 D4:3 | F#4:3 E4:2.8', 72), [(72, .6), (120, .9)], fade=.06, release=.2, arch=.02)
    timp.groove('timp', '7..5.5|7.....', 72, .5, 8, .9, midi=52)
    for b in (72, 96):
        cym.strike(c.time(b), None, .85, ring=4, damp=.5)
        bd.strike(c.time(b), None, .95)
    # 40-48 s: the break. One heart, one flute.
    bd.strike(40.0, None, 1)
    tk.strike(40.0, None, 1)
    stab.hit(line('[D3 A3 D4]:1', 120), .95, ring=.5)
    frame.groove('frame_lo', '6.4...', 123, .5, 6, [(123, .9), (138, .8)])
    st.cb.sing(line('D2:21', 120.5), [(120, .3), (134, .22), (141, .6)], arch=0, release=.15)
    flute(line('D4:1.5~ G4:1.5~ A4:1.5/ D5:4 r:.5 | C5:1/ A4:1~ G4:1/ E4:3', 122), [(122, .7), (127, .85), (137, .6)])
    st.va.sing(line('A3:9 | Bb3:6 | C#4:4.9', 123), [(123, .10), (136, .25), (142.8, .9)], arch=0, release=.1, lead=.5)
    st.v2.sing(line('E4:6 | G4:4.9', 132), [(132, .10), (136, .25), (142.8, .9)], arch=0, release=.1, lead=.5)
    roll.sing(line('A2:6.9', 136), [(136, .05), (142.8, 1)], arch=0, release=.1, lead=.4)
    cresc.rise(47.75, .9, 4.0, cut=.03, damp=.04)
    tk.groove('giant', '....56|78899.', 138, .5, 1, 1)
    # 48-64 s: twice as slow, twice as big
    wide = [Ev(144 + (e.beat - 144) * 2, e.dur * 2, e.midi, e.tags) for e in line(DAKSHA_A + '|' + DAKSHA_B, 144)]
    slow = [x for ch in CH[:8] for x in (ch, ch)]
    drive(slow, 144, .84, top=True)
    drums(144, 16, 1.05)
    full = [(144, .98), (168, .94), (192, 1.0)]
    for tr, by, k in ((horn, 0, 0), (horn2, -12, .05), (st.vct, -12, .02), (st.v1low, 0, .04), (st.v1, 12, .02), (st.leader, 12, .06)):
        tr.sing(shifted(wide, semis=by), [(b, v - k) for b, v in full], fade=.07, release=.3, detach=.95, arch=.02)
    stab.hit(line('[D3 A3]:1.5 [D3 F3]:4.5 | [D3 F3]:1.5 [D3 Bb3]:4.5 | [E3 G3]:1.5 [E3 C4]:4.5 | [E3 A3]:1.5 [C#3 A3]:4.5 | '
                  '[D3 A3]:1.5 [D3 F3]:4.5 | [E3 G3]:1.5 [E3 C4]:4.5 | [F3 A3]:1.5 [F3 C4]:4.5 | [F3 A3]:1.5 [D3 A3]:1.5', 144), .7, ring=.35)
    timp.groove('timp', '9..6.6|8.....', 144, .5, 4, 1, midi=50)
    timp.groove('timp', '9..6.6|8.....', 168, .5, 4, 1, midi=50)
    # 64-72 s: all of it at full speed
    drive(CH[:8], 192, .92, top=True)
    drums(192, 8, 1.1)
    fast = line(DAKSHA_A + '|' + DAKSHA_B, 192)
    for tr, by, k in ((horn, 0, 0), (horn2, -12, .05), (st.vct, -12, .02), (st.v1low, 0, .04), (st.v1, 12, 0), (st.leader, 12, .06)):
        tr.sing(shifted(fast, semis=by), 1.0 - k, fade=.05, release=.25, detach=.93, arch=.02)
    # 72-78 s: the first four notes, climbing, and the last blow
    drive(['D3 F3 A3', 'D3 F3 Bb3', 'E3 G3 C4', 'E3 G3 C4', 'F3 A3 D4', 'E3 A3 C#4'], 216, [(216, .9), (234, 1.05)], top=True)
    drums(216, 6, 1.15)
    climb = 'D4:1 G4:1 A4:1 | D5:3 | E4:1 G4:1 C5:1 | E5:3 | F4:1 A4:1 D5:1 | E5:1 E5:1 E5:.9'
    for tr, by in ((horn, 0), (horn2, -12), (st.vct, -12), (st.v1low, 0), (st.v1, 12), (st.leader, 12)):
        tr.sing(line(climb, 216, by), [(216, .95), (234, 1.05)], fade=.05, release=.18, detach=.92, arch=0)
    roll.sing(line('A2:5.9', 228), [(228, .3), (233.8, 1)], arch=0, release=.08, lead=.3)
    for b, v in ((144, 1), (168, .8), (192, .95), (216, .85), (234, 1)):
        cym.strike(c.time(b), None, v, ring=4, damp=.5)
        bd.strike(c.time(b), None, min(1, v + .05))
        anv.strike(c.time(b), None, v)
    for tr in (tk, tk2, tom):
        tr.strike(78.0, None, 1)
    timp.strike(78.0, 50, 1)
    stab.hit(line('[D3 A3 D4 A4]:1', 234), 1, ring=1.2)
    for tr, n in ((st.cb, 'D2'), (st.vc, 'D3'), (st.va, 'A3'), (st.v2, 'F4'), (st.v1, 'D5'), (horn2, 'D4')):
        tr.sing(line(f'{n}:1.6>', 234), .98, arch=0, release=.35, lead=.08)

    c.voice_room = [(0, 8, -2), (40.3, 46, -2)]
    for name, a, b, what in (('march-in', 0, 24, 'low spiccato and big drums'), ('horns', 24, 72, 'horns with the melody'), ('higher', 72, 120, 'a step up, violins with the melody, horns push'),
                             ('break', 120, 144, 'a heartbeat drum and one flute'), ('return', 144, 192, 'the melody twice as slow and twice as big'),
                             ('charge', 192, 234, 'full speed, everybody, climbing'), ('last-blow', 234, 240, 'one chord, one blow, the hall')):
        c.section(name, a, b, what)
    c.hits = [{'at': 8.0, 'what': 'horns enter'}, {'at': 24.0, 'what': 'a step higher'}, {'at': 40.0, 'what': 'blow, then the break'}, {'at': 48.0, 'what': 'the big return'},
              {'at': 64.0, 'what': 'full speed'}, {'at': 78.0, 'what': 'last blow'}]
    c.stops = [{'from': 40.4, 'to': 47.9, 'what': 'break: only heart, flute and a growing chord'}]
    c.about = {'key': 'D minor (E minor from 24 s to 40 s)', 'bpm': 180, 'meter': '3/4, one bar is one second', 'melody': 'D G A D C A G E', 'use': 'Daksha fights', 'glue': (0.0, 2.2)}
    return c
