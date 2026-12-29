// Effects: ground cracks, floating rubble and exam pages, light trails, lightning, the galaxy that becomes the loop, shock rings.
import * as THREE from 'three';
import { V, rng, lerp, clamp, noise, ss, outCubic, outExpo, rbox, glow, softDot, canvasTex, group } from './lib.js';

function ribbon(points, w, up = V(0, 1, 0)) { // flat strip along a polyline, tapering to the end
  const pos = [], idx = [], n = points.length; for (let i = 0; i < n; i++) { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], d = b.clone().sub(a).normalize(), s = d.cross(up).normalize().multiplyScalar(w * (1 - i / (n - 0.4)) * 0.5 + 0.004), p = points[i]; pos.push(p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z); if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
const add = (color, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

export class Cracks {
  constructor(scene, color = '#9db4ff', seed = 7, R = 5) {
    this.g = group(scene); this.g.visible = false; this.parts = []; this.color = color; const r = rng(seed);
    for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283 + r() * 0.3, p = V(0, 0.02, 0); const pts = [p.clone()], len = 5 + Math.floor(r() * 5); for (let k = 0; k < len; k++) { a += (r() - 0.5) * 1.15; const s = R / 7 * (0.5 + r()); p = p.clone().add(V(Math.cos(a) * s, 0, Math.sin(a) * s)); pts.push(p); if (k > 1 && r() > 0.55) { const q = [p.clone()]; let b = a + (r() > 0.5 ? 0.9 : -0.9); let z = p; for (let m = 0; m < 3; m++) { b += (r() - 0.5); z = z.clone().add(V(Math.cos(b) * s * 0.6, 0, Math.sin(b) * s * 0.6)); q.push(z); } this.strip(q, 0.05); } } this.strip(pts, 0.1); }
    this.disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: '#8a9cff', toneMapped: false })); this.disc.position.y = 0.03; this.g.add(this.disc);
  }
  strip(pts, w) { const m = new THREE.Mesh(ribbon(pts, w), add(this.color, 1.35)); m.userData.n = m.geometry.index.count; this.g.add(m); this.parts.push(m); }
  at(p, age, life = 2.2, k = 1) { const on = age >= 0 && age < life; this.g.visible = on; if (!on) return; this.g.position.set(p.x, 0, p.z); const grow = outExpo(age / 0.35), f = (1 - ss(life * 0.35, life, age)) * k; for (const m of this.parts) { m.geometry.setDrawRange(0, Math.max(6, Math.floor(m.userData.n * grow / 6) * 6)); m.material.opacity = f; } this.disc.scale.setScalar(1.5 + grow * 5); this.disc.material.opacity = f * 0.1; }
}

export class Ring { // expanding shock ring
  constructor(scene, color = '#c9d2ff') { this.m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), add(color, 1.3)); this.m.visible = false; scene.add(this.m); }
  at(p, age, life = 1, R = 9) { const on = age >= 0 && age < life; this.m.visible = on; if (!on) return; this.m.position.set(p.x, 0.06, p.z); this.m.scale.setScalar(0.2 + outCubic(age / life) * R); this.m.material.opacity = (1 - age / life) ** 1.5; }
}

const pageTex = (i) => canvasTex(192, 256, (g) => { const r = rng(60 + i); g.fillStyle = ['#fffdf5', '#f6efff', '#fff6da', '#eef6ff'][i % 4]; g.fillRect(0, 0, 192, 256); g.strokeStyle = 'rgba(110,130,200,.45)'; for (let y = 44; y < 250; y += 15) { g.beginPath(); g.moveTo(8, y); g.lineTo(184, y); g.stroke(); } g.strokeStyle = 'rgba(230,80,80,.6)'; g.beginPath(); g.moveTo(30, 0); g.lineTo(30, 256); g.stroke(); g.fillStyle = '#3b1d7a'; g.font = '900 32px "Baloo 2"'; g.fillText(['PYQ 2025', 'UNIT 3', 'NOTES', '∫ x² dx', 'V = IR', 'IMP!!'][i % 6], 38, 32); g.strokeStyle = '#2b2b58'; g.lineWidth = 2.4; for (let y = 54; y < 236; y += 15) { g.beginPath(); let x = 38; g.moveTo(x, y); const e = 100 + r() * 78; while (x < e) { x += 5; g.lineTo(x, y + (r() - 0.5) * 7); } g.stroke(); } if (i % 2) { g.strokeStyle = '#d6336c'; g.lineWidth = 4; g.beginPath(); g.ellipse(110, 150, 52, 22, -0.1, 0, 7); g.stroke(); } });

