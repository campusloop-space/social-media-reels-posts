// Small things of episode 1: notebook, phone with its torch, ID card and its blue ribbon, the open lace, a fallen log, moss,
// the last wall of the college, the eye in the sky. Everything has root and at(...), a pure function of its arguments.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, lerp, clamp, ss, smooth, noise, canvasTex, rbox, mesh } from '/lib.js';
import { Geo, solid, tint, MAT, plants } from '/cine/nature.js';
import { sdf, normalAt } from '/cine/beings-birdshape.js';
import { sheet, halo, uni, col } from '/cine/beings-kit.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o }), UP = V(0, 1, 0);
const shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };

// A strip along points; side(i) gives the direction of its width. Points may change with every picture.
class Strip {
  constructor(n, material) {
    const g = this.g = new THREE.BufferGeometry(), uv = [], idx = []; this.n = n; this.P = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) uv.push(0, i / (n - 1), 0.5, i / (n - 1), 1, i / (n - 1));
    for (let i = 0; i < n - 1; i++) for (const e of [0, 1]) { const a = i * 3 + e; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = shade(new THREE.Mesh(g, material)); this.mesh.frustumCulled = false;
  }
  put(points, side, wide, belly = 0) { // belly: the middle line stands out a little, so cloth is not flat paper
    points.forEach((p, i) => { const s = side(i), w = (typeof wide === 'function' ? wide(i / (this.n - 1)) : wide) / 2, a = points[Math.max(0, i - 1)], b = points[Math.min(this.n - 1, i + 1)], out = s.clone().cross(b.clone().sub(a).normalize()).multiplyScalar(belly); this.P.set([p.x - s.x * w, p.y - s.y * w, p.z - s.z * w, p.x + out.x, p.y + out.y, p.z + out.z, p.x + s.x * w, p.y + s.y * w, p.z + s.z * w], i * 9); });
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); return this.mesh;
  }
}

const RIBBON = () => std({ side: THREE.DoubleSide, roughness: 0.42, emissive: '#0c3fae', emissiveIntensity: 0.42, map: canvasTex(64, 512, (g, w, h) => {
  g.fillStyle = '#2f7bff'; g.fillRect(0, 0, w, h); g.fillStyle = '#9cc8ff'; g.fillRect(5, 0, 4, h); g.fillRect(w - 9, 0, 4, h); g.fillStyle = 'rgba(8,24,90,.20)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
}) });

// The ribbon around the hurt wing. It rides on the body of the bird (centimetres). lift 0..1: its loose end rises without wind.
export function sash(bird) {
  const root = new THREE.Group(), m = RIBBON(), N = 72; bird.body.add(root);
  const out = (a, grow) => { // the body on a tilted ring; the wing on her left side makes it wider there
    const d = V(Math.sin(a), 0, Math.cos(a)), y = 5.7 - 1.25 * Math.sin(a) + 0.35 * Math.cos(a), from = V(0, y, -0.55); let s = 7.5; while (s > 0 && sdf(from.clone().addScaledVector(d, s)) > 0) s -= 0.06;
    const side = Math.abs(Math.sin(a)) ** 2; return from.addScaledVector(d, s + grow + lerp(0.62, 1.22, side));
  };
  const ring = (dy, grow) => { const pts = Array.from({ length: N }, (_, i) => out(i / (N - 1) * Math.PI * 2, grow).add(V(0, dy, 0))), s = new Strip(N, m); s.put(pts, (i) => { const n = normalAt(pts[i]), a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)]; return n.cross(b.clone().sub(a)).normalize(); }, 1.25, 0.09); root.add(s.mesh); };
  ring(0, 0); ring(0.75, 0.10);
  const K = out(0.62, 0.32).add(V(0, 0.3, 0)), nose = normalAt(K), knot = shade(new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), m)); knot.scale.set(1.05, 0.85, 0.7); knot.position.copy(K); knot.quaternion.setFromUnitVectors(V(0, 0, 1), nose); root.add(knot);
  const across = UP.clone().cross(nose).normalize(), loops = [-1, 1].map((s) => { const q = new Strip(15, m), pts = Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI * 2; return K.clone().addScaledVector(across, s * (1 - Math.cos(a)) * 0.98).add(V(0, Math.sin(a) * 0.62 + 0.2 * (1 - Math.cos(a)), 0)).addScaledVector(nose, 0.32 * Math.sin(a / 2)); }); root.add(q.put(pts, () => nose.clone().addScaledVector(UP, 0.25).normalize(), 0.95, 0.04)); return q; });
  const parts = [...root.children].map((o) => { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix); return g; }); root.clear(); const fixed = shade(new THREE.Mesh(mergeGeometries(parts), m)); fixed.frustumCulled = false; root.add(fixed);
  const ends = [-1, 1].map(() => { const q = new Strip(12, m); root.add(q.mesh); return q; });
  return { root, loops, at(t, { lift = 0, on = true } = {}) {
    root.visible = on; if (!on) return;
    ends.forEach((q, e) => { const s = e ? 1 : -1, up = e ? lift : lift * 0.25; let a = lerp(-1.42 + s * 0.16, 0.95, up), p = K.clone().addScaledVector(nose, 0.25); const pts = []; for (let i = 0; i < 12; i++) { pts.push(p.clone()); const k = i / 11, turn = up * (0.55 * Math.sin(k * 5 - t * 2.4)) + (1 - up) * 0.06 * noise(t * 0.8 + k * 2, 5 + e); p.addScaledVector(across, Math.cos(a + turn) * 0.36 * (e ? 1 : 0.55 * -s)).add(V(0, Math.sin(a + turn) * 0.36, 0)).addScaledVector(nose, 0.07 * (1 - k) + 0.05 * up); }
      q.put(pts, (i) => across.clone().multiplyScalar(Math.abs(Math.sin(a))).addScaledVector(UP, Math.cos(a) * 0.8).addScaledVector(nose, 0.25 * Math.sin(i * 0.5 + t * up)).normalize(), 1.05, 0.06); });
  } };
}

