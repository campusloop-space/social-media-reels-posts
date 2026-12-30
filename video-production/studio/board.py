"""Everything the dashboard shows, put together from the plan, the changes, the poster's log and Instagram's numbers."""
import json
import re
import subprocess
import time
from collections import Counter
from datetime import datetime, timedelta, timezone

import changes
import instagram
import making
import paths
import post
import previews
import schedule
import shows
import uploads

IST = timezone(timedelta(hours=5, minutes=30))
LATE = timedelta(minutes=45)  # after its slot, before a reel counts as missed: the poster's second try is 30 minutes later
LOOK_AHEAD = 4  # days
OLD_NUMBERS = timedelta(hours=9)
NEXT_FREE = 4  # how many empty slots Today names
# An event reel has the event as its first hashtag.
EVENTS = {'newyear': 'New Year', 'makarsankranti': 'Makar Sankranti', 'republicday': 'Republic Day', 'valentine': 'Valentine’s Day', 'holi': 'Holi', 'friendshipday': 'Friendship Day',
          'independenceday': 'Independence Day', 'teachersday': 'Teachers’ Day', 'diwali': 'Diwali'}
POSTED = re.compile(r'^\S+ \S+ posted \d+ (\S+) (https://\S+)')
CALM = ('nothing to post', 'the last post is less than 2 hours old', 'posts went out in the last 24 hours', 'switched off in the studio')  # answers that need no attention


class Cron:
    """The poster's own start times, read from the crontab so that they cannot differ from it."""
    checked, times = 0, []

    @classmethod
    def read(cls):
        if time.time() - cls.checked > 60:
            listed = subprocess.run(['crontab', '-l'], capture_output=True, text=True, timeout=10).stdout
            rows = [r.split() for r in listed.splitlines() if 'plan/post.py' in r and not r.startswith('#')]
            cls.times = sorted((int(h), int(m)) for m, hours, *_ in rows for h in hours.split(','))
            cls.checked = time.time()
        return cls.times


def runs(now):
    """When the poster starts next, in real time. Its clock is this server's, which may be wrong."""
    offset = instagram.clock_offset()
    today = (now - offset).astimezone(IST).replace(hour=0, minute=0, second=0, microsecond=0)
    starts = [today + timedelta(days=d, hours=h, minutes=m) + offset for d in range(LOOK_AHEAD) for h, m in Cron.read()]
    return [s for s in starts if s > now]


def log_lines(count=60):
    return paths.LOG.read_text(encoding='utf-8', errors='replace').splitlines()[-count:] if paths.LOG.exists() else []


class Plan:
    """The reels with the changes in them, and what is known about each."""

    def __init__(self):
        self.made = changes.load()
        self.original = {p['reel']: p for p in json.loads((post.HERE / 'schedule.json').read_text(encoding='utf-8'))['posts']}
        self.posts = changes.apply(self.original.values(), self.made)
        self.synced = instagram.read()
        self.now = instagram.real_now()
        self.media = self.synced.get('media', [])
        self.logged = {m[1]: m[2] for m in map(POSTED.match, log_lines(2000)) if m}
        self.tried = {reel: datetime.fromisoformat(at) for reel, at in post.tried().items()}
        self._by_line = {post.first_line(m['caption']): m for m in reversed(self.media)}
        self._by_link = {m['permalink']: m for m in self.media}

    def find(self, reel):
        return next((p for p in self.posts if p['reel'] == reel), None)

    def on_instagram(self, p):
        """Instagram's entry for this reel, if it is out and was read since."""
        return self._by_link.get(p.get('posted') or self.logged.get(p['reel'])) or self._by_line.get(post.first_line(p['caption']))

    def status(self, p):
        if p.get('posted') or p['reel'] in self.logged or self.on_instagram(p):
            return 'posted'
        if p['reel'] in self.tried and self.now - self.tried[p['reel']] < post.SETTLE:
            return 'checking'
        if p.get('hold'):
            return 'held'
        if p.get('making'):
            return 'making'  # the poster passes it by until its video is in the release
        return 'missed' if datetime.fromisoformat(p['at']) + LATE < self.now else 'planned'

    def next(self):
        """What the poster will do next, decided by the poster's own rules: {reel, at, late}."""
        if self.made['paused']:
            return None
        out = [p for p in self.posts if self.status(p) == 'posted']
        captions = [m['caption'] for m in self.media] + [p['caption'] for p in out]
        newest = max((datetime.strptime(m['timestamp'], '%Y-%m-%dT%H:%M:%S%z') for m in self.media), default=self.now - post.MIN_GAP)
        waiting = changes.held(self.posts) | {p['reel'] for p in self.posts if self.status(p) == 'checking'}
        for start in runs(self.now):
            if start - newest < post.MIN_GAP:
                continue
            if picks := post.choices(self.posts, captions, start, waiting):
                pick, due = picks[0]
                return {'reel': pick['reel'], 'at': start.isoformat(), 'late': not due}
        return None


def _tracks(reel):
    try:
        return [t.split('@')[0] for t in schedule.header(reel).get('track', '').split()]
    except (OSError, KeyError):
        return []


def kind(reel):
    return 'series' if post.SERIES.match(reel) else 'aura' if 'aura' in reel or reel.startswith('au-') else 'story'


def event(caption):
    first = re.search(r'#(\w+)', caption)
    return next((name for tag, name in EVENTS.items() if first and first[1].lower().startswith(tag)), None)


