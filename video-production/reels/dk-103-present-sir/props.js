// Props and extra cast of "Present, Sir": the neem bough, the class on its mats, the lecturer, the register, phones, the roof door.
// Everything is a pure function of t. Local frames: front +z, up +y, metres.
import * as THREE from 'three';
import { V, rng, lerp, clamp, smooth, ss, noise, canvasTex } from '/lib.js';
import { Geo, tint, solid } from '/cine/nature-geo.js';
import { MAT } from '/cine/nature-plants.js';
import { LEAF } from '/cine/nature-textures.js';
import { Paint, board, put, hand as font, steam } from '/cine/places-kit.js';
import { POSES } from '/cine/people.js';
import { Crowd, crowd } from '/cine/people-crowd.js';
import { Body } from '/cine/people-body.js';
import { Wardrobe, Surface } from '/cine/people-wear.js';
import { LOOKS } from '/cine/people-looks.js';

const MAN = 'HairSample_Male', TALL = 'Sakurada_Fumiriya', DRESS = 'HairSample_Female';
const group = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const part = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const flat = (map, w, h, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o })); m.renderOrder = 6; return m; };

// ---------------------------------------------------------------- poses that the engine does not have
const sin = Math.sin, REST = [0.25, 0.22, 0.28, 0.34, 0.40];
// legs crossed on a mat, hands on the shins
POSES.dkCross = (t, b) => {
  const br = sin(t * 1.55 + b.ph), shin = b.sn * 0.62;
  return { hip: [0, -(b.hip - 0.10 * b.u), -0.10], hipR: [-0.10, 0, 0], sp: [0.24 - 0.014 * br, 0, 0.012 * sin(t * 0.33 + b.ph)], hd: [-0.06, 0.02 * noise(t * 0.4, b.ph), 0], shr: [0.01 * br, 0.01 * br],
    L: { g: 1, h: [b.hw + 0.10, 0.20 * b.u, shin * 0.62], p: [1, -0.1, -0.6], f: [-0.55, -0.45, 0.7], n: [0, -1, 0.1], c: REST }, R: { g: 1, h: [b.hw + 0.09, 0.20 * b.u, shin * 0.60], p: [1, -0.1, -0.6], f: [-0.6, -0.45, 0.7], n: [0, -1, 0.1], c: REST },
    a: { p: [-0.075, 0, shin * 0.72], r: [-0.9, -1.15, 0.2], k: [1, 0.30, 0.55], up: 0, flat: 1 }, b: { p: [-0.045, 0, shin * 0.40], r: [-0.9, -1.15, 0.2], k: [1, 0.30, 0.55], up: 0, flat: 1 } };
};
POSES.dkWrite = (t, b) => { const P = POSES.dkCross(t, b), w = 0.008 * sin(t * 9); return { ...P, sp: [0.42, 0, 0.03], hd: [0.30, -0.05, 0.04], R: { g: 1, h: [0.07 + w, 0.17 * b.u, b.sn * 0.62], p: [1, -0.3, -0.3], f: [-0.3, -0.5, 0.9], n: [-0.7, -0.6, 0], c: [0.75, 0.75, 0.85, 1.1, 1.2] } }; };
POSES.dkUp = (t, b) => { const P = POSES.dkCross(t, b); return { ...P, sp: [0.06, 0.04, 0], hd: [-0.46, 0.05, 0.05] }; };
POSES.dkGiggle = (t, b) => { const P = POSES.dkCross(t, b), q = sin(t * 11); return { ...P, sp: [0.30 + 0.02 * q, 0.05, 0.05], hd: [0.08 + 0.03 * q, 0.1, 0.1], shr: [0.05 + 0.02 * q, 0.05 + 0.02 * q], R: { e: 1, h: [0.03, -0.12, 0.09], p: [0.8, -1, 0], f: [-0.7, 0.7, 0], n: [0, 0.1, -1], c: [0.3, 0.5, 0.5, 0.5, 0.5] } }; };
POSES.dkStoolPhone = (t, b, o = {}) => { const P = POSES.sit(t, b, o), H = POSES.phone(t, b); return { ...P, sp: [0.20, 0, -0.02], hd: [0.36, -0.04, 0.03], R: H.R }; };
POSES.dkBrush = (t, b) => { const P = POSES.reachUp(t, b), q = sin(t * 2.4); return { ...P, R: { ...P.R, h: [P.R.h[0] + 0.05 * q, P.R.h[1] - 0.05 + 0.10 * q, P.R.h[2]] } }; };

// ---------------------------------------------------------------- the neem bough of the close pictures
// One compound leaf: a thin stalk that droops, with pairs of narrow leaflets.
function neemLeaf(g, { at, yaw, up0, up1, len, phase, tone = 1, warm = 0.5, pairs = 6, flex = 0.16 }) {
  const steps = 7, pts = [at.clone()], dirs = []; for (let i = 0; i < steps; i++) { const a = lerp(up0, up1, i / steps); dirs.push(V(Math.sin(yaw) * Math.cos(a), Math.sin(a), Math.cos(yaw) * Math.cos(a))); pts.push(pts.at(-1).clone().addScaledVector(dirs[i], len / steps)); }
  const curve = new THREE.CatmullRomCurve3(pts), c = [tone * (0.95 + 0.55 * warm), tone * 1.16, tone * (0.72 - 0.25 * warm)], stalk = [tone * 0.9, tone * 1.0, tone * 0.45], mid = [lerp(LEAF.young[0], LEAF.young[2], 0.5), lerp(LEAF.young[1], LEAF.young[3], 0.3)];
  g.tube(pts, (k) => 0.0016 - 0.0008 * k, { sides: 3, rows: 5, spot: mid, c: () => stalk, flex: (k) => flex * k, phase });
  const one = (k, side) => { const p = curve.getPoint(k), a = lerp(up0, up1, k), size = len * (0.30 - 0.10 * Math.abs(k - 0.5) * 2) * (side ? 1 : 1.05); g.leaf({ at: p, yaw: yaw + side * lerp(1.15, 0.65, k), up0: a + 0.22, up1: a - 0.75, len: size, wid: size * 0.27, rect: LEAF.young, segs: 3, fold: 0.30, roll: -side * 0.35, c0: c.map((x) => x * 0.72), c1: c, flex0: flex * k, flex1: flex * k + 0.05, phase: phase + k * 0.3 }); };
  for (let i = 0; i < pairs; i++) { const k = 0.2 + 0.74 * i / (pairs - 1); one(k, 1); one(k + 0.03, -1); } one(1, 0);
}
// A tip of a twig: leaves that stand out to all sides and hang. out: main direction (yaw)
function tuft(g, r, { at, out = 0, n = 9, spread = 2.6, len = 0.24, tone = 1, up = 0.5 }) {
  for (let i = 0; i < n; i++) neemLeaf(g, { at: at.clone().add(V((r() - 0.5) * 0.02, (r() - 0.5) * 0.03, (r() - 0.5) * 0.02)), yaw: out + (i / (n - 1) - 0.5) * spread + (r() - 0.5) * 0.4, up0: up + (r() - 0.4) * 0.8, up1: -0.7 - r() * 0.6, len: len * (0.75 + r() * 0.5), phase: r(), tone: tone * (0.82 + r() * 0.4), warm: r() });
}
const twig = (b, a, c, w0, w1, r) => b.tube([a, a.clone().lerp(c, 0.35).add(V(0, 0.02, 0)), a.clone().lerp(c, 0.7).add(V(0, 0.012, 0.01)), c], (k) => lerp(w0, w1, k) * (1 + 0.16 * Math.sin(k * 23 + w0 * 900)), { sides: 7, rows: 12, tall: 2.5, around: 1, c: () => tint('#ffffff', 0.95 + r() * 0.1) });
// {root, at(t, {left, right})}: the bird sits at the origin; left and right are the leaves near the lens, 0: hang in front, 1: out of the way
export function bough() {
  const r = rng(12), root = group(), B = new Geo(), L = new Geo(); root.visible = false;
  twig(B, V(-1.3, -0.07, -0.14), V(0.02, -0.0095, 0), 0.017, 0.0092, r); twig(B, V(0.0, -0.0095, 0), V(0.95, 0.10, -0.12), 0.0092, 0.006, r);
  const T = [[[-0.34, 0.03, -0.10], [-0.24, 0.33, -0.20], -0.5, 10], [[-0.62, -0.02, -0.12], [-0.52, 0.17, -0.10], -0.9, 9], [[0.30, 0.02, -0.05], [0.25, 0.30, -0.16], 0.6, 10], [[0.55, 0.06, -0.08], [0.50, 0.15, 0.02], 1.0, 9], [[-0.10, 0.0, -0.02], [0.03, 0.42, -0.34], 0, 11], [[0.18, 0.0, -0.02], [0.25, -0.12, -0.12], 0.7, 8], [[-0.22, -0.01, -0.03], [-0.27, -0.13, -0.10], -0.8, 8], [[-0.8, -0.03, -0.12], [-0.42, 0.52, -0.42], 0, 9], [[0.7, 0.07, -0.1], [0.46, 0.50, -0.42], 0, 9], [[0.8, 0.08, -0.1], [0.75, -0.02, -0.2], 1.2, 8], [[-0.9, -0.03, -0.12], [-0.8, -0.12, -0.2], -1.2, 8]];
  for (const [a, c, out, n] of T) { twig(B, V(...a), V(...c), 0.005, 0.0022, r); tuft(L, r, { at: V(...c), out, n, len: 0.25, tone: 1.05 }); }
  for (let i = 0; i < 4; i++) tuft(L, r, { at: V(lerp(-0.6, 0.6, i / 3), 0.10 + 0.18 * (i % 2), -0.62 - 0.1 * i), out: Math.PI * (i % 2), n: 9, len: 0.30, tone: 0.7, spread: 5 });
  root.add(solid(B, MAT.bark()), solid(L, MAT.broad()));
  // near leaves: they hang from a point above the picture and swing aside around it
  const near = [-1, 1].map((s) => { const g = new Geo(), q = rng(40 + s); for (let i = 0; i < 9; i++) neemLeaf(g, { at: V(s * (0.012 + 0.014 * (i % 3)), -0.02 * i, 0.012 * (i % 3)), yaw: -s * (0.5 + q() * 0.9) + (q() - 0.5) * 0.5, up0: -0.75 - q() * 0.35, up1: -1.45, len: 0.20 + q() * 0.07, phase: q(), tone: 0.95 + q() * 0.3, warm: q(), flex: 0.1 }); const o = solid(g, MAT.broad(), { cast: false }), arm = group(o); arm.position.set(s * 0.075, 0.235, 0.17); root.add(arm); return arm; });
  return { root, at(t, { left = 1, right = 1, near: show = true } = {}) { root.visible = true; near.forEach((g, i) => { const s = i ? 1 : -1, k = i ? right : left; g.visible = show; g.rotation.set(-0.15 * k, 0, s * (k * 1.25 + 0.02 * noise(t * 0.8, i))); g.position.x = s * (0.03 + 0.09 * k); }); return this; } };
}

