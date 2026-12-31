"""The music of a Daksha episode: python cutsdk.py [--write] [dk-104 ...]

PLAN names, for every episode, which cue plays from which spoken line on, and which second of the cue falls on which line
(the melody on the tear, the gasp and the hit of `daksha-dark` after the last sentence). The parts in seconds follow from
the clock in script.json, so a new clock only needs this script again. --write puts them into script.json as "song".

A moment is "n4" (the line begins), "n4.end", "n4@word" (the caption with this word), "start" or "finish", with seconds after it.
"""
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.join(HERE, '..', '..', 'reels')
LON, WON, DARK, BYE = 'daksha-lonely', 'daksha-wonder', 'daksha-dark', 'daksha-farewell'
SLY, SHY = 'story-mischief', 'story-romance'
MELODY, WONDER, HIT, CHORD, STRINGS, ALL = 25.0, 45.0, 60.0, 20.0, 52.8, 48.0   # seconds of the big moments of the cues
LEVEL = 0.85


def hit_after(line):
    return (line + '.end', 0.35), HIT


# cue, it begins at, this moment of the film, meets this second of the cue
PLAN = {
    'dk-104': [(SLY, ('start', 0), ('p3.end', 0.05), CHORD), (LON, ('n3', 0.6), ('n4', 0), MELODY), (LON, ('n8', -0.3), ('finish', 0), 80)],
    'dk-105': [(LON, ('start', 0), ('p1', -0.1), MELODY), (DARK, ('u7', -0.2), *hit_after('u8'))],
    'dk-106': [(WON, ('start', 0), ('n1@Then', 0), WONDER), (SLY, ('d1', -0.1), ('a2.end', 0.05), CHORD), (SHY, ('d3', -0.1), ('n5', 0), STRINGS),
               ('silence', ('a5.end', 0.1), None, 0), (LON, ('d8', -0.1), ('finish', 0), 80)],
    'dk-107': [(WON, ('start', 0), ('z1', -0.05), WONDER), (DARK, ('n8', -0.1), *hit_after('d3'))],
    'dk-108': [(SLY, ('start', 0), ('n4.end', 0.05), CHORD), (LON, ('d2', -0.1), ('d3', 0), MELODY), (DARK, ('a2', -0.1), ('z3', 0), 30), (LON, ('z4', -0.1), ('finish', 0), 80)],
    'dk-109': [(LON, ('start', 0), ('d3', 0), MELODY), (DARK, ('n4', -0.1), ('n4', 0), 2.5), (BYE, ('a4', -0.1), ('n5', 0), ALL), (BYE, ('n6', -0.1), ('finish', 0), 90)],
    'dk-110': [(DARK, ('start', 0), ('start', 0), 15), (LON, ('n7', -0.1), ('n9', 0), MELODY), ('silence', ('a1.end', 0.1), None, 0), (WON, ('n11', -0.2), ('n12@everyone', 0), WONDER),
               (DARK, ('n13.end', 0.1), *hit_after('c1'))],
    'dk-111': [(DARK, ('start', 0), ('n4', 0), HIT), (BYE, ('d1', -0.1), ('n7', 0), ALL), (BYE, ('n9', -0.1), ('finish', 0), 90)],
    'dk-112': [(LON, ('start', 0), ('n4', 0), MELODY), (WON, ('n9', -0.6), ('n9', -0.05), WONDER), (DARK, ('z1', -0.3), *hit_after('z1'))],
}


def moment(script, name, plus):
    if name in ('start', 'finish'):
        return plus + (script['duration'] if name == 'finish' else 0)
    word = name.partition('@')[2]
    line = next(line for line in script['lines'] if line['id'] == name.partition('@')[0].removesuffix('.end'))
    if word:
        end = line['at'] + line['secs']
        return plus + next(c['at'] for c in script['captions'] if line['at'] - 0.05 <= c['at'] < end and word in c['text'])
    return plus + line['at'] + (line['secs'] if name.endswith('.end') else 0)


def from_second(cue, first):
    """Where the cue starts, and a repeat of some bars when it is asked for more music than there is before `first`."""
    if first >= 0:
        return first, []
    with open(os.path.join(HERE, cue + '.json'), encoding='utf-8') as file:
        bars = json.load(file)['bars']
    back = bars[1]
    again = next(bar for bar in bars[2:] if bar - back + first >= 0)
    return back, [[round(first + again - back, 3), again]]


def song(script, plan):
    starts = [moment(script, *begin) for _, begin, _, _ in plan] + [script['duration'] + 0.02]
    parts, files = [], []
    for (cue, _, meets, second), start, end in zip(plan, starts, starts[1:]):
        first = 0 if meets is None else second - (moment(script, *meets) - start)
        first, repeated = from_second(cue, first)
        played = sum(b - a for a, b in repeated)
        made = [*repeated, [round(first, 3), round(first + end - start - played, 3)]]
        parts, files = parts + made, files + [cue if cue == 'silence' else cue + '.mp3'] * len(made)
    return {'file': files[0], 'parts': parts, 'files': files, 'level': LEVEL}


def main(*names):
    for name in [n[:6] for n in names if not n.startswith('--')] or PLAN:
        [path] = glob.glob(os.path.join(REELS, name + '-*', 'script.json'))
        with open(path, encoding='utf-8') as file:
            script = json.load(file)
        made = song(script, PLAN[name])
        print(name, script['duration'], ' '.join(f'{f[:-4] if f != "silence" else f}[{a:.1f}-{b:.1f}]' for f, (a, b) in zip(made['files'], made['parts'])))
        assert all(0 <= a < b <= 90.1 for a, b in made['parts']), name
        if '--write' in names:
            with open(path, 'w', encoding='utf-8') as file:
                file.write(json.dumps({**script, 'song': made}, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
