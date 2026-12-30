"""Tests for the studio: what it may change, who may enter, and how files are sent. Nothing here talks to the network.

usage: python studio/test_studio.py
"""
import contextlib
import http.client
import io
import json
import os
import socket
import tempfile
import threading
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest import mock

ROOM = Path(tempfile.mkdtemp(prefix='studio-test-'))
os.environ.update(REELS_STATE=str(ROOM / 'state'), STUDIO_CONFIG=str(ROOM / 'config'), STUDIO_CACHE=str(ROOM / 'cache'), COMPOSIO_KEY_FILE=str(ROOM / 'key'), STUDIO_UPLOADS=str(ROOM / 'uploads'))

import paths  # noqa: E402
import auth  # noqa: E402
import board  # noqa: E402
import changes  # noqa: E402
import desk  # noqa: E402
import instagram  # noqa: E402
import post  # noqa: E402
import server  # noqa: E402
import uploads  # noqa: E402

NOW = datetime.fromisoformat('2027-01-02T15:00:00+05:30')
PASSWORD = 'a long test password'
OUT = 'https://www.instagram.com/reel/out/'


def reel(name, at, **more):
    return {'n': 1, 'reel': name, 'title': name, 'mood': 'lofi', 'at': f'{at}:00+05:30', 'caption': f'{name} line\ntext\n#tag', 'video': 'v', 'cover': 'c', **more}


POSTS = [reel('out', '2027-01-01T13:05', posted=OUT), reel('late', '2027-01-02T13:05'), reel('evening', '2027-01-02T18:05'),
         reel('rm-101-one', '2027-01-02T21:05'), reel('song', '2027-01-03T13:05', caption='song line\nMusic: "At Rest", CC BY 4.0\n#tag'),
         reel('rm-102-two', '2027-01-03T21:05'), reel('rm-103-three', '2027-01-04T21:05')]


class Case(unittest.TestCase):
    def setUp(self):
        for folder in ('state', 'config', 'cache'):
            (ROOM / folder).mkdir(exist_ok=True)
            for file in (ROOM / folder).iterdir():
                file.unlink()
        (ROOM / 'schedule.json').write_text(json.dumps({'account': 'campusloop.space', 'posts': POSTS}))
        (ROOM / 'reels-tried.json').unlink(missing_ok=True)
        for patch in (mock.patch.object(post, 'HERE', ROOM), mock.patch.object(paths, 'UPLOADS', ROOM / 'uploads' / self.id()), mock.patch.object(instagram, 'real_now', lambda: NOW),
                      mock.patch.object(board.Cron, 'read', classmethod(lambda cls: [(12, 50), (17, 50), (20, 50)]))):
            patch.start()
            self.addCleanup(patch.stop)

    def refused(self, words, act, *given):
        before = changes.load()
        with self.assertRaises(desk.Refused) as caught:
            act(*given)
        self.assertIn(words, str(caught.exception))
        self.assertEqual(changes.load(), before)

    def at(self, name):
        return board.Plan().find(name)['at'][:16]


