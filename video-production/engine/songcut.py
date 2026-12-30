"""Cut a song for a reel: the parts named in script.json, joined on the beat.

usage: python songcut.py <script.json> <songs folder> <out.wav>

"song": {"file": "aura-3.mp3", "parts": [[from, to], ...]} in script.json, in seconds of the song.
More than one piece of music: "files" names the file of every part, or "silence" for a rest ([0, 1.5]).
A told story may turn the music down with "level", 1 being as loud as in an aura reel.
"""
import functools
import json
import subprocess
import sys

import numpy as np
import soundfile as sf

RATE = 48000
JOIN = int(0.006 * RATE)  # crossfade at a join
CHANGE = int(0.12 * RATE)  # crossfade from one piece of music to another, or to silence
LEVEL = 0.2               # loudness of the loud part


@functools.lru_cache
def load(songs, name):
    """The whole file, or None for a rest."""
    if name == "silence":
        return None
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{songs}/{name}", "-ar", str(RATE), "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def cut(sound, first, last):
    """The samples from first to last, with silence where the file has none."""
    if sound is None:
        return np.zeros((last - first, 2), np.float32)
    kept = sound[max(first, 0): max(last, 0)]
    return np.pad(kept, ((max(-first, 0), max(last - max(first, 0) - len(kept), 0)), (0, 0)))


def joined(made, sound, start, end, fade_length):
    first, last = int(start * RATE), int(end * RATE)
    if not len(made):
        return cut(sound, first, last)
    fade = np.linspace(0, 1, fade_length, dtype=np.float32)[:, None]
    after = cut(sound, first - fade_length, last)
    return np.concatenate([made[:-fade_length], made[-fade_length:] * np.sqrt(1 - fade) + after[:fade_length] * np.sqrt(fade), after[fade_length:]])


def main(script_path, songs, out):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    song = script["song"]
    made, before = np.zeros((0, 2), np.float32), None
    for (start, end), name in zip(song["parts"], song.get("files") or [song["file"]] * len(song["parts"]), strict=True):
        made, before = joined(made, load(songs, name), start, end, JOIN if name == before else CHANGE), name
    length = int(script["duration"] * RATE)
    if len(made) < length - RATE // 20:
        sys.exit(f"the parts are {len(made) / RATE:.2f}s long, the reel is {script['duration']}s")
    seconds = np.sqrt((made[: len(made) // RATE * RATE] ** 2).mean(1).reshape(-1, RATE).mean(1))
    sf.write(out, made[:length] * LEVEL * song.get("level", 1) / np.percentile(seconds, 85), RATE, subtype="FLOAT")
    print("cut", out, f"{len(made) / RATE:.2f}s")


if __name__ == "__main__":
    main(*sys.argv[1:4])
