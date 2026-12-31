// Poses as numbers (radians, forward is positive), so any two blend. A pose is legs and trunk plus the names of two arms; arms can be changed one by one.
//   hipL/R, kneeL/R, toeL/R, splay, lean (trunk forwards), curve (chest forwards), twist (chest to the left), roll (chest to the side), pitch (whole body: 1.57 lies on its face), headX (nod), headY (to the left), headZ (tilt), lift, seat (height of a seat, takes the ground away), sink
//   arm: a [forwards, out, turned out], e elbow, p palm (0 to the body, 1.57 down or back, -1.57 up or front), w wrist (+ towards the palm), g three fingers, i first finger, t thumb: 0 straight, 1 closed
import { lerp } from '/lib.js';

export const ARMS = {
  down: { a: [0.04, 0.10, 0], e: 0.22, p: 0.25, w: 0, g: 0.28, i: 0.22, t: 0.2 },
  up: { a: [2.95, 0.12, 0], e: 0.12, p: -1.5, w: 0, g: 0.05, i: 0, t: 0 },           // hand up in class
  half: { a: [1.0, 0.30, 0], e: 2.05, p: -1.45, w: -0.1, g: 0.25, i: 0.1, t: 0.1 },    // hand half up, elbow low
  lazy: { a: [2.3, 0.35, 0], e: 0.75, p: -1.2, w: 0.9, g: 0.5, i: 0.35, t: 0.2 },
  desk: { a: [0.62, 0.16, -0.32], e: 1.12, p: 1.5, w: 0.05, g: 0.15, i: 0.1, t: 0.1 },    // forearm on a table
  knock: { a: [0.72, 0.12, -0.12], e: 0.98, p: 1.35, w: 0.15, g: 0.95, i: 0.95, t: 0.6 },  // knuckles rest on the wood
  fold: { a: [0.92, 0.25, -0.75], e: 1.55, p: 1.5, w: 0, g: 0.3, i: 0.3, t: 0.2 },       // folded arm under a sleeping head
  lap: { a: [0.42, 0.06, -0.2], e: 1.0, p: 1.45, w: 0, g: 0.3, i: 0.3, t: 0.2 },
  chin: { a: [0.95, -0.02, -0.25], e: 2.35, p: 0.4, w: 0.2, g: 0.85, i: 0.75, t: 0.2 },
  brow: { a: [1.25, 0.10, -0.25], e: 2.38, p: -0.2, w: 0.3, g: 0.3, i: 0.2, t: 0.1 },      // fingers at the temple
  nose: { a: [1.15, -0.02, -0.42], e: 2.30, p: 0.2, w: 0.35, g: 0.9, i: 0.62, t: 0.0 },    // two fingers close the nose
  curl: { a: [1.05, 0.42, 0.1], e: 2.42, p: -0.3, w: 0.2, g: 0.75, i: 0.35, t: 0.1 },     // twirls hair that is not there
  knee: { a: [0.62, 0.10, 0], e: 0.18, p: 1.2, w: -0.5, g: 0.35, i: 0.3, t: 0.3 },
  hip: { a: [-0.35, 0.62, 0.35], e: 1.55, p: 0.7, w: 0.4, g: 0.5, i: 0.5, t: 0.4 },
  cross: { a: [0.62, 0.12, -0.75], e: 1.72, p: 0.6, w: 0, g: 0.5, i: 0.5, t: 0.4 },
  point: { a: [1.45, 0.10, 0], e: 0.12, p: 1.4, w: 0, g: 1, i: 0, t: 0.7 },
  aim: { a: [0.75, 0.10, -0.1], e: 1.5, p: 0.6, w: 0, g: 1, i: 0, t: 0.7 },
  stop: { a: [1.42, 0.02, -0.05], e: 0.25, p: -1.55, w: -1.45, g: 0, i: 0, t: -0.35 },     // a palm that fills the picture
  offer: { a: [0.85, 0.08, -0.15], e: 0.95, p: -1.5, w: -0.1, g: 0.15, i: 0.1, t: 0 },
  hug: { a: [0.72, 0.16, -0.62], e: 1.62, p: 0.5, w: 0.2, g: 0.35, i: 0.35, t: 0.3 },       // holds the register against the chest
  tray: { a: [0.55, 0.10, -0.10], e: 1.25, p: -1.45, w: 0, g: 0.35, i: 0.3, t: 0.2 },
  umbrella: { a: [0.92, 0.06, -0.22], e: 1.55, p: 0.1, w: 0, g: 1, i: 1, t: 0.8 },
  phone: { a: [0.85, 0.42, 0.25], e: 2.40, p: 0.1, w: 0.1, g: 0.6, i: 0.55, t: 0.3 },
  read: { a: [0.72, 0.06, -0.20], e: 1.65, p: -1.1, w: -0.2, g: 0.6, i: 0.6, t: 0.4 },
  write: { a: [0.68, 0.12, -0.25], e: 1.10, p: 0.9, w: 0.15, g: 0.8, i: 0.62, t: 0.5 },
  strap: { a: [0.42, 0.18, -0.1], e: 2.05, p: 0.35, w: 0.3, g: 0.9, i: 0.9, t: 0.4 },
  fist: { a: [1.0, 0.15, 0], e: 1.9, p: 0.2, w: 0, g: 1, i: 1, t: 0.8 },
  salute: { a: [1.35, 0.85, 0.35], e: 2.25, p: 1.0, w: 0, g: 0, i: 0, t: 0.2 },
  crawl: { a: [1.75, 0.22, -0.1], e: 1.45, p: 1.3, w: 0, g: 0.9, i: 0.9, t: 0.6 },
  wide: { a: [0.3, 1.35, 0], e: 0.25, p: -1.2, w: -0.2, g: 0.05, i: 0, t: -0.2 },
  namaste: { a: [0.72, 0.02, -0.55], e: 2.02, p: 0.1, w: -0.3, g: 0, i: 0, t: 0 },
  throw: { a: [2.4, 0.55, 0.3], e: 1.35, p: -0.8, w: -0.3, g: 0.7, i: 0.5, t: 0.4 },
  thrown: { a: [1.2, -0.1, -0.2], e: 0.25, p: 0.9, w: 0.3, g: 0.1, i: 0.05, t: 0 },
  bed: { a: [2.75, 0.55, 0], e: 1.0, p: 1.4, w: 0, g: 0.3, i: 0.3, t: 0.2 },
};
const SIT = { hipL: 1.52, hipR: 1.50, kneeL: 1.50, kneeR: 1.48, splay: 0.10, seat: 0.42 };
export const POSES = {
  stand: { kneeL: 0.05, kneeR: 0.05, splay: 0.03, L: 'down', R: 'down' },
  tall: { kneeL: 0, kneeR: 0, lean: -0.05, headX: -0.08, L: 'down', R: 'down' },          // to attention
  slouch: { hipL: 0.05, kneeL: 0.18, kneeR: 0.06, lean: 0.06, curve: 0.16, headX: 0.06, L: 'down', R: 'down' },
  sit: { ...SIT, L: 'lap', R: 'lap' },
  desk: { ...SIT, lean: 0.10, curve: 0.12, L: 'desk', R: 'desk' },
  straight: { ...SIT, lean: -0.03, L: 'desk', R: 'desk' },                                 // the front bench
  bored: { ...SIT, lean: 0.22, curve: 0.35, roll: 0.14, headZ: -0.22, headX: 0.05, L: 'desk', R: 'chin' },
  asleep: { ...SIT, lean: 0.62, curve: 0.62, twist: -0.10, headX: 0.10, headY: 0.55, headZ: 0.55, L: 'fold', R: 'fold' }, // cheek on the folded arms, the face to the camera
  crawl: { pitch: 1.36, sink: 0.36, hipL: -0.25, hipR: 0.35, kneeL: 0.35, kneeR: 1.15, splay: 0.22, lean: -0.22, curve: -0.25, headX: -0.95, L: 'crawl', R: 'crawl' },
  prone: { pitch: 1.53, sink: 0.16, hipL: 0, hipR: 0.18, kneeL: 0.05, kneeR: 0.7, splay: 0.16, toeL: -1.2, toeR: -1.0, headY: 1.15, headX: -0.05, L: 'bed', R: 'bed' }, // face down on a bed
  pant: { hipL: 0.32, hipR: 0.32, kneeL: 0.52, kneeR: 0.52, splay: 0.14, lean: 0.72, curve: 0.25, headX: -0.62, L: 'knee', R: 'knee' },
  crouch: { hipL: 1.75, hipR: 1.55, kneeL: 2.25, kneeR: 2.15, toeL: -0.45, toeR: -0.45, splay: 0.24, lean: 0.35, curve: 0.2, headX: -0.4, L: 'lap', R: 'lap' },
  leanWall: { hipL: 0.10, hipR: 0.75, kneeL: 0.02, kneeR: 1.25, lean: -0.10, curve: 0.08, L: 'cross', R: 'cross' },
  leanIn: { ...SIT, lean: 0.34, curve: 0.30, twist: 0.25, headX: 0.15, L: 'desk', R: 'desk' },
  offerBack: { hipL: 0.75, hipR: 0.75, kneeL: 1.15, kneeR: 1.15, splay: 0.14, lean: 0.45, headX: -0.55, L: 'knee', R: 'knee' },
  stumble: { hipL: 0.95, hipR: -0.42, kneeL: 0.85, kneeR: 0.75, toeR: 0.45, lean: 0.42, curve: 0.1, headX: -0.3, L: 'wide', R: 'wide' },
  jump: { hipL: 0.5, hipR: 0.3, kneeL: 0.9, kneeR: 0.8, toeL: 0.5, toeR: 0.5, lean: -0.05, L: 'wide', R: 'wide' },
};
export const armOf = (n) => { if (typeof n !== 'string') return { ...ARMS.down, ...n }; if (!ARMS[n]) throw new Error(`no arm "${n}"; known: ${Object.keys(ARMS).join(', ')}`); return ARMS[n]; };
const blendArm = (a, b, k) => { const o = {}; for (const n of Object.keys(ARMS.down)) o[n] = n === 'a' ? [0, 1, 2].map((i) => lerp(a.a[i], b.a[i], k)) : lerp(a[n] ?? 0, b[n] ?? 0, k); return o; };
// A pose is a name, an object {base: name, ...changes}, or [poseA, poseB, 0..1] of these
export function poseOf(p) {
  if (Array.isArray(p)) { const a = poseOf(p[0]), b = poseOf(p[1]), k = p[2], o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { if (n === 'L' || n === 'R') o[n] = blendArm(a[n], b[n], k); else if (n === 'seatK') continue; else o[n] = lerp(a[n] ?? 0, b[n] ?? 0, k); } o.seatK = lerp(a.seatK, b.seatK, k); if (!a.seatK) o.seat = b.seat; if (!b.seatK) o.seat = a.seat; return o; }
  const q = typeof p === 'string' ? POSES[p] : { ...POSES[p.base || 'stand'], ...p }; if (!q) throw new Error(`no pose "${p}"; known: ${Object.keys(POSES).join(', ')}`); const { base, ...o } = q; return { ...o, L: armOf(o.L), R: armOf(o.R), seatK: o.seat === undefined ? 0 : 1 };
}
export const mixArm = (a, b, k) => blendArm(armOf(a), armOf(b), k);
const TAU = Math.PI * 2;
// Legs of a walk from the way that is gone: m metres of walking, so feet do not slide. run: longer steps, bent arms
export function gait(m, { run = 0, bag = 0 } = {}) {
  const A = lerp(0.46, 0.85, run), K = lerp(0.95, 1.65, run), stride = lerp(1.55, 2.7, run), f = m / stride, leg = (p) => ({ h: A * Math.sin(TAU * p) + lerp(0.03, 0.22, run), k: K * Math.max(0, Math.cos(TAU * p)) ** 1.4 + 0.08 + lerp(0.10, 0.25, run) * Math.max(0, -Math.cos(TAU * p)) }), R = leg(f), L = leg(f + 0.5), s = Math.sin(TAU * f), arm = (q) => ({ ...ARMS.down, a: [q * lerp(0.42, 0.95, run) + run * 0.1, 0.14, 0], e: lerp(0.35, 1.55, run), g: lerp(0.3, 0.9, run), i: lerp(0.25, 0.9, run) });
  return { hipR: R.h, kneeR: R.k, hipL: L.h, kneeL: L.k, hipTwist: -0.12 * s, twist: 0.14 * s, roll: 0.03 * Math.cos(TAU * f), lean: lerp(0.03, 0.30, run) + bag * 0.05, headX: lerp(0, -0.22, run), lift: run * 0.055 * Math.abs(Math.sin(TAU * f)), L: arm(s), R: arm(-s), seatK: 0, splay: 0.02 };
}