// ---------------------------------------------------------------- the blue ribbon on her left leg
export function ribbon(bird) {
  const mat = std('#1f55e6', { roughness: 0.45, side: THREE.DoubleSide, emissive: '#0a1f7a', emissiveIntensity: 0.35 }), g = group(), cm = group(); g.add(cm); cm.position.set(1.35, 0, 0.25); // in centimetres, in the frame of her feet
  const band = part(new THREE.CylinderGeometry(0.52, 0.52, 0.62, 18, 1, true), mat, 0, 1.55, 0); cm.add(band); const knot = part(new THREE.SphereGeometry(0.30, 12, 10).scale(1, 0.95, 0.8), mat, 0.12, 1.55, 0.55); cm.add(knot);
  const loop = (s) => { const p = [], idx = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, x = s * (0.75 - 0.75 * Math.cos(a)) * 1.05, y = Math.sin(a) * 0.52 * (0.5 + 0.5 * Math.sin(i / 18 * Math.PI)); for (const e of [-1, 1]) p.push(x, y + 0.12 * x * s * 0.4, 0.62 + e * 0.30 * (0.6 + 0.4 * Math.sin(i / 18 * Math.PI)) - 0.1 * x * s); } for (let i = 0; i < 18; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(idx); q.computeVertexNormals(); return part(q, mat, 0.12, 1.55, 0); };
  cm.add(loop(1), loop(-1)); const tails = [-1, 1].map((s) => { const q = new THREE.PlaneGeometry(0.62, 3.4, 1, 10).translate(0, -1.7, 0), m = part(q, mat, 0.12 + s * 0.12, 1.5, 0.66); m.userData.rest = Float32Array.from(q.attributes.position.array); cm.add(m); return m; });
  bird.feet.g.add(g); g.traverse((o) => { o.frustumCulled = false; });
  return { at(t, { wind = 0.4, lift = 0 } = {}) { tails.forEach((m, i) => { const s = i ? 1 : -1, P = m.geometry.attributes.position, R = m.userData.rest; for (let j = 0; j < P.count; j++) { const x = R[j * 3], y = R[j * 3 + 1], d = -y / 3.4; P.setXYZ(j, x * (1 - 0.1 * d) + s * d * (0.55 + 0.2 * lift) + wind * d * 0.5 * Math.sin(t * 2.3 - d * 2.6 + i), y * (1 - 0.5 * lift * d), d * (0.35 + 1.6 * lift) + wind * 0.55 * d * Math.sin(t * 3.1 - d * 3 + i * 1.7)); } P.needsUpdate = true; m.geometry.computeVertexNormals(); }); } };
}

// ---------------------------------------------------------------- the lecturer: bald, kind, tired, a sweater vest in December
LOOKS.dkSir = async () => {
  const w = await Wardrobe.on(MAN, { girth: 1.12, waist: 1.20, limbs: 1.0, legs: 0.95, shoulders: 0.99, head: 1.02, throat: 1.08 }), a = w.at, skin = '#c9a68b';
  await w.face(MAN, { skin, sculpt: { long: 1.13, eye: 0.72, jaw: 1.12, cheek: 1.08 }, u: { uEye: '#4a3423', uEyeDark: '#120b08', uLine: '#2c1e1a', uBrow: '#77706c', uScalp: new THREE.Color('#c79f82') } });
  await w.skin();
  w.faceMat.uniforms.uScalp.value = new THREE.Color('#be8c6b');
  const top = await w.wear(TALL, 'tops', { ink: 0, color: '#ffffff', paint: `float mx = max(tx.r, max(tx.g, tx.b)), fold = 0.42 + 0.62 * smoothstep(0.02, 0.85, mx), vest = step(0.366, vU.y) * step(lum, 0.10), knit = 0.55 + 14.0 * lum; float dia = step(0.5, fract(p.x * 13.0 + p.y * 9.0)) * step(0.5, fract(p.x * 13.0 - p.y * 9.0)); c = mix(vec3(0.80, 0.84, 0.88) * fold, mix(vec3(0.16, 0.035, 0.045), vec3(0.42, 0.25, 0.09), dia * step(0.0, p.z)) * knit, vest);` });
  w.drape(top.userData.geo); await w.skinMore((p) => Math.abs(p.x) > a.upperArmL[0] + 0.06 && p.y > a.hips[1]);
  await w.wear(MAN, 'bottoms', { color: '#b9ad9a', fit: 1.05, paint: 'c = c * 1.7 + vec3(0.030, 0.026, 0.020);' }); await w.wear(MAN, 'shoes', { paint: 'c = mix(vec3(0.075, 0.040, 0.025), vec3(0.05, 0.035, 0.03), smoothstep(0.034, 0.026, p.y)) * (0.75 + lum);' });
  return { w, rest: 'tired', restK: 0.4 };
};
// Round steel glasses as an own thing: on the nose or in his hand
export function glasses() {
  const m = std('#3a2f28', { metalness: 0.5, roughness: 0.3 }), glass = new THREE.MeshBasicMaterial({ color: '#dff2ff', transparent: true, opacity: 0.16, depthWrite: false }), g = group(); g.visible = false;
  for (const s of [-1, 1]) { const ring = part(new THREE.TorusGeometry(0.0235, 0.0016, 8, 30), m, s * 0.0335, 0, 0); g.add(ring, part(new THREE.CircleGeometry(0.022, 24), glass, s * 0.0335, 0, 0.001)); const arm = part(new THREE.CylinderGeometry(0.0012, 0.0012, 0.10, 6).rotateX(Math.PI / 2), m, s * 0.060, 0.002, -0.05); g.add(arm); } g.add(part(new THREE.CylinderGeometry(0.0013, 0.0013, 0.021, 6).rotateZ(Math.PI / 2), m, 0, 0.004, 0.001)); g.traverse((o) => { o.castShadow = false; });
  // wear(person): on the face
  return { root: g, wear(p, slip = 0) { g.visible = true; const o = p.onFace(0, -0.004 - slip * 0.012, 0.030 + slip * 0.004), z = p.faceDir(0, 0, 1), y = p.faceDir(0, 1, 0), x = p.faceDir(1, 0, 0); g.position.copy(o); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.scale.setScalar(1.05); } };
}

