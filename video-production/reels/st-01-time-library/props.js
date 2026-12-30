// What the time library is made of: hourglass jars, the vault that keeps them, the building, and people who turn into golden dust.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, clamp, lerp, rng, noise, mesh, group, rbox, mat, glow, canvasTex, softDot } from '/lib.js';
import { Batch, flat, tree, lamp, hostel } from '/world.js';
import { textTex } from '/sets.js';

const H = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), moved = (g, y) => { g.translate(0, y, 0); return g; };
export const wood = () => mat('#6b3f26', { rough: 0.62, normal: 'leather', ns: 0.14, rimS: 0.12, rimColor: '#ffb27a' }), walnut = () => mat('#3b2219', { rough: 0.7, normal: 'leather', ns: 0.14, rimS: 0.08, rimColor: '#ffb27a' }), brass = () => mat('#c9974a', { rough: 0.28, metal: 0.85, rimS: 0.2, rimColor: '#ffd9a0' });

// An hourglass one unit high.
const GLASS = lathe([[0.2, 0.07], [0.26, 0.1], [0.245, 0.27], [0.12, 0.42], [0.035, 0.5], [0.12, 0.58], [0.245, 0.73], [0.26, 0.9], [0.2, 0.93]]), HEAP = moved(new THREE.ConeGeometry(0.235, 0.34, 18), 0.17), FUNNEL = new THREE.ConeGeometry(0.225, 0.34, 18).rotateX(Math.PI).translate(0, 0.17, 0);
const FRAME = mergeGeometries([moved(new THREE.CylinderGeometry(0.31, 0.31, 0.07, 22), 0.035), moved(new THREE.CylinderGeometry(0.31, 0.31, 0.07, 22), 0.965), ...[0, 1, 2].map((i) => new THREE.CylinderGeometry(0.022, 0.022, 0.9, 6).translate(Math.sin(i * 2.094) * 0.28, 0.5, Math.cos(i * 2.094) * 0.28))].map(flat));
const glass = () => new THREE.MeshPhysicalMaterial({ color: '#ffe9cc', roughness: 0.06, transparent: true, opacity: 0.2, envMapIntensity: 2.2, depthWrite: false });
export const GOLD = '#ffa63a';

// One jar whose sand runs. `level` is how much is still in the upper half, `k` how bright the sand is.
export class Jar {
  constructor(label = '') {
    this.g = new THREE.Group(); mesh(FRAME, brass(), 0, 0, 0, this.g); mesh(GLASS, glass(), 0, 0, 0, this.g).castShadow = false; this.sand = glow(GOLD, 1.5);
    this.top = mesh(FUNNEL, this.sand, 0, 0.51, 0, this.g); this.low = mesh(HEAP, this.sand, 0, 0.075, 0, this.g); this.run = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), this.sand, 0, 0.3, 0, this.g); for (const o of [this.top, this.low, this.run]) o.castShadow = false;
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: GOLD, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.halo.position.y = 0.5; this.g.add(this.halo);
    if (label) { const paper = mat('#f3e3c4', { rough: 0.9, rimS: 0 }), p = mesh(rbox(0.44, 0.17, 0.02, 0.01, 1), [paper, paper, paper, paper, new THREE.MeshStandardMaterial({ map: textTex(label, { w: 440, h: 170, bg: '#f7ead0', fg: '#3b2219', size: 120 }), roughness: 0.9 }), paper], 0, 0.2, 0.275, this.g); p.castShadow = false; }
  }
  at(p, s = 1, { level = 0.6, k = 1, ry = 0, tilt = 0 } = {}) {
    const g = this.g; g.visible = s > 0.001; g.position.copy(p); g.scale.setScalar(Math.max(0.001, s)); g.rotation.set(0, ry, tilt); const l = clamp(level); this.top.scale.setScalar(Math.max(0.02, l ** 0.5)); this.low.scale.set(1, lerp(1, 0.25, l), 1); this.run.visible = l > 0.02 && k > 0.1;
    this.sand.color.set(GOLD).multiplyScalar(0.12 + 1.35 * k); this.halo.material.opacity = 0.34 * k; this.halo.scale.setScalar(1.9); return p;
  }
}

