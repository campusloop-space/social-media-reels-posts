// Two hundred students with one step. cohort(F, spots) shows the thin students of the engine in three grades of detail, with motions of our own,
// every one at exactly the moment that the caller gives, and with a colour that can leave a face and come back into it.
//
//   const c = F.own(await cohort(F, spots, { shadow: true }));
//   spots: [{ x, z, yaw, model: 0..3, near: 0 full (6000 triangles) | 1 middle (about 2000) | 2 far | 3 farther (about 900), top, low, hair, skin, tall }]
//   c.at(t, (s, i) => ({ act: ['march', 0..1], to: ['still', 0..1], mix: 0..1, x, y, z, yaw, turn, life: 0..1, mouth: 0..1 open | 1..2 laughing, hide }))
//   Everything that is not given is taken from the spot. The number after the name of an act is the place in its cycle.
//   c.cull(F.camera) after F.cam(): people outside of the picture cost nothing.
//   c.held(i): the matrix of the right hand after at(), for a spoon or a phone.
// Acts: march, still, down (looks at something on the ground), over (bends over it), desk (hands on a desk), eat (one spoon, one nod), laugh, fold (bent over), roar (head back), point.
import * as THREE from 'three';
import { V, lerp, clamp, smooth, ss } from '/lib.js';
import { POSES } from '/cine/people.js';
import { Crowd, crowd } from '/cine/people-crowd.js';
import { Body } from '/cine/people-body.js';
import { Wardrobe } from '/cine/people-wear.js';

const MAN = 'HairSample_Male', DRESS = 'HairSample_Female', UP = V(0, 1, 0), sin = Math.sin, PI = Math.PI;
const RIGS = [[MAN, { shoulders: 1.02, head: 0.96 }], [MAN, { legs: 1.04, girth: 1.0, head: 0.95 }], [DRESS, { legs: 1.05, head: 0.94, neck: 1.04 }], [DRESS, { legs: 1.06, head: 0.93, neck: 1.06 }]];
const REST = [0.25, 0.22, 0.28, 0.34, 0.40], FLAT = [0.10, 0.06, 0.05, 0.06, 0.10], HOLD = [0.62, 0.70, 0.95, 1.1, 1.2];

