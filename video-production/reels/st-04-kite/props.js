// What the kite festival is made of: paper kites that carry ink, glowing string, the sky, the old town and the terraces.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, clamp, lerp, smooth, rng, mesh, group, rbox, mat, glow, canvasTex, softDot } from '/lib.js';
import { Batch, flat, tree } from '/world.js';
import { textTex } from '/sets.js';
import { Student } from '/cast.js';

const H = Math.PI / 2, TAU = Math.PI * 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), C = new THREE.Color();
const plain = (c, rough = 0.9) => mat(c, { rough, rimS: 0 }), plaster = (c) => mat(c, { rough: 0.95, normal: 'stone', ns: 0.3, rimS: 0 }), timber = (c = '#8a5230') => mat(c, { rough: 0.75, normal: 'leather', ns: 0.16, rimS: 0 }), steel = () => mat('#c3c7d2', { rough: 0.24, metal: 0.85, rimS: 0 });
const flatMesh = (g, m, x, y, z, parent) => { const o = mesh(g, m, x, y, z, parent); o.castShadow = false; return o; };
export const dirOf = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); // az 0 looks along -z

// Light that paper and cloth share, set once per shot.
export const AIR = { uT: { value: 0 }, sun: { value: V(0, 0.2, -1) }, sunC: { value: new THREE.Color('#ffd796') }, amb: { value: new THREE.Color('#8fa0b8') }, haze: { value: new THREE.Color('#f3d3a6') }, hazeD: { value: 0.006 } };

// ---- kites ----
const TOP = 0.62, LOW = -0.6, MID = 0.06, WIDE = 0.6, SPAN = 1.3; // a kite about 1.2 high
const halfAt = (y) => (y > MID ? WIDE * (TOP - y) / (TOP - MID) : WIDE * (y - LOW) / (MID - LOW));
function paperGeo(n) {
  const pos = [], uv = [], idx = [], bend = (x) => -0.13 * (x / WIDE) ** 2, at = (x, y, u = x / SPAN + 0.5, v = y / SPAN + 0.5, z = bend(x)) => { pos.push(x, y, z); uv.push(u, v); return pos.length / 3 - 1; };
  const rows = [...Array(n)].map((_, i) => lerp(TOP, MID, i / n)).concat([...Array(n + 1)].map((_, i) => lerp(MID, LOW, i / n))), grid = rows.map((y) => [...Array(n + 1)].map((_, j) => at(lerp(-1, 1, j / n) * Math.max(0.001, halfAt(y)), y)));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [grid[i][j], grid[i][j + 1], grid[i + 1][j], grid[i + 1][j + 1]]; idx.push(a, c, b, b, c, d); }
  const fin = [at(0, -0.52, 0.02, 0.02, 0.004), at(-0.15, -0.76, 0.02, 0.02, 0.004), at(0.15, -0.76, 0.02, 0.02, 0.004)]; idx.push(...fin);
  let last = null; for (let i = 0; i <= n; i++) { const y = -0.7 - i / n * 0.7, w = 0.022 + 0.012 * (i % 2), p = [at(-w, y, 0.02, 0.02, 0), at(w, y, 0.02, 0.02, 0)]; if (last) idx.push(last[0], p[0], last[1], last[1], p[0], p[1]); last = p; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const PAPER = paperGeo(12), SMALL = paperGeo(3);
const px = (x, n) => (x / SPAN + 0.5) * n, py = (y, n) => (0.5 - y / SPAN) * n;

// Paper with a pattern, creases and, for a kite that has seen years, tape.
export const paperTex = ({ c1, c2 = c1, c3 = c1, pattern = 'plain', tape = [], edge = 'rgba(60,20,10,.28)' }) => canvasTex(512, 512, (c, n) => {
  const r = rng(9), path = () => { c.beginPath(); c.moveTo(px(0, n), py(TOP, n)); c.lineTo(px(WIDE, n), py(MID, n)); c.lineTo(px(0, n), py(LOW, n)); c.lineTo(px(-WIDE, n), py(MID, n)); c.closePath(); };
  c.fillStyle = c2; c.fillRect(0, 0, n, n); c.save(); path(); c.fillStyle = c1; c.fill(); c.clip();
  if (pattern === 'halves') { c.fillStyle = c3; c.fillRect(n / 2, 0, n / 2, n); }
  if (pattern === 'sun') { c.fillStyle = c3; c.beginPath(); c.arc(n / 2, py(0.06, n), 104, 0, 7); c.fill(); }
  if (pattern === 'band') { c.fillStyle = c3; c.fillRect(0, 0, n, py(0.3, n)); c.fillRect(0, py(-0.3, n), n, n); }
  if (pattern === 'rim') { c.strokeStyle = c3; c.lineWidth = 34; path(); c.stroke(); }
  for (let i = 0; i < 260; i++) { c.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(40,10,10,.06)'; c.lineWidth = 1 + r() * 2; const x = r() * n, y = r() * n, a = r() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60); c.stroke(); }
  c.strokeStyle = 'rgba(50,20,10,.3)'; c.lineWidth = 7; c.beginPath(); c.moveTo(n / 2, 0); c.lineTo(n / 2, n); c.stroke(); c.beginPath(); c.moveTo(px(-WIDE, n), py(MID, n)); c.quadraticCurveTo(n / 2, py(0.42, n), px(WIDE, n), py(MID, n)); c.stroke();
  for (const [x, y, w, h, a, col = 'rgba(255,240,205,.72)'] of tape) { c.save(); c.translate(px(x, n), py(y, n)); c.rotate(a); c.fillStyle = col; c.fillRect(-w * n / 2, -h * n / 2, w * n, h * n); c.strokeStyle = 'rgba(120,70,40,.35)'; c.lineWidth = 2; c.strokeRect(-w * n / 2, -h * n / 2, w * n, h * n); c.restore(); }
  c.strokeStyle = edge; c.lineWidth = 15; path(); c.stroke(); c.restore();
});
// Red holds the letters, green the order in which they come, blue a blurred copy that lets the ink grow from the middle of a stroke.
export function inkTex(text) {
  const n = 640, L = text.split('/'), make = () => Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }), sharp = make(), soft = make(), order = make(), width = (q, s) => { sharp.font = `800 ${s * n / SPAN}px "Baloo 2"`; return sharp.measureText(q).width * SPAN / n; };
  let best = [0, 0]; for (let mid = -0.12; mid <= 0.2; mid += 0.02) for (let s = 0.46; s > best[0]; s -= 0.01) if (L.every((q, i) => { const y = mid + ((L.length - 1) / 2 - i) * s * 0.88; return width(q, s) / 2 < 0.87 * Math.min(halfAt(y + s * 0.3), halfAt(y - s * 0.3)); })) { best = [s, mid]; break; }
  const [s, mid] = best, all = L.join('').length; let k = 0; order.fillStyle = '#000'; order.fillRect(0, 0, n, n);
  for (const c of [sharp, soft]) { c.fillStyle = '#000'; c.fillRect(0, 0, n, n); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.font = `800 ${s * n / SPAN}px "Baloo 2"`; } soft.filter = `blur(${Math.max(3, s * 22)}px)`;
  L.forEach((q, i) => { const y = py(mid + ((L.length - 1) / 2 - i) * s * 0.88, n) + s * 0.06 * n / SPAN; let x = n / 2 - sharp.measureText(q).width / 2; for (const ch of q) { const w = sharp.measureText(ch).width, v = Math.round(k++ / all * 255); order.fillStyle = `rgb(${v},${v},${v})`; order.fillRect(x - 2, y - s * n / SPAN * 0.5, w + 4, s * n / SPAN); sharp.fillText(ch, x, y); soft.fillText(ch, x, y); x += w; } });
  const [a, b, c] = [sharp, soft, order].map((q) => q.getImageData(0, 0, n, n)); for (let i = 0; i < a.data.length; i += 4) { a.data[i + 1] = c.data[i]; a.data[i + 2] = b.data[i]; }
  return canvasTex(n, n, (q) => q.putImageData(a, 0, 0), { srgb: false });
}
const blank = canvasTex(4, 4, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 4, 4); }, { srgb: false });
const paperMat = (map, ink = blank, color = '#2a0614') => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { map: { value: map }, ink: { value: ink }, uInk: { value: 0 }, uInkA: { value: 1 }, uInkC: { value: new THREE.Color(color) }, uFl: { value: 1 }, uSeed: { value: 0 }, uGlow: { value: 1 }, ...AIR },
  vertexShader: `uniform float uT, uFl, uSeed; varying vec2 vUv; varying vec3 vW, vTint;
    void main(){ vUv = uv; vec3 p = position; float seed = uSeed; vTint = vec3(1.0);
      #ifdef USE_INSTANCING
        seed += float(gl_InstanceID) * 1.7;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vTint = instanceColor;
      #endif
      float far = abs(p.x) * 1.3 + max(0.0, 0.3 - p.y) * 0.7; p.z += (sin(p.y * 8.0 - uT * 12.0 + seed) * 0.6 + sin(p.x * 6.0 + uT * 9.0 + seed * 1.3) * 0.4) * uFl * 0.05 * far; if (p.y < -0.7) p.x += sin(p.y * 9.0 + uT * 10.0 + seed) * 0.12 * uFl * (-0.7 - p.y);
      vec4 w = vec4(p, 1.0);
      #ifdef USE_INSTANCING
        w = instanceMatrix * w;
      #endif
      w = modelMatrix * w; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D map, ink; uniform float uInk, uInkA, hazeD, uGlow; uniform vec3 uInkC, sun, sunC, amb, haze; varying vec2 vUv; varying vec3 vW, vTint;
    void main(){ vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), dir = vW - cameraPosition; float dist = length(dir); dir /= dist; vec3 b = texture2D(map, vUv).rgb * vTint;
      if (uInk > 0.0 && gl_FrontFacing) { vec3 m = texture2D(ink, vUv).rgb; float age = clamp((uInk * 1.25 - m.g) / 0.25, 0.0, 1.0), th = mix(1.05, 0.5, age), k = smoothstep(th - 0.12, th + 0.12, m.b); k = mix(k, m.r, smoothstep(0.75, 1.0, age)); k = max(k, smoothstep(0.04, 0.5, m.b) * 0.16 * age); b = mix(b, uInkC, k * uInkA * step(0.001, age)); }
      b *= mix(0.78, 1.14, smoothstep(0.1, 0.95, vUv.y)); float d = dot(N, sun), halo = pow(max(dot(dir, sun), 0.0), 7.0); vec3 c = b * (amb + sunC * max(d, 0.0) * 0.5) + b * mix(vec3(1.0), b, 0.45) * sunC * (max(-d, 0.0) * 0.62 + 0.1 + halo * 0.95 * uGlow);
      c = mix(c, haze, 1.0 - exp(-dist * hazeD)); gl_FragColor = vec4(c, 1.0); }`,
});

