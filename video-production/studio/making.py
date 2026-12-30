"""How far a reel is, worked out from the files in its folder. Nobody types a state by hand."""
import json
import re
import time
from functools import lru_cache

import paths

NAME = re.compile(r'[a-z0-9-]{1,80}')
STEPS = ('script', 'voices', 'picture', 'video')
SETTLED = 30  # seconds without a change, before a video counts as written to the end


@lru_cache(maxsize=1024)
def _parsed(file, changed):
    return json.loads(file.read_text(encoding='utf-8'))


def read(file):
    """The JSON in a file, or an empty dict. Scripts are written while the studio runs, so half a file is no fault. Do not change the result."""
    try:
        found = _parsed(file, file.stat().st_mtime_ns)
    except (OSError, ValueError):
        return {}
    return found if isinstance(found, dict) else {}


def folder(name):
    """The folder of a reel, or None. A name can come from a browser, so it never leaves reels/."""
    if not NAME.fullmatch(str(name)):
        return None
    found = paths.REELS / name
    return found if found.is_dir() and found.resolve().parent == paths.REELS.resolve() else None


def _drafts(home):
    slug = str(read(home / 'script.json').get('slug', ''))
    film = home / f'{slug}.mp4'
    return [film] if NAME.fullmatch(slug) and film.is_file() and time.time() - film.stat().st_mtime > SETTLED else []


# What the studio may show of a reel in the making: the first one that is there.
FILES = {
    'cover': lambda home: [home / 'cover.jpg'],
    'still': lambda home: [home / 'cover.jpg', *sorted((home / 'build' / 'stills').glob('*.jpg'))[:1]],
    'sheet': lambda home: [home / 'build' / 'final-sheet.jpg', home / 'build' / 'sheet.jpg'],
    'draft': _drafts}
ENDINGS = {'still': 'jpg', 'sheet': 'jpg', 'draft': 'mp4'}


def file_of(name, kind):
    """The still, the storyboard sheet or the finished video of a reel, or None."""
    home = folder(name)
    return next((f for f in FILES[kind](home) if f.is_file()), None) if home else None


def _version(file):
    """Goes into the link, because a browser keeps these files for a week."""
    return int(file.stat().st_mtime) if file else None


def _state(whole, some):
    return 'done' if whole else 'part' if some else ''


def made(name, finished=False):
    """What exists of a reel. `finished` says that its video is in the release, whatever is left of it on this computer."""
    home = folder(name)
    script = read(home / 'script.json') if home else {}
    lines = [str(line.get('id')) for line in script.get('lines', [])]
    spoken = sum((home / 'build' / 'voice' / f'{i}.wav').is_file() for i in lines if NAME.fullmatch(i))
    files = {kind: file_of(name, kind) for kind in FILES}
    scene = bool(home) and (home / 'scene.js').is_file()
    steps = {'script': _state(lines, False), 'voices': _state(lines and spoken == len(lines), spoken),
             'picture': _state(scene and files['sheet'], scene or files['sheet']), 'video': _state(files['draft'], False)}
    steps = dict.fromkeys(STEPS, 'done') if finished else steps
    return {'steps': steps, 'step': next((s for s in reversed(STEPS) if steps[s]), None), 'lines': len(lines), 'spoken': spoken, 'seconds': script.get('duration'),
            **{kind: _version(files[kind]) for kind in ENDINGS}, 'cover': bool(files['cover'])}
