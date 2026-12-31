// The head of a person and the hair on it. Every style is a function (B, o) that adds pieces to the flesh B; o.hair is the colour.
import * as THREE from 'three';
import { rng, lerp, clamp, smooth } from '/lib.js';
import { KIND } from './flesh.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HY = 1.57;
// Cross-sections of the head, from the neck up: y above the joint, half width, depth in front, depth behind
const HEAD = [[-0.06, 0.085, 0.085, 0.09, 2], [0.0, 0.11, 0.10, 0.11, 2], [0.022, 0.165, 0.175, 0.15, 2.3], [0.06, 0.213, 0.222, 0.19, 2.6], [0.12, 0.250, 0.246, 0.225, 2.8], [0.20, 0.277, 0.256, 0.25, 2.9], [0.30, 0.288, 0.258, 0.262, 2.9], [0.40, 0.283, 0.252, 0.262, 2.8], [0.48, 0.258, 0.226, 0.243, 2.6], [0.545, 0.198, 0.172, 0.19, 2.4], [0.585, 0.112, 0.095, 0.11, 2.2], [0.60, 0.0, 0.0, 0.0, 2]];
const bone = (y) => (y < 0.0 ? ['neck', 'head', 0.4] : y < 0.03 ? ['neck', 'head', 0.8] : 'head');
export function head(B, o) {
  B.loft(HEAD.map(([y, w, df, db, p]) => ({ y: y + HY, w, df, db, p, b: bone(y) })), { color: o.skin, kind: KIND.face, seg: 36, sub: 3, shade: 0.03 });
  B.ball(0.026, 'head', o.skin, { at: [0, HY + 0.207, 0.262], scale: [1.05 * (o.nose || 1), 0.95, 0.95 * (o.nose || 1)], kind: KIND.skin, low: 0.93, top: 1.05 });
  for (const s of [1, -1]) { B.ball(0.06, 'head', o.skin, { at: [s * 0.288, HY + 0.235, -0.01], rot: [0, 0, s * -0.12], scale: [0.45, 1.05, 0.75], kind: KIND.skin }); B.ball(0.034, 'head', new THREE.Color(o.skin).multiplyScalar(0.72).getStyle(), { at: [s * 0.306, HY + 0.24, 0.002], scale: [0.35, 1, 0.7], kind: KIND.skin }); }
}
// A point on the head. a: angle from the face (0) to his or her left, y: height above the joint, off: metres above the skin
export function scalp(a, y, off = 0) {
  let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < y) i++; const A = HEAD[i], C = HEAD[i + 1], k = clamp((y - A[0]) / (C[0] - A[0])), q = [1, 2, 3, 4].map((j) => lerp(A[j], C[j], i > 7 ? 1 - Math.sqrt(1 - k * k) : k)), c = Math.sin(a), s = Math.cos(a), e = 2 / q[3];
  const r = 1 + off / 0.27; return V(Math.sign(c) * Math.abs(c) ** e * q[0] * r, HY + y + (y > 0.45 ? off * smooth((y - 0.45) / 0.12) : 0), Math.sign(s) * Math.abs(s) ** e * (s > 0 ? q[1] : q[2]) * r);
}
// The shell of hair that lies on the skull. line(a): the hairline, th: how thick
function cap(B, o, line, th = 0.03, color = o.hair) {
  const N = B.lite ? 20 : 44, M = B.lite ? 5 : 9, g = [], c = new THREE.Color(), n = V(); for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2 - Math.PI, y0 = line(a), row = []; for (let j = 0; j <= M; j++) { const k = j / M, y = lerp(y0, 0.5999, k ** 0.8); row.push(scalp(a, y, j === 0 ? -0.012 : th * smooth(k * 5 + 0.3))); } g.push(row); }
  const put = (p) => { n.set(p.x * 1.1, (p.y - HY - 0.26) * 1.1, p.z * 1.1).normalize(); c.set(color).multiplyScalar(0.80 + 0.32 * Math.max(0, n.y)); B.push(p, n, c, KIND.hair, 'head'); };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) put(g[i + x][j + y]);
}
const abs = Math.abs, usual = (front, side = 0.30, back = 0.05) => (a) => (abs(a) < 1.0 ? lerp(front, front - 0.02, abs(a)) : abs(a) < 1.35 ? lerp(front - 0.02, side, (abs(a) - 1.0) / 0.35) : abs(a) < 1.75 ? side : lerp(side, back, smooth((abs(a) - 1.75) / 0.5)));
// A lock that starts on the scalp at (a, y) and ends at a point given in the same way
const L = (B, o, a0, y0, a1, y1, r, { up = 0.05, off = 0.02, end = 0.025, flat = 0.55, c = o.hair } = {}) => { const p = scalp(a0, y0, off), q = scalp(a1, y1, end), m = scalp((a0 + a1) / 2, (y0 + y1) / 2, up); B.lock(p, m, q, r, c, { flat }); };

