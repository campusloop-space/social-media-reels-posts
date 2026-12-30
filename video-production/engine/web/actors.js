// The story cast: presets, acting poses and faces. Every character is original to CampusLoop.
import * as THREE from 'three';
import { V, lerp, clamp, mat, rbox, mesh, group, glow, canvasTex, noise } from './lib.js';
import { Student, Rig, Giant, walkPose, mix, POSE } from './cast.js';

const S = Math.sin;
const SIT = { hipL: 1.5, hipR: 1.5, kneeL: 1.5, kneeR: 1.5, armL: [0.5, 0.12, -0.1], armR: [0.5, 0.12, -0.1], elbowL: 0.7, elbowR: 0.7 }, DESK = { ...SIT, armL: [0.95, 0.12, -0.35], armR: [0.95, 0.12, -0.35], elbowL: 0.75, elbowR: 0.75, lean: 0.08 };
const breathe = (t, p) => ({ ...p, lean: (p.lean || 0) + S(t * 2.1) * 0.014, armL: [p.armL[0] + S(t * 2.1) * 0.02, p.armL[1], p.armL[2] || 0], armR: [p.armR[0] - S(t * 2.1) * 0.02, p.armR[1], p.armR[2] || 0] });
const up = (p, legs) => (legs ? { ...SIT, ...p } : { ...POSE.stand, ...p });
// name: (t, seated) => pose. Upper-body poses also work while seated.
export const POSES = {
  stand: () => POSE.stand, sit: () => SIT, desk: () => DESK,
  write: (t) => ({ ...DESK, lean: 0.24, headX: 0.34, armR: [1.0 + S(t * 15) * 0.03, 0.1, -0.35 + S(t * 11) * 0.05], elbowR: 0.6 }),
  type: (t) => ({ ...DESK, armL: [0.98 + S(t * 19) * 0.05, 0.1, -0.2], armR: [0.98 - S(t * 21) * 0.05, 0.1, -0.2], headX: 0.12 }),
  phone: (t, s) => up({ armR: [0.8, 0.08, -0.38], elbowR: 1.42, armL: s ? [0.5, 0.12, -0.2] : [0.62, 0.1, -0.5], elbowL: s ? 0.8 : 1.35, headX: 0.24 + S(t * 1.3) * 0.02 }, s),
  think: (t, s) => up({ armR: [0.95, 0, -0.55], elbowR: 2.1, armL: [0.55, 0.08, -0.75], elbowL: 1.5, headZ: 0.1 + S(t) * 0.03, headX: -0.04 }, s),
  shock: (t, s) => up({ armL: [2.35, 0.55, 0.15], armR: [2.35, 0.55, 0.15], elbowL: 1.95, elbowR: 1.95, headX: -0.1, lean: -0.08 + S(t * 31) * 0.012 }, s),
  cheer: (t, s) => up({ armL: [2.85 + S(t * 9) * 0.14, 0.3], armR: [2.85 - S(t * 9) * 0.14, 0.3], elbowL: 0.25, elbowR: 0.25, headX: -0.2, lift: s ? 0 : Math.abs(S(t * 7)) * 0.16 }, s),
  palm: (t, s) => up({ armR: [1.38, 0, -0.5], elbowR: 2.12, headX: 0.36, headZ: S(t * 2.4) * 0.07 }, s),
  shrug: (t, s) => up({ armL: [0.55, 0.62, 0.5], armR: [0.55, 0.62, 0.5], elbowL: 1.5, elbowR: 1.5, headZ: 0.14, lift: 0.02 * S(t * 3) }, s),
  cross: (t, s) => up({ armL: [0.78, 0.02, -0.8], armR: [0.7, 0.02, -0.85], elbowL: 1.65, elbowR: 1.7, headX: -0.06, lean: -0.05 }, s),
  point: (t, s) => up({ armR: [1.5 + S(t * 8) * 0.04, 0.04], elbowR: 0.06, headX: 0 }, s),
  wave: (t, s) => up({ armR: [2.6, 0.5 + S(t * 10) * 0.24], elbowR: 0.5, headZ: 0.08 }, s),
  offer: (t, s) => up({ armR: [1.2, 0.05, -0.1], elbowR: 0.4, headX: 0.04 }, s),
  hold: (t, s) => up({ armL: [0.85, 0.04, -0.42], armR: [0.85, 0.04, -0.42], elbowL: 1.15, elbowR: 1.15, headX: 0.22 }, s),
  hug: (t, s) => up({ armL: [0.85, 0.02, -0.72], armR: [0.85, 0.02, -0.72], elbowL: 1.65, elbowR: 1.65, headX: 0.12 }, s),
  pray: (t, s) => up({ armL: [1.0, -0.02, -0.52], armR: [1.0, -0.02, -0.52], elbowL: 1.62, elbowR: 1.62, headX: 0.26 }, s),
  look: (t, s) => up({ headX: -0.42, lean: -0.08 }, s), down: (t, s) => up({ headX: 0.5, lean: 0.1 }, s),
  sip: (t, s) => up({ armR: [1.1, 0.03, -0.55], elbowR: 1.95 + S(t * 1.4) * 0.08, headX: -0.04 }, s),
  strong: (t, s) => up({ armL: [0.25, 0.62, 0.2], armR: [0.25, 0.62, 0.2], elbowL: 1.35, elbowR: 1.35, headX: -0.1, lean: -0.08 }, s),
  fist: (t, s) => up({ armR: [2.75, 0.12], elbowR: 0.25, headX: -0.14 }, s),
  six7: (t, s) => up({ armL: [0.95 + S(t * 9) * 0.38, 0.2, 0], armR: [0.95 - S(t * 9) * 0.38, 0.2, 0], elbowL: 0.75, elbowR: 0.75, headZ: S(t * 9) * 0.08 }, s), // weighing hands
  dance: (t) => ({ ...POSE.stand, armL: [1.4 + S(t * 8) * 0.9, 0.4], armR: [1.4 - S(t * 8) * 0.9, 0.4], elbowL: 1.2, elbowR: 1.2, roll: S(t * 8) * 0.12, hipL: 0.15 + 0.2 * S(t * 8), hipR: 0.15 - 0.2 * S(t * 8), kneeL: 0.4, kneeR: 0.4, headZ: -S(t * 8) * 0.14 }),
  walk: (t) => walkPose(t * 0.85, { A: 0.45, K: 0.9 }), sneak: (t) => ({ ...walkPose(t * 0.7, { A: 0.35, K: 1.2 }), lean: 0.4, headX: -0.25, armL: [0.9, 0.2, -0.2], armR: [0.9, 0.2, -0.2], elbowL: 1.5, elbowR: 1.5 }),
  run: (t) => ({ ...walkPose(t * 1.7, { A: 0.85, K: 1.5 }), lean: 0.26, elbowL: 1.5, elbowR: 1.5, headX: -0.12 }),
  floor: (t) => ({ hipL: 1.5, hipR: 1.5, kneeL: 2.35, kneeR: 2.35, splay: 0.62, lift: -0.2, armL: [0.55, 0.2, -0.2], armR: [0.55, 0.2, -0.2], elbowL: 0.8, elbowR: 0.8, lean: S(t * 1.8) * 0.012 }),
  floorphone: (t) => ({ ...POSES.floor(t), armR: [0.8, 0.08, -0.38], elbowR: 1.42, armL: [0.62, 0.1, -0.5], elbowL: 1.35, headX: 0.26 }),
  sleep: () => ({ ...DESK, lean: 1.02, headX: 0.32, headY: 0.5, armL: [2.0, 0.25, -0.5], armR: [2.0, 0.25, -0.5], elbowL: 1.0, elbowR: 1.0 }),
  nod: (t) => ({ ...DESK, headX: 0.15 + 0.3 * Math.max(0, S(t * 2.4)) ** 3, lean: 0.1 }), lie: () => ({ hipL: 0, hipR: 0, kneeL: 0.02, kneeR: 0.02, armL: [0.1, 0.12], armR: [0.1, 0.12], elbowL: 0.3, elbowR: 0.3 }),
  liephone: () => ({ hipL: 0.1, hipR: 0, kneeL: 0.2, kneeR: 0.02, armL: [1.2, 0.05, -0.35], armR: [1.2, 0.05, -0.35], elbowL: 0.75, elbowR: 0.75 }), kneel: () => POSE.kneelPanic, beg: () => POSE.giantBeg, bow: () => POSE.giantBow, knee: () => POSE.giantKneel,
};
const SEATED = new Set(['sit', 'desk', 'write', 'type', 'sleep', 'nod']);
export function poseOf(name, t, seated) { const f = POSES[name]; if (!f) throw new Error('unknown pose ' + name); const p = f(t, seated || SEATED.has(name)); return ['walk', 'run', 'sneak', 'dance', 'lie', 'liephone', 'cheer'].includes(name) ? p : breathe(t, { armL: [0, 0.1, 0], armR: [0, 0.1, 0], ...p }); }