// The notebook. open 0: closed, 1: the covers are flat; in the air its pages stand like the feathers of a wing.
export function notebook() {
  const root = new THREE.Group(), W = 0.152, H = 0.205, page = std({ color: '#f3ead2', side: THREE.DoubleSide, roughness: 0.9, emissive: '#5a4a30', emissiveIntensity: 0.12 });
  const face = std({ roughness: 0.55, map: canvasTex(384, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#c8432f'); q.addColorStop(1, '#8f2320'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#6a1716'; g.fillRect(0, 0, 34, h); g.fillStyle = '#f5e6c0'; g.beginPath(); g.roundRect(82, 96, 250, 150, 12); g.fill(); g.strokeStyle = '#8f2320'; g.lineWidth = 4; g.strokeRect(94, 108, 226, 126); g.fillStyle = '#22306a'; g.textAlign = 'center'; g.font = '800 54px "Baloo 2"'; g.fillText('PRINCE', 207, 172); g.font = '800 28px "Baloo 2"'; g.fillText('1st year', 207, 212); g.strokeStyle = 'rgba(255,220,170,.35)'; g.lineWidth = 3; g.strokeRect(50, 18, w - 68, h - 36); }) }), back = std({ color: '#93261f', roughness: 0.6 });
  const block = shade(mesh(rbox(W - 0.008, 0.013, H - 0.008, 0.002, 1), page, 0, 0.0085, 0, root)), top = mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), face, 0, 0.01745, 0, root), low = shade(mesh(mergeGeometries([[W, 0.0022, H, 0, 0.0162], [W, 0.0022, H, 0, 0.0012], [0.003, 0.0172, H, -W / 2, 0.0087]].map(([w, h, d, x, y]) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0))), back, 0, 0, 0, root)); top.castShadow = false;
  const fly = new THREE.Group(), n = 15, leaves = Array.from({ length: n }, (_, i) => { const hard = i === 0 || i === n - 1, s = new Strip(9, hard ? std({ color: '#c23b2a', side: THREE.DoubleSide, emissive: '#50100a', emissiveIntensity: 0.25 }) : page); fly.add(s.mesh); return s; }); root.add(fly);
  return { root, at(t, { p = V(), yaw = 0, pitch = 0, roll = 0, open = 0, size = 1 } = {}) {
    root.visible = true; root.position.copy(p); root.rotation.set(pitch, yaw, roll, 'YXZ'); root.scale.setScalar(size); fly.visible = open > 0; for (const o of [block, top, low]) o.visible = !fly.visible; if (!fly.visible) return this;
    leaves.forEach((s, i) => { const k = i / (n - 1) * 2 - 1, hard = i === 0 || i === n - 1, a0 = k * 1.28 * open + (hard ? 0 : 0.13 * Math.sin(t * 17 + i * 1.9)), pts = [], q = V(); let a = Math.PI / 2 - a0; for (let j = 0; j < 9; j++) { pts.push(q.clone()); a += hard ? 0 : (0.10 * Math.sin(t * 13 + i * 2.3) - k * 0.05) * (j / 5); q.add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar((hard ? W : W * 0.96) / 8)); } s.put(pts, () => V(0, 0, 1), hard ? H : H * 0.96, 0); }); return this;
  } };
}

