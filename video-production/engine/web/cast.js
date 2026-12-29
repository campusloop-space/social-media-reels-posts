// Characters: jointed students and the exam giants. Every pose is a pure function of its parameters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, lerp, clamp, mat, rbox, mesh, group, glow, softDot, canvasTex } from './lib.js';
import { studentFace, giantFace, label } from './faces.js';

const TAU = Math.PI * 2;
const DIM = { thigh: 0.4, shin: 0.38, foot: 0.12, upper: 0.28, fore: 0.26 };

// A tapered, bent hair lock.
function lock(p0, p1, p2, r0, flat = 0.65) {
  const c = new THREE.QuadraticBezierCurve3(p0, p1, p2), N = 7, M = 6, pos = [], idx = [], uv = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N, p = c.getPoint(k), t = c.getTangent(k), a = V(0, 0, 1).cross(t).normalize(), b = t.clone().cross(a), r = r0 * (1 - k ** 2.2) * (0.72 + 0.6 * Math.sin(k * Math.PI)) + 0.002;
    for (let j = 0; j < M; j++) { const q = j / M * TAU; pos.push(p.x + a.x * Math.cos(q) * r + b.x * Math.sin(q) * r * flat, p.y + a.y * Math.cos(q) * r + b.y * Math.sin(q) * r * flat, p.z + a.z * Math.cos(q) * r + b.z * Math.sin(q) * r * flat); uv.push(j / M, k); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const hairCache = new Map();
function hairGeo(style, seed = 1) {
  const key = style + seed; if (hairCache.has(key)) return hairCache.get(key);
  const r = rng(seed * 97 + 5), L = [], j = (a) => (r() - 0.5) * a;
  const cap = (h = 0.2, y = 0.5) => { const g = rbox(0.56, h, 0.54, 0.13, 3).clone(); g.translate(0, y, -0.015); return g; };
  const parts = [];
  if (style === 'aura') { // tall swept fringe
    parts.push(cap(0.24, 0.45));
    for (let i = 0; i < 15; i++) { const x = lerp(-0.25, 0.25, i / 14); L.push([V(x, 0.44, 0.24), V(x + 0.07 + j(0.04), 0.75 + j(0.05), 0.36), V(x + 0.24 + j(0.06), 0.6 + j(0.08), 0.12 + j(0.05)), 0.066]); }
    for (let i = 0; i < 12; i++) { const x = lerp(-0.24, 0.24, i / 11); L.push([V(x, 0.5, 0.06), V(x + 0.06, 0.8 + j(0.05), 0.04), V(x + 0.2 + j(0.06), 0.62, -0.2), 0.07]); }
    for (let i = 0; i < 5; i++) L.push([V(-0.23 + i * 0.05, 0.5, 0.25), V(-0.24 + i * 0.055, 0.48, 0.36), V(-0.25 + i * 0.07 + j(0.03), 0.335 + i * 0.018, 0.3), 0.043]);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) L.push([V(s * 0.25, 0.5, 0.18 - i * 0.07), V(s * 0.335, 0.42, 0.17 - i * 0.07), V(s * 0.285, 0.2 + j(0.06), 0.12 - i * 0.065), 0.055]);
    for (let i = 0; i < 12; i++) { const x = lerp(-0.25, 0.25, i / 11); L.push([V(x, 0.52, -0.2), V(x * 1.1, 0.46, -0.37), V(x * 0.95, 0.08 + j(0.08), -0.29), 0.07]); }
  } else if (style === 'curly') {
    parts.push(cap(0.2, 0.47));
    for (let i = 0; i < 90; i++) { const a = r() * TAU, e = r() * 1.35 - 0.1, R = 0.3, g = new THREE.IcosahedronGeometry(0.058 + r() * 0.035, 1); const x = Math.cos(a) * Math.cos(e) * R, z = Math.sin(a) * Math.cos(e) * R - 0.02, y = 0.42 + Math.sin(e) * 0.24; if (z > 0.18 && y < 0.5) continue; g.translate(x, y, z); parts.push(g); }
  } else if (style === 'long') {
    parts.push(cap(0.24, 0.45));
    for (let i = 0; i < 20; i++) { const a = lerp(-0.35, Math.PI + 0.35, i / 19), x = Math.cos(a) * 0.29, z = -Math.sin(a) * 0.29; L.push([V(x * 0.9, 0.5, z * 0.9), V(x * 1.18, 0.25, z * 1.18), V(x * 1.05 + j(0.05), -0.2 + j(0.08), z * 1.05 - 0.03), 0.075]); }
    for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4; L.push([V(0.02 * s, 0.54, 0.2), V(s * (0.12 + k * 0.05), 0.56, 0.33), V(s * (0.2 + k * 0.03), 0.3 - k * 0.03, 0.27), 0.052]); }
  } else if (style === 'bun') {
    parts.push(cap(0.24, 0.45)); const g = new THREE.IcosahedronGeometry(0.15, 2); g.translate(0, 0.66, -0.12); parts.push(g);
    for (let i = 0; i < 8; i++) { const x = lerp(-0.24, 0.24, i / 7); L.push([V(x, 0.42, 0.25), V(x, 0.62, 0.3), V(x * 0.4, 0.62, -0.08), 0.05]); }
  } else { // short
    parts.push(cap(0.2, 0.47));
    for (let i = 0; i < 34; i++) { const x = lerp(-0.24, 0.24, r()), z = lerp(-0.24, 0.25, r()); L.push([V(x, 0.5, z), V(x + j(0.08), 0.66, z + 0.05), V(x + j(0.16), 0.61 + j(0.06), z + 0.1 + j(0.06)), 0.052]); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) L.push([V(s * 0.25, 0.5, 0.12 - i * 0.08), V(s * 0.31, 0.42, 0.12 - i * 0.08), V(s * 0.28, 0.28, 0.1 - i * 0.08), 0.05]);
  }
  for (const [a, b, c, w] of L) parts.push(lock(a, b, c, w));
  const g = mergeGeometries(parts.map((p) => { const q = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));
  hairCache.set(key, g); return g;
}

// The jointed base shared by students and giants. Character faces +z.
export class Rig {
  constructor(D = DIM, stance = 0.15, shoulder = 0.37) {
    this.D = D; this.root = new THREE.Group(); this.body = group(this.root); this.torso = group(this.body); this.head = group(this.torso, 0, 0.66, 0);
    this.arm = {}; this.fore = {}; this.hand = {}; this.thigh = {}; this.shin = {}; this.foot = {};
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      this.arm[k] = group(this.torso, s * shoulder, 0.52, 0); this.fore[k] = group(this.arm[k], 0, -D.upper, 0); this.hand[k] = group(this.fore[k], 0, -D.fore, 0);
      this.thigh[k] = group(this.body, s * stance, 0, 0); this.shin[k] = group(this.thigh[k], 0, -D.thigh, 0); this.foot[k] = group(this.shin[k], 0, -D.shin, 0);
    }
  }
  // Angles are forward-positive radians; knee/elbow are bend amounts. The hips are placed so the lowest foot or knee touches the ground.
  pose(p) {
    const D = this.D, ext = (th, kn) => Math.max(D.thigh * Math.cos(th) + 0.1, D.thigh * Math.cos(th) + D.shin * Math.cos(th - kn) + D.foot);
    const hy = Math.max(ext(p.hipL || 0, p.kneeL || 0), ext(p.hipR || 0, p.kneeR || 0));
    this.body.position.set(p.swayX || 0, hy + (p.lift || 0), 0); this.body.rotation.set(0, p.hipTwist || 0, p.hipRoll || 0);
    this.torso.rotation.set(p.lean || 0, (p.twist || 0) - (p.hipTwist || 0), p.roll || 0); this.head.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0);
    for (const k of ['L', 'R']) {
      const s = k === 'L' ? 1 : -1, a = p['arm' + k] || [0, 0.1, 0];
      this.arm[k].rotation.set(-a[0], (a[2] || 0) * s, a[1] * s, 'YXZ'); this.fore[k].rotation.set(-(p['elbow' + k] || 0), 0, 0);
      const th = p['hip' + k] || 0, kn = p['knee' + k] || 0; this.thigh[k].rotation.set(-th, 0, (p.splay || 0) * s); this.shin[k].rotation.x = kn; this.foot[k].rotation.x = (p['toe' + k] ?? clamp(th - kn, -1.2, 0.5) * 0.85) ;
    }
    return this;
  }
}

