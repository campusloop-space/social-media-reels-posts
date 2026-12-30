// The body of the bird as one smooth solid, in centimetres: feet at the origin, beak towards +z. Feathers, eyes and wings are laid on it.
import * as THREE from 'three';
import { V, rng, lerp, clamp, ss } from '/lib.js';

export const NECK = V(0, 8.5, 0), HEAD = V(0, 11.5, 1.2), CHEST = V(0, 5.6, 1), CORE = V(0, 8.2, 0.3), AXIS = V(0, 0.6, 0.8);
export const TAIL = V(0, 3.2, -4.7), SHOULDER = V(3.0, 7.3, -0.9);
const BLOBS = [ // centre, radii, tilt around x
  [HEAD, V(3.75, 3.5, 3.65), 0], [V(1.75, 10.5, 2.5), V(1.95, 1.8, 1.9), 0], [V(-1.75, 10.5, 2.5), V(1.95, 1.8, 1.9), 0],
  [V(0, 5.5, -0.1), V(4.0, 4.4, 3.85), -0.35], [V(0, 3.9, -2.9), V(2.5, 2.1, 2.8), 0.5], [V(1.55, 2.7, 0.35), V(1.35, 1.6, 1.4), 0], [V(-1.55, 2.7, 0.35), V(1.35, 1.6, 1.4), 0],
];
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
function blob(p, [c, r, tilt]) {
  const x = p.x - c.x; let y = p.y - c.y, z = p.z - c.z;
  if (tilt) { const s = Math.sin(tilt), q = Math.cos(tilt), y2 = y * q - z * s; z = y * s + z * q; y = y2; }
  const a = Math.hypot(x / r.x, y / r.y, z / r.z), b = Math.hypot(x / r.x ** 2, y / r.y ** 2, z / r.z ** 2); return b < 1e-6 ? -r.x : a * (a - 1) / b;
}
export const sdf = (p) => BLOBS.reduce((d, b, i) => (i ? smin(d, blob(p, b), 1.9) : blob(p, b)), 0);
export function normalAt(p, e = 0.06) {
  const q = p.clone(), d = (k) => { q.copy(p); q[k] += e; const a = sdf(q); q[k] -= 2 * e; return a - sdf(q); };
  return V(d('x'), d('y'), d('z')).normalize();
}
function edge(from, dir, far) { // outermost point of the body on a ray
  let a = far; const at = (s) => from.clone().addScaledVector(dir, s); while (a > 0 && sdf(at(a)) > 0) a -= 0.25; if (a <= 0) return null;
  let b = a + 0.25; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (sdf(at(m)) > 0) b = m; else a = m; } return at(a);
}
const [U, W] = [V(1, 0, 0), AXIS.clone().cross(V(1, 0, 0)).normalize()];
export const ray = (th, ph) => AXIS.clone().multiplyScalar(Math.cos(th)).addScaledVector(U, Math.sin(th) * Math.sin(ph)).addScaledVector(W, Math.sin(th) * Math.cos(ph));
export const onBody = (th, ph) => edge(CORE, ray(th, ph), 13);
export const towards = (p) => edge(CORE, p.clone().sub(CORE).normalize(), 13);
export const fromSide = (y, z, side) => edge(V(0, y, z), V(side, 0, 0), 7);
export const headWeight = (p) => ss(6.9, 9.7, p.y + p.z * 0.12);

export function skinGeometry(nu = 64, nv = 48) { // the down under the feathers
  const pos = [], nor = [], w = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = onBody(Math.max(0.001, j / nv * Math.PI * 0.9999), i / nu * Math.PI * 2), n = normalAt(p); w.push(headWeight(p)); p.addScaledVector(n, -0.1); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aHead', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(idx); return g;
}

// Rows of small feathers from the beak over the body to the tail, each row half a feather out of step with the last one.
export function rows(skip, dense = 1) {
  const out = [], r = rng(11); let th = 0.05, row = 0;
  while (th < 3.1) {
    const k = th / Math.PI, len = lerp(lerp(0.5, 1.42, ss(0.16, 0.5, k)), 0.92, ss(0.5, 0.75, k)) / dense, ring = Array.from({ length: 24 }, (_, i) => onBody(th, i / 24 * 2 * Math.PI)), round = ring.reduce((s, p, i) => s + p.distanceTo(ring[(i + 1) % 24]), 0), n = Math.max(6, Math.round(round / (len * 0.62)));
    for (let i = 0; i < n; i++) {
      const ph = (i + (row % 2) / 2 + (r() - 0.5) * 0.22) / n * 2 * Math.PI, p = onBody(th + (r() - 0.5) * 0.012, ph); if (skip(p, len)) continue;
      const nrm = normalAt(p), ahead = onBody(Math.min(3.1, th + 0.06), ph).sub(p).normalize(), tan = ahead.addScaledVector(nrm, -ahead.dot(nrm)).normalize(), far = p.clone().addScaledVector(tan, len), bend = clamp(-(sdf(far.clone()) * -2) / (len * len), -0.1, 0.5), size = len * (0.92 + r() * 0.2);
      out.push({ p, t: tan, n: nrm, len: size, wide: size * 0.44, bend, seed: r(), head: headWeight(p), k });
    }
    th += len * 0.4 / (ring.reduce((s, p) => s + p.distanceTo(CORE), 0) / 24); row++;
  }
  return out;
}