// brow: above zero pulls the inner ends down (angry), below zero lifts them (sad, worried).
export const FACES = {
  calm: { mouth: 'smirk' }, flat: { mouth: 'flat', eyes: 0.8 }, grin: { mouth: 'grin', eyes: 0.95, browY: 0.3, blush: 0.5 }, smile: { mouth: 'smirk', eyes: 0.95, browY: 0.2, blush: 0.55 }, cool: { mouth: 'smirk', eyes: 0.6, brow: 0.35 }, worry: { mouth: 'worry', eyes: 1.05, brow: -0.7, browY: 0.2 }, shock: { mouth: 'scream', eyes: 1.2, brow: -0.5, browY: 0.8 }, o: { mouth: 'sip', eyes: 1.18, browY: 0.7 }, sad: { mouth: 'worry', eyes: 0.72, brow: -0.95, lookY: 0.5 }, sleepy: { mouth: 'flat', eyes: 0.3, brow: -0.3 }, asleep: { mouth: 'sip', eyes: 0.06, brow: -0.1 }, angry: { mouth: 'flat', eyes: 0.78, brow: 1.0 }, love: { mouth: 'smirk', eyes: 1.05, brow: -0.35, browY: 0.4, blush: 0.95 }, side: { mouth: 'flat', eyes: 0.85, lookX: 0.8 }, sideL: { mouth: 'flat', eyes: 0.85, lookX: -0.8 }, talk: { mouth: 'talk' }, down: { mouth: 'flat', eyes: 0.6, lookY: 0.8 }, up: { mouth: 'smirk', eyes: 1.05, lookY: -0.8, browY: 0.4 },
};