// ---------------------------------------------------------------- students for the mats and the canteen, about 6000 triangles each
const RIGS = [[MAN, { shoulders: 1.02, head: 0.96 }], [MAN, { legs: 1.04, girth: 1.0, head: 0.95 }], [DRESS, { legs: 1.05, head: 0.94, neck: 1.04 }], [DRESS, { legs: 1.06, head: 0.93, neck: 1.06 }]];
const one = (pose, more = {}) => () => ({ pose, ...more }), mix = (a, b, more = {}) => (k) => ({ blend: [a, b, smooth(k)], ...more });
// name -> [options of body.solve at 0..1, frames, seconds]
const ACTS = { sit: [one('dkCross'), 2, 3], write: [one('dkWrite'), 3, 0.5], up: [one('dkUp'), 2, 3], giggle: [one('dkGiggle'), 3, 0.29], dip: [mix('idle', 'phone'), 6, 1], dipCross: [mix('armsCrossed', 'phone'), 6, 1], brush: [one('dkBrush'), 4, 1.3] };
// The engine bakes only standing motions. This bakes ours for the same thin models: the points and weights are theirs, the bones are built again.
async function bakeActs(part0, [base, shape]) {
  const w = await Wardrobe.on(base, shape), rig = w.rig, own = rig.order.length, src = part0.low.src, n = src.length; let sole = 9; for (const [g, i] of src) sole = Math.min(sole, g.attributes.position.getY(i));
  const root = rig.finish(); rig.eyeC = rig.V('head').add(V(0, 0.075, 0.05)); const body = new Body(rig, 3, sole), rows = Object.values(ACTS).reduce((s, a) => s + a[1], 0), A = new Float32Array(n * rows * 4), B = new Float32Array(n * rows * 4), at = {}, held = {}, index = (b) => rig.order.indexOf(b), HEAD = index('head'), CHEST = index('upperChest'), HIPS = index('hips'), yNeck = rig.at.neck[1], yHip = rig.at.spine[1];
  // hair and cloth bones are not built again: their points go with the head, the chest or the hips. Plain arrays, because this runs a million times.
  const P0 = new Float32Array(n * 3), N0 = new Float32Array(n * 3), bones = new Uint16Array(n * 4), parts = new Float32Array(n * 4); let row = 0;
  src.forEach(([g, i], v) => { const a = g.attributes, y = a.position.getY(i), host = y > yNeck ? HEAD : y > yHip ? CHEST : HIPS; for (let c = 0; c < 3; c++) { P0[v * 3 + c] = a.position.getComponent(i, c); N0[v * 3 + c] = a.normal.getComponent(i, c); } for (let c = 0; c < 4; c++) { const b = a.skinIndex.getComponent(i, c); parts[v * 4 + c] = a.skinWeight.getComponent(i, c); bones[v * 4 + c] = b < own ? b : host; } });
  for (const [name, [fn, frames, secs]] of Object.entries(ACTS)) {
    at[name] = [row, frames, secs, 1]; held[name] = [];
    for (let f = 0; f < frames; f++, row++) {
      const k = f / (frames - 1); body.place({}); body.solve(k * secs, fn(k)); root.updateMatrixWorld(true); rig.skeleton.update(); const K = rig.skeleton.boneMatrices;
      for (let v = 0; v < n; v++) {
        const x = P0[v * 3], y = P0[v * 3 + 1], z = P0[v * 3 + 2], u = N0[v * 3], w1 = N0[v * 3 + 1], q1 = N0[v * 3 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
        for (let c = 0; c < 4; c++) { const w0 = parts[v * 4 + c]; if (!w0) continue; const b = bones[v * 4 + c] * 16; px += w0 * (K[b] * x + K[b + 4] * y + K[b + 8] * z + K[b + 12]); py += w0 * (K[b + 1] * x + K[b + 5] * y + K[b + 9] * z + K[b + 13]); pz += w0 * (K[b + 2] * x + K[b + 6] * y + K[b + 10] * z + K[b + 14]); nx += w0 * (K[b] * u + K[b + 4] * w1 + K[b + 8] * q1); ny += w0 * (K[b + 1] * u + K[b + 5] * w1 + K[b + 9] * q1); nz += w0 * (K[b + 2] * u + K[b + 6] * w1 + K[b + 10] * q1); }
        const o = (row * n + v) * 4, l = Math.hypot(nx, ny, nz) || 1; A[o] = px; A[o + 1] = py; A[o + 2] = pz; B[o] = nx / l; B[o + 1] = ny / l; B[o + 2] = nz / l;
      }
      const m = rig.bone.handR.matrixWorld.clone(), mid = rig.V('middle1R').sub(rig.V('handR')).applyMatrix4(m); held[name].push({ p: mid, m }); // where a phone lies in the right hand
    }
  }
  const tex = (a) => { const t = new THREE.DataTexture(a, n, rows, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  return { ...part0, at, pos: tex(A), nor: tex(B), held };
}
let ready; export async function students(F, spots, { shadow = true, seed = 3 } = {}) { ready ||= crowd(F, 1).then(async (c) => { return Promise.all(c.parts.map((part, i) => bakeActs(part, RIGS[i]))); }); return new Crowd(await ready, spots.length, { spots: spots.map((s) => ({ ...s })), shadow, seed }); }
// Phones in the right hands of a crowd whose act is one of the dips. glow 0..1: the light of the screens
export function phonesOf(C) {
  const list = C.list, body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.072, 0.150, 0.009), std('#171a22', { roughness: 0.3 }), list.length), light = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.066, 0.142).translate(0, 0, 0.0052), new THREE.MeshBasicMaterial({ toneMapped: false }), list.length), M = new THREE.Matrix4(), c = new THREE.Color(), UP = V(0, 1, 0), halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; uniform float k; void main() { float d = length(q); gl_FragColor = vec4(vec3(0.36, 0.72, 1.0) * k * exp(-d * d * 4.5) * smoothstep(1.0, 0.6, d), 1.0); }' }), list.length), g = group(body, light, halo); g.visible = halo.frustumCulled = false; body.frustumCulled = light.frustumCulled = false;
  return { root: g, at(k, glow) { g.visible = true; halo.material.uniforms.k.value = 0.85 * glow; list.forEach((s, i) => { const P = C.parts[s.model % C.parts.length], H = P.held[s.do], f = clamp(k) * (H.length - 1), a = H[Math.floor(f)], b = H[Math.min(H.length - 1, Math.floor(f) + 1)], e = f - Math.floor(f), pos = a.p.clone().lerp(b.p, e), qa = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(a.m)), qb = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(b.m)), q = qa.slerp(qb, e), hand = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0)); // y along the fingers, z out of the palm
    const Q = q.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(hand)), turn = new THREE.Quaternion().setFromAxisAngle(UP, s.yaw); pos.add(V(-0.012, 0.03, 0.020).applyQuaternion(Q)).multiplyScalar(s.tall).applyQuaternion(turn).add(V(s.x, 0, s.z)); M.compose(pos, turn.clone().multiply(Q), V(1, 1, 1)); body.setMatrixAt(i, M); light.setMatrixAt(i, M); const back = V(Math.sin(s.yaw), 0, Math.cos(s.yaw)); halo.setMatrixAt(i, M.compose(pos.clone().addScaledVector(back, 0.012).add(V(0, 0.05, 0)), new THREE.Quaternion(), V(0.62, 0.72, 1))); light.setColorAt(i, c.setRGB(0.55, 0.85, 1.0).multiplyScalar(0.03 + 2.6 * glow)); }); body.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = light.instanceMatrix.needsUpdate = light.instanceColor.needsUpdate = true; } };
}

