// Loose cloth and hair without a simulation: threads are laid from their root, link by link, each link pulled by the
// weight, the wind and slow waves of the moment, pushed out of legs, body and ground. The same time gives the same picture.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from '/lib.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Things in the way: capsules between bones, in the frame of the person.
export function obstacles(body, { legs = true, torso = true, arms = false, head = false } = {}) {
  const u = body.b.u, at = (n) => body.at(n), out = [], cap = (a, b, r, r2 = r) => out.push({ a, b, r: r * u, r2: r2 * u });
  if (legs) { const L = ['L', 'R'].map((s) => [at('upperLeg' + s), at('lowerLeg' + s), at('foot' + s), at('toeBase' + s)]); for (const [h, k, f, t] of L) { cap(h, k, 0.092, 0.064); cap(k, f, 0.062, 0.046); cap(f, t, 0.046, 0.036); } const m = (i) => L[0][i].clone().add(L[1][i]).multiplyScalar(0.5); if (L[0][1].distanceTo(L[1][1]) < 0.42 * u) cap(m(0), m(1), 0.075, 0.055); }
  if (torso) { cap(at('hips'), at('spine'), 0.120, 0.105); cap(at('spine'), at('upperChest'), 0.105, 0.112); cap(at('upperArmL').lerp(at('upperArmR'), 0.12), at('upperArmR').lerp(at('upperArmL'), 0.12), 0.062); }
  if (arms) for (const s of ['L', 'R']) { cap(at('upperArm' + s), at('lowerArm' + s), 0.045, 0.040); cap(at('lowerArm' + s), at('hand' + s), 0.036, 0.028); }
  if (head) out.push({ a: at('head').add(V(0, 0.09 * u, 0.012 * u).applyQuaternion(body.w.head)), b: at('head').add(V(0, 0.10 * u, 0.0).applyQuaternion(body.w.head)), r: 0.098 * u, r2: 0.098 * u });
  return out;
}
const AB = V(), AP = V();
function push(p, caps, gap) { for (const c of caps) { AB.subVectors(c.b, c.a); AP.subVectors(p, c.a); const k = clamp(AP.dot(AB) / Math.max(1e-6, AB.lengthSq())), r = lerp(c.r, c.r2, k) + gap; AP.addScaledVector(AB, -k); const d = AP.length(); if (d < r) p.addScaledVector(d > 1e-5 ? AP.multiplyScalar(1 / d) : AP.set(0, 0, 1), r - d); } }

// air: {wind: V (frame of the person), sea: 0..1 as if under water, floor: height of the ground}
function pull(out, t, j, m, seed, air, amp) {
  const f = (j + 1) / m, w = air.sea; out.set(0, -1, 0); if (w) { out.y = lerp(-1, -0.42, w); out.z -= 0.30 * w * f; }
  const s = lerp(1.9, 0.75, w), a = amp * lerp(0.35, 1.0, f) * lerp(1, 3.4, w); out.x += a * (Math.sin(t * s + seed * 1.3 - j * 0.55) + 0.5 * Math.sin(t * s * 1.7 + seed * 2.9 - j * 0.3)); out.z += a * 0.8 * Math.cos(t * s * 0.83 + seed * 1.9 - j * 0.5); if (w) out.y += a * 0.7 * Math.sin(t * s * 0.6 + seed * 2.3 - j * 0.42);
  if (air.wind) { const g = 0.72 + 0.38 * Math.sin(t * 2.3 + seed * 0.7 - j * 0.35) + 0.25 * noise(t * 1.6 + seed * 0.21, 3); out.addScaledVector(air.wind, f * g); } return out.normalize();
}