class Changes(Case):
    def test_a_free_slot_is_taken(self):
        self.assertIsNone(desk.move('evening', '2027-01-04T13:05:00+05:30'))
        self.assertEqual(self.at('evening'), '2027-01-04T13:05')

    def test_two_reels_change_places(self):
        self.assertEqual(desk.move('evening', '2027-01-03T13:05:00+05:30'), 'song')
        self.assertEqual((self.at('evening'), self.at('song')), ('2027-01-03T13:05', '2027-01-02T18:05'))

    def test_moving_back_leaves_no_change_behind(self):
        desk.move('evening', '2027-01-04T13:05:00+05:30')
        desk.move('evening', '2027-01-02T18:05:00+05:30')
        self.assertEqual(changes.load()['reels'], {})

    def test_bad_slots_are_refused(self):
        for at, words in (('2027-01-04T14:00:00+05:30', 'go out at'), ('2027-01-04T13:05:00+00:00', 'go out at'), ('2027-01-04T13:05:00', 'go out at'),
                          ('nonsense', 'go out at'), (None, 'go out at'), ('2027-01-04T13:05:00.5+05:30', 'go out at'), ('2027-02-30T13:05:00+05:30', 'no such day'), ('2027-01-02T13:05:00+05:30', 'slot is over')):
            with self.subTest(at):
                self.refused(words, desk.move, 'evening', at)

    def test_episodes_stay_in_order(self):
        self.refused('wrong order', desk.move, 'rm-103-three', '2027-01-02T21:05:00+05:30')
        self.refused('wrong order', desk.move, 'rm-102-two', '2027-01-05T21:05:00+05:30')

    def test_a_missed_reel_cannot_push_another_into_the_past(self):
        self.refused('missed its own', desk.move, 'late', '2027-01-02T18:05:00+05:30')
        desk.move('late', '2027-01-04T18:05:00+05:30')
        self.assertEqual(self.at('late'), '2027-01-04T18:05')

    def test_a_posted_reel_cannot_be_changed(self):
        for act in (lambda: desk.move('out', '2027-01-04T13:05:00+05:30'), lambda: desk.set_hold('out', True), lambda: desk.set_caption('out', 'new')):
            self.refused('already on Instagram', act)
        self.refused('no such reel', desk.set_hold, '../x', True)

    def test_captions(self):
        desk.set_caption('evening', 'A better line\r\n#tag')
        self.assertEqual(board.Plan().find('evening')['caption'], 'A better line\n#tag')
        desk.set_caption('evening', None)
        self.assertEqual(changes.load()['reels'], {})

    def test_bad_captions_are_refused(self):
        for text, words in (('', 'first line'), ('late line\nx', 'first line'), ('x' * 2201, '2200'), ('new\n' + '#a ' * 31, '30 hashtags'), ('Exam week #hostel', 'Leave # and %'), ('100% done', 'Leave # and %')):
            with self.subTest(text[:20]):
                self.refused(words, desk.set_caption, 'evening', text)
        self.refused('music licence', desk.set_caption, 'song', 'Another line\n#tag')

    def test_a_caption_that_was_sent_once_stays(self):
        """The poster knows a reel by its first line. With another line it could post the reel twice."""
        (ROOM / 'reels-tried.json').write_text(json.dumps({'evening': (NOW - timedelta(days=1)).isoformat()}))
        with mock.patch.object(post, 'TRIED', ROOM / 'reels-tried.json'):
            self.refused('already sent', desk.set_caption, 'evening', 'A better line')

    def test_nothing_changes_while_the_poster_works(self):
        with post.alone(wait=0):
            self.refused('working right now', desk.set_paused, True)


class NextReel(Case):
    def test_the_due_reel_then_the_missed_one(self):
        self.assertEqual(board.Plan().next()['reel'], 'evening')

    def test_a_hold_lets_the_missed_reel_go(self):
        desk.set_hold('evening', True)
        self.assertEqual((board.Plan().next()['reel'], board.Plan().next()['late']), ('late', True))

    def test_nothing_while_posting_is_off(self):
        desk.set_paused(True)
        self.assertIsNone(board.Plan().next())

    def test_status(self):
        (paths.LOG).write_text('2027-01-02 18:06:00 posted 3 evening https://www.instagram.com/reel/x/ \n')
        desk.set_hold('song', True)
        plan = board.Plan()
        self.assertEqual({p['reel']: plan.status(p) for p in plan.posts},
                         {'out': 'posted', 'late': 'missed', 'evening': 'posted', 'rm-101-one': 'planned', 'song': 'held', 'rm-102-two': 'planned', 'rm-103-three': 'planned'})


