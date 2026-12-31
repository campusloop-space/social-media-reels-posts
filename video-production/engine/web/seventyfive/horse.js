// The white wedding horse in magenta and gold: it chews, it looks, it has no plans.
//   const h = whiteHorse(K); h.at(t, {x, z, yaw, chew: 0..1, turn: head to its own left, nod: down, tilt, lid: 0 open .. 1 shut}); h.eye(), h.nose() are points in the world. yaw 0 looks to +z. Back 1.9 high, plume 3.0, length 2.4
import * as THREE from 'three';
import { clamp, lerp, noise, canvasTex } from '/lib.js';
import { Paint, V } from './places/common.js';

const PI = Math.PI, TAU = PI * 2, WHITE = '#f6efe6', GOLD = '#ffd257', RED = '#c2202b', HAIR = '#efe3d0', Z = V(0, 0, 1);
// A tube with its own width and height at every point: [[x, y, z, half width, half height], ...]
export function sweep(pts, { seg = 18, sub = 4, up = V(0, 1, 0) } = {}) {
  const C = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'centripetal'), n = (pts.length - 1) * sub, pos = [], idx = [], pt = (m, q) => pts[clamp(m, 0, pts.length - 1)][q];
  const cat = (j, k, q) => { const [a, b, c, d] = [-1, 0, 1, 2].map((m) => pt(j + m, q)); return Math.max(0.002, 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)); };
  for (let i = 0; i <= n; i++) { const f = i / sub, j = Math.min(pts.length - 2, Math.floor(f)), k = f - j, P = C.getPoint(i / n), T = C.getTangent(i / n), x = up.clone().cross(T); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = T.clone().cross(x).normalize(), w = cat(j, k, 3), h = cat(j, k, 4); for (let s = 0; s < seg; s++) { const a = s / seg * TAU, q = P.clone().addScaledVector(x, Math.cos(a) * w).addScaledVector(y, Math.sin(a) * h); pos.push(q.x, q.y, q.z); } }
  for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const a = i * seg + s, b = i * seg + (s + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [i, flip] of [[0, 1], [n, 0]]) { const m = pos.length / 3, c = V(); for (let s = 0; s < seg; s++) { const o = (i * seg + s) * 3; c.add(V(pos[o], pos[o + 1], pos[o + 2])); } c.multiplyScalar(1 / seg); pos.push(c.x, c.y, c.z); for (let s = 0; s < seg; s++) { const a = i * seg + s, b = i * seg + (s + 1) % seg; idx.push(...(flip ? [m, b, a] : [m, a, b])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const SHADE = { low: 0.86, top: 1.05 };
function body(P) {
  P.add(sweep([[0, 1.52, -0.98, 0.10, 0.12], [0, 1.50, -0.86, 0.30, 0.31], [0, 1.47, -0.58, 0.37, 0.40], [0, 1.42, -0.15, 0.39, 0.43], [0, 1.44, 0.28, 0.37, 0.43], [0, 1.50, 0.56, 0.29, 0.38], [0, 1.54, 0.74, 0.12, 0.20]], { seg: 26, sub: 4 }), WHITE, SHADE);
  const leg = (pts) => P.add(sweep(pts, { seg: 12, sub: 3, up: Z }), WHITE, { low: 0.72, top: 1.05 });
  for (const s of [1, -1]) {
    leg([[s * 0.21, 1.42, 0.44, 0.15, 0.17], [s * 0.21, 1.05, 0.46, 0.115, 0.125], [s * 0.20, 0.72, 0.44, 0.082, 0.092], [s * 0.20, 0.62, 0.45, 0.090, 0.098], [s * 0.20, 0.30, 0.44, 0.058, 0.066], [s * 0.20, 0.17, 0.47, 0.072, 0.080], [s * 0.20, 0.09, 0.49, 0.080, 0.090]]);
    leg([[s * 0.22, 1.42, -0.62, 0.17, 0.24], [s * 0.23, 1.10, -0.60, 0.15, 0.20], [s * 0.22, 0.80, -0.72, 0.090, 0.105], [s * 0.22, 0.66, -0.76, 0.090, 0.098], [s * 0.22, 0.32, -0.68, 0.058, 0.068], [s * 0.22, 0.17, -0.65, 0.072, 0.080], [s * 0.22, 0.09, -0.63, 0.080, 0.090]]);
    for (const [z, x] of [[0.505, 0.20], [-0.615, 0.22]]) { P.cyl(0.115, 0.088, 0.115, s * x, 0.058, z, '#4a3f46', { n: 14, grain: 4 }); P.add(new THREE.TorusGeometry(0.078, 0.017, 6, 16), GOLD, { x: s * x, y: 0.20, z: z - 0.03, rx: PI / 2, grain: 5 }); }
  }
  P.box(0.40, 0.10, 0.50, 0, 1.93, -0.18, RED, { r: 0.045 }); P.ball(0.085, 0, 2.03, 0.05, GOLD, { n: 14, grain: 5 }); P.ball(0.10, 0, 2.00, -0.42, GOLD, { n: 14, grain: 5, sx: 1.8 });
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; P.ball(0.062, Math.sin(a) * 0.37, 1.52 + Math.cos(a) * 0.36, 0.58 + Math.cos(a) * -0.16, i % 2 ? '#ff9a1f' : '#ffc52e', { n: 8 }); } // marigolds round the neck
}
// The cloth over the back: magenta and gold, hangs to the knees
function caparison(P) {
  const rows = 22, cols = 30, p = [], uv = [], idx = [], wave = (u) => 0.425 + 0.03 * Math.sin(u * 14);
  for (let i = 0; i <= rows; i++) { const u = i / rows, z = lerp(-0.93, 0.36, u), top = 1.91 + 0.02 * Math.cos(u * TAU) - (u < 0.12 ? (0.12 - u) * 1.4 : 0); for (let j = 0; j <= cols; j++) { const v = j / cols * 2 - 1, a = Math.abs(v), s = Math.sign(v), b = clamp(a / 0.45) * PI / 2, drop = Math.max(0, a - 0.45); p.push(s * wave(u) * Math.sin(b) + s * drop * (0.10 + 0.05 * Math.sin(u * 22)), top - 0.36 * (1 - Math.cos(b)) - drop * 1.25, z); uv.push(j / cols, u); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j; idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const map = canvasTex(1024, 640, (q, w, h) => { q.fillStyle = '#b8174f'; q.fillRect(0, 0, w, h); const dot = (x, y, r, c) => { q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }; for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) { const x = (i + (j % 2 ? 0.5 : 0)) * w / 17, y = j * h / 11; dot(x, y, 13, GOLD); dot(x, y, 7, '#b8174f'); dot(x, y, 3.5, '#fff3c8'); } q.fillStyle = GOLD; for (const x of [0, w - 74]) q.fillRect(x, 0, 74, h); for (const y of [0, h - 44]) q.fillRect(0, y, w, 44); q.fillStyle = '#0f8a62'; for (const x of [16, w - 58]) q.fillRect(x, 0, 42, h); for (let j = 0; j < 20; j++) for (const x of [37, w - 37]) { dot(x, (j + 0.5) * h / 20, 11, '#fff3c8'); dot(x, (j + 0.5) * h / 20, 5, '#e8402f'); } for (let i = 0; i < 32; i++) for (const y of [22, h - 22]) dot((i + 0.5) * w / 32, y, 8, '#e8402f'); });
  for (let i = 0; i < 26; i++) for (const s of [1, -1]) { const u = i / 25, x = s * (wave(u) + 0.55 * (0.10 + 0.05 * Math.sin(u * 22))); P.ball(0.022, x, 0.845, lerp(-0.92, 0.35, u), GOLD, { n: 6, grain: 5 }); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.15, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.10 })); m.castShadow = m.receiveShadow = true; return m;
}
function neckPaint(P) {
  P.add(sweep([[0, -0.12, -0.06, 0.24, 0.34], [0, 0.20, 0.14, 0.195, 0.27], [0, 0.55, 0.32, 0.150, 0.205], [0, 0.86, 0.46, 0.130, 0.175], [0, 0.98, 0.52, 0.110, 0.13]], { seg: 20, sub: 4 }), WHITE, SHADE);
  for (let i = 0; i < 12; i++) { const k = i / 11, y = lerp(0.98, 0.10, k), z = lerp(0.42, -0.22, k), x = 0.20 + 0.03 * k; P.add(sweep([[0, y + 0.04, z, 0.040, 0.050], [0.10, y + 0.02, z - 0.02, 0.050, 0.060], [x, y - 0.16, z + 0.02, 0.040, 0.050], [x + 0.01, y - 0.32 - 0.05 * (i % 3), z + 0.05, 0.006, 0.006]], { seg: 6, sub: 3, up: Z }), HAIR, { low: 0.78, top: 1.06 }); if (i % 3 === 1) P.ball(0.030, x + 0.005, y - 0.13, z + 0.03, i % 2 ? '#e8402f' : GOLD, { n: 9, grain: 5 }); }
}
// Forehead, long nose, soft muzzle, bridle, gold on the brow and a plume
function headPaint(P) {
  P.add(sweep([[0, 0.06, -0.10, 0.10, 0.10], [0, 0.05, 0.02, 0.165, 0.185], [0, -0.02, 0.16, 0.180, 0.200], [0, -0.14, 0.34, 0.140, 0.150], [0, -0.27, 0.52, 0.118, 0.118], [0, -0.35, 0.65, 0.135, 0.118], [0, -0.39, 0.73, 0.100, 0.085]], { seg: 24, sub: 5 }), (p) => (p.z > 0.60 ? '#eac6b8' : p.z > 0.50 ? '#f0ddd0' : WHITE), { low: 0.92, top: 1.04 });
  for (const s of [1, -1]) {
    P.ball(0.026, s * 0.068, -0.335, 0.742, '#5b3a3a', { n: 10, sx: 0.8, sy: 1.2, sz: 0.6 }); P.ball(0.068, s * 0.148, 0.045, 0.150, '#fbf6ee', { n: 18, sx: 0.55 }); P.ball(0.050, s * 0.168, 0.036, 0.168, '#1a1014', { n: 16, sx: 0.55, grain: 4 }); P.ball(0.012, s * 0.194, 0.056, 0.180, '#ffffff', { n: 8 });
    P.add(sweep([[s * 0.085, 0.20, -0.02, 0.040, 0.026], [s * 0.105, 0.28, -0.01, 0.052, 0.024], [s * 0.115, 0.38, 0.01, 0.034, 0.018], [s * 0.112, 0.44, 0.02, 0.004, 0.004]], { seg: 10, sub: 3, up: Z }), WHITE, { low: 0.85, top: 1.0 }); P.ball(0.030, s * 0.108, 0.31, 0.022, '#e3b7a8', { n: 8, sx: 0.8, sy: 2.2, sz: 0.4 });
    P.tube([V(s * 0.150, 0.13, 0.0), V(s * 0.176, 0.0, 0.10), V(s * 0.168, -0.14, 0.24), V(s * 0.140, -0.22, 0.42)], 0.014, RED, { n: 6, seg: 16 }); P.ball(0.026, s * 0.172, -0.12, 0.22, GOLD, { n: 10, grain: 5 });
  }
  P.add(new THREE.TorusGeometry(0.142, 0.015, 6, 26), RED, { y: -0.225, z: 0.44, rx: 0.62 }); P.tube([V(-0.155, 0.12, 0.05), V(-0.09, 0.205, 0.10), V(0, 0.225, 0.115), V(0.09, 0.205, 0.10), V(0.155, 0.12, 0.05)], 0.016, RED, { n: 6, seg: 18 }); P.ball(0.044, 0, 0.215, 0.135, GOLD, { n: 14, grain: 5 });
  for (let i = -2; i < 3; i++) { for (let j = 0; j < 4; j++) P.ball(0.015, i * 0.050, 0.150 - j * 0.045 - Math.abs(i) * 0.012, 0.195 + j * 0.020 + (i ? 0 : 0.018) - Math.abs(i) * 0.012, j % 2 ? '#ff9a1f' : '#ffc52e', { n: 7 }); const a = i * 0.24, x = Math.sin(a), d = Math.abs(a); P.add(sweep([[0, 0.21, 0.07, 0.020, 0.020], [x * 0.12, 0.34, 0.06, 0.040, 0.026], [x * 0.26, 0.50 - d * 0.12, 0.02, 0.026, 0.016], [x * 0.33, 0.55 - d * 0.2, -0.04, 0.004, 0.004]], { seg: 7, sub: 3, up: Z }), i % 2 ? '#ffc52e' : '#ff5f95', { low: 0.9, top: 1.15 }); }
}
// Upper lids with lashes: they make the face bored
function lid(s) { const P = new Paint(); P.add(new THREE.SphereGeometry(0.075, 16, 8, 0, TAU, 0, PI / 2), WHITE, { sx: 0.62, low: 0.94, top: 1.0 }); for (let i = 0; i < 4; i++) P.tube([V(s * 0.042, 0.004, -0.015 + i * 0.016), V(s * 0.068, 0.0, -0.020 + i * 0.022), V(s * 0.086, 0.016, -0.026 + i * 0.026)], 0.0045, '#4a3f46', { n: 4, seg: 4 }); return P.mesh(); }

export function whiteHorse(F) {
  const root = new THREE.Group(), joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, [P, N, H, J, T] = Array.from({ length: 5 }, () => new Paint());
  body(P); const cloth = caparison(P), tail = joint(root, 0, 1.62, -0.95), neck = joint(root, 0, 1.56, 0.52), head = joint(neck, 0, 0.92, 0.50), jaw = joint(head, 0, -0.13, 0.16), lids = [1, -1].map((s) => { const g = joint(head, s * 0.148, 0.045, 0.150); g.add(lid(s)); return g; });
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.026; T.add(sweep([[x, 0, 0, 0.040, 0.040], [x * 1.4, -0.06, -0.18, 0.062, 0.062], [x * 2.2, -0.42, -0.26, 0.060, 0.060], [x * 2.4, -0.86 - (i % 3) * 0.06, -0.18, 0.006, 0.006]], { seg: 7, sub: 3, up: Z }), HAIR, { low: 0.75, top: 1.05 }); }
  neckPaint(N); headPaint(H); J.add(sweep([[0, -0.02, -0.02, 0.115, 0.10], [0, -0.10, 0.16, 0.090, 0.070], [0, -0.21, 0.36, 0.080, 0.052], [0, -0.275, 0.50, 0.088, 0.048], [0, -0.285, 0.55, 0.050, 0.026]], { seg: 16, sub: 4 }), (p) => (p.z > 0.38 ? '#e6bfb0' : WHITE), { low: 0.80, top: 0.98 }); J.box(0.13, 0.030, 0.030, 0, -0.185, 0.495, '#fff8e2', { r: 0.008 });
  root.add(P.mesh(), cloth); neck.add(N.mesh()); head.add(H.mesh()); jaw.add(J.mesh()); tail.add(T.mesh());
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.0).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'varying vec2 q; void main() { q = uv*2.0 - 1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; void main() { gl_FragColor = vec4(0.02, 0.01, 0.03, 0.6*pow(max(0.0, 1.0 - length(q)), 1.3)); }' })); under.position.y = 0.006; root.add(under);
  return F.own({ root, g: root, eye: () => head.localToWorld(V(0, 0.05, 0.2)), nose: () => head.localToWorld(V(0, -0.36, 0.75)),
    at(t, { x = 0, y = 0, z = 0, yaw = 0, chew = 1, turn = 0, nod = 0, tilt = 0, lid: shut = 0.52, size = 1 } = {}) {
      root.visible = true; root.position.set(x, y, z); root.rotation.y = yaw; root.scale.setScalar(size); const w = t * 7.4, blink = Math.max(0, 1 - Math.abs(((t + 0.7) % 3.1) - 0.15) / 0.12), q = Math.max(shut, blink);
      neck.rotation.set(nod * 0.45 + 0.012 * Math.sin(t * 1.6), turn * 0.45, 0, 'YXZ'); head.rotation.set(nod * 0.55 + 0.05 * Math.sin(t * 0.9), turn * 0.55, tilt + 0.02 * Math.sin(w) * chew, 'YXZ'); jaw.rotation.set(chew * (0.10 + 0.09 * Math.sin(w)), chew * 0.13 * Math.cos(w), 0, 'YXZ'); jaw.position.x = chew * 0.014 * Math.cos(w); // the jaw goes round, not up and down
      lids.forEach((l) => { l.rotation.x = lerp(-0.85, 0.75, q); }); tail.rotation.set(0.05 * Math.sin(t * 1.3), 0, 0.16 * Math.sin(t * 1.1) + 0.10 * noise(t * 0.9, 4)); root.updateMatrixWorld(true); return this;
    } });
}