// A sheet of n threads with m links. roots: [{p, out, bones: [[name, weight]]}] in rest coordinates.
export class Sheet {
  constructor(rig, { roots, m = 12, len, closed = true, soft = 0.55, flare = 0.25, amp = 0.05, gap = 0.012, folds = 11, fold = 0.012, caps = {}, tight = 2, seed = 0, tone = 0, lead = null, crumple = 0.40, sleeve = false }) {
    Object.assign(this, { rig, roots, m, closed, soft, flare, amp, gap, folds, fold, caps, tight, seed, lead, crumple, sleeve }); const n = this.n = roots.length, cols = closed ? n + 1 : n, pos = new Float32Array(cols * (m + 1) * 3), uv = [], rest = [], idx = [], ton = []; this.cols = cols; this.len = roots.map((r, i) => (typeof len === 'function' ? len(i / (closed ? n : n - 1), r) : len));
    for (let i = 0; i < cols; i++) { const r = roots[i % n]; for (let j = 0; j <= m; j++) { const v = j / m; uv.push(i / (cols - 1), v); rest.push(r.p.x + r.out.x * flare * this.len[i % n] * v, r.p.y - this.len[i % n] * v, r.p.z + r.out.z * flare * this.len[i % n] * v); ton.push(tone); if (i < cols - 1 && j < m) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } } }
    const g = this.geometry = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('rest', F(rest, 3)); g.setAttribute('tone', F(ton, 1)); g.setIndex(idx);
    this.pts = roots.map(() => Array.from({ length: m + 1 }, () => V())); this.k = 1;
  }
  solve(t, body, air) {
    const { rig, n, m, pts } = this, caps = obstacles(body, this.caps), lying = 1 - Math.abs(V(0, 1, 0).applyQuaternion(body.w.hips).y), P = V(), D = V(), G = V(), O = V(), M = new THREE.Matrix4(), q = V(), floor = air.floor ?? 0;
    for (let i = 0; i < n; i++) {
      const r = this.roots[i]; P.set(0, 0, 0); O.set(0, 0, 0); for (const [b, w] of r.bones) { const B = rig.bone[b], a = rig.at[b]; P.addScaledVector(q.set(r.p.x - a[0], r.p.y - a[1], r.p.z - a[2]).applyMatrix4(B.matrixWorld), w); O.addScaledVector(q.copy(r.out).applyQuaternion(body.w[b] || B.getWorldQuaternion(new THREE.Quaternion())), w); }
      // the upper side of a wide sleeve lies on the arm, only the lower side hangs
      const over = this.sleeve ? smooth(clamp(O.y * 0.8 + 0.45)) : 0; pts[i][0].copy(P); const L = this.len[i] / m * (1 - 0.36 * over); D.copy(this.lead ? q.copy(r.lead || this.lead).applyQuaternion(body.w[r.bones[0][0]]) : q.set(0, -1, 0).applyQuaternion(body.w[r.bones[0][0]])).addScaledVector(O, this.flare).normalize(); const seed = this.seed + (this.closed ? Math.sin(i / n * Math.PI * 2) * 2.0 : i / n * 3.0) + (this.closed ? Math.cos(i / n * Math.PI * 4) * 0.7 : 0);
      for (let j = 0; j < m; j++) {
        pull(G, t, j, m, seed, air, this.amp).addScaledVector(O, this.flare * (1 - 0.35 * j / m)).normalize(); D.lerp(G, this.soft * (1 - 0.8 * lying) * (1 - 0.90 * over)).normalize(); const p = pts[i][j + 1].copy(pts[i][j]).addScaledVector(D, L);
        for (let h = 0; h < 2; h++) { push(p, caps, this.gap); if (p.y < floor + 0.006) { p.y = floor + 0.006 + 0.004 * ((i * 7 + j * 3) % 3); D.copy(p).sub(pts[i][j]); const flat = Math.hypot(D.x, D.z), want = this.crumple * Math.sqrt(Math.max(0, L * L - D.y * D.y)); if (flat < want || flat > want * 1.05) { // cloth on the ground lies in small heaps, not stretched out
          const e = flat > 1e-4 ? want / flat : 0; if (e) { p.x = pts[i][j].x + D.x * e; p.z = pts[i][j].z + D.z * e; } else p.addScaledVector(O, want); } } else { D.copy(p).sub(pts[i][j]); p.copy(pts[i][j]).addScaledVector(D, L / Math.max(1e-5, D.length())); } }
        D.copy(p).sub(pts[i][j]).normalize();
      }
    }
    const at = (i) => (this.closed ? (i + n) % n : clamp(i, 0, n - 1));
    for (let s = 0; s < this.tight; s++) for (let j = 1; j <= m; j++) { const row = pts.map((c) => c[j].clone()); for (let i = 0; i < n; i++) { const p = pts[i][j]; p.addScaledVector(row[at(i - 1)], 0.5).addScaledVector(row[at(i + 1)], 0.5).multiplyScalar(0.5); } }
    for (let i = 0; i < n; i++) for (let j = 1; j <= m; j++) { push(pts[i][j], caps, this.gap * 0.7); if (pts[i][j].y < floor + 0.004) pts[i][j].y = floor + 0.004; }
    const A = this.geometry.attributes.position, N = this.geometry.attributes.normal, u = V(), v = V(); const wave = (i, j) => this.fold * Math.min(1, j / m * 1.8) * (Math.sin(i / n * Math.PI * 2 * this.folds + Math.sin(i * 1.7) * 0.6 + 0.25 * Math.sin(t * 0.8 + i)) + 0.35 * Math.sin(i / n * Math.PI * 2 * this.folds * 2.3 + 1));
    const out = pts.map((c, i) => c.map((p, j) => { u.copy(pts[at(i + 1)][j]).sub(pts[at(i - 1)][j]); v.copy(c[Math.min(m, j + 1)]).sub(c[Math.max(0, j - 1)]); const w = wave(i, j), q = p.clone().addScaledVector(v.cross(u).normalize(), w), low = floor + 0.008; if (p.y < low + 0.03) { q.copy(p); q.y = Math.max(low, p.y) + (w + this.fold) * 0.55 + 0.005 * (1 + Math.sin(i * 0.8 + j * 0.9)); } return q; }));
    for (let i = 0; i < this.cols; i++) for (let j = 0; j <= m; j++) { const p = out[at(i)][j]; A.setXYZ(i * (m + 1) + j, p.x, p.y, p.z); u.copy(out[at(i + 1)][j]).sub(out[at(i - 1)][j]); v.copy(out[at(i)][Math.min(m, j + 1)]).sub(out[at(i)][Math.max(0, j - 1)]); v.cross(u).normalize(); N.setXYZ(i * (m + 1) + j, v.x, v.y, v.z); }
    A.needsUpdate = N.needsUpdate = true;
  }
}
// n roots around the body at height y of a geometry in rest pose; from..to in turns, 0 is the front, 0.25 the left side
export function ringRoots(geo, y, n, { from = 0, to = 1, closed = true, grow = 0.004, bones = [['hips', 0.5], ['spine', 0.5]], near = 0.022, limit = 0.26 } = {}) {
  const p = geo.attributes.position, hit = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < near && Math.abs(p.getX(i)) < limit) hit.push([p.getX(i), p.getZ(i)]); if (hit.length < 6) throw new Error('nothing at height ' + y);
  const z0 = (Math.max(...hit.map((h) => h[1])) + Math.min(...hit.map((h) => h[1]))) / 2; const reach = (a) => { let best = 0; for (const [x, z] of hit) { const d = Math.atan2(Math.sin(Math.atan2(x, z - z0) - a), Math.cos(Math.atan2(x, z - z0) - a)); if (Math.abs(d) < 0.30) best = Math.max(best, Math.hypot(x, z - z0) * Math.cos(d)); } return best; };
  const raw = Array.from({ length: 64 }, (_, i) => reach(i / 64 * Math.PI * 2)), R = (a) => { const q = ((a / (Math.PI * 2)) % 1 + 1) % 1 * 64, s = [-2, -1, 0, 1, 2, 3].map((d) => raw[(Math.floor(q) + d + 64) % 64]); return s.reduce((x, w) => x + w, 0) / 6 + grow; };
  return Array.from({ length: n }, (_, i) => { const a = lerp(from, to, closed ? i / n : i / (n - 1)) * Math.PI * 2, r = R(a); return { p: V(Math.sin(a) * r, y, z0 + Math.cos(a) * r), out: V(Math.sin(a), 0, Math.cos(a)), bones, a }; });
}