class ThePosterObeys(Case):
    """The studio's changes reach plan/post.py."""

    def run_poster(self, now, *, reel=None):
        account = mock.Mock(now=datetime.fromisoformat(now))
        account.media.return_value = [{'caption': 'out line', 'timestamp': '2027-01-01T07:40:00+0000'}]
        (ROOM / 'key').write_text('k')
        sent = []
        with mock.patch.object(post, 'Composio', return_value=account), mock.patch.object(post, 'TRIED', ROOM / 'reels-tried.json'), \
                mock.patch.object(post, 'publish', lambda _, p: sent.append(p) or {'permalink': 'x'}), mock.patch('builtins.print'):
            post.post_due(mock.Mock(reel=reel, dry_run=False))
        return sent[0]

    def test_a_move_and_a_caption(self):
        desk.move('evening', '2027-01-03T13:05:00+05:30')
        desk.set_caption('song', 'New words\nMusic: "At Rest", CC BY 4.0\n#tag')
        sent = self.run_poster('2027-01-02T18:06:00+05:30')
        self.assertEqual((sent['reel'], post.first_line(sent['caption'])), ('song', 'New words'))

    def test_a_held_episode_keeps_the_later_ones_back(self):
        desk.set_hold('rm-101-one', True)
        self.assertEqual(self.run_poster('2027-01-03T21:06:00+05:30')['reel'], 'late')

    def test_posting_switched_off_stops_the_schedule_but_not_a_chosen_reel(self):
        desk.set_paused(True)
        with self.assertRaises(post.Stop):
            self.run_poster('2027-01-02T18:06:00+05:30')
        self.assertEqual(self.run_poster('2027-01-02T18:06:00+05:30', reel='song')['reel'], 'song')

    def test_a_reel_never_goes_out_twice_even_if_instagram_changes_its_caption(self):
        self.assertEqual(self.run_poster('2027-01-02T18:06:00+05:30')['reel'], 'evening')
        self.assertEqual(self.run_poster('2027-01-02T18:36:00+05:30')['reel'], 'late')
        with self.assertRaises(post.Stop):
            self.run_poster('2027-01-02T18:36:00+05:30', reel='evening')
        self.assertEqual(board.Plan().status(board.Plan().find('evening')), 'posted')

    def test_a_damaged_file_stops_the_poster(self):
        changes.path().write_text('{"paused": tr')
        with self.assertRaises(ValueError):
            self.run_poster('2027-01-02T18:06:00+05:30')


class PostNow(Case):
    def setUp(self):
        super().setUp()
        self.poster = desk.Poster(after=lambda: None)
        started = mock.patch.object(self.poster, '_run')
        self.started = started.start()
        self.addCleanup(started.stop)

    def test_starts_the_poster_for_one_reel(self):
        self.poster.post('song')
        self.started.assert_called_once_with('post', 'song', ['--reel', 'song'])

    def test_refuses_what_would_break_the_plan(self):
        desk.set_hold('evening', True)
        for name, words in (('out', 'already on Instagram'), ('rm-102-two', 'comes first'), ('evening', 'on hold'), ('--dry-run', 'no such reel')):
            with self.subTest(name), self.assertRaises(desk.Refused) as caught:
                self.poster.post(name)
            self.assertIn(words, str(caught.exception))
        self.started.assert_not_called()


class Reading(unittest.TestCase):
    """Composio counts every read, so only numbers that still move are read again."""

    def test_new_reels_every_time_older_ones_daily_very_old_ones_once(self):
        now = datetime.fromisoformat('2027-01-30T12:00:00+00:00')
        ago = lambda **t: now - timedelta(**t)
        media = [{'id': name, 'media_product_type': kind, 'timestamp': at.strftime('%Y-%m-%dT%H:%M:%S+0000')} for name, kind, at in (
            ('new', 'REELS', ago(days=1)), ('fresh', 'REELS', ago(days=9)), ('stale', 'REELS', ago(days=9)), ('old', 'REELS', ago(days=60)),
            ('unread', 'REELS', ago(days=60)), ('photo', 'FEED', ago(days=1)))]
        read = {'new': ago(hours=1), 'fresh': ago(hours=5), 'stale': ago(hours=23), 'old': ago(days=20)}
        self.assertEqual(instagram.due(media, {k: {'read': v.isoformat()} for k, v in read.items()}, now), ['new', 'stale', 'unread'])


