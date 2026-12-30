// Small things of episode 2: the tower of textbooks, a door that opens on a lit landing, uncle's covered plate, the notebook, the ID ribbon, the silver eye in the sky.
import * as THREE from 'three';
import { V, rng, lerp, clamp, ss, smooth, noise, canvasTex } from '/lib.js';
import { Paint, paintMat, steam, hand, pool } from '/cine/places-kit.js';
import { fromSide, normalAt, towards } from '/cine/beings-birdshape.js';

export const DOOR = { x0: 0.30, x1: 1.20, h: 2.06, z: 1.65 }, TOWER = V(-0.28, 0, -0.42), STOOL = V(0.02, 0, 0.86), DESK_Y = 0.778, BOOK = V(0.10, DESK_Y, -1.175);
const HALF = 1.75, HIGH = 2.75, BAND = 1.08;

// Takes triangles out of a finished mesh: drop(a, b, c) gets the three corners.
export function carve(mesh, drop) {
  const P = mesh.geometry.attributes.position, p = [V(), V(), V()];
  for (let i = 0; i < P.count; i += 3) { p.forEach((v, k) => v.fromBufferAttribute(P, i + k)); if (drop(...p)) for (const k of [1, 2]) P.setXYZ(i + k, p[0].x, p[0].y, p[0].z); }
  P.needsUpdate = true;
}
export function lift(mesh, drop) {
  const g = mesh.geometry, P = g.attributes.position, p = [V(), V(), V()], own = []; for (let i = 0; i < P.count; i += 3) { p.forEach((v, k) => v.fromBufferAttribute(P, i + k)); if (drop(...p)) own.push(i, i + 1, i + 2); }
  const o = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) { const A = new a.array.constructor(own.length * a.itemSize); own.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) A[i * a.itemSize + c] = a.array[v * a.itemSize + c]; }); o.setAttribute(n, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); }
  const m = new THREE.Mesh(o, mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; mesh.parent.add(m); carve(mesh, drop); return m;
}
export const inBox = (x0, x1, y0, y1, z0, z1) => (...p) => p.every((v) => v.x > x0 && v.x < x1 && v.y > y0 && v.y < y1 && v.z > z0 && v.z < z1);

// Makes room for this story: no front wall and no door (they are built again below), no tea cup and no torn journal on the desk.
export function clearRoom(room) {
  const [walls, back] = [room.root.children[1], room.root.children[0]], cup = inBox(-0.01, 0.10, 0.77, 0.92, -1.19, -1.07), door = inBox(0.2, 1.3, -0.1, 2.2, 1.5, 1.8), slippers = inBox(-0.75, -0.38, -0.01, 0.07, 0.4, 0.85);
  const inBar = inBox(0.000, 0.034, 0.9, 2.4, -1.84, -1.78), frame = room.root.children.find((o) => { const P = o.isMesh && o.geometry.attributes.grain && o.geometry.attributes.position; if (!P) return false; const v = V(); for (let i = 0; i < P.count; i++) if (inBar(v.fromBufferAttribute(P, i))) return true; return false; }), bar = lift(frame, inBar); // the bar in front of his face, seen from outside
  carve(walls, (...p) => p.every((v) => v.z > DOOR.z - 1e-3) || cup(...p) || slippers(...p)); carve(back, door);
  for (const o of room.root.children) { const g = o.geometry?.parameters; if (g?.width === 0.142) o.visible = false; if (o.isMesh && o.geometry.attributes.grain && o.geometry.attributes.position.count < 700) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.y < 0.80 && b.min.y > 0.77) o.visible = false; } }
  return { bar };
}