// Hair bones of a VRoid head: short hair keeps its shape and gives a little, long hair hangs, waves and lies on the back.
export class Hair {
  constructor(rig, { soft = 1 } = {}) {
    this.rig = rig; this.soft = soft; const kids = {}; rig.sec.filter((k) => /HairJoint/.test(k)).forEach((k) => { (kids[rig.up[k]] ||= []).push(k); });
    this.chains = (kids.head || []).map((r) => { const c = [r]; while (kids[c.at(-1)]) c.push(kids[c.at(-1)][0]); const len = c.slice(1).reduce((s, k, i) => s + rig.V(k).distanceTo(rig.V(c[i])), 0); return { c, len, front: rig.at[r][2] > 0.03 }; }).filter((q) => q.c.length > 1);
  }
  solve(t, body, air) {
    const caps = obstacles(body, { legs: false, torso: true, head: true }), { rig } = this, D = V(), G = V(), Qp = new THREE.Quaternion(), Qw = new THREE.Quaternion(), R = new THREE.Quaternion();
    this.chains.forEach(({ c, len, front }, ci) => {
      const long = clamp((len - 0.09) / 0.18), n = c.length - 1; Qp.copy(body.w.head); let p = body.at('head').add(rig.V(c[0]).sub(rig.V('head')).applyQuaternion(Qp));
      for (let j = 0; j < n; j++) {
        const B = rig.bone[c[j]], step = rig.V(c[j + 1]).sub(rig.V(c[j])), L = step.length(); D.copy(step).applyQuaternion(Qp).normalize(); pull(G, t, j, n, ci * 1.37, air, lerp(0.10, 0.05, long)); const give = this.soft * lerp(0.10, 0.62, long) * lerp(0.55, 1, (j + 1) / n) * (front ? 0.8 : 1) + (air.sea || 0) * 0.10 * long;
        G.lerp(D, 1 - clamp(give)).normalize(); const q = p.clone().addScaledVector(G, L); if (long > 0.05) push(q, caps, front ? 0.004 : 0.012 * long); if (q.y < (air.floor ?? 0) + 0.02) q.y = (air.floor ?? 0) + 0.02; G.copy(q).sub(p).normalize();
        R.setFromUnitVectors(D, G); Qw.copy(R).multiply(Qp); B.quaternion.copy(Qp.clone().invert().multiply(Qw)); p = p.clone().addScaledVector(G, L); Qp.copy(Qw);
      }
    });
  }
}