// ---------------------------------------------------------------- poses. k: the place in the cycle (the engine hands `fall` through as k)
export const SEAT = 0.44, TABLE = 0.75;
POSES.dkDesk = (t, b) => ({ ...POSES.sit(0, b, { seat: SEAT }), sp: [0.06, 0, 0], hd: [0.0, 0, 0], shr: [0, 0], L: { g: 1, h: [0.17, TABLE + 0.032, 0.36], p: [1, -0.2, -0.5], f: [-0.10, -0.05, 1], n: [0, -1, 0], c: FLAT }, R: { g: 1, h: [0.17, TABLE + 0.032, 0.36], p: [1, -0.2, -0.5], f: [-0.10, -0.05, 1], n: [0, -1, 0], c: FLAT } });
// One spoon: 0 to 0.12 it waits in the bowl, up to 0.40 it rises, 0.46 the mouth takes it, 0.78 it is down again, then he swallows and nods once
const LIPS = { p: null }; // where the lips of the student are who is baked now
export const EAT = { mouth: 0.46, nod: 0.88 };
POSES.dkEat = (t, b, { k = 0 } = {}) => {
  const q = ((k % 1) + 1) % 1, up = ss(0.12, 0.40, q) * (1 - ss(0.54, 0.78, q)), nod = ss(0.80, 0.88, q) * (1 - ss(0.89, 0.98, q)), P = POSES.dkDesk(t, b), low = [0.185, TABLE + 0.115, 0.37], high = LIPS.p ? [0.127, LIPS.p.y - 0.031, LIPS.p.z + 0.131] : [0.13, SEAT + 0.70 * b.u, 0.235];
  return { ...P, sp: [0.02 + 0.03 * up, 0, 0], hd: [0.13 - 0.10 * up + 0.24 * nod, 0, 0], R: { g: 1, h: low.map((x, i) => lerp(x, high[i], up)), p: [1, -0.5 + 0.3 * up, -0.35], f: [-0.75, 0.10 + 0.15 * up, 0.55 - 1.15 * up], n: [-0.25, -0.75 + 0.3 * up, -0.6], c: HOLD } };
};
const chuckle = (k, n = 2) => sin(k * PI * 2 * n);
POSES.dkFold = (t, b, { k = 0 } = {}) => { const S = POSES.stand(0, b), q = chuckle(k), arm = (z) => ({ h: [0.02, -b.arm * 0.50, b.arm * 0.30 + z], p: [1, -0.3, -0.2], f: [-1, -0.1, 0.05], n: [0, 0, -1], c: REST }); return { ...S, hip: [0, -0.07, -0.10], hipR: [0.30, 0, 0], sp: [0.62 + 0.05 * q, 0.05, 0.05], hd: [-0.24 + 0.06 * q, 0.08, 0.10], shr: [0.10 + 0.03 * q, 0.10 + 0.03 * q], L: arm(0), R: arm(0.03) }; };
POSES.dkRoar = (t, b, { k = 0 } = {}) => { const S = POSES.stand(0, b), q = chuckle(k); return { ...S, hip: [0, -0.03, 0.02], hipR: [-0.06, 0, 0.02], sp: [-0.16 + 0.04 * q, -0.05, -0.04], hd: [-0.42 + 0.05 * q, -0.08, -0.06], shr: [0.08 + 0.03 * q, 0.08 + 0.03 * q], L: { h: [0.04, -b.arm * 0.48, b.arm * 0.32], p: [1, -0.3, -0.3], f: [-1, -0.1, 0.05], n: [0, 0, -1], c: REST }, R: { h: [b.sh + 0.10, -b.arm * 0.78, 0.18], p: [0.8, 0, -1], f: [0.1, -0.8, 0.6], n: [-1, 0, 0.2], c: FLAT } }; };
POSES.dkPoint = (t, b, { k = 0 } = {}) => { const S = POSES.stand(0, b), q = chuckle(k); return { ...S, hip: [0, -0.03, -0.02], hipR: [0.06, 0.1, 0], sp: [0.16 + 0.04 * q, 0.10, 0.04], hd: [-0.16 + 0.04 * q, 0.04, 0.12], shr: [0.06 + 0.02 * q, 0.06 + 0.02 * q], R: { h: [b.sh * 0.6, -b.arm * 0.20, b.arm * 0.80], p: [0.8, -1, 0], f: [-0.1, 0.05, 1], n: [-0.2, -1, 0], c: [0.8, 0.0, 1.35, 1.4, 1.45] }, L: { h: [0.02, -b.arm * 0.50, b.arm * 0.30], p: [1, -0.3, -0.2], f: [-1, -0.1, 0.05], n: [0, 0, -1], c: REST } }; };

// name -> [options at 0..1, frames, runs round (true) or to and fro, shapes of the face, seconds]
const JOY = { EYE_Joy: 1, BRW_Joy: 1 }, SMOOTH = {};
const ACTS = {
  march: [(k, cyc) => ({ pose: 'walk', walk: 1.15, dist: k * cyc }), 16, true, SMOOTH], still: [() => ({ pose: 'stand' }), 2, false, SMOOTH], down: [() => ({ pose: 'stand', nod: 0.50, lean: [0.10, 0, 0] }), 2, false, SMOOTH], over: [() => ({ pose: 'stand', nod: 0.42, lean: [0.46, 0, 0] }), 2, false, SMOOTH],
  desk: [() => ({ pose: 'dkDesk' }), 2, false, SMOOTH], eat: [(k) => ({ pose: 'dkEat', fall: k }), 16, true, SMOOTH],
  laugh: [() => ({ pose: 'laugh' }), 6, false, JOY, 0.571], fold: [(k) => ({ pose: 'dkFold', fall: k }), 8, true, JOY], roar: [(k) => ({ pose: 'dkRoar', fall: k }), 8, true, JOY], point: [(k) => ({ pose: 'dkPoint', fall: k }), 8, true, JOY],
};

