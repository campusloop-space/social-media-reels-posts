// The campus quad at dusk: slab paving, main building with clock tower, hostels, trees, chai stall, lamps, sky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, lerp, mat, rbox, mesh, group, glow, canvasTex, softDot } from './lib.js';

export const flat = (g) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
// Collects boxes per material and merges them, so a building is a handful of draw calls.
export class Batch {
  constructor() { this.m = new Map(); }
  add(g, m, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) { const q = flat(g).applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(sx, sy, sz))); if (!this.m.has(m)) this.m.set(m, []); this.m.get(m).push(q); return this; }
  box(m, w, h, d, x, y, z, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry); }
  build(parent, { cast = true } = {}) { for (const [m, gs] of this.m) { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); } return parent; }
}

function paving(scene) {
  const r = rng(11), items = [], rows = 92, D = 0.78;
  for (let i = 0; i < rows; i++) {
    const z = 30 - i * D; let x = -21 + (i % 2) * 0.5;
    while (x < 21) { const w = 0.85 + r() * 0.75; items.push([x + w / 2, z, w - 0.055, D - 0.055, r()]); x += w; }
  }
  const g = rbox(1, 0.3, 1, 0.035, 2), m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0.05 }), o = new THREE.InstancedMesh(g, m, items.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  m.normalMap = mat('#fff', { normal: 'stone', rimS: 0 }).normalMap; m.normalScale.set(0.85, 0.85); m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_NORMALMAP\nvNormalMapUv = (instanceMatrix * vec4(position, 1.0)).xz * 0.42 + instanceMatrix[3].zx * 0.37;\n#endif'); };
  items.forEach(([x, z, w, d, k], i) => { q.setFromEuler(new THREE.Euler((k - 0.5) * 0.02, 0, (((k * 7) % 1) - 0.5) * 0.022)); M.compose(V(x, -0.15 - k * 0.022, z), q, V(w, 1, d)); o.setMatrixAt(i, M); o.setColorAt(i, c.setHSL(0.65 + k * 0.05, 0.09 + k * 0.05, 0.2 + ((k * 13) % 1) * 0.11)); });
  o.receiveShadow = true; o.castShadow = false; scene.add(o);
  const under = mesh(new THREE.PlaneGeometry(220, 220), mat('#15122a', { rough: 1, rimS: 0 }), 0, -0.24, 0, scene); under.rotation.x = -Math.PI / 2;
  return { mesh: o, items };
}

