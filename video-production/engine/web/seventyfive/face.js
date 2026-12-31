// Faces as numbers. An expression is a small set of numbers, so any two blend: face: 'happy', ['worry', 'tender', 0.4], [['shock', 0.7], ['happy', 0.3]] or {smile: 0.4, browY: 0.5}.
// open (lids: 0 shut, 0.86 normal, 1 round, 1.3 wide), low (lower lid, 0..1), tilt (slant of the lid: + angry, - sad), arc (a shut eye: 0 asleep, 1 laughing), pupil, iris
// browY (height), browA (+ angry, - worried), browC (curve), thick; w (width of the mouth), smile -1..1, mouth (open 0..1), round 0..1, skew (one corner), shift, teeth 0..1, tongue 0..1
// blush, dark (rings under the eyes), wet (tears that do not fall). Everything can end in L or R for one side: openL, browYR ...
import { lerp, clamp, noise, smooth } from '/lib.js';

const BASE = { open: 0.86, low: 0.06, tilt: 0, arc: 0, pupil: 1, iris: 1, browY: 0, browA: 0, browC: 0.3, thick: 1, w: 0.85, smile: 0.08, mouth: 0, round: 0, skew: 0, shift: 0, teeth: 1, tongue: 0.6, blush: 0, dark: 0, wet: 0 };
export const FACES = {
  neutral: {},
  happy: { low: 0.34, browY: 0.35, browC: 0.7, smile: 0.75, w: 1.05, blush: 0.18 },
  grin: { low: 0.42, browY: 0.45, browC: 0.8, smile: 0.95, w: 1.25, mouth: 0.42, blush: 0.2, tongue: 0.2 },
  laugh: { open: 0, arc: 1, browY: 0.6, browC: 0.9, smile: 0.95, w: 1.2, mouth: 0.85, blush: 0.3 },
  sad: { open: 0.78, tilt: -0.28, browY: 0.15, browA: -0.55, browC: 0, smile: -0.55, w: 0.72, wet: 0.3 },
  worry: { open: 0.98, tilt: -0.12, browY: 0.45, browA: -0.6, browC: 0.1, smile: -0.35, w: 0.78, pupil: 0.86 },
  shock: { open: 1.34, low: 0, browY: 1.25, browC: 0.8, smile: -0.1, w: 0.66, mouth: 0.62, round: 0.75, pupil: 0.62, iris: 0.9, teeth: 0 },
  fear: { open: 1.28, low: 0, browY: 0.9, browA: -0.7, browC: 0.1, smile: -0.5, w: 1.1, mouth: 0.22, pupil: 0.55, iris: 0.88, teeth: 1.6 },
  angry: { open: 0.86, tilt: 0.42, low: 0.2, browY: -0.55, browA: 0.75, browC: 0, smile: -0.6, w: 0.85, thick: 1.1 },
  stern: { open: 0.74, tilt: 0.16, low: 0.15, browY: -0.35, browA: 0.32, browC: 0, smile: -0.3, w: 0.76 },
  deadpan: { open: 0.62, low: 0.1, browY: -0.1, browC: 0, smile: -0.06, w: 0.72 },
  smug: { open: 0.66, low: 0.3, browYL: 0.75, browYR: -0.1, browC: 0.5, smile: 0.35, skew: 0.8, w: 0.85 },
  sly: { open: 0.6, low: 0.42, tilt: 0.2, browY: 0.05, browA: 0.25, smile: 0.5, skew: 0.5, w: 1.0 },
  sleepy: { open: 0.34, low: 0.05, tilt: -0.1, browY: 0.32, browA: -0.12, browC: 0.5, smile: -0.12, w: 0.7, dark: 0.5 },
  asleep: { open: 0, arc: 0, browY: 0.12, browA: -0.1, browC: 0.5, smile: 0.04, w: 0.62, mouth: 0.10, round: 0.4, teeth: 0, dark: 0.35 },
  tender: { open: 0.86, low: 0.24, tilt: -0.10, browY: 0.35, browA: -0.28, browC: 0.6, smile: 0.3, w: 0.8, pupil: 1.25, blush: 0.32 },
  shy: { open: 0.7, low: 0.3, browY: 0.45, browA: -0.35, browC: 0.5, smile: 0.4, w: 0.66, skew: -0.3, blush: 0.75, pupil: 1.15 },
  hope: { open: 1.02, low: 0.12, tilt: -0.08, browY: 0.75, browA: -0.38, browC: 0.5, smile: 0.12, w: 0.74, pupil: 1.2, wet: 0.35 },
  stuck: { open: 0.92, low: 0.16, browY: 0.12, browA: -0.42, browC: 0, smile: -0.16, w: 0.6, pupil: 0.85, mouth: 0.05 }, // Kabir at his own name: lips that wait. Never a joke.
  think: { open: 0.8, low: 0.2, browYL: 0.7, browYR: -0.25, browA: 0.1, smile: -0.12, skew: -0.6, shift: 0.5, w: 0.62 },
  proud: { open: 0.55, low: 0.3, browY: 0.6, browC: 0.9, smile: 0.45, w: 0.95 },
  disgust: { open: 0.6, low: 0.55, browY: -0.25, browA: 0.35, browC: 0, smile: -0.7, skew: 0.5, w: 0.85, teeth: 1 },
  effort: { open: 0.3, low: 0.6, tilt: 0.3, browY: -0.35, browA: 0.4, smile: -0.35, w: 1.05, mouth: 0.18, teeth: 1.6 },
};
const SIDED = ['open', 'low', 'tilt', 'arc', 'browY', 'browA', 'browC', 'thick'];
const full = (f) => { const o = { ...BASE, ...f }; for (const k of SIDED) { o[k + 'L'] = f[k + 'L'] ?? o[k]; o[k + 'R'] = f[k + 'R'] ?? o[k]; } return o; };
const one = (f) => { if (typeof f === 'string' && !FACES[f]) throw new Error(`no face "${f}"; known: ${Object.keys(FACES).join(', ')}`); return full(typeof f === 'string' ? FACES[f] : f || {}); };
export function mixFace(f) {
  if (!Array.isArray(f)) return one(f); if (typeof f[2] === 'number') { const a = mixFace(f[0]), b = mixFace(f[1]), o = {}; for (const k of Object.keys(a)) o[k] = lerp(a[k], b[k] ?? a[k], clamp(f[2])); return o; }
  const o = {}, sum = f.reduce((s, q) => s + q[1], 0) || 1; for (const [n, k] of f) { const q = one(n); for (const m of Object.keys(q)) o[m] = (o[m] || 0) + q[m] * k / sum; } return o;
}

