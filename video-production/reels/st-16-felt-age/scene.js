// ST16. An ID card that shows the age you feel. Meera is twenty and reads sixty-one; amma is sixty-one and reads nine, because every winter she learns one new thing.
import { stage, THREE, V, clamp, lerp, inv, ss, smooth, outCubic, outBack, poseOf } from '/aura.js';
import * as P from './props.js';

const PI = Math.PI, H = PI / 2, Sn = Math.sin, Cs = Math.cos;
const ROOM = { top: '#ffd9a0', mid: '#ffe0b4', low: '#ffe6bc', stars: 0, fog: '#f6d3a4', fogD: 0.004, hemi: '#fff0dc', ground: '#8a5a3a', hemiK: 0.78, key: '#fff0cc', keyK: 1.35, rim: '#ffe0b0', rimK: 0.6, warm: '#ff9a5a', warmK: 0.4 };
const DAY = { ...ROOM, top: '#5fa8ee', mid: '#b9dcf4', low: '#fff0cc', fog: '#f0dcb8', fogD: 0.005, hemiK: 0.74, keyK: 1.5 };
const WORN = { ...DAY, top: '#8fa9c0', mid: '#cdd2cc', low: '#f0e0c4', fog: '#dccfb8', hemi: '#eee8e0', key: '#ffe9c8', keyK: 1.2 };
const GOLD = { ...ROOM, top: '#5a78cc', mid: '#ffc27a', low: '#ffe2a0', fog: '#ffc98a', fogD: 0.006, hemi: '#ffe4c4', ground: '#9a5a38', hemiK: 0.62, key: '#ffc67a', keyK: 1.75, rim: '#ffb060', rimK: 1.2, warm: '#ff8a4a', warmK: 0.5 };
const ROSE = { ...GOLD, top: '#4a4aa8', mid: '#ff9a6a', low: '#ffd486', fog: '#ffa878', fogD: 0.007, key: '#ffb060', keyK: 1.7, rim: '#ff9a5a', rimK: 1.4 };
const LAST_SUN = { ...ROSE, top: '#3a3f9e', mid: '#ff7a68', low: '#ffd070', fog: '#ff9a78', fogD: 0.008, hemiK: 0.6, keyK: 1.35, rimK: 0.7 };
const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, typeof a[n] === 'number' ? lerp(a[n], b[n], k) : '#' + new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), k).getHexString()]));