// phase: 1 = two steps; the right foot plants at phase .25, the left at .75.
export function walkPose(phase, { A = 0.5, K = 0.95, swagger = 1 } = {}) {
  const leg = (p) => ({ h: A * Math.sin(TAU * p) + 0.04, k: K * Math.max(0, Math.cos(TAU * p)) ** 1.4 + 0.08 + 0.1 * Math.max(0, -Math.cos(TAU * p)) });
  const R = leg(phase), L = leg(phase + 0.5), sw = Math.sin(TAU * phase);
  return { hipR: R.h, kneeR: R.k, hipL: L.h, kneeL: L.k, hipTwist: -0.12 * sw * swagger, twist: 0.1 * sw * swagger, roll: 0.035 * Math.cos(TAU * phase) * swagger, lean: -0.05 * swagger, swayX: 0.02 * Math.cos(TAU * phase), armL: [-0.42 * sw * 0.8 * -1 + 0.02, 0.14], elbowL: 0.35, armR: [0.42 * sw * -0.8, 0.14], elbowR: 0.35 };
}
export const mix = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[n] ?? (Array.isArray(b[n]) ? [0, 0.1, 0] : 0), y = b[n] ?? (Array.isArray(a[n]) ? [0, 0.1, 0] : 0); o[n] = Array.isArray(x) ? [0, 1, 2].map((i) => lerp(x[i] || 0, y[i] || 0, k)) : lerp(x, y, k); } return o; };
export const POSE = {
  stand: { armL: [0.05, 0.12], armR: [0.05, 0.12], elbowL: 0.2, elbowR: 0.2, hipL: 0, hipR: 0, kneeL: 0.04, kneeR: 0.04 },
  kneelPanic: { hipL: 0.15, hipR: 0.15, kneeL: 1.75, kneeR: 1.75, toeL: 0.5, toeR: 0.5, lean: 0.62, headX: 0.35, armL: [2.35, 0.5, 0.2], armR: [2.35, 0.5, 0.2], elbowL: 2.0, elbowR: 2.0 },
  hugBook: { hipL: 0.1, hipR: 0.35, kneeL: 1.7, kneeR: 1.85, toeL: 0.5, toeR: 0.5, lean: 0.4, headX: 0.5, armL: [0.7, 0.1, -0.5], armR: [0.7, 0.1, -0.5], elbowL: 1.8, elbowR: 1.8 },
  giantKneel: { hipL: 1.35, kneeL: 1.5, hipR: -0.05, kneeR: 1.62, toeR: 0.5, lean: 0.32, headX: 0.2, armL: [0.55, 0.2, -0.2], elbowL: 0.7, armR: [0.25, 0.25], elbowR: 0.35 },
  giantBow: { hipL: 1.0, kneeL: 2.55, hipR: 1.0, kneeR: 2.55, toeL: 0.5, toeR: 0.5, lean: 1.3, headX: -1.25, armL: [1.05, 0.42, 0], elbowL: 1.0, armR: [1.05, 0.42, 0], elbowR: 1.0 },
  giantBeg: { hipL: 0.12, kneeL: 1.72, hipR: 0.12, kneeR: 1.72, toeL: 0.5, toeR: 0.5, lean: 0.36, headX: 0.12, armL: [1.0, -0.05, -0.55], elbowL: 1.35, armR: [1.0, -0.05, -0.55], elbowR: 1.35 },
};

