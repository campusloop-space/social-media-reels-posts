// Builds the shapes of plants: bent leaves, tubes that follow a curve, cards and blades, all in one buffer with wind and glow data.
import * as THREE from 'three';
import { rng, lerp, clamp, smooth } from '/lib.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const tint = (c, k = 1) => { const q = new THREE.Color(c); return [q.r * k, q.g * k, q.b * k]; };
const WHITE = [1, 1, 1], ALL = [0, 0, 1, 1];

export class Geo {
  constructor() { Object.assign(this, { p: [], n: [], u: [], c: [], f: [], i: [], anchor: null }); }
  get tris() { return this.i.length / 3; }
  vert(p, n, u, v, c = WHITE, flex = 0, phase = 0, glow = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.f.push(flex, phase, glow); return this.p.length / 3 - 1; }
  // A surface of rows and columns. pos(i, j) gives a place, at(i, j) gives {u, v, c, flex, phase, glow}; `ring` closes the columns.
  patch(rows, cols, pos, at, { ring = false } = {}) {
    const P = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) P.push(pos(i / rows, ring && j === cols ? 0 : j / cols)); const w = cols + 1, q = (i, j) => P[clamp(i, 0, rows) * w + (ring ? ((j % cols) + cols) % cols : clamp(j, 0, cols))], a = V(), b = V(), first = this.p.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { a.subVectors(q(i + 1, j), q(i - 1, j)); b.subVectors(q(i, j + 1), q(i, j - 1)); const n = V().crossVectors(a, b); if (n.lengthSq() < 1e-14) n.set(0, 1, 0); n.normalize(); const s = at(i / rows, j / cols, P[i * w + j]); this.vert(P[i * w + j], n, s.u, s.v, s.c, s.flex, s.phase, s.glow); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const k = first + i * w + j; this.i.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
    return this;
  }
  // A tube along points. r(k, angle, y) is its radius; k runs from 0 to 1.
  tube(points, r, { sides = 7, rows = points.length - 1, around = 1, tall = 0.5, c = () => WHITE, flex = () => 0, phase = 0, glow = 0, spot = null } = {}) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'), len = curve.getLength(), F = Array.from({ length: rows + 1 }, (_, i) => ({ p: curve.getPoint(i / rows), t: curve.getTangent(i / rows) })); let n = V(1, 0, 0); if (Math.abs(F[0].t.x) > 0.85) n = V(0, 0, 1);
    for (const f of F) { n = n.clone().addScaledVector(f.t, -n.dot(f.t)).normalize(); f.n = n; f.b = V().crossVectors(f.n, f.t).normalize(); }
    const radius = typeof r === 'function' ? r : () => r;
    return this.patch(rows, sides, (k, a) => { const f = F[Math.round(k * rows)], q = a * Math.PI * 2, R = radius(k, q, f.p.y); return f.p.clone().addScaledVector(f.n, Math.cos(q) * R).addScaledVector(f.b, Math.sin(q) * R); }, (k, a) => ({ u: spot ? spot[0] : a * around, v: spot ? spot[1] : k * len * tall, c: c(k, a * Math.PI * 2), flex: flex(k), phase, glow }), { ring: true });
  }
  // One bent leaf. It leaves its root at the angle `up0` and ends at `up1` (radians above the horizon); `fold` lifts both sides.
  leaf({ at = V(), yaw = 0, up0 = 1, up1 = -0.4, len = 1, wid = 0.3, rect = ALL, segs = 5, fold = 0.25, roll = 0, c0 = WHITE, c1 = WHITE, flex0 = 0, flex1 = 0.3, phase = 0, glow = 0, glowTip = glow, narrow = null, soft = 0 }) {
    let p = at.clone(); const rows = [], [u0, v0, u1, v1] = rect, up = V(0, 1, 0);
    for (let i = 0; i <= segs; i++) { const k = i / segs, a = lerp(up0, up1, k ** 0.8), y = yaw + roll * k, d = V(Math.sin(y) * Math.cos(a), Math.sin(a), Math.cos(y) * Math.cos(a)); rows.push([p.clone(), d, V(Math.cos(y), 0, -Math.sin(y))]); p = p.clone().addScaledVector(d, len / segs); }
    const first = this.p.length / 3;
    rows.forEach(([q, d, s], i) => { const k = i / segs, n = V().crossVectors(d, s), w = wid / 2 * (narrow ? narrow(k) : 1), c = [0, 1, 2].map((m) => lerp(c0[m], c1[m], k)), fl = lerp(flex0, flex1, k); for (const e of [-1, 0, 1]) this.vert(q.clone().addScaledVector(s, e * w).addScaledVector(n, Math.abs(e) * fold * w), n.clone().addScaledVector(s, -e * fold).lerp(up, soft).normalize(), lerp(u0, u1, (e + 1) / 2), lerp(v0, v1, k), c, fl, phase + e * 0.02, lerp(glow, glowTip, k)); });
    for (let i = 0; i < segs; i++) for (let j = 0; j < 2; j++) { const k = first + i * 3 + j; this.i.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); }
    return this;
  }
  // A flat picture of many leaves, shaded as a part of a round crown with its middle at `heart`.
  card({ at, w, h = w, rect = ALL, yaw = 0, pitch = 0, roll = 0, heart = null, c = WHITE, flex = 0, phase = 0, hang = false }) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), [u0, v0, u1, v1] = rect, k = [], face = V(0, 0, 1).applyQuaternion(q);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = V(x * w / 2, hang ? (y - 1) * h / 2 : y * h / 2, 0).applyQuaternion(q).add(at), n = heart ? p.clone().sub(heart).normalize().addScaledVector(face, 0.12).normalize() : face, low = y < 0; k.push(this.vert(p, n, x < 0 ? u0 : u1, low ? v0 : v1, c, hang ? (low ? flex : 0) : flex, phase)); }
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); return this;
  }
  // A blade of grass: three triangles, bent, no texture.
  blade({ at, yaw, h, w = 0.02, lean = 0.4, c0, c1, flex = 0.35, phase = 0, glow = 0 }) {
    const s = V(Math.cos(yaw), 0, -Math.sin(yaw)), d = V(Math.sin(yaw), 0, Math.cos(yaw)), n = V(d.x * 0.5, 0.85, d.z * 0.5).normalize(), P = (k, e) => at.clone().addScaledVector(d, lean * h * k * k).addScaledVector(s, e * w).add(V(0, h * (k - k * k * lean * 0.3), 0)), mid = c0.map((x, i) => lerp(x, c1[i], 0.5));
    const a = this.vert(P(0, -1), n, 0, 0, c0, 0, phase), b = this.vert(P(0, 1), n, 1, 0, c0, 0, phase), e = this.vert(P(0.55, -0.72), n, 0, 0.5, mid, flex * 0.5, phase, glow * 0.3), f = this.vert(P(0.55, 0.72), n, 1, 0.5, mid, flex * 0.5, phase, glow * 0.3), g = this.vert(P(1, 0), n, 0.5, 1, c1, flex, phase, glow); this.i.push(a, b, e, b, f, e, e, f, g); return this;
  }
  // Adds a finished three.js shape (mushroom caps, stones).
  shape(g, m, c = () => WHITE, extra = {}) { const q = g.clone().applyMatrix4(m), P = q.attributes.position, N = q.attributes.normal, T = q.attributes.uv, first = this.p.length / 3, p = V(), n = V(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); this.vert(p, n, T ? T.getX(i) : 0, T ? T.getY(i) : 0, c(p, n, i), extra.flex ? extra.flex(p) : 0, extra.phase || 0, extra.glow ? extra.glow(p, n) : 0); } const I = q.index; if (I) for (let i = 0; i < I.count; i++) this.i.push(first + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(first + i); return this; }
  build() { const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); set('position', this.p, 3); set('normal', this.n, 3); set('uv', this.u, 2); set('color', this.c, 3); set('aFlex', this.f, 3); if (this.anchor) set('aAnchor', this.anchor, 2); g.setIndex(this.i); return g; }
}