// Asks the rest shape: from a point along a direction to the surface; gives the place, the normal and the bones that move it.
export class Surface {
  constructor(geo) { this.geo = geo; this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); this.ray = new THREE.Raycaster(); }
  uv(from, dir) { this.ray.set(from, dir.clone().normalize()); return this.ray.intersectObject(this.mesh)[0]?.uv; }
  hit(from, dir, first = true) { this.ray.set(from, dir.clone().normalize()); const l = this.ray.intersectObject(this.mesh); if (!l.length) return null; const h = first ? l[0] : l.at(-1), S = this.geo.attributes.skinIndex, W = this.geo.attributes.skinWeight, P = this.geo.attributes.position; const T = [h.face.a, h.face.b, h.face.c], bc = V(); THREE.Triangle.getBarycoord(h.point, ...T.map((i) => V().fromBufferAttribute(P, i)), bc); const sum = new Map(); T.forEach((i, q) => { for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c) * bc.getComponent(q); if (w > 0) sum.set(S.getComponent(i, c), (sum.get(S.getComponent(i, c)) || 0) + w); } }); const top = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4), all = top.reduce((x, y) => x + y[1], 0); while (top.length < 4) top.push([0, 0]);
    const n = h.face.normal.clone(); if (n.dot(dir) > 0) n.negate(); return { p: h.point, n, si: top.map((x) => x[0]), sw: top.map((x) => x[1] / all) }; }
}

