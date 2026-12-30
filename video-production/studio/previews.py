"""Small copies of the finished reels, so that they start at once on a phone.

GitHub sends release files as downloads, which iPhones do not play inside a page, and the finished files are about 36 MB each.
"""
import json
import os
import subprocess
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPException

import paths

AT_ONCE = 3
REST = 300  # seconds between two rounds, so that a reel that was just finished gets its preview soon
LOOK_AGAIN = 6 * 60 * 60  # a reel can be rendered again and uploaded under the same name
SMALL_VIDEO = ['-vf', 'scale=540:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-threads', '2',
               '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', '-f', 'mp4']
SMALL_COVER = ['-vf', 'scale=360:-2', '-q:v', '4', '-frames:v', '1', '-f', 'mjpeg']


def ready(reel):
    """{version, seconds} of the saved preview, or an empty dict."""
    try:
        return json.loads((paths.CACHE / f'{reel}.json').read_text())
    except (OSError, ValueError):
        return {}


def _seconds(file):
    asked = ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(file)]
    return round(float(subprocess.run(asked, check=True, timeout=60, capture_output=True, text=True).stdout), 1)


def _mark(url):
    """What changes when the file is replaced: its size and date."""
    with urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=30) as reply:
        return f"{reply.headers.get('content-length')} {reply.headers.get('last-modified') or reply.headers.get('etag')}"


def _shrink(url, target, how):
    # The process number keeps an encode that a restart left behind away from the new one.
    big, small = (target.with_name(f'{target.name}.{os.getpid()}.{kind}') for kind in ('big', 'part'))
    try:
        with urllib.request.urlopen(url, timeout=60) as reply, big.open('wb') as file:
            while block := reply.read(1 << 20):
                file.write(block)
        subprocess.run(['nice', '-n', '15', 'ffmpeg', '-v', 'error', '-y', '-i', str(big), *how, str(small)], check=True, timeout=300, stdin=subprocess.DEVNULL)
        os.replace(small, target)
    finally:
        big.unlink(missing_ok=True)
        small.unlink(missing_ok=True)


def make(item):
    """Makes the preview of one reel if it is missing or its file was replaced. Returns the problem, or None."""
    note = paths.CACHE / f"{item['reel']}.json"
    try:
        mark = _mark(item['video'])
        if ready(item['reel']).get('mark') == mark:
            return None
        _shrink(item['cover'], paths.CACHE / f"{item['reel']}.jpg", SMALL_COVER)
        video = paths.CACHE / f"{item['reel']}.mp4"
        _shrink(item['video'], video, SMALL_VIDEO)
        paths.write(note, json.dumps({'mark': mark, 'version': int(time.time()), 'seconds': _seconds(video)}))
    except (OSError, ValueError, HTTPException, subprocess.SubprocessError) as error:
        return f"{item['reel']}: {error}"


def due(items, all_again):
    """Every reel is looked at again now and then. In between, only those without a preview."""
    return items if all_again else [i for i in items if not ready(i['reel'])]


def forever(plan):
    """`plan` gives the finished reels, the next ones to go out first."""
    paths.CACHE.mkdir(parents=True, exist_ok=True, mode=0o700)
    for left in [*paths.CACHE.glob('*.big'), *paths.CACHE.glob('*.part')]:
        left.unlink(missing_ok=True)
    looked = float('-inf')
    while True:
        all_again = time.monotonic() - looked > LOOK_AGAIN
        try:
            with ThreadPoolExecutor(AT_ONCE) as pool:
                problems = [p for p in pool.map(make, due(plan(), all_again)) if p]
        except Exception as fault:  # this thread has nobody above it, so it must outlive any fault
            problems = [repr(fault)]
        for problem in problems:
            print('no preview:', problem, flush=True)
        if all_again and not problems:
            looked = time.monotonic()
        time.sleep(REST)
