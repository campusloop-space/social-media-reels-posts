// Two people together: twoShot(kind, t, A, B, options) places both so that hands meet and bodies do not go through each other.
// A stands left, B right (seen from +z); yaw turns the pair, at [x, y, z] moves it. a and b hold further options for each one.
// It returns { mid, a, b }: mid is the point between the two heads, good for F.focus and F.cam.
import * as THREE from 'three';
import { lerp } from '/lib.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), HALF = Math.PI / 2;

// Everything a kind needs: w(x, y, z) is a place of the pair in the world, d(...) a direction, put(who, x, options) places one
function stage(t, A, B, { at = [0, 0, 0], yaw = 0, a = {}, b = {} }) {
  const c = at.isVector3 ? at.clone() : V(...at), w = (x, y = 0, z = 0) => V(x, y, z).applyAxisAngle(UP, yaw).add(c), d = (x, y, z) => V(x, y, z).applyAxisAngle(UP, yaw);
  const put = (P, x, z, turn, o = {}) => { const p = w(x, 0, z), own = P === A ? a : b; return P.at(t, { x: p.x, y: p.y, z: p.z, yaw: yaw + turn, ...o, ...(o.quick ? {} : own) }); };
  const mid = () => A.head().add(B.head()).multiplyScalar(0.5); return { w, d, put, done: () => ({ mid: mid(), a: A, b: B }), quickHead: (P) => P.head() };
}
const chest = (P, back, side, up = 0) => { const p = P.part('upperChest'), f = V(0, 0, 1).applyAxisAngle(UP, P.body.yaw), l = V(1, 0, 0).applyAxisAngle(UP, P.body.yaw); return p.addScaledVector(f, back).addScaledVector(l, side).add(V(0, up, 0)); };