export const HAIR = {
  none() {},
  // Meher: everything pulled into a high round bun, a yellow pencil through it, two loose strands
  bun(B, o) {
    cap(B, o, usual(0.478, 0.27, 0.06), 0.022); const c = [0, HY + 0.665, -0.115], r = rng(5);
    for (let i = 0; i < 9; i++) { const a = lerp(-1.1, 1.1, i / 8); L(B, o, a, 0.472, a * 0.35 + (a > 0 ? 0.2 : -0.2), 0.588, 0.047, { up: 0.040, off: 0.002, end: 0.03 }); } // combed back from the forehead
    for (let i = 0; i < 9; i++) { const a = Math.PI + lerp(-1.4, 1.4, i / 8); L(B, o, a, 0.10, Math.PI + (a - Math.PI) * 0.3, 0.57, 0.055, { up: 0.04, off: 0.0, end: 0.03 }); }
    B.ball(0.128, 'head', o.hair, { at: c, scale: [1.12, 0.98, 1.05], kind: KIND.hair, low: 0.72, top: 1.2, n: 20 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, R = 0.132, p = (q, y, k = 1) => V(c[0] + Math.sin(q) * R * k * 1.1, c[1] + y, c[2] + Math.cos(q) * R * k); B.lock(p(a, -0.075, 0.85), p(a + 0.7, 0.03, 1.16), p(a + 1.6, 0.115, 0.42), 0.042, o.hair, { flat: 0.6, tip: 0.25 }); }
    B.ring(0.085, 0.017, 'head', o.tie || '#7C3AED', { at: [0, HY + 0.588, -0.095], rot: [Math.PI / 2 - 0.15, 0, 0], kind: KIND.cloth });
    if (o.pencil !== false) { const q = { rot: [0.10, 0, 1.12] }, d = V(-Math.sin(1.12), Math.cos(1.12), 0), at = (k) => [c[0] + d.x * k, c[1] + 0.012 + d.y * k, c[2] + 0.02]; B.cyl(0.0155, 0.0155, 0.40, 'head', '#f7b918', { at: at(0), ...q, n: 6, kind: KIND.gloss }); B.cyl(0.0165, 0.0165, 0.032, 'head', '#cfd3d8', { at: at(0.212), ...q, kind: KIND.metal }); B.cyl(0.0160, 0.0150, 0.035, 'head', '#ef7d92', { at: at(0.244), ...q, kind: KIND.rubber }); B.cyl(0.0155, 0.004, 0.045, 'head', '#e9c79a', { at: at(-0.222), rot: [0.10, 0, 1.12 + Math.PI], n: 6 }); B.cyl(0.005, 0.0015, 0.014, 'head', '#26222b', { at: at(-0.250), rot: [0.10, 0, 1.12 + Math.PI], n: 6 }); }
    for (const s of [1, -1]) { B.lock(scalp(s * 0.62, 0.455, 0.012), scalp(s * 1.02, 0.34, 0.075), scalp(s * 1.12, 0.10 + (s > 0 ? 0.03 : 0), 0.04), 0.026, o.hair, { flat: 0.45 }); B.lock(scalp(s * 0.35, 0.47, 0.012), scalp(s * 0.72, 0.43, 0.07), scalp(s * 1.0, 0.30, 0.04), 0.030, o.hair, { flat: 0.45 }); B.lock(scalp(s * 1.5, 0.2, 0.0), scalp(s * 1.6, 0.12, 0.05), scalp(s * 1.45, 0.0, 0.04), 0.016, o.hair, { flat: 0.45 }); }
    for (let i = 0; i < 6; i++) { const a = r() * 6.28; B.lock(V(c[0] + Math.sin(a) * 0.1, c[1] + 0.06, c[2] + Math.cos(a) * 0.1), V(c[0] + Math.sin(a) * 0.16, c[1] + 0.13, c[2] + Math.cos(a) * 0.16), V(c[0] + Math.sin(a + 0.5) * 0.21, c[1] + 0.11 + r() * 0.05, c[2] + Math.cos(a + 0.5) * 0.21), 0.012, o.hair); }
  },
  // Kabir: a soft mop that nobody combed. wet: it hangs
  mop(B, o) {
    const r = rng(11), j = (k) => (r() - 0.5) * k, wet = o.wetHair ? 1 : 0; cap(B, o, usual(0.475, 0.26, 0.04), 0.03);
    const n = B.lite ? 16 : 56; for (let i = 0; i < n; i++) { const a = r() * 6.283, y = lerp(0.42, 0.58, r()), turn = 0.55 + j(0.9); L(B, o, a, y, a + turn, y - 0.10 + j(0.08) + (wet ? -0.05 : 0.05), 0.040 + r() * 0.016, { up: wet ? 0.06 : 0.12 + r() * 0.05, off: 0.02, end: wet ? 0.03 : 0.075 + r() * 0.035 }); }
    const F = B.lite ? 6 : 15; for (let i = 0; i < F; i++) { const a = lerp(-0.95, 0.85, i / (F - 1)); L(B, o, a - 0.25, 0.56, a + 0.22 + j(0.15), (wet ? 0.355 : 0.438) + 0.022 * Math.sin(i * 2.1) + abs(a) * -0.05, 0.043, { up: wet ? 0.075 : 0.135, off: 0.02, end: 0.035, flat: 0.5 }); } // the fringe, always over one brow
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) L(B, o, s * (1.15 + i * 0.22), 0.44, s * (1.2 + i * 0.24), 0.21 + j(0.05), 0.048, { up: 0.07, off: 0.01, end: 0.03 });
    for (let i = 0; i < 8; i++) L(B, o, Math.PI + lerp(-1.2, 1.2, i / 7), 0.34, Math.PI + lerp(-1.25, 1.25, i / 7) + j(0.2), 0.03 + j(0.05), 0.062, { up: 0.07, off: 0.01, end: 0.045 });
    if (!wet) { B.lock(scalp(2.6, 0.57, 0.02), V(-0.02, HY + 0.76, -0.12), V(0.075, HY + 0.80, -0.06), 0.03, o.hair); B.lock(scalp(-2.7, 0.57, 0.02), V(-0.06, HY + 0.74, -0.10), V(-0.12, HY + 0.755, -0.03), 0.026, o.hair); } // two that stand up
  },
  // Sir: thin, combed over with water at 6 a.m.; bare forehead, grey sides
  sir(B, o) {
    cap(B, o, usual(0.515, 0.27, 0.06), 0.012); for (let i = 0; i < 11; i++) { const z = lerp(0.5, 2.4, i / 10); B.lock(scalp(1.15 + i * 0.12, 0.46, 0.012), V(0.02 + 0.01 * i, HY + 0.625, lerp(0.13, -0.15, i / 10)), scalp(-0.85 - i * 0.16, 0.485, 0.016), 0.032, o.hair, { flat: 0.35, tip: 0.3 }); }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) L(B, o, s * (1.22 + i * 0.26), 0.40, s * (1.32 + i * 0.27), 0.20 - i * 0.02, 0.05, { up: 0.034, off: 0.005, end: 0.014, c: o.hair2 || o.hair });
  },
  // Vicky: gel. One wave that stands like a shop sign
  quiff(B, o) {
    cap(B, o, usual(0.475, 0.30, 0.10), 0.018); for (let i = 0; i < 13; i++) { const k = i / 12, x = lerp(0.21, -0.20, k), h = 0.02 + 0.10 * k; B.lock(V(x, HY + 0.49, 0.200), V(x - 0.02, HY + 0.63 + h, 0.31), V(x * 0.8 - 0.04, HY + 0.61 + h * 0.5, -0.02), 0.040 + 0.012 * k, o.hair, { flat: 0.7, tip: 0.15 }); }
    for (let i = 0; i < 12; i++) { const x = lerp(-0.2, 0.2, i / 11); B.lock(V(x, HY + 0.575, 0.06), V(x * 1.05, HY + 0.70, -0.08), V(x * 1.05, HY + 0.42, -0.285), 0.052, o.hair, { flat: 0.5, tip: 0.3 }); }
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) L(B, o, s * (0.95 + i * 0.28), 0.44, s * (1.15 + i * 0.29), 0.30 - (i > 2 ? 0.08 : 0), 0.05, { up: 0.032, off: 0.004, end: 0.012 });
  },
  // Tanvi: a cloud of curls held back by a band
  puff(B, o) {
    cap(B, o, usual(0.455, 0.27, 0.07), 0.02); const r = rng(8), n = B.lite ? 26 : 78; for (let i = 0; i < n; i++) { const a = r() * 6.283, y = lerp(-0.35, 1, r()), R = 0.215 * Math.sqrt(1 - Math.max(0, y) * 0.35), p = V(Math.sin(a) * R * Math.cos(y * 1.2) * 1.45, HY + 0.52 + y * 0.225, -0.13 + Math.cos(a) * R * Math.cos(y * 1.2) * 0.82); if (p.z > 0.10) p.z = 0.10 - r() * 0.06; B.ball(0.062 + r() * 0.03, 'head', o.hair, { at: p.toArray(), kind: KIND.hair, low: 0.7, top: 1.3, n: 9 }); }
    for (let i = 0; i < 30; i++) { const a = lerp(-2.0, 2.0, i / 29); const p = scalp(a, 0.485 - 0.05 * abs(a) * 0.6, 0.03); B.ball(0.021, 'head', o.tie || '#ff6f91', { at: p.toArray(), kind: KIND.gloss, n: 7 }); } // band of beads
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const p = scalp(s * (0.75 + i * 0.2), 0.44 - i * 0.05, 0.02); B.ball(0.030, 'head', o.hair, { at: p.toArray(), kind: KIND.hair, n: 8 }); }
  },
  // Mother: middle parting, low bun, grey at the temples
  amma(B, o) {
    cap(B, o, usual(0.45, 0.26, 0.05), 0.022); for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const k = i / 8; B.lock(V(s * 0.012, HY + lerp(0.47, 0.60, Math.min(1, k * 1.6)), lerp(0.225, -0.14, k)), scalp(s * lerp(0.75, 1.9, k), 0.45, 0.06), scalp(s * lerp(1.45, 2.5, k), 0.17, 0.02), 0.052, k < 0.25 ? o.hair2 || '#8d8790' : o.hair, { flat: 0.45, tip: 0.3 }); }
    B.ball(0.125, 'head', o.hair, { at: [0, HY + 0.13, -0.315], scale: [1.25, 1, 0.8], kind: KIND.hair, low: 0.7, n: 16 }); for (let i = 0; i < 9; i++) B.ball(0.023, 'head', '#fff6ea', { at: [Math.cos(i / 9 * 6.28) * 0.125, HY + 0.13 + Math.sin(i / 9 * 6.28) * 0.10, -0.345], n: 7 });
  },
  short(B, o) { const r = rng(o.seed || 3), j = (k) => (r() - 0.5) * k, n = B.lite ? 12 : 24; cap(B, o, usual(0.475, 0.29, 0.08), 0.028); for (let i = 0; i < n; i++) { const a = r() * 6.283; L(B, o, a, 0.52 + j(0.08), a + 0.35 + j(0.4), 0.45 + j(0.1), 0.06, { up: 0.085, end: 0.05 }); } for (let i = 0; i < 6; i++) { const a = lerp(-0.8, 0.8, i / 5); L(B, o, a - 0.2, 0.55, a + 0.15, 0.452 + j(0.03), 0.050, { up: 0.10, end: 0.04 }); } },
  curly(B, o) { const r = rng(o.seed || 4), n = B.lite ? 30 : 70; cap(B, o, usual(0.45, 0.27, 0.06), 0.03); for (let i = 0; i < n; i++) { const a = r() * 6.283, y = lerp(0.10, 0.59, r() ** 0.7); if (abs(((a + 3.14) % 6.283) - 3.14) < 1.15 && y < 0.46) continue; B.ball(0.056 + r() * 0.025, 'head', o.hair, { at: scalp(a, y, 0.035).toArray(), kind: KIND.hair, low: 0.7, top: 1.25, n: 8 }); } },
  long(B, o) { cap(B, o, usual(0.475, 0.24, 0.0), 0.026); const n = B.lite ? 9 : 18; for (let i = 0; i < n; i++) { const a = Math.PI + lerp(-1.95, 1.95, i / (n - 1)), p = scalp(a, 0.42, 0.02); B.lock(p, scalp(a, 0.12, 0.085), V(p.x * 1.08, HY - 0.26 + 0.05 * Math.sin(i * 1.9), p.z * 0.9 - 0.05), 0.072, o.hair, { flat: 0.5, tip: 0.3 }); } for (const s of [1, -1]) for (let i = 0; i < 4; i++) B.lock(V(0.03 * s, HY + 0.56, 0.16), scalp(s * (0.55 + i * 0.12), 0.49, 0.075), scalp(s * (1.0 + i * 0.13), 0.25 - i * 0.03, 0.035), 0.05, o.hair, { flat: 0.45 }); },
  plait(B, o) { HAIR.amma({ ...B, lite: B.lite, ball() {}, lock: B.lock.bind(B), push: B.push.bind(B) }, { ...o, hair2: o.hair }); for (let i = 0; i < 9; i++) B.ball(0.052 - i * 0.003, i < 3 ? 'head' : 'chest', o.hair, { at: [0.0 + 0.012 * (i % 2 ? 1 : -1), HY + 0.10 - i * 0.072, -0.285 + i * 0.008], scale: [1.15, 0.95, 0.9], kind: KIND.hair, low: 0.7, n: 10 }); B.ball(0.035, 'chest', o.tie || '#ff6f91', { at: [0, HY - 0.56, -0.215] }); },
  pony(B, o) { cap(B, o, usual(0.475, 0.27, 0.06), 0.022); for (let i = 0; i < 7; i++) { const a = lerp(-1.2, 1.2, i / 6); L(B, o, a, 0.44, a * 0.4 + Math.PI * (a > 0 ? 0.8 : -0.8) * 0.5, 0.56, 0.05, { up: 0.045, off: 0.006, end: 0.025 }); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; B.lock(V(Math.cos(a) * 0.03, HY + 0.52, -0.24 + Math.sin(a) * 0.03), V(Math.cos(a) * 0.09, HY + 0.56, -0.42), V(Math.cos(a) * 0.07, HY + 0.12 + (i % 3) * 0.04, -0.40 + Math.sin(a) * 0.05), 0.05, o.hair); } B.ring(0.04, 0.017, 'head', o.tie || '#ffd84a', { at: [0, HY + 0.52, -0.255], rot: [0.5, 0, 0] }); },
  bob(B, o) { cap(B, o, usual(0.475, 0.18, 0.02), 0.03); const n = B.lite ? 12 : 22; for (let i = 0; i < n; i++) { const a = Math.PI + lerp(-2.05, 2.05, i / (n - 1)); B.lock(scalp(a, 0.46, 0.02), scalp(a, 0.26, 0.095), scalp(a * 1.0, 0.035, 0.05), 0.066, o.hair, { flat: 0.5, tip: 0.35 }); } for (let i = 0; i < 8; i++) { const a = lerp(-0.85, 0.85, i / 7); L(B, o, a, 0.56, a, 0.435, 0.052, { up: 0.075, end: 0.028 }); } },
  buzz(B, o) { cap(B, o, usual(0.475, 0.30, 0.10), 0.012); },
  turban(B, o) { const c = o.cloth || '#e0672b'; for (let i = 0; i < 8; i++) { const k = i / 7; B.ring(0.262 - 0.012 * i, 0.052, 'head', c, { at: [0, HY + 0.40 + k * 0.20, -0.02 - k * 0.02], rot: [Math.PI / 2 - 0.16 + k * 0.05, (i % 2 ? 0.10 : -0.10), 0], scale: [1.03, 0.99, 1.0], low: 0.82, top: 1.12 }); } B.ball(0.23, 'head', c, { at: [0, HY + 0.52, -0.03], scale: [1.05, 0.68, 1.0] }); B.lock(V(-0.14, HY + 0.40, 0.23), V(0.0, HY + 0.56, 0.31), V(0.13, HY + 0.42, 0.24), 0.05, c, { kind: 0, tip: 0.6 }); if (o.beard) beard(B, o); },
  hijab(B, o) { const c = o.cloth || '#5f8f8a', N = 40, M = 10, n = V(), q = new THREE.Color(), g = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2 - Math.PI, f = Math.max(0, 1 - abs(a) / 0.98), row = []; for (let k = 0; k <= M; k++) { const y0 = abs(a) < 0.98 ? 0.46 * Math.sqrt(Math.max(0, 1 - (abs(a) / 0.98) ** 2.4)) : -0.02, y = lerp(y0, 0.5999, k / M); row.push(scalp(a, y, k ? 0.045 : 0.0)); } g.push(row); } const put = (p) => { n.set(p.x, (p.y - HY - 0.26), p.z).normalize(); q.set(c).multiplyScalar(0.85 + 0.25 * n.y); B.push(p, n, q, 0, 'head'); }; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) put(g[i + x][k + y]); B.loft([{ y: HY + 0.05, w: 0.26, df: 0.235, db: 0.25, b: 'head' }, { y: HY - 0.04, w: 0.25, d: 0.22, b: ['neck', 'head', 0.4] }, { y: HY - 0.14, w: 0.32, d: 0.225, b: 'chest' }, { y: HY - 0.27, w: 0.33, d: 0.215, b: 'chest' }], { color: c, kind: 0 }); },
};
// Beard and moustaches are clumps as well
export function beard(B, o) { const n = B.lite ? 9 : 17; for (let i = 0; i < n; i++) { const a = lerp(-1.25, 1.25, i / (n - 1)); B.lock(scalp(a, lerp(0.09, 0.22, abs(a) / 1.25), 0.0), scalp(a, 0.05, 0.05), scalp(a * 0.7, -0.015 - 0.03 * (1 - abs(a)), 0.03), 0.052, o.hair, { flat: 0.5 }); } }
export function moustache(B, o, { size = 1, curl = 0.3 } = {}) { for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = HY + 0.168 - i * 0.008; B.lock(V(s * 0.004, y + 0.008, 0.276 - i * 0.002), V(s * 0.052 * size, y + 0.012 - i * 0.006, 0.296), V(s * 0.108 * size, y - 0.018 + curl * 0.06 - i * 0.006, 0.262), 0.021 * size, o.mous || o.hair, { flat: 0.6, tip: 0.1 }); } }