// The door: open 0..1.75 radians, handle 0..1. land: show the lit landing (not when the camera stands behind the front wall)
export function door() {
  const g = new THREE.Group(), W = new Paint(), { x0, x1, h, z } = DOOR, wall = (a, b, lo, hi) => { const face = (y0, y1, c, o) => y1 > y0 && W.plane(b - a, y1 - y0, (a + b) / 2, (y0 + y1) / 2, z, c, { ry: Math.PI, ...o }); face(lo, Math.min(hi, BAND), '#4a9490', { low: 0.72, top: 0.98 }); face(Math.max(lo, BAND), hi, '#d9dcc6', { low: 0.95, top: 0.8 }); };
  wall(-HALF, x0, 0, HIGH); wall(x1, HALF, 0, HIGH); wall(x0, x1, h, HIGH);
  for (const x of [x0 - 0.03, x1 + 0.03]) W.box(0.07, h + 0.06, 0.12, x, (h + 0.06) / 2, z, '#6b4a3a', { grain: 2 }); W.box(x1 - x0 + 0.13, 0.07, 0.12, (x0 + x1) / 2, h + 0.03, z, '#6b4a3a', { grain: 1 });
  g.add(W.mesh({ extra: `if (cameraPosition.z > ${(z - 0.15).toFixed(2)}) discard;` }));
  const leaf = new THREE.Group(), L = new Paint(), w = x1 - x0 - 0.02; L.box(w, h - 0.01, 0.04, -w / 2, h / 2, 0, '#5f7f8c', { grain: 2 }); for (const s of [-1, 1]) for (const y of [0.55, 1.5]) L.box(w * 0.7, 0.72, 0.012, -w / 2, y, s * 0.022, '#6f93a0', { grain: 2 }); for (const s of [-1, 1]) L.cyl(0.026, 0.026, 0.012, -w + 0.07, 1.02, s * 0.026, '#c8a050', { rx: Math.PI / 2, grain: 5 }); leaf.add(L.mesh());
  const lever = new THREE.Group(), K = new Paint(); for (const s of [-1, 1]) { K.cyl(0.010, 0.010, 0.05, 0, 0, s * 0.045, '#d8b060', { rx: Math.PI / 2, grain: 5 }); K.box(0.12, 0.020, 0.016, 0.055, 0, s * 0.066, '#d8b060', { grain: 5, r: 0.007 }); } lever.add(K.mesh()); lever.position.set(-w + 0.07, 1.02, 0); leaf.add(lever); leaf.position.set(x1 - 0.01, 0, z); g.add(leaf);
  // the landing: a warm wall, a bulb, the meter box and a row of keys, because this is a watchman's house
  const C = new Paint(), G = new Paint(), far = z + 1.5; C.plane(3.4, BAND, 0.75, BAND / 2, far, '#a8683a', { ry: Math.PI, low: 0.7, top: 1 }); C.plane(3.4, HIGH - BAND, 0.75, (HIGH + BAND) / 2, far, '#f2d59a', { ry: Math.PI, low: 1, top: 0.75 }); C.plane(3.4, 1.6, 0.75, -0.002, z + 0.75, '#8a5a48', { rx: -Math.PI / 2 }); C.plane(3.4, 1.6, 0.75, HIGH, z + 0.75, '#d8c090', { rx: Math.PI / 2 }); for (const s of [-1, 1]) C.plane(1.6, HIGH, 0.75 + s * 1.2, HIGH / 2, z + 0.75, '#dfbf86', { ry: -s * Math.PI / 2 });
  C.box(0.30, 0.38, 0.10, 1.24, 1.72, far - 0.05, '#5a6a66', { grain: 5 }); C.box(0.24, 0.05, 0.02, 1.24, 1.80, far - 0.11, '#c8d8d2'); C.box(0.46, 0.06, 0.03, 0.40, 1.62, far - 0.02, '#6b4226', { grain: 1 }); for (let i = 0; i < 5; i++) { const x = 0.22 + i * 0.09; C.cyl(0.003, 0.003, 0.05, x, 1.58, far - 0.05, '#d8b060', { grain: 5 }); C.cyl(0.018, 0.018, 0.006, x, 1.545, far - 0.05, '#d8b060', { rx: Math.PI / 2, grain: 5 }); C.box(0.010, 0.05, 0.004, x, 1.51, far - 0.05, i % 2 ? '#b8c4c8' : '#d8b060', { grain: 5 }); }
  C.cyl(0.004, 0.004, 0.35, 0.62, HIGH - 0.17, z + 0.95, '#22201c'); G.ball(0.045, 0.62, HIGH - 0.40, z + 0.95, '#ffd890', { k: 5 }); const land = new THREE.Group(); land.add(C.mesh({ cast: false }), G.glow()); g.add(land); const halo = pool(1.6, 1.6, '#ffc060', 0.5); halo.position.set(0.62, HIGH - 0.40, z + 1.0); halo.rotation.y = Math.PI; land.add(halo);
  return { root: g, at(open, { handle = 0, lit = true } = {}) { g.visible = true; leaf.rotation.y = -open; lever.rotation.z = -0.6 * handle; land.visible = lit && open > 0.002; } };
}