const windowsTex = (cols, rows, seed, lit = 0.55) => canvasTex(cols * 32, rows * 40, (g, w, h) => {
  const r = rng(seed); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { if (r() > lit) { g.fillStyle = '#0b0c1c'; g.fillRect(x * 32 + 7, y * 40 + 8, 18, 24); continue; } const warm = r(); g.fillStyle = warm > 0.3 ? `hsl(${34 + r() * 12},90%,${46 + r() * 22}%)` : `hsl(${255 + r() * 20},70%,${54 + r() * 14}%)`; g.fillRect(x * 32 + 7, y * 40 + 8, 18, 24); g.fillStyle = 'rgba(10,5,20,.75)'; g.fillRect(x * 32 + 15, y * 40 + 8, 2, 24); g.fillRect(x * 32 + 7, y * 40 + 19, 18, 2); if (r() > 0.75) g.fillRect(x * 32 + 10, y * 40 + 22, 6, 10); }
});
export function hostel(b, scene, x, z, w, h, d, ry, seed, wall) {
  const m = mat(wall, { rough: 0.95, normal: 'stone', ns: 0.35, rimS: 0 }), trim = mat('#d9cfe2', { rough: 0.9, rimS: 0 }), t = windowsTex(Math.round(w / 1.5), Math.round(h / 1.9), seed);
  b.box(m, w, h, d, x, h / 2, z, ry); b.box(trim, w + 0.5, 0.35, d + 0.5, x, h, z, ry); b.box(trim, w + 0.3, 0.2, d + 0.3, x, h * 0.5, z, ry);
  const mw = new THREE.MeshStandardMaterial({ color: '#0d0d1c', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.95, roughness: 0.35 });
  for (const k of [0, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(k ? d * 0.92 : w * 0.94, h * 0.92), mw), a = ry + (k ? (x > 0 ? -1 : 1) * Math.PI / 2 : 0), off = (k ? w : d) / 2 + 0.03; p.position.set(x + Math.sin(a) * off, h * 0.5, z + Math.cos(a) * off); p.rotation.y = a; scene.add(p); }
}
function mainBuilding(scene) { // red sandstone and cream, arcade below, clock tower above
  const b = new Batch(), red = mat('#8d4438', { rough: 0.92, normal: 'stone', ns: 0.4, rimS: 0 }), cream = mat('#e3d3c0', { rough: 0.9, normal: 'stone', ns: 0.2, rimS: 0 }), dark = mat('#160f22', { rough: 1, rimS: 0 }), z = -34;
  b.box(red, 38, 11, 7, 0, 5.5, z); b.box(cream, 39, 0.6, 7.8, 0, 11.1, z); b.box(cream, 38.6, 0.35, 7.5, 0, 5.4, z);
  for (let i = -7; i <= 7; i++) { if (Math.abs(i) < 1) continue; const x = i * 2.5; b.box(cream, 0.42, 5.2, 0.5, x - 1.25, 2.6, z + 3.7); b.box(dark, 1.7, 3.4, 0.12, x, 1.9, z + 3.52); b.add(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), dark, x, 3.6, z + 3.52); }
  b.box(cream, 1.2, 0.5, 8, -19.2, 0.25, z); b.box(red, 7, 20, 7.6, 0, 10, z + 0.4); b.box(cream, 7.8, 0.6, 8.4, 0, 20.2, z + 0.4); b.box(red, 5.4, 5.2, 5.4, 0, 23, z + 0.4); b.box(cream, 6.2, 0.5, 6.2, 0, 25.8, z + 0.4);
  b.add(new THREE.ConeGeometry(4, 4.4, 4).rotateY(Math.PI / 4), mat('#3f2b63', { rough: 0.7, rimS: 0.2 }), 0, 28.2, z + 0.4); b.box(dark, 3.4, 5.4, 0.2, 0, 2.7, z + 4.25);
  for (let i = 0; i < 6; i++) b.box(cream, 7 + i * 0.7, 0.16, 0.6, 0, 0.9 - i * 0.16, z + 4.6 + i * 0.5);
  b.build(scene);
  const wt = windowsTex(24, 2, 8, 0.72), w = new THREE.Mesh(new THREE.PlaneGeometry(37, 4.4), new THREE.MeshStandardMaterial({ color: '#0d0d1c', emissive: '#fff', emissiveMap: wt, emissiveIntensity: 0.95 })); w.position.set(0, 8.3, z + 3.53); scene.add(w);
  const clock = canvasTex(256, 256, (g) => { g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = '#3a2150'; g.lineWidth = 12; g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.fillStyle = '#3a2150'; g.fillRect(-4, -108, 8, i % 3 ? 14 : 26); g.restore(); } g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 46); g.stroke(); g.beginPath(); g.moveTo(128, 128); g.lineTo(100, 74); g.stroke(); });
  const c = new THREE.Mesh(new THREE.CircleGeometry(2.05, 40), new THREE.MeshBasicMaterial({ map: clock, color: new THREE.Color(1.25, 1.2, 1.1), toneMapped: false })); c.position.set(0, 23, z + 3.16); scene.add(c);
  const sign = canvasTex(1024, 128, (g) => { g.clearRect(0, 0, 1024, 128); g.font = '900 84px "Cinzel"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe9c4'; g.fillText('MAIN  BUILDING', 512, 68); }); const s = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.8), new THREE.MeshBasicMaterial({ map: sign, transparent: true })); s.position.set(0, 6.4, z + 4.24); scene.add(s);
}
export function tree(b, x, z, s, seed) {
  const r = rng(seed), bark = mat('#4a3140', { rough: 1, normal: 'leather', rimS: 0.1 }), leaves = [mat('#2c5a46', { rough: 0.95, rimS: 0.18 }), mat('#3a7352', { rough: 0.95, rimS: 0.18 }), mat('#234a46', { rough: 0.95, rimS: 0.18 })];
  b.add(new THREE.CylinderGeometry(0.16 * s, 0.32 * s, 3.2 * s, 9), bark, x, 1.6 * s, z);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, R = r() * 1.5 * s, g = new THREE.IcosahedronGeometry((0.65 + r() * 0.6) * s, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const q = 1 + Math.sin(p.getX(k) * 9 + p.getY(k) * 7 + i) * 0.08; p.setXYZ(k, p.getX(k) * q, p.getY(k) * q * 0.85, p.getZ(k) * q); } g.computeVertexNormals(); b.add(g, leaves[i % 3], x + Math.cos(a) * R, (3.3 + r() * 1.9) * s, z + Math.sin(a) * R); }
}
export function lamp(b, scene, x, z, glows) {
  const iron = mat('#1b1830', { rough: 0.5, metal: 0.6, rimS: 0.3 }); b.add(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 8), iron, x, 1.8, z); b.box(iron, 0.34, 0.1, 0.34, x, 3.62, z); b.box(iron, 0.4, 0.08, 0.4, x, 4.14, z);
  b.box(glows.bulb, 0.24, 0.42, 0.24, x, 3.88, z); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#ffb765', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, 3.88, z); s.scale.setScalar(2.2); scene.add(s); glows.sprites.push(s);
}
function chaiStall(scene, x, z, ry) {
  const g = group(scene, x, 0, z); g.rotation.y = ry; const b = new Batch(), wood = mat('#7a4a2b', { rough: 0.9, normal: 'leather', rimS: 0.1 }), steel = mat('#b9bfd6', { rough: 0.25, metal: 0.85, rimS: 0.2 });
  b.box(wood, 2.8, 0.95, 0.9, 0, 0.475, 0); b.box(mat('#c9b7a4', { rimS: 0 }), 3, 0.08, 1.05, 0, 0.98, 0); for (const s of [-1, 1]) for (const d of [-1, 1]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), wood, s * 1.4, 1.3, d * 0.75);
  for (let i = 0; i < 8; i++) b.box(mat(i % 2 ? '#7C3AED' : '#f0e8ff', { rough: 0.9, rimS: 0.1 }), 0.39, 0.05, 2, -1.365 + i * 0.39, 2.62, 0.05);
  b.add(new THREE.SphereGeometry(0.2, 14, 10), steel, -0.7, 1.2, 0); b.add(new THREE.CylinderGeometry(0.13, 0.17, 0.3, 12), steel, -0.2, 1.17, 0); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 10), mat('#c57a3a', { rough: 0.2, emissive: '#7a3a10', ei: 0.4 }), 0.3 + (i % 3) * 0.16, 1.08, -0.1 + Math.floor(i / 3) * 0.17); b.build(g);
  const t = canvasTex(512, 128, (c) => { c.fillStyle = '#2b1055'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#ffe08a'; c.font = '900 74px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CHAI ₹10', 256, 70); }); const s = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: t })); s.position.set(0, 2.3, 1.06); g.add(s);
}
function noticeBoard(scene, x, z, ry) { // indirect plug: one of many flyers on the campus notice board
  const g = group(scene, x, 0, z); g.rotation.y = ry; const wood = mat('#5b3626', { rough: 0.9, normal: 'leather', rimS: 0.1 }); for (const s of [-1, 1]) mesh(rbox(0.12, 2.5, 0.12, 0.02), wood, s * 1.25, 1.25, 0, g); mesh(rbox(2.7, 1.6, 0.1, 0.03), wood, 0, 1.7, 0, g);
  const t = canvasTex(768, 440, (c) => { const r = rng(3); c.fillStyle = '#a9743f'; c.fillRect(0, 0, 768, 440); const pp = [['END-SEM', 'DATE SHEET', '#fff8ec'], ['LOST:', 'my CGPA', '#ffe27a'], ['campusloop', '.space', '#d9c2ff'], ['ROOM 214', 'geyser', '#c8f0ff'], ['FEST', 'auditions', '#ffb7b0'], ['75%', 'or debarred', '#fff8ec']]; pp.forEach(([a, b, col], i) => { c.save(); c.translate(135 + (i % 3) * 248, 118 + Math.floor(i / 3) * 205); c.rotate((r() - 0.5) * 0.16); c.fillStyle = col; c.fillRect(-104, -86, 208, 172); c.fillStyle = '#d33'; c.beginPath(); c.arc(0, -72, 8, 0, 7); c.fill(); c.fillStyle = '#25143f'; c.textAlign = 'center'; c.font = '900 34px "Baloo 2"'; c.fillText(a, 0, -8); c.font = '700 28px "Baloo 2"'; c.fillText(b, 0, 34); c.restore(); }); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.42), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.25 })); p.position.set(0, 1.7, 0.06); g.add(p);
}
function bunting(b, x0, z0, x1, z1, y, n, bulbs) { for (let i = 0; i <= n; i++) { const k = i / n, sag = Math.sin(k * Math.PI) * 0.9; b.add(new THREE.SphereGeometry(0.06, 6, 5), bulbs[i % bulbs.length], lerp(x0, x1, k), y - sag, lerp(z0, z1, k)); } }