// Many still jars, drawn together. Every place is [x, y, z, size, yaw, brightness].
export class Jars {
  constructor(n) {
    this.g = new THREE.Group(); this.n = n; const sand = mergeGeometries([HEAP.clone().scale(1, 0.7, 1).translate(0, 0.075, 0), FUNNEL.clone().scale(0.8, 0.8, 0.8).translate(0, 0.51, 0)].map(flat)), warm = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    this.parts = [[FRAME, brass()], [sand, warm], [GLASS, glass()]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; this.g.add(o); return o; }); this.sand = this.parts[1]; this.c = new THREE.Color(); for (let i = 0; i < n; i++) this.sand.setColorAt(i, this.c.set(GOLD));
  }
  each(fn) {
    for (let i = 0; i < this.n; i++) { const [x, y, z, s = 1, ry = 0, k = 1] = fn(i) || [0, -50, 0, 0.001]; M.compose(V(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), V(1, 1, 1).multiplyScalar(Math.max(1e-4, s))); this.parts.forEach((o) => o.setMatrixAt(i, M)); this.sand.setColorAt(i, this.c.set(GOLD).multiplyScalar(0.1 + 1.1 * k)); }
    this.parts.forEach((o) => { o.instanceMatrix.needsUpdate = true; }); this.sand.instanceColor.needsUpdate = true; return this;
  }
}

// A clock face with hands that point at `time` hours.
export function clockFace(parent, R, x, y, z, { k = 1.15, bg = '#fff0cf', fg = '#3a2118' } = {}) {
  const g = group(parent, x, y, z), t = canvasTex(512, 512, (c) => { c.fillStyle = bg; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill(); c.strokeStyle = fg; c.lineWidth = 18; c.stroke(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 58px "Cinzel"'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i * Math.PI / 6; c.fillText(n, 256 + Math.sin(a) * 186, 262 - Math.cos(a) * 186); }); for (let i = 0; i < 60; i++) { c.save(); c.translate(256, 256); c.rotate(i * Math.PI / 30); c.fillRect(-2, -240, 4, i % 5 ? 10 : 20); c.restore(); } });
  const f = new THREE.Mesh(new THREE.CircleGeometry(R, 60), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k * 0.97, k * 0.88), toneMapped: false })); g.add(f); mesh(new THREE.TorusGeometry(R, R * 0.07, 12, 60), brass(), 0, 0, 0.02, g);
  const hand = (w, l) => { const o = new THREE.Mesh(rbox(w, l, 0.03, 0.01, 1).clone().translate(0, l * 0.42, 0), new THREE.MeshBasicMaterial({ color: '#241410' })); o.position.z = 0.05; g.add(o); return o; }, h = hand(R * 0.075, R * 0.55), m = hand(R * 0.05, R * 0.85), s = hand(R * 0.02, R * 0.9); s.material = glow('#d8342a', 1); mesh(new THREE.SphereGeometry(R * 0.06, 12, 8), brass(), 0, 0, 0.06, g);
  return { g, at: (time, sec = 0) => { h.rotation.z = -time * Math.PI / 6; m.rotation.z = -(time % 1) * Math.PI * 2; s.rotation.z = -sec * Math.PI / 30; } };
}

const lit = (parent, text, w, h, x, y, z, o = {}, k = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(text, { w: Math.round(200 * w / h), h: 200, font: 'Cinzel', size: 120, ...o }), color: new THREE.Color(k, k, k), toneMapped: false })); m.position.set(x, y, z); parent.add(m); return m; };

