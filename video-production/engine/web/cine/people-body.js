// Turns the targets of a pose into bone rotations: hips and spine, legs and arms with two-bone IK, twist of the forearm,
// fingers, head and eyes that follow a point within human limits. Everything happens in the person's own frame.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from '/lib.js';
import { POSES } from './people-poses.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler();
const euler = (x, y, z, o = 'YXZ') => Q().setFromEuler(E.set(x, y, z, o)), X = V(1, 0, 0), basis = (x, y, z) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'];
const mix = (a, b, k) => (a === undefined ? b : b === undefined ? a : Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : typeof a === 'number' ? lerp(a, b, k) : k < 0.5 ? a : b);

export class Body {
  constructor(rig, seed = 0, sole = 0) { // sole: how high the soles stand in the rest pose
    this.sole = sole;
    this.rig = rig; const p = rig.at, u = p.upperArmL[1] / 1.36, L = (a, b) => Math.hypot(...p[a].map((x, i) => x - p[b][i]));
    this.b = { u, ph: seed * 1.7, sh: p.upperArmL[0], arm: L('upperArmL', 'lowerArmL') + L('lowerArmL', 'handL'), aU: L('upperArmL', 'lowerArmL'), aF: L('lowerArmL', 'handL'), th: L('upperLegL', 'lowerLegL'), sn: L('lowerLegL', 'footL'), leg: L('upperLegL', 'lowerLegL') + L('lowerLegL', 'footL'), hw: p.upperLegL[0], hip: p.upperLegL[1] - sole, ank: p.footL[1] - sole, eye: p.eyeL[1] - p.upperArmL[1], foot: p.toeBaseL[2] - p.footL[2], ball: p.toeBaseL[1] - sole };
    this.mid = V(0, p.upperArmL[1], p.upperArmL[2]); this.off = this.mid.clone().sub(rig.V('upperChest')); this.w = {}; // world turns of solved bones
  }
  get(name, t, o) { const f = POSES[name]; if (!f) throw new Error('no pose ' + name + '; known: ' + Object.keys(POSES).join(', ')); return f(t, this.b, o); }
  // {pose, walk, blend, ...} -> list of [pose, weight]
  choose(t, o) {
    const args = { v: typeof o.walk === 'number' ? o.walk : undefined, dist: o.dist, seat: o.seat, table: o.table, k: o.fall };
    if (o.blend) { const [a, b, k] = o.blend; return k <= 0 ? [[this.get(a, t, args), 1]] : k >= 1 ? [[this.get(b, t, args), 1]] : [[this.get(a, t, args), 1 - k], [this.get(b, t, args), k]]; }
    const pose = o.pose || (o.walk ? (args.v > 2.4 ? 'run' : 'walk') : 'stand'), P = this.get(pose, t, args);
    if (o.walk && !['walk', 'run'].includes(pose)) { const G = this.get(args.v > 2.4 ? 'run' : 'walk', t, args); return [[{ ...P, hip: G.hip, hipR: G.hipR, a: G.a, b: G.b, sp: P.sp.map((x, i) => x + G.sp[i] * 0.4), gait: G.gait }, 1]]; }
    return [[P, 1]];
  }
  set(n, world, parent) { const b = this.rig.bone[n]; b.quaternion.copy((this.w[parent] || Q()).clone().invert().multiply(world)); this.w[n] = world.clone(); }
  at(n) { return V().setFromMatrixPosition(this.rig.bone[n].matrixWorld); }