// ---------------------------------------------------------------- the class under the tree
// Frame of the class: +z looks from the lecturer to the last row. COLS x ROWS mats; `empty` holds the eleven free places.
export const CLASS = { cols: 6, rows: 4, dx: 0.98, dz: 1.12, z0: 1.75, empty: [1, 4, 6, 8, 11, 13, 14, 16, 19, 21, 22], meera: 9 };
export const seat = (i) => V((i % CLASS.cols - (CLASS.cols - 1) / 2) * CLASS.dx, 0, CLASS.z0 + Math.floor(i / CLASS.cols) * CLASS.dz);
export function mats() {
  const P = new Paint(), r = rng(9), C = [['#d9503a', '#f3d9a0'], ['#2f7f86', '#f0e2b8'], ['#e0a23a', '#8a3423'], ['#7a4a8a', '#f0d0b0']];
  for (let i = 0; i < CLASS.cols * CLASS.rows; i++) {
    const s = seat(i), [a, b] = C[(i % CLASS.cols + Math.floor(i / CLASS.cols) * 2) % 4], turn = (r() - 0.5) * 0.05; P.frame(s.x, 0, s.z, turn); P.box(0.74, 0.014, 0.80, 0, 0.007, 0, a, { r: 0.004, low: 1, top: 1 }); for (const z of [-0.33, -0.27, 0.27, 0.33]) P.box(0.745, 0.015, 0.028, 0, 0.0085, z, b, { r: 0, low: 1, top: 1 }); for (let k = -2; k < 3; k++) P.box(0.05, 0.015, 0.05, k * 0.13, 0.0088, 0, b, { ry: 0.785, r: 0, low: 1, top: 1 });
    for (let k = 0; k < 13; k++) for (const e of [-1, 1]) P.box(0.008, 0.006, 0.04, -0.33 + k * 0.055, 0.005, e * 0.418, b, { r: 0, low: 1, top: 1 });
    if (!CLASS.empty.includes(i)) { P.box(0.17, 0.018, 0.23, 0.22, 0.026, -0.24, ['#3a6fc0', '#c8503a', '#e8c860', '#4f9a6a'][Math.floor(r() * 4)], { ry: (r() - 0.5) * 0.5, r: 0.003 }); if (r() > 0.45) { P.box(0.26, 0.30, 0.14, -0.33, 0.15, 0.30, ['#2f3f5f', '#7a3a3a', '#3f6a5a', '#4a4058'][Math.floor(r() * 4)], { ry: r(), r: 0.05 }); } else P.cyl(0.03, 0.03, 0.19, -0.31, 0.10, 0.24, ['#4fa8d8', '#e08a3a'][Math.floor(r() * 2)], { n: 10, grain: 4 }); }
  } P.at = null; const m = P.mesh(); const root = group(m); root.visible = false; return { root };
}
// Wet paint: a ladder, a bucket, one pillar half in fresh colour and a sign. Origin: the foot of the pillar, +z away from it.
export function painting() {
  const P = new Paint(), root = group(), fresh = '#8fd0bd'; root.visible = false; P.box(0.80, 1.55, 0.03, 0, 1.05, 0.0, fresh, { r: 0, low: 0.95 }); for (let i = 0; i < 6; i++) P.box(0.128, 0.30 + 0.16 * ((i * 5) % 4), 0.031, -0.333 + i * 0.133, 1.86, 0.0, fresh, { r: 0 });
  for (const s of [-0.24, 0.24]) { P.box(0.05, 2.9, 0.035, 0.75 + s, 1.40, 0.46, '#b07a42', { rx: -0.20, grain: 2 }); } for (let i = 0; i < 8; i++) P.box(0.5, 0.035, 0.035, 0.75, 0.35 + i * 0.32, 0.68 - i * 0.065, '#b07a42', { grain: 1 });
  P.cyl(0.13, 0.15, 0.27, -0.75, 0.135, 0.7, '#c8ccd0', { grain: 5 }); P.cyl(0.135, 0.135, 0.01, -0.75, 0.262, 0.7, fresh, { low: 1, top: 1 }); P.box(2.2, 0.01, 1.2, 0, 0.006, 0.75, '#e6ddc8', { r: 0 }); for (const x of [-0.3, 0.3]) P.box(0.04, 1.0, 0.04, -1.5 + x, 0.5, 1.28, '#b07a42', { rx: -0.12, grain: 2 });
  root.add(P.mesh(), put(board(1.0, 0.70, (g, w, h) => { g.fillStyle = '#ffe08a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8302a'; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18); font(g, h * 0.36); g.fillText('WET', w / 2, h * 0.32); g.fillText('PAINT', w / 2, h * 0.68); }), -1.5, 0.75, 1.30, 0, -0.12)); return { root };
}
// The lecturer's little desk, a plastic chair and the board against the tree
export function desk() { const P = new Paint(); P.box(0.78, 0.035, 0.50, 0, 0.80, 0, '#9a6236', { grain: 1, r: 0.006 }); P.box(0.70, 0.12, 0.42, 0, 0.72, 0, '#84522c', { grain: 1 }); for (const x of [-0.34, 0.34]) for (const z of [-0.20, 0.20]) P.box(0.045, 0.78, 0.045, x, 0.39, z, '#84522c', { grain: 2 }); P.cyl(0.033, 0.037, 0.10, 0.31, 0.868, -0.15, '#c8ccd0', { n: 16, grain: 5 }); const root = group(P.mesh()); root.visible = false; return { root }; }
export function chair(c = '#e8e6e0') { const P = new Paint(), o = { r: 0.018, low: 0.88 }; P.box(0.46, 0.035, 0.44, 0, 0.43, 0, c, o); for (const x of [-0.20, 0.20]) { P.box(0.045, 0.43, 0.05, x, 0.21, 0.19, c, { ...o, rx: 0.05 }); P.box(0.045, 0.43, 0.05, x, 0.21, -0.19, c, { ...o, rx: -0.07 }); P.box(0.045, 0.24, 0.05, x * 1.1, 0.55, 0.17, c, o); P.box(0.055, 0.03, 0.44, x * 1.1, 0.67, -0.02, c, o); P.box(0.045, 0.50, 0.04, x, 0.66, -0.22, c, { ...o, rx: -0.12 }); } for (let i = 0; i < 5; i++) P.box(0.055, 0.40, 0.018, -0.14 + i * 0.07, 0.66, -0.225, c, { ...o, rx: -0.12 }); P.box(0.46, 0.09, 0.035, 0, 0.90, -0.255, c, { ...o, rx: -0.12 }); const root = group(P.mesh()); root.visible = false; return { root }; }

