"""One password, kept as a hash. A signed cookie remembers the browser for 30 days."""
import base64
import hashlib
import hmac
import ipaddress
import json
import secrets
import threading
import time

import paths

DAYS = 30
SHORTEST, LONGEST = 12, 200
TRIES, WINDOW = 5, 15 * 60  # wrong passwords from one address before it has to wait
QUEUE = 5  # seconds a sign-in waits for the ones before it
COST = {'n': 2 ** 15, 'r': 8, 'p': 1, 'maxmem': 64 * 1024 * 1024}
FILE = paths.CONFIG / 'sign-in.json'
WAIT = 'Too many wrong passwords. Try again in 15 minutes.'

_wrong = {}
_one_at_a_time = threading.Lock()  # a hash costs 32 MB and some time, so guesses queue up


class Refused(Exception):
    """The reason is shown to the person."""


def _hash(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, dklen=32, **COST)


def _read():
    return json.loads(FILE.read_text(encoding='utf-8'))


def set_password(password):
    """Saves a new password and signs every browser out."""
    if not SHORTEST <= len(password) <= LONGEST:
        raise Refused(f'Use {SHORTEST} to {LONGEST} characters.')
    salt = secrets.token_bytes(16)
    paths.write(FILE, json.dumps({'salt': salt.hex(), 'hash': _hash(password, salt).hex(), 'secret': secrets.token_hex(32)}))


def sign_out_everywhere():
    paths.write(FILE, json.dumps({**_read(), 'secret': secrets.token_hex(32)}))


def _visitor(address):
    """One home or phone has a whole /64 of IPv6 addresses, so those count as one."""
    try:
        found = ipaddress.ip_address(address)
    except ValueError:
        return 'unknown'
    return str(ipaddress.ip_network((found, 64), strict=False)) if found.version == 6 else str(found)


def _recent(address, now):
    for known in [a for a, times in list(_wrong.items()) if now - times[-1] > WINDOW]:
        _wrong.pop(known, None)
    return [t for t in _wrong.get(address, []) if now - t < WINDOW]


def check(password, address):
    """Raises Refused unless the password is right."""
    address = _visitor(address)
    if len(_recent(address, time.time())) >= TRIES:
        raise Refused(WAIT)
    if not _one_at_a_time.acquire(timeout=QUEUE):
        raise Refused('Too many people are signing in. Try again in a moment.')
    try:
        now = time.time()
        times = _recent(address, now)
        if len(times) >= TRIES:
            raise Refused(WAIT)
        saved = _read()
        if not hmac.compare_digest(_hash(password[:LONGEST], bytes.fromhex(saved['salt'])).hex(), saved['hash']):
            _wrong[address] = [*times, now]
            raise Refused('That password is wrong.')
        _wrong.pop(address, None)
    finally:
        _one_at_a_time.release()


def _sign(text):
    return base64.urlsafe_b64encode(hmac.digest(bytes.fromhex(_read()['secret']), text.encode(), 'sha256')).decode().rstrip('=')


def new_session():
    text = f'{int(time.time()) + DAYS * 86400}.{secrets.token_urlsafe(12)}'
    return f'{text}.{_sign(text)}'


def signed_in(session):
    text, _, signature = (session or '').rpartition('.')
    if not text or not hmac.compare_digest(_sign(text).encode(), signature.encode()):
        return False
    return int(text.split('.')[0]) > time.time()