// Night sky dome with stars; the uniforms are recoloured by the story lights.
export function makeSky(scene) {
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#050414') }, mid: { value: new THREE.Color('#1c1650') }, low: { value: new THREE.Color('#5b2f86') }, stars: { value: 1 }, mono: { value: 0 } }, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: `varying vec3 vP; uniform vec3 top, mid, low; uniform float stars, mono; float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
    void main(){ float y = max(vP.y, 0.0); vec3 c = mix(low, mid, smoothstep(0.0, 0.28, y)); c = mix(c, top, smoothstep(0.18, 0.75, y)); vec3 q = vP * 150.0, id = floor(q); float r = h(id); vec3 f = fract(q) - 0.5; float s = step(0.9925, r) * smoothstep(0.32, 0.0, length(f)) * (0.4 + 0.9 * h(id + 3.0)); c += s * stars * smoothstep(0.03, 0.25, y) * vec3(0.85, 0.88, 1.0);
    c = mix(c, vec3(dot(c, vec3(0.3,0.5,0.2))) * vec3(0.55,0.6,0.85), mono); gl_FragColor = vec4(c, 1.0); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 20), sky); scene.add(o); return o;
}

export function buildWorld(scene) {
  const W = {}; W.paving = paving(scene); const far = group(scene), near = group(scene); mainBuilding(far); Object.assign(W, { far, near });
  const h = new Batch(), b = new Batch(), glows = { bulb: glow('#ffcf8a', 1.9), sprites: [] };
  hostel(h, far, -25, -20, 13, 14, 9, 0.42, 21, '#6d5a7c'); hostel(h, far, 25, -20, 13, 16, 9, -0.42, 22, '#7a5160'); hostel(h, far, -27, 0, 9, 11, 13, 0.05, 23, '#58597f'); hostel(h, far, 27, 1, 9, 12, 13, -0.05, 24, '#6a5478'); hostel(h, far, -24, 21, 12, 10, 9, 2.6, 25, '#6d5a7c'); hostel(h, far, 24, 22, 12, 13, 9, -2.6, 26, '#58597f'); hostel(h, far, 0, 40, 26, 12, 8, Math.PI, 27, '#7a5160');
  [[-13, -22, 1.5], [13, -23, 1.6], [-16, -9, 1.3], [16.5, -8, 1.4], [-15, 8, 1.35], [16, 10, 1.3], [-10, 24, 1.4], [11, 25, 1.5]].forEach(([x, z, s], i) => tree(b, x, z, s, 40 + i));
  for (const z of [-24, -14, -4, 6, 15]) for (const s of [-1, 1]) lamp(b, near, s * 7.2, z, glows);
  for (const z of [-19, -9, 1, 11]) for (const s of [-1, 1]) { b.box(mat('#6b4430', { rough: 0.9, rimS: 0.1 }), 0.55, 0.1, 1.9, s * 8.2, 0.46, z); b.box(mat('#6b4430', { rough: 0.9, rimS: 0.1 }), 0.08, 0.5, 1.9, s * 8.5, 0.78, z); for (const d of [-0.75, 0.75]) b.box(mat('#1b1830', { rimS: 0.2 }), 0.5, 0.42, 0.08, s * 8.2, 0.21, z + d); }
  const bulbs = [glow('#ffce7a', 1.7), glow('#c79bff', 1.8), glow('#ff9d6b', 1.6)]; for (const z of [-24, -14, -4]) bunting(b, -7.2, z, 7.2, z + 10, 4.2, 26, bulbs); b.build(near); h.build(far);
  chaiStall(near, 10.4, -4.5, -1.0); noticeBoard(near, -9.6, -3.4, 0.95);
  // sky dome with stars
  W.sky = makeSky(scene); W.lamps = glows.sprites; W.bulb = glows.bulb; W.setAerial = (on) => { near.visible = !on; }; return W;
}