// A phone; k: strength of its torch. `out` is where the light leaves it, `dir` where it points.
export function phone() {
  const root = new THREE.Group(), body = shade(mesh(rbox(0.074, 0.152, 0.009, 0.0042, 3), std({ color: '#11131c', roughness: 0.3, metalness: 0.4 }), 0, 0, 0, root)); mesh(rbox(0.069, 0.146, 0.002, 0.0009, 1), std({ color: '#0a0d18', roughness: 0.12, emissive: '#1c3058', emissiveIntensity: 0.5 }), 0, 0, 0.0042, root);
  const led = mesh(new THREE.CircleGeometry(0.0045, 16).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1d0').multiplyScalar(6), toneMapped: false }), 0.022, 0.058, -0.0056, root), star = halo('#fff0cc', 1.6); root.add(star); body.name = 'phone';
  return { root, at(k = 1) { root.visible = true; led.visible = k > 0; star.put(V(0.022, 0.058, -0.012), 0.16, 0.8 * k); root.updateMatrixWorld(true); return this; }, out: () => root.localToWorld(V(0.022, 0.058, -0.012)), dir: () => V(0, 0, -1).transformDirection(root.matrixWorld) };
}
// The light that stands in the air in front of a torch.
export function beam() {
  const g = new THREE.CylinderGeometry(1, 0.03, 1, 40, 1, true).translate(0, 0.5, 0), s = sheet(g, 'float f = abs(dot(normalize(vN), normalize(vE))); float n = 0.65 + 0.35*sin(vP.y*9.0 + uAge*0.7 + vP.x*4.0)*sin(vP.x*7.0 - uAge*0.5); o = vec4(cA*pow(f, 2.2)*pow(1.0 - vUv.y, 1.7)*uK*n, 1.0); o.a = max(o.r, max(o.g, o.b));', uni({ cA: col('#ffe6b4'), uK: 0.5 }));
  return { root: s, at(t, from, to, { wide = 0.45, k = 0.5 } = {}) { const d = to.clone().sub(from), L = d.length(); s.visible = true; s.position.copy(from); s.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / L)); s.scale.set(wide, L, wide); s.u.uK.value = k; s.at(t); } };
}

// The ID card. photo: a texture. at({p, q}): place and turn of its middle; the slot is at its upper edge.
export function idCard(photo) {
  const root = new THREE.Group(), W = 0.062, H = 0.096, front = canvasTex(384, 594, (g, w, h) => {
    g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4fb8'; g.fillRect(0, 0, w, 120); g.fillRect(0, h - 46, w, 46); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w / 2 - 46, 14, 92, 20, 10); g.fill(); g.textAlign = 'center'; g.font = '800 42px "Baloo 2"'; g.fillText('STUDENT ID', w / 2, 92);
    g.fillStyle = '#16244f'; g.font = '800 64px "Baloo 2"'; g.fillText('PRINCE', w / 2, 478); g.font = '800 32px "Baloo 2"'; g.fillStyle = '#4a5a86'; g.fillText('B.Tech · 1st year', w / 2, 522);
  });
  shade(mesh(rbox(W, H, 0.0016, 0.0007, 1), std({ color: '#e8eef6', roughness: 0.25 }), 0, 0, 0, root)); const art = mesh(new THREE.PlaneGeometry(W * 0.97, H * 0.97), std({ map: front, roughness: 0.35 }), 0, 0, 0.00095, root), pic = mesh(new THREE.PlaneGeometry(W * 0.60, W * 0.74), new THREE.MeshBasicMaterial({ map: photo, color: '#d8d8d8' }), 0, 0.0035, 0.0013, root); art.castShadow = pic.castShadow = false;
  return { root, at({ p, q }) { root.visible = true; root.position.copy(p); root.quaternion.copy(q); root.updateMatrixWorld(true); return this; }, slot: () => root.localToWorld(V(0, H / 2 - 0.004, 0)), W, H };
}
// The ribbon while it is in his hands: any way through points, 2 cm wide.
export function ribbon() { const s = new Strip(28, RIBBON()); return { root: s.mesh, at(points, side, wide = 0.017) { s.mesh.visible = true; const c = new THREE.CatmullRomCurve3(points); s.put(Array.from({ length: 28 }, (_, i) => c.getPoint(i / 27)), side, wide, 0.0012); } }; }