const TITLES = [['PHYSICS II', '#2f5f8f'], ['MATHS III', '#b8402f'], ['THERMO', '#d99a2f'], ['C PROGRAMS', '#3a7a55'], ['CHEMISTRY', '#7a4a8f'], ['DRAWING', '#cfc3a4'], ['SIGNALS', '#2a7f86'], ['MECHANICS', '#a8562f'], ['ENGLISH', '#5a6fb0'], ['CIRCUITS', '#8f2f4a'], ['STATISTICS', '#4f8a3f'], ['MATERIALS', '#c8702f']];
// A tower of borrowed textbooks from the floor to the eyes of a boy on his bed. top: where a professor stands
export function tower({ tall = 0.99, seed = 4 } = {}) {
  const r = rng(seed), P = new Paint(), pos = [], uv = [], rows = 12, tex = canvasTex(512, 64 * rows, (g, w) => TITLES.forEach(([name, c], i) => { g.fillStyle = c; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(255,240,200,.85)'; g.fillRect(26, i * 64 + 6, 8, 52); g.fillRect(w - 34, i * 64 + 6, 8, 52); hand(g, 42); g.fillStyle = i === 5 ? '#4a2f20' : '#fff4d6'; g.fillText(name, w / 2, i * 64 + 35); }));
  let y = 0, i = 0; while (y < tall - 0.02) {
    const t = Math.min(tall - y, 0.040 + r() * 0.030), w = 0.235 - 0.045 * y / tall + r() * 0.02, d = 0.17 + r() * 0.02, a = (r() - 0.5) * 0.42, x = 0.012 * Math.sin(y * 7) + (r() - 0.5) * 0.012, z = (r() - 0.5) * 0.012, k = i % rows, c = TITLES[k][1], at = (px, py, pz) => V(px, py, pz).applyAxisAngle(V(0, 1, 0), a).add(V(x, y + t / 2, z)), side = i % 3 === 1 ? 1 : 0;
    P.box(w, 0.005, d, x, y + 0.0025, z, c, { ry: a, r: 0.001 }); P.box(w, 0.005, d, x, y + t - 0.0025, z, c, { ry: a, r: 0.001 }); P.box(w - 0.012, t - 0.008, d - 0.012, x, y + t / 2, z, '#efe4c8', { ry: a, r: 0.001, low: 0.75, top: 0.95 });
    const f = (d / 2) + 0.0006, h = t / 2, s = w / 2, q = side ? [at(-f - (s - d / 2), -h, -d / 2), at(-f - (s - d / 2), -h, d / 2), at(-f - (s - d / 2), h, d / 2), at(-f - (s - d / 2), h, -d / 2)] : [at(-s, -h, f), at(s, -h, f), at(s, h, f), at(-s, h, f)]; // most spines look to the camera, some to the bed
    const v0 = 1 - (k + 1) / rows, v1 = 1 - k / rows, U = [[0, v0], [1, v0], [1, v1], [0, v1]]; for (const n of [0, 1, 2, 0, 2, 3]) { pos.push(q[n].x, q[n].y, q[n].z); uv.push(...U[n]); } y += t; i++;
  }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); s.computeVertexNormals(); const spines = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); spines.receiveShadow = true;
  const g = new THREE.Group(); g.add(P.mesh(), spines); g.position.copy(TOWER); return { root: g, top: TOWER.clone().add(V(0, tall, 0)), move(x, y0, z) { g.position.set(x, y0, z); } };
}

// A stool with uncle's dinner on it. at({ plate, cover }): where the plate and the second plate are (null: hidden), steam 0..1
export function dinner() {
  const g = new THREE.Group(), S = new Paint(), h = 0.45; S.cyl(0.155, 0.155, 0.028, 0, h - 0.014, 0, '#8a5430', { n: 28, grain: 1 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; S.cyl(0.018, 0.015, h - 0.02, Math.sin(a) * 0.115, (h - 0.02) / 2, Math.cos(a) * 0.115, '#6a3f22', { rx: Math.cos(a) * -0.09, rz: Math.sin(a) * 0.09, n: 10, grain: 2 }); } const stool = S.mesh(); stool.position.copy(STOOL); g.add(stool);
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe5ea', metalness: 0.55, roughness: 0.26, side: THREE.DoubleSide, emissive: '#39424a', emissiveIntensity: 0.35 }), lathe = (pts) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 48), steel); m.castShadow = m.receiveShadow = true; return m; };
  const plate = new THREE.Group(); plate.add(lathe([[0, 0], [0.105, 0], [0.114, 0.004], [0.120, 0.022], [0.126, 0.024], [0.127, 0.022]])); const F = new Paint(), r = rng(6); // rice, dal in a small bowl, two rotis
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.042; F.ball(0.006, -0.040 + Math.sin(a) * q, 0.004 + 0.024 * (1 - (q / 0.045) ** 2), 0.030 + Math.cos(a) * q, '#fff8e6', { n: 6, sx: 0.6, sz: 1.5, ry: r() * 6, k: 1.1 }); } F.ball(0.043, -0.040, 0.002, 0.030, '#f6ecd4', { sy: 0.52 });
  F.lathe([[0, 0.003], [0.026, 0.003], [0.035, 0.030], [0.037, 0.030]], 0.047, 0.002, 0.034, '#cfd6da', { grain: 5 }); F.cyl(0.033, 0.033, 0.002, 0.047, 0.026, 0.034, '#e8a21c', { n: 20 }); for (let i = 0; i < 7; i++) F.ball(0.003, 0.047 + (r() - 0.5) * 0.045, 0.028, 0.034 + (r() - 0.5) * 0.045, i % 2 ? '#4f9a3a' : '#c8402a', { n: 6 }); for (const [x, z, a, y] of [[0.006, -0.050, 0.2, 0.006], [0.016, -0.046, 0.9, 0.011]]) { F.cyl(0.054, 0.056, 0.005, x, y, z, '#e2b878', { n: 24, ry: a }); for (let i = 0; i < 9; i++) F.ball(0.005, x + (r() - 0.5) * 0.08, y + 0.002, z + (r() - 0.5) * 0.08, '#9a5f2c', { n: 6, sy: 0.25 }); }
  plate.add(F.mesh()); const cover = lathe([[0, 0.030], [0.088, 0.030], [0.104, 0.024], [0.121, 0.003], [0.128, 0.001], [0.129, 0.003]]); g.add(plate, cover); const smoke = steam(0.24, 0.36, 0.42, '#ffe2b0'); g.add(smoke);
  return { root: g, top: STOOL.clone().add(V(0, h, 0)), at(t, { plate: p, cover: c, tilt = 0, steam: k = 0, turn = 0 } = {}) { g.visible = true; plate.visible = !!p; cover.visible = !!c; if (p) { plate.position.copy(p).add(V(0, 0.003, 0)); plate.rotation.set(0, turn, 0); smoke.position.copy(p).add(V(0, 0.02, 0)); } if (c) { cover.position.copy(c); cover.rotation.set(tilt, 0, 0); } smoke.visible = k > 0.01 && !!p; smoke.at(t); smoke.u.uK.value = 0.42 * k; } };
}

// The pillow he bites. at(person, jump): it hangs on his face, its upper edge between his teeth
export function pillow() {
  const g = new THREE.Group(), P = new Paint(), o = new THREE.SphereGeometry(1, 44, 30), p = o.attributes.position, q = (c, e) => Math.sign(c) * Math.abs(c) ** e; // a square cushion with four corners, pressed in where he bites
  for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), x = q(v.x, 0.5), y = q(v.y, 0.5), corner = Math.abs(x * y), bite = Math.exp(-(x * x) * 14) * ss(0.35, 1, y), fold = 0.003 * noise(x * 5 + y * 4, 3) + 0.004 * Math.sin(Math.atan2(x, y - 1) * 9) * ss(0.2, 0.9, y); p.setXYZ(i, x * 0.215 * (1 + 0.06 * corner), y * 0.130 * (1 + 0.12 * corner) - 0.022 * bite, v.z * (0.070 * (1 - 0.45 * bite) * (1 - 0.35 * corner)) + fold); } o.computeVertexNormals();
  P.add(o, '#fff0dc', { low: 0.80, top: 1.08 }); g.add(P.mesh());
  return { root: g, at(who, jump = 0) { g.visible = true; const f = who.faceDir(0, 0, 1), u = who.faceDir(0, 1, 0), x = u.clone().cross(f), M = new THREE.Matrix4().makeBasis(x, u, f); g.quaternion.setFromRotationMatrix(M); g.rotateX(0.10 + 0.05 * jump); g.position.copy(who.onFace(0, -0.158, 0.042)); } };
}

