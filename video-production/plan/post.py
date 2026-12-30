#!/usr/bin/env python3
"""Posts one reel from schedule.json to Instagram through Composio. Made for cron: one run, at most one post.

    post.py --dry-run          say what would be posted
    post.py                    post the reel that is due, or the oldest missed one
    post.py --reel cl-01-...   post this reel now

The Composio consumer key is read from ~/.config/composio/consumer-key (or $COMPOSIO_KEY_FILE), never from this repo.
"""
import argparse
import fcntl
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from http.client import HTTPException
from pathlib import Path

HERE = Path(__file__).resolve().parent
KEY_FILE = Path(os.environ.get('COMPOSIO_KEY_FILE', Path.home() / '.config/composio/consumer-key'))
TRIED = KEY_FILE.parent / 'reels-tried.json'
ENDPOINT = 'https://connect.composio.dev/mcp'
MIN_GAP = timedelta(hours=2)
SERIES = 'rm-'  # the episodes of ROOM 217
PAGES = 5  # 200 posts, more than the account makes while the plan runs
READ_TIMEOUT, WRITE_TIMEOUT, READ_TRIES = 25, 340, 4
SETTLE = timedelta(hours=6)  # a reel whose publish gave no clear answer is left alone this long
EARLY, LATE = timedelta(minutes=30), timedelta(hours=3)


class Stop(Exception):
    """A reason to post nothing."""


def tried():
    """When each reel was last sent to Instagram: {reel: time}."""
    return json.loads(TRIED.read_text()) if TRIED.exists() else {}


def remember(reel, now):
    TRIED.write_text(json.dumps({**tried(), reel: now.isoformat()}, indent=1))


def serial(post):
    """The story that this reel is a part of, or None."""
    return next((name for name in (SERIES, 'doomsday') if name in post['reel']), None)


def first_line(caption):
    return (caption or '').strip().split('\n')[0].strip()


def choose(posts, live_captions, now):
    """The due reel if it is not live yet, otherwise the oldest missed one. The parts of a serial go out in order."""
    live = {first_line(c) for c in live_captions}
    todo = [p for p in posts if not p.get('posted') and first_line(p['caption']) not in live]
    at = lambda p: datetime.fromisoformat(p['at'])
    due = [p for p in todo if now - LATE <= at(p) <= now + EARLY]
    missed = [p for p in todo if at(p) < now]
    due.sort(key=lambda p: serial(p) != SERIES)  # an episode is announced for its hour, so a late reel lets it go first
    pick = due[0] if due else missed[0] if missed else None
    if pick and serial(pick):
        pick = next(p for p in todo if serial(p) == serial(pick))
    return pick


class Composio:
    def __init__(self, key):
        self.key, self.account, self.session = key, None, None
        self.now = datetime.now(timezone.utc)

    def tool(self, name, arguments):
        body = {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': name, 'arguments': arguments}}
        request = urllib.request.Request(ENDPOINT, json.dumps(body).encode(), {
            'x-consumer-api-key': self.key, 'content-type': 'application/json',
            'accept': 'application/json, text/event-stream', 'user-agent': 'mcp-client'})
        raw = self.send(request, writes='INSTAGRAM_POST' in json.dumps(arguments))
        events = [line[5:] for line in raw.splitlines() if line.startswith('data:')] or [raw]
        message = json.loads(events[-1])
        if 'error' in message:
            raise Stop(f"{name}: {message['error']}")
        return json.loads(message['result']['content'][0]['text'])

    def send(self, request, writes):
        """A stalled read is tried again. A write is sent once, so that nothing is posted twice."""
        for attempt in range(1 if writes else READ_TRIES):
            try:
                with urllib.request.urlopen(request, timeout=WRITE_TIMEOUT if writes else READ_TIMEOUT) as reply:
                    self.now = parsedate_to_datetime(reply.headers['date'])  # this server's own clock runs late
                    return reply.read().decode()
            except (OSError, HTTPException) as error:  # URLError and timeouts are both OSError
                problem = error
        raise Stop(f'Composio did not answer: {problem}')

    def run(self, slug, arguments):
        call = {'tool_slug': slug, 'account': self.account, 'arguments': arguments}
        reply = self.tool('COMPOSIO_MULTI_EXECUTE_TOOL', {
            'tools': [call], 'sync_response_to_workbench': False, 'session_id': self.session})
        result = reply['data']['results'][0]
        response = result.get('response') or {}
        if result.get('error') or not response.get('successful', True):
            raise Stop(f"{slug}: {result.get('error') or response.get('error')}")
        if 'data' not in response:
            raise Stop(f'{slug}: the answer was cut short')
        return response['data']

    def connect(self, username):
        found = self.tool('COMPOSIO_SEARCH_TOOLS', {
            'queries': [{'use_case': 'publish a reel to an Instagram business account'}],
            'session': {'generate_id': True}, 'search_strategy': 'tool_search'})
        self.session = found['data']['session']['id']
        listed = self.tool('COMPOSIO_MANAGE_CONNECTIONS', {
            'toolkits': [{'name': 'instagram', 'action': 'list'}], 'session_id': self.session})
        for account in listed['data']['results']['instagram']['accounts']:
            if account['status'] == 'active' and (account.get('user_info') or {}).get('username') == username:
                self.account = account['id']
                if self.run('INSTAGRAM_GET_USER_INFO', {'ig_user_id': 'me'}).get('username') == username:
                    return
        raise Stop(f'{username} is not connected in Composio')

    def media(self):
        """The newest posts, in small pages: Composio cuts large answers short."""
        found, after = [], None
        for _ in range(PAGES):
            page = self.run('INSTAGRAM_GET_IG_USER_MEDIA', {
                'ig_user_id': 'me', 'limit': 40, 'fields': 'id,caption,permalink,timestamp',
                **({'after': after} if after else {})})
            found += page['data']
            paging = page.get('paging') or {}
            after = (paging.get('cursors') or {}).get('after')
            if not after or not page['data']:
                break
        return found


def final_url(url):
    """Where the link ends up: GitHub release links redirect, and Instagram may not follow."""
    with urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=60) as reply:
        return reply.url


