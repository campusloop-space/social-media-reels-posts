"""Reads the account's numbers through Composio into instagram.json. Only reads: posting stays in plan/post.py.

Composio counts every read, and the poster needs the same account. So new reels are read often, older ones once a day, and very
old ones once: about 200 reads a day.
"""
import json
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import paths
import post

EVERY = 4 * 60 * 60
RETRY = 20 * 60
NEW, CURRENT, DAY = timedelta(days=3), timedelta(days=28), timedelta(hours=22)
BATCH, AT_ONCE = 8, 3
HISTORY_DAYS = 28
MOST = 160  # reels in one go
METRICS = ['views', 'reach', 'likes', 'comments', 'saved', 'shares', 'ig_reels_avg_watch_time']
FIELDS = 'id,caption,permalink,timestamp,media_product_type,like_count,comments_count'


def read():
    return json.loads(paths.SYNCED.read_text(encoding='utf-8')) if paths.SYNCED.exists() else {}


def clock_offset():
    """How far this server's clock is behind the real time."""
    return timedelta(seconds=read().get('offset', 0))


def real_now():
    return datetime.now(timezone.utc) + clock_offset()


def _many(composio, slug, asked):
    """{key: data} for many small reads. One that fails is left out, so the older numbers stay."""
    def batch(part):
        reply = composio.tool('COMPOSIO_MULTI_EXECUTE_TOOL', {
            'tools': [{'tool_slug': slug, 'account': composio.account, 'arguments': arguments} for _, arguments in part],
            'sync_response_to_workbench': False, 'session_id': composio.session})
        answers = [(r.get('response') or {}).get('data') for r in reply['data']['results']]
        return {key: a['data'] for (key, _), a in zip(part, answers) if a and 'data' in a}

    parts = [asked[i:i + BATCH] for i in range(0, len(asked), BATCH)]
    found = {}
    with ThreadPoolExecutor(AT_ONCE) as pool:
        for job in [pool.submit(batch, part) for part in parts]:
            try:
                found.update(job.result())
            except (post.Stop, KeyError, TypeError, ValueError) as error:
                print('a part of the numbers is missing:', error, flush=True)
    return found


def _media(composio):
    found, after = [], None
    for _ in range(post.PAGES):
        page = composio.run('INSTAGRAM_GET_IG_USER_MEDIA', {'ig_user_id': 'me', 'limit': 40, 'fields': FIELDS, **({'after': after} if after else {})})
        found += page['data']
        after = ((page.get('paging') or {}).get('cursors') or {}).get('after')
        if not after or not page['data']:
            break
    return found


def _daily(composio, metric, **more):
    until = int(composio.now.timestamp())
    reply = composio.run('INSTAGRAM_GET_USER_INSIGHTS', {
        'ig_user_id': 'me', 'metric': [metric], 'period': 'day', 'since': until - (HISTORY_DAYS - 1) * 86400, 'until': until, **more})
    # Instagram names a day by the moment it ends, 08:00 UTC.
    return [{'day': (datetime.strptime(v['end_time'], '%Y-%m-%dT%H:%M:%S%z') - timedelta(hours=12)).date().isoformat(), 'value': v['value']}
            for v in reply['data'][0]['values']]


def due(media, numbers, now):
    """The reels whose numbers are worth reading again."""
    def old(m):
        age = now - datetime.strptime(m['timestamp'], '%Y-%m-%dT%H:%M:%S%z')
        last = numbers.get(m['id'], {}).get('read')
        return not last or age < NEW or (age < CURRENT and now - datetime.fromisoformat(last) > DAY)
    return [m['id'] for m in media if m['media_product_type'] == 'REELS' and old(m)][:MOST]


def fetch(account='campusloop.space'):
    composio = post.Composio(post.KEY_FILE.read_text().strip())
    composio.connect(account)
    offset = (composio.now - datetime.now(timezone.utc)).total_seconds()
    me = composio.run('INSTAGRAM_GET_USER_INFO', {'ig_user_id': 'me'})
    media = _media(composio)
    before = read()
    reels = due(media, before.get('numbers', {}), composio.now)
    numbers = _many(composio, 'INSTAGRAM_GET_IG_MEDIA_INSIGHTS', [(i, {'ig_media_id': i, 'metric': METRICS}) for i in reels])
    known = {m['id']: m['comments_count'] for m in before.get('media', []) if m['id'] in before.get('comments', {})}
    commented = [m['id'] for m in media if m.get('comments_count') and m['comments_count'] != known.get(m['id'])]
    comments = _many(composio, 'INSTAGRAM_GET_IG_MEDIA_COMMENTS', [(i, {'ig_media_id': i, 'limit': 25}) for i in commented])
    return {
        'at': composio.now.isoformat(), 'offset': round(offset),
        'followers': me['followers_count'], 'posts': me['media_count'],
        'media': [{k: m.get(k) for k in FIELDS.split(',')} for m in media],
        'numbers': {**before.get('numbers', {}), **{i: {**{row['name']: row['values'][0]['value'] for row in rows}, 'read': composio.now.isoformat()} for i, rows in numbers.items()}},
        'comments': {**before.get('comments', {}), **{i: [{k: c.get(k) for k in ('text', 'username', 'timestamp')} for c in rows] for i, rows in comments.items()}},
        'reach': _daily(composio, 'reach', metric_type='time_series'), 'follows': _daily(composio, 'follower_count')}


def _just_posted(since):
    try:
        return paths.LOG.stat().st_mtime > since and ' posted ' in paths.LOG.read_text(errors='replace').strip().rpartition('\n')[2]
    except OSError:
        return False


class Sync:
    """Keeps instagram.json fresh: every few hours, when asked, and soon after a post."""

    def __init__(self):
        self.running, self.problem, self._wanted = False, None, threading.Event()

    def ask(self):
        self._wanted.set()

    def once(self):
        self.running = True
        try:
            paths.write(paths.SYNCED, json.dumps(fetch(), ensure_ascii=False))
            self.problem = None
        except Exception as error:  # this thread has nobody above it, so it must outlive any fault
            self.problem = str(error) if isinstance(error, post.Stop) else repr(error)
            print('sync failed:', self.problem, flush=True)
        finally:
            self.running = False

    def _due(self, last_try):
        if self._wanted.is_set():
            return True
        return _just_posted(last_try) or time.time() - last_try > (RETRY if self.problem else EVERY)

    def forever(self):
        last_try = paths.SYNCED.stat().st_mtime if paths.SYNCED.exists() else 0
        while True:
            if self._due(last_try):
                self._wanted.clear()
                last_try = time.time()
                self.once()
            self._wanted.wait(20)