// The points and weights are those of the engine, the bones are built again (as the students of episode 3 do it); here the shapes of the face are baked too
async function bake(part0, [base, shape]) {
  const w = await Wardrobe.on(base, shape), rig = w.rig, own = rig.order.length, src = part0.low.src, n = src.length; let sole = 9; for (const [g, i] of src) sole = Math.min(sole, g.attributes.position.getY(i));
  const root = rig.finish(); rig.eyeC = rig.V('head').add(V(0, 0.075, 0.05)); const body = new Body(rig, 0, sole), rows = Object.values(ACTS).reduce((s, a) => s + a[1], 0), A = new Float32Array(n * rows * 4), B = new Float32Array(n * rows * 4), at = {}, held = {}, index = (b) => rig.order.indexOf(b), HEAD = index('head'), CHEST = index('upperChest'), HIPS = index('hips'), yNeck = rig.at.neck[1], yHip = rig.at.spine[1];
  const arm = (x) => { const s = x > 0 ? 'L' : 'R', q = Math.abs(x); return q > Math.abs(rig.at['lowerArm' + s][0]) ? index('lowerArm' + s) : q > Math.abs(rig.at['upperArm' + s][0]) + 0.05 ? index('upperArm' + s) : -1; }; // wide sleeves have bones of their own: they follow the arm
  const P0 = new Float32Array(n * 3), N0 = new Float32Array(n * 3), bones = new Uint16Array(n * 4), parts = new Float32Array(n * 4);
  src.forEach(([g, i], v) => { const a = g.attributes, y = a.position.getY(i), sleeve = y > yHip && y <= yNeck + 0.06 ? arm(a.position.getX(i)) : -1, host = sleeve >= 0 ? sleeve : y > yNeck ? HEAD : y > yHip ? CHEST : HIPS; for (let c = 0; c < 3; c++) { P0[v * 3 + c] = a.position.getComponent(i, c); N0[v * 3 + c] = a.normal.getComponent(i, c); } for (let c = 0; c < 4; c++) { const b = a.skinIndex.getComponent(i, c); parts[v * 4 + c] = a.skinWeight.getComponent(i, c); bones[v * 4 + c] = b < own ? b : host; } });
  // where the mouth is: the points that a wide open mouth moves most
  const face = src.find(([g]) => g.morphAttributes?.position?.length)?.[0]; if (!face) throw new Error('the students of the engine have no shapes of the face');
  const names = face.userData.morphs, shapeOf = (k) => face.morphAttributes.position[names.indexOf(k)], mouth = V(), M0 = new Float32Array(n * 3).fill(9); { let sum = 0; const D = shapeOf('MTH_A'), p = face.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.hypot(D.getX(i), D.getY(i), D.getZ(i)); if (k < 0.004) continue; mouth.add(V(0, p.getY(i), p.getZ(i)).multiplyScalar(k)); sum += k; } mouth.multiplyScalar(1 / Math.max(sum, 1e-6)); mouth.y += 0.004; }
  src.forEach(([g], v) => { if (g !== face) return; M0[v * 3] = P0[v * 3]; M0[v * 3 + 1] = P0[v * 3 + 1] - mouth.y; M0[v * 3 + 2] = P0[v * 3 + 2] - mouth.z; });
  body.place({}); body.solve(0, { pose: 'dkEat', fall: EAT.mouth }); root.updateMatrixWorld(true); LIPS.p = mouth.clone().sub(rig.V('head')).applyMatrix4(rig.bone.head.matrixWorld);
  const cyc = 2 * body.b.leg * lerp(0.62, 0.80, clamp((1.15 - 0.6) / 1.2)); let row = 0;
  for (const [name, [fn, frames, round, looks, secs = 2]] of Object.entries(ACTS)) {
    at[name] = [row, frames, round]; held[name] = []; const add = new Float32Array(n * 3); for (const [k, f] of Object.entries(looks)) { const D = shapeOf(k); if (D) src.forEach(([g, i], v) => { if (g === face) for (let c = 0; c < 3; c++) add[v * 3 + c] += f * D.getComponent(i, c); }); }
    for (let f = 0; f < frames; f++, row++) {
      const k = round ? f / frames : f / (frames - 1); body.place({}); body.solve(k * secs, fn(k, cyc)); root.updateMatrixWorld(true); rig.skeleton.update(); const K = rig.skeleton.boneMatrices;
      for (let v = 0; v < n; v++) {
        const x = P0[v * 3] + add[v * 3], y = P0[v * 3 + 1] + add[v * 3 + 1], z = P0[v * 3 + 2] + add[v * 3 + 2], u = N0[v * 3], w1 = N0[v * 3 + 1], q1 = N0[v * 3 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
        for (let c = 0; c < 4; c++) { const w0 = parts[v * 4 + c]; if (!w0) continue; const b = bones[v * 4 + c] * 16; px += w0 * (K[b] * x + K[b + 4] * y + K[b + 8] * z + K[b + 12]); py += w0 * (K[b + 1] * x + K[b + 5] * y + K[b + 9] * z + K[b + 13]); pz += w0 * (K[b + 2] * x + K[b + 6] * y + K[b + 10] * z + K[b + 14]); nx += w0 * (K[b] * u + K[b + 4] * w1 + K[b + 8] * q1); ny += w0 * (K[b + 1] * u + K[b + 5] * w1 + K[b + 9] * q1); nz += w0 * (K[b + 2] * u + K[b + 6] * w1 + K[b + 10] * q1); }
        const o = (row * n + v) * 4, l = Math.hypot(nx, ny, nz) || 1; A[o] = px; A[o + 1] = py; A[o + 2] = pz; B[o] = nx / l; B[o + 1] = ny / l; B[o + 2] = nz / l;
      }
      held[name].push(rig.bone.handR.matrixWorld.clone());
    }
  }
  const tex = (a) => { const t = new THREE.DataTexture(a, n, rows, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  // the side of every point below the hips: 1 left leg, -1 right leg, 0 neither. The engine joins the inner edges of two shoes; those triangles would stretch from foot to foot
  const legs = Int8Array.from({ length: n }, (_, v) => { let s = 0; for (let c = 0; c < 4; c++) { const name = rig.order[bones[v * 4 + c]]; if (/^(upperLeg|lowerLeg|foot|toeBase)[LR]$/.test(name)) s += parts[v * 4 + c] * (name.endsWith('L') ? 1 : -1); } return s > 0.3 ? 1 : s < -0.3 ? -1 : 0; }), apart = (idx) => { const out = []; for (let q = 0; q < idx.length; q += 3) { const t = [idx[q], idx[q + 1], idx[q + 2]]; if (t.some((v) => legs[v] > 0) && t.some((v) => legs[v] < 0) && P0[t[0] * 3 + 1] < yHip * 0.72) continue; out.push(...t); } return out; };
  const thin = (head, body, eyes) => apart(coarse(part0.low, P0, N0, yNeck, head, body, eyes, legs)), grades = [apart(part0.low.idx), thin(0.019, 0.060, 0.010), thin(0.038, 0.110, 0.015), thin(0.052, 0.135, 0.022)], shade = thin(0.10, 0.17, 0.4), blur = grades[3];
  return { ...part0, at, pos: tex(A), nor: tex(B), held, cyc, M0, grades, shade, blur, palm: rig.V('middle1R').sub(rig.V('handR')) };
}
// Fewer triangles for people far away: points of one small cube become one point. Only the list of triangles changes, so all grades share the baked motion.
// head, body, eyes: the size of the cube in metres above the neck, below it and for the drawn parts of the face. The point nearest to the middle of its cube stays
function coarse(low, P, N, neck, head, body, eyes, legs) {
  const n = low.src.length, cubes = new Map(), to = new Uint32Array(n);
  for (let v = 0; v < n; v++) { const slot = low.info[v * 4], tone = low.info[v * 4 + 2], y = P[v * 3 + 1], up = y > neck, s = tone > 1.5 ? eyes : up ? head * (slot === 1 ? 1.7 : 1) : body, key = [slot, tone, up, Math.round(P[v * 3] / s), Math.round(y / s), Math.round(P[v * 3 + 2] / s), N[v * 3 + 2] > 0 ? 1 : 0, y < neck * 0.56 ? legs[v] : 0].join(); /* the two legs never share a point */ if (!cubes.has(key)) cubes.set(key, []); cubes.get(key).push(v); }
  for (const list of cubes.values()) { const m = [0, 1, 2].map((c) => list.reduce((q, v) => q + P[v * 3 + c], 0) / list.length), far = (v) => Math.hypot(P[v * 3] - m[0], P[v * 3 + 1] - m[1], P[v * 3 + 2] - m[2]), hair = low.info[list[0] * 4] === 1, score = (v) => far(v) + (hair ? 0.7 * Math.hypot(P[v * 3], P[v * 3 + 1] - neck - 0.13, P[v * 3 + 2]) : 0), best = list.reduce((p, v) => (score(v) < score(p) ? v : p), list[0]); for (const v of list) to[v] = best; }
  const out = [], seen = new Set(); for (let q = 0; q < low.idx.length; q += 3) { const a = to[low.idx[q]], b = to[low.idx[q + 1]], c = to[low.idx[q + 2]]; if (a === b || b === c || a === c) continue; const key = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(key)) continue; seen.add(key); out.push(a, b, c); } return out;
}

const swap = (code, a, b) => { if (!code.includes(a)) throw new Error('the crowd of the engine has changed: ' + a.slice(0, 60)); return code.replace(a, b); };
const FACE = `if (vTone > 0.5 && vTone < 1.5 && vLive.y > 0.01 && vM.z > -0.03) { float o = min(vLive.y, 1.0), j = clamp(vLive.y - 1.0, 0.0, 1.0); vec2 q = vec2(abs(vM.x), vM.y + 0.004*o + 0.004*j); float w = mix(0.0125, 0.0235, j), h = o*mix(0.0135, 0.0160, j), up = mix(1.0, 0.36, j); float d = length(q/vec2(w, max(0.0012, q.y > 0.0 ? h*up : h))); vec3 inside = mix(vec3(0.17, 0.030, 0.035), vec3(0.62, 0.20, 0.20), smoothstep(-0.2, -1.0, q.y/max(h, 0.001))*0.7); inside = mix(inside, vec3(0.92), j*smoothstep(-0.05, 0.10, q.y/max(h, 0.001))); c = mix(c, vec3(0.16, 0.05, 0.04), smoothstep(1.28, 1.08, d)); c = mix(c, inside, smoothstep(1.06, 0.90, d)); }
  { float grey = dot(c, vec3(0.30, 0.55, 0.15)); c = mix(vec3(grey)*uGrey + 0.012, c, clamp(vLive.x, 0.0, 1.0)); }
  vec3 N = normalize(vN)`;

let ready;
export class Cohort extends Crowd {
  constructor(parts, spots, { shadow = false, seed = 7 } = {}) {
    // one entry for every model and grade: they share all textures, only the triangles differ
    const all = [0, 1, 2, 3].flatMap((g) => parts.map((p) => ({ ...p, low: { ...p.low, idx: p.grades[g] }, grade: g }))); super(all, spots.length, { spots: spots.map((s, i) => ({ ...s, id: i, model: (s.model ?? (i * 7 + (i >> 2)) % 4) % 4 + 4 * (s.near ?? 2), do: 'stand' })), shadow, seed });
    this.grey = { value: new THREE.Color(0.86, 0.95, 1.10) };
    for (const set of this.sets) {
      const { mesh, mine, p } = set, g = mesh.geometry, m = mesh.material; set.live = new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 2), 2); g.setAttribute('live', set.live); g.setAttribute('aM', new THREE.Float32BufferAttribute(p.M0, 3)); m.uniforms.uGrey = this.grey;
      m.vertexShader = swap(swap(m.vertexShader, 'attribute vec4 info, beat;', 'attribute vec4 info, beat; attribute vec2 live; attribute vec3 aM; varying vec2 vLive; varying vec3 vM;'), 'int id = gl_VertexID;', 'int id = gl_VertexID; vLive = live; vM = aM;'); m.fragmentShader = swap(swap(m.fragmentShader, 'uniform vec3 uShade;', 'uniform vec3 uShade, uGrey; varying vec2 vLive; varying vec3 vM;'), 'vec3 N = normalize(vN)', FACE); m.needsUpdate = true;
      const full = p.low.idx.length,  cut = p.shade.length; const mid = p.grade < 2 ? p.grades[2] : []; g.setIndex(p.low.idx.concat(p.shade, p.blur, mid)); set.range = (simple) => (simple === 'mid' ? (mid.length ? g.setDrawRange(full + cut + p.blur.length, mid.length) : g.setDrawRange(0, full)) : simple && p.blur.length < full ? g.setDrawRange(full + cut, p.blur.length) : g.setDrawRange(0, full)); set.range(false); if (shadow) { mesh.onBeforeShadow = () => g.setDrawRange(full, p.grade > 2 ? 0 : cut); mesh.onAfterShadow = () => set.range(this.simple); }
    }
    this.hands = this.list.map(() => new THREE.Matrix4());
  }
  at(t, fn = () => ({}), { alpha = 1, lit = 1.08, blobs = 1, simple = false } = {}) { // simple: very few triangles, for a crowd that is out of focus; 'mid': nobody nearer than grade 2
    this.root.visible = true; this.simple = simple; this.sets.forEach((s) => s.range(simple)); const q = new THREE.Quaternion(), S = V(), P = V(); this.blobs.material.uniforms.k.value = alpha * blobs; this.blobs.visible = blobs > 0;
    const place = (p, [name, k = 0]) => { const [row, frames, round] = p.at[name]; if (round) { const f = ((k % 1) + 1) % 1 * frames, i = Math.floor(f) % frames; return [row + i, row + (i + 1) % frames, f - Math.floor(f), name, i]; } const f = (k % 2 + 2) % 2, e = (f < 1 ? f : 2 - f) * (frames - 1), i = Math.min(frames - 2, Math.floor(e)); return [row + i, row + i + 1, e - i, name, i]; };
    this.now = this.sets.map(({ mine, p, u }) => {
      u.uAlpha.value = alpha; u.uLit.value = lit; const all = [];
      for (const s of mine) {
        const o = fn(s, s.id) || {}; if (o.hide) continue; const x = o.x ?? s.x, y = o.y ?? s.y ?? 0, z = o.z ?? s.z, yaw = o.yaw ?? s.yaw, k = o.tall ?? s.tall, A = place(p, o.act || s.act || ['still', t / 3]), mix = o.to ? clamp(o.mix ?? 0) : 0; let row0 = A[0], row1 = A[1], f = A[2];
        if (mix > 0) { const B = place(p, o.to); row0 = f > 0.5 ? A[1] : A[0]; row1 = B[2] > 0.5 ? B[1] : B[0]; f = mix; if (mix >= 1) [row0, row1, f] = B; }
        const body = new THREE.Matrix4().compose(P.set(x, y, z), q.setFromAxisAngle(UP, yaw), S.set(k, k, k)), h = p.held[A[3]]; this.hands[s.id].copy(body).multiply(h[A[2] > 0.5 ? (A[4] + 1) % h.length : A[4]]); s.palm = p.palm; all.push({ x, y, z, k, yaw, body, beat: [row0, row1, f, o.turn ?? 0], live: [o.life ?? 0, o.mouth ?? 0] });
      } return all;
    });
    return this.write(() => true);
  }
  // Only the people that this camera can see (and those close to it, for their shadows). After at() and after F.cam()
  cull(camera) { camera.updateMatrixWorld(); const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert())), ball = new THREE.Sphere(V(), 1.35), eye = camera.position; return this.write((o) => { ball.center.set(o.x, o.y + 0.85, o.z); return Math.hypot(o.x - eye.x, o.z - eye.z) < 1.6 || F.intersectsSphere(ball); }); }
  write(seen) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = V(), P = V(); let b = 0;
    this.sets.forEach(({ mesh, beat, live }, n) => { let i = 0; for (const o of this.now[n]) { if (!seen(o)) continue; mesh.setMatrixAt(i, o.body); beat.setXYZW(i, ...o.beat); live.setXY(i, ...o.live); i++; this.blobs.setMatrixAt(b++, M.compose(P.set(o.x, o.y + 0.006, o.z), q.setFromAxisAngle(UP, o.yaw), S.set(0.62 * o.k, 1, 0.62 * o.k))); } mesh.count = i; mesh.visible = i > 0; mesh.instanceMatrix.needsUpdate = beat.needsUpdate = live.needsUpdate = true; });
    this.blobs.count = b; this.blobs.instanceMatrix.needsUpdate = true; return this;
  }
  held(i) { return this.hands[i]; }
}
export async function cohort(F, spots, o = {}) { ready ||= crowd(F, 1).then((c) => Promise.all(c.parts.map((part, i) => bake(part, RIGS[i])))); return new Cohort(await ready, spots, o); }
export const STEP = 1.32; // metres of one full cycle of the march (two steps), the same for everybody