export class Float { // rubble + pages that rise around a centre when the aura is on
  constructor(scene, n = 120, pages = 54, seed = 5) {
    const r = rng(seed); this.items = Array.from({ length: n }, () => ({ a: r() * 6.283, R: 1.7 + r() ** 0.7 * 6.5, h: 0.4 + r() * 4.4, s: 0.07 + r() ** 2.2 * 0.34, sp: r(), k: r() * 50, d: r() * 0.35 }));
    this.rock = new THREE.InstancedMesh(rbox(1, 0.62, 0.85, 0.07, 2), new THREE.MeshStandardMaterial({ color: '#8f88b4', roughness: 0.75 }), n); this.rock.castShadow = true; this.rock.frustumCulled = false; scene.add(this.rock);
    this.pg = Array.from({ length: pages }, () => ({ a: r() * 6.283, R: 1.35 + r() * 5.5, h: 0.3 + r() * 4.8, sp: 0.5 + r(), k: r() * 50, d: r() * 0.5 })); this.pages = [0, 1, 2, 3, 4, 5].map((i) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.4, 1, 3), new THREE.MeshStandardMaterial({ map: pageTex(i), side: THREE.DoubleSide, roughness: 0.85, emissive: '#cdbdff', emissiveMap: pageTex(i), emissiveIntensity: 0.38 }), Math.ceil(pages / 6)); const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, Math.cos(p.getY(j) * 6) * 0.05); m.geometry.computeVertexNormals(); m.frustumCulled = false; scene.add(m); return m; });
  }
  // lift 0..1 raises everything; clear keeps a corridor open in front of the camera (along +z of the centre)
  at(c, t, lift, { slow = 1, clear = 1.5, spin = 0.16, eye = null } = {}) { // eye: camera position, keeps props off the lens
    const near = (p, d) => (eye && p.distanceTo(eye) < d ? 0 : 1);
    const on = lift > 0.001; this.rock.visible = on; this.pages.forEach((p) => (p.visible = on)); if (!on) return; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const place = (o, extra) => { const L = outCubic(clamp((lift - o.d * 0.5) / (1 - o.d * 0.5))), a = o.a + t * spin * slow * (0.4 + o.sp), x = Math.cos(a) * o.R, z = Math.sin(a) * o.R; let X = x; if (z > -1.2 && Math.abs(x) < clear) X = x < 0 ? -clear - Math.abs(x) * 0.25 : clear + Math.abs(x) * 0.25; return V(c.x + X, L * (o.h + noise(t * 0.6 * slow + o.k, 3) * 0.28) - (1 - L) * 0.5 + extra, c.z + z); };
    this.items.forEach((o, i) => { const w = t * slow * (0.4 + o.sp) + o.k; q.setFromEuler(e.set(w * 0.7, w * 0.5, w * 0.3)); const p = place(o, 0), n = o.s * near(p, 1.7); M.compose(p, q, V(n, n, n)); this.rock.setMatrixAt(i, M); }); this.rock.instanceMatrix.needsUpdate = true;
    this.pg.forEach((o, i) => { const w = t * slow * (0.7 + o.sp) + o.k, m = this.pages[i % 6]; q.setFromEuler(e.set(Math.sin(w) * 0.8, w * 0.8, Math.cos(w * 0.8) * 0.6)); const p = place(o, 0.1), s = lift > 0.02 ? near(p, 2.7) : 0; M.compose(p, q, V(s, s, s)); m.setMatrixAt(Math.floor(i / 6), M); }); this.pages.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }
}

