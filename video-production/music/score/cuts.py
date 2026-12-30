"""Cut a cue to a told story: python cuts.py [st-05-gate-lies ...]

A story turns quiet on one line (the one after its longest gap). This finds the parts of the cue, always from bar to bar,
so that the warm half of the cue starts on that line and the last chord rings when the story ends. The result is what
goes into script.json as "song": {"parts": [...]}. A story without recorded voices is estimated and marked with "~".
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.join(HERE, '..', '..', 'reels')
SPEECH = 15.2            # letters a second, measured over the recorded stories
RING = 3.0               # seconds that stay after the last note

# bars (counted from 1): where the first half may start; jumps before the turn and after it, as (bar that is not played any
# more, bar where it goes on; 20.5 is the third beat of bar 20; an earlier bar repeats a phrase); a bar of the warm half that should stay; the last note
BARS = {
    'story-tender': dict(turn=17, start=(1, 2, 3), before=((7, 11), (7, 15), (11, 15), (3, 7), (3, 11), (11, 9), (15, 13), (11, 7)), after=((18, 20), (19, 20), (22, 24), (23, 24), (21, 24), (20, 24), (24, 25), (18.5, 20), (21.5, 24), (22.5, 24), (18, 19.5), (18.5, 20.5), (22, 23.5), (21.5, 25), (21, 25)), keep=20, last=75.6),
    'story-mischief': dict(turn=23, start=(1, 2, 3), before=((7, 11), (3, 7), (15, 19), (11, 15), (5, 7), (11, 19), (3, 11), (13, 15), (11, 13)), after=((24, 28), (25, 27), (25, 28), (26, 28), (24, 27), (26, 27), (27, 28), (25, 29), (29, 30)), keep=28, last=76.4),
    'story-night': dict(turn=15, start=(1, 2, 3), before=((5, 7), (7, 9), (3, 5), (5, 9), (9, 11), (11, 13), (7, 13), (9, 13)), after=((17, 19), (17, 20), (18, 20), (19, 20), (20, 21), (18, 21), (19, 21), (16, 19)), keep=16, last=78.1),
    'story-festive': dict(turn=21, start=(1, 2, 3), before=((3, 7), (7, 11), (11, 15), (15, 19), (3, 11), (11, 19), (7, 15), (5, 7), (13, 15), (17, 19)), after=((22, 25), (23, 25), (24, 26), (25, 26), (23, 26), (22, 26), (28, 31), (28, 32), (29, 31), (30, 31), (29, 32), (31, 32)), keep=27, last=78.6),
    'story-hurry': dict(turn=28, start=(1, 2, 3, 4), before=((5, 3), (5, 9), (9, 13), (13, 17), (17, 21), (5, 13), (13, 21), (9, 17), (15, 17), (19, 21)), after=((29, 31), (30, 32), (31, 32), (32, 33), (30, 31), (30, 33), (31, 33), (33, 34), (29, 32)), keep=28, last=73.9),
    'story-romance': dict(turn=17, start=(1, 2, 3), before=((3, 7), (7, 11), (11, 15), (3, 5), (5, 7), (9, 11), (13, 15), (3, 11)), after=((18, 20), (18, 21), (19, 21), (20, 22), (19, 20), (20, 21), (21, 22), (22, 23), (19, 22), (20, 23)), keep=21, last=77.9),
}


def story(name):
    """(length, second of the turn, the line, is it measured) of a story."""
    s = json.load(open(glob.glob(os.path.join(REELS, name + '*', 'script.json'))[0]))
    lines = s['lines']
    k = max(range(len(lines) - 1), key=lambda i: lines[i].get('gap', 0))
    if s.get('duration') and lines[-1].get('at') is not None:
        return s['duration'], lines[k + 1]['at'], lines[k + 1], True
    size = [len(re.sub(r'[*“”]', '', x.get('say') or x['text'])) / SPEECH + x['gap'] for x in lines]
    return 0.15 + sum(size) + s.get('tail', 3.2), 0.15 + sum(size[:k + 1]), lines[k + 1], False


def sec(bar, x):
    """The second at which bar x begins; x.5 is its third beat."""
    i = int(x) - 1
    return bar[i] + (bar[i + 1] - bar[i]) * (x % 1) if x % 1 else bar[i]


def ways(jumps):
    return [()] + [(x,) for x in jumps] + [(x, y) for x in jumps for y in jumps if x[1] < y[0] and x[0] < y[0]]


def play(bar, a, z, jumps):
    """The parts from second a to second z with these jumps."""
    out = []
    for x, y in jumps:
        out.append([a, sec(bar, x)])
        a = sec(bar, y)
    return [p for p in out + [[a, z]] if p[1] - p[0] > 0.01]


def cut(cue, length, turn, anchor=None):
    """The best parts, how many seconds the music turns after (+) or before (-) the line, and how long the end rings."""
    b, info = BARS[cue], json.load(open(os.path.join(HERE, cue + '.json')))
    at = anchor or b['turn']
    bar, end, t = info['bars'], info['seconds'], info['bars'][at - 1]
    beats = [bar[i] + (bar[i + 1] - bar[i]) * q / 4 for i in range(max(b['start']) - 1) for q in range(4)] + [bar[max(b['start']) - 1]]
    heads = [(play(bar, s, t, w), s) for w in ways(b['before']) for s in beats if not w or s < bar[w[0][0] - 1] - 3 or s == bar[w[0][0] - 1]]
    tails = [play(bar, t, end, w) for w in ways(b['after']) if not w or w[0][0] > at]
    best = None
    for first, start in heads:
        off = sum(q - p for p, q in first) - turn
        if abs(off) > 2:
            continue
        for tail in tails:
            spare = turn + off + sum(q - p for p, q in tail) - length
            ring = end - spare - b['last']
            if spare < 0 or ring < RING - 0.05:
                continue
            kept = any(p - 0.01 <= bar[b['keep'] - 1] < q - 0.5 for p, q in tail)
            short = max(0, 6.5 - (tail[0][1] - tail[0][0])) + max(0, 5 - min(q - p for p, q in tail))
            cost = 2 * abs(off + 0.15) + 0.35 * (len(first) + len(tail)) + 0.3 * short + 0.15 * (start > 0) + (0 if kept else 1.5) + 0.3 * max(0, RING - ring)
            if best is None or cost < best[0]:
                parts = first[:-1] + [[first[-1][0], tail[0][1]]] + tail[1:]
                parts = parts[:-1] + [[parts[-1][0], end - spare]]
                best = (cost, [[round(p, 3), round(q, 3)] for p, q in parts], round(off, 1), round(ring, 1))
    return best[1:] if best else None


# the cue of each story; @20: not the turn but bar 20 of the cue (the swell of story-tender) falls on the line
CHOICE = {
    'st-05': 'mischief', 'st-06': 'night', 'st-07': 'night', 'st-08': 'romance', 'st-09': 'tender', 'st-10': 'tender', 'st-11': 'mischief', 'st-12': 'hurry',
    'st-13': 'mischief', 'st-14': 'night', 'st-15': 'mischief', 'st-16': 'tender@20', 'st-17': 'festive', 'st-18': 'festive', 'st-19': 'hurry', 'st-20': 'mischief',
    'st-21': 'hurry', 'st-22': 'night', 'st-23': 'mischief', 'st-24': 'romance', 'st-25': 'tender', 'st-26': 'romance',
}


if __name__ == '__main__':
    for n in sys.argv[1:] or CHOICE:
        cue, _, anchor = ('story-' + CHOICE[n[:5]]).partition('@')
        length, turn, line, real = story(n)
        found = cut(cue, length, turn, int(anchor or 0)) if os.path.exists(os.path.join(HERE, cue + '.json')) else None
        print(f"{n} {cue} {'' if real else '~'}{length:.1f} s, turn {turn:.1f} s ({turn / length:.0%}) on {line['id']} “{line['text'][:40]}”: ", end='')
        print(f'parts {json.dumps(found[0])}, music turns {found[1]:+.1f} s, rings {found[2]} s' if found else 'no cut found')
