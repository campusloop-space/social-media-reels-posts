// The ground: a height for every place, moss, a trodden path and damp hollows. Finer near the middle, where the people are.
import * as THREE from 'three';
import { lerp, clamp, ss } from '/lib.js';
import { soil } from './nature-textures.js';
import { V, field, solid } from './nature-geo.js';
import { growMat } from './nature-core.js';

const near = (s) => 0.34 * s + 0.66 * s * s * s; // -1..1 to -1..1, slow in the middle
let mat;
// height(x, z): metres. mask(x, z, y): [path, moss, wet, light], all 0..1. x, z: where the fine part lies.
export function groundMesh({ size = 42, cells = 116, height, mask, x = 0, z = 0 }) {
  const n = cells + 1, g = new THREE.BufferGeometry(), P = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), M = new Float32Array(n * n * 4), C = new Float32Array(n * n * 3).fill(1), F = new Float32Array(n * n * 3), I = [], q = V();
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) { const px = x + near(k / cells * 2 - 1) * size, pz = z + near(j / cells * 2 - 1) * size, y = height(px, pz), e = 0.09; P.set([px, y, pz], i * 3); q.set(height(px - e, pz) - height(px + e, pz), 2 * e, height(px, pz - e) - height(px, pz + e)).normalize(); N.set([q.x, q.y, q.z], i * 3); M.set(mask(px, pz, y), i * 4); if (j < cells && k < cells) { const a = i, b = i + n; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const set = (key, a, s) => g.setAttribute(key, new THREE.BufferAttribute(a, s)); set('position', P, 3); set('normal', N, 3); set('aMask', M, 4); set('color', C, 3); set('aFlex', F, 3); set('uv', new Float32Array(n * n * 2), 2); g.setIndex(I);
  const o = solid(g, (mat ||= growMat('ground', soil(), { relief: 1.1 })), { cast: false }); return o;
}
// A natural forest floor. path: [[x, z], ...] with a width; `shape(x, z, y)` may change the height, `moss` and `wet` 0..1 set the feel.
export function forestFloor({ seed = 1, rough = 0.3, path = null, width = 0.7, shape = null, moss = 0.5, wet = 0.4, size, cells, x, z, bare = null }) {
  const n = field(seed), m = field(seed + 7), d = path ? (px, pz) => { let best = 1e9; for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i], [bx, bz] = path[i + 1], vx = bx - ax, vz = bz - az, k = clamp(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)), e = Math.hypot(px - ax - vx * k, pz - az - vz * k); if (e < best) best = e; } return best; } : () => 1e9;
  const onPath = (px, pz) => 1 - ss(width * 0.55, width * 1.35, d(px, pz) + m(px * 0.9, pz * 0.9) * 0.22);
  const height = (px, pz) => { const p = onPath(px, pz); let y = n(px * 0.16, pz * 0.16, 2) * rough * 1.5 + n(px * 0.7, pz * 0.7, 2) * rough * 0.32; y = lerp(y + n(px * 2.6, pz * 2.6, 2) * 0.035, n(px * 0.16, pz * 0.16) * rough * 1.1 - 0.075 + m(px * 3, pz * 3) * 0.012, p); return shape ? shape(px, pz, y) : y; };
  const mask = (px, pz, y) => { const p = onPath(px, pz), b = bare ? bare(px, pz) : 0, low = clamp(0.5 - n(px * 0.7, pz * 0.7, 2) * 1.3), k = m(px * 0.4, pz * 0.4, 2); return [Math.max(p, b), clamp(moss + k * 0.75 - p * 1.4 - b), clamp(wet * (0.35 + low * 0.9 + p * 0.45)), 0.8 + m(px * 0.22, pz * 0.22) * 0.3 + p * 0.25]; };
  return { mesh: groundMesh({ size, cells, height, mask, x, z }), ground: height, path: onPath, noise: m };
}