// The round vault: shelves of jars on every side of a small table, and a great clock at the back.
export function vault(scene) {
  const g = group(scene), b = new Batch(), R = 5.6, COLS = 37, ROWS = 8, r = rng(5), spots = [], floor = mesh(new THREE.CircleGeometry(9, 60), mat('#3a2018', { rough: 0.32, normal: 'leather', ns: 0.1, rimS: 0 }), 0, 0, 0, g); floor.rotation.x = -H;
  for (let c = 0; c < COLS; c++) {
    const a = lerp(-2.15, 2.15, c / (COLS - 1)), x = Math.sin(a) * R, z = -Math.cos(a) * R, ry = -a; b.box(walnut(), 0.72, 7.4, 0.06, x * 1.05, 3.7, z * 1.05, ry); b.box(wood(), 0.07, 7.4, 0.5, Math.sin(a + 0.058) * R, 3.7, -Math.cos(a + 0.058) * R, -(a + 0.058));
    for (let q = 0; q <= ROWS; q++) { const y = 0.25 + q * 0.86; b.box(wood(), 0.72, 0.06, 0.54, x, y, z, ry); if (q < ROWS && !(Math.abs(a) < 0.33 && q > 2 && q < 7) && r() > 0.05) spots.push([x * 0.985, y + 0.03, z * 0.985, 0.55 + r() * 0.12, ry + r(), 0.45 + r() * 0.75]); }
  }
  b.box(wood(), 1.05, 0.12, 2.3, 0, 1.02, 0); b.box(walnut(), 0.86, 0.96, 2.1, 0, 0.48, 0); b.box(brass(), 1.09, 0.03, 2.34, 0, 0.965, 0); b.build(g);
  const jars = new Jars(spots.length); jars.each((i) => spots[i]); g.add(jars.g); const clock = clockFace(g, 1.62, 0, 4.32, -5.05, { k: 1.0 }); clock.at(9.2);
  for (let i = 0; i <= 22; i++) { const a = lerp(-0.4, Math.PI + 0.4, i / 22), o = mesh(rbox(0.17, 0.42, 0.14, 0.05, 2), glow(i % 2 ? '#ffd9a0' : '#ffb35a', 1.5), Math.cos(a) * 2.2, 4.32 + Math.sin(a) * 2.2, -4.9, g); o.rotation.z = a - H; o.castShadow = false; } // an arch of lights around the clock
  return { g, jars, spots, clock };
}

// The building from outside, with the board that explains the story in one look.
export function facade(scene) {
  const g = group(scene), b = new Batch(), brick = mat('#8a4f3c', { rough: 0.92, normal: 'stone', ns: 0.4, rimS: 0 }), cream = mat('#e6d3b8', { rough: 0.85, normal: 'stone', ns: 0.2, rimS: 0 }), road = mesh(new THREE.PlaneGeometry(80, 60), mat('#57494f', { rough: 0.75, normal: 'stone', ns: 0.4, rimS: 0 }), 0, 0, 10, g); road.rotation.x = -H;
  b.box(brick, 13, 12, 6, 0, 6, -10); b.box(cream, 13.6, 0.4, 6.6, 0, 12, -10); b.box(mat('#7d6d68', { rough: 0.8, normal: 'stone', ns: 0.4, rimS: 0 }), 5.2, 0.05, 40, 0, 0.02, 13);
  for (let i = 0; i < 4; i++) b.box(cream, 9.4 - i * 0.5, 0.17, 3.4 - i * 0.55, 0, 0.085 + i * 0.17, -5.4 - i * 0.2);
  for (const x of [-4, -2.35, 2.35, 4]) { b.add(new THREE.CylinderGeometry(0.3, 0.36, 4.3, 18), cream, x, 2.8, -5.3); b.box(cream, 0.95, 0.24, 0.95, x, 4.95, -5.3); b.box(cream, 0.95, 0.24, 0.95, x, 0.78, -5.3); }
  b.box(cream, 9.6, 1.25, 1.7, 0, 5.65, -5.6); b.box(brick, 8.2, 3.6, 0.8, 0, 8, -6.2); b.box(cream, 8.8, 0.26, 1.2, 0, 9.85, -6.2); b.box(walnut(), 3.0, 3.9, 0.2, 0, 2.6, -6.95);
  for (const s of [-1, 1]) { b.box(walnut(), 0.1, 3.4, 1.2, s * 1.55, 2.4, -6.3); for (const y of [2.6, 8.2]) for (const x of [3.35, 5.2]) b.box(glow('#ffca7a', 0.95), 1.0, y > 5 ? 1.7 : 2.3, 0.1, s * x, y, -6.98); }
  const glows = { bulb: glow('#ffcf8a', 1.9), sprites: [] }; for (const z of [-3, 3, 9]) for (const s of [-1, 1]) lamp(b, g, s * 3.9, z, glows); [[-7.6, -3, 1.5], [7.8, -3.5, 1.6], [-8.4, 4, 1.4], [8.6, 5, 1.4]].forEach(([x, z, s], i) => tree(b, x, z, s, 70 + i)); b.build(g);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.4), glow('#ffcf8a', 1.25)); door.position.set(0, 2.45, -6.83); g.add(door); lit(g, 'TIME LIBRARY', 8.6, 1.02, 0, 5.66, -4.73, { bg: '#2b1722', fg: '#ffe6b8', size: 130 }, 1.25); lit(g, 'WE LEND/YOU TIME', 3.3, 1.9, -2.2, 8.0, -5.78, { bg: '#1c3a3a', fg: '#fff1d2', size: 72, w: 360 }, 1.15);
  const clock = clockFace(g, 1.35, 2.35, 8.0, -5.72), h = new Batch(); hostel(h, g, -17, -14, 12, 13, 8, 0.25, 81, '#6d5a7c'); hostel(h, g, 17, -14, 12, 15, 8, -0.25, 82, '#7a5160'); h.build(g); return { g, clock };
}