def _reel(plan, p):
    before, entry, small = plan.original[p['reel']], plan.on_instagram(p), previews.ready(p['reel'])
    part = re.match(r'(?:rm|dk|sf)-(\d)(\d\d)-', p['reel'])
    status = plan.status(p)
    unfinished = bool(p.get('making')) and status != 'posted'
    return {
        'reel': p['reel'], 'title': p['title'], 'mood': p['mood'], 'status': status, 'at': p['at'], 'plannedAt': before['at'],
        'caption': p['caption'], 'plannedCaption': before['caption'], 'season': int(part[1]) if part else None, 'episode': int(part[2]) if part else None,
        'link': (entry or {}).get('permalink') or p.get('posted') or plan.logged.get(p['reel']), 'postedAt': (entry or {}).get('timestamp'),
        'numbers': plan.synced.get('numbers', {}).get((entry or {}).get('id')), 'media': (entry or {}).get('id'),
        'kind': kind(p['reel']), 'event': event(before['caption']), 'making': unfinished, 'made': making.made(p['reel']) if unfinished else None,
        'version': small.get('version'), 'seconds': small.get('seconds'), 'file': p['video'], 'tracks': _tracks(p['reel']),
        'captionLocked': status == 'posted' or p['reel'] in plan.tried}


def _music(reels):
    library = json.loads((paths.PROJECT / 'music' / 'library.json').read_text(encoding='utf-8'))
    used = {}
    for r in reels:
        for track in r['tracks']:
            used.setdefault(track, []).append(r['reel'])
    return [{'id': i, **{k: t.get(k) for k in ('title', 'author', 'source', 'licence', 'bpm')}, 'private': bool(t.get('private')),
             'playable': track_file(i) is not None, 'reels': used.get(i, [])} for i, t in library.items()]


def track_file(name):
    found = (paths.PROJECT / 'music' / folder / f'{name}.mp3' for folder in ('tracks', 'private'))
    return next((f for f in found if f.exists()), None)


def _problems(plan, reels, sync):
    """What needs a look, the worst first. `reel` makes the line open that reel."""
    found = []
    if not Cron.read():
        found.append({'text': 'The posting schedule is missing from this computer’s crontab, so no reel goes out by itself.'})
    lines = log_lines(1)
    if lines and 'nothing posted:' in lines[0] and not any(c in lines[0] for c in CALM):
        found.append({'text': f"The last posting try failed: {lines[0].split('nothing posted:')[1].strip()}"})
    for r in reels:
        if r['status'] == 'missed':
            found.append({'text': f"“{r['title']}” missed its slot. It goes out when the poster next has nothing due.", 'reel': r['reel']})
        if r['status'] == 'making' and datetime.fromisoformat(r['at']) < plan.now:
            found.append({'text': f"“{r['title']}” was not finished in time for its slot. It goes out later, once its video is ready.", 'reel': r['reel']})
        if r['status'] == 'checking':
            found.append({'text': f"“{r['title']}” was sent to Instagram, but no clear answer came. The studio waits 6 hours before another try.", 'reel': r['reel']})
        if r['status'] == 'held' and r['episode']:
            found.append({'text': f"“{r['title']}” is on hold, so the episodes after it wait too.", 'reel': r['reel']})
    at = plan.synced.get('at')
    if sync.problem or not at or plan.now - datetime.fromisoformat(at) > OLD_NUMBERS:
        found.append({'text': f"Instagram’s numbers are not up to date{': ' + sync.problem if sync.problem else ' yet'}."})
    return found


def _slots(now, last):
    """The posting times from now to the last day of the plan."""
    first = now.astimezone(IST).date()
    days = (first + timedelta(days=d) for d in range((last - first).days + 1))
    return [at for at in (datetime.fromisoformat(f'{day}T{t}:00+05:30') for day in days for t in schedule.TIMES) if at > now]


def production(now, reels):
    """The line of reels ahead: what is ready, what is in the making, and which slots are empty."""
    ahead = {datetime.fromisoformat(r['at']): r for r in reels if r['status'] != 'posted'}
    slots = _slots(now, max((at.astimezone(IST).date() for at in ahead), default=now.astimezone(IST).date()))
    unfinished = [r for r in reels if r['status'] == 'making']
    free = [at for at in slots if at not in ahead]
    return {'ready': sum(r['status'] == 'planned' for r in reels), 'making': len(unfinished), 'steps': Counter(r['made']['step'] or 'idea' for r in unfinished),
            'needed': unfinished[0]['reel'] if unfinished else None, 'free': [at.isoformat() for at in free[:NEXT_FREE]], 'freeCount': len(free)}


def show(sync, job):
    plan = Plan()
    reels = [_reel(plan, p) for p in plan.posts]
    ours = {r['media'] for r in reels}
    s = plan.synced
    return {
        'now': plan.now.isoformat(), 'reels': reels, 'next': plan.next(), 'paused': plan.made['paused'], 'job': job,
        'production': production(plan.now, reels), 'series': shows.everything({r['reel']: r for r in reels}), 'playbook': shows.playbook_version(),
        'runs': [r.isoformat() for r in runs(plan.now)[:3]], 'log': log_lines()[::-1], 'problems': _problems(plan, reels, sync), 'music': _music(reels),
        'account': {'followers': s.get('followers'), 'posts': s.get('posts'), 'at': s.get('at'), 'reach': s.get('reach', []), 'follows': s.get('follows', []),
                    'syncing': sync.running},
        'others': [{'media': m['id'], 'title': post.first_line(m['caption']) or 'Without a caption', 'link': m['permalink'], 'postedAt': m['timestamp'],
                    'kind': m['media_product_type'], 'numbers': s.get('numbers', {}).get(m['id']) or {'likes': m['like_count'], 'comments': m['comments_count']}}
                   for m in plan.media if m['id'] not in ours],
        'comments': s.get('comments', {}), 'clockBehind': s.get('offset', 0), 'uploads': uploads.everything()}