// The night sky lies on the window pane when one looks in from outside: small sharp stars, one of them larger
export function starGlass() {
  const r = rng(31), pos = [], col = [], c = new THREE.Color(); // real little shapes, so that they stay sharp in front of the blurred room
  for (let i = 0; i < 70; i++) { const x = -0.42 + r() * 1.05, y = 1.03 + r() * 0.62, q = 0.0016 + 0.0042 * r() ** 3, thin = 0.22, n = 8; c.set(['#ffffff', '#cfe0ff', '#fff0d0'][i % 3]).multiplyScalar(0.7 + 1.6 * r()); for (let k = 0; k < n; k++) { const at = (j) => { const a = j / n * Math.PI * 2, l = j % 2 ? q * thin : q; return [x + Math.sin(a) * l, y + Math.cos(a) * l, 0]; }; pos.push(x, y, 0, ...at(k), ...at(k + 1)); for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(o, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.position.z = -1.722;
  return { root: m, at(t) { m.visible = true; m.position.x = 0.010 * Math.sin(t * 0.4); } };
}

// ---- the notebook ----
// One line of ink per letter, because there is no thin font here: SVG paths, x-height 10, base line 0.
const INK = { a: ['M8 -8C6 -11 1 -10 1 -5C1 0 6 1 8 -4L8 -9L8 -2C8 0 9 0 10 -1', 11], b: ['M1 -17L1 0M1 -5C2 -11 9 -11 9 -5C9 1 2 1 1 -4', 11], c: ['M8 -8C6 -11 1 -10 1 -5C1 1 6 1 8 -2', 9], d: ['M8 -8C6 -11 1 -10 1 -5C1 0 6 1 8 -4M8 -17L8 -2C8 0 9 0 10 -1', 11], e: ['M1 -5L8 -6C8 -11 1 -11 1 -5C1 1 6 1 8 -2', 10], f: ['M7 -16C4 -18 3 -15 3 -12L3 1M0 -9L6 -9', 7], g: ['M8 -8C6 -11 1 -10 1 -5C1 0 6 1 8 -4M8 -9L8 3C8 7 3 7 1 5', 11], h: ['M1 -17L1 0M1 -6C3 -11 8 -11 8 -6L8 0', 11], i: ['M1 -9L1 -1C1 0 2 0 3 -1M1 -13L1.4 -12.6', 5], j: ['M3 -9L3 3C3 6 1 6 -1 5M3 -13L3.4 -12.6', 6], k: ['M1 -17L1 0M7 -10L1 -4L8 0', 10], l: ['M1 -17L1 -2C1 0 2 0 3 -1', 5], m: ['M1 -10L1 0M1 -6C2 -11 6 -11 6 -6L6 0M6 -6C7 -11 12 -11 12 -6L12 0', 15], n: ['M1 -10L1 0M1 -6C3 -11 8 -11 8 -6L8 0', 11], o: ['M5 -10C0 -10 0 0 5 0C10 0 10 -10 5 -10', 11], p: ['M1 -10L1 7M1 -5C2 -11 9 -11 9 -5C9 1 2 1 1 -4', 11], q: ['M8 -8C6 -11 1 -10 1 -5C1 0 6 1 8 -4M8 -9L8 7', 11], r: ['M1 -10L1 0M1 -6C2 -10 5 -10 6 -9', 7], s: ['M7 -9C4 -11 1 -9 2 -7C3 -5 8 -5 7 -2C6 1 2 0 1 -1', 9], t: ['M3 -15L3 -2C3 0 5 0 6 -1M0 -10L6 -10', 8], u: ['M1 -10L1 -4C1 1 7 1 8 -4M8 -10L8 -1', 11], v: ['M1 -10L5 0L9 -10', 10], w: ['M1 -10L4 0L7 -8L10 0L13 -10', 14], x: ['M1 -10L8 0M8 -10L1 0', 10], y: ['M1 -10L5 -1M9 -10L4 3C3 6 1 6 0 5', 10], z: ['M1 -10L8 -10L1 0L8 0', 10], I: ['M2 -16L2 0', 5], D: ['M1 -16L1 0C11 0 11 -16 1 -16', 11], T: ['M0 -16L10 -16M5 -16L5 0', 11], N: ['M1 0L1 -16L9 0L9 -16', 11], ',': ['M1 -1L0 3', 4], '.': ['M1 -0.6L1.4 0', 4], '?': ['M1 -13C2 -18 9 -17 8 -12C7 -9 4 -9 4 -5M4 -0.6L4.4 0', 10] };
function write(g, text, x, y, size, color, r, thick = 1.7) {
  g.save(); g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; const s = size / 10; let px = x; for (const ch of text) { if (ch === ' ') { px += 7 * s; continue; } const [d, w] = INK[ch]; g.save(); g.translate(px, y + (r() - 0.5) * 1.6 * s); g.rotate((r() - 0.5) * 0.10 - 0.02); g.scale(s, s * (0.96 + r() * 0.10)); g.lineWidth = thick * (0.85 + r() * 0.3); g.stroke(new Path2D(d)); g.restore(); px += (w + 1.4) * s; } g.restore(); return px;
}
const paper = (g, w, h, r) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#f7ecd0'); l.addColorStop(1, '#ead9b4'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(88,120,190,.34)'; g.lineWidth = 2; for (let y = 116; y < h - 30; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(200,80,80,.45)'; g.beginPath(); g.moveTo(62, 0); g.lineTo(62, h); g.stroke(); for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.80 + r() * 0.2), q = 20 + r() * 60, m = g.createRadialGradient(x, y, 2, x, y, q); m.addColorStop(0, 'rgba(96,62,30,.55)'); m.addColorStop(0.7, 'rgba(96,62,30,.30)'); m.addColorStop(1, 'rgba(96,62,30,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2); } }; // still with mud on it
function star(g, x, y, s, a, mood, color) { // a star with a face
  g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = color; g.fillStyle = 'rgba(255,210,90,.55)'; g.lineWidth = 5; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? s * 0.50 : s; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * k, Math.sin(q) * k); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = color;
  for (const e of [-1, 1]) { g.beginPath(); if (mood === 2) { g.arc(e * s * 0.19, -s * 0.05, s * 0.09, Math.PI, 0); g.stroke(); } else { g.arc(e * s * 0.19, -s * 0.07, s * 0.065, 0, 7); g.fill(); } } g.beginPath(); if (mood === 1) g.arc(0, s * 0.30, s * 0.13, Math.PI * 1.15, -0.15 * Math.PI); else g.arc(0, s * 0.08, s * 0.17, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); g.restore();
}
const letter = (g, w, h) => { const r = rng(12); paper(g, w, h, r); const blue = '#22367c'; write(g, 'Dear tree,', 84, 172, 46, blue, r, 1.5); ['today I spoke', 'eleven words.', 'nine were for you.'].forEach((q, i) => write(g, q, 84, 292 + i * 120, 33, blue, r, 1.7)); star(g, w - 128, 118, 74, 0.14, 0, blue); star(g, w - 96, 288, 42, -0.2, 2, blue); star(g, 168, 690, 58, -0.12, 0, blue); star(g, 330, 742, 40, 0.25, 1, blue); star(g, 470, 678, 50, 0.05, 2, blue); star(g, 622, 742, 64, -0.1, 0, blue); };
const PENS = ['#22367c', '#1d1d28', '#a82f2a', '#22367c', '#2a7a4a', '#55555f', '#5a2f8a', '#1d1d28'];
const asking = (seed, from) => (g, w, h) => { const r = rng(seed); paper(g, w, h, r); for (let i = 0; i < 7; i++) { const c = PENS[(i + from) % PENS.length], y = 108 + i * 122, s = 27 + r() * 5, x = 78 + r() * 14; write(g, 'If I am absent,', x, y, s, c, r, 1.5 + r() * 0.7); write(g, 'will anyone notice?', x + 10 + r() * 30, y + 58, s * 0.98, c, r, 1.5 + r() * 0.7); } };
// An open notebook; its spine lies along z, text is read from +z. turn 0..1 moves one sheet from right to left, pages: 'letter' or 'asking' lie open
export function notebook() {
  const g = new THREE.Group(), w = 0.148, d = 0.205, P = new Paint(); P.box(2 * w + 0.012, 0.004, d + 0.010, 0, 0.002, 0, '#28466e', { r: 0.0015 }); g.add(P.mesh());
  const hill = (q) => 0.0135 * Math.pow(clamp(1 - q), 0.6) * (1 - Math.exp(-q * 22)) + 0.0045 * (1 - q * 0.4), tex = (f) => canvasTex(768, 1064, f, { aniso: 8 }), M = { letter: tex(letter), a: tex(asking(5, 0)), b: tex(asking(9, 3)) }, mats = Object.fromEntries(Object.entries(M).map(([k, map]) => [k, new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.10 })]));
  const leaf = (side, mat, lift = 0) => { const o = new THREE.PlaneGeometry(w, d, 18, 2).rotateX(-Math.PI / 2), p = o.attributes.position; for (let i = 0; i < p.count; i++) { const q = clamp((p.getX(i) + w / 2) / w), k = side > 0 ? q : 1 - q; p.setXYZ(i, side * k * w, 0.004 + hill(k) + lift, p.getZ(i)); } o.computeVertexNormals(); const m = new THREE.Mesh(o, mat); m.receiveShadow = true; g.add(m); return m; };
  const left = leaf(-1, mats.letter), right = leaf(1, mats.a), E = new Paint(); for (const s of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6; E.box(w / 6 + 0.001, hill(q) + 0.003, 0.0015, s * q * w, 0.004 + hill(q) / 2 - 0.0012, z * (d / 2 - 0.001), '#e6d6b2', { r: 0.0004 }); } g.add(E.mesh());
  const N = 14, sheet = new THREE.PlaneGeometry(w, d, N, 6), sp = sheet.attributes.position, front = new THREE.Mesh(sheet, mats.b); front.castShadow = front.receiveShadow = true; front.frustumCulled = false; g.add(front); g.position.copy(BOOK);
  const edge = V(), point = (q, z, a, lag) => { let x = 0, y = 0; for (let i = 0; i < 12; i++) { const k = (i + 0.5) / 12 * q, b = a - lag * (k - 0.25); x += Math.cos(b) * q * w / 12; y += Math.sin(b) * q * w / 12; } return V(x, 0.017 + Math.max(y, 0) + 0.002, z); };
  return { root: g, edge, at({ turn = null, open = 'letter', next = 'a', pull = 0 } = {}) {
    g.visible = true; left.material = mats[open]; right.material = mats[next]; front.visible = turn !== null; if (turn === null) return; const a = lerp(0.12, Math.PI - 0.10, turn), lag = 0.9 * Math.sin(turn * Math.PI);
    for (let i = 0; i < sp.count; i++) { const q = (i % (N + 1)) / N, v = Math.floor(i / (N + 1)) / 6, z = (v - 0.5) * d, corner = pull * q * q * ss(0.75, 0.0, v), p = point(q, z, a + corner * 0.5, lag); sp.setXYZ(i, p.x, p.y, p.z); } sp.needsUpdate = true; sheet.computeVertexNormals(); edge.copy(point(1, -d * 0.34, a + pull * 0.45, lag)).add(BOOK);
  } };
}

