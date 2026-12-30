// Daksha as an emerald parrot, and the same bird in crystal. One body, two sets of colours.
import * as THREE from 'three';
import { V, rng, lerp, clamp, ss, smooth, noise } from '/lib.js';
import { Feathers, birdUniforms, SKIN } from './beings-feather.js';
import { NECK, HEAD, CORE, skinGeometry, rows, onBody, normalAt, towards } from './beings-birdshape.js';
import { Wing, Tail } from './beings-birdwing.js';
import { Eye, beak, feet, eyeFrame, EYE_R } from './beings-birdhead.js';
import { halo } from './beings-kit.js';
import { REST, ACTS, blendPose, speaking, jerk, blinking } from './beings-birdacts.js';

const EMERALD = {
  back: '#0b7a4c', back2: '#0a8f78', chest: '#10ad68', belly: '#5fd06a', lime: '#6bdc74', crown: '#0b9d62', face: '#a8f07c', blush: '#ff9a7a', ring: '#7a3fe0', ring2: '#ffc24a', edge: '#7af08e', gold: '#ffd766', down: '#0b5a3a',
  prim: '#1454c8', prim2: '#5a2fd0', primEdge: '#3fe0d0', sec: '#0b8a5c', secEdge: '#58f0a8', cov1: '#0f9a5a', cov1b: '#6fe08a', cov2: '#17b064', cov2b: '#8fe87a', cov3: '#25c26c', cov3b: '#b8ec78', under: '#4fd08a', underB: '#ffe48a', tail: '#0c8f6a', tail2: '#4a3fd8', tailEdge: '#ffd766', crest: '#1fb870', crest2: '#a45cff',
  iris: ['#6b2203', '#f08a12', '#ffe27a'], ink: '#1a0f22', lid: '#7fdc8c', lidShade: '#1d9a5e', beak: ['#ffb84a', '#ff8248', '#f0503f', '#b82a3c'], beakLit: '#ffe2a0', beakLow: ['#f0803f', '#c83c3c', '#8f2436'], cere: '#ffd0a8', foot: '#d98a78', nail: '#4a2f3a', glow: '#6dffb0', bib: '#d9e04a', flank: '#0a9aa0',
};
const CRYSTAL = {
  ...EMERALD, back: '#0c8f92', back2: '#0b6f8a', chest: '#38d8cc', belly: '#a8f4e4', lime: '#fff0b0', crown: '#16b0ae', face: '#ffe9a0', blush: '#ffc060', ring: '#ffb83a', ring2: '#fff0b8', edge: '#ffe08a', gold: '#ffd766', down: '#0a5a66',
  prim: '#0a86a0', prim2: '#e0a030', primEdge: '#ffe9a0', sec: '#12a8a8', secEdge: '#ffe08a', cov1: '#15a8a4', cov1b: '#ffd766', cov2: '#2cc8be', cov2b: '#fff0b0', cov3: '#4adccc', cov3b: '#ffe08a', under: '#7ae8dc', underB: '#ffe9a0', tail: '#0f9aa0', tail2: '#e0a030', tailEdge: '#fff0b0', crest: '#30d0c4', crest2: '#ffd060',
  iris: ['#a04a00', '#ffb020', '#fff4b0'], ink: '#0a3038', lid: '#3cc4ba', lidShade: '#137a80', beak: ['#fff0b8', '#ffd060', '#f0a030', '#c87820'], beakLit: '#ffffff', beakLow: ['#ffd060', '#e0a030', '#b06a18'], cere: '#fff4d0', foot: '#e8b850', nail: '#8a5a1a', glow: '#8affea', bib: '#ffd060', flank: '#0a7fa0',
};
const c3 = (c) => new THREE.Color(c), blend = (a, b, k) => a.clone().lerp(b, clamp(k));
const flat = (p, y = 0) => V(Math.abs(p.x), p.y - y, p.z);

