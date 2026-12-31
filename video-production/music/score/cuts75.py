"""The music of a Seventy-Five episode: python cuts75.py [--write] [sf-103 ...]

An episode is a comedy until one line, and from there on a love story. So `seventyfive-comedy` plays until that line and is cut
inside one of its stops, then `seventyfive-love` starts on its first note, and its last, open chord rings under the cliffhanger.
Between the two the love cue may skip bars. --write puts the result into script.json as "song".
"""
import glob
import itertools
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.join(HERE, '..', '..', 'reels')
COMEDY, LOVE = 'seventyfive-comedy', 'seventyfive-love'
# The line where the comedy ends.
TURN = {'sf-101': 'n9', 'sf-102': 'n5', 'sf-103': 'n9', 'sf-104': 'n5', 'sf-105': 'n9', 'sf-106': 'n7', 'sf-107': 'm3', 'sf-108': 'k2', 'sf-109': 'n5', 'sf-110': 'k3', 'sf-111': 'n5', 'sf-112': 'n6'}
LEVEL = 0.85
EARLY, RING = 0.25, 3.2   # the first note comes this long before the line; so much of the last chord may be cut off
PAUSE = 0.5               # a gap that is long enough for a stop of the band


def cue(name):
    with open(os.path.join(HERE, name + '.json'), encoding='utf-8') as file:
        return json.load(file)


def section(love, name):
    """The bar lines of a section, with its end."""
    part = next(s for s in love['sections'] if s['name'] == name)
    return [part['start'], *(b for b in love['bars'] if part['start'] + 1 < b < part['end'] - 1), part['end']]


def romance(love, seconds):
    """Parts of the love cue that fill `seconds`: the tune, perhaps the peak, and always the question at the end."""
    tune, peak, last = section(love, 'piano-tune') + section(love, 'viola-answer')[1:], section(love, 'open-heart'), section(love, 'question')[0]
    found = []
    for end, top in itertools.product(tune[1:], [None, *peak[1:]]):
        parts = [[tune[0], end], *([[peak[0], top]] if top else [])]
        left = seconds - sum(b - a for a, b in parts)
        whole = love['seconds'] - last
        if whole - RING <= left <= whole:
            found.append(((top is None) == (seconds > 28), whole - left, [*parts, [last, round(last + left, 3)]]))
    if not found:
        raise SystemExit(f'the love cue has no cut of {seconds:.1f} s')
    return min(found)[2]


def comedy(band, seconds, pauses):
    """Parts of the looping comedy cue that last `seconds`, end inside a stop and have their other stops where people pause."""
    length, stops = band['seconds'], [(s['from'], s['to']) for s in band['stops']]
    best = None
    for bar in band['bars']:
        end = (bar + seconds) % length or length
        inside = any(a <= end <= b + 0.05 for a, b in stops)
        silent = [a - bar + turn * length for turn in (0, 1) for a, _ in stops if 0 < a - bar + turn * length < seconds - 4]
        hits = sum(any(abs(at - pause) < 0.7 for pause in pauses) for at in silent)
        rank = (inside, hits, -len(silent), -bar)
        if best is None or rank > best[0]:
            best = (rank, bar)
    parts, left, at = [], seconds, best[1]
    while left > 0:
        take = min(left, length - at)
        parts.append([round(at, 3), round(at + take, 3)])
        left, at = left - take, 0
    return parts, best[0]


def song(script, turn):
    lines = script['lines']
    at = next(line['at'] for line in lines if line['id'] == turn) - EARLY
    pauses = [after['at'] - line.get('gap', 0) for line, after in zip(lines, lines[1:]) if line.get('gap', 0) >= PAUSE]
    first, rank = comedy(cue(COMEDY), at, pauses)
    second = romance(cue(LOVE), script['duration'] - at + 0.02)
    names = [COMEDY + '.mp3'] * len(first) + [LOVE + '.mp3'] * len(second)
    return {'file': names[0], 'parts': first + second, 'files': names, 'level': LEVEL}, at, rank


def main(*names):
    write = '--write' in names
    for name in [n[:6] for n in names if not n.startswith('--')] or TURN:
        [path] = glob.glob(os.path.join(REELS, name + '-*', 'script.json'))
        with open(path, encoding='utf-8') as file:
            script = json.load(file)
        if 'at' not in script['lines'][0]:
            print(name, 'has no clock yet')
            continue
        made, at, (inside, hits, stops, _) = song(script, TURN[name])
        print(name, f'turn {at:.1f} of {script["duration"]:.1f} s,', 'cut in a stop,' if inside else 'cut in the tune,', f'{hits} of {-stops} stops on a pause', made['parts'])
        if write:
            with open(path, 'w', encoding='utf-8') as file:
                file.write(json.dumps({**script, 'song': made}, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
