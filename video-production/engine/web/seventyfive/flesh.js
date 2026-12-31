// Flesh: collects every piece of one person (skin, cloth, hair, buttons) into ONE skinned mesh, so a person is one draw call.
// All pieces are given in the rest pose, in the space of the whole person: feet on y = 0, face to +z, arms hanging, his or her left is +x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, lerp } from '/lib.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// KIND of surface, read by skin.js: how it shines and which pattern it has
export const KIND = { cloth: 0, knit: 1, denim: 2, skin: 3, hair: 4, rubber: 5, metal: 6, gloss: 7, face: 8, check: 9, stripe: 10, wool: 11 };
// Where the joints are in the rest pose
export const JOINT = {
  hips: [null, 0, 0.90, 0], torso: ['hips', 0, 0.94, 0], chest: ['torso', 0, 1.20, 0], neck: ['chest', 0, 1.50, 0], head: ['neck', 0, 1.57, 0.005],
  ...Object.fromEntries([['L', 1], ['R', -1]].flatMap(([k, s]) => [
    ['arm' + k, ['chest', s * 0.33, 1.415, 0]], ['fore' + k, ['arm' + k, s * 0.33, 1.135, 0]], ['hand' + k, ['fore' + k, s * 0.33, 0.875, 0]],
    ['index' + k, ['hand' + k, s * 0.33, 0.775, 0.026]], ['indexTip' + k, ['index' + k, s * 0.33, 0.728, 0.026]],
    ['trio' + k, ['hand' + k, s * 0.33, 0.775, -0.018]], ['trioTip' + k, ['trio' + k, s * 0.33, 0.728, -0.018]], ['thumb' + k, ['hand' + k, s * 0.32, 0.835, 0.045]],
    ['thigh' + k, ['hips', s * 0.125, 0.90, 0]], ['shin' + k, ['thigh' + k, s * 0.125, 0.50, 0]], ['foot' + k, ['shin' + k, s * 0.125, 0.12, 0]],
  ])),
};
export const BONES = Object.keys(JOINT);
const ID = Object.fromEntries(BONES.map((n, i) => [n, i]));
const shapes = new Map(), shared = (k, f) => { if (!shapes.has(k)) shapes.set(k, f()); return shapes.get(k); };
const spow = (c, e) => Math.sign(c) * Math.abs(c) ** e;