// Spoons in the right hands of a cohort that eats. k: the place in the cycle of `eat`; on its way up the spoon carries yellow water
export function spoons(c) {
  const n = c.list.length, pts = [[0, 0], [0.011, 0.001], [0.0165, 0.005], [0.018, 0.009]].map(([a, b]) => new THREE.Vector2(a, b)), bowl = new THREE.LatheGeometry(pts, 14).scale(1, 1, 1.45), shaft = new THREE.CylinderGeometry(0.0022, 0.0034, 0.115, 6).rotateX(PI / 2).translate(0, 0.011, -0.078);
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe6ec', metalness: 0.75, roughness: 0.22, side: THREE.DoubleSide, emissive: '#39424a', emissiveIntensity: 0.3 }), make = (g, m) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = false; return o; }, a = make(bowl, steel), b = make(shaft, steel), dal = make(new THREE.CircleGeometry(0.0155, 14).rotateX(-PI / 2).scale(1, 1, 1.45).translate(0, 0.0072, 0), new THREE.MeshStandardMaterial({ color: '#f0b423', roughness: 0.12, emissive: '#8a5a06', emissiveIntensity: 0.35 })), root = new THREE.Group(); root.add(a, b, dal); root.visible = false;
  // the spoon stands level in the world: only the place and the way of the hand are taken from the bones
  const M = new THREE.Matrix4(), P = V(), Z = V(), X = V(), S = V(1, 1, 1), q = new THREE.Quaternion(), basis = new THREE.Matrix4();
  return { root, at(k, hidden = () => false) { root.visible = true; const full = ss(0.10, 0.14, k) * (1 - ss(EAT.mouth, EAT.mouth + 0.02, k)); c.list.forEach((s, i) => { const h = c.held(s.id); P.copy(s.palm).applyMatrix4(h); Z.set(-1, 0, 0).transformDirection(h).setY(0).normalize(); P.addScaledVector(Z, 0.105).add(X.set(0, 0.012, 0)); X.crossVectors(UP, Z).normalize(); q.setFromRotationMatrix(basis.makeBasis(X, UP, Z)); const size = hidden(s) ? 1e-4 : 1; M.compose(P, q, S.setScalar(size)); a.setMatrixAt(i, M); b.setMatrixAt(i, M); M.compose(P, q, S.setScalar(size * Math.max(1e-3, full))); dal.setMatrixAt(i, M); }); for (const o of [a, b, dal]) o.instanceMatrix.needsUpdate = true; return this; } };
}
export { smooth };
