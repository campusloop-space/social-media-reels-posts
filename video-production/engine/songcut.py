"""Cut a song for a reel: the parts named in script.json, joined on the beat.

usage: python songcut.py <script.json> <songs folder> <out.wav>

"song": {"file": "aura-3.mp3", "parts": [[from, to], ...]} in script.json, in seconds of the song.
A told story may turn the music down with "level", 1 being as loud as in an aura reel.
"""
import json
import subprocess
import sys

import numpy as np
import soundfile as sf

RATE = 48000
JOIN = int(0.006 * RATE)  # crossfade at a join
LEVEL = 0.2               # loudness of the loud part


def main(script_path, songs, out):
    with open(script_path, encoding="utf-8") as file:
        script = json.load(file)
    song = script["song"]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{songs}/{song['file']}", "-ar", str(RATE), "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    sound = np.frombuffer(raw, np.float32).reshape(-1, 2)
    made = np.zeros((0, 2), np.float32)
    for start, end in song["parts"]:
        first = int(start * RATE)
        if not len(made):
            made = sound[first: int(end * RATE)]
            continue
        fade = np.linspace(0, 1, JOIN)[:, None]
        after = sound[first - JOIN: int(end * RATE)]
        made = np.concatenate([made[:-JOIN], made[-JOIN:] * np.sqrt(1 - fade) + after[:JOIN] * np.sqrt(fade), after[JOIN:]])
    length = int(script["duration"] * RATE)
    if len(made) < length - RATE // 20:
        sys.exit(f"the parts are {len(made) / RATE:.2f}s long, the reel is {script['duration']}s")
    seconds = np.sqrt((made[: len(made) // RATE * RATE] ** 2).mean(1).reshape(-1, RATE).mean(1))
    sf.write(out, made[:length] * LEVEL * song.get("level", 1) / np.percentile(seconds, 85), RATE, subtype="FLOAT")
    print("cut", out, f"{len(made) / RATE:.2f}s")


if __name__ == "__main__":
    main(*sys.argv[1:4])