// Two ends of a lace that lie on the ground beside a shoe. from: the knot, way: list of points for each end.
export function laces(ways) {
  const root = new THREE.Group(), m = std({ color: '#f4efe2', roughness: 0.85, emissive: '#6a6250', emissiveIntensity: 0.25 }), tip = std({ color: '#c9d2dc', roughness: 0.3, metalness: 0.3 });
  for (const w of ways) { const c = new THREE.CatmullRomCurve3(w), g = new THREE.TubeGeometry(c, 60, 0.0030, 7), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i)); root.add(shade(new THREE.Mesh(g, m))); const a = c.getPoint(0.985), b = c.getPoint(1), t = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.0033, 0.0030, 0.016, 8), tip)); t.position.copy(b); t.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); root.add(t); }
  root.visible = false; return { root };
}

// A fallen trunk with moss, a broken end, mushrooms and ferns at its foot. a, b: its two ends on the ground.
export function log(ground, a, b, R = 0.2) {
  const root = new THREE.Group(), g = new Geo(), d = b.clone().sub(a), at = (k) => { const p = a.clone().lerp(b, k); p.y = ground(p.x, p.z) + R * 0.72 + Math.sin(k * 5) * 0.02; return p; }, pts = Array.from({ length: 7 }, (_, i) => at(i / 6));
  g.tube(pts, (k, q) => R * (1 + 0.10 * Math.sin(q * 3 + k * 7) + 0.05 * Math.sin(q * 7 - k * 15)) * (k < 0.03 || k > 0.97 ? 0.86 : 1), { sides: 24, rows: 26, around: 2, tall: 0.6, c: () => tint('#ffffff', 0.8) });
  for (const [p, s] of [[at(0), -1], [at(1), 1]]) { const f = d.clone().normalize().multiplyScalar(s), q = new THREE.CylinderGeometry(R * 0.86, R * 0.8, 0.02, 18), M = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, f), V(1, 1, 1)); g.shape(q, M, () => tint('#c9a878', 0.7)); }
  const o = solid(g, MAT.bark()), side = d.clone().cross(UP).normalize(), put = (k, s, y, size) => { const p = at(k).addScaledVector(side, s * R); return { x: p.x, z: p.z, y: y === null ? ground(p.x, p.z) - 0.02 : p.y + y, s: size }; };
  root.add(o, plants('mushroom', [put(0.2, 0.55, 0.1, 0.8), put(0.68, 0.5, 0.11, 1), put(0.9, -0.4, 0.13, 0.9)]), plants('fern', [put(0.08, -1.5, null, 0.55), put(0.97, -1.3, null, 0.6), put(0.9, 1.6, null, 0.45)])); root.visible = false; return { root };
}

// A cushion of moss with fine stalks, for a soft landing.
export function mossBed(p, rx, rz, h = 0.045, seed = 5) {
  const root = new THREE.Group(), r = rng(seed), g = new Geo(), up = (x, z) => { const d = x * x + z * z; return h * Math.max(0, 1 - d) ** 0.7 * (0.85 + 0.15 * Math.sin(x * 7 + z * 5)) - 0.006; };
  g.patch(12, 40, (k, a) => { const q = a * Math.PI * 2, e = k * (1 + 0.10 * Math.sin(q * 3 + 1) + 0.06 * Math.sin(q * 5)); return V(p.x + Math.sin(q) * e * rx, p.y + up(Math.sin(q) * k, Math.cos(q) * k), p.z + Math.cos(q) * e * rz); }, () => ({ u: 0, v: 0, c: tint('#ffffff', 0.95) }), { ring: true });
  const cushion = solid(g, MAT.rock(), { cast: false }), hair = new Geo(); for (let i = 0; i < 1500; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.99, x = Math.sin(a) * d, z = Math.cos(a) * d; hair.blade({ at: V(p.x + x * rx, p.y + up(x, z) - 0.004, p.z + z * rz), yaw: r() * 6.283, h: 0.012 + r() * 0.020, w: 0.0014 + r() * 0.001, lean: 0.3 + r() * 0.7, c0: tint('#274a1c'), c1: tint(r() > 0.3 ? '#7fae45' : '#b7c566'), flex: 0.03, phase: r() }); }
  root.add(cushion, solid(hair, MAT.plain(), { cast: false })); root.visible = false; return { root };
}