export class Kite {
  constructor({ text = '', ink = '#2a0614', seed = 0, ...paper }) {
    this.g = new THREE.Group(); this.m = paperMat(paperTex(paper), text ? inkTex(text) : blank, ink); this.m.uniforms.uSeed.value = seed; this.paper = mesh(PAPER, this.m, 0, 0, 0, this.g); this.paper.receiveShadow = false;
    const cane = plain('#d9b27a', 0.7), bow = new THREE.QuadraticBezierCurve3(V(-WIDE, MID, -0.14), V(0, 0.42, 0.09), V(WIDE, MID, -0.14)); mesh(rbox(0.014, 1.22, 0.012, 0.004, 1), cane, 0, 0.01, -0.016, this.g); mesh(new THREE.TubeGeometry(bow, 18, 0.007, 5), cane, 0, 0, -0.016, this.g);
    const line = glow('#ffe9c4', 0.9), leg = (y) => { const a = V(0, y, 0.01), b = V(0, 0, 0.24), o = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, a.distanceTo(b), 4), line); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); return o; }; this.tied = group(this.g); this.tied.add(leg(0.2), leg(-0.3)); this.m.uniforms.uT = AIR.uT;
  }
  // Paper at p that faces along n; `ink` runs from 0, nothing written, to 1.
  at(p, { n = V(0, 0, 1), roll = 0, s = 1, ink = 0, inkA = 1, flap = 1, tied = true, up = null, halo = 1 } = {}) {
    const z = n.clone().normalize(), u = (up || (Math.abs(z.y) > 0.93 ? V(0, 0, -1) : V(0, 1, 0))).clone(), x = u.cross(z).normalize(), y = z.clone().cross(x); this.g.visible = true; this.g.position.copy(p); this.g.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); this.g.rotateZ(roll); this.g.scale.setScalar(s);
    const q = this.m.uniforms; q.uInk.value = ink; q.uInkA.value = inkA; q.uFl.value = flap; q.uGlow.value = halo; this.tied.visible = tied; this.g.updateMatrixWorld(true); this.knot = this.g.localToWorld(V(0, 0, tied ? 0.24 : 0.01)); return this;
  }
}

// ---- string: every line is a strip that turns to the camera, sags and never gets thinner than a hair ----
export class Threads {
  constructor(n, seg = 30) {
    const g = new THREE.InstancedBufferGeometry(), pos = [], idx = []; for (let i = 0; i <= seg; i++) { for (const s of [-1, 1]) pos.push(i / seg, s, 0); if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.n = n; this.k = 0; this.a = ['a', 'b', 'c'].map((q) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(q, at); return at; }); g.instanceCount = 0; this.geo = g;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, uMin: { value: 0.0016 }, uAsp: { value: 0.5625 } },
      vertexShader: `attribute vec4 a, b, c; uniform float uT, uAsp, uMin; varying vec4 vC;
        vec3 at(float k){ vec3 p = mix(a.xyz, b.xyz, k); float q = k * (1.0 - k); p.y -= a.w * 4.0 * q; p.x += sin(k * 9.0 + uT * 5.0 + a.y) * a.w * 0.16 * q; return p; }
        void main(){ float k = position.x; vec4 p = projectionMatrix * viewMatrix * vec4(at(k), 1.0), q = projectionMatrix * viewMatrix * vec4(at(k + 0.01), 1.0); vec2 d = (q.xy / q.w - p.xy / p.w) * vec2(uAsp, 1.0); d /= max(length(d), 1e-6);
          float real = b.w * projectionMatrix[1][1] / max(p.w, 0.05), w = clamp(real, uMin, 0.011); p.xy += vec2(-d.y / uAsp, d.x) * position.y * w * 0.5 * p.w; gl_Position = p; vC = vec4(c.rgb, c.a * clamp(real / uMin, 0.35, 1.0)); }`,
      fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vC; }' })); this.m.frustumCulled = false; this.m.renderOrder = 3; this.g = this.m;
  }
  clear() { this.k = 0; }
  add(p, q, { sag = 0.2, w = 0.008, color = '#ffe2a8', k = 1.3, a = 0.95 } = {}) { if (this.k >= this.n) return; const i = this.k++, [A, B, D] = this.a; A.setXYZW(i, p.x, p.y, p.z, sag); B.setXYZW(i, q.x, q.y, q.z, w); C.set(color).multiplyScalar(k); D.setXYZW(i, C.r, C.g, C.b, a); }
  done() { this.geo.instanceCount = this.k; this.a.forEach((q) => { q.needsUpdate = true; }); this.m.visible = this.k > 0; }
}