export async function build(ctx) {
  const A = stage(ctx, { place: 'sky', palette: GOLD }), { scene } = A, lines = Object.fromEntries(ctx.script.lines.map((l) => [l.id, l])), T = (id) => Math.max(0, lines[id].at - 0.12), W = (id, k) => lines[id].at + lines[id].secs * k, LAST = ctx.script.duration;
  const own = (o) => { A.own(o.g || o); return o; }, at = (o, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };
  const grab = (w, k, p, o) => P.reach(w, k, p.isVector3 ? p : V(...p), o), go = (k, a, b) => smooth(inv(a, b, k)), bump = (k, a, b) => Sn(clamp((k - a) / (b - a)) * PI), light = (t, x, y, z, { k = 3.4, color = '#ffe2bc', face = [0.5, 1.9, 2.6], size = 5, ...o } = {}) => A.lit(V(x, y, z), size, { face, k, color, ...o }, t);
  const look = (t, o = {}) => A.look(t, { exposure: 1.06, bloom: 0.5, vig: 0.45, dark: ss(LAST - 0.5, LAST - 0.02, t), ...o }), S = (a, b, fn) => A.shot(a, b, (t, k) => fn(t, k, t - a));
  const flaps = (card, t, first, list, d = 0.2) => { let a = first; for (const [t0, b] of list) { if (t < t0) break; if (t < t0 + d) return card.set(a, b, (t - t0) / d); a = b; } return card.set(a); };
  const gaze = (w, x, y, z, k = 1) => { w.root.updateMatrixWorld(true); const p = w.torso.worldToLocal(V(x, y, z)).sub(V(0, 0.95, 0)); w.head.rotation.set(clamp(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.75, 0.75) * k, clamp(Math.atan2(p.x, p.z), -1.15, 1.15) * k, w.head.rotation.z); };
  const onTorso = (o, w, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { w.root.updateMatrixWorld(true); o.visible = true; o.position.copy(w.torso.localToWorld(V(x, y, z))); o.quaternion.copy(w.torso.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); o.scale.setScalar(s); return o; };
  const inHand = (o, w, k, rx = 0, ry = 0, rz = 0, s = 1) => { w.root.updateMatrixWorld(true); o.visible = true; o.position.copy(w.hand[k].localToWorld(V(0, -0.07, 0.05))); o.quaternion.copy(w.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); o.scale.setScalar(s); return o; };

  // ---- places, people, things ----
  const cor = own(P.corridor(scene)), viva = own(P.vivaWall(scene)), stair = own(P.stairs(scene)), stg = own(P.hall(scene)), mess = own(P.kitchen(scene)), cam = own(P.campus(scene)), sun = own(new P.Sun());
  const meera = P.meeraActor(A), amma = P.ammaActor(A), kabir = P.kabirActor(A), kabir46 = P.kabirActor(A, true), aarav = P.aaravActor(A), fy = [0, 1, 2, 3, 4].map((i) => P.firstYearActor(A, i)), guest = P.guestActor(A), gran = P.oldTimer(A), guard = A.actor('guard', 'guard'), all = [meera, amma, kabir, kabir46, aarav, ...fy, guest, gran];
  const bike = own(new P.Bicycle('RANI')), aud = own(new P.Audience()), stick = own(P.cane()), quilt = own(P.quilt()), page = own(P.sheetOf('PAGE/*40*/OF 90', 0.5, 0.66)), heap = own(P.pile(40)), board = own(P.rotiBoard()), clock = own(P.deskClock(0.2)), mic = own(P.micBeard()), files = own(P.folders()), sheets = [0, 1, 2].map((i) => own(P.sheetOf(['PLAN/FOR THE/PLAN', 'TO DO:/SLEEP', 'FORM/27 B'][i], 0.42, 0.56))), phones = [own(P.phone('#ff5a7a')), own(P.phone('#3f9fe0'))], pen = own(P.pen()), tray = own(P.tray()), ladle = own(P.ladle()), lolly = own(P.lolly()), fingers = own(P.countingHand()), glasses = own(P.specs()), birds = [0, 1, 2, 3, 4].map(() => own(P.pigeon())), flock = own(P.birds(9)), gate = own(P.barrier()), puffs = own(new P.Puffs(16)), bigTree = own(P.tree(1.5, 1));
  // every frame starts from the same state, whichever frame was drawn before
  A.each = () => { all.forEach((w) => { w.card.place().feel({}).set(w === amma ? 9 : w === gran ? 80 : 19); w.card.show(true); }); birds.forEach((b) => { b.children[0].rotation.x = 0; }); phones.forEach((p) => p.ring.forEach((r) => { r.visible = false; })); mic.head.rotation.z = 0; amma.pan.position.y = 0.43; amma.pan.rotation.set(0, 0, 0); meera.dress(); amma.dress(); cam.far.visible = cam.bushes.visible = cam.near.visible = true; for (const h of [cam.mess, cam.lib, cam.hostel]) h.visible = false; mess.front.visible = mess.back.visible = stg.front.visible = stg.back.visible = true; viva.leaf.rotation.y = 0; mic.beard.scale.setScalar(1); };
  const inside = (o, p = ROOM) => { A.paint(p); A.on(o.g); };

  // ---- acting that returns ----
  const stairSit = (t, o = {}) => ({ ...poseOf('stand', t), hipL: 1.85, hipR: 1.85, kneeL: 1.85, kneeR: 1.85, splay: 0.12, toeL: 0, toeR: 0, armL: [0.75, 0.15, -0.2], armR: [0.75, 0.15, -0.2], elbowL: 0.7, elbowR: 0.7, lean: 0.12 + 0.02 * Sn(t * 2), ...o });
  const child = (t, i, j, x, yaw, o = {}) => { const p = stair.sit(j, x); A.put(fy[i], t + i, { x: p.x, y: p.y, z: p.z, yaw, pose: stairSit(t + i, o.pose), face: o.face || { mouth: 'sip', eyes: 1.1, browY: 0.4 } }); gaze(fy[i], ...(o.at || [0, 2.5, -1.7])); };
  const run = (t, o = {}) => ({ ...poseOf('run', t), ...o }), plane = (t, k = 1) => ({ armL: [0.1, 1.42 * k, 0], armR: [0.1, 1.42 * k, 0], elbowL: 0.12, elbowR: 0.12, roll: 0.13 * Sn(t * 3.1), lean: 0.16, headX: -0.14 });
  const onCounter = (t, o = {}) => A.put(amma, t, { x: 1.0, y: P.COUNTER - 0.43, z: 0.08, yaw: o.yaw || 0, pose: { ...poseOf('stand', t), hipL: 1.5, hipR: 1.5, kneeL: 1.4 + 0.38 * Sn(t * 5.5), kneeR: 1.4 - 0.38 * Sn(t * 5.5), toeL: -0.2, toeR: -0.2, lean: 0.03 + 0.015 * Sn(t * 2.2), armL: [0.35, 0.14, 0], armR: [0.35, 0.14, 0], elbowL: 0.25, elbowR: 0.25, ...o.pose }, face: o.face || { mouth: 'grin', eyes: 0.95, browY: 0.3, blush: 0.6 } });
  // amma in the saddle; x is how far the bicycle has gone
  const ride = (t, { x, z = 0, roll = 0, steer = 0, ring = 0, wind = 0.4, feet = 0, lean = 0.12, hands = true, wag = 0, face = {}, crank = null, pan = [0, 0], yaw = H }) => { bike.at(t, { x, z, yaw, roll, steer, dist: x, wind, ring, crank }); A.put(amma, t, { face: { blush: 0.65, ...face } }); P.mount(amma, bike, { feet, lean, hands, wag }); amma.dress({ pan: true, sit: 1, wind, t }); amma.pan.rotation.set(pan[1], 0, pan[0]); };
  const holdSaddle = (t, { back = 0, side = 0.5, face, pose = {}, wind = 0.5 } = {}) => { const p = bike.p(-side, 0, -0.9 - back); p.y = 0; A.put(meera, t, { x: p.x, z: p.z, yaw: bike.g.rotation.y, pose: { ...run(t), ...pose }, face }); meera.dress({ wind, t }); if (back < 0.05) grab(meera, 'L', bike.p(-0.15, 1.03, -0.57), { out: 0.8 }); };
  const trail = (t, xAt, z = 0, k = 1) => puffs.each((i) => { const q = P.frac(t * 1.3 + i / 16), s = t - q * 0.75, x = xAt(s) - 0.75; return [x + 0.2 * Sn(i * 7), 0.06 + 0.42 * q, z + 0.35 * Sn(i * 12.9), 0.16 + 0.75 * q, 0.34 * (1 - q) * k, '#ffe2b0']; });
  const sunBehind = (eye, p, m, r, t, k = 1) => { const e = V(...eye), q = e.clone().addScaledVector(p.clone().sub(e), m); sun.at(q, r * e.distanceTo(q), e, t, k); return q; }, house = (h, x, z, ry = 0, s = 1) => at(h, x, 0, z, ry, s), EVE = [11, 5.2, 5];

  // 1a  A card as wide as his chest. The flaps rattle, he can hardly look over it, then he yawns, and so does his photo.
  const c1 = W('n1', 0.56); S(0, c1, (t, k) => {
    inside(cor); const w = fy[0], y = go(k, 0.5, 0.72), c = w.card; A.put(w, t, { yaw: 0.06 * Sn(t * 1.6), pose: { ...poseOf('stand', t), headX: -0.26 * y, headZ: 0.09 * Sn(t * 2.2) + 0.06, lean: -0.06 * y }, face: { mouth: y > 0.35 ? 'scream' : 'flat', eyes: lerp(0.44, 0.05, y), brow: -0.6, browY: 0.3 + 0.5 * y } });
    c.place({ y: lerp(0.5, 0.43, y), z: 0.5, s: 0.56, rx: -0.1, rz: 0.03 * Sn(t * 9) }); c.feel(y > 0.6 ? { mouth: 'scream', eyes: 0.05, brow: -0.6 } : { mouth: 'flat', eyes: 0.45, brow: -0.6 }); flaps(c, t, 19, [[-0.17, 20], [0.24, 27], [0.52, 34], [1.2, 41]]); w.root.updateMatrixWorld(true); for (const [q, s] of [['L', 1], ['R', -1]]) grab(w, q, c.g.localToWorld(V(s * 0.5, -0.16, 0.0)), { out: 0.7 });
    light(t, 0, 0.6, 0.2, { k: 3.2, face: [0.5, 1.5, 2.2], size: 3.4 }); A.cam(t, [lerp(0.1, -0.06, k), lerp(1.34, 1.5, y), lerp(1.98, 2.12, k)], [0, lerp(1.11, 1.13, y), 0.2]); return look(t);
  });
  // 1b  Three neighbours on the same morning: seven with a lolly, eighty-three asleep on her feet, twenty-nine and counting.
  S(c1, T('n2'), (t, k, q) => {
    inside(cor); A.put(fy[2], t, { x: -0.66, z: 0.25, yaw: 0.22, y: 0.1 * Math.abs(Sn(t * 7)), pose: { ...poseOf('stand', t), armL: [0.4, 0.5], elbowL: 0.9, hipL: 0.2 * Sn(t * 7), headZ: 0.12 * Sn(t * 7) }, face: { mouth: 'grin', eyes: 1.05, browY: 0.5, blush: 0.6 } }); fy[2].card.place({ s: 0.6, y: 0.2, rz: 0.08 * Sn(t * 7) }).set(7); grab(fy[2], 'R', [-1.0, 1.5, 0.66]); inHand(lolly, fy[2], 'R', 0, 0, -0.2);
    const nod = 0.42 + 0.1 * Sn(t * 2.4); A.put(fy[1], t, { x: 0.06, z: -0.1, yaw: 0, pose: { ...poseOf('stand', t), headX: nod, headZ: 0.34, lean: 0.1, roll: -0.08 }, face: { mouth: 'sip', eyes: 0.04, brow: -0.3 } }); fy[1].card.place({ s: 0.6, y: 0.16 }); flaps(fy[1].card, q, 81, [[0.35, 82], [0.95, 83]]); A.put(fy[3], t, { x: 0.74, z: 0.2, yaw: -0.24, pose: { ...poseOf('stand', t), armR: [0.9, 0.1, -0.5], elbowR: 1.3, headX: 0.3 }, face: { mouth: 'worry', eyes: 1.1, brow: -0.7, lookY: 0.7 } }); flaps(fy[3].card.place({ s: 0.6, y: 0.2 }), q, 29, [[0.2, 30], [0.7, 31], [1.2, 32]]);
    A.put(fy[4], t, { x: -0.35, z: -6.2 + q * 0.9, pose: 'walk', face: 'worry' }); fy[4].card.set(52); A.put(fy[0], t, { x: 0.9, z: -7.6 + q * 0.9, pose: 'walk', face: 'flat' }); fy[0].card.set(41); light(t, 0, 1, 0, { k: 3.4, face: [0.4, 1.5, 2.8] }); A.cam(t, [lerp(-0.45, 0.35, k), 1.6, lerp(5.35, 5.0, k)], [lerp(-0.06, 0.06, k), 1.0, 0]); return look(t);
  });

  // 2  The same door, twice. Twenty goes in. Forty-six comes out, with a shawl and a stick.
  const c2 = W('n2', 0.42), door = (t, o, x = 1.4) => { inside(viva); viva.leaf.rotation.y = 1.4 * o; A.cam(t, [0.45, 1.75, 5.2], [0.42, 1.5, 0], { loose: 0.008 }); return x; }, waiter = (t, a) => A.put(fy[2], t, { x: 1.4, y: 0.16, z: 0.52, yaw: -0.35, pose: { ...poseOf('sit', t, true), lean: -0.16 * a, armL: [0.6 + a, 0.2, -0.2], armR: [0.6 + a, 0.2, -0.2] }, face: a > 0.3 ? { mouth: 'scream', eyes: 1.25, browY: 0.8, brow: -0.6 } : { mouth: 'worry', eyes: 1, brow: -0.6, lookX: -0.7 } });
  S(T('n2'), c2, (t, k) => {
    const g = go(k, 0.46, 0.92), turn = go(k, 0.4, 0.58), o = go(k, 0.14, 0.36) * (1 - go(k, 0.9, 1)); door(t, o); waiter(t, 0); fy[2].card.set(19); A.put(kabir, t, { x: P.DOOR.x, z: lerp(0.95, -1.7, g), yaw: PI * turn, pose: { ...poseOf(g > 0 ? 'walk' : 'stand', t * 1.7), ...(k < 0.45 && { armL: [0.95, 0.35, -0.3], elbowL: 1.45 }) }, face: { mouth: 'grin', eyes: 0.95, browY: 0.4, blush: 0.5 } }); kabir.card.place({ s: 0.54, y: 0.42, z: 0.26 }).set(20); light(t, 0.3, 1, 0.6, { k: 3.2 }); return look(t);
  });
  S(c2, T('n3'), (t, k, q) => {
    const o = outBack(inv(0.02, 0.22, k)), g = go(k, 0.12, 0.46), x = P.DOOR.x, z = lerp(-1.1, 0.7, g), s = go(k, 0.5, 0.62); door(t, clamp(o, 0, 1.08)); waiter(t, s); flaps(fy[2].card.place({ y: 0.17 + 0.16 * bump(k, 0.56, 0.8) }), t, 19, [[W('n2', 0.86), 33]]); A.put(kabir46, t, { x, z, yaw: 0.1, pose: { ...poseOf(g < 1 ? 'walk' : 'stand', t * 0.8), lean: 0.24, headX: -0.12, headZ: 0.05 * Sn(t * 9), armL: [0.1, 0.12], elbowL: 0.6 }, face: { mouth: 'worry', eyes: lerp(0.5, 0.72, s), brow: -0.8, browY: 0.2 } });
    kabir46.card.place({ s: 0.56, y: 0.48, z: 0.42 }).run([20, 27, 33, 40, 46], inv(W('n2', 0.58), W('n2', 0.84), t)); const p = [x - 0.42, 0, z + 0.36 + 0.05 * Sn(t * 6) * (1 - g)]; at(stick, ...p); grab(kabir46, 'R', [p[0], 1.02, p[2] - 0.04]); puffs.each((i) => { const u = clamp(q / 1.1 - i * 0.02); return [x + 0.7 * Sn(i * 5) * (0.5 + u), 0.2 + 2.3 * P.frac(i * 0.37) + 0.3 * u, -0.1 + 1.0 * u, 0.3 + 1.0 * u, 0.5 * (1 - u) * inv(0, 0.1, q), '#ffe9cc']; }); light(t, 0.3, 1, 0.8, { k: 3.6 }); return look(t);
  });

  // 3a  An old man of second year speaks. Four children listen.
  const c3 = W('n3', 0.5), wise = (t, o = {}) => { const p = stair.sit(4, 0); A.put(aarav, t, { x: 0, y: p.y, z: p.z, pose: stairSit(t, { lean: 0.02, headY: -0.3, headX: -0.12, ...o.pose }), face: o.face || { mouth: Sn(t * 13) > -0.2 ? 'talk' : 'smirk', eyes: 0.62, browY: 0.5, lookX: -0.5 } }); if (o.point !== 0) grab(aarav, 'R', [-0.92, 2.42 + 0.05 * Sn(t * 3), p.z + 0.55], { out: 0.9 }); return p; };
  S(T('n3'), c3, (t, k, q) => {
    inside(stair); wise(t); aarav.card.place({ y: 0.36, s: 0.54, z: 0.3 }); flaps(aarav.card, q, 24, [[0.2, 38], [0.95, 47], [1.4, 55]]); child(t, 0, 1, -1.0, 0.75); child(t, 1, 2, 1.12, -0.7); child(t, 2, 0, -0.35, 0.5, { pose: { armL: [1.1, 0.1, -0.6], armR: [1.1, 0.1, -0.6], elbowL: 1.9, elbowR: 1.9 } }); child(t, 4, 0, 0.8, -0.5); [17, 18, 0, 0, 18].forEach((n, i) => n && fy[i].card.set(n)); fy[2].card.set(18);
    light(t, 0, 1.6, -0.6, { k: 3.6, face: [0.4, 1.4, 2.4], size: 5 }); const e = smooth(k); A.cam(t, [lerp(0.7, 0.3, e), lerp(1.75, 2.1, e), lerp(4.6, 3.3, e)], [lerp(0.05, 0.02, e), lerp(1.2, 1.55, e), -1.2]); return look(t);
  });
  // 3b  Seventy-one. A first year has brought a blanket for his knees.
  S(c3, T('n4'), (t, k) => {
    inside(stair); const d = go(k, 0.42, 0.62), p = wise(t, { point: k < 0.72 ? 1 : 0, pose: { headY: lerp(-0.3, 0.1, go(k, 0.62, 0.75)), headX: lerp(-0.12, 0.16, go(k, 0.62, 0.75)) }, face: k > 0.66 ? { mouth: 'smirk', eyes: 0.5, browY: 0.5, lookY: 0.4, blush: 0.6 } : null }); aarav.card.place({ y: lerp(0.47, 0.41, d), s: 0.52, z: lerp(0.36, 0.7, d), rx: -0.12 }).run([55, 60, 66, 71], inv(W('n3', 0.6), W('n3', 0.86), t));
    A.put(fy[4], t, { x: 0.98, y: 1.2, z: p.z + 0.3, yaw: -1.55, pose: { ...poseOf('stand', t), lean: 0.2 + 0.2 * d }, face: { mouth: 'smirk', eyes: 0.9, browY: 0.5, brow: -0.3, blush: 0.6 } }); gaze(fy[4], 0, 2.0, p.z + 0.3); fy[4].card.show(false); at(quilt, 0, p.y + lerp(0.95, 0.42, d), p.z + lerp(0.22, 0.06, d), 0, 1, lerp(-0.7, -0.24, d) + 0.05 * Sn(t * 8) * (1 - d)); for (const [h, z] of [['L', 0.2], ['R', 0.45]]) grab(fy[4], h, quilt.localToWorld(V(0.42, 0.02, z)));
    light(t, 0, 2, -0.8, { k: 3.4, face: [0.5, 1.2, 2.2], size: 4 }); A.cam(t, [lerp(0.1, -0.2, k), 2.32, lerp(1.05, 0.9, k)], [0.16, lerp(1.98, 1.95, k), p.z]); return look(t);
  });

  // 4a  Youth Day. The guest wears flowers up to his ears and is on page forty of ninety.
  const c4 = W('n4', 0.48), speaker = (t, o = {}) => { A.put(guest, t, { y: 0.32, z: 0.26, pose: { ...poseOf('stand', t), headY: 0.12 * Sn(t * 1.7), headX: 0.04 * Sn(t * 5), ...o.pose }, face: o.face || { mouth: Sn(t * 12) > -0.3 ? 'talk' : 'grin', eyes: 1.05, browY: 0.5 + 0.3 * Sn(t * 4), blush: 0.6 } }); at(mic, -0.2, 1.19 + 0.44, 1.02, 0.1, 1.35); guest.card.place({ y: 0.27, z: 0.42, s: 0.48 }); };
  S(T('n4'), c4, (t, k) => {
    inside(stg); stg.front.visible = false; aud.at(t, -9); speaker(t); guest.card.set(58); mic.beard.scale.setScalar(0.25); at(heap, 0.52, 1.19, 0.95, 0.2, 0.9); const u = go(k, 0.1, 0.4); at(page, lerp(0.7, 0.62, u), lerp(1.7, 2.35, u), 0.85, -0.12, 1, -0.1, 0.06 * Sn(t * 5)); grab(guest, 'L', page.localToWorld(V(0, -0.3, 0))); grab(guest, 'R', [-0.72, 1.75 + 0.22 * Math.abs(Sn(t * 4)), 0.8]);
    light(t, 0, 1.4, 0.8, { k: 4, face: [0.4, 1.8, 3.2], size: 6 }); A.cam(t, [lerp(0.95, 0.55, k), 1.55, lerp(6.6, 5.7, k)], [0.1, lerp(2.1, 1.98, k), 0]); return look(t);
  });
  // 4b  Three hours later. The clock spins, the pile grows, and the microphone has a beard.
  S(c4, T('n5'), (t, k) => {
    inside(stg); stg.front.visible = false; speaker(t, { pose: { headY: 0.35 } }); const h = inv(0.12, 0.85, k), e = smooth(h); guest.card.run([58, 62, 66, 70], h); mic.beard.scale.set(lerp(0.3, 1, e), lerp(0.15, 1.5, outBack(h)), 1); mic.head.rotation.z = 0.05 * Sn(t * 6); at(heap, 0.5, 1.19, 1.0, 0.25, 1); heap.scale.y = lerp(0.35, 1.15, e); clock.at(9 + 3 * e); at(clock, -0.56, 1.19, 1.1, 0.35, 1.05);
    const f = P.frac(k * 3.2), pf = smooth(f); at(page, lerp(-0.05, 0.46, pf), lerp(1.95, 1.25 + heap.scale.y * 0.62, pf), 1.12, 0.2, 0.8, lerp(-0.15, -1.45, pf ** 3)); grab(guest, 'L', page.localToWorld(V(0, 0.3, 0)));
    light(t, 0, 1.4, 0.9, { k: 3.8, face: [0.9, 1.1, 2.4], size: 4 }); A.cam(t, [lerp(1.0, 0.62, k), 2.0, lerp(3.75, 3.4, k)], [lerp(-0.02, -0.08, k), 1.6, 0.9]); return look(t);
  });
  // 5  From the stage: the whole hall turns white, row after row, away from us. In the aisle somebody already feeds pigeons.
  S(T('n5'), T('n6'), (t, k) => {
    inside(stg, { ...ROOM, hemiK: 0.86 }); stg.back.visible = false; speaker(t); guest.card.set(70); const f = lerp(-1, 11.8, inv(W('n5', 0.02), W('n5', 0.95), t)); aud.at(t, f); const z = 8.0, y = 0.0, u = go(f, 3, 4.6); if (u > 0) { A.put(gran, t, { x: -0.02, y: y - 0.3 * (1 - u), z, yaw: PI + 0.25, pose: { ...poseOf('stand', t), lean: 0.3, armR: [0.7 + 0.35 * Sn(t * 6), 0.35], elbowR: 0.5, headX: 0.15 }, face: { mouth: 'smirk', eyes: 0.6, browY: 0.4 } }); gran.root.scale.setScalar(0.9 * outBack(u)); birds.slice(0, 4).forEach((b, i) => { at(b, [-0.5, 0.2, 0.5, -0.12][i], y - 0.22, z - [1.0, 1.3, 0.8, 1.75][i], i * 1.7, 1.25 * u); b.at(t, { turn: 0.5 * Sn(t * 4 + i) }); b.children[0].rotation.x = 0.5 * Math.max(0, Sn(t * 9 + i * 2)); }); }
    light(t, 0, 0.6, 7, { k: 2.4, face: [0.4, 3, -3.5], size: 10, key: [-4, 15, -9] }); A.cam(t, [lerp(0.62, 0.78, k), lerp(2.45, 2.65, k), lerp(-1.75, -1.4, k)], [lerp(-0.1, 0.02, k), 0.75, 7]); return look(t, { exposure: 1.0 });
  });

  // 6a  Meera bends for a pen. Her back says no. The pen rolls away and she lets it go.
  const XD = -26, c6 = W('n6', 0.5), quad = (p = DAY) => { A.paint(p); A.on(cam.g); };
  S(T('n6'), c6, (t, k) => {
    quad(); house(cam.lib, XD + 1.5, -13); const b = bump(k, 0.06, 0.86), hurt = go(k, 0.42, 0.52), roll = go(k, 0.36, 1); A.put(meera, t, { x: XD, z: 0.1, yaw: 0.12, pose: { ...poseOf('stand', t), lean: 0.6 * b, hipL: 0.5 * b, hipR: 0.5 * b, kneeL: 0.6 * b, kneeR: 0.6 * b, armL: [0.7, 0.05, -0.5], elbowL: 1.5 }, face: hurt > 0.4 ? { mouth: 'worry', eyes: 0.42, brow: -0.9, browY: 0.4 } : { mouth: 'flat', eyes: 0.9, lookY: 0.6 } }); meera.dress({ pack: true, card: false, wind: 0.05, t }); at(pen, XD - 0.2 - 1.0 * roll * roll, 0.02, 0.95, 0.5, 1.5); pen.children[0].parent.rotation.x = 0;
    onTorso(files, meera, 0.3, 0.12, 0.36, 0.1, 0.1, 0.04, 0.82); meera.head.rotation.set(-0.34 * b, -0.1 - 0.35 * roll, 0.12 * hurt); const back = meera.torso.localToWorld(V(-0.3, 0.06, -0.24)), down = V(pen.position.x + 0.1, 0.45, 0.75); grab(meera, 'R', down.lerp(back, hurt), { out: lerp(0.4, 1.4, hurt) }); light(t, XD, 1, 0.4, { k: 3 }); A.cam(t, [XD + lerp(0.4, 0.15, k), 1.05, lerp(4.0, 3.75, k)], [XD - 0.06, 1.0, 0.2]); return look(t);
  });
  // 6b  Her card first, then her face. Two phones ring.
  S(c6, T('n7'), (t, k) => {
    quad(); house(cam.lib, XD + 1.5, -13); const u = go(k, 0.34, 0.64); A.put(meera, t, { x: XD, z: 0.1, yaw: 0.08, pose: { ...poseOf('stand', t), headZ: 0.12, headX: 0.04, armL: [0.7, 0.05, -0.5], elbowL: 1.5, lean: 0.05 }, face: { mouth: 'flat', eyes: 0.5, brow: -0.7, browY: 0.1, lookY: 0.2 } }); meera.dress({ pack: true, card: true, wind: 0.06, t }); meera.card.place({ y: 0.4, x: -0.1, z: 0.25, s: 0.5, rz: 0.03 * Sn(t * 5) }).run([20, 34, 47, 61], inv(W('n6', 0.6), W('n6', 0.86), t)); meera.card.feel({ mouth: 'flat', eyes: 0.5, brow: -0.7 }); onTorso(files, meera, 0.34, 0.06, 0.32, 0.05, 0.1, 0.04, 0.8);
    grab(meera, 'R', meera.torso.localToWorld(V(-0.4, 0.84, 0.12)), { out: 1.2 }); onTorso(phones[0], meera, -0.37, 0.94, 0.08, 0, -1.3, 0.12, 0.95); onTorso(phones[1], meera, 0.36, 0.33, 0.36, -1.0, 0, 0.05 * Sn(t * 60), 0.95); for (const p of phones) p.ring.forEach((r) => { r.visible = Sn(t * 40) > 0; });
    light(t, XD, 1.4, 0.4, { k: 3 }); A.cam(t, [XD + lerp(-0.2, 0.3, u), lerp(1.35, 1.62, u), lerp(1.8, 3.0, u)], [XD - 0.04, lerp(1.22, 1.38, u), 0.2]); return look(t);
  });

  // 7a  First year: arms out, one lace open, a pigeon that has to be quick.
  const c7 = W('n7', 0.52), XR = -8, track = (t, x, z = 5.0) => { cam.near.visible = false; A.cam(t, [x + 2.75, 1.3, z - 0.9], [x + 0.2, 1.12, 0]); }, hop = (b, t, q, x, z, s, o = {}) => { const u = inv(0, o.d || 0.7, q); at(b, x + 1.7 * u, 1.25 * Sn(u * PI * 0.62), z + 0.5 * u, 0.9, s); b.at(t, { blown: u > 0 && u < 1 ? 1 : 0, turn: 0.4 * Sn(t * 5) }); };
  S(T('n7'), c7, (t, k, q) => {
    quad(); const x = XR + 5.4 * q; house(cam.hostel, XR + 7.5, -10); A.put(meera, t, { x, yaw: H, pose: run(q + 0.1, { ...plane(t), headY: -0.3 }), face: { mouth: 'grin', eyes: 0.95, browY: 0.5, blush: 0.7 } }); meera.dress({ wind: 0.55, t, card: false }); hop(birds[0], t, q - 0.72, XR + 5.4 * 0.95 + 0.9, -0.95, 1.6, { d: 0.8 }); trail(t, (s) => XR + 0.55 + 5.4 * (s - T('n7')), 0, 0.8); light(t, x, 1, 0.3, { k: 3, face: [1.2, 1.4, 2.6] }); track(t, x); return look(t, { exposure: 1.1 });
  });
  // 7b  Today: the same track, a file on her head, her eyes on her watch. The pigeon wears glasses now.
  S(c7, T('n8'), (t, k, q) => {
    quad(WORN); const x = XR + 5.4 * q; house(cam.hostel, XR + 7.5, -10); A.put(meera, t, { x, yaw: H, pose: run(q + 0.1, { lean: 0.22, armR: [1.1, 0.1, -0.45], elbowR: 1.4 }), face: { mouth: 'worry', eyes: 1.1, brow: -0.8, browY: 0.4, lookX: 0.1, lookY: 0.7 } }); meera.head.rotation.set(0.06, -0.42, 0); meera.dress({ pack: true, wind: 0.42, t, card: true }); meera.card.place({ s: 0.5, y: 0.2 + 0.05 * Math.abs(Sn(t * 10)), rz: 0.16 * Sn(t * 10) }).set(61);
    onTorso(files, meera, 0, 1.27, 0.02, 0.05, 0.3, 0.07 * Sn(t * 10.5), 0.85); grab(meera, 'L', files.localToWorld(V(0.24, 0.02, 0.08)), { out: 1.3 }); at(sheets[1], x - 0.9 - 1.5 * q, 2.0 + 0.3 * Sn(t * 5), -0.3 - 0.3 * q, 0.5 + t * 3, 0.8, t * 4); hop(birds[0], t, q - 0.95, XR + 5.4 * 0.95 + 0.6, 0.55, 1.6, { d: 1.6 }); birds[0].updateMatrixWorld(true); const h = birds[0].children[0].children[1]; glasses.visible = true; glasses.position.copy(h.localToWorld(V(0, 0.205, 0.125))); h.getWorldQuaternion(glasses.quaternion); glasses.scale.setScalar(2.1);
    light(t, x, 1, 0.3, { k: 3, face: [1.2, 1.4, 2.6] }); track(t, x); return look(t, { exposure: 1.02, sat: 0.9 });
  });

  // 8a  Amma, sixty-one, in socks, the whole length of the steel counter. A bicycle leans against the wall behind her.
  const c8 = W('n8', 0.6);
  S(T('n8'), c8, (t, k) => {
    inside(mess); mess.front.visible = false; bike.at(t, { x: -2.7, y: 0.62, z: -2.0, yaw: H, roll: -0.1, steer: 0.2 }); const u = clamp(k / 0.86), s = 1 - (1 - u) ** 1.7, x = lerp(-2.55, 1.0, s), v = 1 - s, w = 0.09 * Sn(t * 9) * v, ta = go(k, 0.84, 0.94); A.put(amma, t, { x, y: P.COUNTER, z: 0.0, yaw: lerp(1.0, 0.25, ta), pose: { ...poseOf('stand', t), hipL: 0.62, kneeL: 0.85, hipR: -0.3, kneeR: 0.7, lean: lerp(0.16, -0.04, ta), roll: w, armL: [0.3, 1.3 + w * 3, 0], armR: [0.35, lerp(1.25, 2.3, ta) - w * 3, 0], elbowL: 0.2, elbowR: 0.25, headX: -0.08 }, face: { mouth: 'grin', eyes: 0.95, browY: 0.6, blush: 0.7 } }); amma.dress({ wind: 0.6 * v + 0.05, t }); amma.card.place({ s: 0.5, y: 0.34, rz: 0.2 * Sn(t * 8) * v }).set(9); inHand(ladle, amma, 'R', 0.2, 0, 0.5 - 0.6 * ta);
    puffs.each((i) => { const q = P.frac(t * 1.7 + i / 16); return [x - 0.3 - 0.9 * q, P.COUNTER + 0.05 + 0.3 * q, 0.1 + 0.2 * Sn(i * 9), 0.1 + 0.4 * q, 0.5 * (1 - q) * v, '#fffaf0']; }); light(t, x, 1.6, 0, { k: 3.4, face: [0.5, 1.9, 2.8] }); A.cam(t, [x + lerp(0.55, 0.15, s), 2.35, lerp(4.75, 4.2, s)], [x + lerp(0.15, 0.02, s), 2.22, 0]); return look(t);
  });
  // 8b  She sits down on the counter. The card says nine.
  S(c8, T('m1'), (t, k) => {
    inside(mess); mess.front.visible = false; onCounter(t, { pose: { headZ: 0.1 * Sn(t * 2.6) } }); amma.card.place({ y: 0.37, s: 0.56, z: 0.27, rz: 0.12 * Sn(t * 6) * (1 - k) }); flaps(amma.card, t, 9, []); amma.card.feel({ mouth: 'grin', eyes: 0.95, browY: 0.4 }); light(t, 1, 1.5, 0.3, { k: 3.2, face: [0.4, 0.9, 2.5], size: 4 }); A.cam(t, [lerp(1.45, 1.12, k), 1.8, lerp(3.0, 2.5, smooth(k))], [1.0, lerp(1.6, 1.53, k), 0.2]); return look(t);
  });
  // 9a  Meera turns the card upside down. Six is not better. She turns it back.
  const cm = W('m1', 0.62);
  S(T('m1'), cm, (t, k) => {
    inside(mess); mess.front.visible = false; onCounter(t, { pose: { headX: 0.22, headZ: -0.1 }, face: { mouth: 'grin', eyes: 0.7, browY: 0.5, blush: 0.7, lookY: 0.5 } }); const a = PI * (go(k, 0.08, 0.32) - go(k, 0.6, 0.86)); amma.card.place({ y: 0.36, s: 0.56, z: 0.36, rz: a }).set(9); A.put(meera, t, { x: 0.3, z: 1.12, yaw: PI - 0.55, pose: { ...poseOf('stand', t), headZ: 0.3 * (a / PI) }, face: 'worry' }); meera.dress({ pack: true, card: false, wind: 0.03, t }); amma.root.updateMatrixWorld(true); grab(meera, 'R', amma.torso.localToWorld(V(-0.3, 0.36 - 0.1 * Cs(a), 0.42)), { out: 0.9 });
    light(t, 1, 1.5, 0.3, { k: 3.2, face: [0.8, 0.9, 2.4], size: 4 }); A.cam(t, [lerp(1.75, 1.65, k), 1.95, 2.45], [0.9, 1.68, 0.3]); return look(t);
  });
  // 9b  Her face, over the tray, does the sum again.
  const ca = W('a1', 0.05);
  S(cm, ca, (t, k) => {
    inside(mess, { ...ROOM, keyK: 0.75, warmK: 0.1 }); mess.back.visible = false; const h = go(k, 0.0, 0.25); A.put(meera, t, { x: 0.35, z: 1.35, yaw: PI, pose: { ...poseOf('stand', t), headZ: lerp(0.5, 0.05, h), headX: 0.02 }, face: { mouth: k > 0.45 ? 'sip' : 'worry', eyes: 1.15, brow: -0.6, browY: 0.7, lookX: 0.35, lookY: 0.05 } }); meera.dress({ pack: true, card: true, wind: 0.03, t }); meera.card.place({ y: 0.46, s: 0.44, z: 0.26 }).set(61); onTorso(tray, meera, 0, 0.0, 0.5, 0, 0, 0, 0.9); at(board, 0.42, P.COUNTER, 0.0); for (const [q, s] of [['L', 1], ['R', -1]]) grab(meera, q, tray.localToWorld(V(s * 0.36, 0, 0.0)), { out: 0.8 });
    light(t, 0.35, 1.5, 1.2, { k: 2.2, face: [0.5, 0.5, -2.2], size: 4, key: [-4, 12, -9] }); A.cam(t, [lerp(0.6, 0.48, k), 1.86, lerp(-1.05, -0.9, k)], [0.35, 1.35, 1.35]); return look(t, { bloom: 0.3 });
  });
  // 10a  Amma counts winters on her fingers.
  const cb = W('a1', 0.56);
  S(ca, cb, (t, k) => {
    inside(mess); mess.front.visible = false; const n = Math.floor(clamp(k * 3, 0, 2.99)); onCounter(t, { pose: { headZ: 0.08 * Sn(t * 4), headX: 0.02 }, face: { mouth: 'grin', eyes: 0.95, browY: 0.5, blush: 0.65, lookX: 0.4, lookY: 0.3 } }); amma.card.place({ y: 0.3, s: 0.42 }).set(9); const p = V(1.35, 1.62, 0.52); grab(amma, 'L', p, { out: 0.9 }); at(fingers, 1.35, 1.7, 0.58, -0.15, 1.05, 0.05, -0.12); fingers.up(clamp(k * 3.4 + 0.5, 0, 3)); grab(amma, 'R', [1.23 + 0.05 * n, 1.76 + 0.09 * Math.abs(Sn(t * 7.5)), 0.72], { out: 0.5 }); amma.head.rotation.y = 0.12; light(t, 1, 1.6, 0.2, { k: 3.3, face: [0.3, 1, 2.4], size: 4 }); A.cam(t, [lerp(0.55, 0.7, k), 1.98, lerp(2.95, 2.75, k)], [1.1, 1.64, 0.1]); return look(t);
  });
  // 10b  The shelf: a guitar with two strings, a chess board, a swimming ring. Every winter has its year.
  S(cb, T('n9'), (t, k) => { inside(mess); mess.front.visible = false; const x = -0.2 + 1.13 * go(k, 0.2, 0.4) + 1.1 * go(k, 0.56, 0.76) + 0.05 * k; light(t, 1, 2.4, -1.8, { k: 3.2, face: [x - 1, 0.6, 2.2], size: 4 }); A.cam(t, [x + 0.15, 2.5, 0.75], [x, 2.36, -2.3]); return look(t); });

  // 11  Behind the mess. Amma and the bicycle look at each other for a while. The bicycle rings first.
  const XN = -14, bellAt = W('n9', 0.72);
  S(T('n9'), T('a2'), (t, k) => {
    quad(GOLD); house(cam.mess, XN - 5.2, -9.5, 0.15); at(bigTree, XN + 3.0, 0, -5.4); const j = bump(t, bellAt, bellAt + 0.42), a = t > bellAt; bike.at(t, { x: XN + 0.62, z: -0.1, yaw: -0.78, steer: lerp(0.4, -0.12, go(k, 0.12, 0.34)), look: 0.3 * Sn(k * 5), stand: true, wind: 0.12, ring: bump(t, bellAt - 0.05, bellAt + 0.35), dist: 0.2 }); A.put(amma, t, { x: XN - 0.98 - 0.14 * go(t, bellAt, bellAt + 0.25), y: 0.22 * j, z: 0.05, yaw: 0.82, pose: { ...poseOf('stand', t), armL: [0.2, 0.62, 0.2], armR: [0.2, 0.62, 0.2], elbowL: 1.35 + 0.4 * j, elbowR: 1.35 + 0.4 * j, lean: lerp(0.14, -0.14, j), headX: 0.05 }, face: a ? { mouth: 'sip', eyes: 1.25, browY: 0.9, brow: -0.3 } : { mouth: 'flat', eyes: 0.55, brow: 0.8, browY: -0.1 } }); amma.dress({ pan: true, slippers: true, wind: 0.14, t }); amma.pan.rotation.set(0, 0, 0.16 * j); amma.pan.position.y = 0.43 + 0.12 * j; amma.card.place({ s: 0.46, y: 0.3 }).set(9);
    const eye = [XN - 0.05, 1.2, lerp(6.5, 6.1, k)]; sun.at(V(XN + 0.2, 8.5, -62), 4.2, V(...eye), t); puffs.each((i) => { const q = P.frac(t * 0.16 + i / 16); return [XN + 4 - 9 * q, 0.15 + 0.4 * P.frac(i * 0.61), -1.5 + 2.4 * P.frac(i * 0.37), 0.7, 0.13 * Sn(q * PI), '#ffe0a0']; }); light(t, XN, 1, 0, { k: 5, face: [0.2, 1.7, 3.2], color: '#ffd4a0', size: 6, key: [2, 5, -13] }); A.cam(t, eye, [XN - 0.05, 1.34, 0], { loose: 0.006 }); return look(t);
  });
  // 12a  In the saddle, both hands white. Meera takes hold.
  const c12 = W('a2', 0.5), XS = -6, wob = (t) => 0.075 * Sn(t * 4.1) + 0.03 * Sn(t * 9.3);
  S(T('a2'), c12, (t, k) => {
    quad(GOLD); house(cam.mess, XS - 9, -8, 0.9); ride(t, { x: XS, roll: wob(t) * 0.8, steer: 0.3 * Sn(t * 5), wind: 0.12, crank: 0.9, face: { eyes: 1.12, brow: -0.7, browY: 0.7, mouth: 'worry', lookX: -0.4 } }); amma.head.rotation.y = 0.18; amma.card.place({ s: 0.42, y: 0.3 }).set(9); holdSaddle(t, { face: { mouth: 'grin', eyes: 0.9, browY: 0.3, blush: 0.5 }, wind: 0.1, pose: { ...poseOf('stand', t), lean: 0.3, hipL: 0.35, kneeL: 0.4, hipR: -0.2, kneeR: 0.3, headX: -0.22 } }); light(t, XS, 1.2, 0.2, { k: 3.2, face: [2.6, 1.3, 1.2], size: 5, key: EVE }); A.cam(t, [XS + lerp(2.95, 2.7, k), 1.7, lerp(1.0, 0.85, k)], [XS - 0.4, 1.5, 0.2]); return look(t);
  });
  // 12b  Two hands on a saddle. Behind them the files lie down in the grass, and the wind takes one page.
  S(c12, T('n10'), (t, k) => {
    quad(GOLD); ride(t, { x: XS, roll: wob(t) * 0.8, steer: 0.2 * Sn(t * 5), wind: 0.15, crank: 0.9 + 0.3 * go(k, 0.7, 1), face: { eyes: 1.1, brow: -0.6, mouth: 'worry' } }); holdSaddle(t, { face: { mouth: 'grin' }, wind: 0.12, pose: { ...poseOf('stand', t), lean: 0.36, hipL: 0.35, kneeL: 0.4, hipR: -0.2, kneeR: 0.3 } }); at(files, XS - 1.0, 0.03, -2.4, 0.7, 1.7); const f = inv(0.3, 1, k); sheets.forEach((s, i) => { const u = i ? 0 : f; at(s, XS - 0.9 + i * 0.06 + 0.35 * u, 0.5 + 0.012 * i + 1.7 * u, -2.4 + 1.2 * u, 0.7 + 2 * u, 1.45, -H + 1.2 * u + 0.08 * Sn(t * 30) * (i ? 0.3 : 1), 0.8 * u); }); phones.forEach((p, i) => at(p, XS - 0.4 + i * 0.32, 0.06, -2.2, i, 1.5, -H));
    light(t, XS, 1, 0, { k: 3.2, face: [0.4, 1.0, 2.2], size: 5, key: EVE }); meera.head.rotation.set(-0.3, -0.62, 0.05); A.cam(t, [XS - lerp(0.0, 0.12, k), 1.3, lerp(2.75, 2.5, k)], [XS - 0.5, 1.2, 0.1]); return look(t);
  });

  // 13a  They go: crooked first, then faster. Past the mess.
  const t10 = T('n10'), ca10 = W('n10', 0.5), cb10 = W('n10', 0.76), X0 = 0, going = (t) => { const q = t - t10; return X0 + 0.9 * q + 0.72 * q * q; }, steady = (t) => 1 - 0.8 * inv(t10, cb10, t);
  S(t10, ca10, (t, k) => {
    quad(GOLD); const x = going(t), s = steady(t); house(cam.mess, going(W('n10', 0.36)) + 0.4, -8.2); ride(t, { x, z: 0.16 * Sn(t * 3.4) * s, roll: 0.13 * Sn(t * 4.4) * s, steer: 0.32 * Cs(t * 4.4) * s, wind: 0.25 + 0.4 * k, ring: bump(P.frac((t - t10) * 1.4), 0, 0.4), wag: Sn(t * 4) * s, face: { mouth: 'scream', eyes: 1.15, brow: -0.7, browY: 0.7 } }); amma.head.rotation.y = -0.45; amma.card.place({ s: 0.4, y: 0.3 }).set(9); holdSaddle(t, { face: { mouth: 'grin', eyes: 0.95, browY: 0.3, blush: 0.6 }, pose: { lean: 0.42, headY: -0.55, headX: -0.3 }, wind: 0.3 + 0.3 * k });
    trail(t, going, 0, 0.9); light(t, x, 1.1, 0.2, { k: 3.4, face: [1.0, 1.4, 3.0], color: '#ffd8a8', size: 7, key: EVE }); A.cam(t, [x + lerp(0.5, 0.1, k), 1.35, lerp(6.6, 5.9, k)], [x - 0.35, 1.06, 0]); return look(t);
  });
  // 13b  Pedals, spokes, an open lace. The library goes by, and the shoes behind the wheel fall back.
  S(ca10, cb10, (t, k) => {
    quad(blend(GOLD, ROSE, 0.2)); const x = going(t), s = steady(t), b = 1.9 * go(k, 0.46, 0.95); house(cam.lib, x - 1.2 + 3.4 * (0.5 - k), -9.5); cam.near.visible = false; ride(t, { x, roll: 0.07 * Sn(t * 4.4) * s, wind: 0.7, face: { mouth: 'grin' } }); holdSaddle(t, { back: b, face: { mouth: 'grin' }, pose: { lean: 0.35 }, wind: 0.6 }); trail(t, going, 0, 1); light(t, x, 0.6, 0.2, { k: 2.6, face: [0.6, 1.2, 2.6], color: '#ffd8a8', size: 5, key: EVE }); A.cam(t, [x + lerp(0.25, 0.0, k), 0.42, lerp(3.75, 3.5, k)], [x - 0.4, 0.42, 0]); return look(t);
  });
  // 13c  Past the hostel. The guard lifts the barrier, although nobody is near it.
  const a3 = T('a3'), XH = going(cb10); S(cb10, a3, (t, k) => {
    quad(blend(GOLD, ROSE, 0.35)); const x = going(t); house(cam.hostel, XH - 5.5, -10.5, 0.5); ride(t, { x, roll: 0.03 * Sn(t * 4.4), wind: 0.75, ring: bump(P.frac((t - t10) * 1.4), 0, 0.4), face: { mouth: 'grin', eyes: 1.05, brow: -0.4, browY: 0.7 } }); amma.head.rotation.y = 0.1; amma.card.place({ s: 0.44, y: 0.3, rz: 0.08 * Sn(t * 7) }).set(9); const up = outBack(inv(0.42, 0.78, k)); at(gate, XH + 0.35, 0, -1.95, 0.12, 1.05); gate.pole.rotation.z = 1.25 * up; A.put(guard, t, { x: XH - 0.25, z: -2.0, yaw: 1.0, pose: { ...poseOf('stand', t), armR: [2.3, 0.5, 0.1], elbowR: 1.9, lean: -0.08 }, face: { mouth: 'flat', eyes: 1.1, browY: 0.5 } });
    trail(t, going, 0, 0.8); light(t, x, 1.2, 0, { k: 3.2, face: [2.6, 1.3, 1.4], color: '#ffd8a8', size: 6, key: EVE }); A.cam(t, [x + lerp(3.3, 2.9, k), 1.6, lerp(2.5, 2.1, k)], [x - 0.3, 1.5, -0.1]); return look(t);
  });

  // 14  Amma, eyes shut, wind in the apron. She asks the front, not the back.
  const m2 = T('m2'), n11 = T('n11'), glide = (t) => going(a3) + 5.2 * (t - a3), slow = (t) => glide(m2) + 5.2 * (t - m2) - 1.1 * Math.min(t - m2, 1.8) ** 2 / 1.0 * 0.5;
  S(a3, m2, (t, k) => { quad(blend(GOLD, ROSE, 0.45)); const x = glide(t); ride(t, { x, roll: 0.025 * Sn(t * 3.6), wind: 0.8, face: { eyes: 0.04, brow: -0.6, browY: 0.5, mouth: 'smirk' } }); amma.head.rotation.set(-0.06, 0.08, 0.06); amma.card.show(false); light(t, x, 1.4, 0, { k: 3.0, face: [2.6, 0.9, 0.9], color: '#ffdcb0', size: 5, key: EVE }); A.cam(t, [x + lerp(2.35, 2.05, k), 1.92, lerp(0.42, 0.34, k)], [x - 0.1, 1.72, 0]); return look(t); });
  // 15  The camera moves aside. Far behind stands Meera, small, both hands on her knees. Nobody is at the seat.
  const stop = W('m2', 0.78), XM = slow(m2) - 11, puffed = (t) => ({ ...poseOf('stand', t), lean: 0.92 + 0.06 * Sn(t * 6), hipL: 0.45, hipR: 0.45, kneeL: 0.6, kneeR: 0.6, splay: 0.2, armL: [1.0, 0.12, -0.12], armR: [1.0, 0.12, -0.12], elbowL: 0.12, elbowR: 0.12, headX: -0.72 });
  S(m2, n11, (t, k) => {
    quad(blend(GOLD, ROSE, 0.55)); const x = slow(t), u = smooth(inv(W('m2', 0.2), stop, t)), w = t > W('m2', 0.36); house(cam.lib, XM - 12, 2.2, H - 0.1); ride(t, { x, roll: 0.015 * Sn(t * 3), wind: lerp(0.7, 0.3, u), feet: 0, face: w ? { eyes: 1.25, brow: -0.5, browY: 0.9, mouth: 'sip', lookX: t > stop ? 0 : -0.7 } : { eyes: 0.9, browY: 0.4, mouth: 'smirk' } }); amma.head.rotation.set(0, lerp(0.05, -0.28, bump(t, W('m2', 0.36), stop + 0.2)) + 0.1, 0.03); amma.card.show(false); A.put(meera, t, { x: XM, z: 0.25, yaw: H, pose: puffed(t), face: { mouth: 'grin', eyes: 0.9, blush: 0.8 } }); meera.dress({ wind: 0.12, t }); A.lamp([XM + 1.6, 1.9, 1.0], 5, '#ffd9a8', 6);
    light(t, lerp(x, x - 1.5, u), 1.2, 0, { k: 3.0, face: [2.8 + u, 1.0, 1.2], color: '#ffdcb0', size: lerp(5, 11, u), key: EVE, dust: 0.6 }); A.cam(t, [x + lerp(2.1, 3.9, u), lerp(1.92, 1.8, u), lerp(0.34, 0.95, u)], [x + lerp(-0.1, -3.0, u), lerp(1.76, 1.6, u), lerp(0, 0.12, u)], { loose: lerp(0.018, 0.003, u) }); return look(t);
  });

  // 16a  Amma screams.
  const c16 = W('n11', 0.5), free = (t) => slow(n11) + 4.6 * (t - n11) + 0.5 * (t - n11) ** 2;
  S(n11, c16, (t, k) => { quad(ROSE); const x = free(t), j = bump(k, 0.02, 0.4); ride(t, { x, roll: 0.05 * Sn(t * 30) * (1 - k), wind: 1, feet: go(k, 0.2, 0.55), pan: [0.12 * Sn(t * 26), -0.3 * j], face: { mouth: 'scream', eyes: 1.3, brow: -0.8, browY: 1 } }); amma.pan.position.y = 0.43 + 0.13 * j; amma.head.rotation.x = -0.12; amma.card.show(false); light(t, x, 1.4, 0, { k: 3.2, face: [2.4, 0.7, 0.9], color: '#ffd8a8', size: 5, key: EVE }); A.cam(t, [x + lerp(1.95, 2.5, k), 1.75, 0.38], [x - 0.1, 1.72, 0], { hits: [n11 + 0.25], amp: 0.14, d: 0.6 }); return look(t); });
  // 16b  Both feet in the air. The bicycle goes straight on, with the sun in its spokes and three pigeons on the carrier.
  const c17 = W('n12', 0.1), upright = (p, x, i, t) => { const b = birds[i]; at(b, ...p, x, 0.92); b.at(t, { blown: 0.2, turn: 0.4 * Sn(t * 3 + i * 2) }); };
  S(c16, c17, (t, k) => {
    quad(ROSE); cam.bushes.visible = false; const x = free(t), f = V(x + 0.74, P.R, 0), laugh = go(k, 0.25, 0.42); ride(t, { x, roll: 0.02 * Sn(t * 2.4), wind: 1, feet: 1, crank: 0.5, lean: -0.02, pan: [0.05 * Sn(t * 8), -0.1], face: laugh > 0.5 ? { mouth: 'grin', eyes: 0.9, browY: 0.7, blush: 0.9 } : { mouth: 'scream', eyes: 1.25, brow: -0.6, browY: 1 } }); amma.head.rotation.y = -0.6; amma.root.updateMatrixWorld(true); upright(amma.pan.localToWorld(V(-0.02, 0.4, 0)).toArray(), H - 0.3, 0, t); upright([x - 0.94, 1.02, 0.02], H + 0.25, 1, t); upright([x - 1.27, 1.02, -0.02], H - 0.3, 2, t); trail(t, free, 0, 0.7);
    const eye = [x + lerp(0.15, 0.35, k), 0.36, lerp(5.5, 5.2, k)]; sunBehind(eye, f, 4.4, 0.05, t, 0.6); light(t, x, 1.2, 0, { k: 5.5, face: [0.7, 1.4, 3.0], color: '#ffc890', size: 6, key: [3, 4.2, -13] }); A.cam(t, eye, [x - 0.14, 1.2, 0]); return look(t, { bloom: 0.55 });
  });

  // 17a  Meera runs after her. Something jumps out of her pocket on its string.
  const c17b = W('n12', 0.42), c17c = W('n12', 0.73), n13 = T('n13'), XG = 34, chase = (t) => { const q = Math.max(0, t - c17 - 0.25); return XG + Math.min(q, 0.8) ** 2 * 3.2 + Math.max(0, q - 0.8) * 5.12; }, joy = { mouth: 'grin', eyes: 0.95, browY: 0.5, blush: 0.8 };
  const skip = (t, o = {}) => { const x = chase(t); A.put(meera, t, { x, yaw: H, pose: run(t, o.pose), face: o.face || joy }); meera.dress({ wind: 0.6, t, card: true }); return x; }, swing = (t, y, s, o = {}) => meera.card.place({ y: y + 0.07 * Math.abs(Sn(t * 10.7)), s, z: 0.3, rx: -0.12 + 0.1 * Sn(t * 10.7), rz: 0.15 * Sn(t * 5.35), ...o });
  S(c17, c17b, (t, k) => {
    quad(blend(ROSE, LAST_SUN, 0.2)); const x = chase(t), g = go(k, 0.12, 0.34), j = outBack(inv(0.4, 0.62, k)); house(cam.lib, XG - 7, -7.5, 0.9); A.put(meera, t, { x, yaw: H, pose: g < 1 ? { ...puffed(t), lean: lerp(0.82, 0.25, g), headX: lerp(-0.72, -0.14, g), hipL: 0.32 + 0.4 * g, kneeL: 0.4 + 0.6 * g } : run(t, { headX: -0.12 }), face: joy }); meera.dress({ wind: 0.6 * g, t, card: k > 0.4 }); meera.card.place({ y: lerp(0.1, 0.3, j) + 0.1 * bump(k, 0.4, 0.6), z: 0.3, s: lerp(0.12, 0.46, j), rz: 1.1 * (1 - j) + 0.15 * Sn(t * 5.3), rx: -0.1 }).set(61); at(files, XG - 1.5, 0.02, 1.75, 0.5, 1.2); sheets.forEach((s, i) => at(s, XG - 0.8 + i * 0.7, 0.35 + 0.25 * Sn(t * 3 + i * 2), 1.9 + i * 0.3, i + t, 1.1, -1.0 + 0.5 * Sn(t * 4 + i)));
    light(t, x, 1.2, 0.1, { k: 3.2, face: [2.6, 1.0, 1.2], color: '#ffd8a8', size: 6, key: EVE }); A.cam(t, [x + lerp(3.7, 3.0, k), 1.45, lerp(1.25, 0.8, k)], [x - 0.1, 1.14, 0.1]); return look(t);
  });
  // 17b  Very close: sixty-one, fifty-seven, fifty.
  S(c17b, c17c, (t, k) => { quad(blend(ROSE, LAST_SUN, 0.35)); const x = skip(t); swing(t, 0.36, 0.6, { ry: -0.55 }); meera.card.feel({ mouth: 'grin', eyes: 0.95, browY: 0.5 }); flaps(meera.card, t, 61, [[W('n12', 0.47), 57], [W('n12', 0.53), 53], [W('n12', 0.6), 50], [W('n12', 0.68), 42]], 0.17); light(t, x, 1.2, 0, { k: 2.6, face: [1.6, 1.0, 1.9], color: '#ffdcb0', size: 4, key: EVE }); A.cam(t, [x + lerp(2.18, 2.03, k), 1.2, lerp(2.22, 2.03, k)], [x + 0.2, 1.14, 0.05]); return look(t); });
  // 17c  Thirty. Twenty. For a moment nineteen. She does not see it.
  S(c17c, n13, (t, k) => { quad(blend(ROSE, LAST_SUN, 0.5)); const x = skip(t, { pose: { headX: -0.16, headY: 0.12 } }); swing(t, 0.38, 0.54); meera.card.feel({ mouth: 'grin', eyes: 0.95, browY: 0.5 }); flaps(meera.card, t, 42, [[W('n12', 0.76), 30], [W('n12', 0.82), 25], [W('n12', 0.88), 20], [W('n12', 0.96), 19], [W('n12', 1.05), 20]], 0.17); light(t, x, 1.3, 0, { k: 2.8, face: [2.3, 0.9, 1.0], color: '#ffdcb0', size: 4, key: EVE }); A.cam(t, [x + lerp(2.8, 3.0, k), 1.36, lerp(-0.5, -0.28, k)], [x, 1.02, 0]); return look(t); });

  // 18a  The arms of first year are back. The card flies over her shoulder.
  const c18 = W('n13', 0.82);
  S(n13, c18, (t, k) => { quad(blend(ROSE, LAST_SUN, 0.65)); const x = skip(t, { pose: { ...plane(t, go(k, 0.0, 0.3)), headX: -0.2 } }), o = go(k, 0.12, 0.4); meera.card.place({ x: -0.42 * o, y: lerp(0.32, 0.98, o) + 0.05 * Sn(t * 11), z: lerp(0.3, -0.42, o), s: 0.46, rx: lerp(0, -1.9, o), rz: 0.4 * o + 0.2 * Sn(t * 9), ry: 0.5 * o }).set(20); trail(t, chase, 0, 0.6); light(t, x, 1.3, 0, { k: 3.0, face: [2.6, 0.9, 1.0], color: '#ffd8a8', size: 5, key: EVE }); A.cam(t, [x + lerp(2.9, 3.9, k), lerp(1.45, 1.6, k), lerp(-0.3, 0.55, k)], [x, 1.38, 0]); return look(t); });
  // 18b  One on wheels, one with her arms out, both into the sun.
  const XF = 40; S(c18, LAST + 0.1, (t, k, q) => {
    quad(LAST_SUN); house(cam.hostel, XF + 27, -10.5, 0.1); house(cam.mess, XF + 20, 11.5, PI - 0.1); const a = XF + 7.0 + 3.5 * q, m = XF + 4.9 + 3.4 * q; ride(t, { x: a, z: -0.72 + 0.16 * Sn(q * 1.6), yaw: H - 0.3 * Cs(q * 1.6), roll: 0.09 * Sn(q * 1.6 + 1.2), wind: 0.8, feet: 0.75 + 0.25 * Sn(q * 1.6), crank: 0.5, face: joy }); A.put(meera, t, { x: m, z: 0.72 + 0.14 * Sn(q * 1.7), yaw: H + 0.14 * Cs(q * 1.7), pose: run(t, plane(t)), face: joy }); meera.dress({ wind: 0.6, t, card: true }); meera.card.place({ x: -0.15, y: 0.85, z: -0.42, s: 0.4, rx: -1.9 + 0.3 * Sn(t * 9), rz: 0.4 * Sn(t * 7) }).set(20); trail(t, (s) => XF + 5.4 + 3.4 * (s - c18), 0.5, 0.5);
    const eye = [XF - 0.4 - 0.6 * k, lerp(1.3, 2.3, smooth(k)), lerp(1.15, 0.8, smooth(k))]; sun.at(V(XF + 78, 6.6, -0.6), 3.7, V(...eye), t, 0.5); flock.at(q, V(XF + 40, 12, -7), V(0.8, 0.35, 1.7), 1.5); light(t, m + 2, 1, 0, { k: 1.6, face: [-3.4, 1.6, 0.6], color: '#ffb884', size: 9, key: [15, 3.4, 0.6], rimDir: [8, 5, -4], dust: 0.8 }); A.cam(t, eye, [XF + 20, lerp(1.7, 1.9, k), lerp(-1.0, -0.5, k)]); return look(t, { bloom: 0.45, exposure: 1.0 });
  });
  return A.reel();
}
