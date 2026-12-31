// The campus road on the evening of a wedding: road.js with flower arches, bulbs over the street, houses whose windows light up, and at the end THE COLLEGE GATE (z = -17) with a big clock, two iron leaves and the guard's table.
//   const w = weddingRoad(K); w.at(t, {clock: '5:51:00', gate: 0 shut .. 1 open, bulbs: 0..1, windows: share of lit ones 0..1 or (z, seed, i) => 0..1, lamp: 0..1 gate lamp, sun: 0..1 rest of the daylight, focus: [x, y, z], lamps: false: set your own four lamps})
//   People come from +z and walk to -z. The tar is 5.6 wide (x -2.8 .. 2.8), the pavement goes to 4.7, walls stand at x = +-5. The crowd of wedding.js fits z -1.2 .. -15
//   w.spots.guard: his chair {x, z, yaw, seat}; w.spots.table: top of his table; w.spots.gate: middle of the opening; w.spots.clock; w.spots.cams: street, gate, table, back (from the gate back into the street)
import * as THREE from 'three';
import { clamp, lerp, rng, canvasTex } from '/lib.js';
import { placeOf } from '/cine/places-kit.js';
import { motes } from '/cine/beings-kit.js';
import { Paint, V, INK, board, put, words, poster, clock, tree, lampGlow } from './common.js';
import { road } from './road.js';

export const GATE_Z = -17, OPEN = 2.35; // half of the opening
const PI = Math.PI, ARCH = [1.6, -5.6, -12.4], STRINGS = 11, TOP = 5.3, marigold = (i) => (i % 2 ? '#ff9a1f' : '#ffc52e');