const nearFade = (m) => { m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('void main() {', 'varying float vZ;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvZ = -mvPosition.z;'); q.fragmentShader = q.fragmentShader.replace('void main() {', 'varying float vZ;\nvoid main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(2.6, 5.2, vZ);'); }; m.customProgramCacheKey = () => 'nearFade'; return m; };
export class Trails { // arcs of light orbiting the hero
  constructor(scene, n = 13, seed = 9) { const r = rng(seed); this.g = group(scene); this.a = Array.from({ length: n }, () => { const R = 1.9 + r() * 4.0, arc = 0.7 + r() * 1.7, geo = new THREE.TorusGeometry(R, 0.006 + r() * 0.011, 5, 60, arc).rotateX(Math.PI / 2), m = new THREE.Mesh(geo, nearFade(add(r() > 0.45 ? '#cdd6ff' : '#b98cff', 1.6))); const h = group(this.g, 0, 0.5 + r() * 4.2, 0); h.rotation.set((r() - 0.5) * 0.34, r() * 6.28, (r() - 0.5) * 0.34); h.add(m); return { m, sp: 0.5 + r() * 1.1 }; }); }
  at(c, t, k, slow = 1) { this.g.visible = k > 0.001; if (!this.g.visible) return; this.g.position.set(c.x, 0, c.z); this.a.forEach((o) => { o.m.rotation.y = -t * o.sp * slow; o.m.material.opacity = k * 0.8; }); }
}