// ---- the sky: sun, clouds, birds, three layers of kites, lanterns at dusk ----
const cloudTex = (seed) => canvasTex(512, 256, (c) => {
  const r = rng(seed), puffs = Array.from({ length: 26 }, () => { const x = 70 + r() * 372, k = 1 - Math.abs(x - 256) / 230; return [x, 178 - r() * 96 * k, 22 + r() * 46 * (0.4 + k)]; });
  for (const [off, col] of [[12, '214,150,140'], [0, '255,226,196'], [-12, '255,250,240']]) for (const [x, y, q] of puffs) { const g = c.createRadialGradient(x + off * 0.5, y + off, 0, x + off * 0.5, y + off, q); g.addColorStop(0, `rgba(${col},.5)`); g.addColorStop(0.6, `rgba(${col},.22)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 512, 256); }
});
const HUES = ['#ff5a4a', '#ffc23a', '#4fb8ff', '#ff7ab8', '#7fd06a', '#ffffff', '#b98aff', '#ff9a3a'];
export class Sky {
  constructor(scene) {
    this.g = group(scene); const add = (color, blend = THREE.AdditiveBlending, map = softDot) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: blend, fog: false, toneMapped: false })); s.renderOrder = -2; this.g.add(s); return s; };
    const tex = [3, 14, 25].map(cloudTex), r = rng(17); this.clouds = Array.from({ length: 30 }, (_, i) => { const s = add('#fff', THREE.NormalBlending, tex[i % 3]); s.userData = { az: i / 30 * TAU + r() * 0.2, el: 0.1 + (i % 5) * 0.2 + r() * 0.12, w: 44 + r() * 40, v: 0.004 + r() * 0.005 }; return s; });
    this.glow = add('#fff'); this.core = add('#fff'); this.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ fog: false, toneMapped: false })); this.g.add(this.disc);
    const swarm = (n, seed) => { const m = new THREE.InstancedMesh(SMALL, paperMat(paperTex({ c1: '#ffffff', c2: '#f2e2c8', c3: '#c9c9c9', pattern: 'halves' })), n), q = rng(seed); m.frustumCulled = false; this.g.add(m); m.userData.r = Array.from({ length: n }, () => [q(), q(), q(), q(), q(), q()]); for (let i = 0; i < n; i++) m.setColorAt(i, C.set(HUES[Math.floor(q() * 8)])); return m; };
    this.mid = swarm(60, 5); this.far = swarm(120, 6); this.far.material.uniforms.uSeed.value = 9;
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, 0.6, 0, -0.05, -0, 0, 0.12, 0.6, 0, -0.05, 0.3, 0, 0.12], 3)); this.birds = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#3a2a3a', side: THREE.DoubleSide, fog: false }), 44); this.birds.frustumCulled = false; this.g.add(this.birds);
    this.lamps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.24, 0.7, 8), glow('#ff9636', 1.9), 90); this.lamps.frustumCulled = false; this.g.add(this.lamps); const q = rng(8); this.lr = Array.from({ length: 90 }, () => [q(), q(), q(), q()]); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(270), 3)); this.halos = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDot, size: 4.2, color: '#ff8a3a', transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.halos.frustumCulled = false; this.g.add(this.halos);
  }
  // o: where the swarm hangs (az, el, w, h, near, far, n, m), what stays clear (keep: [[az, el, radius]]) and where its strings go (root, spread).
  at(t, { sun = [-0.35, 0.16], disc = 4.6, sunC = '#fff0c4', sunK = 3, glowC = '#ffc06a', glowK = 0.7, cloud = '#ffffff', cloudA = 0.9 }, { az = 0, el = 0.55, w = 1.3, h = 0.8, near = 18, far = 62, n = 44, m = 100, keep = [], root = [0, -5, -16], spread = 34, from = [0, 1.5, 0], lanterns = 0, birds = 1, size = 1 }, eye, threads) {
    this.g.visible = true; const S = dirOf(...sun), put = (s, d, x, y = x) => { s.position.copy(d).add(eye); s.scale.set(x, y, 1); };
    put(this.glow, S.clone().multiplyScalar(150), 150); this.glow.material.color.set(glowC).multiplyScalar(glowK); put(this.core, S.clone().multiplyScalar(148), 44); this.core.material.color.set(sunC).multiplyScalar(0.9); this.disc.position.copy(S).multiplyScalar(146).add(eye); this.disc.lookAt(eye); this.disc.scale.setScalar(disc); this.disc.material.color.set(sunC).multiplyScalar(sunK);
    for (const s of this.clouds) { const u = s.userData; put(s, dirOf(u.az + t * u.v, u.el).multiplyScalar(155), u.w, u.w * 0.46); s.material.color.set(cloud); s.material.opacity = cloudA * (0.55 + 0.45 * Math.sin(u.az * 7) ** 2); }
    const zero = (mm, i) => { M.makeScale(0, 0, 0); mm.setMatrixAt(i, M); }, X = V(), Y = V(), Z = V(), place = (mm, count, R0, R1, big, string) => {
      mm.userData.r.forEach(([a, b, c, d, e, f], i) => {
        if (i >= count) return zero(mm, i); const A = az + (a - 0.5) * w, L = el + (b - 0.5) * h; if (keep.some(([x, y, q]) => Math.hypot((A - x) * Math.cos(L), L - y) < q)) return zero(mm, i);
        const R = lerp(R0, R1, c), p = dirOf(A, L).multiplyScalar(R).add(V(...from)); p.x += Math.sin(t * 0.7 + d * 40) * 0.016 * R; p.y += Math.sin(t * 0.9 + e * 40) * 0.013 * R; Z.copy(eye).sub(p).normalize().add(V((d - 0.5) * 0.9, (e - 0.5) * 0.7, 0)).normalize(); const ro = (f - 0.5) * 1.3 + Math.sin(t * 1.3 + f * 30) * 0.16; Y.set(Math.sin(ro), Math.cos(ro), Math.abs(Z.y) > 0.9 ? -1 : 0); X.copy(Y).cross(Z).normalize(); Y.copy(Z).cross(X); const s = big * (0.85 + e * 0.5) * size; M.makeBasis(X, Y, Z).scale(S3.set(s, s, s)).setPosition(p); mm.setMatrixAt(i, M);
        if (string) { const q = V(root[0] + (d - 0.5) * spread + Math.sin(A) * R * 0.2, root[1] + f * 2, root[2] + (e - 0.5) * spread * 0.6); threads.add(p, q, { sag: R * 0.05, w: 0.012, color: '#fff0cf', k: 0.95, a: 0.42 }); }
      }); mm.instanceMatrix.needsUpdate = true; };
    place(this.mid, n, near, far, 1.35, true); place(this.far, m, 80, 135, 2.3, false);
    for (let i = 0; i < 22; i++) { const u = (i * 0.618) % 1, v = (i * 0.383) % 1, f = i < 13 ? 0 : 1, p = dirOf(az + (f ? 0.5 : -0.4) + t * (f ? -0.02 : 0.028) + u * 0.17, el * 0.75 + (f ? 0.18 : -0.03) + v * 0.07).multiplyScalar(70 + f * 20).add(eye), flap = Math.sin(t * 9 + i * 2) * 0.6; for (const s of [0, 1]) { M.compose(p, Q.setFromEuler(E.set(0.35, s ? Math.PI : 0, flap)), S3.setScalar(birds ? 1.5 : 0)); this.birds.setMatrixAt(i * 2 + s, M); } } this.birds.instanceMatrix.needsUpdate = true;
    const at = this.halos.geometry.attributes.position; this.lr.forEach(([a, b, c, d], i) => { const on = i < lanterns, p = dirOf(az + (a - 0.5) * w * 1.15, 0.03 + ((b + t * 0.006) % 1) * (el + h * 0.55)).multiplyScalar(lerp(26, 105, c)).add(V(...from)); p.x += Math.sin(t * 0.5 + d * 20) * 0.4; M.compose(p, Q.identity(), S3.setScalar(on ? 0.8 + d * 0.5 : 0)); this.lamps.setMatrixAt(i, M); at.setXYZ(i, p.x, on ? p.y : -500, p.z); }); this.lamps.instanceMatrix.needsUpdate = at.needsUpdate = true; this.lamps.visible = this.halos.visible = lanterns > 0;
  }
}

// ---- the old town ----
export const LIGHTS = { window: glow('#ffc878', 1), bulb: glow('#ffd08a', 1), sign: [] }; // windows and bulbs are dark by day, set per shot
const WALLS = ['#dba46c', '#c97f62', '#86b3ad', '#dcc492', '#bf7468', '#97aebd', '#cf9a98', '#a9b184'], TRIM = '#efe0c6';
const tank = (b, x, y, z, s = 1, c = '#26242c') => { const m = plain(c, 0.5); b.add(new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 1.1 * s, 18), m, x, y + 0.7 * s, z); b.add(new THREE.CylinderGeometry(0.22 * s, 0.62 * s, 0.24 * s, 18), m, x, y + 1.36 * s, z); b.add(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.1 * s, 12), m, x, y + 1.5 * s, z); for (const q of [0.4, 0.7, 1.0]) b.add(new THREE.CylinderGeometry(0.65 * s, 0.65 * s, 0.05 * s, 18), m, x, y + q * s, z); };
const dome = (b, x, y, z, s, c) => { const m = plaster(c); b.box(m, 2 * s, 0.14 * s, 2 * s, x, y + 0.07 * s, z); for (const i of [-1, 1]) for (const j of [-1, 1]) b.add(new THREE.CylinderGeometry(0.1 * s, 0.12 * s, 1.5 * s, 8), m, x + i * 0.8 * s, y + 0.85 * s, z + j * 0.8 * s); b.box(m, 2.2 * s, 0.16 * s, 2.2 * s, x, y + 1.65 * s, z); b.add(new THREE.SphereGeometry(0.95 * s, 16, 8, 0, 7, 0, H), m, x, y + 1.72 * s, z); b.add(new THREE.ConeGeometry(0.09 * s, 0.6 * s, 6), m, x, y + 2.9 * s, z); };
function windows(b, w, top, x, z, r, dark) { const n = Math.max(1, Math.floor(w / 1.7)); for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * w / n, Y = top - 1.9 - q * 2.5; b.box(r() > 0.42 ? LIGHTS.window : dark, 0.66, 1.1, 0.08, X, Y, z); b.box(plain(TRIM), 0.9, 0.12, 0.2, X, Y + 0.64, z + 0.04); b.box(plain(TRIM), 0.9, 0.1, 0.24, X, Y - 0.6, z + 0.05); if (r() > 0.35) for (const s of [-1, 1]) b.box(plain(['#3f7f86', '#4d6f3f', '#8a4a3a'][q % 3]), 0.3, 1.1, 0.05, X + s * 0.49, Y, z + 0.09); } }
// Little neighbours who fly from the roofs around.
function crowd(g, spots) {
  const cloth = mergeGeometries([rbox(0.5, 0.75, 0.34, 0.08, 1).clone().translate(0, 1.15, 0), rbox(0.14, 0.6, 0.15, 0.05, 1).clone().rotateX(-0.5).translate(0.32, 1.65, 0.16), rbox(0.14, 0.6, 0.15, 0.05, 1).clone().rotateX(0.7).translate(-0.32, 1.25, 0.2)].map(flat)), skin = mergeGeometries([rbox(0.48, 0.46, 0.44, 0.12, 2).clone().translate(0, 1.8, 0)].map(flat)), hair = mergeGeometries([rbox(0.52, 0.22, 0.48, 0.1, 1).clone().translate(0, 2.04, -0.02), rbox(0.44, 0.8, 0.28, 0.06, 1).clone().translate(0, 0.42, 0)].map(flat));
  const r = rng(12), set = [[cloth, () => HUES[Math.floor(r() * 8)]], [skin, () => ['#c68a62', '#9c6440', '#d09a72'][Math.floor(r() * 3)]], [hair, () => ['#231726', '#2a2238'][Math.floor(r() * 2)]]]; for (const [geo, col] of set) { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), spots.length); m.castShadow = true; m.frustumCulled = false; spots.forEach(([x, y, z, a], i) => { M.compose(V(x, y, z), Q.setFromEuler(E.set(0, a, 0)), S3.setScalar(1)); m.setMatrixAt(i, M); m.setColorAt(i, C.set(col())); }); g.add(m); }
}
export function town(scene) {
  const g = group(scene), b = new Batch(), r = rng(41), dark = plain('#5a4650', 0.5), people = [], floorM = plain('#b9785a');
  const house = (x, z, w, d, top) => {
    const m = plaster(WALLS[Math.floor(r() * 8)]); b.box(m, w, 16, d, x, top - 8, z); b.box(floorM, w - 0.3, 0.05, d - 0.3, x, top + 0.02, z); b.box(plain(TRIM), w + 0.24, 0.2, d + 0.24, x, top - 0.7, z); for (const s of [-1, 1]) { b.box(m, w, 0.66, 0.18, x, top + 0.33, z + s * (d / 2 - 0.09)); b.box(m, 0.18, 0.66, d, x + s * (w / 2 - 0.09), top + 0.33, z); b.box(plain(TRIM), w + 0.1, 0.09, 0.28, x, top + 0.7, z + s * (d / 2 - 0.09)); }
    windows(b, w, top, x, z + d / 2 + 0.03, r, dark); const kind = r(), side = r() > 0.5 ? 1 : -1; if (kind < 0.4) tank(b, x + side * w * 0.26, top, z - d * 0.2, 1, r() > 0.6 ? '#3f7fb0' : '#2a2830'); else if (kind < 0.62) dome(b, x + side * w * 0.24, top, z - d * 0.18, 0.85, TRIM); else { b.box(m, 2, 2.3, 2, x + side * w * 0.24, top + 1.15, z - d * 0.2); b.box(plain(TRIM), 2.3, 0.14, 2.3, x + side * w * 0.24, top + 2.34, z - d * 0.2); b.box(plain('#3f7f86'), 0.8, 1.7, 0.08, x + side * w * 0.24, top + 0.85, z - d * 0.2 + 1.03); }
    if (r() > 0.25) for (let i = 0; i < 1 + r() * 2; i++) people.push([x - side * w * (0.05 + r() * 0.3), top, z + (r() - 0.2) * d * 0.5, (r() - 0.5) * 2.4]);
  };
  [[-9.8, 6, -2.3, 0.9], [-17, 6.4, -1.6, 1.2], [-25.5, 7, -1.2, 1.6], [-35, 8, -1.8, 2.6], [-47, 9, -1.2, 3.4], [-61, 10, -0.5, 4.5]].forEach(([z, d, lo, up], row) => { for (const s of [-1, 1]) { let x = row < 4 ? 1.5 + row * 0.35 : -0.25; while (x < 13 + row * 6) { const w = 4.6 + r() * 2.8; house(s * (x + w / 2), z, w - 0.25, d, lo + r() * up); x += w; } } });
  for (const s of [-1, 1]) for (const [x, z, top] of [[12.4, -1.5, -1.2], [12.8, 6.4, -2.4], [20, -2, 0.4], [20, 7, -1.4]]) house(s * x, z, 6.4, 7, top);
  for (const [z, lo] of [[14.5, -8.2], [23, -9.5]]) for (let x = -20; x < 20; x += 6.5) house(x + 3, z, 6, 6.6, lo + r() * 1.2);
  b.box(plain('#8d7768'), 4, 0.3, 60, 0, -13, -20); b.build(g, { cast: false }); crowd(g, people);
  const far = new Batch(), stone = plaster('#d8b48c'); far.box(stone, 30, 9, 6, -19, 0, -82); dome(far, -19, 4.4, -82, 3.6, '#e6cda6'); for (const s of [-1, 1]) dome(far, -19 + s * 12, 4.4, -82, 1.9, '#e6cda6'); far.build(g, { cast: false });
  const low = group(g, 0, -8, 0), trees = new Batch(); [[-9.6, -13.6, 1.9], [10.4, -13.4, 2.1], [-15, -21, 2.2], [17, -30, 2.4], [-24, -4, 2.2], [26, -8, 2.3]].forEach(([x, z, s], i) => tree(trees, x, z, s, 90 + i)); trees.build(low, { cast: false }); return g;
}

// ---- terraces ----
const tiles = (a, b2) => canvasTex(256, 256, (c) => { const r = rng(4); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? a : b2; c.fillRect(i * 64, j * 64, 64, 64); c.fillStyle = `rgba(${r() > 0.5 ? '255,230,190' : '70,30,20'},${r() * 0.12})`; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(90,45,30,.4)'; c.lineWidth = 3; c.strokeRect(i * 64, j * 64, 64, 64); } });
function ground(g, w, d, x, z, a, b2) { const t = tiles(a, b2); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.4, d / 2.4); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); o.rotation.x = -H; o.position.set(x, 0, z); o.receiveShadow = true; g.add(o); }
// A low wall with openings, so that the evening sun draws stripes on the floor.
function rail(b, m, trim, x0, z0, x1, z1, h = 0.72) { const L = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.round(L / 0.36), box = (mm, l, hh, t, k, y) => b.box(mm, alongX ? l : t, hh, alongX ? t : l, lerp(x0, x1, k), y, lerp(z0, z1, k)); box(m, L, 0.18, 0.2, 0.5, 0.09); box(trim, L + 0.12, 0.13, 0.3, 0.5, h - 0.04); for (let i = 0; i <= n; i++) box(m, 0.17, h - 0.22, 0.14, i / n, h / 2 + 0.02); for (const k of [0, 1]) { box(m, 0.34, h + 0.2, 0.34, k, (h + 0.2) / 2); box(trim, 0.42, 0.1, 0.42, k, h + 0.22); } }
const LEAF = () => plain('#4f8a4a', 0.95);
function tin(b, x, y, z, s, c, flower) { b.add(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.38 * s, 14), plain(c, 0.45), x, y + 0.19 * s, z); b.add(new THREE.CylinderGeometry(0.205 * s, 0.205 * s, 0.13 * s, 14), plain('#f6ead2'), x, y + 0.2 * s, z); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.08; b.add(new THREE.IcosahedronGeometry(0.13 * s, 0), LEAF(), x + Math.cos(a) * q * s, y + (0.46 + (i % 4) * 0.09) * s, z + Math.sin(a) * q * s); if (flower) b.add(new THREE.IcosahedronGeometry(0.075 * s, 1), plain(flower, 0.8), x + Math.cos(a + 0.6) * 0.19 * s, y + (0.6 + (i % 3) * 0.09) * s, z + Math.sin(a + 0.6) * 0.17 * s); } }
export function bulbs(b, p, q, n, sag) { const wire = plain('#3a2a34'); for (let i = 0; i <= n; i++) { const k = i / n, y = (u) => lerp(p[1], q[1], u) - Math.sin(u * Math.PI) * sag, x = lerp(p[0], q[0], k), z = lerp(p[2], q[2], k); b.add(new THREE.SphereGeometry(0.062, 8, 6), LIGHTS.bulb, x, y(k), z); b.box(wire, 0.03, 0.07, 0.03, x, y(k) + 0.075, z); } }
// Cloth on a line; the wind takes the lower edge.
function waving(tex) { const m = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.95 }); m.onBeforeCompile = (s) => { s.uniforms.uT = AIR.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += (sin(position.x * 3.2 + position.y * 2.6 + uT * 3.4) * 0.17 + 0.1) * -position.y; transformed.x += sin(uT * 2.1 + position.y * 2.0) * 0.05 * -position.y;'); }; m.customProgramCacheKey = () => 'waving'; return m; }
const stripes = (list) => canvasTex(128, 128, (c) => { let y = 0; for (const [col, h] of list) { c.fillStyle = col; c.fillRect(0, y, 128, h); y += h; } });
const CLOTHS = [[['#f3b53a', 96], ['#d9433a', 32]], [['#e9e4da', 128]], [['#c9366f', 84], ['#ffd27a', 14], ['#c9366f', 30]], [['#3f8f9a', 60], ['#e9f0e0', 12], ['#3f8f9a', 56]], [['#7a5ac0', 128]], [['#efe6d2', 40], ['#d06a4a', 14], ['#efe6d2', 74]]];
export function washing(g, p, q, items) { const w = p.distanceTo(q), a = Math.atan2(-(q.z - p.z), q.x - p.x), o = group(g, p.x, p.y, p.z); o.rotation.y = a; mesh(new THREE.CylinderGeometry(0.012, 0.012, w, 5).rotateZ(H), plain('#4a3a40'), w / 2, 0, 0, o); items.forEach(([k, cw, ch, c]) => { const geo = new THREE.PlaneGeometry(cw, ch, 6, 7).translate(0, -ch / 2, 0), m = waving(stripes(CLOTHS[c])); mesh(geo, m, k * w, -0.01, 0, o); if (ch < 0.95 && cw > 0.5) for (const s of [-1, 1]) { const l = mesh(new THREE.PlaneGeometry(0.2, 0.34, 1, 2).translate(0, -0.17, 0), m, k * w + s * (cw / 2 + 0.05), -0.02, 0, o); l.rotation.z = s * 0.42; } for (const s of [-1, 1]) mesh(rbox(0.035, 0.09, 0.05, 0.01, 1), plain('#e0483a'), k * w + s * cw * 0.36, 0, 0, o); }); return o; }
export function flags(g, p, q, n, sag) { const pos = [], col = [], line = []; for (let i = 0; i < n; i++) { const at = (k) => V().lerpVectors(p, q, k).add(V(0, -Math.sin(k * Math.PI) * sag, 0)), a = at(i / n), c = at((i + 0.86) / n), mid = a.clone().add(c).multiplyScalar(0.5).add(V(0, -0.34, 0)); C.set(HUES[(i * 5) % 8]); for (const v of [a, mid, c]) { pos.push(...v.toArray()); col.push(C.r, C.g, C.b); } line.push(a); } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m.computeVertexNormals(); g.add(new THREE.Mesh(m, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }))); }
const paintSign = (g, text, w, h, x, y, z, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTex(text, { w: Math.round(220 * w / h), h: 220, size: 130, ...o }), roughness: 0.9 })); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };

// The two terraces with two metres of air between them. His is ochre, hers is turquoise.
export function pair(scene) {
  const g = group(scene), b = new Batch(), r = rng(23), dark = plain('#5a4650', 0.5), trim = plain(TRIM);
  for (const [s, wall, t1, t2, name] of [[-1, plaster('#e0a052'), '#c4754f', '#d99a6a', 'BOYS HOSTEL'], [1, plaster('#5fa79f'), '#c98a6a', '#e3bb8e', 'GIRLS HOSTEL']]) {
    b.box(wall, 7, 14, 8.6, s * 4.7, -7.02, -0.6); b.box(trim, 7.3, 0.2, 8.9, s * 4.7, -0.5, -0.6); ground(g, 7, 8.6, s * 4.7, -0.6, t1, t2); rail(b, wall, trim, s * 1.32, 3.6, s * 8.1, 3.6); rail(b, wall, trim, s * 1.32, -4.8, s * 8.1, -4.8); rail(b, wall, trim, s * 1.32, 3.6, s * 1.32, -4.8); rail(b, wall, trim, s * 8.1, 3.6, s * 8.1, -4.8);
    windows(b, 6.4, -0.9, s * 4.7, 3.75, r, dark); for (let i = 0; i < 3; i++) for (const y of [-2.6, -5.2]) { b.box(i % 2 ? LIGHTS.window : dark, 0.08, 1.1, 0.7, s * 1.18, y, 2 - i * 2.2); b.box(trim, 0.2, 0.1, 0.95, s * 1.14, y - 0.62, 2 - i * 2.2); } paintSign(g, name, 4.4, 0.62, s * 4.7, -1.0, 3.73, { bg: s < 0 ? '#7a2f2a' : '#7a2450', fg: '#fff1d2' });
    for (const [x, z] of [[1.5, -4.7], [8, -4.7], [8, 3.5]]) b.add(new THREE.CylinderGeometry(0.035, 0.045, 3.4, 6), timber(), s * x, 1.7, z); bulbs(b, [s * 1.5, 3.35, -4.7], [s * 8, 3.35, -4.7], 17, 0.5); bulbs(b, [s * 8, 3.35, 3.5], [s * 8, 3.35, -4.7], 18, 0.6); if (s < 0) bulbs(b, [-1.5, 3.35, -4.7], [1.5, 3.35, -4.7], 8, 0.35);
  }
  // his side: stair house, water tank, a cot, washing
  b.box(plaster('#e0a052'), 2.7, 2.7, 2.6, -6.55, 1.35, -3.3); b.box(trim, 3, 0.16, 2.9, -6.55, 2.76, -3.3); b.box(plain('#3f7f86'), 0.95, 1.95, 0.08, -6.3, 0.98, -1.97); tank(b, -6.6, 2.84, -3.3, 1); b.box(timber(), 1.1, 0.08, 2.2, -7.0, 0.5, 0.8); for (const x of [-0.5, 0.5]) for (const z of [-1.05, 1.05]) b.box(timber(), 0.1, 0.62, 0.1, -7.0 + x, 0.31, 0.8 + z); b.box(plain('#f0dcae'), 0.96, 0.05, 2.0, -7.0, 0.55, 0.8);
  washing(g, V(-5.1, 2.6, -4.2), V(-1.6, 2.5, -4.2), [[0.16, 0.7, 0.8, 1], [0.42, 0.62, 0.78, 3], [0.7, 0.9, 1.25, 0], [0.92, 0.4, 0.62, 4]]); tin(b, -1.75, 0, -4.3, 1.2, '#4f8fc0', '#ffa62a'); tin(b, -2.35, 0, -4.35, 1, '#d9433a', null); tin(b, -5.2, 0.78, 3.6, 0.8, '#3f8f6a', '#ffb52a');
  // her side: the wall of tallies stands free in tally(), plants, a dish
  b.box(plaster('#5fa79f'), 3.7, 2.9, 2.2, 5.9, 1.45, -3.6); b.box(trim, 4, 0.16, 2.5, 5.9, 2.96, -3.6); tank(b, 6.6, 3.04, -3.6, 0.95, '#f0ead8'); for (const [x, s, c, f] of [[1.85, 1.25, '#e0a63a', '#ff8a2a'], [2.45, 1, '#c9366f', '#ffd23a'], [3.05, 1.2, '#4f8fc0', null], [3.6, 0.95, '#d9d2c0', '#ff6a8a']]) tin(b, x, 0, -4.3, s, c, f); tin(b, 7.4, 0, -1.6, 1.4, '#d9433a', '#ffb52a'); tin(b, 4.4, 0.78, 3.6, 0.8, '#e0a63a', '#ff7a4a');
  flags(g, V(-5.3, 3.0, -4.4), V(4.1, 3.1, -4.4), 26, 0.55); for (const [z, y] of [[-7, 0.6], [-14, 1.2], [-22, 1.6]]) flags(g, V(-2.4, y, z), V(2.4, y, z), 11, 0.4); b.build(g); return g;
}

// Another terrace of the same town, for the short stories; a neighbour's terrace lies right behind it.
export function roof(scene, { wall, t1, t2, back = '#dcc492', door = '#3f7f86', cloths = [[0.2, 0.7, 0.8, 2], [0.5, 0.9, 1.2, 0], [0.8, 0.6, 0.78, 3]], line = 2.75, seed = 1 }) {
  const g = group(scene), b = new Batch(), m = plaster(wall), n = plaster(back), trim = plain(TRIM), r = rng(seed); b.box(m, 9, 14, 6.8, 0, -7.02, 0); ground(g, 9, 6.8, 0, 0, t1, t2); rail(b, m, trim, -4.4, -3.2, 4.4, -3.2); rail(b, m, trim, -4.4, 3.3, -4.4, -3.2); rail(b, m, trim, 4.4, 3.3, 4.4, -3.2);
  b.box(n, 10, 14, 5, 0, -6.9, -7.2); b.box(plain('#c98a6a'), 9.8, 0.05, 4.8, 0, 0.12, -7.2); rail(b, n, trim, -4.9, -4.8, 4.9, -4.8, 0.86); b.box(n, 2.6, 2.6, 2, -3.2, 1.4, -8.4); b.box(trim, 2.9, 0.16, 2.3, -3.2, 2.76, -8.4); b.box(plain(door), 0.9, 1.9, 0.08, -3.1, 1.1, -7.38); tank(b, 3.2, 0.14, -8.2, 1.25, '#2a2830'); dome(b, 0.9, 0.14, -9, 0.62, TRIM);
  for (const x of [-4.3, 4.3]) b.add(new THREE.CylinderGeometry(0.035, 0.045, 3, 6), timber(), x, 1.5, -3.1); washing(g, V(-4.3, line, -3.1), V(4.3, line, -3.1), cloths); [[-3.7, 1.2, '#4f8fc0', '#ffa62a'], [-3.05, 0.95, '#d9433a', null], [3.0, 1.25, '#e0a63a', '#ff6a8a'], [3.7, 1, '#3f8f6a', '#ffd23a']].forEach(([x, s, c, f]) => tin(b, x, 0, -2.75 + r() * 0.1, s, c, f)); b.build(g); return g;
}

// ---- small things ----
const WOUND = canvasTex(256, 256, (c) => { c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, 256, 256); const r = rng(2); for (let i = 0; i < 90; i++) { c.strokeStyle = r() > 0.45 ? 'rgba(255,255,255,.8)' : 'rgba(70,40,70,.55)'; c.lineWidth = 2 + r() * 2; const y = r() * 256, d = (r() - 0.5) * 60; c.beginPath(); c.moveTo(0, y); c.lineTo(256, y + d); c.stroke(); } });
export class Firki { // the spool: two painted wheels, a belly of glowing thread
  constructor(color = '#ff5fa0') {
    this.g = new THREE.Group(); this.s = group(this.g); const w = timber('#a8622f'); mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 8).rotateZ(H), w, 0, 0, 0, this.s);
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.028, 26).rotateZ(H), w, s * 0.2, 0, 0, this.s); for (const [q, c] of [[0.15, '#ffce3a'], [0.09, '#e0483a']]) mesh(new THREE.CylinderGeometry(q, q, 0.034, 22).rotateZ(H), plain(c, 0.6), s * 0.2, 0, 0, this.s); for (let i = 0; i < 6; i++) mesh(rbox(0.04, 0.05, 0.035, 0.01, 1), plain('#fff1d2'), s * 0.2, Math.cos(i * 1.047) * 0.17, Math.sin(i * 1.047) * 0.17, this.s); mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.2, 10).rotateZ(H), plain('#d9433a', 0.5), s * 0.36, 0, 0, this.s); }
    const pts = [...Array(15)].map((_, i) => { const k = i / 14 * 2 - 1; return new THREE.Vector2(0.075 + 0.075 * (1 - k * k) + (i % 2) * 0.006, k * 0.18); }); this.thread = new THREE.MeshStandardMaterial({ map: WOUND, emissiveMap: WOUND, color, roughness: 0.55, emissive: color, emissiveIntensity: 0.5 }); mesh(new THREE.LatheGeometry(pts, 22).rotateZ(H), this.thread, 0, 0, 0, this.s);
  }
  at(p, { yaw = 0, tilt = 0, spin = 0, s = 1, k = 0.4 } = {}) { this.g.visible = true; this.g.position.copy(p); this.g.rotation.set(0, yaw, tilt, 'YZX'); this.g.scale.setScalar(s); this.s.rotation.x = spin; this.thread.emissiveIntensity = k; this.g.updateMatrixWorld(true); return this.g.localToWorld(V(0, 0.14, 0.02)); }
}
export function kettle(g, x, y, z, s = 1) { const o = group(g, x, y, z); o.scale.setScalar(s); const m = steel(); mesh(new THREE.LatheGeometry([[0.001, 0], [0.17, 0], [0.2, 0.08], [0.19, 0.2], [0.11, 0.3], [0.09, 0.32], [0.05, 0.35], [0.001, 0.36]].map((q) => new THREE.Vector2(...q)), 20), m, 0, 0, 0, o); mesh(new THREE.SphereGeometry(0.03, 8, 6), plain('#3a2a34'), 0, 0.385, 0, o); const sp = mesh(new THREE.CylinderGeometry(0.022, 0.045, 0.24, 8), m, 0.23, 0.2, 0, o); sp.rotation.z = -0.75; const h = mesh(new THREE.TorusGeometry(0.15, 0.016, 6, 18, Math.PI), plain('#3a2a34'), 0, 0.3, 0, o); h.scale.y = 1.1; return o; }
export function laddoos(g, x, y, z, s = 1, n = 10) { const o = group(g, x, y, z); o.scale.setScalar(s); mesh(new THREE.LatheGeometry([[0.001, 0.01], [0.2, 0.01], [0.27, 0.05], [0.28, 0.05], [0.21, 0], [0.001, 0]].map((q) => new THREE.Vector2(...q)), 26), steel(), 0, 0, 0, o); const m = mat('#d99a4a', { rough: 0.95, normal: 'stone', ns: 1.6, rimS: 0 }), at = [...Array(6)].map((_, i) => [Math.cos(i * 1.047) * 0.135, 0.07, Math.sin(i * 1.047) * 0.135]).concat([[0, 0.07, 0], [0.07, 0.16, 0.03], [-0.06, 0.16, 0.05], [0, 0.16, -0.07]]); o.userData.balls = at.slice(0, n).map(([a, b2, c]) => mesh(new THREE.IcosahedronGeometry(0.068, 2), m, a, b2, c, o)); return o; }
export function noodles(g) { mesh(new THREE.LatheGeometry([[0.001, 0], [0.1, 0], [0.2, 0.12], [0.215, 0.15], [0.19, 0.13], [0.001, 0.1]].map((q) => new THREE.Vector2(...q)), 22), plain('#d9433a', 0.35), 0, 0, 0, g); const m = plain('#ffc94a', 0.5); for (let i = 0; i < 13; i++) { const o = mesh(new THREE.TorusGeometry(0.06 + (i % 4) * 0.025, 0.013, 5, 14), m, Math.cos(i * 2.4) * 0.05, 0.13 + (i % 3) * 0.014, Math.sin(i * 2.4) * 0.05, g); o.rotation.set(H + Math.sin(i * 3) * 0.4, Math.cos(i * 2) * 0.4, 0); } }
const wrapper = canvasTex(256, 320, (c) => { c.fillStyle = '#ffc820'; c.fillRect(0, 0, 256, 320); c.fillStyle = '#d8232a'; c.beginPath(); c.ellipse(128, 104, 104, 56, 0, 0, 7); c.fill(); c.fillStyle = '#fff6dc'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 54px "Baloo 2"'; c.fillText('2 MIN', 128, 110); c.fillStyle = '#7a1a14'; c.font = '800 38px "Baloo 2"'; c.fillText('NOODLES', 128, 214); c.strokeStyle = '#e08a10'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(30, 256 + i * 14); for (let x = 30; x < 230; x += 12) c.lineTo(x, 256 + i * 14 + (x / 12 % 2 ? 5 : -5)); c.stroke(); } });
export function packet(g, x, y, z, ry = 0, tilt = 0, s = 1) { const w = plain('#ffc820', 0.4), m = new THREE.MeshStandardMaterial({ map: wrapper, roughness: 0.35 }), o = mesh(rbox(0.34, 0.42, 0.07, 0.03, 2), [w, w, w, w, m, m], x, y, z, g); o.rotation.set(tilt, ry, 0); o.scale.setScalar(s); return o; }
export function chair(g) { const w = timber('#7a4a2b'), c = plain('#e6cf9c'); mesh(rbox(0.86, 0.1, 0.78, 0.03, 1), c, 0, 0.4, 0, g); mesh(rbox(0.86, 0.95, 0.09, 0.03, 1), c, 0, 0.92, -0.38, g); for (const x of [-1, 1]) { mesh(rbox(0.1, 1.42, 0.1, 0.02, 1), w, x * 0.44, 0.71, -0.38, g); mesh(rbox(0.1, 0.78, 0.1, 0.02, 1), w, x * 0.44, 0.39, 0.36, g); mesh(rbox(0.12, 0.07, 0.86, 0.02, 1), w, x * 0.44, 0.78, 0, g); } }

// Her wall: four winters of kites, five to a bundle. The last stroke is drawn in the shot.
export function tally(g) {
  const W = 1024, H2 = 800, t = canvasTex(W, H2, (c) => {
    const r = rng(6); c.fillStyle = '#4f9a92'; c.fillRect(0, 0, W, H2); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,250,230' : '20,60,60'},${r() * 0.07})`; c.beginPath(); c.ellipse(r() * W, r() * H2, 30 + r() * 120, 16 + r() * 60, r() * 3, 0, 7); c.fill(); }
    c.fillStyle = '#fff6e0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 96px "Baloo 2"'; c.fillText('KITES CUT', 380, 82); c.font = '800 96px "Baloo 2"'; c.fillStyle = '#ffd76a'; c.fillText('LOST 0', 836, 82); c.lineCap = 'round';
    ['2024', '2025', '2026', '2027'].forEach((y, i) => { const Y = 212 + i * 158; c.fillStyle = '#fff6e0'; c.font = '800 74px "Baloo 2"'; c.fillText(y, 112, Y + 6); for (let k = 0; k < (i === 3 ? 4 : 6); k++) { const x = 238 + k * 128; c.strokeStyle = 'rgba(255,250,236,.95)'; c.lineWidth = 10; for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(x + q * 23 + r() * 5, Y - 48 + r() * 8); c.lineTo(x + q * 23 + r() * 5 - 3, Y + 46 + r() * 8); c.stroke(); } if (i < 3 || k < 3) { c.beginPath(); c.moveTo(x - 16, Y + 34); c.lineTo(x + 88, Y - 34); c.stroke(); } } });
  });
  const wall = plaster('#5fa79f'); mesh(rbox(3.7, 3.7, 0.12, 0.02, 1), wall, 0, 1.85, -0.07, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.66), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); p.position.set(0, 2.25, 0.002); p.receiveShadow = true; g.add(p);
  const at = (x, y) => [(x / W - 0.5) * 3.4, 2.25 + (0.5 - y / H2) * 2.66], [x0, y0] = at(238 + 3 * 128 - 16, 212 + 3 * 158 + 34), [x1, y1] = at(238 + 3 * 128 + 88, 212 + 3 * 158 - 34), len = Math.hypot(x1 - x0, y1 - y0), s = new THREE.Mesh(rbox(len, 0.036, 0.012, 0.006, 1).clone().translate(len / 2, 0, 0), glow('#fff6e0', 0.95)); s.position.set(x0, y0, 0.01); s.rotation.z = Math.atan2(y1 - y0, x1 - x0); g.add(s);
  return { stroke: s, tip: (k) => V(lerp(x0, x1, k), lerp(y0, y1, k), 0.03) };
}
// A whitewashed wall with the winter painted on it.
export function yearWall(g, year) { mesh(rbox(3.4, 3.2, 0.3, 0.04, 1), plain('#cf7d58'), 0, -1.6, 0, g); for (let j = 0; j < 4; j++) for (let i = 0; i <= 13; i++) { const k = i / 13; mesh(new THREE.IcosahedronGeometry(0.05, 1), plain((i + j) % 3 ? '#ff9a2a' : '#ffcf3a', 0.8), -1.7 + (j + k) * 0.85, -0.04 - Math.sin(k * Math.PI) * 0.2, 0.25, g).castShadow = false; } for (const [x, y, c] of [[-0.95, -1.75, '#fff1d2'], [0, -1.95, '#ffcf3a'], [0.95, -1.75, '#fff1d2']]) { const o = flatMesh(PAPER, plain(c), x, y, 0.17, g); o.scale.set(0.42, 0.42, 0.02); o.rotation.z = x * -0.25; } mesh(rbox(3.6, 0.14, 0.46, 0.03, 1), plain(TRIM), 0, 0.03, 0, g); const t = canvasTex(1024, 400, (c) => { c.fillStyle = '#f7ead0'; c.fillRect(0, 0, 1024, 400); c.fillStyle = '#b3243c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 330px "Baloo 2"'; c.fillText(year, 512, 226); c.strokeStyle = '#b3243c'; c.lineWidth = 12; c.strokeRect(14, 14, 996, 372); }), p = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.98), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); p.position.set(0, -0.76, 0.16); g.add(p); }
// The flash and the shreds of a string that gives way.
export class Snap {
  constructor() { this.g = new THREE.Group(); this.s = [[1, 1], [2.6, 0.16], [0.16, 2.6]].map(([w, h]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: new THREE.Color(3, 2.4, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); s.userData = { w, h }; this.g.add(s); return s; }); const r = rng(3); this.b = new THREE.InstancedMesh(rbox(1, 1, 1, 0.1, 1), glow('#fff0c0', 1.8), 26); this.b.frustumCulled = false; this.g.add(this.b); this.r = [...Array(26)].map(() => [r() - 0.5, r() - 0.4, r() - 0.5, r()]); }
  at(p, age, s = 1) { this.g.visible = age >= 0 && age < 0.9; if (!this.g.visible) return; const k = Math.exp(-age * 7); this.s.forEach((q) => { q.position.copy(p); q.scale.set(q.userData.w * s * (0.6 + age), q.userData.h * s * (0.6 + age), 1); q.material.opacity = k; }); this.r.forEach(([x, y, z, q], i) => { const d = (1 - Math.exp(-age * 4)) * s * 1.7, e = 0.03 * s * (0.4 + q) * Math.max(0, 1 - age / 0.8); M.compose(V(p.x + x * d, p.y + y * d - age * age * 1.4 * s, p.z + z * d), Q.setFromEuler(E.set(age * 9 * x, age * 8, i)), S3.set(e, e * 0.4, e)); this.b.setMatrixAt(i, M); }); this.b.instanceMatrix.needsUpdate = true; }
}

