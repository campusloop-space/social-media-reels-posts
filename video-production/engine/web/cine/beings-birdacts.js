// How the bird acts. An act is a function of time that names only what differs from REST; angles in radians, lengths in centimetres.
import { lerp, clamp, ss, smooth, noise, outBack } from '/lib.js';

export const REST = {
  crouch: 0, lean: 0, roll: 0, turn: 0, rise: 0, side: 0, fwd: 0,          // body: lower, tip forward, tip sideways, turn, hop up
  nod: 0, shake: 0, cock: 0, neck: 0, chin: 0,                              // head: down +, left/right, sideways, longer neck, forward
  openL: 0, openR: 0, liftL: 0, liftR: 0, sweep: 0, twist: 0, air: 0, droopL: 0, droopR: 0, outL: 0, outR: 0, spread: 1,
  tail: 0, fan: 0.08, tailBend: 0, eye: 0.9, low: 1, bend: 0, tilt: -0.06, pupil: 0.5, gx: 0, gy: 0, wet: 0, tears: 0,
  beak: 0, ruff: 0.1, crest: 0.36, tuck: 0, life: 1, breath: 1, blink: 1,
};
export const blendPose = (a, b, k) => Object.fromEntries(Object.keys(REST).map((n) => [n, lerp(a[n], b[n], k)]));
const wave = (t, f, p = 0) => Math.sin(t * f * Math.PI * 2 + p);
// one wing beat: fast down, slower up; returns [angle, pressure on the tips]
const beat = (t, hz, amp) => { const p = ((t * hz) % 1 + 1) % 1, down = p < 0.45, k = down ? p / 0.45 : (p - 0.45) / 0.55, a = down ? lerp(1, -1, smooth(k)) : lerp(-1, 1, smooth(k)); return { a: a * amp, air: down ? Math.sin(k * Math.PI) * 1.2 : -Math.sin(k * Math.PI) * 0.7, fold: down ? 0 : Math.sin(k * Math.PI), p }; };

