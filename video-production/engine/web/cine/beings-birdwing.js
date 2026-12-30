// Wings and tail. Folded, every feather lies on the side of the body; open, it hangs on an arm with three joints. In between it moves from one to the other.
import * as THREE from 'three';
import { V, rng, lerp, clamp, ss, smooth } from '/lib.js';
import { Feathers } from './beings-feather.js';
import { SHOULDER, TAIL, fromSide, normalAt } from './beings-birdshape.js';

const DOWN = V(0, -0.72, -0.69), BACK = V(0, 0.69, -0.72), TOP = V(0, 7.9, 2.3), Q = () => new THREE.Quaternion();
const col = (c) => new THREE.Color(c), rad = Math.PI / 180;

// s runs down the folded wing, q from its lower edge to the back
function folded(s, q, side, layer) {
  const c = TOP.clone().addScaledVector(DOWN, s).addScaledVector(BACK, q), hit = fromSide(c.y, c.z, side), p = hit || V(side * Math.max(0.35, 1.5 - s * 0.12), c.y, c.z), n = hit ? normalAt(hit) : V(side, 0.35, 0).normalize(); p.addScaledVector(n, 0.1 + layer); return { p, n };
}
// the folded wing is narrow at the shoulder; u = 0 is its lower edge, 1 the edge on the back
const across = (s, u) => lerp(lerp(-0.7, 0.3, ss(0, 3, s)), lerp(1.2, 3.35, ss(0, 2.8, s)) - Math.max(0, s - 4.5) * 0.3, u);
function layout(side, C) {
  const r = rng(21), out = [], a = (k) => clamp(k), put = (o) => out.push({ seed: r(), soft: 0.5, ...o });
  const primary = 9, second = 9;
  for (let i = 0; i < primary; i++) { const k = i / (primary - 1); put({ row: 'P', k, arm: lerp(0.66, 1, k), back: 0, y: -0.05 - k * 0.02, len: [6.4, 7.0, 7.7, 8.3, 8.8, 9.1, 9.1, 8.6, 7.4][i], wide: 0.62, long: 1, s: lerp(4.4, 3.4, k), u: lerp(0.62, 0.12, k), layer: lerp(0.18, 0.02, k), aim: lerp(-0.02, 0.1, k), soft: 0.12, a: col(C.prim).lerp(col(C.prim2), k), b: col(C.primEdge) }); }
  for (let i = 0; i < second; i++) { const k = i / (second - 1); put({ row: 'S', k, arm: lerp(0.08, 0.63, k), back: 0, y: 0.04, len: lerp(4.4, 5.9, ss(0, 0.6, k)), wide: 0.68, long: 1, s: lerp(3.0, 3.6, k), u: lerp(1, 0.35, k), layer: lerp(0.42, 0.24, k), aim: lerp(-0.1, 0.02, k), soft: 0.15, a: col(C.sec).lerp(col(C.prim), k * 0.6), b: col(C.secEdge) }); }
  const covers = (n, back, len, s0, layer, ca, cb) => { for (let i = 0; i < n; i++) { const k = i / (n - 1); put({ row: 'C', k, arm: lerp(0.02, 0.98, k), back, y: 0.12 + layer * 0.3, len: len * (0.94 + r() * 0.12), wide: len * 0.34, long: 0, s: s0 + Math.abs(k - 0.4) * 0.5, u: 1 - k, layer, aim: 0, soft: 0.35, a: col(ca), b: col(cb) }); } };
  covers(12, 0.25, 2.8, 2.35, 0.5, C.cov1, C.cov1b); covers(11, 0.1, 2.4, 1.45, 0.58, C.cov2, C.cov2b); covers(10, -0.1, 1.8, 0.75, 0.64, C.cov3, C.cov3b); covers(8, -0.3, 1.4, 0.15, 0.68, C.cov3, C.cov3b);
  for (let i = 0; i < 12; i++) { const k = i / 11; put({ row: 'U', k, arm: lerp(0.03, 0.97, k), back: 0.05, y: -0.16, len: 3.0, wide: 1.05, long: 0, s: 2.6, u: 1 - k, layer: 0.02, aim: 0, soft: 0.2, under: 1, a: col(C.under), b: col(C.underB) }); }
  for (let i = 0; i < 9; i++) { const k = i / 8; put({ row: 'U', k, arm: lerp(0.03, 0.97, k), back: -0.28, y: -0.14, len: 1.7, wide: 0.75, long: 0, s: 1.8, u: 1 - k, layer: 0.02, aim: 0, soft: 0.2, under: 1, a: col(C.cov3), b: col(C.cov3b) }); }
  for (const f of out) { // the feather lies as an arc over the body: base, middle and tip touch it
    f.q = across(f.s, f.u); const spot = (k) => folded(f.s + f.len * k, f.q + f.aim * f.len * k, side, f.layer * (1 - 0.4 * k)), h = spot(0), m = spot(0.5), e = spot(1), chord = e.p.clone().sub(h.p), L = chord.length(), t = chord.divideScalar(L), n = h.n.clone().add(m.n).add(e.n); n.addScaledVector(t, -n.dot(t)).normalize();
    const c = clamp(8 * m.p.clone().sub(h.p).sub(e.p.clone().sub(h.p).multiplyScalar(0.5)).dot(n) / (L * L), -0.02, 0.3), up = Math.asin(clamp(c * L / 2, -0.8, 0.8)), t0 = t.clone().multiplyScalar(Math.cos(up)).addScaledVector(n, Math.sin(up)), n0 = n.clone().multiplyScalar(Math.cos(up)).addScaledVector(t, -Math.sin(up)); f.fp = h.p; f.fq = frame(t0, n0); f.fb = c;
  }
  return out;
}
const M = new THREE.Matrix4(); function frame(t, n) { const b = t.clone().cross(n).normalize(); return Q().setFromRotationMatrix(M.makeBasis(b, t, n)); }