export function buildLights(scene) {
  const L = {}; L.hemi = new THREE.HemisphereLight('#7c86ff', '#2a1838', 0.36); scene.add(L.hemi);
  L.key = new THREE.DirectionalLight('#c3ccff', 1.05); L.key.castShadow = true; L.key.shadow.mapSize.set(2048, 2048); L.key.shadow.bias = -0.0006; L.key.shadow.normalBias = 0.03; L.key.shadow.radius = 4; scene.add(L.key, L.key.target);
  L.rim = new THREE.DirectionalLight('#a04bff', 0.8); scene.add(L.rim, L.rim.target); L.warm = new THREE.DirectionalLight('#ffb27a', 0.4); scene.add(L.warm, L.warm.target);
  L.face = new THREE.PointLight('#ffe2cf', 0, 9, 1.6); scene.add(L.face); L.pulse = new THREE.PointLight('#a9b6ff', 0, 26, 1.5); scene.add(L.pulse);
  // Aim every light at a focus point; `size` is the half-width of the shadow frustum.
  L.focus = (p, size = 9, { key = [6, 15, 9], rimDir = [-5, 7, -12] } = {}) => {
    L.key.position.set(p.x + key[0] * size / 7, p.y + key[1] * size / 7, p.z + key[2] * size / 7); L.key.target.position.copy(p); const c = L.key.shadow.camera; Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: size * 7 }); c.updateProjectionMatrix();
    L.rim.position.set(p.x + rimDir[0], p.y + rimDir[1], p.z + rimDir[2]); L.rim.target.position.copy(p); L.warm.position.set(p.x - 9, p.y + 3, p.z + 6); L.warm.target.position.copy(p); for (const l of [L.key, L.rim, L.warm]) l.target.updateMatrixWorld();
  };
  return L;
}