export class Student extends Rig {
  constructor(o = {}) {
    super(); this.o = o;
    const skin = o.skin || '#c98a5e', top = o.top || '#4a2f8f', pants = o.pants || '#2a3350', shoes = o.shoes || '#f1eef6';
    const mSkin = mat(skin, { rough: 0.62, rimS: 0.3 }), mTop = mat(top, { rough: 0.92, normal: o.knit === false ? 'denim' : 'knit', ns: 0.9, rimS: o.rim ?? 0.4 }), mCuff = mat(new THREE.Color(top).multiplyScalar(0.7).getStyle(), { rough: 0.95, normal: 'knit', ns: 0.9 }), mPant = mat(pants, { rough: 0.9, normal: 'denim', ns: 0.7 }), mShoe = mat(shoes, { rough: 0.5, normal: 'leather', ns: 0.3 }), mSole = mat('#dcd6ea', { rough: 0.7 });
    mesh(rbox(0.46, 0.2, 0.32, 0.08), mPant, 0, 0.03, 0, this.body);
    mesh(rbox(0.62, 0.42, 0.36, 0.13), mTop, 0, 0.42, 0, this.torso); mesh(rbox(0.54, 0.36, 0.33, 0.11), mTop, 0, 0.2, 0, this.torso); mesh(rbox(0.56, 0.09, 0.35, 0.04), mCuff, 0, 0.05, 0, this.torso);
    if (o.kurta) mesh(rbox(0.57, 0.3, 0.42, 0.09), mTop, 0, -0.06, 0, this.torso);
    if (o.hoodie) {
      const hood = mesh(new THREE.TorusGeometry(0.2, 0.085, 10, 22), mTop, 0, 0.62, -0.04, this.torso); hood.rotation.x = Math.PI / 2 - 0.25; hood.scale.set(1.15, 1, 1);
      mesh(rbox(0.36, 0.2, 0.05, 0.05), mCuff, 0, 0.17, 0.165, this.torso);
    } else mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 18), mCuff, 0, 0.63, 0, this.torso).rotation.x = Math.PI / 2;
    if (o.logo) { this.logo = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshBasicMaterial({ map: o.logo, transparent: true, toneMapped: false, depthWrite: false })); this.logo.position.set(0.15, 0.43, 0.1885); this.torso.add(this.logo); }
    if (o.backLogo) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: o.backLogo, transparent: true, toneMapped: false, depthWrite: false })); m.position.set(0, 0.4, -0.188); m.rotation.y = Math.PI; this.torso.add(m); }
    if (o.lanyard) { for (const s of [-1, 1]) { const b = mesh(rbox(0.022, 0.36, 0.008, 0.003, 1), mat('#7C3AED'), s * 0.055, 0.45, 0.188, this.torso); b.rotation.z = s * -0.3; } mesh(rbox(0.12, 0.16, 0.014, 0.01, 1), mat('#f7f4ff', { rough: 0.35 }), 0, 0.23, 0.185, this.torso); }
    if (o.bag) { const m = mat(o.bag, { rough: 0.8, normal: 'denim' }); mesh(rbox(0.44, 0.5, 0.2, 0.09), m, 0, 0.36, -0.27, this.torso); mesh(rbox(0.32, 0.2, 0.08, 0.04), m, 0, 0.24, -0.38, this.torso); for (const s of [-1, 1]) mesh(rbox(0.07, 0.46, 0.03, 0.012, 1), m, s * 0.2, 0.42, 0.185, this.torso); }
    mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 12), mSkin, 0, 0, 0, this.head);
    this.faceMat = new THREE.MeshStandardMaterial({ roughness: 0.62, map: null }); const side = mSkin;
    this.skull = mesh(rbox(0.54, 0.52, 0.5, 0.15, 4), [side, side, side, side, this.faceMat, side], 0, 0.29, 0, this.head);
    for (const s of [-1, 1]) mesh(rbox(0.07, 0.13, 0.11, 0.035, 2), mSkin, s * 0.28, 0.26, 0, this.head);
    if (o.hair !== 'none') { const h = mesh(hairGeo(o.hair || 'short', o.seed || 1), mat(o.hairColor || '#1d1420', { rough: 0.42, normal: 'hair', ns: 0.5, rimS: 0.55, rimColor: '#9d86ff' }), 0, 0, 0, this.head); this.hair = h; }
    for (const k of ['L', 'R']) {
      mesh(rbox(0.19, 0.34, 0.2, 0.085), mTop, 0, -0.12, 0, this.arm[k]); mesh(rbox(0.165, 0.3, 0.175, 0.075), o.short ? mSkin : mTop, 0, -0.11, 0, this.fore[k]); if (!o.short) mesh(rbox(0.175, 0.065, 0.185, 0.03), mCuff, 0, -0.225, 0, this.fore[k]);
      mesh(rbox(0.125, 0.14, 0.13, 0.055), mSkin, 0, -0.05, 0.005, this.hand[k]);
      mesh(rbox(0.225, 0.46, 0.25, 0.09), mPant, 0, -0.17, 0, this.thigh[k]); mesh(rbox(0.2, 0.42, 0.225, 0.08), mPant, 0, -0.17, 0, this.shin[k]);
      mesh(rbox(0.215, 0.14, 0.36, 0.06), mShoe, 0, -0.035, 0.055, this.foot[k]); mesh(rbox(0.225, 0.045, 0.375, 0.02), mSole, 0, -0.1, 0.055, this.foot[k]); if (o.shoeStripe) mesh(rbox(0.222, 0.03, 0.16, 0.012), glow(o.shoeStripe, 1.0), 0, -0.03, 0.06, this.foot[k]);
    }
    this.face({});
  }
  face(f) { const t = studentFace({ skin: this.o.skin || '#c98a5e', glasses: !!this.o.glasses, lash: !!this.o.lash, stubble: !!this.o.stubble, bindi: !!this.o.bindi, tache: !!this.o.tache, iris: this.o.iris || '#5b3a2c', ...f }); if (this.faceMat.map !== t) { this.faceMat.map = t; this.faceMat.needsUpdate = true; } return this; }
}