// ---------------------------------------------------------------- the register
const NAMES = [['14', 'GITA'], ['15', 'IMRAN'], ['16', 'MEERA'], ['17', 'PRINCE'], ['18', 'RITU'], ['19', 'SANDEEP']];
export const PAGE = { w: 0.42, h: 0.28, today: [0.268, 0.605], total: [0.935, 0.605], first: 0.33 }; // places on the page, from the left and from the top
function page(g, w, h) {
  const r = rng(5), X = (k) => k * w, Y = (k) => k * h; g.fillStyle = '#f6ecd2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(150,110,50,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 3 + r() * 30, 2); }
  g.fillStyle = '#8a2f2a'; font(g, h * 0.075); g.fillText('ATTENDANCE REGISTER', w * 0.42, h * 0.065); g.fillStyle = '#4a3a6a'; font(g, h * 0.042, 'Baloo 2', 600); g.fillText('B.A. FIRST YEAR   SECTION B', w * 0.36, h * 0.13);
  g.fillStyle = 'rgba(214,150,60,.22)'; g.fillRect(0, Y(0.545), w, Y(0.12)); g.strokeStyle = '#7d93b8'; g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, Y(0.185 + i * 0.12)); g.lineTo(w, Y(0.185 + i * 0.12)); g.stroke(); }
  g.strokeStyle = '#c86a5a'; for (const x of [0.055, 0.235, 0.302, 0.868]) { g.beginPath(); g.moveTo(X(x), Y(0.165)); g.lineTo(X(x), h); g.stroke(); } g.strokeStyle = 'rgba(125,147,184,.6)'; for (let c = 0; c < 15; c++) { g.beginPath(); g.moveTo(X(0.302 + c * 0.0377), Y(0.165)); g.lineTo(X(0.302 + c * 0.0377), h); g.stroke(); }
  g.fillStyle = '#8a2f2a'; font(g, h * 0.036); g.fillText('TODAY', X(0.268), Y(0.150)); g.fillText('TOTAL %', X(0.932), Y(0.150));
  NAMES.forEach(([roll, name], i) => {
    const y = 0.245 + i * 0.12, me = name === 'PRINCE'; g.fillStyle = '#2a2a55'; font(g, h * 0.052); g.fillText(roll, X(0.028), Y(y)); g.textAlign = 'left'; font(g, h * (me ? 0.066 : 0.056), 'Baloo 2', me ? 800 : 600); g.textAlign = 'left'; g.fillText(name, X(0.066), Y(y));
    for (let c = 0; c < 15; c++) { const a = me ? [1, 3, 4, 6, 9, 10, 13].includes(c) : r() < 0.14; g.fillStyle = a ? '#d3262a' : '#33408a'; font(g, h * (a && me ? 0.066 : 0.052), 'Baloo 2', a ? 800 : 600); g.save(); g.translate(X(0.321 + c * 0.0377), Y(y)); g.rotate((r() - 0.5) * 0.2); g.fillText(a ? 'A' : 'P', 0, 0); g.restore(); }
    g.fillStyle = me ? '#d3262a' : '#2f6a4a'; font(g, h * (me ? 0.095 : 0.058)); g.fillText(me ? '74' : ['91', '88', '96', '', '83', '90'][i], X(0.935), Y(y + 0.004)); if (i < 3) { g.fillStyle = '#33408a'; font(g, h * 0.052); g.fillText('P', X(0.268), Y(y)); }
  });
  g.strokeStyle = '#d3262a'; g.lineWidth = 6; g.beginPath(); g.ellipse(X(0.935), Y(0.605), w * 0.048, h * 0.062, 0.1, 0, 6.6); g.stroke();
}
// Origin: the middle of the open page, +y up, the head of the page to -z. write 0..1: the P that the pen makes
export function register() {
  const root = group(), P = new Paint(); root.visible = false; P.box(0.44, 0.012, 0.30, 0, -0.008, 0, '#efe2c0', { r: 0.003 }); P.box(0.47, 0.008, 0.33, 0, -0.018, 0, '#8a2f3a', { r: 0.003 }); root.add(P.mesh());
  const paper = board(PAGE.w, PAGE.h, page, { px: 1800 }); paper.rotation.x = -Math.PI / 2; paper.material.map.anisotropy = 8; root.add(paper);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const ink = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 0.034), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.5 })); ink.rotation.x = -Math.PI / 2; ink.position.set((PAGE.today[0] - 0.5) * PAGE.w, 0.0012, (PAGE.today[1] - 0.5) * PAGE.h); ink.renderOrder = 3; root.add(ink);
  const line = [[92, 214], [96, 150], [100, 92], [104, 46], [136, 36], [172, 48], [186, 84], [168, 118], [132, 132], [102, 134]], point = (k) => { const f = clamp(k) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)); return [lerp(line[i][0], line[i + 1][0], f - i), lerp(line[i][1], line[i + 1][1], f - i)]; };
  return { root, tip(k) { const [x, y] = point(k), p = ink.position; root.updateMatrixWorld(true); return root.localToWorld(V(p.x + (x / 256 - 0.5) * 0.034, 0.001, p.z + (y / 256 - 0.5) * 0.034)); }, spot(u, v) { root.updateMatrixWorld(true); return root.localToWorld(V((u - 0.5) * PAGE.w, 0.001, (v - 0.5) * PAGE.h)); },
    at(k = 0) { root.visible = true; g.clearRect(0, 0, 256, 256); if (k > 0) { g.strokeStyle = '#1d3fc4'; g.lineWidth = 19; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...line[0]); for (let i = 1; i <= 40; i++) if (i / 40 <= k + 1e-6) g.lineTo(...point(i / 40)); g.stroke(); } map.needsUpdate = true; } };
}
export function pen(c = '#1d3fc4') { const g = group(part(new THREE.CylinderGeometry(0.0042, 0.0042, 0.125, 12).translate(0, 0.078, 0), std('#f4f1e6', { roughness: 0.3 })), part(new THREE.ConeGeometry(0.0042, 0.016, 12).rotateX(Math.PI).translate(0, 0.008, 0), std('#c9a24a', { metalness: 0.7, roughness: 0.3 })), part(new THREE.CylinderGeometry(0.0046, 0.0046, 0.022, 12).translate(0, 0.148, 0), std(c, { roughness: 0.3 }))); g.visible = false; return { root: g }; }