export const ACTS = {
  sit: (t) => ({ tail: 0.03 * wave(t, 0.23), cock: 0.05 * noise(t * 0.35, 3) }),
  hop: (t) => { const p = ((t * 1.7) % 1 + 1) % 1, up = p > 0.22 && p < 0.72 ? Math.sin((p - 0.22) / 0.5 * Math.PI) : 0, press = p < 0.22 ? Math.sin(p / 0.22 * Math.PI) : p > 0.72 ? Math.sin((p - 0.72) / 0.28 * Math.PI) * 0.7 : 0; return { rise: up * 3.4, crouch: press * 0.9, openL: up * 0.3, openR: up * 0.3, outL: up * 0.35, outR: up * 0.35, liftL: up * 0.2, liftR: up * 0.2, lean: -0.1 * up + 0.12 * press, tuck: up * 0.25, tail: 0.25 * up, crest: 0.5, bend: 0.1, eye: 1.05, nod: -0.1 * up }; },
  tilt: (t, age) => { const flip = Math.floor(age / 1.6), k = outBack(clamp((age - flip * 1.6) / 0.28)), to = flip % 2 ? -0.42 : 0.52, from = flip ? (flip % 2 ? 0.52 : -0.42) : 0; return { cock: lerp(from, to, k), eye: 1.12, crest: 0.6, pupil: 0.5, neck: 0.5, nod: 0.05, blink: 0.6 }; },
  talk: (t) => ({ nod: 0.07 * noise(t * 2.6, 4) - 0.03, cock: 0.12 * noise(t * 0.9, 7), crest: 0.35 + 0.2 * noise(t * 1.3, 9), neck: 0.3, lean: 0.03 * noise(t * 1.1, 2) }),
  hurt: (t) => ({ droopR: 1, openR: 0.2, outR: 0.62, liftR: -0.5, crouch: 0.9, lean: 0.12, roll: -0.12, nod: 0.12, cock: -0.2, ruff: 0.75, crest: 0, eye: 0.74, low: 0.92, tilt: -0.5, pupil: 0.6, breath: 2.2, wet: 0.8, side: 0.05 * wave(t, 7) * Math.max(0, noise(t * 0.7, 8)), tail: -0.08 }),
  sleep: (t) => ({ crouch: 1.4, nod: 0.42, neck: -0.9, chin: -0.2, eye: 0, low: 0, bend: -0.18, ruff: 0.55, crest: 0, breath: 1.7, life: 0.12, blink: 0, tail: -0.05, cock: 0.2 }),
  cry: (t) => ({ crouch: 0.6, nod: 0.18 + 0.03 * wave(t, 3.1), eye: 0.74, low: 0.84, tilt: -0.5, bend: 0.05, pupil: 0.56, wet: 1.4, tears: 1, ruff: 0.4, crest: 0, breath: 2, beak: 0.05 + 0.05 * Math.max(0, wave(t, 1.6)), life: 0.4 }),
  flap: (t) => { const b = beat(t, 3.4, 0.75); return { openL: 1 - b.fold * 0.35, openR: 1 - b.fold * 0.35, liftL: 0.35 + b.a, liftR: 0.35 + b.a, air: b.air, lean: -0.12, neck: 0.5, crest: 0.6, tail: 0.15, fan: 0.55, rise: 0.25 * Math.sin(b.p * 6.28), eye: 1.05, breath: 0 }; },
  fly: (t) => { const b = beat(t, 3.2, 0.72); return { openL: 1 - b.fold * 0.3, openR: 1 - b.fold * 0.3, liftL: 0.18 + b.a, liftR: 0.18 + b.a, sweep: 0.14 - 0.1 * b.fold, twist: 0.1 * b.a, air: b.air, lean: 0.98, nod: -0.84, neck: 0.4, tuck: 1, tail: -0.2 - 0.05 * b.a, fan: 0.2, rise: 0.6 * Math.sin(b.p * 6.28 + 0.6), crest: 0, ruff: 0, breath: 0, life: 0.3 }; },
  glide: (t) => ({ openL: 1, openR: 1, liftL: 0.16 + 0.04 * wave(t, 0.6), liftR: 0.16 + 0.04 * wave(t, 0.6, 1), sweep: 0.1, air: 0.7, lean: 1.0, nod: -0.84, neck: 0.3, tuck: 1, tail: -0.2, fan: 0.34, ruff: 0, breath: 0, crest: 0, life: 0.3 }),
  hide: (t) => ({ crouch: 1.7, nod: 0.3, neck: -1.2, chin: -0.5, openL: 0.3, openR: 0.3, outL: 0.25, outR: 0.25, liftL: 0.25, liftR: 0.25, sweep: 0.75, ruff: 0.6, crest: 0, eye: 0.8 + 0.12 * wave(t, 0.4), low: 0.9, tilt: -0.35, pupil: 0.62, wet: 0.4, side: 0.04 * wave(t, 9), breath: 2.4, life: 0.5 }),
  angry: (t) => ({ lean: 0.16, crouch: 0.4, chin: 0.6, nod: 0.05, tilt: 1.15, eye: 0.6, low: 0.86, bend: 0.05, pupil: 0.24, crest: 1, ruff: 0.85, openL: 0.22, openR: 0.22, outL: 0.45, outR: 0.45, beak: 0.25 + 0.12 * wave(t, 2.3), fan: 0.6, tail: 0.25, shake: 0.03 * wave(t, 6) }),
  laugh: (t) => { const p = Math.abs(wave(t, 2.2)); return { nod: -0.3 + 0.12 * p, eye: 0.0, low: 0.0, bend: -1.0, beak: 0.55 + 0.4 * p, crest: 0.8, rise: 0.25 * p, openL: 0.08 + 0.08 * p, openR: 0.08 + 0.08 * p, outL: 0.3 * p, outR: 0.3 * p, ruff: 0.3, cock: 0.12 * wave(t, 0.55), blink: 0, lean: -0.1 }; },
  smile: () => ({ eye: 0.92, low: 0.55, bend: -0.25, crest: 0.4, cock: 0.12, pupil: 0.5, ruff: 0.25, blink: 0.7 }),
  sad: () => ({ nod: 0.3, eye: 0.68, low: 0.95, tilt: -0.5, crest: 0, wet: 0.7, pupil: 0.52, crouch: 0.4, ruff: 0.25 }),
  wonder: () => ({ eye: 1.16, low: 1.1, pupil: 0.6, crest: 0.9, neck: 0.9, beak: 0.12, nod: -0.08 }),
  rise: (t) => ({ openL: 1, openR: 1, liftL: 0.85 + 0.05 * wave(t, 0.8), liftR: 0.85 + 0.05 * wave(t, 0.8), sweep: 0.12, air: -0.6, neck: 0.9, nod: -0.16, lean: -0.22, crest: 1, fan: 0.75, tail: 0.1, ruff: 0.2 }),
};

const OPEN = { M: 0, s: 0.12, a: 0.42, A: 0.85, E: 0.5, O: 0.6, S: 0.16 };
// say: true, 0..1, or a line of script.json (its `mouth` letters when they exist, else syllables while it is spoken)
export function speaking(say, t) {
  if (!say) return 0; if (typeof say === 'number') return say; const line = typeof say === 'object' ? say : null; if (line && (t < line.at || t > line.at + line.secs)) return 0;
  if (line?.mouth) { const x = (t - line.at) * 30, i = Math.floor(x), m = line.mouth; return lerp(OPEN[m[i]] ?? 0, OPEN[m[i + 1]] ?? 0, x - i); }
  return clamp((0.5 + 0.5 * wave(t, 4.3)) * (0.55 + 0.6 * noise(t * 2.1, 12)) + 0.05) * 0.85;
}
// Birds look in jerks: the head rests, turns within a tenth of a second, and rests again.
export function jerk(t, seed, every = 1.15) { const x = t / every + seed * 0.37, i = Math.floor(x), h = (n) => { const s = Math.sin(n * 91.7 + seed * 53.1) * 9631.7; return (s - Math.floor(s)) * 2 - 1; }; return lerp(h(i - 1), h(i), smooth((x - i) / 0.13)); }
export function blinking(t, seed = 0) { const x = (t + seed * 1.7) / 2.7, i = Math.floor(x), s = Math.sin(i * 12.9 + seed) * 4375.5, at = 0.15 + 0.7 * (s - Math.floor(s)), d = Math.abs((x - i - at) * 2.7); return 1 - ss(0.085, 0.03, d); }