// Cutting-chai glass that stays upright in the hand, with steam.
export class Chai {
  constructor(scene) {
    this.g = group(scene); const pts = [[0.034, 0], [0.036, 0.004], [0.04, 0.05], [0.049, 0.125], [0.052, 0.13]].map((p) => new THREE.Vector2(...p));
    const glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.38, metalness: 0, envMapIntensity: 1.6 }); mesh(new THREE.LatheGeometry(pts, 14), glass, 0, 0, 0, this.g).castShadow = false; glass.side = THREE.DoubleSide;
    mesh(new THREE.CylinderGeometry(0.046, 0.037, 0.098, 14), mat('#b5672c', { rough: 0.3, emissive: '#7a3a10', ei: 0.55, rimS: 0 }), 0, 0.055, 0, this.g);
    this.steam = Array.from({ length: 7 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, transparent: true, opacity: 0.2, depthWrite: false, color: '#dfe3ff' })); this.g.add(s); return s; });
  }
  attach(who, hand, t, scale = 1.25) {
    who.root.updateMatrixWorld(true); const p = who.hand[hand].localToWorld(V(0, -0.085, 0.075)); this.g.position.copy(p); this.g.position.y -= 0.02; this.g.scale.setScalar(scale);
    this.steam.forEach((s, i) => { const k = (t * 0.55 + i / 7) % 1; s.position.set(Math.sin(t * 2 + i * 1.7) * 0.03 * k, 0.13 + k * 0.32, 0.01); s.scale.setScalar(0.05 + k * 0.13); s.material.opacity = 0.3 * Math.sin(k * Math.PI); });
  }
}

