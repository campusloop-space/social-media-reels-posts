"""The instruments: which recordings belong to which one, and what each recording really is.

Every recording is measured once (true pitch, start, attack, usable length, loudness) and the result is kept in
index.json next to the samples, so that the players can tune, place and level each note.
"""
import json
import os
import re
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import lfilter

HOME = os.environ.get('CAMPUSLOOP_SCORE', os.path.expanduser('~/.local/share/campusloop-score'))
ROOT = os.path.join(HOME, 'samples')
INDEX = os.path.join(HOME, 'index.json')

PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
NOTE = r'(?P<note>[A-G]#?-?\d)'
VS, VC = 'VSCO-2-CE/', 'VCSL/'
IDIO = VC + 'Idiophones/Struck Idiophones/'
DRUM = VC + 'Membranophones/Struck Membranophones/'

# name: (kind, pattern under ROOT, octave of middle C in the file names, order of the soft-to-loud layers)
# kind: sus = held, hit = plucked or struck with a pitch, drum = no pitch
TONAL = {
    'vln': ('sus', VS + r'Strings/Violin Section/susVib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vla': ('sus', VS + r'Strings/Viola Section/susvib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vcl': ('sus', VS + r'Strings/Cello Section/susvib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'cbs': ('sus', VS + r'Strings/Solo Contrabass/SusVib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vln_trem': ('sus', VS + r'Strings/Violin Section/Trem/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vla_trem': ('sus', VS + r'Strings/Viola Section/trem/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vcl_trem': ('sus', VS + r'Strings/Cello Section/trem/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'cbs_trem': ('sus', VS + r'Strings/Solo Contrabass/Trem/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'solo_vln': ('sus', VS + r'Strings/Solo Violin/Arco Vib/.*_' + NOTE + r'_(?P<v>[pf])\.', 4),
    'vln_pizz': ('hit', VS + r'Strings/Violin Section/Pizz/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vla_pizz': ('hit', VS + r'Strings/Viola Section/pizz/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vcl_pizz': ('hit', VS + r'Strings/Cello Section/pizzT/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'cbs_pizz': ('hit', VS + r'Strings/Solo Contrabass/Pizz/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vln_spic': ('hit', VS + r'Strings/Violin Section/Spic/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vla_spic': ('hit', VS + r'Strings/Viola Section/spic/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vcl_spic': ('hit', VS + r'Strings/Cello Section/spic/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'cbs_spic': ('hit', VS + r'Strings/Solo Contrabass/Spic/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'flute': ('sus', VS + r'Woodwinds/Flute/susvib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'flute_exp': ('sus', VS + r'Woodwinds/Flute/expvib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'flute_nv': ('sus', VS + r'Woodwinds/Flute/susNV/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'flute_stac': ('hit', VS + r'Woodwinds/Flute/stac/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'clar': ('sus', VS + r'Woodwinds/Clarinet/susLong/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'clar_stac': ('hit', VS + r'Woodwinds/Clarinet/stac/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'bsn': ('sus', VS + r'Woodwinds/Bassoon/vib/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'bsn_stac': ('hit', VS + r'Woodwinds/Bassoon/stac/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'recorder': ('sus', VC + r'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/.*_' + NOTE + r'_', 3),
    'horn': ('sus', VS + r'Brass/F Horn/sus/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'horn_stac': ('hit', VS + r'Brass/F Horn/stac/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'piano': ('hit', VC + r'Chordophones/Zithers/Upright Piano, Knight/Sustains/Player_vl(?P<v>\d)_rr1_' + NOTE + r'\.', 3),
    'harp': ('hit', VC + r'Chordophones/Composite Chordophones/Concert Harp/KSHarp_' + NOTE + r'_(?P<v>[a-z]+)\d', 4),
    'glock': ('hit', IDIO + r'Glockenspiel/glock_(?P<v>loud|medium|soft)_' + NOTE + r'_', 3),
    'vibes': ('hit', IDIO + r'Vibraphone/Soft Mallets/.*_' + NOTE + r'_v(?P<v>\d)', 3),
    'vibes_bow': ('sus', IDIO + r'Vibraphone/Bowed/Vibes_bowed_' + NOTE + r'_', 3),
    'strum': ('hit', VC + r'Chordophones/Composite Chordophones/Strumstick/Finger/.*_Main_' + NOTE + r'_vl(?P<v>\d)', 3),
    'glass': ('sus', VC + r'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/.*_' + NOTE + r'_', 3),
    'timp': ('hit', DRUM + r'Timpani 1/Hit/Timpani(?P<drum>\d)_Hit_v(?P<v>\d)', 3),
    'timp_roll': ('sus', DRUM + r'Timpani 1/Roll/Timpani(?P<drum>\d)_Roll_v(?P<v>\d)', 3),
}
UNPITCHED = {
    'wood_hi': IDIO + r'Woodblock/wood_click_(pp|mp|f|ff)', 'wood_lo': IDIO + r'Woodblock/wood_click[23]_',
    'claves': IDIO + r'Claves/Claves[12]_Hit_v', 'clap': IDIO + r'Claps/SoloClap_vl', 'claps': IDIO + r'Claps/Clap_rr',
    'shaker': IDIO + r'Shaker, Small/Mid_Shaker(Double|HighFaster|LowFaster)_', 'cajon_lo': IDIO + r'Cajon/Cajon_hit1_',
    'cajon_hi': IDIO + r'Cajon/Cajon_hit[23]_',
    'dar1': DRUM + r'Darbuka/Darbuka_1_', 'dar2': DRUM + r'Darbuka/Darbuka_2_', 'dar3': DRUM + r'Darbuka/Darbuka_3_',
    'dar4': DRUM + r'Darbuka/Darbuka_4_', 'dar5': DRUM + r'Darbuka/Darbuka_5_',
    'bongo_hi': DRUM + r'Bongos/BongoH_Hit1_', 'bongo_lo': DRUM + r'Bongos/BongoL_Hit1_',
    'conga': DRUM + r'Conga/Conga_HitN_', 'quinto': DRUM + r'Conga/Quinto_HitN_', 'tumba': DRUM + r'Conga/Tumba_HitN_',
    'conga_mute': DRUM + r'Conga/Conga_HitFM_',
    'frame_lo': DRUM + r'Frame Drum/HDrumL_Hit_', 'frame_hi': DRUM + r'Frame Drum/HDrumS_Hit_',
    'frame_mute': DRUM + r'Frame Drum/HDrumL_HitMuted_',
    'bd': DRUM + r'Bass Drum 1/BDrumNew_hit_v', 'bd_big': DRUM + r'Bass Drum 2/bassdrum_hit_',
    'bd_roll': DRUM + r'Bass Drum 2/bassdrum_roll_(fast_mp|fast_mf|fast_f|mf|mp|ff)\.', 'bd_cresc': DRUM + r'Bass Drum 2/bassdrum_cresc',
    'tom_hi': DRUM + r'Tom 1/Mallet/TomH_HitM_', 'tom_lo': DRUM + r'Tom 2/Mallet/TomL_HitM_',
    'tom_hi_st': DRUM + r'Tom 1/Stick/TomH_HitS_', 'tom_lo_st': DRUM + r'Tom 2/Stick/TomL_HitS_',
    'giant': VS + r'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/', 'giant_st': VS + r'VSCO 1 Percussion/drums/other/ethnic/giant/sticks/',
    'giant_hand': VS + r'VSCO 1 Percussion/drums/other/ethnic/giant/hand/.*_hit_',
    'giant_rim': VS + r'VSCO 1 Percussion/drums/other/ethnic/giant/EthnicLargeStick_rimshot',
    'anvil': IDIO + r'Anvil/Anvil_Hit', 'brake': IDIO + r'Brake Drum/BrakeDrum\d_Hammer', 'brake_soft': IDIO + r'Brake Drum/BrakeDrum1_YarnM',
    'brake_bow': IDIO + r'Brake Drum/BrakeDrum\d_Bowed',
    'gong': IDIO + r'Gong 1/gong_(2_mp|2_f|p|mf|f|fff)', 'gong_scrape': IDIO + r'Gong 1/gong_scrape',
    'cym': IDIO + r'Suspended Cymbal 1/susCymb1_hit_(pp|mp|f|fff)1', 'cym_st': IDIO + r'Suspended Cymbal 2/susCymb2_hit_stick',
    'cym_cresc': IDIO + r'Suspended Cymbal [12]/susCymb\d_cresc', 'cym_bow': IDIO + r'Suspended Cymbal 1/susCymb1_bow',
    'mark': IDIO + r'Mark Trees/Legacy/windchimes_', 'tri': IDIO + r'Triangles/Triangle1_Hit_',
}
# principal tone of the five timpani, measured from their spectra (partials at 1 : 1.5 : 2)
TIMPANI = {1: 41.46, 2: 46.81, 3: 49.49, 4: 52.45, 5: 54.62}
SOFT = {'ppp': 0, 'pp': 1, 'p': 2, 'soft': 2, 'mp': 3, 'medium': 4, 'mf': 5, 'f': 7, 'loud': 7, 'ff': 8, 'fff': 9}


def midi_of(note, middle):
    m = re.match(r'([A-G])(#?)(-?\d)', note)
    return 60 + (int(m[3]) - middle) * 12 + PC[m[1]] + (1 if m[2] else 0)


def k_weight(x, sr):
    """The loudness weighting of BS.1770 (shelf and high-pass), for any sample rate."""
    def biquad(f0, q, g, kind):
        k = np.tan(np.pi * f0 / sr)
        if kind == 'shelf':
            vh = 10 ** (g / 20)
            vb = vh ** 0.4996667741545416
            a0 = 1 + k / q + k * k
            return ([(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0],
                    [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0])
        a0 = 1 + k / q + k * k
        return [1, -2, 1], [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]
    for args in ((1681.974450955533, 0.7071752369554196, 3.999843853973347, 'shelf'),
                 (38.13547087602444, 0.5003270373238773, 0, 'hp')):
        b, a = biquad(*args)
        x = lfilter(b, a, x, axis=0)
    return x


def envelope(m, sr, win, hop):
    n = max(1, int(win * sr))
    c = np.cumsum(np.concatenate([[0.0], m.astype(np.float64) ** 2]))
    p = np.arange(0, len(m) - n, max(1, int(hop * sr)))
    return np.sqrt((c[p + n] - c[p]) / n), (p + n / 2) / sr


def pitch(m, sr, near, span=1.2):
    """True pitch of a recording near a MIDI note: the comb of harmonics that catches most energy."""
    n = 1 << 18
    w = m * np.hanning(len(m))
    spec = np.abs(np.fft.rfft(w, n))
    f = np.fft.rfftfreq(n, 1 / sr)
    spec = gaussian_filter1d(spec, max(1.0, 0.7 * n / len(m) * 0.5))
    cand = near + np.arange(-span, span + 1e-9, 0.01)
    base = 440 * 2 ** ((cand - 69) / 12)
    score = np.zeros(len(cand))
    for h in range(1, 9):
        fh = base * h
        if fh[-1] > min(9000, sr / 2.2):
            break
        a = np.interp(fh, f, spec)
        score += a / (np.max(a) + 1e-12) * np.sqrt(np.max(a))
    k = int(np.argmax(gaussian_filter1d(score, 2)))
    return float(cand[k]), float(score[k])


def measure(job):
    path, kind, midi = job
    x, sr = sf.read(os.path.join(ROOT, path), always_2d=True, dtype='float32')
    m = x.mean(1)
    if np.sqrt((m ** 2).mean()) < 0.35 * np.sqrt((x ** 2).mean()):
        m = x[:, 0]
    env, t = envelope(m, sr, 0.010 if kind == 'sus' else 0.004, 0.001)
    top = env.max()
    floor = np.percentile(env[-max(20, len(env) // 10):], 20)
    thr = max(top * 10 ** (-36 / 20), min(floor * 2.5, top * 0.06))
    on = max(0.0, t[int(np.argmax(env > thr))] - 0.004)
    kw = k_weight(x, sr)
    if kind == 'sus':
        body = env[(t > on + 0.35) & (t < t[-1] - 0.4)]
        level = np.median(body[body > 0.25 * np.median(body)]) if len(body) else top
        att = t[int(np.argmax(env > 0.55 * level))]
        alive = np.nonzero(env > 0.35 * level)[0]
        end = t[alive[-1]] if len(alive) else t[-1]
        a, b = int((att + 0.1) * sr), int(max(att + 0.4, end - 0.2) * sr)
        loud = 10 * np.log10((kw[a:b] ** 2).mean(0).sum() + 1e-12)
        seg = m[a:min(b, a + int(4.0 * sr))]
    else:
        att = t[int(np.argmax(env))]
        att = t[int(np.argmax(env > 0.7 * top))]
        n = int(0.15 * sr)
        a = int(on * sr)
        # loudest 150 ms, half as the ear weighs it and half flat; a sound that grows is judged by its top
        p1, p2 = ((np.cumsum((y ** 2).sum(1), dtype=np.float64)) for y in (kw, x))
        q = np.arange(a, max(a + 1, len(x) - n), max(1, n // 4))
        w = [5 * np.log10((p1[np.minimum(q + n, len(x) - 1)] - p1[q]) / n + 1e-12), 5 * np.log10((p2[np.minimum(q + n, len(x) - 1)] - p2[q]) / n + 1e-12)]
        loud = max((w[0] + w[1])[0], (w[0] + w[1]).max() - 1.0)
        alive = np.nonzero(env > max(top * 10 ** (-62 / 20), floor * 1.3))[0]
        end = t[alive[-1]]
        seg = m[int((att + 0.02) * sr):int(min(end, att + 1.2) * sr)]
    r = {'path': path, 'sr': sr, 'dur': round(len(x) / sr, 3), 'on': round(float(on), 4), 'att': round(float(att), 4),
         'end': round(float(end), 3), 'top': round(float(t[int(np.argmax(np.convolve(env, np.ones(60) / 60, 'same')))]), 3), 'loud': round(float(loud), 2), 'peak': round(float(np.abs(x).max()), 4)}
    if midi is not None:
        if len(seg) < 0.08 * sr:
            seg = m[int(on * sr):int(on * sr) + int(0.3 * sr)]
        got = [(pitch(seg, sr, midi + o), o) for o in (-12, 0, 12)]
        r['true'] = round(got[1][0][0], 2)
        r['octave'] = max(got, key=lambda g: g[0][1])[1]
        r['midi'] = midi
    return r


def files():
    out = []
    for d, _, names in os.walk(ROOT):
        out += [os.path.relpath(os.path.join(d, n), ROOT) for n in names if n.endswith('.wav')]
    return sorted(out)


def build(workers=4):
    every = files()
    jobs, meta = [], []
    for name, (kind, pat, mid) in TONAL.items():
        rx = re.compile(pat)
        for p in every:
            m = rx.match(p)
            if m:
                g = m.groupdict()
                note = midi_of(g['note'], mid) if g.get('note') else None
                v = g.get('v') or '1'
                jobs.append((p, kind, note))
                meta.append((name, kind, SOFT[v] if v in SOFT else int(v), int(g.get('drum') or 0)))
    for name, pat in UNPITCHED.items():
        rx = re.compile(pat)
        for p in every:
            if rx.match(p):
                jobs.append((p, 'hit', None))
                meta.append((name, 'drum', 0, 0))
    old = {}
    if os.path.exists(INDEX):
        old = {(s['path'], s['kind']): s for n, ss in json.load(open(INDEX)).items() if not n.startswith('timp') for s in ss}
    todo = [j for j, mt in zip(jobs, meta) if old.get((j[0], mt[1]), {'midi': -1}).get('midi') != j[2]]
    with ProcessPoolExecutor(workers) as ex:
        fresh = {r['path']: r for r in ex.map(measure, todo, chunksize=8)}
    index = {}
    for j, (name, kind, layer, drum) in zip(jobs, meta):
        r = dict(fresh.get(j[0]) or old[(j[0], kind)], kind=kind, layer=layer)
        if drum:
            r['midi'] = r['true'] = TIMPANI[drum]
        elif name.endswith('_trem') and abs(r['true'] - r['midi']) > 0.2:
            r['true'] = r['midi']        # a tremolo is too noisy to measure when it reads far off
        index.setdefault(name, []).append(r)
    json.dump(index, open(INDEX, 'w'), indent=0)
    return index


if __name__ == '__main__':
    for name, ss in build().items():
        off = [s['true'] - s['midi'] for s in ss if 'true' in s]
        octs = sorted({s['octave'] for s in ss if 'octave' in s})
        print(f"{name:12s} {len(ss):3d}", f"cents {np.mean(off) * 100:+.0f} sd {np.std(off) * 100:.0f} worst {max(off, key=abs) * 100:+.0f}" if off else '',
              'octave', octs, 'range', (min(s['midi'] for s in ss if 'midi' in s), max(s['midi'] for s in ss if 'midi' in s)) if off else '')