export class Wing {
  constructor(side, U, C) { this.side = side; this.list = layout(side, C); this.f = new Feathers(this.list, U, { live: true, nx: 2, ny: 6, shadow: true }); this.mesh = this.f.mesh; }
  // open 0..1, lift: angle of the whole wing (+ up), sweep: forward, twist: nose up, bend: air pressure on the tips, droop: hangs from the shoulder, spread: fingers
  at({ open = 0, lift = 0, sweep = 0, twist = 0, bend = 0, droop = 0, spread = 1, out = 0 }) {
    const s = this.side, e = clamp(open), J = [lerp(-112, -22, e), lerp(58, 26, e), lerp(-92, -10, e)].map((d) => d * rad), L = [3.2, 3.9, 3.0], P = [V()];
    J.forEach((a, i) => P.push(P[i].clone().add(V(Math.cos(a) * L[i], 0, Math.sin(a) * L[i])))); const cut = [0, 0.32, 0.66, 1];
    const armAt = (k) => { const i = k < cut[1] ? 0 : k < cut[2] ? 1 : 2, m = (k - cut[i]) / (cut[i + 1] - cut[i]), p = P[i].clone().lerp(P[i + 1], m); p.y += e * 0.35 * Math.sin(k * 3.1); return p; };
    const wingQ = Q().setFromEuler(new THREE.Euler(-twist, sweep, lift, 'YZX')), side0 = frameWing(), w = smooth(clamp(e / 0.3)), rootQ = side0.slerp(wingQ, smooth(clamp(e / 0.75)));
    const hang = Q().setFromEuler(new THREE.Euler(droop * 0.35, droop * -0.25, -droop * 0.2 + out)), S = V(SHOULDER.x, SHOULDER.y, SHOULDER.z), mir = (v) => (v.x *= s, v);
    this.list.forEach((f, i) => {
      const base = armAt(f.arm), prim = f.row === 'P', angle = prim ? lerp(lerp(86, 92, f.k), lerp(76, 14, Math.pow(f.k, 0.9)) , e * spread) : lerp(90, f.arm > 0.6 ? lerp(84, 34, (f.arm - 0.6) / 0.4) : lerp(98, 84, f.arm / 0.6), e);
      const a = angle * rad, d = V(Math.cos(a), 0, -Math.sin(a)); base.addScaledVector(d, f.back * 1.6 + 0.1); base.y += f.y;
      const n = V(0, f.under ? -1 : 1, 0), oq = mirrorQ(rootQ.clone().multiply(frame(d, n)), s), op = mir(base.applyQuaternion(rootQ).add(S));
      const p = f.fp.clone().lerp(op, w), q = f.fq.clone().slerp(oq, w);
      if (droop || out) { const h = mirrorQ(hang.clone(), s), O = V(SHOULDER.x * s, SHOULDER.y, SHOULDER.z); p.sub(O).applyQuaternion(h).add(O); q.premultiply(h); }
      const t = V(0, 1, 0).applyQuaternion(q), nn = V(0, 0, 1).applyQuaternion(q);
      this.f.put(i, { ...f, p, t, n: nn, len: f.under ? f.len * lerp(0.35, 1, w) : f.len, bend: lerp(f.fb, ((f.long ? 0.03 : 0.06) - bend * (prim ? 0.05 : 0.02)) * (f.under ? -1 : 1), w), lift: lerp(f.long ? 0 : 0.05, f.long ? 0 : 0.03, w) });
    }); this.f.moved();
  }
}
// rest frame of a closed wing: its plane lies on the side of the body, its front edge points to the head
const frameWing = () => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(BACK.clone().multiplyScalar(-1), V(1, 0, 0), DOWN.clone().multiplyScalar(-1)));
// the same turn seen in a mirror at x = 0 (feather frames: across, along, normal)
function mirrorQ(q, s) { return s > 0 ? q : q.set(q.x, -q.y, -q.z, q.w); }