// The last wall of the college: two colours of old paint, damp stains, a line that everybody ignores.
export function wall({ x = 0, z = 0, y = 0, L = 16, H = 1.95 }) {
  const root = new THREE.Group(), r = rng(31), art = canvasTex(2048, 512, (g, w, h) => {
    g.fillStyle = '#dcb878'; g.fillRect(0, 0, w, h); g.fillStyle = '#8c3b2c'; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#f0dcae'; g.fillRect(0, h * 0.60, w, 7);
    for (let i = 0; i < 260; i++) { const px = r() * w, py = r() * h, s = 20 + r() * 90, q = g.createRadialGradient(px, py, 0, px, py, s); q.addColorStop(0, `rgba(${r() > 0.5 ? '60,44,30' : '255,240,205'},${0.05 + r() * 0.09})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(px - s, py - s, s * 2, s * 2); }
    for (let i = 0; i < 90; i++) { const px = r() * w, len = 60 + r() * 260, q = g.createLinearGradient(0, 0, 0, len); q.addColorStop(0, 'rgba(40,46,30,.42)'); q.addColorStop(1, 'rgba(40,46,30,0)'); g.fillStyle = q; g.fillRect(px, 0, 5 + r() * 22, len); }
    for (let i = 0; i < 26; i++) { const px = r() * w, py = h * (0.45 + r() * 0.5); g.fillStyle = '#a88a68'; g.beginPath(); for (let a = 0; a < 9; a++) { const q = a / 9 * 6.283, s = 10 + r() * 26; g.lineTo(px + Math.cos(q) * s * 1.6, py + Math.sin(q) * s); } g.fill(); }
  });
  const m = std({ map: art, roughness: 0.92 }), stone = std({ color: '#b9a184', roughness: 0.9 }); shade(mesh(new THREE.BoxGeometry(L, H + 1, 0.26), m, x, y + H / 2 - 0.5, z, root)); art.repeat.set(1, 1);
  shade(mesh(rbox(L, 0.10, 0.38, 0.02, 2), stone, x, y + H + 0.05, z, root)); for (let i = 0; i <= 4; i++) shade(mesh(rbox(0.36, H + 0.24, 0.40, 0.02, 2), stone, x - L / 2 + i * L / 4, y + H / 2 + 0.06, z, root)); root.visible = false; return { root };
}

// Paints a thin line of silver into the night that opens like an eye. F.sky({cracks: k}): how far it is open. dir: where it lies.
// the large moon of the night shots: SKY.big.value is its size, 0 hides it
export const SKY = { big: { value: 0 } };
export function skyEye(F, dir, turn = -0.10) {
  const d = dir.clone().normalize(), x = UP.clone().cross(d).normalize().negate(), y = x.clone().cross(d).normalize(); if (y.y < 0) y.negate();
  F.skyDome.hook(`uniform vec3 eD, eX, eY; uniform float eTurn, eLook, eBig;
  vec3 bigMoon(vec3 c, vec3 d){ float a = dot(d, uMoon); if (a < 0.6) return c; vec3 r = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), u = cross(r, uMoon); vec2 m = vec2(dot(d, r), dot(d, u))/(0.0436*eBig); float l = length(m), e = 1.0 - smoothstep(0.975, 1.0, l), sea = texture2D(tN, m*0.085 + 0.2).r, spot = texture2D(tN, m*0.2 + 0.6).b;
    c += vec3(0.30, 0.46, 0.80)*(0.34*exp(-max(l - 1.0, 0.0)*3.2) + 0.10*exp(-max(l - 1.0, 0.0)*0.9)); return mix(c, mix(vec3(1.0, 0.97, 0.86), vec3(0.62, 0.72, 0.90), smoothstep(0.42, 0.72, sea))*(0.86 + 0.28*spot)*(1.0 - 0.18*l*l)*1.02, e); }
  vec3 skyHook(vec3 c, vec3 d, float t, float k){ if (eBig > 0.0) c = bigMoon(c*vec3(0.36, 0.42, 0.62), d); if (k <= 0.0) return c; float f = dot(d, eD); if (f < 0.45) return c; vec2 p = vec2(dot(d, eX), dot(d, eY))/f; float cs = cos(eTurn), sn = sin(eTurn); p = mat2(cs, -sn, sn, cs)*p;
    float w = 0.40*smoothstep(0.0, 0.22, k), q = clamp(abs(p.x)/w, 0.0, 1.0), lid = (1.0 - q*q), open = smoothstep(0.12, 1.0, k); float top = (0.0022 + 0.118*open)*pow(lid, 0.85), low = (0.0018 + 0.074*open)*pow(lid, 1.15), e = p.y > 0.0 ? top - p.y : low + p.y, on = step(abs(p.x), w);
    float inside = smoothstep(0.0, 0.0035, e)*on, edge = exp(-abs(e)*330.0)*on*(0.35 + 0.65*lid), glow = exp(-max(-e, 0.0)*(17.0 - 7.0*open) - max(abs(p.x) - w, 0.0)*26.0);
    vec2 a = p - vec2(eLook*0.05, 0.012); float r = length(a), an = atan(a.y, a.x), R = 0.088; vec4 n = texture2D(tN, vec2(an*0.95, r*2.2)), m = texture2D(tN, vec2(an*3.2 + 0.3, r*0.7 + t*0.004));
    vec3 white = mix(vec3(0.50, 0.62, 0.80), vec3(0.86, 0.93, 1.0), smoothstep(0.30, 0.0, abs(p.x))*0.8 + 0.2*n.r), iris = mix(vec3(0.10, 0.20, 0.34), vec3(0.70, 0.90, 1.0), pow(m.a, 1.6)*0.9 + 0.35*smoothstep(R, R*0.35, r)); iris *= 0.55 + 0.75*smoothstep(R*0.25, R*0.8, r);
    vec3 ball = mix(white*0.92, iris, smoothstep(R + 0.004, R - 0.003, r)); ball = mix(ball, vec3(0.01, 0.02, 0.05), smoothstep(R*1.10, R, r)*smoothstep(R*0.90, R*0.97, r)*0.85); float slit = length(a*vec2(5.2, 1.0)); ball = mix(ball, vec3(0.004, 0.006, 0.02), smoothstep(R*0.80, R*0.70, slit)); ball += vec3(1.0)*smoothstep(0.013, 0.006, length(a - vec2(-0.030, 0.034)))*1.4; ball *= mix(0.35, 1.0, smoothstep(0.0, 0.045, e)); ball = mix(vec3(1.5, 1.8, 2.1), ball, smoothstep(0.10, 0.45, open));
    c *= 1.0 - 0.35*open*exp(-dot(p, p)*3.0); c += vec3(0.42, 0.62, 0.95)*glow*(0.30 + 0.35*open); c = mix(c, ball*1.15, inside); c += vec3(0.85, 1.0, 1.15)*edge*2.2; return c; }`,
  { eD: { value: d }, eX: { value: x }, eY: { value: y }, eTurn: { value: turn }, eLook: { value: 0 }, eBig: SKY.big });
}
// Two eyes that shine far away in the dark, and blink once.
export function farEyes() { const root = new THREE.Group(), e = [-1, 1].map(() => { const h = halo('#ffc24a', 2.2); root.add(h); return h; }); return { root, at(t, p, k, side = V(1, 0, 0)) { root.visible = k > 0.01; e.forEach((h, i) => h.put(p.clone().addScaledVector(side, (i ? 1 : -1) * 0.042), 0.105, k)); } }; }

// A copy of the leaf roof without the clumps that stand inside a cone: a gap for the moon or for the eye. The cards are pairs of triangles.
export function gap(geometry, from, dir, half) {
  const g = geometry.clone(), i = [...geometry.index.array], q = geometry.attributes.position, d = dir.clone().normalize(), keep = [], c = V(), v = V(), lim = Math.cos(half);
  for (let k = 0; k + 5 < i.length; k += 6) { c.set(0, 0, 0); for (let j = 0; j < 6; j++) c.add(v.fromBufferAttribute(q, i[k + j])); if (c.divideScalar(6).sub(from).normalize().dot(d) < lim) for (let j = 0; j < 6; j++) keep.push(i[k + j]); }
  g.setIndex(keep); return g;
}