const palette = (C) => Object.fromEntries(Object.entries(C).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, c3(v)]));
function tint(K, p, seed = 0.5) { // which colour lies where: [feather, its rim]
  const front = ss(-1.2, 3.2, p.z), isHead = ss(8.2, 9.8, p.y), low = ss(6.6, 2.6, p.y), side = Math.abs(p.x), turn = p.y + p.z * 0.16 - 8.15 - 0.25 * seed, band = (d, w) => Math.exp(-(((turn + d) / w) ** 2));
  const body = blend(blend(K.back, K.back2, ss(6.5, 2.5, p.y)), blend(K.chest, K.belly, low), ss(-0.6, 2.2, p.z - side * 0.25)), bib = Math.exp(-((p.x / 1.7) ** 2) - ((p.y - 6.5) / 1.9) ** 2) * ss(1.2, 2.8, p.z), flank = ss(1.5, 3.1, side) * ss(8, 6, p.y) * ss(-1.5, 1, p.z), head = blend(blend(K.crown, K.back, ss(1.5, -2.5, p.z)), K.lime, ss(3.4, 5.0, p.z) * 0.6 + ss(10.4, 8.8, p.y) * front * 0.3);
  const cheek = Math.exp(-((flat(p).distanceTo(V(3.1, 9.75, 2.7)) / 1.15) ** 2)), nose = ss(1.9, 0.9, p.distanceTo(V(0, 11.3, 4.4))), ring = band(0, 0.34) * ss(2.6, 0.4, p.z), under = band(0.75, 0.34) * ss(3.0, 0.4, p.z);
  const a = blend(blend(blend(blend(blend(blend(blend(body, K.flank, flank * 0.6), K.bib, bib * 0.8), head, isHead), K.face, nose), K.blush, cheek * 0.95), K.ring, ring), K.ring2, under * 0.85), b = blend(blend(blend(K.edge, K.gold, 0.1 + 0.35 * front * (0.3 + low * 0.7) + 0.6 * bib), K.blush, cheek * 0.6), K.ring, ring * 0.6);
  return [a.multiplyScalar(0.86 + 0.28 * seed), b, isHead, front];
}
function plumage(C) {
  const K = palette(C), eyes = [1, -1].map((s) => eyeFrame(s).at), inBeak = (p) => p.z > 3 && (p.x / 0.98) ** 2 + ((p.y - 10.6) / 0.66) ** 2 < 1;
  const tuft = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, d = V(Math.sin(a) * 0.86, Math.cos(a) * 0.64, 0), p = towards(V(d.x, 10.62 + d.y, 4.5)), n = normalAt(p), t = d.setZ(-0.15).normalize(); t.addScaledVector(n, -t.dot(n)).normalize(); return { p, t, n, len: 0.72, wide: 0.3, bend: 0.2, seed: (i * 0.37) % 1, head: 1, k: 0 }; });
  for (const [k, n] of [[1.35, 13], [1.75, 13], [2.2, 11]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1, d = V(Math.sin(a) * 0.86 * k, Math.cos(a) * 0.64 * k + (k - 1) * 0.35, 0), p = towards(V(d.x, 10.62 + d.y, 4.5)); if (eyes.some((e) => p.distanceTo(e) < EYE_R * 0.98)) continue; const m = normalAt(p), t = V(Math.sin(a) * 0.55, 1, -0.2).normalize(); t.addScaledVector(m, -t.dot(m)).normalize(); tuft.push({ p, t, n: m, len: 0.8, wide: 0.33, bend: 0.2, seed: (i * 0.37 + k) % 1, head: 1, k: 0 }); } // the brow, where two fields of feathers part
  const list = rows((p) => eyes.some((e) => p.distanceTo(e) < EYE_R * 0.92) || inBeak(p) || (p.y < 1.25 && Math.abs(p.z) < 1.6)).concat(tuft); for (const f of list) { const [a, b, isHead, front] = tint(K, f.p, f.seed); f.a = a; f.b = b; f.soft = lerp(0.9, 0.45, isHead); f.lift = (0.1 + 0.05 * f.seed) * (isHead > 0.6 && front > 0.5 ? 0.7 : 1); } return list;
}
function skinMesh(C, U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), g = skinGeometry(), K = palette(C), pos = g.attributes.position, c = []; for (let i = 0; i < pos.count; i++) { const [a, , isHead] = tint(K, V().fromBufferAttribute(pos, i)); a.multiplyScalar(lerp(0.35, 1.3, isHead)); c.push(a.r, a.g, a.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const put = (s, normal) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHead;\n' + SKIN); if (normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 fP = position, objectNormal = normal; skin(fP, objectNormal, aHead);').replace('#include <begin_vertex>', 'vec3 transformed = fP;'); else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position, fN = normal; skin(transformed, fN, aHead);'); };
  m.onBeforeCompile = (s) => put(s, true); m.customProgramCacheKey = () => 'birdskin'; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => put(s, false); d.customProgramCacheKey = () => 'birdskindepth';
  const o = new THREE.Mesh(g, m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}
const asPoint = (l) => (!l ? null : typeof l === 'function' ? asPoint(l()) : l.isVector3 ? l : Array.isArray(l) ? V(...l) : l.isObject3D ? l.getWorldPosition(V()) : l.eye ? asPoint(l.eye) : l.head ? asPoint(l.head) : null);
const mixQ = (a, b, k) => a.clone().slerp(b, k), eul = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));