  solve(t, o) {
    const { rig, b } = this, B = rig.bone, list = this.choose(t, o), P0 = list[0][0], P1 = list[1]?.[0], k = list[1]?.[1] ?? 0, num = (key) => (P1 ? mix(P0[key], P1[key], k) : P0[key]); this.w = {}; this.gait = P0.gait ?? P1?.gait;
    const hip = num('hip'), hr = num('hipR'), sp = num('sp'), hd = num('hd'), shr = num('shr'), lean = o.lean || [0, 0, 0], lift = o.float || 0;
    // hips and spine; the turn of the hips happens around the hip joints
    const Qh = euler(hr[0], hr[1], hr[2]), joint = V(0, b.hip + this.sole, 0), h0 = rig.V('hips'); B.hips.position.copy(h0.clone().sub(joint).applyQuaternion(Qh).add(joint)).add(V(hip[0], hip[1] + lift - this.sole, hip[2])); if (rig.up.hips) B.hips.position.sub(rig.V(rig.up.hips)); this.set('hips', Qh);
    let up = 'hips'; const bend = [sp[0] + lean[0], sp[1] + lean[1], sp[2] + lean[2]]; for (const [n, f] of [['spine', 0.32], ['chest', 0.33], ['upperChest', 0.35]]) { this.set(n, this.w[up].clone().multiply(euler(bend[0] * f, bend[1] * f, bend[2] * f)), up); up = n; }
    rig.root.updateMatrixWorld(true); const Qc = this.w.upperChest, mid = this.at('upperChest').add(this.off.clone().applyQuaternion(Qc)); this.mid = mid;
    this.head(t, o, hd, Qc); rig.bone.neck.updateMatrixWorld(true); this.face = this.at('head').add(rig.eyeC.clone().setX(0).sub(rig.V('head')).applyQuaternion(this.w.head)); this.arms(t, o, list, Qc, mid, shr); this.legs(o, list, lift);
    rig.root.updateMatrixWorld(true);
  }