const cloth = (c) => mat(c, { rough: 0.95, normal: 'knit', ns: 0.8, rimS: 0.35 });
const HATS = {
  beanie: (h, c = '#2f6d74') => { mesh(new THREE.SphereGeometry(0.37, 20, 12, 0, 7, 0, 1.65), cloth(c), 0, 0.44, -0.01, h).scale.set(1, 0.95, 0.96); mesh(new THREE.TorusGeometry(0.335, 0.06, 8, 24).rotateX(Math.PI / 2), cloth('#efe8ff'), 0, 0.44, -0.01, h); mesh(new THREE.IcosahedronGeometry(0.09, 1), cloth('#efe8ff'), 0, 0.83, 0, h); },
  party: (h, c = '#7C3AED') => { mesh(new THREE.ConeGeometry(0.2, 0.46, 16), mat(c, { rough: 0.6 }), 0, 0.88, 0, h); mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#ffd36a', 1.4), 0, 1.12, 0, h); },
  guard: (h) => { mesh(new THREE.CylinderGeometry(0.43, 0.4, 0.24, 28), mat('#4a4630', { rough: 0.8 }), 0, 0.65, -0.02, h); mesh(rbox(0.56, 0.04, 0.26, 0.02, 1), mat('#211f16', { rough: 0.3 }), 0, 0.55, 0.38, h); mesh(rbox(0.1, 0.1, 0.03, 0.02, 1), mat('#e0b34a', { metal: 0.8, rough: 0.3 }), 0, 0.66, 0.405, h); },
  cook: (h) => { mesh(new THREE.CylinderGeometry(0.41, 0.4, 0.28, 24), cloth('#e6e2da'), 0, 0.66, -0.02, h); mesh(new THREE.SphereGeometry(0.47, 20, 12), cloth('#e6e2da'), 0, 0.88, -0.02, h).scale.y = 0.6; },
  kitchen: (h) => { HATS.cook(h); mesh(rbox(0.5, 0.23, 0.1, 0.05), cloth('#dfe9f2'), 0, 0.15, 0.225, h); for (const s of [-1, 1]) mesh(rbox(0.02, 0.03, 0.3, 0.008, 1), mat('#dfe9f2'), s * 0.275, 0.2, 0.08, h); }, // cap and face mask
  pot: (h) => { const m = mat('#b9bfd6', { rough: 0.22, metal: 0.9, rimS: 0.3 }); mesh(new THREE.SphereGeometry(0.385, 22, 12, 0, 7, 0, 1.6), m, 0, 0.42, 0, h); mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 26).rotateX(Math.PI / 2), m, 0, 0.42, 0, h); for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 14), m, s * 0.44, 0.46, 0, h); },
  phones: (h) => { mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24, Math.PI), mat('#1b1830', { rough: 0.4 }), 0, 0.32, 0, h); for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16).rotateZ(Math.PI / 2), mat('#1b1830', { rough: 0.4 }), s * 0.33, 0.28, 0, h); mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 18).rotateY(Math.PI / 2), glow('#a873ff', 1.8), s * 0.385, 0.28, 0, h); } },
  goggles: (h) => { for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.115, 0.035, 8, 20), mat('#d0983a', { metal: 0.8, rough: 0.3 }), s * 0.13, 0.52, 0.27, h); mesh(new THREE.CircleGeometry(0.1, 18), glow('#ffd36a', 1.3), s * 0.13, 0.52, 0.275, h); } mesh(rbox(0.6, 0.07, 0.56, 0.03, 1), mat('#3a2150'), 0, 0.52, 0, h); },
  mask: (h, c = '#7C3AED') => { for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.105, 0.03, 6, 20), mat(c, { rough: 0.5 }), s * 0.103, 0.295, 0.25, h); mesh(rbox(0.06, 0.05, 0.03, 0.015, 1), mat(c), 0, 0.3, 0.25, h); for (const s of [-1, 1]) mesh(rbox(0.05, 0.05, 0.26, 0.015, 1), mat(c), s * 0.26, 0.3, 0.12, h); },
  grad: (h) => { mesh(rbox(0.78, 0.04, 0.78, 0.01, 1), mat('#1c153f', { rough: 0.7 }), 0, 0.74, 0, h); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 16), mat('#1c153f'), 0, 0.65, 0, h); mesh(rbox(0.02, 0.3, 0.02, 0.005, 1), glow('#ffce3a', 1.2), 0.36, 0.6, 0.2, h); },
};
function cape(who, color, inner = '#1c153f') { // three hinged strips that ripple with t
  const segs = []; let p = who.torso; for (let i = 0; i < 4; i++) { const s = group(p, 0, i ? -0.34 : 0.58, i ? 0 : -0.2); mesh(rbox(0.66 + i * 0.09, 0.36, 0.035, 0.015, 1), mat(color, { rough: 0.8, normal: 'denim', ns: 0.5, rimS: 0.5 }), 0, -0.17, 0, s); segs.push(s); p = s; } mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20).rotateX(Math.PI / 2), mat(color, { rough: 0.8 }), 0, 0.6, 0, who.torso); who.extra.push((t, wind = 1) => segs.forEach((s, i) => { s.rotation.x = 0.1 + 0.16 * wind + S(t * 4.2 - i * 0.8) * 0.1 * wind; s.rotation.z = S(t * 2.7 - i * 0.6) * 0.035; }));
}