class Uploads(Case):
    def test_a_file_comes_in_parts_and_gets_an_id(self):
        made = uploads.start('../My song.MP3', 10)
        self.assertRegex(made['id'], uploads.ID)
        self.assertEqual((made['id'][0], made['name']), ('M', 'My song.MP3'))
        self.assertEqual(uploads.part(made['id'], 0, io.BytesIO(b'01234'), 5), 5)
        self.assertFalse(uploads.read(made['id'])['done'])
        self.assertEqual(uploads.part(made['id'], 5, io.BytesIO(b'56789'), 5), 10)
        self.assertTrue(uploads.read(made['id'])['done'])
        self.assertEqual(uploads.file_of(made).read_bytes(), b'0123456789')

    def test_a_part_can_be_sent_again_but_none_may_be_left_out(self):
        name = uploads.start('a.zip', 6)['id']
        with self.assertRaises(ConnectionResetError):
            uploads.part(name, 0, io.BytesIO(b'ab'), 4)
        uploads.part(name, 0, io.BytesIO(b'abcd'), 4)
        uploads.part(name, 0, io.BytesIO(b'ABCD'), 4)
        for offset, length, words in ((5, 1, 'missing'), (4, 3, 'larger')):
            with self.assertRaises(uploads.Refused) as caught:
                uploads.part(name, offset, io.BytesIO(b'xxx'), length)
            self.assertIn(words, str(caught.exception))
        uploads.part(name, 4, io.BytesIO(b'ef'), 2)
        self.assertEqual(uploads.file_of(uploads.read(name)).read_bytes(), b'ABCDef')

    def test_what_cannot_be_uploaded(self):
        for name, size, words in (('', 5, 'no name'), ('a/', 5, 'no name'), ('a', 0, 'empty'), ('a', '5', 'empty'), ('a', None, 'empty'), ('a', uploads.LARGEST + 1, '3 GB')):
            with self.subTest(f'{name} {size}'), self.assertRaises(uploads.Refused) as caught:
                uploads.start(name, size)
            self.assertIn(words, str(caught.exception))
        with mock.patch.object(uploads, 'ALL_TOGETHER', 4), self.assertRaises(uploads.Refused):
            uploads.start('a', 5)

    def test_an_upload_that_stopped_is_thrown_away_later(self):
        with mock.patch.object(uploads.time, 'time', lambda: 1000.0):
            old = uploads.start('a', 5)['id']
        new = uploads.start('b', 5)['id']
        self.assertEqual([i['id'] for i in uploads.everything()], [new])
        self.assertNotEqual(old, new)

    def test_a_strange_id_reaches_no_folder(self):
        for name in ('../state', 'V-0000', '', 'M-AAAA/..', None):
            with self.subTest(name), self.assertRaises(uploads.Refused):
                uploads.remove(name)

    def test_a_chat_finds_a_file_by_its_id(self):
        song = ROOM / 'viral.mp3'
        song.write_bytes(b'not really a song')
        with contextlib.redirect_stdout(io.StringIO()) as out:
            uploads.main(['--add', str(song), 'for', 'the', 'mess', 'reel'])
            name = uploads.everything()[0]['id']
            uploads.main([name.lower()])
        found = out.getvalue().splitlines()[-2:]
        self.assertEqual((Path(found[0].strip()).read_bytes(), found[1].strip()), (b'not really a song', 'note: for the mess reel'))


class Unix(http.client.HTTPConnection):
    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.connect(str(ROOM / 's.sock'))


