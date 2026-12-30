"""Measure the finished music: python check.py story-tender [...] [--wav DIR]

Loudness, true peak, ends, clicks, balance per section, how often something starts, tuning and roughness (a guard
against wrong notes). It reads the MP3 itself, so that it judges what is delivered.
"""
import argparse
import json
import os
import re
import subprocess

import numpy as np
import soundfile as sf
from scipy.ndimage import median_filter, uniform_filter1d
from scipy.signal import butter, find_peaks, sosfiltfilt, stft

HERE = os.path.dirname(os.path.abspath(__file__))
BANDS = [(20, 120), (120, 400), (400, 1000), (1000, 4000), (4000, 10000), (10000, 20000)]


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2), 48000


def meters(path, a=None, b=None):
    cut = ['-ss', str(a), '-t', str(b - a)] if a is not None else []
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *cut, '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr.split('Summary:')[-1]
    get = lambda k: float(re.search(k + r':\s+(-?[\d.]+|-?inf|nan)', err)[1])
    return {'lufs': get('I'), 'lra': get('LRA'), 'peak': get('Peak')}


def clicks(x, sr):
    """Moments where the top of the spectrum jumps for a millisecond without any music around it."""
    h = sosfiltfilt(butter(4, 9000, 'high', fs=sr, output='sos'), x.mean(1))
    e = np.sqrt(uniform_filter1d(h ** 2, 24))[::12]
    around = median_filter(e, 161) + 10 ** (-80 / 20)
    p, _ = find_peaks(e / around, height=14, distance=80)
    return [(round(float(i * 12 / sr), 3), round(float(20 * np.log10(e[i])), 1)) for i in p]


def spectrum_peaks(x, sr):
    f, t, z = stft(x.mean(1), sr, nperseg=16384, noverlap=8192, window='hann')
    return f, t, np.abs(z)


def tuning(f, mag):
    """Cents away from equal temperament of the strongest partials, as mean and spread."""
    out, w = [], []
    lo, hi = np.searchsorted(f, [180, 1600])
    for k in range(mag.shape[1]):
        m = mag[lo:hi, k]
        p, _ = find_peaks(m, height=m.max() * 0.12)
        for i in p:
            if 0 < i < len(m) - 1:
                a, b, c = np.log(m[i - 1:i + 2] + 1e-12)
                fr = f[lo + i] + (a - c) / (2 * (a - 2 * b + c) + 1e-12) * (f[1] - f[0])
                n = 69 + 12 * np.log2(fr / 440)
                out.append((n - round(n)) * 100)
                w.append(m[i])
    out, w = np.array(out), np.array(w)
    mean = (out * w).sum() / w.sum()
    return round(float(mean), 1), round(float(np.sqrt(((out - mean) ** 2 * w).sum() / w.sum())), 1)


def roughness(f, mag, k):
    """Plomp-Levelt roughness between the partials of one frame, 0 (pure) to about 1 (a cluster)."""
    lo, hi = np.searchsorted(f, [60, 3000])
    m = mag[lo:hi, k]
    p, _ = find_peaks(m, height=m.max() * 0.05)
    fr, a = f[lo + p], m[p]
    if len(p) < 2:
        return 0.0
    d = np.abs(fr[:, None] - fr[None])
    s = 0.24 / (0.021 * np.minimum(fr[:, None], fr[None]) + 19)
    r = (np.exp(-3.5 * s * d) - np.exp(-5.75 * s * d)) * a[:, None] * a[None]
    return float(r.sum() / (a.sum() ** 2) * 5.5)


def onsets(x, sr):
    f, t, z = stft(x.mean(1), sr, nperseg=1024, noverlap=768)
    m = np.log1p(200 * np.abs(z))
    flux = np.maximum(0, np.diff(m, axis=1)).sum(0)
    base = uniform_filter1d(flux, 60)
    p, _ = find_peaks(flux, height=base * 1.35 + 0.12 * np.percentile(flux, 95), distance=9)
    return t[1:][p]


def check(name, wav_dir):
    path = os.path.join(HERE, name + '.mp3')
    info = json.load(open(os.path.join(HERE, name + '.json')))
    x, sr = decode(path)
    m = meters(path)
    f, t, mag = spectrum_peaks(x, sr)
    on = onsets(x, sr)
    side = np.sqrt(((x[:, 0] - x[:, 1]) ** 2).mean() / ((x[:, 0] + x[:, 1]) ** 2).mean())
    print(f"== {name}: {len(x) / sr:.2f} s, {m['lufs']} LUFS, range {m['lra']} LU, peak {m['peak']} dBTP, "
          f"start {20 * np.log10(np.abs(x[:240]).max() + 1e-9):.0f} dB, end {20 * np.log10(np.abs(x[-240:]).max() + 1e-9):.0f} dB, "
          f"side/mid {20 * np.log10(side):.0f} dB, tuning {tuning(f, mag)} cents")
    c = clicks(x, sr)
    known = []
    if wav_dir and os.path.exists(os.path.join(wav_dir, name + '.debug.json')):
        known = np.array(sum(json.load(open(os.path.join(wav_dir, name + '.debug.json')))['onsets'].values(), []))
    stray = [q for q in c if not len(known) or np.abs(known - q[0]).min() > 0.03]
    print(f'   {len(c)} sharp transients, {len(stray)} of them where no note starts: {stray[:12]}')
    rough = np.array([roughness(f, mag, k) for k in range(mag.shape[1])])
    for s in info['sections']:
        a, b = s['start'], s['end']
        seg = x[int(a * sr):int(b * sr)]
        p = np.abs(np.fft.rfft(seg.mean(1))) ** 2
        fr = np.fft.rfftfreq(len(seg), 1 / sr)
        bal = [10 * np.log10(p[(fr >= u) & (fr < v)].sum() / p.sum() + 1e-9) for u, v in BANDS]
        r = rough[(t >= a) & (t < b)]
        at = t[(t >= a) & (t < b)][np.argmax(r)]
        print(f"   {s['name'][:20]:20s} {a:6.2f}-{b:6.2f} {meters(path, a, b)['lufs']:6.1f} LUFS  bands "
              + ' '.join(f'{v:4.0f}' for v in bal) + f'  starts/s {((on >= a) & (on < b)).sum() / (b - a):4.1f}'
              f'  rough {r.mean():.2f} max {r.max():.2f} at {at:.1f}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('names', nargs='+')
    ap.add_argument('--wav')
    a = ap.parse_args()
    for n in a.names:
        check(n, a.wav)