// Makes one mesh per material out of the still pieces of a group (fewer draw calls)
function fuse(g) {
  const sets = new Map(); for (const m of [...g.children]) { m.updateMatrix(); if (!sets.has(m.material)) sets.set(m.material, { pos: [], nor: [], idx: [] }); const S = sets.get(m.material), o = m.geometry.clone().applyMatrix4(m.matrix), from = S.pos.length / 3; S.pos.push(...o.attributes.position.array); S.nor.push(...o.attributes.normal.array); for (const i of o.index.array) S.idx.push(i + from); g.remove(m); }
  return [...sets].map(([mat, S]) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(S.nor, 3)); o.setIndex(S.idx); const m = new THREE.Mesh(o, mat); m.frustumCulled = false; g.add(m); return m; });
}
// The shadow of a bird needs its body, not each eye and claw: only the `keep` largest parts cast one
export function fewShadows(root, keep) {
  const size = (m) => { m.geometry.computeBoundingSphere(); return (m.isInstancedMesh ? m.count : 1) * m.geometry.attributes.position.count; }, L = []; root.traverse((m) => { if (m.isMesh && m.castShadow) L.push(m); });
  L.sort((a, b) => size(b) - size(a)).slice(keep).forEach((m) => { m.castShadow = false; });
}

// The ribbon of his ID card: once around the body so that the left wing rests in it, with a bow on her left. It moves with the body of the bird.
export function ribbon(bird) {
  const g = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: '#2f74ff', roughness: 0.5, side: THREE.DoubleSide, emissive: '#1a4fd8', emissiveIntensity: 0.40 }), white = new THREE.MeshStandardMaterial({ color: '#dfe9ff', roughness: 0.6, side: THREE.DoubleSide, emissive: '#8fb0ff', emissiveIntensity: 0.25 });
  const strip = (pts, across, wide, mat, lift = 0) => { const pos = [], idx = []; pts.forEach((p, i) => { const a = across[i].clone().multiplyScalar(wide / 2), n = lift ? pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(0, i - 1)]).cross(across[i]).normalize().multiplyScalar(lift) : V(); for (const s of [-1, 1]) { const q = p.clone().addScaledVector(a, s).add(n); pos.push(q.x, q.y, q.z); } if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); const m = new THREE.Mesh(o, mat); m.frustumCulled = false; m.castShadow = true; g.add(m); return m; };
  const ring = [], side = [], N = 72; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), high = 6.1 - 1.5 * s * 0.55 + 0.5 * c, out = 0.62 + 0.62 * Math.abs(s) ** 1.5 * (c < 0.75 ? 1 : 0.6); let p = towards(V(s * 4, high, c * 4 + 0.3)); if (!p || Math.abs(p.y - high) > 2.5) p = V(s * 3.6, high, c * 3.4); const n = normalAt(p); p.addScaledVector(n, out); ring.push(p); side.push(V(-0.25 * c, 1, 0.1).normalize()); }
  strip(ring, side, 1.15, blue); for (const k of [-0.36, 0.36]) strip(ring.map((p, i) => p.clone().addScaledVector(side[i], k)), side, 0.10, white, 0.04);
  const knot = ring[Math.round(N * 0.17)].clone(), n = normalAt(towards(knot)), right = V(0, 1, 0).cross(n).normalize(), up = n.clone().cross(right), K = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), blue); K.position.copy(knot).addScaledVector(n, 0.35); K.scale.set(0.9, 1.0, 0.75); g.add(K); const bow = K.position;
  for (const s of [-1, 1]) { const loop = [], across = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, r = 1.15; loop.push(bow.clone().addScaledVector(right, s * (1.25 - Math.cos(a) * 1.25)).addScaledVector(up, 0.25 * (1 - Math.cos(a)) + 0.15 * Math.sin(a)).addScaledVector(n, 0.42 * Math.sin(a) * r)); across.push(up.clone().addScaledVector(right, s * -0.22).normalize()); } strip(loop, across, 1.15, blue); }
  fuse(g).forEach((m) => { m.castShadow = m.material === blue; });
  const tails = [-1, 1].map((s) => { const pts = Array.from({ length: 12 }, () => V()), a = pts.map(() => right.clone().addScaledVector(up, s * 0.2).normalize()), m = strip(pts.map((_, i) => bow.clone().addScaledVector(up, -i * 0.3)), a, 0.95, blue); m.castShadow = false; return { m, s, a }; }); bird.body.add(g);
  return { root: g, at(t, { wind = 0.15, lift = 0 } = {}) { tails.forEach(({ m, s, a }) => { const P = m.geometry.attributes.position; for (let i = 0; i < 12; i++) { const k = i / 11, w = (0.25 + wind) * k, p = bow.clone().addScaledVector(right, s * (0.35 + 1.0 * k) + w * Math.sin(t * 2.1 + k * 3 + s)).addScaledVector(up, -k * (3.1 - 0.4 * s) * (1 - lift * 0.8) + lift * k * 1.6).addScaledVector(n, 0.25 + 0.5 * Math.sin(k * 3.1) + w * Math.sin(t * 2.7 + k * 4 + s * 2)); for (const q of [0, 1]) { const e = p.clone().addScaledVector(a[i], (q ? 1 : -1) * 0.48); P.setXYZ(i * 2 + q, e.x, e.y, e.z); } } P.needsUpdate = true; m.geometry.computeVertexNormals(); }); } };
}