// A board that drops into the picture, hung from two strings.
export function board(text, { w = 1.9, h = 0.52, bg = '#1c2b45', fg = '#fff1d2' } = {}) {
  const g = new THREE.Group(); mesh(rbox(w, h, 0.05, 0.03, 2), mat(bg, { rough: 0.6, rimS: 0.15 }), 0, 0, 0, g); lit(g, text, w * 0.94, h * 0.86, 0, 0, 0.028, { bg, fg, size: 104, font: 'Baloo 2' }, 1.1); for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 3, 5), brass(), s * w * 0.4, 1.5 + h / 2, 0, g); return g;
}

// The last month on a wall: thirty days, and the final seven glow until they fly off. `ages(i)` is how long ago day i left.
export function calendar() {
  const g = new THREE.Group(), days = []; mesh(rbox(3.5, 3.7, 0.12, 0.05), walnut(), 0, 0, -0.1, g); lit(g, 'LAST SEMESTER', 3.2, 0.52, 0, 1.45, -0.02, { bg: '#7a2430', fg: '#fff1d2', size: 100, font: 'Baloo 2' });
  for (let i = 0; i < 30; i++) { const late = i > 22, m = new THREE.MeshStandardMaterial({ map: textTex(String(i + 1), { w: 160, h: 160, bg: late ? '#ffb03a' : '#f7ead0', fg: late ? '#4a1410' : '#5a4038', size: 92 }), roughness: 0.85, emissive: late ? '#ff9a2a' : '#000000', emissiveIntensity: late ? 0.5 : 0 }), o = mesh(rbox(0.46, 0.46, 0.03, 0.02, 1), m, 0, 0, 0, g); o.userData = { late, i, home: V(-1.3 + (i % 6) * 0.52, 0.86 - Math.floor(i / 6) * 0.53, 0) }; days.push(o); }
  return { g, at: (ages) => days.forEach((o) => { const { late, i, home } = o.userData, q = late ? Math.max(0, ages(i - 23)) : 0; o.visible = q < 1.4; o.position.copy(home).add(V(noise(i, 3) * q * 1.6 + q * 0.4, q * q * 1.5 + q * 0.5, q * 2.6)); o.rotation.set(q * 4 + i * q, q * 3, q * 2); }) };
}