// Neon hoop that hugs a rounded-box limb (outer edge follows the limb's corner radius).
const HOOPS = new Map();
function hoop(w, d, r, t) {
  const key = [w, d, r, t].join(); if (HOOPS.has(key)) return HOOPS.get(key); const path = (c, W, D, R) => { const x = W / 2, y = D / 2; c.moveTo(-x + R, -y); c.lineTo(x - R, -y); c.absarc(x - R, -y + R, R, -Math.PI / 2, 0); c.lineTo(x, y - R); c.absarc(x - R, y - R, R, 0, Math.PI / 2); c.lineTo(-x + R, y); c.absarc(-x + R, y - R, R, Math.PI / 2, Math.PI); c.lineTo(-x, -y + R); c.absarc(-x + R, -y + R, R, Math.PI, Math.PI * 1.5); };
  const sh = new THREE.Shape(); path(sh, w, d, r); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 5 }).rotateX(Math.PI / 2).translate(0, t / 2, 0); HOOPS.set(key, g); return g;
}
const HALO = new Map();
function clockHalo(R = 0.62) { // halo = an exam clock
  const key = R; if (HALO.has(key)) return HALO.get(key).clone(); const g = new THREE.Group(), m = glow('#ff9a2e', 2.2), hot = glow('#ffd27a', 2.4);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.014, 6, 56), m)); g.add(new THREE.Mesh(new THREE.TorusGeometry(R * 0.9, 0.005, 5, 48), m));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = new THREE.Mesh(rbox(0.018, i % 3 ? 0.07 : 0.14, 0.018, 0.004, 1), hot); b.position.set(Math.sin(a) * R, Math.cos(a) * R, 0); b.rotation.z = -a; g.add(b); }
  HALO.set(key, g); return g.clone();
}

