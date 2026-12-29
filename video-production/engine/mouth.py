"""Lip-sync: turn a spoken line into one mouth shape per video frame.

shapes(wav path) returns a string with one letter per frame:
M closed, s barely open, a half open, A wide open, E wide and flat (ee), O round (oh, oo), S teeth (s, sh, f)
"""
import numpy as np
import soundfile as sf

FPS = 30
WINDOW = 0.046        # seconds of sound looked at per frame
SILENT = 0.07         # below this part of the line's loud level the mouth is closed
HOLD = 2              # a shape stays for at least this many frames, or the mouth flickers
LOUD = 95             # percentile that counts as the line's loud level


def _bands(piece, rate):
    power = np.abs(np.fft.rfft(piece * np.hanning(len(piece)))) ** 2
    freq = np.fft.rfftfreq(len(piece), 1 / rate)
    return [power[(freq >= lo) & (freq < hi)].sum() for lo, hi in ((180, 480), (520, 1150), (1700, 3100), (4200, 9500))]


def _shape(level, low, mid, front, hiss):
    if level < SILENT:
        return "M"
    total = low + mid + front + hiss + 1e-12
    if hiss / total > 0.42:
        return "S"
    if level < 0.2:
        return "s"
    if mid / total > 0.42:
        return "A" if level > 0.55 else "a"
    if front / (front + mid + 1e-12) > 0.45:
        return "E"
    if low / total > 0.72:
        return "O"
    return "A" if level > 0.8 else "a"


def _steady(shapes):
    """Drop shapes shorter than HOLD, except a closed mouth: closing on m, b and p is what sells the sync."""
    out = []
    for shape in shapes:
        run = next((i for i, s in enumerate(reversed(out)) if s != out[-1]), len(out)) if out else HOLD
        out.append(out[-1] if out and shape != out[-1] and shape != "M" and out[-1] != "M" and run < HOLD else shape)
    return "".join(out)


def shapes(path, fps=FPS):
    sound, rate = sf.read(path)
    size, frames = int(WINDOW * rate), int(np.ceil(len(sound) / rate * fps))
    padded = np.concatenate([np.zeros(size), sound, np.zeros(size * 2)])
    pieces = [padded[(start := int((i + 0.5) / fps * rate) + size // 2):start + size] for i in range(frames)]
    levels = np.array([np.sqrt((p ** 2).mean()) for p in pieces])
    loud = np.percentile(levels, LOUD) + 1e-9
    return _steady([_shape(level / loud, *_bands(p, rate)) for level, p in zip(levels, pieces)]) + "M"
