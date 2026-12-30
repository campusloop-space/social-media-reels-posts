"""What the dashboard may change. Each change is checked here, and never made while the poster works."""
import re
import subprocess
import sys
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta

import board
import changes
import paths
import post
import schedule

TIMES = schedule.TIMES
SOONEST = timedelta(minutes=5)
CAPTION, HASHTAGS = 2200, 5  # Instagram takes 2200 letters; more than five hashtags cost reach (plan/PLAYBOOK.md)
STAMP = re.compile(r'^[\d-]{10} [\d:]{8} ')


class Refused(Exception):
    """The reason is shown to the person."""


@contextmanager
def _plan():
    try:
        with post.alone(wait=3):
            yield board.Plan()
    except BlockingIOError:
        raise Refused('The poster is working right now. Try again in a minute.') from None


def _open_reel(plan, reel):
    """The reel, if it can still be changed."""
    found = plan.find(reel)
    if not found:
        raise Refused('There is no such reel.')
    if plan.status(found) == 'posted':
        raise Refused('This reel is already on Instagram.')
    return found


def set_paused(paused):
    with _plan() as plan:
        changes.save({**plan.made, 'paused': bool(paused)})


def set_hold(reel, hold):
    with _plan() as plan:
        _open_reel(plan, reel)
        changes.save(changes.with_reel(plan.made, reel, hold=bool(hold)))


def _in_story_order(plan, made):
    """False if a later part of a serial would go out before an earlier one."""
    waiting = [p for p in changes.apply(plan.original.values(), made) if plan.status(p) != 'posted']
    serials = {post.serial(p) for p in waiting} - {None}
    return all(names == sorted(names) for names in ([p['reel'] for p in waiting if post.serial(p) == s] for s in serials))


def move(reel, at):
    """Puts a reel into another slot. A reel that is there already takes the old slot."""
    if not re.fullmatch(rf"\d{{4}}-\d\d-\d\dT({'|'.join(TIMES)}):00\+05:30", str(at)):
        raise Refused(f"Reels go out at {', '.join(TIMES)} IST.")
    try:
        when = datetime.fromisoformat(at)
    except ValueError:
        raise Refused('There is no such day.') from None
    with _plan() as plan:
        moved = _open_reel(plan, reel)
        if plan.status(moved) == 'checking':
            raise Refused('This reel was just sent to Instagram. Wait until the answer is clear.')
        if when < plan.now + SOONEST:
            raise Refused('That slot is over. Choose a later one.')
        place = lambda p, new: None if plan.original[p['reel']]['at'] == new else new
        made = changes.with_reel(plan.made, reel, at=place(moved, when.isoformat()))
        there = next((p for p in plan.posts if p['at'] == when.isoformat() and p['reel'] != reel), None)
        if there and plan.status(there) in ('posted', 'checking'):
            raise Refused('That slot is already used.')
        if there and datetime.fromisoformat(moved['at']) < plan.now + SOONEST:
            raise Refused(f"“{there['title']}” has that slot. This reel missed its own, so there is nothing to swap. Choose a free slot.")
        if there:
            made = changes.with_reel(made, there['reel'], at=place(there, moved['at']))
        if not _in_story_order(plan, made):
            raise Refused('Then the parts of a story would go out in the wrong order.')
        changes.save(made)
        return there['title'] if there else None


def set_caption(reel, caption):
    """A new caption, or None for the planned one."""
    with _plan() as plan:
        found = _open_reel(plan, reel)
        if reel in plan.tried:
            raise Refused('This reel was already sent to Instagram once. The caption is how the poster recognises it, so it stays.')
        planned = plan.original[reel]['caption']
        text = planned if caption is None else str(caption).replace('\r\n', '\n').strip()
        _check_caption(plan, found, planned, text)
        changes.save(changes.with_reel(plan.made, reel, caption=None if text == planned else text))


def _check_caption(plan, reel, planned, text):
    if len(text) > CAPTION:
        raise Refused(f'Instagram takes {CAPTION} characters. This has {len(text)}.')
    if text.count('#') > HASHTAGS:
        raise Refused(f'Use at most {HASHTAGS} hashtags.')
    if set('#%') & set(post.first_line(text)):
        raise Refused('Leave # and % out of the first line. Instagram may change them, and the poster recognises reels by that line.')
    others = [p['caption'] for p in (*plan.posts, *plan.original.values()) if p['reel'] != reel['reel']] + [m['caption'] for m in plan.media]
    if not post.first_line(text) or post.first_line(text) in {post.first_line(c) for c in others}:
        raise Refused('The first line must be there and differ from every other reel. The poster recognises reels by it.')
    credit = next((line for line in planned.split('\n') if line.startswith('Music: ')), None)
    if credit and credit not in text.split('\n'):
        raise Refused(f'Keep this line, the music licence asks for it: {credit}')


class Poster:
    """Starts plan/post.py for one reel, or for a test that posts nothing."""

    def __init__(self, after):
        self.after, self.job, self._start = after, None, threading.Lock()

    def test(self):
        self._run('test', None, ['--dry-run'])

    def post(self, reel):
        plan = board.Plan()
        found = _open_reel(plan, reel)
        if plan.status(found) == 'checking':
            raise Refused('This reel was just sent to Instagram. Wait until the answer is clear.')
        if found.get('hold'):
            raise Refused('This reel is on hold. Take it off hold first.')
        if found.get('making'):
            raise Refused('This reel is still in the making. It can go out once its video is finished.')
        if story := post.serial(found):
            first = next(p for p in plan.posts if post.serial(p) == story and plan.status(p) != 'posted')
            if first is not found:
                raise Refused(f"“{first['title']}” comes first in this story.")
        self._run('post', reel, ['--reel', reel])

    def _run(self, kind, reel, options):
        with self._start:
            if self.job and self.job['running']:
                raise Refused('The poster is working right now. Try again in a minute.')
            paths.LOG.parent.mkdir(parents=True, exist_ok=True)
            begin = paths.LOG.stat().st_size if paths.LOG.exists() else 0
            with paths.LOG.open('a') as log:  # its own session, so that a restart of the studio does not cut a post in half
                process = subprocess.Popen([sys.executable, str(paths.PROJECT / 'plan' / 'post.py'), *options],
                                           stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True)
            self.job = {'kind': kind, 'reel': reel, 'running': True, 'text': None}
        threading.Thread(target=self._finish, args=(process, begin), daemon=True).start()

    def _finish(self, process, begin):
        process.wait()
        with paths.LOG.open(encoding='utf-8', errors='replace') as log:
            log.seek(begin)
            said = log.read().strip().splitlines()
        self.job = {**self.job, 'running': False, 'good': process.returncode == 0, 'text': STAMP.sub('', said[-1]) if said else 'The poster said nothing.'}
        self.after()