const KINDS = {
  // standing face to face, looking at each other
  face(S, t, A, B, { gap = 0.95 }) { const place = () => { S.put(A, -gap / 2, 0, HALF, { quick: 1, pose: 'idle' }); S.put(B, gap / 2, 0, -HALF, { quick: 1, pose: 'idle' }); }; place(); const ha = A.head(), hb = B.head(); S.put(A, -gap / 2, 0, HALF, { pose: 'idle', look: hb }); S.put(B, gap / 2, 0, -HALF, { pose: 'idle', look: ha }); },
  // next to each other on the ground, both turned to +z
  ground(S, t, A, B, { gap = 0.62, look }) { const o = { quick: 1 }; S.put(A, -gap / 2, 0, 0.12, { pose: 'sitGround', ...o }); S.put(B, gap / 2, 0, -0.12, { pose: 'sitGround', ...o }); const ha = A.head(), hb = B.head(); S.put(A, -gap / 2, 0, 0.12, { pose: 'sitGround', look: look || hb }); S.put(B, gap / 2, 0, -0.12, { pose: 'sitGround', look: look || ha }); },
  // the head of A rests on the shoulder of B, both on the ground
  shoulder(S, t, A, B, { gap = 0.40, look }) { S.put(B, gap / 2, 0, -0.05, { pose: 'sitGround', look, lookK: 0.6 }); S.put(A, -gap / 2, 0, 0.05, { pose: 'sitGround', face: 'calm', lean: [0, 0, -0.20], tilt: -0.42, turn: 0.10 }); },
  // forehead to forehead; the taller one bends down
  foreheads(S, t, A, B, { pose = 'stand', hands = true }) {
    let gap = 0.52; const lean = [0.12, 0.12], nod = [0.26, 0.26], o = (i) => ({ pose, lean: [lean[i], 0, 0], nod: nod[i], tilt: i ? -0.05 : -0.05, float: 0 }), brow = (P) => P.onFace(0, 0.050, 0.030);
    const run = (more) => { S.put(A, -gap / 2, 0, HALF, { ...o(0), ...more }); S.put(B, gap / 2, 0, -HALF, { ...o(1), ...more }); };
    for (let i = 0; i < 6; i++) { run({ quick: 1 }); const p = brow(A), q = brow(B), high = p.y - q.y, i2 = high > 0 ? 0 : 1; lean[i2] = Math.min(0.75, lean[i2] + Math.abs(high) * 1.5); nod[i2] = Math.min(0.42, nod[i2] + Math.abs(high) * 0.35); nod[1 - i2] = Math.max(0.10, nod[1 - i2] - Math.abs(high) * 0.45); const d = q.sub(p); d.y = 0; const along = d.dot(S.d(1, 0, 0)); gap -= along - 0.012; }
    if (!hands) { run({ face: 'calm' }); return; }
    const y = lerp(A.part('hips').y, A.part('upperChest').y, 0.42), hold = (m, up) => ({ to: S.w(-up * m * 0.045 * 0, y - 0.015 * up, 0).add(S.d(-m * 0.075, 0, 0)), c: [0.4, 0.55, 0.6, 0.6, 0.65] }); joined(S, t, A, B, { gap, y, z: 0.085, a: { ...o(0), face: 'calm' }, b: { ...o(1), face: 'calm' }, hold });
  },
  // both hands held between them
  hands(S, t, A, B, { gap = 0.66, y }) { S.put(A, -gap / 2, 0, HALF, { quick: 1, pose: 'holdHands' }); S.put(B, gap / 2, 0, -HALF, { quick: 1, pose: 'holdHands' }); const ha = A.head(), hb = B.head(); joined(S, t, A, B, { gap, y: y ?? lerp(A.part('hips').y, A.part('upperChest').y, 0.62), z: 0.10, a: { pose: 'holdHands', look: hb }, b: { pose: 'holdHands', look: ha } }); },
  // side by side, one hand in the other; walk: speed. Both look to +z
  sideHands(S, t, A, B, { gap = 0.50, walk, look }) {
    const pose = walk ? 'walk' : 'stand', o = { pose, walk, look, lookK: 0.7, float: 0 }; S.put(A, -gap / 2, 0, 0, { ...o, quick: 1 }); const y = A.part('upperArmL').y - 0.46 * A.body.b.u, sway = walk ? 0.05 * Math.sin(t * walk * 3.4) : 0.006 * Math.sin(t * 1.3), p = S.w(0, y, 0.05 + sway);
    S.put(A, -gap / 2, 0, 0, { ...o, hands: { left: { to: p.clone().add(S.d(-0.018, 0.055, -0.005)), f: S.d(0.10, -1, 0.15), n: S.d(0.9, 0, -0.35), p: S.d(-0.3, 0, -1), c: [0.45, 0.65, 0.7, 0.75, 0.8] } } }); S.put(B, gap / 2, 0, 0, { ...o, hands: { right: { to: p.clone().add(S.d(0.018, 0.045, 0.010)), f: S.d(-0.10, -1, 0.25), n: S.d(-0.9, 0, 0.35), p: S.d(0.3, 0, -1), c: [0.5, 0.65, 0.7, 0.75, 0.8] } } });
  },
  // a hug: the taller one holds the shoulders, the other one the back
  hug(S, t, A, B, { gap = 0.245 }) {
    const base = (i) => ({ pose: 'stand', lean: [0.07, 0, 0], tilt: i ? 0.16 : 0.16, turn: i ? 0.22 : 0.22, nod: 0.10, float: 0 }), z = [0.055, -0.055]; S.put(A, -gap / 2, z[0], HALF, { ...base(0), quick: 1 }); S.put(B, gap / 2, z[1], -HALF, { ...base(1), quick: 1 }); const tall = A.head().y > B.head().y ? A : B, low = tall === A ? B : A;
    const arms = (P, O, high) => { const f = P === A ? 1 : -1, l = P === A ? -1 : 1, one = (side, dy, dx) => { const m = side === 'left' ? 1 : -1, to = chest(O, -0.150, -m * dx, dy); return { to, f: S.d(-f * 0.10, high ? -0.12 : 0.14, -l * m), n: S.d(-f, 0, 0), p: S.d(-f * 0.10, high ? -0.35 : -0.9, l * m), c: [0.10, 0.16, 0.18, 0.2, 0.22] }; }; return high ? { left: one('left', 0.095, 0.050), right: one('right', 0.035, 0.050) } : { left: one('left', -0.075, 0.060), right: one('right', -0.125, 0.060) }; };
    const HA = arms(A, B, tall === A), HB = arms(B, A, tall === B); S.put(A, -gap / 2, z[0], HALF, { ...base(0), face: 'calm', hands: HA }); S.put(B, gap / 2, z[1], -HALF, { ...base(1), face: 'calm', hands: HB }); return low;
  },
  // A lays a hand on the cheek of B; far: the hand on the side away from +z; both: B holds that hand
  cheek(S, t, A, B, { gap = 0.60, both = false, far = false }) {
    S.put(A, -gap / 2, 0, HALF, { quick: 1, pose: 'stand' }); const m = far ? -1 : 1, ha = A.head(); S.put(B, gap / 2, 0, -HALF, { quick: 1, pose: 'stand', look: ha, tilt: 0.10 * m }); const hb = B.head(), up = 0.004 * Math.sin(t * 1.4), side = (h) => (far ? { left: h } : { right: h }), other = (h) => (far ? { right: h } : { left: h });
    const wrist = B.onFace(m * 0.086, -0.146 + up, 0.034), f = B.faceDir(-m * 0.06, 0.80, -0.62), n = B.faceDir(-m, 0.10, -0.10); S.put(A, -gap / 2, 0, HALF, { pose: 'stand', look: hb, face: 'love', hands: side({ to: wrist, f, n, p: S.d(0, -1, m * 0.35), c: [0.02, 0.16, 0.18, 0.2, 0.24] }) });
    S.put(B, gap / 2, 0, -HALF, { pose: 'stand', look: ha, tilt: 0.10 * m, face: 'love', ...(both ? { hands: other({ to: B.onFace(m * 0.118, -0.150 + up, 0.006), f: B.faceDir(-m * 0.10, 0.9, -0.1), n: B.faceDir(-m, 0, 0.1), p: S.d(0, -1, m * 0.4), c: [0.2, 0.3, 0.32, 0.35, 0.4] }) } : {}) });
  },
};
// two pairs of hands that lie in each other at height y: A below with the palms up, B above
function joined(S, t, A, B, { gap, y, z, a, b }) {
  const beat = 0.003 * Math.sin(t * 1.5), set = (m, zz) => ({ A: { to: S.w(-0.085, y - 0.020 + beat, zz), f: S.d(1, 0.06, 0), n: S.d(0, 1, -0.15 * m), p: S.d(-0.2, -1, m * 0.8), c: [0.45, 0.42, 0.46, 0.5, 0.55] }, B: { to: S.w(0.085, y + 0.022 + beat, zz), f: S.d(-1, -0.04, 0), n: S.d(0, -1, 0), p: S.d(0.2, -1, m * 0.8), c: [0.40, 0.40, 0.44, 0.48, 0.52] } }), near = set(1, z), far = set(-1, -z);
  S.put(A, -gap / 2, 0, HALF, { ...a, hands: { right: near.A, left: far.A } }); S.put(B, gap / 2, 0, -HALF, { ...b, hands: { left: near.B, right: far.B } });
}
export function twoShot(kind, t, A, B, options = {}) { const make = KINDS[kind]; if (!make) throw new Error('no twoShot ' + kind + '; known: ' + Object.keys(KINDS).join(', ')); const S = stage(t, A, B, options); make(S, t, A, B, options); return S.done(); }
twoShot.kinds = Object.keys(KINDS);