// Shapes of the mouth while a person speaks. letters as in engine/mouth.py: M shut, s and a half open, A wide, E flat, O round, S teeth
const SHAPE = { M: [0, 0.86, 0], s: [0.10, 0.9, 0], a: [0.34, 0.95, 0], A: [0.66, 0.98, 0], E: [0.26, 1.18, 0], O: [0.38, 0.72, 0.85], S: [0.12, 1.05, 0] };
const LETTER = { a: 'A', e: 'E', i: 'E', y: 'E', o: 'O', u: 'O', w: 'O', m: 'M', b: 'M', p: 'M', s: 'S', z: 'S', f: 'S', v: 'S', c: 'S', j: 'S', x: 'S', h: 'a', k: 's', g: 's', t: 's', d: 's', n: 's', l: 'a', r: 'a', q: 'O' };
const paths = new WeakMap();
// The way of the mouth through one line: from the sound when the line has "mouth", else from its letters
function path(line) {
  if (paths.has(line)) return paths.get(line); let s = ''; if (line.mouth) s = line.mouth;
  else for (const word of line.text.replace(/\*/g, '').toLowerCase().split(/\s+/)) { const w = [...word.replace(/[^a-z]/g, '')].map((c) => LETTER[c] || 'a').join(''); s += [...w].map((c) => (/[AEO]/.test(c) ? c + c : c)).join('') + (/[.,?!:]$/.test(word) ? 'MMM' : 'M'); }
  paths.set(line, s || 'M'); return s || 'M';
}
export function speech(line, t) {
  if (!line) return null; const s = path(line), f = clamp((t - line.at) / line.secs) * s.length, end = clamp((line.at + line.secs - t) / 0.12) * clamp((t - line.at) / 0.05), sum = [0, 0, 0];
  for (let i = -2; i <= 2; i++) { const q = SHAPE[s[clamp(Math.floor(f) + i, 0, s.length - 1)]], w = Math.max(0, 1 - Math.abs(f - (Math.floor(f) + i + 0.5)) / 1.7); sum.forEach((_, j) => { sum[j] += q[j] * w; }); sum.w = (sum.w || 0) + w; }
  const loud = 0.82 + 0.3 * noise(t * 3.1, line.at); return { mouth: sum[0] / sum.w * loud * end, w: lerp(1, sum[1] / sum.w, end), round: sum[2] / sum.w * end, k: end };
}
// Blinks: about every three seconds, sometimes two in a row. 0 open, 1 shut
export function blink(t, seed) { const L = 2.7, i = Math.floor((t + seed * 1.37) / L), at = (i + 0.5 + 0.38 * noise(i * 3.3, seed)) * L - seed * 1.37, one = (a) => { const d = t - a; return d < 0 || d > 0.2 ? 0 : d < 0.07 ? d / 0.07 : 1 - smooth((d - 0.09) / 0.11); }; return Math.max(one(at), noise(i * 7.7, seed + 4) > 0.45 ? one(at + 0.26) : 0); }

// Writes a face into the uniforms of skin.js
export function setFace(u, f, { gaze = [0, 0], shut = 0, talk = null, who = {} } = {}) {
  const F = { ...f }; if (talk) { F.mouth = Math.max(F.mouth * (1 - 0.8 * talk.k), talk.mouth); F.w = F.w * lerp(1, talk.w / 0.95, talk.k); F.round = Math.max(F.round * (1 - talk.k), talk.round); F.teeth = lerp(F.teeth, 1, talk.k); if (F.smile < 0) F.smile *= 1 - 0.5 * talk.k; }
  const dn = Math.max(0, -gaze[1]) * 0.22, lid = (s) => { const o = F['open' + s]; return (o - dn * Math.min(o, 1)) * (1 - shut); };
  u.uEL.value.set(lid('L'), F.lowL, F.tiltL, F.arcL); u.uER.value.set(lid('R'), F.lowR, F.tiltR, F.arcR); u.uGz.value.set(clamp(gaze[0], -1, 1), clamp(gaze[1], -1, 1), F.pupil, F.iris); const up = Math.max(0, gaze[1]) * 0.25, tk = talk ? (talk.mouth - 0.2) * 0.25 * talk.k : 0;
  u.uBL.value.set(F.browYL + up + tk, F.browAL, F.browCL, F.thickL * (who.thick || 1)); u.uBR.value.set(F.browYR + up + tk, F.browAR, F.browCR, F.thickR * (who.thick || 1)); u.uM1.value.set(F.w, F.smile, clamp(F.mouth), clamp(F.round)); u.uM2.value.set(F.shift, F.skew, F.teeth, F.tongue); u.uFx.value.set(F.blush, clamp(F.dark + (who.dark || 0)), F.wet, 0);
}
