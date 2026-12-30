"""Lay recorded music under a story instead of the composed score.

usage: python track.py <script.json> <out.wav>

`track: sneaky-snitch heartbreaking@9` in the story header plays the first track from the start and changes to the
second one at shot 9. Titles, sources and licences are in music/library.json. The files are downloaded from the music-01
release into music/tracks when they are needed. A track marked "private" there has a licence that does not allow passing
it on: it only exists in music/private on the machine of whoever has it, and the script exits with 3 where it is absent.
Exits with 4 when the story names no track.
A part that contains a "drop" shot starts the track so that its own strongest rise falls on that shot.
"""
import json
import os
import subprocess
import sys
import urllib.request

import numpy as np
import soundfile as sf

MUSIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "music")
RELEASE = "https://github.com/campusloop-space/social-media-reels-posts/releases/download/music-01/"
SR = 48000
MISSING, NO_TRACK = 3, 4   # exit codes
HOP = 0.02           # seconds per step of the loudness curve
BEFORE, AFTER = 4.0, 8.0   # a drop is loud for AFTER seconds and follows BEFORE quieter seconds
STRETCH = 0.14       # largest tempo change that still sounds natural
LEVEL = 0.12
CARD_LEVEL = 0.25    # the closing card of an episode is almost silent
FADE_IN, FADE_OUT = 0.25, 0.18


def library():
    with open(os.path.join(MUSIC, "library.json"), encoding="utf-8") as f:
        return json.load(f)


def file_of(name):
    """Path of a track, or None if it is not on this machine."""
    paths = (os.path.join(MUSIC, folder, name + ".mp3") for folder in ("tracks", "private"))
    return next((p for p in paths if os.path.exists(p)), None)


def fetch(name):
    """Download a track that may be passed on. It gets its real name only when it is complete."""
    path = os.path.join(MUSIC, "tracks", name + ".mp3")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    urllib.request.urlretrieve(RELEASE + name + ".mp3", path + ".part")
    os.replace(path + ".part", path)


def parts(track, shots, end):
    """[(track, from, until)] for `a b@9`: b takes over when shot 9 starts."""
    out = []
    for item in track.split():
        name, _, shot = item.partition("@")
        if shot and not 1 <= int(shot) <= len(shots):
            sys.exit(f"story error: track {item!r} names a shot that does not exist")
        out.append([name, shots[int(shot) - 1]["at"] if shot else 0.0, end])
    for this, following in zip(out, out[1:]):
        this[2] = following[1]
    if out[0][1] != 0 or any(b <= a for _, a, b in out):
        sys.exit(f"story error: the parts of track {track!r} are not in order")
    return [tuple(p) for p in out]


def loudness(sound):
    step = int(SR * HOP)
    n = len(sound) // step
    return np.sqrt((sound[: n * step].mean(1).reshape(n, step) ** 2).mean(1))


def find_drop(sound, earliest, need):
    """Seconds into the track of its strongest rise that leaves `earliest` before and `need` after it, or None."""
    level = 20 * np.log10(loudness(sound) + 1e-3)
    total = np.concatenate([[0], np.cumsum(level)])
    b, a = int(BEFORE / HOP), int(AFTER / HOP)
    spots = np.arange(max(b, int(earliest / HOP)), len(level) - max(a, int(need / HOP)))
    if not len(spots):
        return None
    rise = (total[spots + a] - total[spots]) / a - (total[spots] - total[spots - b]) / b
    best = spots[int(np.argmax(rise))]
    near = np.arange(max(1, best - 15), min(len(level), best + 15))   # the first hit, not the middle of the rise
    return float(near[int(np.argmax(level[near] - level[near - 1]))] * HOP)


def tempo_ratio(bpm, target):
    """How much faster to play a track so that its beat, or double or half of it, meets the beat of the cuts."""
    ratios = [target / (bpm * k) for k in (0.5, 1, 2)]
    best = min(ratios, key=lambda r: abs(np.log(r)))
    return best if abs(best - 1) <= STRETCH else 1.0


def load(path, ratio=1.0):
    tempo = [] if abs(ratio - 1) < 0.002 else ["-af", f"atempo={ratio:.5f}"]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, *tempo, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def cut(sound, start, secs):
    """`secs` seconds of a track from `start`, at a common level and with short fades."""
    piece = sound[int(start * SR):][: int(secs * SR)].copy()
    level = np.percentile(loudness(piece), 80)
    piece *= LEVEL / max(level, 1e-4)
    for size, side in ((FADE_IN if start > 0.05 else 0.01, 1), (FADE_OUT, -1)):
        k = min(len(piece), int(size * SR))
        piece[::side][:k] *= np.linspace(0, 1, k)[:, None]
    return piece


def lay(script, tracks):
    total = script["duration"]
    out = np.zeros((int(total * SR) + SR, 2))
    for name, begin, until in parts(script["track"], script["shots"], total):
        about, secs = tracks[name], until - begin + FADE_OUT
        ratio = 1.0 if script.get("talk") or not about.get("bpm") else tempo_ratio(about["bpm"], script["bpm"])
        sound = load(file_of(name), ratio)
        drop = next((d - begin for d in script["drops"] if begin + 1.5 < d < until - 2), None)
        rise = (about["drop"] / ratio if "drop" in about else find_drop(sound, drop, secs - drop)) if drop is not None else None
        start = max(0.0, rise - drop) if rise is not None else about.get("start", 0) / ratio
        start = max(0.0, min(start, len(sound) / SR - secs))
        piece = cut(sound, start, secs)
        at = int(begin * SR)
        piece = piece[: len(out) - at]
        out[at:at + len(piece)] += piece
        print(f"{name}: {begin:.1f}-{until:.1f}s from {start:.1f}s of the track, tempo x{ratio:.3f}")
    if "endAt" in script:
        k, at = int(0.3 * SR), int(script["endAt"] * SR)
        out[at:] *= np.concatenate([np.linspace(1, CARD_LEVEL, k), np.full(max(0, len(out) - at - k), CARD_LEVEL)])[: len(out) - at, None]
    return out


def main(script_path, out_path):
    with open(script_path, encoding="utf-8") as f:
        script = json.load(f)
    if not script.get("track"):
        sys.exit(NO_TRACK)
    tracks = library()
    names = [n for n, _, _ in parts(script["track"], script["shots"], script["duration"])]
    unknown = [n for n in names if n not in tracks]
    if unknown:
        sys.exit(f"story error: not in music/library.json: {', '.join(unknown)}")
    absent = [n for n in names if not file_of(n)]
    for name in [n for n in absent if not tracks[n].get("private")]:
        fetch(name)
    absent = [n for n in absent if tracks[n].get("private")]
    if absent:
        print(f"not on this machine: {', '.join(absent)}", file=sys.stderr)
        sys.exit(MISSING)
    sf.write(out_path, lay(script, tracks), SR)


if __name__ == "__main__":
    main(*sys.argv[1:3])