class Web(Case):
    def setUp(self):
        super().setUp()
        auth._wrong.clear()
        cheap = mock.patch.dict(auth.COST, n=2 ** 10)
        cheap.start()
        self.addCleanup(cheap.stop)
        auth.set_password(PASSWORD)
        (ROOM / 's.sock').unlink(missing_ok=True)
        self.web = server.Studio(ROOM / 's.sock', mock.Mock(running=False, problem=None))
        threading.Thread(target=self.web.serve_forever, kwargs={'poll_interval': 0.01}, daemon=True).start()
        self.addCleanup(self.web.server_close)
        self.addCleanup(self.web.shutdown)

    def ask(self, method, path, data=None, cookie=None, **headers):
        line = Unix('studio')
        sent = {'Host': paths.HOST, **({'Origin': f'https://{paths.HOST}', 'Content-Type': 'application/json'} if method == 'POST' else {}), **headers}
        line.request(method, path, json.dumps(data) if data is not None else None, {k: v for k, v in {**sent, 'Cookie': cookie}.items() if v})
        reply = line.getresponse()
        reply.body = reply.read()
        line.close()
        return reply

    def sign_in(self, password=PASSWORD):
        return self.ask('POST', '/api/sign-in', {'password': password})

    def cookie(self):
        return self.sign_in().headers['Set-Cookie'].split(';')[0]

    def test_a_stranger_sees_only_the_sign_in_page(self):
        self.assertIn(b'id="sign-in"', self.ask('GET', '/').body)
        (paths.CACHE / 'song.mp4').write_bytes(b'0123456789')
        for path in ('/api/board', '/media/reel/song.mp4', '/media/music/at-rest.mp3'):
            self.assertEqual(self.ask('GET', path).status, 401, path)
        for path in ('pause', 'hold', 'move', 'caption', 'post', 'test', 'sync', 'password', 'sign-out'):
            self.assertEqual(self.ask('POST', f'/api/{path}', {}).status, 401, path)
        self.assertEqual(self.ask('GET', '/api/board', cookie='__Host-studio=9999999999.x.y').status, 401)

    def test_the_password_opens_it_and_the_cookie_is_safe(self):
        reply = self.sign_in()
        for word in ('__Host-studio=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'):
            self.assertIn(word, reply.headers['Set-Cookie'])
        seen = self.ask('GET', '/api/board', cookie=self.cookie())
        self.assertEqual((seen.status, len(json.loads(seen.body)['reels'])), (200, len(POSTS)))
        self.assertTrue(seen.headers['Cache-Control'].startswith('private'))

    def test_guessing_is_stopped_for_one_visitor_only(self):
        ask = lambda password, address: self.ask('POST', '/api/sign-in', {'password': password}, **{'CF-Connecting-IP': address})
        for i in range(auth.TRIES):
            self.assertIn('wrong', json.loads(ask('wrong', f'2001:db8:1:2::{i}').body)['error'])
        self.assertIn('Too many', json.loads(ask(PASSWORD, '2001:db8:1:2::99').body)['error'])
        self.assertEqual(ask(PASSWORD, '2001:db8:1:3::1').status, 200)

    def test_bytes_left_behind_by_a_stranger_never_become_a_request(self):
        """The tunnel shares connections, so the owner's cookie could land on a request that a stranger began."""
        hidden = f'POST /api/pause HTTP/1.1\r\nHost: {paths.HOST}\r\nOrigin: https://{paths.HOST}\r\nContent-Type: application/json\r\nContent-Length: 15\r\nX-Pad: '
        owner = f'GET /api/board HTTP/1.1\r\nHost: {paths.HOST}\r\nCookie: {self.cookie()}\r\n\r\n{{"paused":true}}'
        for method, extra in (('GET', f'Content-Length: {len(hidden)}'), ('HEAD', f'Content-Length: {len(hidden)}'), ('POST', f'Content-Length: {len(hidden)}'),
                              ('GET', 'Transfer-Encoding: chunked'), ('PUT', f'Content-Length: {len(hidden)}')):
            with self.subTest(f'{method} {extra}'), socket.socket(socket.AF_UNIX) as line:
                line.settimeout(5)
                line.connect(str(ROOM / 's.sock'))
                line.sendall(f'{method} /robots.txt HTTP/1.1\r\nHost: {paths.HOST}\r\n{extra}\r\n\r\n{hidden}{owner}'.encode())
                said = b''
                with contextlib.suppress(ConnectionResetError):
                    while block := line.recv(65536):
                        said += block
                self.assertEqual(said.count(b'HTTP/1.1 '), 1)
                self.assertFalse(changes.load()['paused'])

    def test_a_strange_cookie_of_a_sibling_site_does_not_sign_the_owner_out(self):
        for strange in ('x={"a":1}', 'x=a b', 'foo', '@=1', '__Host-studio=wrong'):
            self.assertEqual(self.ask('GET', '/api/board', cookie=f'{strange}; {self.cookie()}').status, 200, strange)

    def test_other_sites_cannot_send_changes(self):
        cookie = self.cookie()
        for headers in ({'Origin': 'https://t3.campusloop.space'}, {'Origin': None}, {'Content-Type': 'text/plain'}):
            self.assertEqual(self.ask('POST', '/api/pause', {'paused': True}, cookie=cookie, **headers).status, 403, headers)
        self.assertEqual(self.ask('GET', '/', Host='evil.example').status, 421)
        self.assertFalse(changes.load()['paused'])
        self.assertEqual(self.ask('POST', '/api/pause', {'paused': True}, cookie=cookie).status, 200)
        self.assertTrue(changes.load()['paused'])

    def test_a_refusal_says_why(self):
        reply = self.ask('POST', '/api/hold', {'reel': 'out', 'hold': True}, cookie=self.cookie())
        self.assertEqual((reply.status, json.loads(reply.body)['error']), (409, 'This reel is already on Instagram.'))

    def test_signing_out_everywhere_and_a_new_password_end_old_sessions(self):
        old = self.cookie()
        self.ask('POST', '/api/sign-out', {'everywhere': True}, cookie=old)
        self.assertEqual(self.ask('GET', '/api/board', cookie=old).status, 401)
        old = self.cookie()
        self.assertEqual(self.ask('POST', '/api/password', {'old': PASSWORD, 'new': 'short'}, cookie=old).status, 409)
        self.assertEqual(self.ask('POST', '/api/password', {'old': PASSWORD, 'new': 'another long password'}, cookie=old).status, 200)
        self.assertEqual(self.ask('GET', '/api/board', cookie=old).status, 401)
        self.assertEqual(self.sign_in('another long password').status, 200)

    def test_an_old_session_ends(self):
        with mock.patch.object(auth, 'DAYS', -1):
            old = auth.new_session()
        self.assertFalse(auth.signed_in(old))

    def test_parts_of_a_video(self):
        (paths.CACHE / 'song.mp4').write_bytes(b'0123456789')
        cookie = self.cookie()
        for asked, status, body in ((None, 200, b'0123456789'), ('bytes=0-', 206, b'0123456789'), ('bytes=2-4', 206, b'234'), ('bytes=-3', 206, b'789'), ('bytes=20-', 416, b'')):
            reply = self.ask('GET', '/media/reel/song.mp4', cookie=cookie, Range=asked)
            self.assertEqual((reply.status, reply.body), (status, body), asked)

    def send_part(self, name, offset, body, **headers):
        line = Unix('studio')
        self.addCleanup(line.close)
        line.request('POST', f'/api/part/{name}/{offset}', body, {'Host': paths.HOST, 'Origin': f'https://{paths.HOST}', 'Content-Type': 'application/octet-stream', **headers})
        reply = line.getresponse()
        reply.body = reply.read()
        return reply

    def test_an_upload_through_the_page(self):
        cookie = self.cookie()
        name = json.loads(self.ask('POST', '/api/upload', {'name': 'viral song.mp3', 'size': 6}, cookie=cookie).body)['id']
        self.assertEqual(self.send_part(name, 0, b'abc').status, 401)
        self.assertEqual(self.send_part(name, 0, b'abc', Cookie=cookie, Origin='https://t3.campusloop.space').status, 403)
        self.assertEqual(self.send_part(name, 0, b'abc', Cookie=cookie, **{'Content-Type': 'text/plain'}).status, 403)
        with mock.patch.object(uploads, 'PART', 2):
            self.assertEqual(self.send_part(name, 0, b'abc', Cookie=cookie).status, 413)
        self.assertEqual(json.loads(self.send_part(name, 0, b'abc', Cookie=cookie).body), {'have': 3})
        self.assertEqual(json.loads(self.send_part(name, 3, b'def', Cookie=cookie).body), {'have': 6})
        self.ask('POST', '/api/upload-note', {'id': name, 'note': 'for the hostel reel'}, cookie=cookie)
        shown = json.loads(self.ask('GET', '/api/board', cookie=cookie).body)['uploads']
        self.assertEqual([(u['id'], u['done'], u['note']) for u in shown], [(name, True, 'for the hostel reel')])
        reply = self.ask('GET', f'/media/upload/{name}', cookie=cookie, Range='bytes=2-3')
        self.assertEqual((reply.status, reply.body, reply.headers['Content-Type']), (206, b'cd', 'audio/mpeg'))
        self.assertEqual(self.ask('GET', f'/media/upload/{name}').status, 401)
        self.assertIn('viral%20song.mp3', self.ask('GET', f'/media/upload/{name}/download', cookie=cookie).headers['Content-Disposition'])
        self.assertEqual(self.ask('POST', '/api/upload-remove', {'id': name}, cookie=cookie).status, 200)
        self.assertEqual(self.ask('GET', f'/media/upload/{name}', cookie=cookie).status, 409)

    def test_an_uploaded_page_never_runs_here(self):
        cookie = self.cookie()
        for file in ('page.html', 'drawing.svg', 'code.js', 'noending'):
            name = json.loads(self.ask('POST', '/api/upload', {'name': file, 'size': 3}, cookie=cookie).body)['id']
            self.send_part(name, 0, b'<b>', Cookie=cookie)
            reply = self.ask('GET', f'/media/upload/{name}', cookie=cookie)
            self.assertEqual((reply.status, reply.headers['Content-Type']), (200, 'application/octet-stream'), file)
            self.assertTrue(reply.headers['Content-Disposition'].startswith('attachment'), file)

    def test_no_way_out_of_the_folders(self):
        cookie = self.cookie()
        for path in ('/media/reel/../sign-in.json', '/media/reel/..%2fx.mp4', '/static/../auth.py', '/static/pages/../../auth.py', '/media/music/../library.mp3'):
            self.assertEqual(self.ask('GET', path, cookie=cookie).status, 404, path)


if __name__ == '__main__':
    unittest.main()
