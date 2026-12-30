"""Files the owner uploads: reference videos, songs, anything. Each gets a short ID, so that a chat can name it.

usage: python studio/uploads.py                     every upload, newest first
       python studio/uploads.py V-7K3Q              where that file is, and its note
       python studio/uploads.py --add FILE [NOTE]   gives a file on this computer an ID

An upload is a folder named after its ID, outside the repo. It arrives in parts, because Cloudflare refuses requests above 100 MB.
"""
import json
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from collections import defaultdict
from pathlib import Path

import paths

PART = 4 * 1024 * 1024
LARGEST, ALL_TOGETHER, KEEP_FREE = 3 * 1024 ** 3, 60 * 1024 ** 3, 20 * 1024 ** 3
UNFINISHED = 2 * 24 * 60 * 60  # seconds until an upload that stopped is thrown away
NOTE = 2000
LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'  # without 0, 1, I, L and O, which are easy to misread
ID = re.compile(rf'[VMPF]-[{LETTERS}]{{4}}')
# What a browser may show in the page. Everything else is only sent as a download, because an HTML or SVG file could run scripts here.
KINDS = {
    'V': {'mp4': 'video/mp4', 'm4v': 'video/mp4', 'mov': 'video/quicktime', 'webm': 'video/webm', 'mkv': 'video/x-matroska', '3gp': 'video/3gpp'},
    'M': {'mp3': 'audio/mpeg', 'm4a': 'audio/mp4', 'aac': 'audio/aac', 'wav': 'audio/wav', 'ogg': 'audio/ogg', 'opus': 'audio/ogg', 'flac': 'audio/flac'},
    'P': {'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp', 'gif': 'image/gif'}}
_locks = defaultdict(threading.Lock)


class Refused(Exception):
    """The reason is shown to the person."""


def _folder(name):
    if not ID.fullmatch(str(name)) or not (paths.UPLOADS / name / 'info.json').exists():
        raise Refused(f'There is no upload with the ID {str(name)[:20]}.')
    return paths.UPLOADS / name


def read(name):
    return json.loads((_folder(name) / 'info.json').read_text(encoding='utf-8'))


def _save(info):
    paths.write(paths.UPLOADS / info['id'] / 'info.json', json.dumps(info, ensure_ascii=False, indent=1))
    return info


def file_of(info):
    return paths.UPLOADS / info['id'] / f"{info['id']}{'.' + info['ending'] if info['ending'] else ''}"


def kind_of(info):
    """The content type to show it with, or None if it may only be downloaded."""
    return KINDS.get(info['id'][0], {}).get(info['ending'])


def everything():
    """Every upload, newest first."""
    found = []
    for file in paths.UPLOADS.glob('*/info.json'):
        try:
            found.append(json.loads(file.read_text(encoding='utf-8')))
        except (OSError, ValueError):
            print('an upload cannot be read:', file.parent.name, flush=True)
    return sorted(found, key=lambda i: i['at'], reverse=True)


def _tidy():
    for info in everything():
        if not info['done'] and time.time() - info['at'] > UNFINISHED:
            shutil.rmtree(paths.UPLOADS / info['id'], ignore_errors=True)


def start(name, size, note=''):
    """Makes a place for a file and gives it an ID."""
    name = re.sub(r'[\x00-\x1f\x7f]', '', str(name)).replace('\\', '/').rpartition('/')[2].strip()[:160]
    if not name:
        raise Refused('That file has no name.')
    if not isinstance(size, int) or isinstance(size, bool) or size < 1:
        raise Refused('That file is empty.')
    if size > LARGEST:
        raise Refused('That file is larger than 3 GB.')
    paths.UPLOADS.mkdir(parents=True, exist_ok=True, mode=0o700)
    _tidy()
    if sum(i['size'] for i in everything()) + size > ALL_TOGETHER or shutil.disk_usage(paths.UPLOADS).free - size < KEEP_FREE:
        raise Refused('There is no room left for uploads. Delete some first.')
    ending = Path(name).suffix[1:].lower()
    ending = ending if re.fullmatch(r'[a-z0-9]{1,8}', ending) else ''
    kind = next((letter for letter, endings in KINDS.items() if ending in endings), 'F')
    while True:
        made = f"{kind}-{''.join(secrets.choice(LETTERS) for _ in range(4))}"
        try:
            (paths.UPLOADS / made).mkdir(mode=0o700)
            break
        except FileExistsError:
            continue
    return _save({'id': made, 'name': name, 'ending': ending, 'size': size, 'at': round(time.time(), 3), 'done': False, 'note': str(note)[:NOTE], 'seconds': None, 'picture': False})


def part(name, offset, source, length):
    """Writes one part. A part that is sent again replaces the first try. Returns how many bytes are there."""
    with _locks[name]:
        info = read(name)
        if info['done']:
            return info['size']
        target = paths.UPLOADS / name / 'arriving'
        have = target.stat().st_size if target.exists() else 0
        if offset > have:
            raise Refused('A part of this file is missing. Upload it again.')
        if offset + length > info['size']:
            raise Refused('The file is larger than it said. Upload it again.')
        with target.open('r+b' if target.exists() else 'wb') as file:
            file.truncate(offset)
            file.seek(offset)
            left = length
            while left and (block := source.read(min(256 * 1024, left))):
                file.write(block)
                left -= len(block)
        if left:
            raise ConnectionResetError('the part stopped in the middle')
        if offset + length == info['size']:
            target.replace(file_of(info))
            _save({**info, 'done': True, **_look(info)})
        return offset + length


def _look(info):
    """Its length, and a picture of a video. A file that ffmpeg cannot read is kept all the same."""
    if info['id'][0] not in 'VM':
        return {}
    file, picture = file_of(info), paths.UPLOADS / info['id'] / 'picture.jpg'

    def run(*command):
        return subprocess.run(command, check=True, timeout=60, capture_output=True, text=True, stdin=subprocess.DEVNULL).stdout

    try:
        seconds = round(float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(file))), 1)
        if info['id'][0] == 'V':
            run('ffmpeg', '-v', 'error', '-y', '-ss', str(min(1.0, seconds / 3)), '-i', str(file), '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', str(picture))
    except (OSError, ValueError, subprocess.SubprocessError) as problem:
        print('an upload cannot be looked into:', info['id'], problem, flush=True)
        return {}
    return {'seconds': seconds, 'picture': picture.exists()}


def set_note(name, text):
    with _locks[name]:
        if not isinstance(text, str) or len(text) > NOTE:
            raise Refused(f'A note has {NOTE} characters at most.')
        _save({**read(name), 'note': text.strip()})


def remove(name):
    with _locks[name]:
        shutil.rmtree(_folder(name))


def add(file, note=''):
    """Copies a file on this computer into the uploads."""
    info = start(file.name, file.stat().st_size, note)
    with file.open('rb') as source:
        part(info['id'], 0, source, info['size'])
    return read(info['id'])


def _line(info):
    facts = [info['id'], info['name'], f"{info['size'] / 1e6:.1f} MB", f"{info['seconds']} s" if info['seconds'] else '', '' if info['done'] else 'NOT FINISHED']
    return '  '.join(f for f in facts if f) + f'\n  {file_of(info)}' + (f"\n  note: {info['note']}" if info['note'] else '')


def main(given):
    if given[:1] == ['--add']:
        return print(_line(add(Path(given[1]), ' '.join(given[2:]))))
    for info in [read(name.upper()) for name in given] or everything():
        print(_line(info))


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except Refused as reason:
        sys.exit(str(reason))