// Pale long-limbed thing in a college shirt with a blank ID card: it fills seats that were marked present.
export class Proxy extends Rig {
  constructor() {
    super({ thigh: 0.62, shin: 0.6, foot: 0.12, upper: 0.5, fore: 0.52 }, 0.12, 0.3); const pale = mat('#dfe3ee', { rough: 0.75, normal: 'stone', ns: 0.35, rimColor: '#a9c8ff', rimS: 0.5 }), shirt = mat('#c9d2e6', { rough: 0.9, normal: 'denim', rimS: 0.4 }), pant = mat('#23273f', { rough: 0.9, normal: 'denim', rimS: 0.3 }); this.extra = []; this.pale = pale;
    mesh(rbox(0.36, 0.2, 0.26, 0.08), pant, 0, 0.03, 0, this.body); mesh(rbox(0.5, 0.62, 0.28, 0.11), shirt, 0, 0.3, 0, this.torso); mesh(rbox(0.07, 0.44, 0.02, 0.01, 1), mat('#7a2030', { rough: 0.7 }), 0, 0.34, 0.148, this.torso); for (const s of [-1, 1]) { const k = mesh(rbox(0.018, 0.4, 0.008, 0.003, 1), mat('#7C3AED'), s * 0.085, 0.42, 0.155, this.torso); k.rotation.z = s * -0.24; } mesh(rbox(0.15, 0.2, 0.014, 0.012, 1), mat('#ffffff', { rough: 0.35 }), 0.02, 0.14, 0.165, this.torso);
    mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.26, 10), pale, 0, 0, 0, this.head); const f = canvasTex(512, 512, (g) => { g.fillStyle = '#dfe3ee'; g.fillRect(0, 0, 512, 512); for (const s of [-1, 1]) { const x = 256 + s * 102, y = 205; g.fillStyle = '#0a0a14'; g.beginPath(); g.ellipse(x, y, 74, 84, 0, 0, 7); g.fill(); } g.strokeStyle = '#0a0a14'; g.fillStyle = '#0a0a14'; g.beginPath(); g.moveTo(66, 318); g.quadraticCurveTo(256, 372, 446, 318); g.quadraticCurveTo(410, 470, 256, 474); g.quadraticCurveTo(102, 470, 66, 318); g.fill(); g.fillStyle = '#f7f4ea'; for (let i = 0; i < 9; i++) { const x = 96 + i * 36, k = Math.abs(i - 4) / 4; g.beginPath(); g.roundRect(x, 352 - k * 18, 31, 46 - k * 8, 7); g.fill(); g.beginPath(); g.roundRect(x, 402 - k * 20, 31, 46 - k * 16, 7); g.fill(); } }), e = canvasTex(512, 512, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); for (const s of [-1, 1]) { const x = 256 + s * 102, r = g.createRadialGradient(x, 205, 4, x, 205, 46); r.addColorStop(0, '#fff'); r.addColorStop(0.45, '#eaf4ff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(x - 60, 145, 120, 120); } });
    this.faceMat = new THREE.MeshStandardMaterial({ map: f, emissive: '#ffffff', emissiveMap: e, emissiveIntensity: 2.2, roughness: 0.6 }); this.skull = mesh(rbox(0.56, 0.56, 0.5, 0.2, 5), [pale, pale, pale, pale, this.faceMat, pale], 0, 0.4, 0, this.head);
    for (const k of ['L', 'R']) { mesh(rbox(0.12, 0.5, 0.13, 0.05), shirt, 0, -0.22, 0, this.arm[k]); mesh(rbox(0.085, 0.52, 0.09, 0.04), pale, 0, -0.25, 0, this.fore[k]); mesh(rbox(0.1, 0.14, 0.08, 0.035), pale, 0, -0.04, 0, this.hand[k]); for (let i = 0; i < 4; i++) mesh(rbox(0.02, 0.24, 0.022, 0.009, 1), pale, -0.036 + i * 0.024, -0.2, 0, this.hand[k]); mesh(rbox(0.15, 0.64, 0.16, 0.06), pant, 0, -0.28, 0, this.thigh[k]); mesh(rbox(0.13, 0.62, 0.14, 0.055), pant, 0, -0.28, 0, this.shin[k]); mesh(rbox(0.15, 0.11, 0.32, 0.045), mat('#15121f', { rough: 0.4 }), 0, -0.05, 0.06, this.foot[k]); }
  }
  face() { return this; }
}
// Hooded clock-faced villain: his face is a deadline.
function deadline(o) {
  const w = new Student({ skin: '#15101f', top: '#4a0f22', pants: '#1a1024', shoes: '#0f0b18', hair: 'none', knit: false, rim: 0.7 }); w.extra = []; w.root.scale.setScalar(o.scale || 1.35); const g = '#ffb02a', face = canvasTex(512, 512, (c) => { c.fillStyle = '#120914'; c.fillRect(0, 0, 512, 512); c.strokeStyle = g; c.lineWidth = 16; c.beginPath(); c.arc(256, 256, 206, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { c.save(); c.translate(256, 256); c.rotate(i * Math.PI / 6); c.fillStyle = i % 3 ? g : '#fff0c0'; c.fillRect(-6, -190, 12, i % 3 ? 24 : 46); c.restore(); } c.fillStyle = '#ff4a2a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(256 + s * 36, 246); c.lineTo(256 + s * 130, 196); c.lineTo(256 + s * 112, 262); c.closePath(); c.fill(); } }); w.faceMat.dispose(); w.faceMat = new THREE.MeshBasicMaterial({ map: face, color: new THREE.Color(1.5, 1.5, 1.5), toneMapped: false }); w.skull.material = [w.skull.material[0], w.skull.material[1], w.skull.material[2], w.skull.material[3], w.faceMat, w.skull.material[5]]; w.face = () => w;
  const hood = mat('#6a1430', { rough: 0.85, normal: 'denim', rimS: 0.7, rimColor: '#ff7a3a' }), h = w.head; mesh(rbox(0.72, 0.2, 0.7, 0.09), hood, 0, 0.62, -0.06, h); mesh(rbox(0.72, 0.62, 0.16, 0.07), hood, 0, 0.34, -0.33, h); for (const s of [-1, 1]) mesh(rbox(0.13, 0.62, 0.66, 0.06), hood, s * 0.345, 0.33, -0.04, h); const hands = group(h, 0, 0.29, 0.262), m = glow('#fff0c0', 2); for (const [q, d] of [[0.17, 0.016], [0.12, 0.022]]) hands.add(new THREE.Mesh(rbox(d, q, 0.01, 0.004, 1).clone().translate(0, q / 2, 0), m)); cape(w, '#7a1836'); w.extra.push((t) => { hands.children[0].rotation.z = -t * 5; hands.children[1].rotation.z = -t * 0.8; }); return w;
}

const P = {
  me: { skin: '#c68a62', top: '#4b2a96', pants: '#23273f', shoes: '#f3f0fb', shoeStripe: '#a873ff', hair: 'aura', hoodie: true, brand: true, iris: '#7a48d8', rim: 0.6, hairColor: '#1a1226' },
  pal: { skin: '#8a5636', top: '#e0a63a', pants: '#4c3f5e', shoes: '#c2502f', hair: 'curly', kurta: true, glasses: true, lanyard: true, iris: '#4a2c1c', hairColor: '#15101a', seed: 3 },
  her: { skin: '#d09a72', top: '#c93a66', pants: '#3a2a4e', shoes: '#f0dfe6', hair: 'long', kurta: true, lash: true, iris: '#4a2a1a', hairColor: '#1b0f14', seed: 5 },
  her2: { skin: '#9c6440', top: '#1f8a80', pants: '#2a3350', shoes: '#efe8ff', hair: 'bun', kurta: true, lash: true, glasses: true, iris: '#2a1a12', seed: 6 },
  topper: { skin: '#b87a52', top: '#3d7fb8', pants: '#39424d', shoes: '#4b3a34', hair: 'short', glasses: true, bag: '#383c63', lanyard: true, seed: 8 },
  senior: { skin: '#a06a42', top: '#2f8f6b', pants: '#2b3350', shoes: '#dddddd', hair: 'aura', stubble: true, seed: 9 },
  fresher: { skin: '#d9a27a', top: '#f0ece2', pants: '#2b3350', shoes: '#4b3a34', hair: 'short', bag: '#2f6d74', lanyard: true, seed: 12, scale: 0.9 },
  mom: { skin: '#c48a60', top: '#b8483e', pants: '#7a2a3a', shoes: '#4b3a34', hair: 'bun', kurta: true, lash: true, bindi: true, iris: '#3a2214', hairColor: '#2b2329', knit: false, seed: 25 },
  papa: { skin: '#a8714a', top: '#5f7f6a', pants: '#4a4038', shoes: '#2a2a2a', hair: 'short', glasses: true, tache: true, hairColor: '#6f6a72', knit: true, seed: 26 },
  sis: { skin: '#c98a5e', top: '#e07b34', pants: '#4a3a5e', shoes: '#ffffff', hair: 'long', hoodie: true, lash: true, seed: 14 },
  prof: { skin: '#a87650', top: '#d9cdb4', pants: '#4a4038', shoes: '#3a2a22', hair: 'short', hairColor: '#a9a5b5', glasses: true, stubble: true, kurta: true, knit: false, seed: 15 },
  guard: { skin: '#8a5a3a', top: '#8a7a4a', pants: '#4a4630', shoes: '#1c1a14', hair: 'short', hairColor: '#8f8a92', stubble: true, knit: false, hat: 'guard', seed: 16 },
  cook: { skin: '#9a633f', top: '#f4f0ea', pants: '#4a4a5a', shoes: '#2a2a2a', hair: 'short', stubble: true, knit: false, hat: 'cook', seed: 17 },
  chef: { skin: '#9a633f', top: '#f4f0ea', pants: '#4a4a5a', shoes: '#2a2a2a', hair: 'none', stubble: true, knit: false, hat: 'cook', seed: 17 }, // for close-ups: no hair under the hat
  dev: { skin: '#c08560', top: '#e9e4da', pants: '#3a3f52', shoes: '#2a2a2a', hair: 'short', iris: '#5a3a86', stubble: true, short: true, thread: '#d8232f', knit: false, hairColor: '#1a1226', seed: 31 }, // the brother in ROOM 217, with Maa's red thread
  hr: { skin: '#cf9a74', top: '#2a2f52', pants: '#1f2340', shoes: '#15121f', hair: 'bun', lash: true, glasses: true, knit: false, seed: 18 },
  hr2: { skin: '#a5714a', top: '#3a3f4e', pants: '#23273a', shoes: '#15121f', hair: 'short', knit: false, stubble: true, seed: 19 },
  twin: { skin: '#a9836e', top: '#1c1630', pants: '#15131f', shoes: '#2a2440', shoeStripe: '#ff4f5e', hair: 'aura', hoodie: true, iris: '#d8323e', rim: 0.8, hairColor: '#0d0a14' },
  old: { skin: '#b98a68', top: '#5a4b86', pants: '#23273f', shoes: '#cfc8dc', hair: 'aura', hoodie: true, brand: true, iris: '#7a48d8', stubble: true, glasses: true, hairColor: '#6a6276' },
  gamer: { skin: '#b87a52', top: '#1f2a4e', pants: '#2a2440', shoes: '#ff5a7a', hair: 'curly', hoodie: true, hat: 'phones', seed: 21 },
  thali: { skin: '#a06a42', top: '#d8622a', pants: '#3a2a4e', shoes: '#f0ece2', hair: 'short', hat: 'pot', cape: '#ffb02a', stubble: true, seed: 22 }, // Captain Canteen
  owl: { skin: '#d09a72', top: '#24407a', pants: '#1a1f40', shoes: '#cfd8ff', hair: 'long', hat: 'goggles', cape: '#38558f', lash: true, seed: 23 }, // Night Owl
  jugaad: { skin: '#8a5636', top: '#2f8f6b', pants: '#4c3f5e', shoes: '#e0a63a', hair: 'curly', hat: 'mask', cape: '#1f6a58', seed: 24 }, // The Jugaadu
  caped: { skin: '#c68a62', top: '#4b2a96', pants: '#23273f', shoes: '#f3f0fb', shoeStripe: '#a873ff', hair: 'aura', brand: true, iris: '#7a48d8', cape: '#7C3AED', hat: 'mask', rim: 0.7, hairColor: '#1a1226' },
};
export const EXTRAS = [{ top: '#c2473d', hair: 'long', lash: true, skin: '#d9a27a' }, { top: '#3d7fb8', hair: 'short', glasses: true, skin: '#a86c45' }, { top: '#f0ece2', hair: 'short', kurta: true, skin: '#9a603c', stubble: true }, { top: '#2f8f6b', hair: 'bun', lash: true, kurta: true, skin: '#c98a5e' }, { top: '#d86aa0', hair: 'long', lash: true, glasses: true, skin: '#8a5636' }, { top: '#6b7391', hair: 'curly', skin: '#d9a27a' }, { top: '#e07b34', hair: 'short', bag: '#383c63', skin: '#7a4a2e' }, { top: '#7fb04a', hair: 'aura', skin: '#b87a52', stubble: true }];
export function makeActor(name, logoTex, hat) {
  if (name.startsWith('proxy')) return new Proxy(); if (name.startsWith('deadline')) return deadline({}); const e = name.match(/^x(\d+)$/), o = e ? { ...EXTRAS[+e[1] % 8], pants: ['#2b3350', '#4a4038', '#39424d', '#5a4a6a'][+e[1] % 4], seed: 30 + +e[1] } : P[name] || P[name.replace(/\d+$/, '')]; if (!o) throw new Error('unknown actor ' + name);
  const s = new Student({ ...o, logo: o.brand ? logoTex : null, backLogo: o.brand && !o.cape ? logoTex : null }); s.extra = []; if (o.scale) s.root.scale.setScalar(o.scale); const h = hat || o.hat; if (h) HATS[h](s.head); if (o.cape) cape(s, o.cape);
  if (o.thread) mesh(new THREE.TorusGeometry(0.092, 0.02, 8, 20).rotateX(Math.PI / 2), mat(o.thread, { rough: 0.6, emissive: o.thread, ei: 0.35 }), 0, -0.245, 0, s.fore.R); return s;
}
const HOT = { ALARM: '#ff4f5e', BACKLOG: '#ff4f5e', '75%': '#ffb02a', VIVA: '#ff6fd0', MONDAY: '#38c6ff', GEYSER: '#4fd0ff', RECURSION: '#5dff9a', DEADLINE: '#ffb02a' };
export const makeGiant = (text, scale) => { const g = new Giant({ text, scale, hot: HOT[text] || '#ff7a2a' }); g.extra = []; return g; };
export const isLying = (p) => p === 'lie' || p === 'liephone';
