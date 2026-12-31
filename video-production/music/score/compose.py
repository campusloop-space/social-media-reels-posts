"""Render the score: python compose.py story-tender [daksha-wonder ...] [--wav DIR]

Each cue is one file in cues/. The result is NAME.mp3 (48 kHz, stereo, 256 kbit/s) and NAME.json (its sections) here.
"""
import argparse
import importlib
import json
import os
import subprocess
import sys
import tempfile
import time

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import stage  # noqa: E402
from engine import SR  # noqa: E402

CUES = ['story-tender', 'story-mischief', 'story-night', 'story-festive', 'story-hurry', 'story-romance',
        'story-home', 'story-climb', 'story-lullaby', 'story-straight-face',
        'seventyfive-comedy', 'seventyfive-love', 'daksha-lonely', 'daksha-wonder', 'daksha-dark', 'daksha-battle', 'daksha-farewell']


def render(name, wav_dir=None):
    t0 = time.time()
    cue = importlib.import_module('cues.' + name.replace('-', '_')).write()
    mixed, levels = stage.mix(cue)
    x, squeeze = stage.master(cue, mixed)
    onsets = {k: sorted(t.onsets) for k, t in cue.tracks.items()}
    out = os.path.join(HERE, name + '.mp3')
    tmp = tempfile.mkdtemp()
    wav = os.path.join(wav_dir or tmp, name + '.wav')
    sf.write(wav, x, SR, subtype='PCM_24')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '256k', '-ar', '48000', '-ac', '2',
                    '-map_metadata', '-1', '-metadata', f'title={name}', '-metadata',
                    'comment=Original score. Instruments: VSCO 2 CE and VCSL (CC0).', out], check=True)
    grid = [round(float(cue.time(b)), 3) for b in np.arange(0, cue.beat(cue.seconds) - 0.01, cue.meter)]
    info = {'name': name, 'file': name + '.mp3', 'seconds': round(cue.n / SR, 3), 'loop': cue.loop, **cue.about,
            'sections': cue.sections, 'hits': cue.hits, 'stops': cue.stops,
            'voice_room': [{'from': a, 'to': b} for a, b, _ in cue.voice_room], 'bars': grid}
    info.pop('glue', None)
    json.dump(info, open(os.path.join(HERE, name + '.json'), 'w'), indent=1, ensure_ascii=False)
    if wav_dir:
        json.dump({'levels': levels, 'onsets': onsets, **squeeze}, open(os.path.join(wav_dir, name + '.debug.json'), 'w'))
    print(f'{name}: {cue.n / SR:.2f} s, {stage.lufs(x):.1f} LUFS, {stage.true_peak(x):.1f} dBTP, {squeeze}, '
          f'{sum(map(len, onsets.values()))} notes, {time.time() - t0:.0f} s to render')
    print('  players (loudness when playing):', levels)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('names', nargs='*', default=CUES)
    ap.add_argument('--wav', help='also keep the 24-bit WAV and the measurements in this folder')
    a = ap.parse_args()
    for nm in a.names or CUES:
        render(nm, a.wav)