// A colossal exam invigilator in a neon-seamed suit. Built at human scale, then scaled up.
export class Giant extends Rig {
  constructor({ text = 'END SEM', scale = 12.5, detail = true, hot = '#ff7a2a', cool = '#a04bff' } = {}) {
    super({ thigh: 0.42, shin: 0.4, foot: 0.13, upper: 0.32, fore: 0.32 }, 0.2, 0.56); this.root.scale.setScalar(scale); this.scale = scale;
    const suit = mat('#141030', { rough: 0.32, metal: 0.4, rimColor: '#7a3dff', rimS: 0.75, rimP: 2.6 }), suit2 = mat('#1c153f', { rough: 0.28, metal: 0.45, rimColor: '#8f4bff', rimS: 0.7, rimP: 2.6 }), skinM = mat('#2b1740', { rough: 0.45, rimColor: '#ff7a3a', rimS: 0.5, rimP: 2.6 }), H = glow(hot, 1.7), C = glow(cool, 1.35);
    const line = (parent, m, w, h, x, y, z, rz = 0) => { const o = new THREE.Mesh(rbox(w, h, 0.014, 0.004, 1), m); o.position.set(x, y, z); o.rotation.z = rz; parent.add(o); return o; };
    const band = (parent, m, w, d, y, t = 0.012, r = 0.1) => { const o = new THREE.Mesh(hoop(w, d, r, t), m); o.position.y = y; parent.add(o); return o; };
    mesh(rbox(0.66, 0.24, 0.42, 0.1), suit, 0, 0.04, 0, this.body);
    mesh(rbox(1.02, 0.44, 0.52, 0.18), suit, 0, 0.44, 0, this.torso); mesh(rbox(0.76, 0.42, 0.44, 0.14), suit2, 0, 0.18, 0, this.torso); mesh(rbox(0.86, 0.34, 0.5, 0.1), suit, 0, -0.12, 0, this.torso); // long coat skirt
    band(this.torso, H, 0.775, 0.455, 0.045, 0.018, 0.13); band(this.torso, C, 0.872, 0.512, -0.2, 0.009, 0.1);
    for (const s of [-1, 1]) { line(this.torso, H, 0.014, 0.44, s * 0.13, 0.44, 0.258, s * 0.32); line(this.torso, C, 0.01, 0.36, s * 0.34, 0.42, 0.26, s * 0.1); line(this.torso, C, 0.008, 0.34, s * 0.42, 0.42, 0.25, s * 0.06); line(this.torso, C, 0.008, 0.3, s * 0.27, 0.17, 0.222, s * -0.08); line(this.torso, C, 0.008, 0.28, s * 0.3, -0.13, 0.252); line(this.torso, H, 0.008, 0.28, s * 0.06, -0.13, 0.252); line(this.torso, C, 0.01, 0.4, s * 0.3, 0.42, -0.262, s * 0.12); }
    const tie = mesh(rbox(0.1, 0.42, 0.03, 0.012, 1), new THREE.MeshStandardMaterial({ color: '#30104a', emissive: '#ff4a1c', emissiveIntensity: 0.85, roughness: 0.4 }), 0, 0.4, 0.262, this.torso); this.tie = tie;
    const tx = label(text, '#ffc27a', 120, 512, 160); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.194), new THREE.MeshBasicMaterial({ map: tx, blending: THREE.AdditiveBlending, transparent: true, toneMapped: false, depthWrite: false })); tag.position.set(0, 0.16, 0.236); this.torso.add(tag); this.tag = tag;
    for (const s of [-1, 1]) { const p = mesh(rbox(0.36, 0.2, 0.46, 0.09), suit2, s * 0.53, 0.6, 0, this.torso); p.rotation.z = -s * 0.2; const e = band(p, H, 0.367, 0.467, -0.012, 0.01, 0.09); e.castShadow = false; }
    this.neck = mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.14, 12), skinM, 0, 0.02, 0, this.head);
    this.faceMat = rim(new THREE.MeshStandardMaterial({ color: '#2b1740', roughness: 0.42, emissive: '#ffffff', emissiveIntensity: 1.7 })); this.skull = mesh(rbox(0.52, 0.5, 0.48, 0.13, 4), [skinM, skinM, skinM, skinM, this.faceMat, skinM], 0, 0.33, 0, this.head);
    mesh(rbox(0.6, 0.17, 0.56, 0.08), suit, 0, 0.56, -0.02, this.head); // slicked professor hair
    if (detail) { const r = rng(4); const gs = []; for (let i = 0; i < 12; i++) { const x = lerp(-0.26, 0.26, i / 11); gs.push(lock(V(x, 0.58, 0.24), V(x * 1.05, 0.76 + r() * 0.06, 0.2), V(x * 1.1, 0.64, -0.3), 0.06).toNonIndexed()); } mesh(mergeGeometries(gs), suit2, 0, 0, 0, this.head); }
    for (const q of [-1, 1]) { const w = mesh(rbox(0.15, 0.045, 0.05, 0.02), suit2, q * 0.066, 0.238, 0.25, this.head); w.rotation.z = -q * 0.22; } // moustache
    this.halo = group(this.head, 0, 0.36, -0.36); this.halo.add(clockHalo(0.66)); this.hands = group(this.halo); const hm = glow('#ffcf7a', 2.2); for (const [w, h] of [[0.02, 0.44], [0.026, 0.3]]) { const b = new THREE.Mesh(rbox(w, h, 0.014, 0.004, 1), hm); b.geometry = b.geometry.clone().translate(0, h / 2, 0); this.hands.add(b); }
    for (const k of ['L', 'R']) {
      mesh(rbox(0.3, 0.42, 0.34, 0.12), suit, 0, -0.14, 0, this.arm[k]); mesh(rbox(0.27, 0.38, 0.3, 0.1), suit2, 0, -0.15, 0, this.fore[k]); for (let i = 0; i < 3; i++) band(this.fore[k], i ? C : H, 0.276, 0.306, -0.09 - i * 0.06, 0.008, 0.1); band(this.arm[k], C, 0.306, 0.346, -0.17, 0.008, 0.12);
      mesh(rbox(0.23, 0.2, 0.24, 0.07), skinM, 0, -0.09, 0, this.hand[k]); for (let i = 0; i < 4; i++) mesh(rbox(0.05, 0.13, 0.09, 0.022, 2), skinM, -0.085 + i * 0.057, -0.2, 0.05, this.hand[k]); mesh(rbox(0.06, 0.12, 0.07, 0.026, 2), skinM, (k === 'L' ? -1 : 1) * 0.125, -0.1, 0.08, this.hand[k]);
      mesh(rbox(0.36, 0.5, 0.4, 0.12), suit, 0, -0.18, 0, this.thigh[k]); mesh(rbox(0.32, 0.46, 0.36, 0.1), suit2, 0, -0.18, 0, this.shin[k]); for (let i = 0; i < 3; i++) band(this.shin[k], i === 2 ? H : C, 0.326, 0.366, -0.11 - i * 0.07, 0.008, 0.1);
      mesh(rbox(0.36, 0.17, 0.62, 0.07), suit, 0, -0.03, 0.11, this.foot[k]); const so = mesh(rbox(0.375, 0.04, 0.64, 0.016), H, 0, -0.098, 0.11, this.foot[k]); so.castShadow = false;
    }
    this.mood('stern');
  }
  mood(m) { const t = giantFace(m); if (this.faceMat.emissiveMap !== t) { this.faceMat.emissiveMap = t; this.faceMat.needsUpdate = true; } return this; }
  tick(t, speed = 1) { this.halo.rotation.z = Math.sin(t * 0.7) * 0.05; this.hands.children[0].rotation.z = -t * 1.6 * speed; this.hands.children[1].rotation.z = -t * 0.25 * speed - 1; }
}
import { rim } from './lib.js';
export { canvasTex };