// All small parts of one person (glasses, bag, collar, badge, belt) in one mesh with colours in its points.
export class Kit {
  constructor(rig) { this.rig = rig; this.pos = []; this.nor = []; this.uv = []; this.col = []; this.si = []; this.sw = []; this.idx = []; this.ton = []; }
  // a ready shape, fixed to one bone. shine 0..1 gives a gloss, glow > 0 makes it a light
  add(geo, bone, color, { m = null, shine = 0, glow = 0 } = {}) {
    const g = geo.index ? geo : geo.clone(), o = this.pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, p = V(), M = m || new THREE.Matrix4(), Mn = new THREE.Matrix3().getNormalMatrix(M), c = new THREE.Color(color), b = this.rig.order.indexOf(bone); if (b < 0) throw new Error('no bone ' + bone);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); this.pos.push(p.x, p.y, p.z); p.fromBufferAttribute(N, i).applyMatrix3(Mn).normalize(); this.nor.push(p.x, p.y, p.z); this.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); this.col.push(c.r, c.g, c.b); this.si.push(b, 0, 0, 0); this.sw.push(1, 0, 0, 0); this.ton.push(shine + (glow ? 10 + glow : 0)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(o + i); return this;
  }
  // a grid of points with own bones: rows of {p, n, si, sw}
  grid(rows, color, { closed = false, shine = 0, glow = 0 } = {}) {
    const o = this.pos.length / 3, w = rows[0].length, c = new THREE.Color(color); rows.forEach((r, j) => r.forEach((q, i) => { this.pos.push(q.p.x, q.p.y, q.p.z); this.nor.push(q.n.x, q.n.y, q.n.z); this.uv.push(i / (w - 1), j / (rows.length - 1)); const k = q.c ? new THREE.Color(q.c) : c; this.col.push(k.r, k.g, k.b); this.si.push(...q.si); this.sw.push(...q.sw); this.ton.push(shine + (glow ? 10 + glow : 0)); }));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - (closed ? 0 : 1); i++) { const a = o + j * w + i, b = o + j * w + (i + 1) % w; this.idx.push(a, a + w, b, b, a + w, b + w); } return this;
  }
  geometry() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('paintc', F(this.col, 3)); g.setAttribute('tone', F(this.ton, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.idx); return g; }
  get empty() { return !this.pos.length; }
}
// a band laid on a surface: way(s) gives {from, dir} for s in 0..1, side its width direction
export function strap(surface, way, { n = 48, wide = 0.03, lift = 0.006, side = V(0, 1, 0), closed = true } = {}) {
  const line = []; for (let i = 0; i < (closed ? n : n + 1); i++) { const w = way(i / n), h = surface.hit(w.from, w.dir, false); line.push(h || line.at(-1)); } const L = line.length, rows = [[], [], []];
  line.forEach((h, i) => { const a = line[(i + L - 1) % L].p, b = line[(i + 1) % L].p, along = b.clone().sub(a).normalize(), across = along.clone().cross(h.n).normalize(); [-0.5, 0, 0.5].forEach((k, r) => { rows[r].push({ ...h, p: h.p.clone().addScaledVector(across, k * wide).addScaledVector(h.n, lift * (k ? 0.7 : 1)), n: h.n }); }); }); return rows;
}