class Bird {
  constructor(C, crystal) {
    const U = this.U = birdUniforms(); U.uNeck.value.copy(NECK); U.uGlowC.value.set(C.glow); U.uCrystal.value = crystal ? 1 : 0; this.crystal = crystal;
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.body = new THREE.Group(); this.head = new THREE.Group(); this.root.add(this.tilt); this.tilt.scale.setScalar(0.01);
    this.feet = feet(C); this.tilt.add(this.body, this.feet.g); const coat = new Feathers(plumage(C), U, { nx: 2, ny: 4 }); this.body.add(skinMesh(C, U), coat.mesh, this.head); this.count = coat.mesh.geometry.instanceCount;
    this.wings = [1, -1].map((s) => new Wing(s, U, C)); this.tail = new Tail(U, C); this.body.add(this.tail.mesh, ...this.wings.map((w) => w.mesh));
    this.eyes = [1, -1].map((s) => new Eye(s, C)); this.beak = beak(C); this.head.add(this.beak.g, ...this.eyes.map((e) => e.g)); if (crystal) this.head.traverse((o) => { if (o.material?.clearcoat) { o.material.emissive.set('#ffb040'); o.material.emissiveIntensity = 0.35; } });
    this.crest = this.plume(C, U); this.body.add(this.crest.mesh); this.halo = halo(C.glow, 1.2); this.body.add(this.halo);
    this.drops = [0, 1, 2, 3].map(() => { const g = new THREE.SphereGeometry(0.3, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { p.setX(i, p.getX(i) * (1 - y / 0.42)); p.setZ(i, p.getZ(i) * (1 - y / 0.42)); p.setY(i, y * 1.7); } } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b8ffe0', emissive: '#8dffc0', emissiveIntensity: 1.5, roughness: 0.05, transparent: true, opacity: 0.92 })); this.tilt.add(m); return m; });
    this.eye = V(); this.perch = V(); this.chest = V(); this.beakTip = V();
  }
  plume(C, U) { // three rows of crown feathers, the middle ones longest
    const r = rng(8), list = []; for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) { const x = i / 2 + (r() - 0.5) * 0.16; list.push({ x, row, len: ([3.0, 3.9, 3.4][row] - Math.abs(x) * 1.1) * (0.94 + r() * 0.14), wide: 0.3, long: 1, seed: 0.35 + r() * 0.3, head: 1, soft: 0.25, a: c3(C.crest).lerp(c3(C.crest2), 0.15 + row * 0.28), b: c3(row === 1 ? C.gold : C.crest2), p: HEAD.clone().add(V(x * 0.72, 3.32 - row * 0.22 - Math.abs(x) * 0.18, 1.1 - row * 0.85)), t: V(0, 0, -1), n: V(0, 1, 0) }); }
    this.plumes = list; return new Feathers(list, U, { live: true, nx: 2, ny: 6, shadow: true });
  }
  crestAt(k) { this.plumes.forEach((f, i) => { const a = lerp(0.1, 1.2 - f.row * 0.24, k) - f.x * f.x * 0.08, d = V(f.x * (0.16 + 0.34 * k), Math.sin(a), -Math.cos(a)).normalize(), n = V(0, Math.cos(a), Math.sin(a)); n.addScaledVector(d, -n.dot(d)).normalize(); this.crest.put(i, { ...f, t: d, n, bend: lerp(0.05, -0.2, k), lift: 0 }); }); this.crest.moved(); }

  pose(t, o) { // the act, blended in from the last one, then single values given by the scene
    const { act = 'sit', since = 0, from = null, fromSince = 0, over = 0.32, mix = null } = o, age = Math.max(0, t - since), get = (n, a) => { if (!ACTS[n]) throw new Error('the bird has no act ' + n); return { ...REST, ...ACTS[n](t, a, o) }; };
    let P = get(o.pose || act, age); const k = mix ?? (from ? smooth(age / over) : 1); if (from && k < 1) P = blendPose(get(from, t - fromSince), P, k); for (const n of Object.keys(REST)) if (o[n] !== undefined) P[n] = o[n]; return P;
  }
  at(t, o = {}) {
    const U = this.U, P = this.pose(t, o), { x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0, scale = 1, glow = this.crystal ? 0.18 : 0, stars = 0.35, wind = 0.15, flat = false, grip = flat ? 0 : 1, radius = 0.7, seed = 0 } = o, place = asPoint(o.perch) || V(x, y, z);
    this.root.visible = true; this.root.position.copy(place); this.root.rotation.set(pitch, yaw, roll, 'YXZ'); this.root.scale.setScalar(scale);
    const breath = Math.sin(t * 2.1 * Math.max(0.6, P.breath)) * 0.5 + 0.5; U.uTime.value = t; U.uBreath.value = P.breath ? breath * 0.22 * Math.min(1.6, P.breath) : 0; U.uRuff.value = P.ruff; U.uWind.value = wind; U.uGlow.value = glow; U.uStars.value = stars;
    // body: turned around the hips, lowered into the legs
    const B = this.body, hip = V(0, 2.4, 0), q = eul(P.lean, P.turn, P.roll), squash = 1 - P.crouch * 0.045; B.quaternion.copy(q); B.scale.set(1 + P.crouch * 0.03, squash, 1 + P.crouch * 0.03); B.position.copy(hip).sub(hip.clone().multiply(B.scale).applyQuaternion(q)).add(V(P.side, P.rise - P.crouch * 0.55 - 0.5, P.fwd)); this.feet.g.position.set(0, P.rise, 0); this.feet.at({ grip: grip * (1 - P.tuck), tuck: P.tuck, radius });
    if (P.tuck > 0) { this.feet.g.quaternion.copy(eul(P.lean * P.tuck, 0, 0)); } else this.feet.g.quaternion.identity();
    // head: to the point it looks at, then what the act adds
    const life = P.life, target = asPoint(o.look); let ya = 0, pi = 0; this.root.updateMatrixWorld(true);
    if (target) { const d = B.worldToLocal(target.clone()).sub(HEAD); ya = Math.atan2(d.x, d.z); pi = -Math.atan2(d.y + 0.4, Math.hypot(d.x, d.z)); }
    const yaw1 = clamp(ya, -1.75, 1.75), pit1 = clamp(pi, -0.85, 0.85), small = target ? 0.3 : 1, hy = yaw1 * 0.94 + P.shake + jerk(t, 1 + seed) * 0.2 * life * small, hp = pit1 * 0.9 + P.nod + jerk(t, 4 + seed, 1.6) * 0.07 * life * small, hr = P.cock + jerk(t, 6 + seed, 1.9) * 0.07 * life;
    const hq = eul(0, hy, 0).multiply(eul(hp, 0, 0)).multiply(eul(0, 0, hr)), ho = V(Math.sin(hy) * 0.35, P.neck * 0.55 - Math.abs(hp) * 0.1, P.chin + Math.cos(hy) * 0.1); U.uHeadQ.value.set(hq.x, hq.y, hq.z, hq.w); U.uHeadO.value.copy(ho); this.head.quaternion.copy(hq); this.head.position.copy(NECK).add(ho);
    const talk = speaking(o.say, t), blink = P.blink ? 1 - (1 - blinking(t, seed)) * Math.min(1, P.blink + 0.3) : 1; this.beak.at(clamp(Math.max(P.beak, talk), 0, 1));
    this.eyes.forEach((e) => e.at({ t, open: P.eye * blink, low: lerp(P.low * 0.8, P.low, blink), bend: P.bend, tilt: P.tilt, pupil: P.pupil + 0.03 * jerk(t, 9, 0.8), gx: P.gx + (yaw1 - hy) * 0.5 + jerk(t, 2 + seed, 0.7) * 0.07 * life, gy: P.gy - (pit1 - hp + P.nod) * 0.3, stars: stars * 0.8 + glow * 0.4, wet: P.wet, shine: o.shine ?? 1.5, lit: 0.32 + glow * 0.5 }));
    this.wings.forEach((w, i) => { const L = i === 0; w.at({ open: L ? P.openL : P.openR, lift: L ? P.liftL : P.liftR, sweep: P.sweep, twist: P.twist, bend: P.air, droop: L ? P.droopL : P.droopR, out: L ? P.outL : P.outR, spread: P.spread }); });
    this.tail.at({ lift: P.tail + (flat ? 0.62 : 0), fan: P.fan, swing: 0.05 * noise(t * 0.8, 5), bend: P.tailBend }); this.crestAt(clamp(P.crest + 0.04 * noise(t * 3, 2)));
    this.halo.put(V(0, 8, 0), 34 + 16 * glow, 0.5 * Math.min(1.6, glow));
    this.root.updateMatrixWorld(true); this.eye.copy(this.head.localToWorld(V(0, 3.2, 3.2))); this.beakTip.copy(this.head.localToWorld(this.beak.tip.clone().sub(NECK))); this.chest.copy(B.localToWorld(V(0, 5.6, 0))); this.perch.copy(this.root.position);
    this.tears(t, P, o); return this;
  }
  tears(t, P) { // glowing tears run from the eyes over the cheek and fall
    this.drops.forEach((d, i) => {
      d.visible = P.tears > 0.02; if (!d.visible) return; const s = i % 2 ? -1 : 1, every = 1.9, x = ((t + i * 0.47) / every) % 1, e = this.eyes[i % 2].g, down = clamp(x / 0.55), fall = clamp((x - 0.55) / 0.3), p = V(0, -0.72 * EYE_R, 0.78 * EYE_R).lerp(V(s * -0.1, -2.1 * EYE_R, 0.35 * EYE_R), smooth(down)); e.updateMatrixWorld(); e.localToWorld(p); this.tilt.worldToLocal(p); p.y -= fall * fall * 9; d.position.copy(p); d.scale.setScalar(P.tears * smooth(x / 0.12) * (1 - ss(0.86, 0.98, x)) * (1 + 0.2 * down));
    });
  }
}
export const parrot = () => new Bird(EMERALD, false), crystalBird = () => new Bird(CRYSTAL, true);
export { ACTS };
