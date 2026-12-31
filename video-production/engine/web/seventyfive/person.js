// One person of the series: at(t, {...}) sets body, hands, face and eyes for the time t. Nothing is remembered between frames.
import * as THREE from 'three';
import { clamp, lerp, noise } from '/lib.js';
import { JOINT, skeleton } from './flesh.js';
import { skinMat } from './skin.js';
import { mixFace, speech, blink, setFace } from './face.js';
import { poseOf, gait, mixArm, armOf } from './poses.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S2 = [['L', 1], ['R', -1]], M = new THREE.Matrix4(), Q = () => new THREE.Quaternion(), UPPER = 0.28, FORE = 0.26;
const vec = (p) => (p?.isVector3 ? p : p?.head ? p.head() : Array.isArray(p) ? V(...p) : p);
const basis = (x, y, z) => Q().setFromRotationMatrix(M.makeBasis(x, y, z)), blob = (() => { let m; return () => (m ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: {}, vertexShader: 'varying vec2 q; void main() { q = uv*2.0 - 1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; void main() { float r = length(q); gl_FragColor = vec4(0.02, 0.01, 0.03, 0.55*pow(max(0.0, 1.0 - r), 1.6)); }' })); })();

export class Person {
  constructor(F, name, flesh, look, seed) {
    this.F = F; this.name = name; this.look = look; this.seed = seed; this.size = look.size || 1; this.voice = look.voice || name; const { bone, skeleton: sk } = skeleton(); this.bone = bone; this.mat = skinMat(look); this.u = this.mat.userData.u; 
    this.root = this.g = new THREE.Group(); this.mesh = new THREE.SkinnedMesh(flesh.geometry(), this.mat); this.tris = flesh.tris; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.add(bone.hips); this.mesh.bind(sk, new THREE.Matrix4()); this.root.add(this.mesh); this.root.visible = false;
    if (!look.lite) { this.under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blob()); this.under.renderOrder = 1; this.root.add(this.under); }
  }
  /* place   x, y, z (y: the ground), yaw (0 looks to +z, + turns to his or her left), size
     body    pose (see poses.js), walk or run: metres gone, gaitK 0..1 (how much of the walk is seen), add: numbers added to the pose, arms: {L: 'up', R: ['desk', 'up', 0.4]}, seat: height
     hands   {L: {me: [x, y, z] or to: point or face: [x, y, z] (see onFace), f: way of the fingers, n: way of the palm, p: way of the elbow, k: 0..1, stretch: 1.3 for an arm that is partly hidden and has to come further}}: me is in the space of the person, to in the world
     face    face (see face.js), say: true (the line that belongs to this person now) or a line, look: point, person or [x, y, z], lookK 0..1 (how far the head follows), gaze [x, y], shut 0..1
     other   idle 0..1 (breath and small shifts), wet 0..1, wetSide, wetTo (height), lit, shadow */
  at(t, o = {}) {
    const b = this.bone, r = this.root, s = this.seed, idle = o.idle ?? 1; r.visible = true; r.position.set(o.x || 0, o.y || 0, o.z || 0); r.rotation.set(0, o.yaw || 0, 0); r.scale.setScalar(this.size * (o.size || 1));
    let p = poseOf(o.pose || 'stand'); if (o.seat !== undefined) p.seat = o.seat; const m = o.run ?? o.walk; if (m !== undefined && (o.gaitK ?? 1) > 0) { const w = gait(m, { run: o.run !== undefined ? 1 : 0 }), k = o.gaitK ?? 1, P = p; p = { ...P }; for (const n of Object.keys(w)) if (n !== 'L' && n !== 'R' && n !== 'seatK') p[n] = lerp(P[n] ?? 0, w[n], k); p.L = mixArm(P.L, w.L, k); p.R = mixArm(P.R, w.R, k); }
    for (const [k] of S2) { const a = o.arms?.[k]; if (a) p[k] = Array.isArray(a) ? mixArm(a[0] === null ? p[k] : a[0], a[1], a[2]) : armOf(a); } if (o.add) for (const [n, v] of Object.entries(o.add)) p[n] = (p[n] || 0) + v;
    for (const [k] of S2) { b['arm' + k].scale.setScalar(1); b['hand' + k].scale.setScalar(1); } const br = Math.sin(t * 1.55 + s * 2.1) * idle, sh = noise(t * 0.23, s + 3) * idle * (p.seatK > 0.5 ? 0.5 : 1);
    // the ground: the lowest foot or knee stands on it, or the seat carries the hips
    const down = (h, k) => Math.max(0.40 * Math.cos(h) + 0.10, 0.40 * Math.cos(h) + 0.38 * Math.cos(h - k) + 0.12), stand = p.sink !== undefined && p.pitch > 0.5 ? p.sink : Math.max(down(p.hipL || 0, p.kneeL || 0), down(p.hipR || 0, p.kneeR || 0)), hy = lerp(stand, (p.seat ?? 0.42) + 0.095, p.seatK);
    b.hips.position.set((p.swayX || 0) + sh * 0.012, hy + (p.lift || 0) + (o.lift || 0), 0); b.hips.rotation.set(p.pitch || 0, p.hipTwist || 0, (p.hipRoll || 0) + sh * 0.014, 'YXZ'); b.torso.rotation.set((p.lean || 0) * 0.62, (p.twist || 0) * 0.4 - (p.hipTwist || 0), (p.roll || 0) * 0.5 - sh * 0.018); b.chest.rotation.set((p.lean || 0) * 0.38 + (p.curve || 0) + br * 0.010, (p.twist || 0) * 0.6, (p.roll || 0) * 0.5);
    const ch = 1 + br * 0.006; b.chest.scale.set(ch, 1, ch); b.neck.rotation.set((p.headX || 0) * 0.35, (p.headY || 0) * 0.35, (p.headZ || 0) * 0.35, 'YXZ'); b.head.rotation.set((p.headX || 0) * 0.65 + noise(t * 0.31, s) * 0.022 * idle, (p.headY || 0) * 0.65 + noise(t * 0.27, s + 7) * 0.035 * idle, (p.headZ || 0) * 0.65, 'YXZ');
    for (const [k, q] of S2) {
      const h = p['hip' + k] || 0, n = p['knee' + k] || 0; b['thigh' + k].rotation.set(-h, 0, (p.splay || 0) * q); b['shin' + k].rotation.set(n, 0, -(p.splay || 0) * q * 0.4); b['foot' + k].rotation.set(p['toe' + k] ?? clamp((p.pitch > 0.5 ? 0.9 : h - n), -1.2, 0.9) * (p.seatK > 0.5 ? 1 : 0.9), 0, -(p.splay || 0) * q * 0.4);
      const a = p[k]; b['arm' + k].rotation.set(-a.a[0], a.a[2] * q, a.a[1] * q + br * 0.012 * q, 'YXZ'); b['fore' + k].rotation.set(-a.e, 0, 0); b['hand' + k].rotation.set(0, a.p * q, 0, 'YXZ'); b['hand' + k].quaternion.multiply(Q().setFromAxisAngle(V(0, 0, 1), -a.w * q)); this.fingers(k, q, a);
    }
    r.updateMatrixWorld(true); if (o.look) this.turnTo(vec(o.look), o.lookK ?? 0.65, p); if (o.hands) for (const [k, q] of S2) if (o.hands[k]) this.reach(k, q, o.hands[k]);
    this.express(t, o); const w = this.u.uWet.value; w.set(o.wet || 0, o.wetSide || 0, o.wetTo || 0, o.wetTo ? 1 : 0); this.u.uLit.value = o.lit ?? 1; if (this.under) { const c = V().setFromMatrixPosition(b.hips.matrixWorld), g = clamp(1 - (hy + (p.lift || 0) + (o.lift || 0) - 0.95) * 1.2); this.under.visible = o.shadow !== false && g > 0.02; r.worldToLocal(c); this.under.position.set(c.x, (o.floor ?? 0.004), c.z + (p.pitch > 0.5 ? 0.25 : p.seatK * 0.18)); this.under.scale.set(1.0 * g, 1, (p.pitch > 0.5 ? 2.4 : 0.9 + p.seatK * 0.35) * g); } return this;
  }
  fingers(k, q, a) { const b = this.bone, c = (n, v) => b[n + k].rotation.set(0, 0, -v * q); c('index', a.i * 1.35); c('indexTip', a.i * 1.75); c('trio', a.g * 1.40); c('trioTip', a.g * 1.80); b['thumb' + k].rotation.set(-0.25 + a.t * 0.55, a.t * -0.9 * q, -a.t * 0.75 * q); }
  // The head goes part of the way, the eyes do the rest
  turnTo(p, k, pose) {
    const b = this.bone, chest = b.chest.getWorldQuaternion(Q()).invert(), d = p.clone().sub(this.head()).applyQuaternion(chest), yaw = clamp(Math.atan2(d.x, d.z), -1.35, 1.35), pit = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.9, 0.8), y = lerp(pose.headY || 0, yaw, k), x = lerp(pose.headX || 0, -pit, k), z = (pose.headZ || 0) * (1 - k * 0.4); b.neck.rotation.set(x * 0.35, y * 0.35, z * 0.35, 'YXZ'); b.head.rotation.set(x * 0.65, y * 0.65, z * 0.65, 'YXZ'); b.neck.updateMatrixWorld(true);
  }
  reach(k, q, h) {
    const b = this.bone, A = b['arm' + k], B = b['fore' + k], H = b['hand' + k], kk = h.k ?? 1, size = this.root.scale.x, S = V().setFromMatrixPosition(A.matrixWorld), rootQ = this.root.getWorldQuaternion(Q()), dir = (d) => V(...d).applyQuaternion(rootQ).normalize(), W = h.me ? this.root.localToWorld(V(...h.me)) : h.face ? this.onFace(...h.face) : vec(h.to).clone(), f = h.f && (h.f.isVector3 ? h.f.clone().normalize() : dir(h.f)), n0 = h.n && (h.n.isVector3 ? h.n.clone().normalize() : dir(h.n)); if (f && !h.wrist) W.addScaledVector(f, -0.10 * size); // to is where the fingers touch, not the wrist
    const st = h.stretch ?? 1, a = UPPER * size * st, c = FORE * size * st, d = W.clone().sub(S), L = clamp(d.length(), 0.08 * size, (a + c) * 0.998), u = d.normalize(), pole = h.p ? (h.p.isVector3 ? h.p.clone() : dir(h.p)) : dir([q * 0.55, -1, -0.25]); pole.addScaledVector(u, -pole.dot(u)).normalize(); const ca = clamp((a * a + L * L - c * c) / (2 * a * L), -1, 1), sa = Math.sqrt(1 - ca * ca), E = u.clone().multiplyScalar(ca).addScaledVector(pole, sa), G = u.clone().multiplyScalar(L).addScaledVector(E, -a).normalize(); // E upper arm, G forearm
    const y = E.clone().negate(), z = G.clone().addScaledVector(E, -G.dot(E)); if (z.lengthSq() < 1e-6) z.copy(pole).negate(); z.normalize(); const qa = basis(V().crossVectors(y, z), y, z), bend = Math.acos(clamp(E.dot(G), -1, 1)), up = A.parent.getWorldQuaternion(Q()).invert(); A.scale.setScalar(st); H.scale.setScalar(1 / st); A.quaternion.slerp(up.multiply(qa), kk); B.quaternion.slerp(Q().setFromAxisAngle(V(1, 0, 0), -bend), kk); A.updateMatrixWorld(true);
    if (f || n0) { const ff = f || G.clone(), nn = (n0 || V(0, -1, 0)).clone(); nn.addScaledVector(ff, -nn.dot(ff)).normalize(); const hx = nn.clone().multiplyScalar(-q), hy = ff.clone().negate(), hz = V().crossVectors(hx, hy), wq = basis(hx, hy, hz); H.quaternion.slerp(B.getWorldQuaternion(Q()).invert().multiply(wq), kk); H.updateMatrixWorld(true); }
    if (h.g !== undefined || h.i !== undefined || h.t !== undefined) { this.fingers(k, q, { g: h.g ?? 0.3, i: h.i ?? h.g ?? 0.3, t: h.t ?? 0.2 }); H.updateMatrixWorld(true); }
  }
  express(t, o) {
    const F = this.F, line = o.say === true ? F.saying(this.voice, t) : o.say?.at !== undefined ? o.say : null, talk = speech(line, t); let gaze = o.gaze;
    if (!gaze && o.look) { const d = this.bone.head.worldToLocal(vec(o.look).clone()).sub(V(0, 0.29, 0.1)); gaze = [clamp(Math.atan2(d.x, Math.max(d.z, 0.01)) / 0.5, -1, 1), clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)) / 0.42, -1, 1)]; } if (!gaze) gaze = [0, 0]; const j = (o.idle ?? 1) * 0.05, g = [gaze[0] + j * noise(Math.floor(t * 1.7) * 1.3, this.seed), gaze[1] + j * noise(Math.floor(t * 1.7) * 1.3, this.seed + 5)];
    setFace(this.u, mixFace(o.face || 'neutral'), { gaze: g, shut: o.shut ?? blink(t, this.seed) * (o.idle === 0 ? 0 : 1), talk: talk && o.talkK !== undefined ? { ...talk, mouth: talk.mouth * o.talkK } : talk, who: this.look });
  }
  head() { return this.bone.head.localToWorld(V(0, 0.29, 0.02)); } // between the eyes, inside the head
  part(n) { return V().setFromMatrixPosition(this.bone[n].matrixWorld); }
  onFace(x, y, z) { return this.bone.head.localToWorld(V(x, y, z)); } // in the space of the head: eyes at [+-0.112, 0.30, 0.26], mouth at [0, 0.115, 0.26], ears at [+-0.30, 0.24, 0]
  palm(k = 'R') { const q = k === 'L' ? 1 : -1; return this.bone['hand' + k].localToWorld(V(-q * 0.036, -0.075, 0)); }
  tip(k = 'R') { return this.bone['indexTip' + k].localToWorld(V(0, -0.045, 0)); } // the end of the first finger
  // Puts a thing into a hand: its y goes through the fist and out at the thumb, its z out of the palm. at, rot: small changes in this space
  hold(o, k = 'R', at = [0, 0, 0], rot = [0, 0, 0]) { const q = k === 'L' ? 1 : -1, r = o.root || o.g || o, H = this.bone['hand' + k], W = H.getWorldQuaternion(Q()), y = V(0, 0, 1).applyQuaternion(W), z = V(-q, 0, 0).applyQuaternion(W), x = V().crossVectors(y, z), wq = basis(x, y, z), p = H.localToWorld(V(-q * 0.052, -0.095, 0)); r.position.copy(p).add(V(...at).applyQuaternion(wq)); r.quaternion.copy(wq).multiply(Q().setFromEuler(new THREE.Euler(...rot, 'YXZ'))); r.visible = true; return o; }
  // Fixes a thing to a bone for good; at is measured from the rest pose of the whole person (feet at 0)
  wear(o, bone, at = [0, 0, 0], rot = [0, 0, 0]) { const j = JOINT[bone]; o.position.set(at[0] - j[1], at[1] - j[2], at[2] - j[3]); o.rotation.set(...rot, 'YXZ'); this.bone[bone].add(o); return o; }
}
