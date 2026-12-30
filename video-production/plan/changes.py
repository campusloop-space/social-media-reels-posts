"""Changes made in the studio dashboard. They lie over schedule.json, so the plan in Git stays as it was made.

changes.json: {"paused": false, "reels": {"cl-05-alarm-boss": {"hold": true, "at": "2027-01-02T18:05:00+05:30", "caption": "..."}}}
It is kept beside the poster's log, outside the repo. Taking a value out of it brings the planned one back.
The poster adds "posted" with the link, so that a reel never goes out twice, whatever Instagram makes of its caption.
"""
import json
import os
from pathlib import Path

STATE = Path(os.environ.get('REELS_STATE', Path.home() / '.local/state/campusloop-reels'))
FIELDS = ('hold', 'at', 'caption', 'posted')


def write(target, text, mode=0o600):
    """Replaces a file in one step: a reader, a crash or a full disk never leaves half of it."""
    target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fresh = target.with_name(target.name + '.new')
    fresh.unlink(missing_ok=True)
    with os.fdopen(os.open(fresh, os.O_WRONLY | os.O_CREAT | os.O_EXCL, mode), 'w', encoding='utf-8') as file:
        file.write(text)
        file.flush()
        os.fsync(file.fileno())
    fresh.replace(target)


def path():
    return STATE / 'changes.json'


def load():
    """The saved changes. A damaged file is an error: the poster must not guess what was held back."""
    found = json.loads(path().read_text(encoding='utf-8')) if path().exists() else {}
    return {'paused': bool(found.get('paused')), 'reels': dict(found.get('reels', {}))}


def save(changes):
    write(path(), json.dumps(changes, ensure_ascii=False, indent=1) + '\n')


def with_reel(changes, reel, **values):
    """A copy of the changes with new values for one reel. None takes a value out."""
    kept = {k: v for k, v in {**changes['reels'].get(reel, {}), **values}.items() if k in FIELDS and v not in (None, False)}
    others = {name: v for name, v in changes['reels'].items() if name != reel}
    return {**changes, 'reels': {**others, reel: kept} if kept else others}


def apply(posts, changes):
    """The plan with the changes in it, in posting order."""
    return sorted(({**p, **changes['reels'].get(p['reel'], {})} for p in posts), key=lambda p: p['at'])


def held(posts):
    return {p['reel'] for p in posts if p.get('hold')}
