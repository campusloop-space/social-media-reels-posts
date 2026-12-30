"""The studio's web server. It listens on a private socket file, and only the Cloudflare tunnel talks to it.

Everything but the sign-in page and its files needs the session cookie. Every change also needs this site's own Origin.
Each answer closes its connection. The tunnel shares connections between visitors, so bytes that a stranger leaves behind on an
open one would become the start of the owner's next request.
"""
import gzip
import json
import mimetypes
import re
import socketserver
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler
from urllib.parse import quote, urlsplit

import auth
import board
import desk
import making
import paths
import shows
import uploads

COOKIE = '__Host-studio'  # the prefix stops the other campusloop.space sites from setting it
BODY = 32 * 1024
CHUNK = 256 * 1024
NAME = making.NAME.pattern
RANGE = re.compile(r'bytes=(\d*)-(\d*)')
HEADERS = {
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; connect-src 'self'; "
                               "font-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow',
    'Strict-Transport-Security': 'max-age=31536000', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin'}
# Without "private", Cloudflare would keep signed-in files and hand them to anyone.
FRESH, KEPT = 'private, no-cache', 'private, max-age=604800, immutable'


class Studio(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
    daemon_threads = True
    request_queue_size = 64

    def __init__(self, socket_file, sync):
        self.sync, self.poster = sync, desk.Poster(after=sync.ask)
        super().__init__(str(socket_file), Handler)

    def handle_error(self, request, client_address):
        pass  # a visitor who closes the page; real faults are answered and printed in Handler


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    server_version, sys_version = 'studio', ''
    timeout = 75

    def log_message(self, *_):
        pass

    # --- answers

    def answer(self, body, kind, status=200, cache=FRESH, **headers):
        body = body if isinstance(body, bytes) else body.encode()
        if len(body) > 1400 and 'gzip' in self.headers.get('Accept-Encoding', ''):
            body, headers = gzip.compress(body, 5), {**headers, 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding'}
        self.head(status, {'Content-Type': kind, 'Content-Length': len(body), 'Cache-Control': cache, **headers})
        if self.command != 'HEAD':
            self.wfile.write(body)

    def head(self, status, headers):
        self.send_response(status)
        for name, value in {**HEADERS, **headers, 'Connection': 'close'}.items():
            self.send_header(name.replace('_', '-'), str(value))
        self.end_headers()

    def tell(self, data, status=200, **headers):
        self.answer(json.dumps(data, ensure_ascii=False), 'application/json; charset=utf-8', status, **headers)

    def refuse(self, text, status):
        self.tell({'error': text}, status)

    def file(self, path, cache=FRESH, kind=None, **more):
        """A file, or the asked part of it, so that videos can be skipped through."""
        try:
            size = path.stat().st_size
            source = path.open('rb')
        except OSError:
            return self.refuse('There is no such file.', 404)
        with source:
            kind = kind or mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
            first, last = part(self.headers.get('Range'), size)
            if first is None:
                return self.head(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE, {'Content-Range': f'bytes */{size}', 'Content-Length': 0})
            whole = 'Range' not in self.headers
            self.head(200 if whole else 206, {
                'Content-Type': kind, 'Content-Length': last - first + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': cache, **more,
                **({} if whole else {'Content-Range': f'bytes {first}-{last}/{size}'})})
            if self.command == 'HEAD':
                return
            source.seek(first)
            left = last - first + 1
            while left and (block := source.read(min(CHUNK, left))):
                self.wfile.write(block)
                left -= len(block)

    # --- who is asking

    def signed_in(self):
        # Read by hand: Python's own parser drops every cookie when a sibling site has set one that it cannot read.
        pairs = (c.strip().partition('=') for c in '; '.join(self.headers.get_all('Cookie', [])).split(';'))
        return any(name == COOKIE and auth.signed_in(value) for name, _, value in pairs)

    def cookie(self, value, seconds):
        return f'{COOKIE}={value}; Path=/; Max-Age={seconds}; HttpOnly; Secure; SameSite=Strict'

    # --- pages and files

    def do_GET(self):
        self.guarded(self.get)

    do_HEAD = do_GET

    def do_POST(self):
        self.guarded(self.post)

    def guarded(self, work):
        try:
            if self.headers.get('Host') != paths.HOST:
                return self.refuse('This address is not served here.', 421)
            if 'Transfer-Encoding' in self.headers:
                return self.refuse('Send the length of the request.', 411)
            work()
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            self.close_connection = True
        except (desk.Refused, auth.Refused, uploads.Refused) as reason:
            self.refuse(str(reason), 409)
        except Exception as fault:  # the last stop: the visitor gets a plain answer, the log gets the reason
            print('fault:', self.command, urlsplit(self.path).path, repr(fault), flush=True)
            self.refuse('Something went wrong in the studio. The reason is in its log.', 500)

    def get(self):
        path = urlsplit(self.path).path
        if found := re.fullmatch(r'/static/((?:[a-z]+/)?[a-z0-9-]+\.(?:css|js|woff2|png|webmanifest))', path):
            return self.file(paths.WEB / found[1], KEPT if path.endswith('woff2') else FRESH)
        if path == '/robots.txt':
            return self.answer('User-agent: *\nDisallow: /\n', 'text/plain')
        if not self.signed_in():
            return self.file(paths.WEB / 'sign-in.html') if path == '/' else self.refuse('Sign in first.', 401)
        if path == '/':
            return self.file(paths.WEB / 'index.html')
        if path == '/api/board':
            return self.tell(board.show(self.server.sync, self.server.poster.job))
        if path == '/api/playbook':
            return self.tell({'text': paths.PLAYBOOK.read_text(encoding='utf-8')}) if paths.PLAYBOOK.exists() else self.refuse('The playbook is not written yet.', 404)
        if found := re.fullmatch(rf'/api/script/({NAME})', path):
            script = shows.script(found[1])
            return self.tell(script) if script else self.refuse('This reel has no script here.', 404)
        if (found := re.fullmatch(rf'/media/(still|sheet|draft)/({NAME})\.(jpg|mp4)', path)) and found[3] == making.ENDINGS[found[1]]:
            file = making.file_of(found[2], found[1])
            return self.file(file, KEPT) if file else self.refuse('There is no such file.', 404)
        if found := re.fullmatch(rf'/media/reel/({NAME}\.(?:mp4|jpg))', path):
            return self.file(paths.CACHE / found[1], KEPT)
        if found := re.fullmatch(rf'/media/music/({NAME})\.mp3', path):
            track = board.track_file(found[1])
            return self.file(track, KEPT) if track else self.refuse('There is no such track.', 404)
        if found := re.fullmatch(r'/media/upload/([A-Z0-9-]{6})(/picture|/download)?', path):
            return self.upload(uploads.read(found[1]), found[2])
        self.refuse('There is no such page.', 404)

    def upload(self, info, wanted):
        file, kind = uploads.file_of(info), uploads.kind_of(info)
        if wanted == '/picture':
            return self.file(file.with_name('picture.jpg'), KEPT)
        if kind and not wanted:
            return self.file(file, KEPT, kind)
        self.file(file, FRESH, 'application/octet-stream', **{'Content-Disposition': f"attachment; filename*=UTF-8''{quote(info['name'], safe='')}"})

    # --- changes

    def post(self):
        path, size = urlsplit(self.path).path, self.headers.get('Content-Length', '')
        part_of = re.fullmatch(r'/api/part/([A-Z0-9-]{6})/(\d{1,12})', path)
        if self.headers.get('Origin') != f'https://{paths.HOST}' or self.headers.get_content_type() != ('application/octet-stream' if part_of else 'application/json'):
            return self.refuse('This request did not come from the studio.', 403)
        if part_of:
            return self.part(part_of[1], int(part_of[2]), size)
        if not size.isdigit() or int(size) > BODY:
            return self.refuse('That is too much text.', 413)
        try:
            asked = json.loads(self.rfile.read(int(size)) or b'{}')
        except ValueError:
            asked = None
        if not isinstance(asked, dict):
            return self.refuse('That request cannot be read.', 400)
        if path == '/api/sign-in':
            auth.check(str(asked.get('password', '')), self.headers.get('CF-Connecting-IP', ''))
            return self.tell({'done': True}, Set_Cookie=self.cookie(auth.new_session(), auth.DAYS * 86400))
        if not self.signed_in():
            return self.refuse('Sign in first.', 401)
        self.change(path, asked)

    def part(self, name, offset, size):
        """One part of a file on its way into the uploads."""
        if not self.signed_in():
            return self.refuse('Sign in first.', 401)
        if not size.isdigit() or not 0 < int(size) <= uploads.PART:
            return self.refuse('That part is too large.', 413)
        self.tell({'have': uploads.part(name, offset, self.rfile, int(size))})

    def change(self, path, asked):
        reel, done = str(asked.get('reel', '')), {'done': True}
        if path == '/api/sign-out':
            if asked.get('everywhere'):
                auth.sign_out_everywhere()
            return self.tell(done, Set_Cookie=self.cookie('', 0))
        if path == '/api/password':
            auth.check(str(asked.get('old', '')), self.headers.get('CF-Connecting-IP', ''))
            auth.set_password(str(asked.get('new', '')))
            return self.tell(done, Set_Cookie=self.cookie(auth.new_session(), auth.DAYS * 86400))
        if path == '/api/pause':
            desk.set_paused(asked.get('paused') is True)
        elif path == '/api/hold':
            desk.set_hold(reel, asked.get('hold') is True)
        elif path == '/api/move':
            done = {'done': True, 'swapped': desk.move(reel, asked.get('at'))}
        elif path == '/api/caption':
            desk.set_caption(reel, asked.get('caption'))
        elif path == '/api/post':
            self.server.poster.post(reel)
        elif path == '/api/test':
            self.server.poster.test()
        elif path == '/api/sync':
            self.server.sync.ask()
        elif path == '/api/upload':
            done = {'id': uploads.start(asked.get('name', ''), asked.get('size'))['id'], 'part': uploads.PART}
        elif path == '/api/upload-note':
            uploads.set_note(str(asked.get('id', '')), asked.get('note'))
        elif path == '/api/upload-remove':
            uploads.remove(str(asked.get('id', '')))
        else:
            return self.refuse('There is no such action.', 404)
        self.tell(done)


def part(asked, size):
    """(first, last) byte to send, or (None, None) if the file has no such part."""
    found = RANGE.fullmatch(asked or '')
    if not found or found.groups() == ('', ''):
        return 0, size - 1
    if not found[1]:
        return max(0, size - int(found[2])), size - 1
    first, last = int(found[1]), min(int(found[2] or size - 1), size - 1)
    return (first, last) if first <= last else (None, None)