// ---- the eye in the sky of episode 1: a silver line that opens. k (F.sky cracks) 0..1 is how far, at: where it is
export const EYE_W = { value: 0.2 }, DEEP = { value: 1 }; // half width of the eye (tangent), and how much of the sky's light is left
export const EYE = { value: V(0.1, 0.30, -1).normalize() };
export const EYE_SKY = `uniform vec3 uEyeAt; uniform float uEyeW, uDeep; vec3 skyHook(vec3 c, vec3 d, float t, float k){ c *= uDeep; if (k <= 0.0) return c; float H = uEyeW*0.44; vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uEyeAt)), u = cross(uEyeAt, r); float z = dot(d, uEyeAt); if (z < 0.5) return c; vec2 q = vec2(dot(d, r), dot(d, u))/z; q.y += q.x*0.10; q.x /= uEyeW; float w = 1.0 - q.x*q.x, wob = 0.0016*(texture2D(tN, vec2(q.x*0.6, 0.3 + t*0.01)).r - 0.5); float h = max(w, 0.0)*H*k, e = abs(q.y + wob) - h;
  float line = exp(-abs(e)*(520.0 - 260.0*k)*clamp(0.2/uEyeW, 1.0, 5.0))*smoothstep(0.0, 0.12, w), inside = smoothstep(0.002, -0.002, e)*step(0.0, w), halo = exp(-max(e, 0.0)*6.8/uEyeW)*smoothstep(-0.45, 0.4, w); vec2 p = vec2(q.x*uEyeW, q.y)/max(H*max(k, 0.55), 0.002); float iris = length(p*vec2(1.0, 0.92)); float ray = texture2D(tN, vec2(atan(p.y, p.x)*0.9, 0.5)).a, ring = smoothstep(0.36, 0.46, iris)*smoothstep(1.0, 0.80, iris); vec3 deep = vec3(0.030, 0.045, 0.085) + vec3(0.42, 0.58, 0.74)*ring*(0.35 + 0.75*ray) + vec3(0.7, 0.9, 1.0)*0.55*smoothstep(0.07, 0.0, abs(iris - 0.90)) + vec3(0.10, 0.14, 0.20)*smoothstep(1.0, 1.5, iris); deep += vec3(1.2)*smoothstep(0.16, 0.10, length(p - vec2(-0.30, 0.34)));
  c = mix(c, deep, inside*smoothstep(0.05, 0.25, k)); return c + vec3(0.78, 0.93, 1.12)*(line*(1.6 + 1.6*k) + halo*(1.0 - 0.9*inside)*(0.10 + 0.30*k)); }`;

// uncle's work clothes: a khaki shirt under the navy pullover of a night guard, and grey socks for Prince, who is at home
export const recolour = (person, from, to) => person.w.mats.forEach((m) => { if (m.fragmentShader.includes(from)) { m.fragmentShader = m.fragmentShader.replaceAll(from, to); m.needsUpdate = true; } });
export { paintMat, noise, smooth, fromSide };