// ---------------------------------------------------------------- the ID card that hangs on a shoelace
export function idCard(prince) {
  const w = prince.w, rig = w.rig, chest = rig.V('upperChest'), top = w.meshes.find((m) => m.m.userData.kind === 'tops').g, S = new Surface(top), front = (x, y, lift = 0.006) => { const h = S.hit(V(x, y, 1), V(0, 0, -1)); return V(x, y, (h ? h.p.z : 0.1) + lift).sub(chest); }, yN = rig.at.neck[1], yC = rig.at.chest[1] - 0.005;
  const lace = std('#f2ead8', { roughness: 0.8 }), path = [...[0.070, 0.066, 0.056, 0.042, 0.028, 0.012].map((x, i) => front(-x, lerp(yN - 0.010, yC + 0.012, i / 5))), front(0, yC, 0.010), ...[0.012, 0.028, 0.042, 0.056, 0.066, 0.070].map((x, i) => front(x, lerp(yC + 0.012, yN - 0.010, i / 5)))];
  const frame = group(), line = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 60, 0.0021, 6), lace), swing = group(), root = group(frame); frame.add(line, swing); swing.position.copy(front(0, yC, 0.012)); root.visible = false; frame.matrixAutoUpdate = false;
  for (const s of [-1, 1]) { const tip = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(s * 0.016, 0.006, 0.004), V(s * 0.026, -0.008, 0.005), V(s * 0.030, -0.030, 0.003)]), 14, 0.0019, 6), lace); swing.add(tip, part(new THREE.CylinderGeometry(0.0024, 0.0024, 0.012, 8), std('#4a4458'), s * 0.030, -0.036, 0.003)); }
  const face = canvasTex(400, 600, (g, W, H) => { g.fillStyle = '#fdfaf2'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f4fae'; g.fillRect(0, 0, W, 120); g.fillStyle = '#fff'; font(g, 48); g.fillText('COLLEGE', W / 2, 42); font(g, 30, 'Baloo 2', 600); g.fillText('OF ARTS AND SCIENCE', W / 2, 88); g.fillStyle = '#cfe0ee'; g.fillRect(110, 150, 180, 210); g.fillStyle = '#d9b89c'; g.beginPath(); g.ellipse(200, 262, 48, 60, 0, 0, 7); g.fill(); g.fillStyle = '#1a1418'; g.beginPath(); g.ellipse(200, 218, 58, 40, 0, Math.PI, 0); g.fill(); g.fillRect(143, 212, 114, 22); g.fillStyle = '#8f8a9c'; g.beginPath(); g.ellipse(200, 372, 84, 48, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#3a2620'; g.lineWidth = 5; g.beginPath(); g.arc(200, 306, 18, 3.6, 5.8); g.stroke(); g.fillStyle = '#3a2620'; g.fillRect(176, 254, 12, 7); g.fillRect(212, 254, 12, 7); g.fillStyle = '#1a1a3a'; font(g, 62); g.fillText('PRINCE', W / 2, 430); font(g, 36, 'Baloo 2', 600); g.fillText('ROLL NO 17', W / 2, 486); g.fillStyle = '#222'; for (let i = 0; i < 38; i++) g.fillRect(60 + i * 7.4, 520, (i * 7) % 5 + 1.5, 52); });
  const card = part(new THREE.BoxGeometry(0.056, 0.084, 0.0015), [0, 1, 2, 3].map(() => std('#fdfaf2')).concat([new THREE.MeshStandardMaterial({ map: face, roughness: 0.35 }), std('#e9e4d6')]), 0, -0.050, 0); swing.add(card, part(new THREE.CylinderGeometry(0.0022, 0.0022, 0.018, 8), std('#b8bcc4', { metalness: 0.7, roughness: 0.3 }), 0, -0.006, 0));
  return { root, at(t, { wind = 0.4, turn = 0 } = {}) { root.visible = true; frame.matrix.copy(rig.bone.upperChest.matrixWorld); frame.matrixWorldNeedsUpdate = true; const lean = new THREE.Euler().setFromRotationMatrix(rig.bone.upperChest.matrixWorld, 'YXZ'); swing.rotation.set(clamp(-lean.x, -0.9, 0.05) - 0.03, turn + wind * 0.8 * noise(t * 0.9, 4), wind * 0.22 * noise(t * 1.1, 8)); } };
}
// Two pens in Meera's hair, thin bangles on her right arm
export function meeraThings(meera) {
  const rig = meera.w.rig, E = meera.w.eyeC.clone().sub(rig.V('head')), head = group(), arm = group(), root = group(head, arm); root.visible = false; head.matrixAutoUpdate = arm.matrixAutoUpdate = false;
  [['#e23b3b', 0.78, 0.0], ['#2a62e0', 0.46, 0.014]].forEach(([c, a, z]) => { const p = pen(c).root; p.visible = true; p.position.set(-Math.sin(a) * 0.065 + Math.sign(a) * 0.012, E.y + 0.122 - Math.cos(a) * 0.082, -0.055 - z); p.rotation.set(-0.16, 0, -a); p.scale.set(1.25, 1.0, 1.25); head.add(p); });
  const h = rig.V('handR'), e = rig.V('lowerArmR'), d = e.clone().sub(h).normalize(); ['#e8b84a', '#c8323a', '#e8b84a', '#2f9a7a'].forEach((c, i) => { const m = part(new THREE.TorusGeometry(0.031, 0.0019, 8, 32).rotateY(Math.PI / 2), std(c, { metalness: 0.6, roughness: 0.25 })); m.position.copy(d.clone().multiplyScalar(0.018 + i * 0.0075)); arm.add(m); });
  return { root, at() { root.visible = true; head.matrix.copy(rig.bone.head.matrixWorld); arm.matrix.copy(rig.bone.handR.matrixWorld); root.updateMatrixWorld(true); } };
}

// ---------------------------------------------------------------- the roof: iron door, water tank, key
// Origin: the threshold in the middle of the opening; +z is out to the roof. open 0..1, rattle 0..1
export function ironDoor() {
  const root = group(), leaf = group(), W = 0.98, H = 2.08, P = new Paint(), D = new Paint(), c = '#6d8f86', rust = '#7d5a48'; root.visible = false;
  P.box(0.09, H + 0.08, 0.14, -W / 2 - 0.045, H / 2, 0.02, '#8a7a68', { r: 0.008 }); P.box(0.09, H + 0.08, 0.14, W / 2 + 0.045, H / 2, 0.02, '#8a7a68', { r: 0.008 }); P.box(W + 0.18, 0.10, 0.14, 0, H + 0.05, 0.02, '#8a7a68', { r: 0.008 }); P.box(W + 0.1, 0.05, 0.24, 0, 0.022, 0.05, '#8f8478', { r: 0.008 }); root.add(P.mesh());
  const dark = part(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: canvasTex(256, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0d0b10'); q.addColorStop(0.6, '#241c1c'); q.addColorStop(1, '#4a382c'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(255,214,160,${0.03 + i * 0.022})`; g.fillRect(20 + i * 5, h * 0.62 + i * 27, w - 40 - i * 10, 5); } }), fog: false }), 0, H / 2, 0.012); dark.castShadow = false; root.add(dark);
  D.box(W, H, 0.030, W / 2, H / 2, 0, c, { r: 0.004, low: 0.72 }); for (const y of [0.10, 0.74, 1.40, H - 0.08]) D.box(W - 0.02, 0.075, 0.022, W / 2, y, 0.024, '#5c7c74', { r: 0.004 }); for (const x of [0.045, W - 0.045]) D.box(0.075, H - 0.02, 0.022, x, H / 2, 0.022, '#5c7c74', { r: 0.004 }); D.box(1.02, 0.05, 0.02, W / 2, 1.07, 0.022, '#5c7c74', { rz: 0.60, r: 0.004 }); D.box(1.02, 0.05, 0.02, W / 2, 0.42, 0.022, '#5c7c74', { rz: -0.56, r: 0.004 });
  const r = rng(4); for (const y of [0.10, 0.74, 1.40, H - 0.08]) for (let i = 0; i < 7; i++) D.ball(0.011, 0.07 + i * (W - 0.14) / 6, y, 0.036, '#8fada4', { n: 8 }); for (let i = 0; i < 30; i++) D.box(0.012 + r() * 0.035, 0.02 + r() * 0.07, 0.003, 0.06 + r() * (W - 0.12), r() * r() * 0.9 + 0.05, 0.0165, rust, { r: 0, rz: r() * 3 });
  for (const e of [-1, 1]) { D.tube([V(W - 0.13, 0.94, e * 0.02), V(W - 0.13, 0.96, e * 0.075), V(W - 0.13, 1.12, e * 0.075), V(W - 0.13, 1.14, e * 0.02)], 0.011, '#c0b8a8', { grain: 5, seg: 16, n: 8 }); } D.box(0.16, 0.05, 0.03, W - 0.10, 1.22, 0.035, '#8d8478', { grain: 5 }); leaf.add(D.mesh()); leaf.position.set(-W / 2, 0, 0.055); root.add(leaf);
  return { root, handle() { leaf.updateMatrixWorld(true); return leaf.localToWorld(V(W - 0.13, 1.03, 0.085)); }, at(t, { open = 0, rattle = 0 } = {}) { root.visible = true; leaf.rotation.y = -open * 1.95 - rattle * 0.028 * Math.abs(Math.sin(t * 21)); root.updateMatrixWorld(true); } };
}
export function tank(s = 0.72) { const P = new Paint(); P.lathe([[0, 0], [0.62, 0], [0.66, 0.05], [0.64, 0.12], [0.67, 0.16], [0.64, 0.24], [0.67, 0.3], [0.64, 0.4], [0.67, 0.46], [0.64, 0.56], [0.67, 0.62], [0.64, 0.72], [0.67, 0.78], [0.62, 0.92], [0.36, 1.06], [0.24, 1.08], [0.24, 1.15], [0.27, 1.17], [0.24, 1.22], [0, 1.24]].map(([a, b]) => [a * s, b * s]), 0, 0.12, 0, '#2b3038', { n: 40, grain: 4 }); P.box(1.25 * s, 0.12, 1.25 * s, 0, 0.06, 0, '#a8927c', { r: 0.01 }); const root = group(P.mesh()); root.visible = false; return { root, top: 0.12 + 1.24 * s }; }
export function key() { const brass = std('#e0b04a', { metalness: 0.75, roughness: 0.25 }), steel = std('#d0d4da', { metalness: 0.8, roughness: 0.2 }), g = group(part(new THREE.TorusGeometry(0.017, 0.0022, 8, 28), steel)); const k = group(part(new THREE.TorusGeometry(0.0125, 0.0036, 8, 20), brass, 0, -0.030, 0), part(new THREE.CylinderGeometry(0.0034, 0.0034, 0.052, 10), brass, 0, -0.066, 0), part(new THREE.BoxGeometry(0.015, 0.006, 0.0032), brass, 0.008, -0.083, 0), part(new THREE.BoxGeometry(0.012, 0.006, 0.0032), brass, 0.0065, -0.073, 0)); g.add(k, part(new THREE.BoxGeometry(0.022, 0.034, 0.003), std('#d8402f'), 0.012, -0.030, 0.006)); g.visible = false; g.scale.setScalar(1.55); return { root: g }; }

// ---------------------------------------------------------------- an old horn loudspeaker, mouth to +z
export function speaker() { const P = new Paint(), g = '#a9b0a4'; P.add(new THREE.LatheGeometry([[0.045, -0.20], [0.050, -0.12], [0.075, -0.04], [0.125, 0.06], [0.185, 0.13], [0.200, 0.145], [0.192, 0.152], [0.178, 0.135], [0.118, 0.062], [0.066, -0.03], [0.040, -0.11], [0, -0.115]].map(([a, b]) => new THREE.Vector2(a, b)), 40), g, { rx: Math.PI / 2, grain: 4 }); P.add(new THREE.LatheGeometry([[0, -0.02], [0.052, -0.01], [0.060, 0.03], [0.030, 0.05], [0, 0.052]].map(([a, b]) => new THREE.Vector2(a, b)), 24), '#6d7468', { rx: Math.PI / 2, z: 0.02, grain: 5 }); P.cyl(0.075, 0.075, 0.10, 0, 0, -0.235, '#5e655c', { rx: Math.PI / 2, n: 24, grain: 5 }); P.box(0.028, 0.20, 0.028, 0, -0.13, -0.16, '#4d534b', { grain: 5 }); P.box(0.16, 0.024, 0.09, 0, -0.235, -0.17, '#4d534b', { grain: 5 }); P.box(0.44, 0.03, 0.05, -0.22, -0.255, -0.20, '#4d534b', { grain: 5 }); P.box(0.24, 0.02, 0.26, 0.05, -0.075, -0.43, '#6a4a34', { grain: 2 }); P.box(0.02, 0.19, 0.02, 0, -0.165, -0.33, '#4d534b', { grain: 5 }); P.tube([V(0, 0, -0.285), V(0.02, -0.04, -0.33), V(0.02, -0.16, -0.31), V(0.0, -0.24, -0.20)], 0.007, '#22252a'); const root = group(P.mesh({ side: THREE.DoubleSide })); root.visible = false; return { root }; }

// ---------------------------------------------------------------- phones and what they show
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
// draw(g, w, h, state) paints the screen again when the state changes. picture: a texture behind it. Origin: the middle, screen to +z
export function phone(draw, { px = 640, w = 0.074, h = 0.156, back = '#20242e', glow = 1.15 } = {}) {
  const root = group(), sw = w - 0.006, sh = h - 0.006, c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * sh / sw); const g = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; root.visible = false;
  root.add(part(new THREE.ExtrudeGeometry(round(w, h, 0.010), { depth: 0.006, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.0075), std(back, { roughness: 0.25, metalness: 0.4 })));
  const face = (m, z) => { const q = new THREE.ShapeGeometry(round(sw, sh, 0.008), 8), P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / sw + 0.5, P.getY(i) / sh + 0.5); const o = new THREE.Mesh(q, m); o.position.z = z; root.add(o); return o; };
  const under = face(new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false }), 0.0004), ui = face(new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0.0008); ui.renderOrder = 4; let last = null;
  return { root, at(state, { picture = null, light = 1 } = {}) { root.visible = true; under.material.map !== picture && (under.material.map = picture, under.material.needsUpdate = true); under.material.color.setScalar(picture ? light : 0.004); const id = JSON.stringify(state); if (id !== last) { last = id; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, state); map.needsUpdate = true; } ui.material.color.setScalar(glow * light); } };
}
const line = (g, text, x, y, size, color, { weight = 700, align = 'left' } = {}) => { g.font = `${weight} ${size}px "Baloo 2"`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); return g.measureText(text).width; };
const pill = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// Recording: a red dot and the seconds
export const recording = (g, w, h, { s }) => { pill(g, w * 0.32, h * 0.035, w * 0.36, h * 0.045, 30, 'rgba(200,30,40,.92)'); line(g, '00:' + String(s).padStart(2, '0'), w / 2, h * 0.059, h * 0.034, '#fff', { align: 'center' }); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; const q = [0.27, 0.40, 0.46, 0.22]; for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = w * (q[0] + sx * q[2]), y = h * (q[1] + sy * q[3]) - h * 0.06; g.beginPath(); g.moveTo(x, y + (sy ? -50 : 50)); g.lineTo(x, y); g.lineTo(x + (sx ? -50 : 50), y); g.stroke(); } g.beginPath(); g.arc(w / 2, h * 0.90, w * 0.105, 0, 7); g.stroke(); g.fillStyle = '#e8343f'; g.fillRect(w / 2 - w * 0.045, h * 0.90 - w * 0.045, w * 0.09, w * 0.09); };
// The clip that everybody watches. n: views
export const clip = (g, w, h, { n }) => {
  const q = g.createLinearGradient(0, h * 0.42, 0, h); q.addColorStop(0, 'rgba(8,6,20,0)'); q.addColorStop(0.45, 'rgba(8,6,20,.82)'); q.addColorStop(1, 'rgba(8,6,20,.96)'); g.fillStyle = q; g.fillRect(0, h * 0.42, w, h * 0.58); pill(g, w * 0.05, h * 0.045, w * 0.90, h * 0.075, 22, 'rgba(255,255,255,.95)'); line(g, 'PARROT GIVES PROXY', w / 2, h * 0.085, h * 0.037, '#1a0b33', { weight: 800, align: 'center' });
  const text = n.toLocaleString('en-US'); line(g, text, w / 2, h * 0.610, h * 0.120, '#ffd84a', { weight: 800, align: 'center' }); line(g, 'VIEWS', w / 2, h * 0.705, h * 0.056, '#ffffff', { weight: 800, align: 'center' }); pill(g, w * 0.08, h * 0.915, w * 0.84, 12, 6, 'rgba(255,255,255,.3)'); pill(g, w * 0.08, h * 0.915, w * 0.55, 12, 6, '#ff4a5a');
};
// The class group. join 0..1: the notice of the new number
export const chat = (g, w, h, { join }) => {
  g.fillStyle = '#131a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h * 0.125); g.fillStyle = '#7C5CFF'; g.beginPath(); g.arc(w * 0.12, h * 0.066, w * 0.062, 0, 7); g.fill(); line(g, 'B', w * 0.12, h * 0.069, h * 0.045, '#fff', { weight: 800, align: 'center' }); line(g, 'SECTION B', w * 0.21, h * 0.050, h * 0.038, '#fff', { weight: 800 }); line(g, join > 0 ? '64 members' : '63 members', w * 0.21, h * 0.088, h * 0.026, join > 0 ? '#7dffb0' : '#9fb0c8', { weight: 600 });
  const say = (y, who, text, c, right) => { g.font = `600 ${h * 0.034}px "Baloo 2"`; const wide = Math.max(g.measureText(text).width, 120) + 50, x = right ? w - wide - 24 : 24; pill(g, x, y, wide, h * 0.088, 22, right ? '#3b2f7a' : '#253143'); line(g, who, x + 24, y + h * 0.026, h * 0.024, c, { weight: 800 }); line(g, text, x + 24, y + h * 0.060, h * 0.034, '#eef2ff', { weight: 600 }); };
  const up = -h * 0.10 * join; g.save(); g.beginPath(); g.rect(0, h * 0.125, w, h); g.clip(); say(h * 0.150 + up, 'Ritu', 'PRESENT, SIR', '#ff9ec4'); say(h * 0.250 + up, 'Imran', 'who taught it my voice??', '#8fd8ff'); say(h * 0.350 + up, 'Gita', 'it is famous now', '#ffd27a'); say(h * 0.450 + up, 'You', 'please delete this', '#c4b4ff', true); g.restore();
  if (join > 0) { const y = h * 0.50, k = smooth(join); g.save(); g.globalAlpha = k; g.translate(w / 2, y); g.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k); g.translate(-w / 2, -y); g.fillStyle = '#5a6270'; g.beginPath(); g.arc(w / 2, y + h * 0.02, w * 0.155, 0, 7); g.fill(); g.fillStyle = '#8c95a4'; g.beginPath(); g.arc(w / 2, y + h * 0.000, w * 0.052, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, y + h * 0.077, w * 0.098, w * 0.075, 0, Math.PI, 0); g.fill(); line(g, 'NO NAME', w / 2, y + h * 0.135, h * 0.046, '#ffffff', { weight: 800, align: 'center' }); pill(g, w * 0.045, y + h * 0.175, w * 0.91, h * 0.095, 24, '#2c3850'); line(g, 'Joined using', w / 2, y + h * 0.203, h * 0.034, '#ffe08a', { align: 'center' }); line(g, "this group's link", w / 2, y + h * 0.241, h * 0.034, '#ffe08a', { align: 'center' }); g.restore(); }
};
// The dark glass of the last picture: a plane that fills the lens, with the message on it. n: letters that have arrived
export const MESSAGE = 'Do not move the bird.';
export function glassScreen() {
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2; const g = c.getContext('2d'); g.scale(0.5, 0.5); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = flat(map, 1, 1), root = group(m); root.visible = false; let last = null;
  const draw = (n, on) => {
    g.clearRect(0, 0, W, H); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(6,9,16,.93)'); q.addColorStop(0.36, 'rgba(6,9,16,.84)'); q.addColorStop(0.48, 'rgba(6,10,18,.36)'); q.addColorStop(0.80, 'rgba(6,10,18,.40)'); q.addColorStop(1, 'rgba(4,6,12,.90)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a6270'; g.beginPath(); g.arc(150, 372, 66, 0, 7); g.fill(); g.fillStyle = '#98a2b2'; g.beginPath(); g.arc(150, 352, 24, 0, 7); g.fill(); g.beginPath(); g.ellipse(150, 414, 43, 34, 0, Math.PI, 0); g.fill(); line(g, 'Unknown number', 246, 350, 56, '#ffffff', { weight: 800 }); line(g, 'joined 1 minute ago', 246, 408, 40, '#8f9db4', { weight: 600 });
    const text = MESSAGE.slice(0, n), L = [text.slice(0, 11), text.slice(12)]; pill(g, 84, 478, 830, 236, 40, '#2b3a55'); line(g, L[0], 130, 548, 96, '#ffffff', { weight: 800 }); line(g, L[1], 130, 648, 96, '#ffffff', { weight: 800 }); if (on) { const second = n > 12, x = 130 + (() => { g.font = '800 96px "Baloo 2"'; return g.measureText(second ? L[1] : L[0]).width; })() + 12; g.fillStyle = '#7dffb0'; g.fillRect(x, second ? 606 : 506, 8, 78); }
    g.strokeStyle = 'rgba(190,215,255,.16)'; g.lineWidth = 16; g.beginPath(); g.roundRect(10, 10, W - 20, H - 20, 90); g.stroke(); const s = g.createLinearGradient(0, 0, W, H * 0.8); s.addColorStop(0.40, 'rgba(200,225,255,0)'); s.addColorStop(0.47, 'rgba(200,225,255,.075)'); s.addColorStop(0.56, 'rgba(200,225,255,.075)'); s.addColorStop(0.60, 'rgba(200,225,255,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); map.needsUpdate = true;
  };
  // fills the picture of a camera that is set already
  return { root, at(camera, n, on) { const id = n + ':' + on; if (id !== last) { last = id; draw(n, on); } root.visible = true; const d = 0.12, h = 2 * d * Math.tan(camera.fov * Math.PI / 360) * 1.002; m.scale.set(h * camera.aspect, h, 1); root.position.copy(camera.position).add(V(0, 0, -d).applyQuaternion(camera.quaternion)); root.quaternion.copy(camera.quaternion); } };
}

// ---------------------------------------------------------------- the steel table with rings of tea, a fan
export function steelTable() {
  const map = canvasTex(1024, 1024, (g, w) => { const r = rng(3); g.fillStyle = '#b4bbc2'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.10})` : `rgba(60,72,86,${r() * 0.10})`; g.fillRect(r() * w - 100, r() * w, 80 + r() * 420, 1 + r() * 1.5); } for (const [x, y, q, k] of [[250, 300, 62, 0.5], [330, 392, 62, 0.34], [742, 250, 60, 0.5], [205, 720, 64, 0.42], [800, 700, 62, 0.55], [716, 790, 62, 0.3]]) { g.strokeStyle = `rgba(112,62,26,${k})`; g.lineWidth = 9; g.beginPath(); g.arc(x, y, q, r() * 6, r() * 6 + 5.4); g.stroke(); g.strokeStyle = `rgba(112,62,26,${k * 0.5})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, q - 9, 0, 7); g.stroke(); g.fillStyle = `rgba(150,90,40,${k * 0.10})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } });
  const top = part(new THREE.CylinderGeometry(0.50, 0.50, 0.022, 48), [std('#c8ced4', { metalness: 0.6, roughness: 0.3 }), new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.35 }), std('#8a9096')]), P = new Paint(); P.cyl(0.027, 0.036, 0.092, 0.21, 0.057, -0.13, '#c98a4a', { n: 24, grain: 4 }); P.cyl(0.0335, 0.0335, 0.004, 0.21, 0.094, -0.13, '#a8632e', { n: 24, low: 1, top: 1 }); P.cyl(0.10, 0.13, 0.016, -0.25, 0.022, -0.20, '#d4dade', { n: 28, grain: 5 }); for (const [x, z, a] of [[-0.29, -0.20, 0.3], [-0.21, -0.23, 1.4]]) P.add(new THREE.ConeGeometry(0.046, 0.066, 4), '#d9953a', { x, y: 0.062, z, ry: a }); const root = group(top, P.mesh()); root.visible = false; return { root };
}
export function fan() { const P = new Paint(), B = new Paint(); P.cyl(0.018, 0.018, 0.42, 0, 0.26, 0, '#d8d4c8'); P.cyl(0.10, 0.085, 0.10, 0, 0.02, 0, '#e8e4d8', { n: 24, grain: 4 }); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; B.box(0.62, 0.010, 0.13, Math.cos(a) * 0.40, 0, -Math.sin(a) * 0.40, '#e6dfcc', { ry: a, rx: 0.12, r: 0.004 }); } const turn = B.mesh(), root = group(P.mesh(), turn); root.visible = false; return { root, at(t) { root.visible = true; turn.rotation.y = -t * 7.3; } }; }

// The wall of the roof in the picture that looks down to the class. Origin: the foot of the wall, +z is the side of the roof.
export function parapet() {
  const P = new Paint(), w = 9; P.box(w, 0.92, 0.2, 0, 0.46, 0, '#b9b09f', { r: 0.01, low: 0.7 }); P.box(w + 0.1, 0.09, 0.32, 0, 0.95, 0, '#cdb9a2', { r: 0.02 }); for (let i = 0; i < 14; i++) { const q = -w / 2 + 0.31 + i * 0.62; P.box(0.36, 0.36, 0.215, q, 0.5, 0, '#9a8472', { r: 0.01 }); P.box(0.2, 0.2, 0.23, q, 0.5, 0, '#6f5e54', { rz: 0.785, r: 0.005 }); }
  P.box(w, 0.4, 5, 0, -0.2, 2.4, '#948b84', { r: 0 }); const root = group(P.mesh()); root.visible = false; return { root };
}
// Rings of a loud voice in front of the speaker: thin circles of light that grow and fade
export function rings(n = 4) { const l = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 64), new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); return m; }), root = group(...l); root.visible = false; return { root, at(age, k = 1) { root.visible = k > 0; l.forEach((m, i) => { const p = ((age * 1.5 + i / n) % 1 + 1) % 1; m.position.z = 0.12 + p * 1.5; m.scale.set(0.18 + p * 0.62, 0.18 + p * 0.62, 1); m.material.opacity = k * 0.34 * (1 - p) * Math.min(1, p * 6); }); } }; }
// Two courses of brick below the small water tank of the roof
export function plinth() { const P = new Paint(), r = rng(8); for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (j === 0 || j === 3 || i === 0 || i === 3) P.box(0.225, 0.092, 0.225, -0.35 + i * 0.233, 0.048 + y * 0.098, -0.35 + j * 0.233, ['#b05a3c', '#a8553a', '#b8684a'][Math.floor(r() * 3)], { ry: (r() - 0.5) * 0.05, r: 0.006 }); const root = group(P.mesh()); root.visible = false; return { root }; }
// A notice beside the roof door
export function roofNotice() { const P = new Paint(); P.box(0.74, 0.62, 0.02, 0, 0, 0, '#8a5530', { grain: 1, r: 0.004 }); const root = group(P.mesh(), put(board(0.68, 0.56, (g, w, h) => { g.fillStyle = '#fff3d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8302a'; g.fillRect(0, 0, w, h * 0.24); g.fillStyle = '#fff3d6'; font(g, h * 0.17); g.fillText('NOTICE', w / 2, h * 0.13); g.fillStyle = '#2a2a3a'; font(g, h * 0.19); g.fillText('DO NOT LOCK', w / 2, h * 0.44); g.fillText('THIS DOOR', w / 2, h * 0.66); font(g, h * 0.09, 'Baloo 2', 600); g.fillText('by order, the hostel office', w / 2, h * 0.87); }), 0, 0, 0.0115)); root.visible = false; return { root }; }
// A star of light on something very smooth
export function glint() { const map = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); const q = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.22); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,248,220,.55)'); q.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = q; g.fillRect(-w / 2, -w / 2, w, w); g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -w * 0.48); g.lineTo(5, 0); g.fill(); } }), m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); m.renderOrder = 8; const root = group(m); root.visible = false; return { root, at(p, k) { root.visible = k > 0.01; root.position.copy(p); m.scale.setScalar(0.34 * k); m.material.rotation = 0.4 + 0.5 * k; } }; }
// The ring of grey hair that is left to the lecturer: from ear to ear around the back of his head, in soft tufts
export function fringe(sir) {
  const w = sir.w, rig = w.rig, H = rig.V('head'), E = w.eyeC, S = new Surface(w.faceGeo), cz = E.z - 0.075, pos = [], idx = [], col = [], NA = 88, NV = 9, a0 = 1.62, a1 = Math.PI * 2 - a0, base = new THREE.Color('#8f8a88'), tip = new THREE.Color('#d9d4cf'), c = new THREE.Color();
  for (let i = 0; i <= NA; i++) { const u = i / NA, a = lerp(a0, a1, u), side = Math.min(u, 1 - u) * 2, d = V(Math.sin(a), 0, Math.cos(a)), top = 0.040 + 0.012 * ss(0, 0.3, side) + 0.006 * Math.sin(i * 2.1), low = lerp(0.012, -0.075, ss(0.05, 0.45, side)) - 0.007 * Math.abs(Math.sin(i * 1.3));
    for (let j = 0; j <= NV; j++) { const v = j / NV, y = E.y + lerp(top, low, v), h = S.hit(V(d.x * 0.3, y, cz + d.z * 0.3), d.clone().negate()), R = h ? Math.hypot(h.p.x, h.p.z - cz) : 0.085, puff = 0.017 * Math.sqrt(Math.sin(Math.PI * clamp(v * 0.92 + 0.04))) * ss(0, 0.07, side) * (0.78 + 0.22 * Math.sin(i * 1.7 + v * 2.2)) - 0.002; pos.push(d.x * (R + puff) - H.x, y - H.y, cz + d.z * (R + puff) - H.z); c.copy(base).lerp(tip, clamp(0.5 + 0.5 * Math.sin(i * 1.7 + v * 2.2)) * 0.8); col.push(c.r, c.g, c.b); if (i < NA && j < NV) { const q = i * (NV + 1) + j; idx.push(q, q + 1, q + NV + 1, q + 1, q + NV + 2, q + NV + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = part(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), root = group(m); m.frustumCulled = false; root.matrixAutoUpdate = false; root.visible = false;
  return { root, at() { root.visible = true; root.matrix.copy(rig.bone.head.matrixWorld); root.updateMatrixWorld(true); } };
}