// Smooth noise over the ground, -1 to 1, and its sum of octaves.
export function field(seed) {
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
  const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
  return (x, y, octaves = 1) => { let s = 0, a = 1, k = 0; for (let o = 0; o < octaves; o++) { s += one(x * 2 ** o + o * 17.3, y * 2 ** o) * a; k += a; a *= 0.5; } return s / k; };
}

export function solid(geo, mat, { cast = true, receive = true } = {}) { const o = new THREE.Mesh(geo.isBufferGeometry ? geo : geo.build(), mat); o.castShadow = cast; o.receiveShadow = receive; o.customDepthMaterial = mat.userData.depth; return o; }
// The stage: only plants inside this ellipse [x, z, rx, rz] cast shadows, so a low sun still reaches the people. Set while a place is built.
export const CAST = { core: null };
// Many copies of one plant. list: [{x, y, z, s, yaw, lean, tall, c}]; c is a colour or [r, g, b].
export function many(geo, mat, list, { cast = true, receive = true, seed = 1, vary = 0.22 } = {}) {
  const r = rng(seed), o = new THREE.InstancedMesh(geo.isBufferGeometry ? geo : geo.build(), mat, Math.max(1, list.length)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); o.count = list.length;
  const on = (l) => !CAST.core || Math.hypot((l.x - CAST.core[0]) / CAST.core[2], (l.z - CAST.core[1]) / CAST.core[3]) < 1, dice = new Map(list.map((l) => [l, [r(), r(), r()]])), shade = cast ? list.filter(on) : [], order = cast ? [...shade, ...list.filter((l) => !on(l))] : list; // dice by plant, not by order: trunk and crown turn alike
  order.forEach((l, i) => { const s = l.s ?? 1, [turn, light, warm] = dice.get(l); q.setFromEuler(new THREE.Euler(l.lean ? l.lean * 0.7 : 0, l.yaw ?? turn * 6.283, l.lean || 0, 'YXZ')); o.setMatrixAt(i, M.compose(V(l.x, l.y, l.z), q, V(s, s * (l.tall ?? 1), s))); const k = 1 - vary / 2 + light * vary, w = (warm - 0.5) * vary; if (Array.isArray(l.c)) c.setRGB(...l.c); else c.set(l.c || '#ffffff'); o.setColorAt(i, c.setRGB(c.r * (k + w), c.g * k, c.b * (k - w * 0.8))); });
  o.castShadow = shade.length > 0; o.onBeforeShadow = () => { o.count = shade.length; }; o.onAfterShadow = () => { o.count = list.length; }; o.receiveShadow = receive; o.customDepthMaterial = mat.userData.depth; o.computeBoundingSphere(); o.boundingSphere.radius += 0.6; return o;
}