export class Flesh {
  constructor({ lite = false } = {}) { this.p = []; this.n = []; this.c = []; this.k = []; this.si = []; this.sw = []; this.lite = lite; }
  push(P, N, c, kind, b) { this.p.push(P.x, P.y, P.z); this.n.push(N.x, N.y, N.z); this.c.push(c.r, c.g, c.b); this.k.push(kind); const [a, d, k] = Array.isArray(b) ? b : [b, b, 0]; this.si.push(ID[a], ID[d], 0, 0); this.sw.push(1 - k, k, 0, 0); }
  // A smooth body part: cross-sections from first to last. ring: {y, w, d | df, db (depth in front, behind), x, z, p (2 round .. 5 boxy), b: bone or [boneA, boneB, share of B], c: colour}
  loft(rings, { color = '#888', kind = 0, seg = 22, sub = 3, dir = null, shade = 0.12 } = {}) {
    if (this.lite) { seg = Math.max(8, Math.round(seg * 0.5)); sub = Math.max(1, sub - 2); }
    const R = rings.map((r) => ({ x: 0, z: 0, p: 2.4, df: r.d, db: r.d, ...r })), n = (R.length - 1) * sub + 1, grid = [], C = new THREE.Color(), fields = ['y', 'w', 'df', 'db', 'x', 'z', 'p'];
    const at = (i) => R[clamp(i, 0, R.length - 1)], cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
    for (let i = 0; i < n; i++) {
      const f = i / sub, j = Math.min(R.length - 2, Math.floor(f)), t = f - j, q = {}; for (const k of fields) q[k] = R[j].sharp || R[j + 1].sharp ? lerp(at(j)[k], at(j + 1)[k], t) : cat(at(j - 1)[k], at(j)[k], at(j + 1)[k], at(j + 2)[k], t); q.w = Math.max(q.w, 0.0005); q.df = Math.max(q.df, 0.0005); q.db = Math.max(q.db, 0.0005);
      const A = R[j].b, B = R[j + 1].b, w = {}; for (const [b, s] of [[A, 1 - t], [B, t]]) { const [m, o, k] = Array.isArray(b) ? b : [b, b, 0]; w[m] = (w[m] || 0) + s * (1 - k); w[o] = (w[o] || 0) + s * k; } const two = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 2), sum = two.reduce((s, e) => s + e[1], 0), bone = two[1] ? [two[0][0], two[1][0], two[1][1] / sum] : two[0][0];
      const own = t < 0.5 ? R[j].c : R[j + 1].c, row = []; for (let s = 0; s < seg; s++) { const a = s / seg * TAU, c = spow(Math.cos(a), 2 / q.p), e = spow(Math.sin(a), 2 / q.p); row.push(V(q.x + q.w * c, q.y, q.z + (e > 0 ? q.df : q.db) * e)); } grid.push({ row, bone, own, f: i / (n - 1) });
    }
    if (dir) grid.forEach((g) => g.row.forEach((p) => dir(p))); // bends the finished part
    const N = grid.map((g) => g.row.map(() => V())), a = V(), b = V(), c = V(), up = R.at(-1).y > R[0].y ? 1 : -1;
    const face = (i, j, k, l, m, o) => { const A = grid[i].row[j], B = grid[k].row[l], D = grid[m].row[o]; a.subVectors(B, A); b.subVectors(D, A); c.crossVectors(a, b).multiplyScalar(up); N[i][j].add(c); N[k][l].add(c); N[m][o].add(c); }, tris = [];
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < seg; s++) { const e = (s + 1) % seg; tris.push([i, s, i + 1, s, i, e], [i, e, i + 1, s, i + 1, e]); }
    tris.forEach((q) => face(...q)); N.forEach((r) => r.forEach((v) => v.normalize()));
    const put = (i, s, nn) => { const g = grid[i], P = g.row[s], h = 1 + shade * (g.f - 0.5) * up; if (typeof color === 'function') C.set(color(P, g.f, N[i][s])); else C.set(g.own || color); C.multiplyScalar(h); this.push(P, nn || N[i][s], C, kind, g.bone); };
    for (const [i, j, k, l, m, o] of tris) { if (up > 0) { put(i, j); put(k, l); put(m, o); } else { put(i, j); put(m, o); put(k, l); } }
    for (const [i, dn] of [[0, -up], [n - 1, up]]) { const g = grid[i], mid = g.row.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / seg), nn = V(0, dn, 0); if (g.row[0].distanceTo(mid) < 0.002) continue; for (let s = 0; s < seg; s++) { const e = (s + 1) % seg, k = (P) => { C.set(typeof color === 'function' ? color(P, g.f, nn) : g.own || color); C.multiplyScalar(0.86); this.push(P, nn, C, kind, g.bone); }; if (dn > 0) { k(mid); k(g.row[e]); k(g.row[s]); } else { k(mid); k(g.row[s]); k(g.row[e]); } } }
    return this;
  }
  // Any geometry, fixed to one bone. at: [x, y, z], rot: [x, y, z], scale: number or [x, y, z]
  geo(g0, bone, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, kind = 0, low = 0.9, top = 1.06 } = {}) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, S = Array.isArray(scale) ? scale : [scale, scale, scale], M = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), V(...S)), NM = new THREE.Matrix3().getNormalMatrix(M), p = V(), n = V(), c = new THREE.Color(), base = new THREE.Color(typeof color === 'function' ? '#fff' : color);
    g.computeBoundingBox(); const { min, max } = g.boundingBox, H = Math.max(1e-5, max.y - min.y);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const h = lerp(low, top, (p.y - min.y) / H); if (typeof color === 'function') c.set(color(p)); else c.copy(base); c.multiplyScalar(h); p.applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); this.push(p, n, c, kind, bone); } return this;
  }
  box(w, h, d, bone, color, o = {}) { const r = Math.min(o.r ?? 0.02, w / 2.1, h / 2.1, d / 2.1), s = this.lite ? 1 : 2; return this.geo(shared(['b', w, h, d, r, s].join(), () => new RoundedBoxGeometry(w, h, d, s, r)), bone, color, o); }
  ball(r, bone, color, o = {}) { const n = this.lite ? 8 : o.n || 14; return this.geo(shared(['s', r, n].join(), () => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7))), bone, color, o); }
  cyl(r0, r1, h, bone, color, o = {}) { const n = this.lite ? 7 : o.n || 12; return this.geo(shared(['c', r0, r1, h, n].join(), () => new THREE.CylinderGeometry(r1, r0, h, n)), bone, color, o); }
  ring(R, r, bone, color, o = {}) { return this.geo(shared(['t', R, r, o.arc].join(), () => new THREE.TorusGeometry(R, r, this.lite ? 5 : 8, this.lite ? 12 : 22, o.arc)), bone, color, o); }
  tube(pts, r, bone, color, o = {}) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), o.seg || (this.lite ? 6 : 18), r, this.lite ? 4 : o.n || 6), bone, color, { low: 1, top: 1, ...o }); }
  // A clump of hair: thick in the middle, pointed at the end. flat: how flat it lies
  lock(p0, p1, p2, r0, color, { bone = 'head', flat = 0.6, tip = 0.02, kind = KIND.hair } = {}) {
    const c = new THREE.QuadraticBezierCurve3(p0, p1, p2), N = this.lite ? 4 : 7, M = this.lite ? 4 : 6, g = [], C = new THREE.Color(color), D = C.clone().multiplyScalar(0.72), L = C.clone().multiplyScalar(1.28), q = new THREE.Color();
    for (let i = 0; i <= N; i++) { const k = i / N, p = c.getPoint(k), t = c.getTangent(k), out = V(p.x, 0.35, p.z).normalize(), a = V().crossVectors(t, out).normalize(), b = V().crossVectors(a, t), r = r0 * lerp(1, tip, k ** 1.9) * (0.7 + 0.5 * Math.sin(k * Math.PI)); g.push(Array.from({ length: M }, (_, j) => { const w = j / M * TAU, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w) / flat).normalize(); return [p.clone().addScaledVector(a, Math.cos(w) * r).addScaledVector(b, Math.sin(w) * r * flat), n, k]; })); }
    const put = ([p, n, k]) => { q.copy(D).lerp(L, clamp(0.35 + 0.5 * n.y + 0.25 * k)); this.push(p, n, q, kind, bone); };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const e = (j + 1) % M, A = g[i][j], B = g[i][e], X = g[i + 1][j], Y = g[i + 1][e]; const turn = V().crossVectors(V().subVectors(B[0], A[0]), V().subVectors(X[0], A[0])).dot(A[1]) > 0; for (const v of turn ? [A, B, X, B, Y, X] : [A, X, B, B, X, Y]) put(v); }
    return this;
  }
  get tris() { return this.count ?? this.p.length / 9; }
  geometry() { if (this.done) return this.done; const g = this.done = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('kind', this.k, 1); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); f('skinWeight', this.sw, 4); g.computeBoundingSphere(); this.count = this.p.length / 9; this.p = this.n = this.c = this.k = this.si = this.sw = null; return g; }
}

// The joints of one person as bones. rest: matrices are taken from JOINT, so every bone has no turn of its own in the rest pose.
export function skeleton() {
  const bone = {}; for (const [n, [up, x, y, z]] of Object.entries(JOINT)) { const b = bone[n] = new THREE.Bone(); b.name = n; if (up) { const q = JOINT[up]; b.position.set(x - q[1], y - q[2], z - q[3]); bone[up].add(b); } else b.position.set(x, y, z); }
  bone.hips.updateMatrixWorld(true); return { bone, skeleton: new THREE.Skeleton(BONES.map((n) => bone[n])) };
}