def live_copy(composio, post):
    return next((m for m in composio.media() if first_line(m.get('caption')) == first_line(post['caption'])), None)


def container(composio, post):
    """Instagram's id for the uploaded reel. Nothing is public yet, so a second try is safe."""
    for resolve in (lambda url: url, final_url):
        try:
            return composio.run('INSTAGRAM_POST_IG_USER_MEDIA', {
                'ig_user_id': 'me', 'media_type': 'REELS', 'video_url': resolve(post['video']),
                'cover_url': resolve(post['cover']), 'caption': post['caption'], 'share_to_feed': True})['id']
        except (Stop, OSError) as error:
            problem = error
            print('upload failed:', error, file=sys.stderr)
    raise Stop(f"{post['reel']}: {problem}")


def publish(composio, post):
    """Publishes once. If the answer is lost, only looks for the reel and never sends it again."""
    creation = container(composio, post)
    remember(post['reel'], composio.now)
    try:
        done = composio.run('INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH', {
            'ig_user_id': 'me', 'creation_id': creation, 'max_wait_seconds': 300, 'poll_interval_seconds': 5})
        return composio.run('INSTAGRAM_GET_IG_MEDIA', {
            'ig_media_id': done['id'], 'fields': 'id,caption,permalink,timestamp'})
    except (Stop, OSError, KeyError) as error:
        print('publish gave no clear answer:', error, file=sys.stderr)
        time.sleep(60)
        if copy := live_copy(composio, post):
            return copy
        raise Stop(f"{post['reel']}: {error}") from error


def main():
    options = argparse.ArgumentParser()
    options.add_argument('--reel')
    options.add_argument('--dry-run', action='store_true')
    options = options.parse_args()
    lock = open(KEY_FILE.parent / 'post.lock', 'w')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    plan = json.loads((HERE / 'schedule.json').read_text())
    composio = Composio(KEY_FILE.read_text().strip())
    composio.connect(plan['account'])
    media = composio.media()
    recent = {reel for reel, at in tried().items() if composio.now - datetime.fromisoformat(at) < SETTLE}
    posts = [p for p in plan['posts'] if options.reel in (None, p['reel']) and p['reel'] not in recent]
    pick = choose(posts, [m.get('caption') for m in media], composio.now + (timedelta(days=999) if options.reel else timedelta()))
    if not pick:
        raise Stop('nothing to post')
    newest = max(datetime.strptime(m['timestamp'], '%Y-%m-%dT%H:%M:%S%z') for m in media)
    if composio.now - newest < MIN_GAP:
        raise Stop(f"{pick['reel']} waits: the last post is less than 2 hours old")
    if options.dry_run:
        print('would post', pick['n'], pick['reel'])
        return
    live = publish(composio, pick)
    print('posted', pick['n'], pick['reel'], live['permalink'], '(caption shows %23)' if '%23' in (live.get('caption') or '') else '')


if __name__ == '__main__':
    try:
        print(time.strftime('%F %T'), end=' ')
        main()
    except (Stop, OSError, ValueError, KeyError) as reason:
        print('nothing posted:', reason if isinstance(reason, Stop) else repr(reason))
        sys.exit(1)