  arms(t, o, list, Qc, mid, shr) {
    const { rig, b } = this;
    ['L', 'R'].forEach((side, si) => {
      const m = side === 'L' ? 1 : -1, flip = (a) => V(a[0] * m, a[1], a[2]); let T = V(), pole = V(), f = V(), n = V(), c = [0, 0, 0, 0, 0], sum = 0;
      for (const [P, w] of list) { const a = P[side], q = a.g ? null : a.e ? this.w.head : Qc, turn = (v, r = q) => (r ? v.applyQuaternion(r) : v); T.addScaledVector(turn(flip(a.h)).add(a.g ? V() : a.e ? this.face : mid), w); pole.addScaledVector(turn(flip(a.p), a.g ? null : Qc).normalize(), w); f.addScaledVector(turn(flip(a.f)).normalize(), w); n.addScaledVector(turn(flip(a.n)).normalize(), w); c = c.map((x, i) => x + a.c[i] * w); sum += w; }
      const own = o.hands?.[side === 'L' ? 'left' : 'right']; // a hand that must meet a point in the world: {to, f, n, c, k}
      if (own) { const to = own.to || own, q = own.k ?? 1; T.lerp(this.local(typeof to === 'function' ? to() : to), q); const dir = (v, old) => { if (v) old.lerp(V(...(v.isVector3 ? v.toArray() : v)).applyQuaternion(this.turnIn), q); }; dir(own.f, f); dir(own.n, n); dir(own.p, pole); if (own.c) c = c.map((x, i) => lerp(x, own.c[i], q)); }
      const loc = T.clone().sub(mid).applyQuaternion(Qc.clone().invert()), raise = clamp(shr[si] + 0.42 * smooth(clamp((loc.y + b.arm * 0.12) / b.arm)) + 0.10 * clamp(loc.z / b.arm) * 0, -0.1, 0.6), Qs = Qc.clone().multiply(euler(0, -m * 0.22 * clamp(loc.z / b.arm - 0.35), m * raise, 'XYZ')); this.set('shoulder' + side, Qs, 'upperChest'); rig.bone['shoulder' + side].updateMatrixWorld(true);
      const S = this.at('upperArm' + side), d = T.clone().sub(S), len = clamp(d.length(), Math.abs(b.aU - b.aF) * 1.05 + 0.03, b.arm * 0.997); d.normalize(); const x = (b.aU * b.aU - b.aF * b.aF + len * len) / (2 * len), h = Math.sqrt(Math.max(0, b.aU * b.aU - x * x)); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-5) pole.set(m, 0, -0.5).addScaledVector(d, -d.dot(V(m, 0, -0.5))); pole.normalize();
      const elbow = S.clone().addScaledVector(d, x).addScaledVector(pole, h), W = S.clone().addScaledVector(d, len), u = elbow.clone().sub(S).normalize(), v = W.clone().sub(elbow).normalize(), hinge = d.clone().cross(pole).normalize(); // hinge = upper x fore up to its sign
      const place = (dir) => { const bx = dir.clone().multiplyScalar(m), by = hinge.clone().multiplyScalar(m); by.addScaledVector(bx, -by.dot(bx)).normalize(); return basis(bx, by, bx.clone().cross(by)); };
      const Qu = place(u); let Qf = place(v); this.set('upperArm' + side, Qu, 'shoulder' + side);
      f.normalize(); n.addScaledVector(f, -n.dot(f)).normalize(); const hx = f.clone().multiplyScalar(m), hy = n.clone().negate(), Qw = basis(hx, hy, hx.clone().cross(hy)), rel = Qf.clone().invert().multiply(Qw); let tw = 2 * Math.atan2(rel.x, rel.w); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI; tw = clamp(tw, -2.2, 2.2);
      Qf = Qf.multiply(Q().setFromAxisAngle(X, tw * 0.6)); this.set('lowerArm' + side, Qf, 'upperArm' + side); const bent = Qf.clone().angleTo(Qw), most = 1.25; this.set('hand' + side, bent > most ? Qf.clone().slerp(Qw, most / bent) : Qw, 'lowerArm' + side);
      FINGERS.forEach((name, i) => { const curl = c[i] + 0.025 * noise(t * 0.8, i * 7 + si * 31 + b.ph), spread = [0, 0.07, 0.015, -0.045, -0.11][i] * (1 - clamp(c[i])) ; for (const j of [1, 2, 3]) { const bn = rig.bone[name + j + side]; if (!bn) continue; if (i === 0) bn.quaternion.copy(j === 1 ? euler(0.10 * curl, m * (0.10 + 0.35 * curl), -m * (0.22 + 0.42 * curl), 'XYZ') : euler(0, m * curl * 0.85, -m * curl * 0.10, 'XYZ')); else bn.quaternion.copy(euler(0, j === 1 ? -m * spread : 0, -m * curl * [0, 0.85, 1.0, 0.72][j], 'XYZ')); } });
    });
  }

  legs(o, list, lift) {
    const { rig, b } = this, Qh = this.w.hips;
    ['L', 'R'].forEach((side, si) => {
      const m = side === 'L' ? 1 : -1, key = si ? 'b' : 'a'; let A = V(), pole = V(), Qf = null, sum = 0;
      for (const [P, w] of list) {
        const s = P[key], [pt, yw, rl] = s.r, q = euler(pt * -1, m * yw, m * (rl || 0)), place = V(s.p[0] * m, s.p[1], s.p[2]); let ank;
        if (s.air) ank = V(place.x, place.y + b.hip + b.ank * 0.2, place.z).sub(V(0, b.hip, 0)).applyQuaternion(Qh).add(V(0, b.hip + P.hip[1] + lift, P.hip[2]));
        else if (s.heel) ank = V(place.x, 0.045 * b.u + lift, place.z); // the foot rests on its heel
        else if (s.flat) ank = V(place.x, 0.055 * b.u + lift, place.z); // the back of the foot lies on the ground
        else { const ball = V(0, 0, b.foot), pivot = pt < 0 ? ball : V(0, 0, -0.045 * b.u), rise = V(0, b.ank, 0).sub(pivot).applyQuaternion(q).add(pivot.clone().applyQuaternion(euler(0, m * yw, 0))); if (pt < 0) rise.y += b.ball * 0.0; ank = place.clone().add(rise); ank.y += s.up + lift; }
        A.addScaledVector(ank, w); pole.addScaledVector(V(s.k[0] * m, s.k[1], s.k[2]).normalize(), w); Qf = Qf ? Qf.slerp(s.air ? Qh.clone().multiply(q) : q, w / (sum + w)) : s.air ? Qh.clone().multiply(q) : q; sum += w; this['toe' + side] = (this['toe' + side] || 0);
      }
      const own = o.feet?.[side === 'L' ? 'left' : 'right']; if (own) A.lerp(this.local(own.to || own).add(V(0, b.ank, 0)), own.k ?? 1);
      const S = this.at('upperLeg' + side), d = A.clone().sub(S), len = clamp(d.length(), 0.12, b.leg * 0.9985); d.normalize(); const x = (b.th * b.th - b.sn * b.sn + len * len) / (2 * len), h = Math.sqrt(Math.max(0, b.th * b.th - x * x)); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-5) pole.set(0, 0, 1); pole.normalize();
      const knee = S.clone().addScaledVector(d, x).addScaledVector(pole, h), end = S.clone().addScaledVector(d, len), u = knee.clone().sub(S).normalize(), v = end.clone().sub(knee).normalize(), hinge = pole.clone().cross(d).normalize(); // +x for a knee that bends forwards
      const place = (dir) => { const by = dir.clone().negate(), bx = hinge.clone().addScaledVector(by, -hinge.dot(by)).normalize(); return basis(bx, by, bx.clone().cross(by)); };
      this.set('upperLeg' + side, place(u), 'hips'); const Qs = place(v); this.set('lowerLeg' + side, Qs, 'upperLeg' + side); let loose = 0, bend = 0; for (const [P, w] of list) if (P[key].loose !== undefined) { loose += w; bend = P[key].loose; } if (loose) Qf.slerp(Qs.clone().multiply(euler(bend, 0, 0)), loose); this.set('foot' + side, Qf, 'lowerLeg' + side); // loose: the foot goes on in the line of the shin this['knee' + side] = knee;
      let toe = 0; for (const [P, w] of list) { const s = P[key]; if (!s.air && !s.flat && !s.heel && s.r[0] < 0) toe += -clamp(-s.r[0], 0, s.tuck ? 1.25 : 0.95) * w; } rig.bone['toeBase' + side].quaternion.copy(euler(toe, 0, 0));
    });
  }

  // look: a point in the world (or something with head() or eye). The head goes first, the eyes do the rest.
  head(t, o, hd, Qc) {
    const { b, rig } = this; let yaw = 0, pitch = 0, far = 1; const look = o.look && this.target(o.look), at = this.at('neck').add(V(0, 0.17 * b.u, 0.05).applyQuaternion(Qc)); let kl = o.lookK ?? 1;
    if (look) { const d = this.local(look).sub(at).applyQuaternion(Qc.clone().invert()); far = d.length(); yaw = Math.atan2(d.x, d.z); pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)); if (Math.abs(yaw) > 2.3) kl *= 0.35; yaw = clamp(yaw, -1.5, 1.5) * kl; pitch = clamp(pitch, -0.85, 0.85) * kl; }
    const g = look ? 1 - 0.75 * kl : 1, hy = clamp(yaw * 0.74, -1.12, 1.12) + hd[1] * g + (o.turn || 0), hp = clamp(pitch * 0.66, -0.55, 0.55) + hd[0] * (look ? 1 - 0.65 * kl : 1) + (o.nod || 0), hz = hd[2] + (o.tilt || 0) - yaw * 0.05, n = 0.38;
    const Qn = Qc.clone().multiply(euler(hp * n, hy * n, hz * n)); this.set('neck', Qn, 'upperChest'); this.set('head', Qn.clone().multiply(euler(hp * (1 - n), hy * (1 - n), hz * (1 - n))), 'neck');
    // eyes: what is left of the way, small jumps every second or so, never frozen
    const beat = t * 0.85 + b.ph, i = Math.floor(beat), hop = (q, s) => (Math.abs(Math.sin((i + q) * 127.1 + s * 311.7) * 43758.5453) % 1 - 0.5), e = smooth(clamp((beat - i) * 9)), jx = lerp(hop(-1, 1), hop(0, 1), e) * 0.075, jy = lerp(hop(-1, 2), hop(0, 2), e) * 0.04;
    const [gx, gy] = o.gaze || [0, 0], ex = clamp((yaw - clamp(yaw * 0.74, -1.12, 1.12)) * 0.9 + (look ? 0 : -hd[1] * 0.15) + jx * (look ? 0.5 : 1) + gx, -0.36, 0.36), ey = clamp((pitch - clamp(pitch * 0.66, -0.55, 0.55)) * 0.6 + jy * 0.6 - gy, -0.20, 0.15), near = look && far < 1.2 ? 0.035 / Math.max(far, 0.35) * (1 - Math.min(1, Math.abs(ex) / 0.36)) : 0; // both eyes turn in a little for a near thing, but never so far that only the white is left
    this.eyes = [ex, ey]; for (const [s, m] of [['L', 1], ['R', -1]]) rig.bone['eye' + s].quaternion.copy(euler(ey, ex - m * near, 0));
  }
  target(x) { const p = typeof x === 'function' ? x() : x.head ? x.head() : x.eye ? (typeof x.eye === 'function' ? x.eye() : x.eye) : x; return p.isVector3 ? p : V(...p); }
  // where the person stands; call before solve(). The world is asked through this frame.
  place(o) { const s = this.size || 1; this.turnIn = euler(0, -(o.yaw || 0), 0); this.pos = V(o.x || 0, o.y || 0, o.z || 0); this.yaw = o.yaw || 0; this.scale = s; }
  local(p) { return (p.isVector3 ? p.clone() : V(...p)).sub(this.pos).applyQuaternion(this.turnIn).divideScalar(this.scale); }
}