// ---- people that only this reel has ----
const person = (o) => { const s = new Student(o); s.extra = []; return s; }, knit = (c) => mat(c, { rough: 0.95, normal: 'knit', ns: 0.8, rimS: 0.2, rimColor: '#ffcf8a' });
export function devActor(logo) { return person({ skin: '#b97d55', top: '#5b32b8', pants: '#2b2f4e', shoes: '#f3f0fb', shoeStripe: '#a873ff', hair: 'curly', hoodie: true, logo, backLogo: logo, iris: '#6a3f2a', hairColor: '#1c1218', seed: 7 }); }
export function taraActor() {
  const s = person({ skin: '#cf966c', top: '#c71f6c', pants: '#f0e3cf', shoes: '#8a4a2a', hair: 'long', kurta: true, lash: true, bindi: true, iris: '#3f2416', hairColor: '#1a0f14', knit: false, seed: 5 }), hair = mat('#1a0f14', { rough: 0.42, normal: 'hair', ns: 0.5, rimS: 0.5, rimColor: '#ffb27a' }), gold = mat('#ffce5a', { rough: 0.35, metal: 0.5, rimS: 0.2, rimColor: '#ffe0a0' });
  for (let i = 0; i < 9; i++) { const o = mesh(new THREE.IcosahedronGeometry(0.1 - i * 0.005, 2), hair, 0.265 + (i % 2 ? 0.02 : -0.02) - i * 0.006, 0.6 - i * 0.075, 0.185 + Math.min(i, 2) * 0.012, s.torso); o.rotation.z = i % 2 ? 0.6 : -0.6; o.scale.set(1.15, 0.8, 0.75); } mesh(new THREE.TorusGeometry(0.05, 0.022, 6, 14).rotateX(H), mat('#ff9a2a', { rough: 0.7 }), 0.205, -0.05, 0.2, s.torso); mesh(new THREE.ConeGeometry(0.05, 0.12, 8).rotateX(Math.PI), hair, 0.2, -0.13, 0.2, s.torso);
  for (const q of [-1, 1]) { mesh(new THREE.SphereGeometry(0.028, 8, 6), gold, q * 0.315, 0.17, 0.03, s.head); mesh(new THREE.ConeGeometry(0.036, 0.07, 8), gold, q * 0.315, 0.115, 0.03, s.head); } mesh(rbox(0.575, 0.05, 0.425, 0.02, 1), gold, 0, -0.18, 0, s.torso); mesh(rbox(0.12, 0.3, 0.02, 0.01, 1), gold, 0, 0.44, 0.183, s.torso);
  // the scarf: hinged strips behind the shoulders that the wind lifts
  const cloth = mat('#ffc23a', { rough: 0.85, normal: 'denim', ns: 0.4, rimS: 0.2, rimColor: '#ffe0a0' }), segs = []; mesh(new THREE.TorusGeometry(0.21, 0.05, 8, 20).rotateX(H - 0.2), cloth, 0, 0.62, 0, s.torso); let p = s.torso; for (let i = 0; i < 5; i++) { const q = group(p, i ? 0 : -0.16, i ? -0.21 : 0.58, i ? 0 : -0.2); mesh(rbox(0.26, 0.235, 0.022, 0.01, 1), cloth, 0, -0.11, 0, q); segs.push(q); p = q; } s.extra.push((t) => segs.forEach((q, i) => { q.rotation.x = (i ? 0.12 : 0.75) + Math.sin(t * 4.6 - i * 0.9) * 0.17; q.rotation.z = Math.sin(t * 3 - i * 0.7) * 0.07; })); return s;
}
export function mateActor() { // vest and blanket
  const s = person({ skin: '#8f5a39', top: '#f3efe4', pants: '#5a6a8a', shoes: '#4a6a9a', hair: 'aura', hairColor: '#17101a', knit: false, short: true, stubble: true, iris: '#3a2214', seed: 11 }), skin = mat('#8f5a39', { rough: 0.62, rimS: 0.3 }); for (const k of ['L', 'R']) s.arm[k].children[0].material = skin;
  const t = canvasTex(256, 256, (c) => { c.fillStyle = '#a8433a'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(40,20,50,.45)'; c.fillRect(i * 64, 0, 26, 256); c.fillRect(0, i * 64, 256, 26); c.fillStyle = 'rgba(255,214,130,.8)'; c.fillRect(i * 64 + 42, 0, 5, 256); c.fillRect(0, i * 64 + 42, 256, 5); } }), m = new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  mesh(rbox(0.94, 0.98, 0.16, 0.07), m, 0, 0.16, -0.27, s.torso); for (const q of [-1, 1]) { const o = mesh(rbox(0.3, 0.26, 0.56, 0.1), m, q * 0.33, 0.62, -0.02, s.torso); o.rotation.z = -q * 0.3; const f = mesh(rbox(0.2, 0.9, 0.14, 0.05), m, q * 0.25, 0.18, 0.2, s.torso); f.rotation.z = q * 0.07; } return s;
}
export function wardenActor() { // moustache, muffler, a badge and a whistle
  const s = person({ skin: '#a06c46', top: '#6f7f4a', pants: '#54483c', shoes: '#2a211c', hair: 'short', hairColor: '#7a747c', tache: true, iris: '#3a2618', seed: 26 }); mesh(new THREE.TorusGeometry(0.2, 0.075, 8, 20).rotateX(H - 0.15), knit('#b8402f'), 0, 0.62, 0.01, s.torso); mesh(rbox(0.15, 0.42, 0.06, 0.02, 1), knit('#b8402f'), 0.15, 0.4, 0.2, s.torso); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.09), new THREE.MeshStandardMaterial({ map: textTex('WARDEN', { w: 500, h: 180, bg: '#fff1d2', fg: '#7a1a24', size: 130 }), roughness: 0.6 })); tag.position.set(-0.14, 0.46, 0.186); s.torso.add(tag); return s;
}
export const sweat = glow('#bfe6ff', 1.05);