// The notice, as a sheet of paper.
export const notice = () => canvasTex(620, 820, (c) => {
  c.fillStyle = '#f8ecd4'; c.fillRect(0, 0, 620, 820); c.fillStyle = '#7a2430'; c.fillRect(0, 0, 620, 150); c.fillStyle = '#fff1d2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 58px "Cinzel"'; c.fillText('TIME LIBRARY', 310, 62); c.font = '800 34px "Baloo 2"'; c.fillText('Final notice', 310, 116);
  c.textAlign = 'left'; c.font = '800 38px "Baloo 2"'; [['Name', 'Kabir'], ['Borrowed', '168 hours'], ['Returned', '0 hours']].forEach(([a, b], i) => { c.fillStyle = '#8a6a58'; c.fillText(a, 60, 222 + i * 62); c.fillStyle = '#3b2219'; c.fillText(b, 300, 222 + i * 62); });
  c.textAlign = 'center'; c.fillStyle = '#c22a2a'; c.font = '900 176px "Baloo 2"'; c.fillText('7 DAYS', 310, 540); c.font = '800 62px "Baloo 2"'; c.fillText('OVERDUE', 310, 650); c.fillStyle = '#3b2219'; c.font = '800 32px "Baloo 2"'; c.fillText('Collected tonight, 12:00 AM', 310, 752);
});

// People made of blocks that fall away into light. Returns a function of how much is gone, from the feet up.
export function dissolving(w) {
  const cut = { value: -9 }, made = new Map();
  const patched = (m) => {
    if (made.has(m)) return made.get(m); const c = m === w.faceMat ? m : m.clone(), before = m.onBeforeCompile, key = m.customProgramCacheKey(), shaded = c.isMeshStandardMaterial; made.set(m, c);
    c.onBeforeCompile = (s, r) => {
      before.call(m, s, r); s.uniforms.uCut = cut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nvec3 cell = floor(vAt * 15.0); float edge = vAt.y + fract(sin(dot(cell, vec3(12.98, 78.23, 37.71))) * 43758.54) * 0.5 - uCut; if (edge < 0.0) discard;');
      if (shaded) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(3.2, 1.5, 0.35) * smoothstep(0.16, 0.0, edge);');
    };
    c.customProgramCacheKey = () => 'cut' + (shaded ? 's' : 'b') + key; return c;
  };
  w.root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(patched) : patched(o.material); });
  return (k) => { cut.value = k <= 0 ? -9 : lerp(-0.1, 2.75, k); w.root.traverse((o) => { if (o.isMesh) o.castShadow = k < 0.35; }); };
}

export class Glitter {
  constructor(n = 520) { const r = rng(77); this.o = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); this.m = new THREE.InstancedMesh(rbox(1, 1, 1, 0.2, 1), glow('#ffb54a', 2.0), n); this.m.frustumCulled = false; this.m.castShadow = false; }
  // Dust from somebody who stands at p and goes between t0 and t0 + d. With `back`, the same dust gathers instead.
  at(p, t, t0, d, { tall = 2.2, back = false } = {}) {
    this.m.visible = true;
    this.o.forEach(([h, b, c, e, f], i) => {
      const gone = t0 + h * d, age = back ? gone - t : t - gone, life = 1.1 + e * 1.5, k = age / life, s = k < 0 || k > 1 ? 0 : (0.018 + 0.035 * f) * (1 - k) ** 0.6 * Math.min(1, k * 14 + 0.3), q = Math.max(0, age);
      M.compose(V(p.x + (b - 0.5) * 0.62 + noise(q * 1.3 + i, 1) * 0.55 * q + (b - 0.5) * q * 0.5, p.y + h * tall + q * (0.35 + e * 0.9) + noise(q * 1.1 + i, 2) * 0.25 * q, p.z + (c - 0.5) * 0.45 + noise(q * 1.2 + i, 3) * 0.5 * q), Q.setFromEuler(E.set(q * 4 + i, q * 3, i)), V(1, 1, 1).multiplyScalar(Math.max(1e-5, s))); this.m.setMatrixAt(i, M);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