// Flower arches: two posts wound with cloth, three swags of marigolds
function arches(P) {
  for (const z of ARCH) {
    for (const s of [-1, 1]) { P.cyl(0.10, 0.10, 4.3, s * 3.25, 2.15, z, '#ff7fae', { n: 10 }); for (let i = 0; i < 9; i++) P.add(new THREE.TorusGeometry(0.115, 0.035, 5, 10), i % 2 ? '#ffc52e' : '#fff1d9', { x: s * 3.25, y: 0.35 + i * 0.47, z, rx: PI / 2 + 0.3 }); P.ball(0.17, s * 3.25, 4.38, z, '#ffd257', { n: 10, grain: 5 }); for (let j = 0; j < 7; j++) P.ball(0.070, s * (3.12 - 0.02 * j), 3.95 - j * 0.12, z + 0.12, marigold(j), { n: 6 }); }
    P.cyl(0.05, 0.05, 6.5, 0, 4.25, z, '#ffd257', { rz: PI / 2, n: 8 }); for (let b = 0; b < 3; b++) for (let i = 0; i < 12; i++) { const k = (i + 0.5) / 12; P.ball(0.080, -3.2 + (b + k) * 2.133, 4.20 - Math.sin(k * PI) * 0.48, z, marigold(i), { n: 6 }); }
    for (let b = 1; b < 3; b++) for (let i = 0; i < 5; i++) P.ball(0.066, -3.2 + b * 2.133, 4.12 - i * 0.115, z + 0.03, i === 4 ? '#ff5f95' : marigold(i), { n: 6 });
  }
}
// Houses on both sides: [side, middle z, length, height, colour]. Their panes are collected and light up one by one
const HOUSES = [[-1, 7.0, 7.0, 8.0, '#e8a56a'], [-1, -1.2, 7.4, 6.6, '#7fb0a8'], [-1, -9.8, 7.6, 8.6, '#d98a8a'], [1, 6.6, 7.2, 6.8, '#b7a0d0'], [1, -4.0, 7.8, 9.0, '#e9c98a'], [1, -12.0, 7.0, 7.4, '#8fb3cf']];
function houses(P, panes) {
  for (const [s, z, len, h, c] of HOUSES) {
    const x = s * 6.7, front = (y, q, w, hh, d, col, o = {}) => P.box(d, hh, w, x - s * d / 2, y, z + q, col, { r: 0, ...o }), floors = Math.floor((h - 0.6) / 2.55); P.box(4.2, h, len, x + s * 2.1, h / 2, z, c, { r: 0, low: 0.80, top: 1.0 }); P.box(4.5, 0.22, len + 0.3, x + s * 2.1, h + 0.05, z, '#fff1d9', { r: 0 }); P.box(0.16, 0.55, len + 0.2, x, h + 0.40, z, '#fff1d9', { r: 0, k: 0.9 }); P.cyl(0.55, 0.55, 0.95, x + s * 1.7, h + 0.75, z + len * 0.24, '#2b2b33', { n: 14 });
    for (let f = 0; f < floors; f++) { const y = 1.75 + f * 2.55; front(y + 1.0, 0, len, 0.10, 0.12, '#fff1d9'); for (let i = 0; i < 3; i++) { const q = (i - 1) * len / 3.05; front(y, q, 1.42, 1.62, 0.07, '#5d3a22', { k: 0.8 }); front(y - 0.86, q, 1.62, 0.09, 0.26, '#fff1d9'); panes.push({ x: x - s * 0.10, y, z: z + q, s }); if (f === 0 || (f + i) % 3 !== 1) continue; front(y - 0.88, q, 1.95, 0.08, 0.60, '#fff1d9'); for (let b = 0; b < 8; b++) P.box(0.025, 0.50, 0.025, x - s * 0.60, y - 0.60, z + q - 0.92 + b * 0.263, INK.iron, { r: 0 }); P.box(0.04, 0.04, 1.95, x - s * 0.60, y - 0.34, z + q, INK.iron, { r: 0 }); } }
  }
}
function paneMesh(panes) {
  const map = canvasTex(256, 288, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff3d0'); q.addColorStop(1, '#ffb95e'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(220,90,70,.55)'; for (const s of [0, 1]) { const X = (x) => (s ? w - x : x); g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(w * 0.34), 0); g.quadraticCurveTo(X(w * 0.28), h * 0.5, X(w * 0.10), h); g.lineTo(X(0), h); g.fill(); } g.fillStyle = '#4a2c1c'; g.fillRect(w / 2 - 6, 0, 12, h); g.fillRect(0, h * 0.30, w, 10); });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.24, 1.44), new THREE.MeshBasicMaterial({ map, toneMapped: false }), panes.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = rng(12), seed = panes.map(() => r()), dark = new THREE.Color('#26324f').multiplyScalar(0.55), lit = new THREE.Color('#ffd9a0').multiplyScalar(1.45), c = new THREE.Color();
  panes.forEach((p, i) => { m.setMatrixAt(i, M.compose(V(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.s > 0 ? -PI / 2 : PI / 2, 0)), V(1, 1, 1))); m.setColorAt(i, dark); }); m.frustumCulled = false;
  m.show = (t, fn) => { panes.forEach((p, i) => { const own = typeof fn === 'function' ? fn(p.z, seed[i], i) : seed[i] < fn ? 1 : 0; m.setColorAt(i, c.copy(dark).lerp(lit, clamp(own) * (0.90 + 0.10 * Math.sin(t * 2 + i * 7)))); }); m.instanceColor.needsUpdate = true; }; return m;
}
// One iron leaf; s: side of its hinge
function leaf(s) { const P = new Paint(), w = OPEN - 0.04, o = { grain: 5, r: 0.006 }; for (const y of [0.16, 1.15, 2.25]) P.box(w, 0.07, 0.05, s * -w / 2, y, 0, INK.iron, o); for (let i = 0; i <= 10; i++) { const x = s * -(0.03 + i * (w - 0.06) / 10); P.box(0.038, 2.25, 0.038, x, 1.20, 0, INK.iron, o); P.cyl(0.030, 0.002, 0.13, x, 2.39, 0, '#ffd257', { grain: 5, n: 6 }); } P.add(new THREE.TorusGeometry(0.24, 0.022, 6, 22), '#ffd257', { x: s * -w / 2, y: 1.70, z: 0.01, grain: 5 }); const m = P.mesh(); m.position.set(s * OPEN, 0, 0); return m; }
// The guard's corner, outside, on the pavement to the right: table, chair, tea, lamp, a rule
function guardCorner(P, G, g) {
  const X = 3.55, wood = '#8a5a30'; P.box(1.15, 0.05, 0.62, X, 0.83, 1.50, '#b9763a', { grain: 1, r: 0.01 }); P.box(1.05, 0.10, 0.04, X, 0.75, 1.78, wood, { grain: 1 }); for (const a of [-0.5, 0.5]) for (const b of [-0.25, 0.25]) P.box(0.05, 0.81, 0.05, X + a, 0.405, 1.50 + b, wood, { grain: 2 });
  P.box(0.50, 0.05, 0.46, X, 0.435, 0.70, wood, { grain: 1, r: 0.01 }); P.box(0.46, 0.20, 0.03, X, 0.93, 0.49, wood, { grain: 1 }); for (const a of [-0.22, 0.22]) { for (const b of [-0.20, 0.20]) P.box(0.045, 0.42, 0.045, X + a, 0.21, 0.70 + b, '#5d3a22', { grain: 2 }); P.box(0.045, 0.62, 0.045, X + a, 0.74, 0.49, '#5d3a22', { grain: 2 }); }
  P.lathe([[0.030, 0], [0.034, 0.002], [0.043, 0.112], [0.046, 0.116], [0.042, 0.112], [0.033, 0.012]], 4.0, 0.855, 1.60, '#d5dbe0', { grain: 5, n: 18 }); P.tube([V(OPEN + 0.36, 3.1, 0.36), V(OPEN + 0.5, 3.35, 0.9), V(3.35, 3.25, 1.35)], 0.028, INK.iron, { grain: 5 }); P.lathe([[0.03, 0.14], [0.20, 0.0], [0.21, -0.02]], 3.35, 3.12, 1.35, '#1f7a74', { n: 20 }); G.ball(0.095, 3.35, 3.07, 1.35, '#ffe0a8', { n: 14 });
  g.add(put(poster(0.86, 0.96, '#fff6dc', [['LATE?', 0.30, '#b3262b'], ['WRITE', 0.18, '#26436e'], ['A REASON', 0.18, '#26436e']], { frame: '#b3262b', seed: 5 }), 4.35, 1.02, 0.17));
}
function college(root) {
  const g = new THREE.Group(), P = new Paint(), G = new Paint(), cream = '#fff1d9', brick = '#a8483f'; g.position.z = GATE_Z;
  for (const s of [-1, 1]) { const x = s * (OPEN + 0.36), w = s * (OPEN + 2.0); P.box(0.72, 3.5, 0.72, x, 1.75, 0, brick, { r: 0.02 }); for (let i = 0; i < 4; i++) P.box(0.76, 0.05, 0.76, x, 0.55 + i * 0.85, 0, '#c96a58', { r: 0.01 }); P.box(0.92, 0.16, 0.92, x, 3.56, 0, cream, { r: 0.02 }); P.cyl(0.05, 0.05, 1.1, x, 4.1, 0, INK.iron, { grain: 5 }); G.ball(0.17, x, 4.78, 0, '#ffd08a', { n: 14 }); P.box(2.6, 1.7, 0.30, w, 0.85, 0, '#d9826a', { r: 0.01 }); P.box(2.7, 0.12, 0.42, w, 1.74, 0, cream, { r: 0.02 }); for (let i = 0; i < 7; i++) P.cyl(0.014, 0.003, 0.24, s * (OPEN + 0.95 + i * 0.36), 1.90, 0, INK.iron, { grain: 5, n: 6 }); }
  P.box(5.7, 0.86, 0.34, 0, 4.03, 0, '#26436e', { r: 0.03 }); for (const y of [4.50, 3.57]) P.box(5.9, 0.12, 0.46, 0, y, 0, cream, { r: 0.02 }); const sign = board(3.7, 0.74, (q, w, h) => { q.fillStyle = '#26436e'; q.fillRect(0, 0, w, h); words(q, w, h, [['COLLEGE GATE', 0.78, '#fff6d8']], { pad: 0.02 }); }, { px: 1024, glow: 0.40 }); put(sign, 0, 4.03, 0.185); P.cyl(0.98, 0.98, 0.30, 0, 5.42, 0, brick, { rx: PI / 2, n: 30 }); P.box(1.5, 0.5, 0.30, 0, 4.72, 0, brick, { r: 0.02 });
  const c = clock(0.86, { rim: '#ffd257' }), shine = lampGlow(3.4, 3.4, '#ffd9a0', 0.22); put(c, 0, 5.42, 0.17); put(shine, 0, 5.42, 0.30); guardCorner(P, G, g); for (let b = 0; b < 3; b++) for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9; P.ball(0.070, -2.35 + (b + k) * 1.567, 3.46 - Math.sin(k * PI) * 0.34, 0.24, marigold(i), { n: 6 }); } // the wedding took the gate too
  const L = leaf(-1), R = leaf(1), glow = G.glow(); g.add(P.mesh(), glow, sign, c, shine, L, R); root.add(g); return { c, glow, shine, open: (k) => { L.rotation.y = k * 1.75; R.rotation.y = -k * 1.75; } };
}
// Eleven strings of bulbs over the street, one draw call, and their wires
const bulbs = (F) => motes(F, 512, `float u = i*${STRINGS}.0*0.999, j = floor(u), k = fract(u)*0.98 + 0.01, side = mod(j, 2.0)*2.0 - 1.0; p = vec3(mix(-6.6, 6.6, k), ${TOP.toFixed(1)} - 1.15*sin(k*3.14159) - 0.25*side*(k - 0.5), 10.3 - j*2.55 + 1.3*(k - 0.5)*side); float m = mod(floor(k*46.0), 4.0), b = 0.72 + 0.28*sin(uAge*3.0 + m*1.57 + j); vec3 h = m < 0.5 ? vec3(1.0, 0.72, 0.36) : m < 1.5 ? vec3(1.0, 0.42, 0.58) : m < 2.5 ? vec3(1.0, 0.84, 0.50) : vec3(0.46, 0.80, 1.0); s = 0.17*(0.8 + 0.3*b); c = vec4(h*3.4*b*uK, 1.0);`, { uK: { value: 1 } }, { seed: 2 });
function wires(P) { for (let j = 0; j < STRINGS; j++) { const s = (j % 2) * 2 - 1; P.tube(Array.from({ length: 7 }, (_, i) => { const k = i / 6; return V(lerp(-6.6, 6.6, k), TOP + 0.05 - 1.15 * Math.sin(k * PI) - 0.25 * s * (k - 0.5), 10.3 - j * 2.55 + 1.3 * (k - 0.5) * s); }), 0.007, '#241c2c', { seg: 12, n: 3 }); } }
// Without its trees the road has room for houses. They are the mesh that follows the lamps in road.js
function noTrees(root) { const i = root.children.findIndex((c) => c.material?.isMeshBasicMaterial && c.k); if (i >= 0 && root.children[i + 1]?.isMesh) root.children[i + 1].visible = false; }
function dinnerBoard(P) { const b = board(1.9, 0.62, (g, w, h) => { g.fillStyle = '#8c1f28'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd84a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); words(g, w, h, [['DINNER', 0.40, '#ffd84a'], ['THIS WAY >', 0.32, '#fff6d8']]); }, { px: 640, glow: 0.35 }); put(b, 4.2, 2.35, -1.4, -0.42); for (const s of [-0.7, 0.7]) P.box(0.05, 2.6, 0.05, 4.2 + s * Math.cos(0.42), 1.3, -1.45 + s * Math.sin(0.42), '#8a5a30', { grain: 2 }); return b; }