export class Dust { // drifting motes
  constructor(scene, n = 170, seed = 13) { const r = rng(seed), p = new Float32Array(n * 3); this.o = Array.from({ length: n }, () => [r() * 16 - 8, r() * 7, r() * 16 - 8, r()]); this.g = new THREE.BufferGeometry(); this.g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.m = new THREE.Points(this.g, new THREE.PointsMaterial({ size: 0.07, map: softDot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#cfd4ff', opacity: 0.8 })); this.m.frustumCulled = false; scene.add(this.m); }
  at(c, t, k = 1) { this.m.visible = k > 0; const p = this.g.attributes.position; this.o.forEach(([x, y, z, s], i) => p.setXYZ(i, c.x + x + noise(t * 0.3 + s * 40, 1) * 0.6, (y + t * 0.32 * (0.4 + s)) % 7, c.z + z)); p.needsUpdate = true; this.m.material.opacity = 0.8 * k; }
}

function bolt(r, a, b, amp, n = 26) { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n, e = Math.sin(k * Math.PI); pts.push(V(lerp(a.x, b.x, k) + (r() - 0.5) * amp * e, lerp(a.y, b.y, k) + (r() - 0.5) * amp * (0.35 + e), lerp(a.z, b.z, k))); } return pts; }
export class SkyLoop { // lightning tears the sky open, a galaxy spins up, then settles into the CampusLoop mark
  constructor(scene, target, { n = 5200, at = V(0, 30, -70), size = 34 } = {}) {
    this.g = group(scene, at.x, at.y, at.z); this.g.rotation.y = Math.PI; const r = rng(21); this.n = n; this.o = [];
    for (let i = 0; i < n; i++) { const k = r() ** 0.75, arm = i % 2, th = k * 7.2 + arm * Math.PI + (r() - 0.5) * 0.55 * (1.1 - k), R = 1 + k * 20, [tx, ty] = target[Math.floor(r() * target.length)]; this.o.push({ R, th, y: (r() - 0.5) * 1.4 * (1 - k), tx: tx * size, ty: ty * size, s: r(), core: r() ** 3 }); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.pts = new THREE.Points(this.geo, new THREE.PointsMaterial({ size: 0.95, map: softDot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); this.pts.frustumCulled = false; this.g.add(this.pts);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#8d6bff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.g.add(this.halo);
    this.bolts = []; for (let i = 0; i < 9; i++) { const y = 10 - i * 2.4 + r() * 3, m = new THREE.Mesh(ribbon(bolt(r, V(-34, y - 8 + r() * 4, 2), V(34, y + r() * 9, 2), 5), 0.75 - i * 0.05, V(0, 0, 1)), add('#dfe6ff', 3)); m.userData = { n: m.geometry.index.count, t0: i * 0.07 }; this.g.add(m); this.bolts.push(m); for (let j = 0; j < 3; j++) { const x = -26 + r() * 52, q = new THREE.Mesh(ribbon(bolt(r, V(x, y, 2), V(x + (r() - 0.5) * 16, y + 9 + r() * 7, 2), 2.6, 12), 0.3, V(0, 0, 1)), add('#c3ccff', 2.4)); q.userData = { n: q.geometry.index.count, t0: 0.12 + i * 0.07 + j * 0.05 }; this.g.add(q); this.bolts.push(q); } }
  }
  at(age, on = true) { // age in seconds since the sky opens
    this.g.visible = on && age >= 0; if (!this.g.visible) return; const spin = age * 1.1, bloom = ss(0.25, 0.95, age), morph = ss(1.05, 1.75, age), p = this.geo.attributes.position, c = this.geo.attributes.color, v1 = new THREE.Color('#e9ecff'), v2 = new THREE.Color('#9d6cff'), v3 = new THREE.Color('#d19eff'), q = new THREE.Color();
    this.o.forEach((o, i) => { const a = o.th - spin, gx = Math.cos(a) * o.R * bloom, gz = Math.sin(a) * o.R * bloom, gy = gz * 0.42 + o.y, m = ss(o.s * 0.35, 0.65 + o.s * 0.35, morph); p.setXYZ(i, lerp(gx + gz * 0.18, o.tx + Math.sin(age * 3 + o.s * 40) * 0.12, m), lerp(gy, o.ty + Math.cos(age * 2.4 + o.s * 60) * 0.12, m), lerp(gz * 0.4, 0, m)); q.copy(v1).lerp(o.s > 0.6 ? v3 : v2, m).multiplyScalar((0.75 + o.core * 2.2) * bloom * lerp(1, 1.25, m)); c.setXYZ(i, q.r, q.g, q.b); }); p.needsUpdate = c.needsUpdate = true;
    this.halo.scale.setScalar(lerp(16, 62, morph)); this.halo.material.opacity = 0.35 * bloom; for (const b of this.bolts) { const k = age - b.userData.t0, f = k < 0 ? 0 : clamp(1.15 - k * 0.75) * (0.55 + 0.45 * Math.abs(noise(age * 17, b.userData.t0 * 50))); b.geometry.setDrawRange(0, Math.floor(b.userData.n * clamp(k / 0.22) / 6) * 6); b.material.opacity = f; b.visible = f > 0.01; }
  }
}

export class Smash { // slabs thrown up by a giant landing
  constructor(scene, n = 80, seed = 33) { const r = rng(seed); this.o = Array.from({ length: n }, () => ({ a: r() * 6.283, v: 3 + r() * 9, u: 4 + r() * 9, s: 0.12 + r() ** 2 * 0.75, w: (r() - 0.5) * 10 })); this.m = new THREE.InstancedMesh(rbox(1, 0.5, 0.8, 0.06, 2), new THREE.MeshStandardMaterial({ color: '#a7a4cf', roughness: 0.7 }), n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.visible = false; scene.add(this.m); this.puff = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#8e86c4', transparent: true, depthWrite: false, opacity: 0 })); s.userData.a = i / 16 * 6.283; scene.add(s); return s; }); }
  at(p, age, k = 1, r0 = 2) { const on = age >= 0 && age < 2; this.m.visible = on; this.puff.forEach((s) => (s.visible = on)); if (!on) return; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); this.o.forEach((o, i) => { const d = r0 + o.v * age * k, y = Math.max(-0.4, o.u * k * age - 9.5 * age * age); q.setFromEuler(e.set(o.w * age, o.w * 0.7 * age, o.a)); M.compose(V(p.x + Math.cos(o.a) * d, y, p.z + Math.sin(o.a) * d), q, V(o.s, o.s, o.s)); this.m.setMatrixAt(i, M); }); this.m.instanceMatrix.needsUpdate = true; this.puff.forEach((s) => { const d = r0 + outCubic(age) * 5 * k; s.position.set(p.x + Math.cos(s.userData.a) * d, 0.7 + age, p.z + Math.sin(s.userData.a) * d); s.scale.setScalar(2 + age * 4); s.material.opacity = 0.3 * clamp(1 - age / 1.2); }); }
}
export { glow };