export class Tail {
  constructor(U, C) {
    const r = rng(31); this.list = []; const n = 12;
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, k = Math.floor((n - 1 - i) / 2) / (n / 2 - 1); this.list.push({ k, side, len: [15.5, 13.2, 11, 9, 7.4, 6.2][Math.round(k * 5)], wide: 0.66, long: 1, seed: r(), soft: 0.15, y: (1 - k) * 0.22, a: col(C.tail).lerp(col(C.tail2), k), b: col(C.tailEdge) }); }
    for (let i = 0; i < 9; i++) { const u = (i % 3) - 1; this.list.push({ cover: 1, k: Math.abs(u), side: u || 0.001, len: 3.6 - Math.floor(i / 3) * 0.7, wide: 1.0, long: 0, seed: r(), soft: 0.5, y: 0.35 + Math.floor(i / 3) * 0.12, back: Math.floor(i / 3) * 0.8, a: col(C.cov1), b: col(C.cov1b) }); }
    for (let i = 0; i < 6; i++) { const u = (i % 3) - 1; this.list.push({ cover: 1, under: 1, k: Math.abs(u), side: u || 0.001, len: 3.4 - Math.floor(i / 3) * 0.8, wide: 1.0, long: 0, seed: r(), soft: 0.5, y: -0.55 - Math.floor(i / 3) * 0.15, back: Math.floor(i / 3) * 0.7, a: col(C.under), b: col(C.underB) }); }
    this.f = new Feathers(this.list, U, { live: true, nx: 2, ny: 8, shadow: true }); this.mesh = this.f.mesh;
  }
  at({ lift = 0, fan = 0, swing = 0, bend = 0 }) {
    const q = Q().setFromEuler(new THREE.Euler(lift, swing, 0, 'YXZ')), dir0 = V(0, -0.72, -0.69), up0 = V(0, 0.69, -0.72);
    this.list.forEach((f, i) => {
      const spread = f.side * f.k * (f.cover ? 0.3 : lerp(0.09, 0.85, fan)), d = dir0.clone().multiplyScalar(Math.cos(spread)).add(V(Math.sin(spread), 0, 0)).applyQuaternion(q), n = up0.clone().multiplyScalar(f.under ? -1 : 1).applyQuaternion(q); n.add(V(f.side * f.k * 0.35, 0, 0)).normalize(); n.addScaledVector(d, -n.dot(d)).normalize();
      const p = TAIL.clone().add(V(f.side * f.k * (f.cover ? 0.9 : 0.75), 0, 0)).addScaledVector(up0, f.y).addScaledVector(d, -0.9 - (f.back || 0));
      this.f.put(i, { ...f, p, t: d, n, bend: ((f.cover ? 0.05 : 0.018) + bend) * (f.under ? -1 : 1), lift: f.cover ? 0.02 : 0 });
    }); this.f.moved();
  }
}
