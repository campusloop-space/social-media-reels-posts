"""Runs the studio: the web server, its Cloudflare tunnel, the Instagram sync and the previews.

    run.py                  run until stopped; ends at once if it already runs, so cron can call it every few minutes
    run.py --restart        stop the running one first (after a change to the code)
    run.py --new-password   make a new password, print where it was written, and sign everyone out
"""
import argparse
import ctypes
import fcntl
import json
import os
import secrets
import signal
import subprocess
import sys
import threading
import time
from pathlib import Path

import paths
import auth
import board
import instagram
import previews
import server

LOCK = paths.CONFIG / 'run.lock'
SOCKET = paths.CONFIG / 'studio.sock'
CREDENTIALS = paths.CONFIG / 'tunnel.json'
HANDOVER = Path(os.environ.get('STUDIO_HANDOVER', paths.PROJECT.parent.parent / 'STUDIO-PASSWORD.txt'))  # beside the repo, never in it
CLOUDFLARED = os.environ.get('CLOUDFLARED', str(Path.home() / '.local/bin/cloudflared'))
DIE_WITH_PARENT = 1  # PR_SET_PDEATHSIG


def new_password():
    password = secrets.token_urlsafe(15)
    auth.set_password(password)
    paths.write(HANDOVER, f'https://{paths.HOST}\nPassword: {password}\n\n'
                          'Save it in your password manager, then delete this file. The studio keeps only a hash.\n')
    print('The new password is in', HANDOVER)


def only_one():
    """The locked file with this process's number in it, or None if the studio already runs."""
    lock = open(LOCK, 'r+' if LOCK.exists() else 'w+')
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        return None
    lock.write(f'{os.getpid():<12}')
    lock.flush()
    return lock


def stop_running():
    lock = only_one()
    if lock:
        return lock
    os.kill(int(LOCK.read_text()), signal.SIGTERM)
    for _ in range(100):
        time.sleep(0.2)
        if lock := only_one():
            return lock
    raise SystemExit('The running studio did not stop.')


def tunnel():
    settings = paths.CONFIG / 'tunnel.yml'
    # JSON is valid YAML. The service is a socket file, because other users of this computer could take over a port.
    paths.write(settings, json.dumps({
        'tunnel': json.loads(CREDENTIALS.read_text())['TunnelID'], 'credentials-file': str(CREDENTIALS), 'protocol': 'http2',
        'no-autoupdate': True, 'loglevel': 'warn', 'grace-period': '5s',
        'ingress': [{'hostname': paths.HOST, 'service': f'unix:{SOCKET}'}, {'service': 'http_status:404'}]}, indent=1))
    with (paths.STATE / 'studio-tunnel.log').open('w') as log:
        return subprocess.Popen([CLOUDFLARED, 'tunnel', '--config', str(settings), 'run'], stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                                preexec_fn=lambda: ctypes.CDLL(None).prctl(DIE_WITH_PARENT, signal.SIGTERM))


def next_ones_first():
    plan = board.Plan()
    return sorted((p for p in plan.posts if not p.get('making')), key=lambda p: (plan.status(p) == 'posted', p['at']))


def serve():
    os.umask(0o077)  # the socket and the saved numbers are for this user only
    SOCKET.unlink(missing_ok=True)
    sync = instagram.Sync()
    web = server.Studio(SOCKET, sync)
    connection = tunnel()  # before the threads: starting a program from a process with threads can hang
    for work in (web.serve_forever, sync.forever, lambda: previews.forever(next_ones_first)):
        threading.Thread(target=work, daemon=True).start()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    print(time.strftime('%F %T'), f'https://{paths.HOST} is open', flush=True)
    try:
        connection.wait()
        print('the tunnel stopped, see studio-tunnel.log', flush=True)
    finally:
        connection.terminate()
        SOCKET.unlink(missing_ok=True)
        os._exit(0)  # without waiting for previews in the making; the next start makes them again


def main():
    options = argparse.ArgumentParser()
    options.add_argument('--restart', action='store_true')
    options.add_argument('--new-password', action='store_true')
    options = options.parse_args()
    os.environ['PATH'] = f"{Path.home() / '.local/bin'}:{os.environ.get('PATH', '/usr/bin:/bin')}"  # cron leaves out the folder with ffmpeg
    paths.CONFIG.mkdir(parents=True, exist_ok=True, mode=0o700)
    paths.STATE.mkdir(parents=True, exist_ok=True)
    if options.new_password:
        return new_password()
    lock = stop_running() if options.restart else only_one()
    if lock:
        if not auth.FILE.exists():
            new_password()
        serve()


if __name__ == '__main__':
    main()