// The end of the street behind the people: three houses across it, two lit shops, and where the suits come from
function corner(P, G) {
  const Z = 13.2, awning = (x, w, y, c) => { for (let i = 0; i < 8; i++) P.box(w / 8, 0.06, 1.0, x - w / 2 + (i + 0.5) * w / 8, y, Z - 0.42, i % 2 ? '#fff1d9' : c, { rx: 0.42, r: 0 }); };
  for (const [x, w, h, c, trim] of [[-5.7, 5.0, 7.4, '#d98a5e', '#fff1d9'], [-0.45, 5.4, 9.2, '#5f8fa8', '#ffe2b0'], [5.2, 5.8, 7.9, '#d9b05e', '#fff1d9']]) {
    P.box(w, h, 3, x, h / 2, Z + 1.5, c, { r: 0, low: 0.82, top: 1.0 }); P.box(w + 0.2, 0.24, 3.2, x, h, Z + 1.5, trim, { r: 0 }); for (let f = 1; 2.0 + f * 2.3 < h - 0.4; f++) { const y = 2.35 + f * 2.15; P.box(w, 0.10, 0.12, x, y - 1.12, Z - 0.04, trim, { r: 0 }); for (let i = 0; i < 3; i++) { const q = x + (i - 1) * w / 3.2, lit = (i + f * 2 + Math.round(x)) % 3 !== 0; P.box(1.10, 1.42, 0.08, q, y, Z - 0.02, '#5d3a22', { r: 0 }); (lit ? G : P).box(0.88, 1.20, 0.06, q, y, Z - 0.05, lit ? '#ffc46e' : '#2d3558', { r: 0 }); P.box(0.05, 1.20, 0.05, q, y, Z - 0.09, '#5d3a22', { r: 0 }); P.box(1.24, 0.08, 0.26, q, y - 0.74, Z - 0.10, trim, { r: 0 }); } }
  }
  for (const [x, w, c] of [[-1.75, 2.1, '#e8402f'], [1.05, 2.2, '#0f8a62'], [-5.4, 2.4, '#e8a02a'], [4.9, 2.6, '#c2408f']]) { G.box(w - 0.2, 1.75, 0.06, x, 1.02, Z - 0.03, '#ffb45a', { r: 0 }); awning(x, w, 2.18, c); P.box(w - 0.2, 0.42, 0.40, x, 0.32, Z - 0.18, '#8a5a30', { r: 0 }); for (let i = 0; i < 6; i++) { const q = x - w / 2 + 0.32 + i * (w - 0.64) / 5; P.box(0.24, 0.72, 0.16, q, 1.36, Z - 0.16, ['#8c1f58', '#1f5fa8', '#0f8a62', '#d8a02a', '#6a2f9a', '#c23a2a'][(i + Math.round(x + 9)) % 6], { r: 0.02 }); } P.box(w - 0.3, 0.03, 0.03, x, 1.74, Z - 0.16, INK.iron, { r: 0 }); }
  const b = board(3.6, 0.78, (g, w, h) => { g.fillStyle = '#7a1734'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd84a'; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18); words(g, w, h, [['SUITS ON RENT', 0.46, '#ffd84a'], ['TODAY: 200 OUT, 0 BACK', 0.26, '#fff6d8']]); }, { px: 1024, glow: 0.55 }); put(b, -0.10, 5.55, Z - 0.16, PI); return b;
}

export function weddingRoad(F) {
  const lane = road(F), root = new THREE.Group(), P = new Paint(), O = new Paint(), far = new Paint(), shine = new Paint(), panes = [], G = GATE_Z; noTrees(lane.root); arches(P); wires(P); houses(O, panes);
  [[-5.9, 2.6, 4.6], [5.9, 1.6, 4.4], [-5.9, -5.6, 4.8], [5.9, -8.6, 4.6], [-5.8, -14.6, 5.2], [5.9, -15.2, 5.0]].forEach(([x, z, h], i) => tree(O, x, z, h, { seed: i + 1, c: ['#4f8f3e', '#5f9f43'][i % 2] }));
  const sign = dinnerBoard(P), rent = corner(far, shine), pane = paneMesh(panes), gate = college(root), bulb = bulbs(F); root.add(P.mesh(), O.mesh(), far.mesh({ cast: false }), shine.glow(), rent, sign, pane, bulb);
  const spots = { guard: { x: 3.55, z: G + 0.72, yaw: 0, seat: 0.46 }, table: V(3.55, 0.855, G + 1.50), gate: V(0, 0, G), clock: V(0, 5.42, G + 0.2), lamp: V(3.35, 3.0, G + 1.35), cams: { street: { from: [0.2, 2.6, 5.0], look: [0, 1.9, -8], fov: 52 }, gate: { from: [0.6, 1.7, G + 6.5], look: [0, 2.6, G], fov: 52 }, table: { from: [2.2, 1.7, G + 3.6], look: [3.5, 1.2, G + 0.8], fov: 46 }, back: { from: [0, 1.7, G - 1.5], look: [0, 1.6, -6], fov: 50 } } };
  const light = (t, o) => {
    const f = o.focus || [0, 1, -0.5], [x, , z] = f; F.sky({ hour: lerp(20.0, 18.9, o.sun), light: [-0.45, 0.62, 0.64], clouds: 0.35 }); F.fog({ density: 0.009, height: 9, rays: 0.15, glow: 0.7 }); F.focus(V(...f), o.wide || 6); F.level?.({ sun: 0.9, hemi: 0.85 });
    if (o.lamps === false) return; F.lamp(0, V(x - 2.4, 4.2, z + 2.2), 17, '#ffd3a0', 10); F.lamp(1, V(x + 2.4, 4.2, z - 2.4), 12, '#ffc98e', 10); F.lamp(2, V(x - 1.5, 4.0, z - 7.5), 15, '#ffb68e', 12); if (o.lamp > 0) F.lamp(3, V(3.35, 2.9, G + 1.45), 10 * o.lamp, '#ffd08a', 7);
  };
  const place = placeOf(F, { root, spots, light, defaults: { clock: '5:51:00', gate: 0, bulbs: 1, windows: 0.3, lamp: 1, sun: 0.35 }, live(t, o) { lane.at(t, { mood: 'evening', wedding: 0, clock: o.clock, light: false }); gate.c.show(o.clock); gate.open(o.gate); gate.glow.k(0.6 + 1.5 * o.lamp); gate.shine.at?.(t); pane.show(t, o.windows); bulb.visible = o.bulbs > 0.01; const u = bulb.material.uniforms; u.uAge.value = t; u.uK.value = o.bulbs; } });
  return F.own(Object.assign(place, { lane, clock: gate.c }));
}
