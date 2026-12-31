// ST42. Everybody got the same letter. The first half is a very polite crime film, with blinds and one lamp; from the queue on the sun comes up, until the last picture is gold.
// Look for the corner of the letter: pocket, cap, sock, sleeve, phone. Everybody has one in every shot. Dev's lies under a leg of his tent, unread.
import { stage, THREE, V, clamp, lerp, inv, ss, smooth, outBack, outCubic, poseOf, walkPose, mix } from '/aura.js';
import * as P from './props.js';

const PI = Math.PI, H = PI / 2, Sn = Math.sin, Cs = Math.cos, { X } = P;
const CRIME = { top: '#1e2c28', mid: '#3f5a4c', low: '#8a9a72', stars: 0, fog: '#5c7866', fogD: 0.013, hemi: '#a8ccb8', ground: '#6a4a30', hemiK: 0.5, key: '#ffe2ae', keyK: 2.0, rim: '#8fd8c4', rimK: 0.45, warm: '#ffb070', warmK: 0.2 };
const COURT = { ...CRIME, top: '#5f8a94', mid: '#a8c0a8', low: '#e8dcae', fog: '#a8b494', fogD: 0.012, hemiK: 0.46, key: '#ffdca0', keyK: 2.5 };
const LAMP = { ...CRIME, fog: '#24352e', fogD: 0.04, hemiK: 0.27, key: '#ffdca0', keyK: 0.85, rimK: 0.35, warmK: 0.06 };
const NIGHT = { ...CRIME, fog: '#16241f', fogD: 0.05, hemi: '#6f9c94', ground: '#4a3626', hemiK: 0.2, key: '#9cc8d0', keyK: 0.3, rim: '#6fb8c4', rimK: 0.35, warmK: 0.04 };
const DAWN = { ...CRIME, top: '#466472', mid: '#8aa49c', low: '#e0d4a4', fog: '#93aa9c', fogD: 0.026, hemi: '#a8c8c4', ground: '#6a5a46', hemiK: 0.44, key: '#ffd8a4', keyK: 1.0, rim: '#a8d8d0', rimK: 0.4, warmK: 0.1 };
const DAY = { ...DAWN, top: '#6f9ec8', mid: '#e8dcb0', low: '#fff0c4', fog: '#ecd8a4', fogD: 0.019, hemi: '#e8dcc0', ground: '#a07848', hemiK: 0.54, key: '#ffd088', keyK: 2.5, rim: '#ffe0a8', rimK: 0.45, warm: '#ffb060', warmK: 0.16 };
const GOLD = { ...DAY, top: '#7fa8d0', mid: '#ffcf86', low: '#ffe6a8', fog: '#ffc878', fogD: 0.014, hemi: '#ffe0b0', ground: '#c07c40', hemiK: 0.6, key: '#ffbe66', keyK: 3.1, rim: '#ffd08a', rimK: 0.6, warmK: 0.25 };
const c1 = new THREE.Color(), c2 = new THREE.Color(), blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, typeof a[n] === 'number' ? lerp(a[n], b[n], k) : '#' + c1.set(a[n]).lerp(c2.set(b[n]), k).getHexString()]));
const sunUp = (k) => (k < 0.5 ? blend(DAWN, DAY, smooth(k * 2)) : blend(DAY, GOLD, smooth(k * 2 - 1)));

export async function build(ctx) {
  const A = stage(ctx, { place: 'sky', palette: CRIME }), { scene, camera } = A, lines = Object.fromEntries(ctx.script.lines.map((l) => [l.id, l])), T = (id) => Math.max(0, lines[id].at - 0.12), W = (id, k) => lines[id].at + lines[id].secs * k, LAST = ctx.script.duration;
  scene.children.forEach((o) => { if (o.isInstancedMesh) o.visible = false; });
  const own = (o) => { A.own(o.root || o.g || o); return o; }, S = (a, b, fn) => A.shot(a, b, (t, k) => fn(t, k, t - a)), go = (k, a, b) => smooth(inv(a, b, k)), bump = (k, a, b) => Sn(clamp((k - a) / (b - a)) * PI);
  const at = (o, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { const r = o.root || o; r.visible = true; r.position.set(x, y, z); r.rotation.set(rx, ry, rz); r.scale.setScalar(s); return o; };
  const be = (w, t, x, z, yaw, pose, face = 'calm', o = {}) => A.put(w, t, { x, z, yaw, pose: typeof pose === 'string' ? pose : { ...poseOf(o.base || (o.seat ? 'sit' : 'stand'), t, o.seat), ...pose }, face, ...o });
  const gaze = (w, x, y, z, k = 1, max = 1.2) => { w.root.updateMatrixWorld(true); const p = w.torso.worldToLocal(V(x, y, z)).sub(V(0, 0.95, 0)); w.head.rotation.set(clamp(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.8, 0.8) * k, clamp(Math.atan2(p.x, p.z), -max, max) * k, w.head.rotation.z); };
  const grab = (w, h, p, o) => P.reach(w, h, p.isVector3 ? p : V(...p), o), front = (w, x, y, z) => { w.root.updateMatrixWorld(true); return w.torso.localToWorld(V(x, y, z)); };
  // a thing held in front of the chest, seen by its owner; `turn` PI shows it to others
  const held = (o, w, x, y, z, { rx = -0.5, ry = 0, rz = 0, turn = PI, s = 1 } = {}) => { const r = o.root || o; w.root.updateMatrixWorld(true); r.visible = true; r.position.copy(w.torso.localToWorld(V(x, y, z))); r.quaternion.copy(w.torso.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn + ry, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz))); r.scale.setScalar(s); r.updateMatrixWorld(true); return o; };
  const onEdge = (w, h, o, x, y, opt) => { const r = o.root || o; r.updateMatrixWorld(true); return grab(w, h, r.localToWorld(V(x, y, 0.0)), { out: 0.6, ...opt }); };
  const light = (x, y, z, size, key, { face = [0.4, 1.7, 2.8], k = 2.2, color = '#ffe2c0', dust = 1, ...o } = {}, t = 0) => A.lit(V(x, y, z), size, { key, face, k, color, dust, ...o }, t);
  const look = (t, o = {}) => { mob.flush(camera); return A.look(t, { exposure: 1.06, sat: 1.12, bloom: 0.42, vig: 0.4, dark: ss(LAST - 0.4, LAST - 0.03, t), ...o }); };

  // ---- places, people, things ----
  const klass = own(P.theatre(scene)), court = own(P.courtyard(scene)), mess = own(P.messRoom(scene)), room = own(P.nightRoom(scene)), cor = own(P.corridor(scene)), office = own(P.officeEnd(scene)), blinds = own(new P.Blinds(15)), mob = own(new P.Mob(60)), planes = own(new P.Planes(44));
  const aisha = P.aishaActor(A), aisha2 = P.aishaActor(A, 'aisha2'), kabir = P.kabirActor(A), dev = P.devActor(A), devP = P.pyjamaDev(A), sir = P.sirActor(A), clerk = P.clerkActor(A), medal = P.medalActor(A), captain = P.captainActor(A), laugh = P.laughActor(A), singer = P.singerActor(A), tea = P.teaActor(A);
  const crisp = own(new P.Letter('crisp', { w: 0.42 })), mine = own(new P.Letter('soft', { w: 0.42 })), his = own(new P.Letter('soft', { w: 0.42, marked: true })), old = own(new P.Letter('old', { w: 0.44 })), extra = [0, 1, 2].map(() => own(new P.Letter('soft', { w: 0.36 }))), fists = [1, -1].map((s) => own(P.fistHand('#c98a5e', '#5f8f6a', s)));
  const tent = own(P.tent()), fire = own(P.campfire()), mallow = own(P.compassMallow()), frog = own(P.frog()), pan = own(P.pan()), trek = own(P.sign('DAY 1:/*TREKKING?*', 0.92, 0.62, { bg: '#fff4d4', fg: '#23303a', accent: '#e0641e' })), board = own(P.rollBoard((c, type) => { type(c, '60 − 1 = 59', 504, 210, 190, '#f4f0dc', 900); type(c, 'WHO?', 504, 430, 170, '#ffd76a', 700); }));
  const box = own(P.ballotBox()), slips = [0, 1, 2, 3, 4].map((i) => own(P.slip(i))), taker = own(P.fistHand('#d9a27a', '#2f6a56', 1)), pens = [0, 1, 2].map((i) => own(P.pen(['#2f78c4', '#c22a3a', '#2f8f6a'][i]))), note = own(P.openBook('#2f6a56')), books = Array.from({ length: 9 }, (_, i) => own(P.openBook(['#c8643a', '#3f7f78', '#d8a83e', '#6f5a96', '#5f8a4e', '#b84a4a', '#4a6a96', '#8a6a48', '#c22a3a'][i]))), clock = own(P.deskClock(0.17)), lamp = own(P.deskLamp()), cup = own(P.cup('#c8643a')), admit = own(P.admitCard());
  const scrub = own(P.scrubber()), chair = own(P.foldChair()), kettle = own(P.kettle()), phone = own(P.phoneCase()), rec = own(P.receipt()), chalk = own(P.chalkBox()), printer = own(P.printer()), stamp = own(P.stamp()), specs = own(P.specs()), says = ['NO. ME.', 'ME.', 'ME!'].map((s) => own(P.bubble(s, s.length > 3 ? 0.56 : 0.36, 0.22))), aah = [0, 1].map(() => own(P.bubble('aah.', 0.66, 0.32, '#c22a3a'))), breakfast = own(P.bubble('BREAKFAST?', 1.5, 0.52, '#c22a3a'));
  books.forEach((b) => { b.leaf.visible = false; }); note.leaf.visible = false; for (const w of [kabir, medal, laugh, captain]) w.corner.visible = true;
  A.each = () => { mob.begin(); aisha.bag.visible = false; aisha.arm.R.scale.y = 1; aisha.plait(true); aisha2.plait(true); sir.specs.visible = true; sir.corner.visible = true; captain.cap.position.y = 0.5; captain.cap.rotation.x = 0; captain.corner.visible = kabir.corner.visible = laugh.corner.visible = true; medal.medal.visible = true; [aisha, aisha2, sir, clerk].forEach((w) => w.root.scale.setScalar(1)); scene.environmentIntensity = 0.16; };
  const said = (o, w, k, dx = 0.0, dy = 0.62) => { if (k <= 0) return; w.root.updateMatrixWorld(true); o.visible = true; o.position.copy(w.head.localToWorld(V(0, 0.29, 0))).add(V(dx, dy, 0.1)); o.grow(outBack(clamp(k))); };

  // ---- the class ----
  const DAYKEY = [-6, 7.4, 6.6], hideOf = [0, 1, 2, 3, 4, 0], AI = 1, stripes = (x, y, z, o) => blinds.at(V(x, y, z), DAYKEY, o);
  const crowd = (t, fn = () => ({}), skip = [], rows = 10) => { for (let i = 0; i < rows * 6; i++) { if (skip.includes(i)) continue; const s = P.seatOf(i), o = fn(i, s, mob.who[i]); if (o) mob.put(i, t, { x: s.x, y: s.y, z: s.z, seat: true, legs: false, hide: hideOf[mob.who[i].hide], ...o }); } };
  const sitAt = (w, t, i, pose, face, o = {}) => { const s = P.seatOf(i); return A.put(w, t, { x: s.x, y: s.y, z: s.z, yaw: 0, seat: true, pose: { ...poseOf('desk', t, true), ...pose }, face, ...o }); };
  // One wave goes through the heads: it starts at one wall, every person takes it from the neighbour, and nobody is exactly on time.
  const turned = (t, x, r, q, t0, dir, dur = 0.62) => { const d = (0.5 + dir * x / 5.4) * 0.62 + r * 0.035 + (q - 0.5) * 0.2; return smooth(inv(t0 + d, t0 + d + dur * (0.85 + 0.4 * q), t)); };
  const glance = (t, x, r, q) => { const a = turned(t, x, r, q, -0.78, -1), b = turned(t, x, r, q, 1.02, 1); return { yaw: -0.92 * a * (0.8 + 0.35 * q) * (1 - b) + 0.92 * b * (0.8 + 0.35 * q), eye: b > 0.3 ? 1 : a > 0.3 ? -1 : 0 }; };
  const clapping = (w, t, k = 1, y = 0.36, z = 0.4) => { w.root.updateMatrixWorld(true); const o = 0.035 + 0.13 * Math.abs(Sn(t * 10.5)) * k; grab(w, 'L', front(w, o, y, z), { out: 0.8 }); grab(w, 'R', front(w, -o, y - 0.02, z), { out: 0.8 }); };

  // 1a  WELCOME TO 59 OF YOU. Sixty heads turn to one side, then to the other. The clapping dies, person by person. In sir's pocket: something yellow.
  const c1b = W('n1', 0.62);
  S(0, c1b, (t, k, a) => {
    A.on(klass.g); mob.far = 48; const who = { 2: kabir, [AI]: aisha }; crowd(t, (i, s, p) => { const g = glance(t, s.x, s.r, p.q), rig = null; return { head: [0.02 - 0.05 * p.k, g.yaw, 0.05 * Sn(p.k * 30)], face: g.eye ? (g.eye > 0 ? X.right : X.left) : X.polite, pose: { ...poseOf('desk', t + p.k * 6, true) }, clap: p.q > 0.55 && t < 2.6 * (p.k ** 0.8) }; }, [2, AI]);
    mob.list.forEach(({ o, p }) => { if (o.clap) clapping(p.rig, t + p.k, 0.7); });
    for (const i of [2, AI]) { const s = P.seatOf(i), g = glance(t, s.x, 0, 0.5); sitAt(who[i], t, i, {}, { mouth: 'flat', lookX: g.eye, browY: 0.25, eyes: 1 }); who[i].head.rotation.y = g.yaw; }
    A.put(sir, t, { x: 0.6, y: 0.5, z: 3.95, yaw: -0.98, pose: { ...poseOf('stand', t), lean: 0.02 }, face: { mouth: 'grin', eyes: 0.95, blush: 0.6, browY: 0.4 } }); sir.head.rotation.set(0.0, 0.16 - 0.2 * ss(1.0, 2.0, t), 0.04); clapping(sir, t, 1 - 0.75 * ss(0.6, 2.4, t), 0.2, 0.44);
    light(0, 2.4, -3.6, 9.5, DAYKEY, { k: 5, face: [-0.7, 0.2, 9.2], color: '#ffe8c8' }, t); stripes(0, 6.0, -11, { w: 9, h: 5, dist: 7, fill: 0.45 }); A.cam(t, [lerp(-0.06, 0.05, k), lerp(2.24, 2.3, k), lerp(9.5, 8.9, k)], [0.0, lerp(2.56, 2.62, k), 0], { fov: 36, roll: 0 }); return look(t, { exposure: 1.12 });
  });
  // 1b  Three friends on the first bench. Left. Right. And then, slowly, down at their own pocket.
  S(c1b, T('n2'), (t, k, a) => {
    A.on(klass.g); const L = go(a, 0, 0.3) * (1 - go(a, 0.42, 0.72)), R = go(a, 0.42, 0.72) * (1 - go(a, 0.95, 1.3)), D = (d) => go(a, 1.0 + d, 1.4 + d); crowd(t, (i, s, p) => ({ head: [0.1 * D(p.k * 0.3), (-0.8 * L + 0.8 * R) * (0.8 + 0.4 * p.q), 0], face: D(p.k * 0.4) > 0.5 ? X.down : R > L ? X.right : X.left }), [2, 3, 4], 5);
    [[kabir, 2, 0], [laugh, 3, 0.16], [medal, 4, 0.07]].forEach(([w, i, d], j) => { const n = D(d), y = (-0.85 * L + 0.85 * R) * (1 - n); sitAt(w, t, i, { headX: 0.42 * n, lean: 0.06 }, n > 0.5 ? { mouth: 'worry', eyes: 0.62, lookY: 0.9, brow: -0.7 } : { mouth: 'flat', eyes: 1.05, lookX: R > L ? 1 : -1, browY: 0.3 }); w.head.rotation.y = y + n * [0.15, 0, -0.25][j]; });
    const push = D(0.3); medal.corner.position.y = -0.2 + 0.05 * push; grab(kabir, 'R', front(kabir, -0.12, lerp(0.06, 0.2, D(0)), 0.31), { out: 0.8 }); grab(medal, 'R', medal.fore.L.localToWorld(V(-0.02, -0.16, 0.17)), { out: 0.6 }); at(crisp, 0, 0, 0); crisp.root.visible = false; const lp = front(laugh, 0.12, 0.34, 0.25); extraCorner.visible = true; extraCorner.position.copy(lp); extraCorner.rotation.set(-0.1, 0, 0.2); grab(laugh, 'L', lp.clone().add(V(0.03, -0.07, 0.03)), { out: 0.7 });
    light(0.46, 1.4, 0, 4.2, DAYKEY, { k: 3.0, face: [-0.7, 0.9, 2.8] }, t); A.cam(t, [lerp(0.36, 0.48, k), 1.56, lerp(5.25, 4.8, k)], [0.44, 1.07, 0], { fov: 46 }); return look(t);
  });
  const extraCorner = own(P.packet('crisp', 0.95)), peek = own(P.packet('crisp', 1));

  // 2a  The letter, unfolded in front of us. A sun smiles. DO NOT REPLY TO THIS LETTER.
  const c2b = W('n2', 0.52), readers = (t, fn, rows = 7) => { crowd(t, (i, s, p) => ({ sheet: [0.52 + 0.03 * Sn(p.k * 20), 0.47, -0.16, 0, 0.4], pose: poseOf('desk', t + p.k * 5, true), ...fn(i, s, p) }), [], rows); };
  S(T('n2'), c2b, (t, k, a) => {
    A.on(klass.g); readers(t, (i, s, p) => ({ face: X.front, head: [0.02, 0.05 * Sn(p.k * 20), 0] })); const open = lerp(0.36, 1, go(a, -0.06, 0.36)), e = 1 + 0.16 * Sn(clamp(a / 0.5) * PI) * 0.3; at(crisp, -0.02, lerp(2.2, 2.27, k), 4.62, 0.04, e, -0.03, -0.015); crisp.at({ open, t }); const spread = Cs((1 - smooth(clamp(open * 2))) * 1.5), up = Cs((1 - smooth(clamp(open * 2 - 1))) * 1.5); [1, -1].forEach((s, j) => { at(fists[j], -0.02 + s * 0.207 * spread * e, 2.27 - 0.1 * up - 0.05, 4.64, 0, 0.82, 0, 0); });
    light(0, 2, 2.2, 6, DAYKEY, { k: 1.8, face: [-0.5, 0.6, 3.6], dust: 0.4 }, t); A.cam(t, [lerp(0.03, -0.03, k), 2.16, lerp(6.08, 5.98, k)], [-0.01, lerp(2.1, 2.12, k), 4.6], { fov: 41, roll: lerp(0.02, -0.01, k) }); return look(t);
  });
  // 2b  Sixty sheets, and over every sheet two eyes. They go left, they go right. On "who" they look at you.
  S(c2b, T('n3'), (t, k, a) => {
    A.on(klass.g); const w = W('n2', 0.86); readers(t, (i, s, p) => { const u = t - p.q * 0.16; return { face: u > w ? X.wow : u > c2b + 0.62 ? X.right : X.left, head: [0.03, u > w ? 0 : (u > c2b + 0.62 ? 0.34 : -0.34) * (0.6 + 0.6 * p.k), 0] }; });
    light(0, 1.8, -1, 7, DAYKEY, { k: 3.4, face: [-0.5, 1.2, 5.2], dust: 0.5 }, t); A.cam(t, [0.02, lerp(2.15, 2.0, k), lerp(5.6, 4.7, smooth(k))], [0.02, lerp(1.9, 1.72, k), -0.5], { fov: 38 }); return look(t);
  });

  // 3a  The most polite courtyard in the country. Everybody greets everybody, and walks away backwards.
  const c3b = W('n3', 0.5), PAIRS = Array.from({ length: 24 }, (_, i) => { const r = (n) => P.frac(Sn((i + 3) * n) * 4375.85), c = i % 3, row = Math.floor(i / 3); return { x: (c - 1) * 2.75 + (r(3.1) - 0.5) * 0.9 + (row % 2) * 0.5 - 0.2, z: 5.6 - row * 1.95 + (r(7.7) - 0.5) * 0.7, a: r(5.3) * PI * 2, k: r(9.1), hug: r(2.2) }; }).filter((p) => Math.hypot(p.x, p.z + 1.4) > 2.0);
  const round = (x, z) => [Math.hypot(x, z + 1.4) < 2.5 ? (x < 0 ? -1 : 1) * Math.max(Math.abs(x), 2.05) : x, z]; // nobody walks through the flowers
  S(T('n3'), c3b, (t, k, a) => {
    A.paint(COURT); A.on(court.g); PAIRS.forEach((p, i) => [0, 1].forEach((s) => { const j = i * 2 + s, d = 0.5 + 0.72 * Math.max(0, a + 0.35 - p.k * 0.2), yaw = p.a + s * PI, back = -t * 1.05 - p.k; const w = walkPose(back, { A: 0.34, K: 0.7 }), wave = { armR: [2.62, 0.45 + Sn(t * 9 + p.k * 9 + s) * 0.24, 0], elbowR: 0.45, armL: p.k > 0.5 ? [2.62, 0.45 - Sn(t * 9 + p.k * 7) * 0.24, 0] : w.armL }; const [px, pz] = round(p.x - Sn(yaw) * d, p.z - Cs(yaw) * d); mob.put(j, t, { x: px, z: pz, yaw, pose: { ...w, ...wave, headZ: 0.08 }, face: p.k > 0.4 ? X.laugh : X.polite, hide: mob.who[j].hide }); }));
    light(0, 0, -0.5, 9, [-8.4, 4.4, 2.6], { k: 0, dust: 0.6 }, t); A.cam(t, [lerp(1.5, 0.5, k), lerp(8.6, 9.2, k), lerp(10.4, 10.9, k)], [lerp(0.2, 0, k), 0, -1.6], { fov: 42, roll: lerp(0.05, 0.0, k) }); return look(t, { exposure: 1.1 });
  });
  // 3b  Two of them meet, back to back. They scream, politely.
  S(c3b, T('n4'), (t, k, a) => {
    A.paint(COURT); A.on(court.g); const hit = 0.52, m = go(a, 1.08, 1.34); PAIRS.slice(6).forEach((p, i) => [0, 1].forEach((s) => { const j = 12 + i * 2 + s, d = 1.1 + 0.5 * a, yaw = p.a + s * PI, w = walkPose(-t * 1.0 - p.k, { A: 0.3, K: 0.6 }); if (p.z > 1.5) return; const [px, pz] = round(p.x * 1.2 - Sn(yaw) * d, p.z - 1.6 - Cs(yaw) * d); mob.put(j, t, { x: px, z: pz, yaw, pose: { ...w, armR: [2.62, 0.45 + Sn(t * 9 + p.k * 9) * 0.24, 0], elbowR: 0.45 }, face: X.polite }); }));
    [[laugh, -1], [singer, 1]].forEach(([w, s], j) => { const x = s * (0.27 + 0.95 * Math.max(0, hit - a) + 0.12 * outCubic((a - hit) / 0.3) * (a > hit)), hop = a > hit ? 0.2 * bump(a, hit, hit + 0.34) : 0, scream = a > hit && m < 0.5, walk = walkPose(-t * 1.1 - j * 0.5, { A: 0.36, K: 0.7 }), greet = { ...walk, armR: [2.62, 0.4 + Sn(t * 9 + j) * 0.24, 0], elbowR: 0.45, headZ: s * 0.06 }; const pose = a < hit ? greet : mix(poseOf('shock', t), { ...poseOf('pray', t), lean: 0.3, headX: 0.25 }, m); be(w, t, x, 3.1, s * lerp(1.12, 0.62, go(a, hit, hit + 0.4)), pose, a < hit ? { mouth: 'grin', eyes: 0.95, blush: 0.6, browY: 0.3 } : scream ? 'shock' : { mouth: 'smirk', eyes: 0.35, blush: 0.9, brow: -0.4 }, { y: hop }); if (a > hit + 0.06) said(aah[j], w, inv(hit + 0.06, hit + 0.2, a) * (1 - go(a, 1.15, 1.3)), s * 0.12, 0.54); });
    singer.root.updateMatrixWorld(true); at(phone, 0, 0, 0); const pp = front(singer, 0.2, 0.08, 0.24); phone.position.copy(pp); phone.rotation.set(-0.15, singer.root.rotation.y, 0.12); light(0, 1.2, 3, 4.6, [-7.4, 5, 4.4], { k: 2.4, face: [-0.4, 1.0, 3.0] }, t); A.cam(t, [lerp(-0.25, 0.1, k), 1.55, lerp(7.7, 7.35, k)], [0, 1.42, 3.1], { fov: 38, hits: [c3b + hit], amp: 0.06, d: 0.3 }); return look(t);
  });

  // ---- Dev ----
  const CAMP = { tent: V(-0.82, 0, 2.15), dev: V(0.38, 0, 2.75), fire: V(0.0, 0, 3.5), sir: V(1.08, 0, 2.85) };
  const camp = (t, skip = []) => { A.on(klass.g); crowd(t, (i, s, p) => { const dx = CAMP.dev.x - s.x, dz = CAMP.dev.z - s.z; return { head: [0.14 + s.r * 0.02, Math.atan2(dx, dz), 0.1 * Sn(p.k * 40)], face: X.narrow, pose: { ...poseOf(p.k > 0.6 ? 'think' : 'desk', t + p.k * 5, true), lean: 0.16 } }; }, skip, 7); at(tent, CAMP.tent.x, 0, CAMP.tent.z, 0.3); tent.wave(t); at(fire, CAMP.fire.x, 0, CAMP.fire.z); fire.at(t); at(frog, -0.8, 1.76, 1.9, 0.5); frog.position.y += 0.05 * Math.abs(Sn(t * 2.2)); };
  // 4a  We all thought it was Dev. The whole class thinks it, behind him. He is delighted.
  const c4b = W('n4', 0.52);
  S(T('n4'), c4b, (t, k, a) => {
    camp(t); tent.visible = false; frog.visible = false; fire.visible = false; be(dev, t, 0.38, 2.75, 0.02, { armR: [2.62, 0.42 + Sn(t * 10) * 0.26, 0], elbowR: 0.5, headZ: 0.09, lean: 0.03 }, { mouth: 'grin', eyes: 0.98, blush: 0.8, browY: 0.5 }); grab(dev, 'L', [0.62, 1.42, 3.2], { out: 0.7 }); at(mallow, 0.62, 1.52, 3.24, 0, 1.15, PI, -0.25);
    light(0.3, 1.6, 2.4, 5.2, DAYKEY, { k: 2.8, face: [-0.6, 0.8, 2.6] }, t); A.cam(t, [lerp(0.62, 0.3, k), lerp(1.86, 1.8, k), lerp(5.75, 5.4, k)], [lerp(0.42, 0.3, k), 1.6, 2.7], { fov: 38 }); return look(t);
  });
  // 4b  He came with a tent. One of its legs stands on an unopened letter. Sir is offered a marshmallow on a pair of compasses.
  S(c4b, T('n5'), (t, k, a) => {
    camp(t); const g = go(a, 0.15, 0.7), b = go(a, 0.75, 1.15); be(dev, t, 0.38, 2.75, 0.75, { lean: 0.1 }, { mouth: 'grin', eyes: 0.98, blush: 0.8, browY: 0.5 }); const m = V(lerp(0.52, 0.86, g), lerp(1.02, 1.36, g), lerp(3.32, 3.2, g)); grab(dev, 'L', m, { out: 0.5 }); at(mallow, m.x + 0.03, m.y + 0.06, m.z + 0.03, 0, 1.15, 0, lerp(0.5, 1.5, g)); be(sir, t, CAMP.sir.x, CAMP.sir.z, -0.62, { lean: 0.16 - 0.1 * b, headX: 0.12, armL: [0.3, 0.12, 0], elbowL: 0.5 }, b > 0.5 ? { mouth: 'smirk', eyes: 1.0, browY: 0.8, blush: 0.4 } : { mouth: 'sip', eyes: 1.12, browY: 0.6 }); grab(sir, 'R', [lerp(1.02, 0.98, b), lerp(1.1, 1.3, b), 3.22], { out: 0.6 }); at(pan, -0.2, 0.03, 4.72, 0.9); at(trek, 0.15, 2.92, 1.35, -0.06, 0.92);
    light(0, 1.0, 2.4, 5.2, DAYKEY, { k: 2.6, face: [-0.5, 1.2, 3.8] }, t); A.lamp([0.02, 0.6, 3.7], 2.6 + 0.4 * Sn(t * 15), '#ff9a3a', 6); const s = outCubic(k * 1.25); A.cam(t, [lerp(0.6, -0.06, s), lerp(1.8, 2.05, s), lerp(6.6, 8.95, s)], [lerp(0.42, -0.02, s), lerp(1.3, 0.78, s), 2.5], { fov: 45 }); return look(t);
  });

  // ---- the vote ----
  const hall = (t, fn, n = 16) => { A.paint(LAMP); A.on(mess.g); for (let i = 0; i < n; i++) { const r = Math.floor(i / 6), c = i % 6, p = mob.who[i + 20], o = fn(i, p); if (o) mob.put(i + 20, t, { x: (c - 2.5) * 0.78 + (r % 2) * 0.36 + 0.1 * Sn(p.k * 9), z: -1.35 - r * 0.85, y: r * 0.12, hide: hideOf[p.hide], yaw: 0, ...o }); } A.lamp([0, 3.0, -0.6], 3, '#ffd890', 9); };
  // 5a  Paper, paper, paper: DEV. Dev. DEV. dev! (locked frame)
  const c5b = W('n5', 0.44), BEAT = 0.285;
  S(T('n5'), c5b, (t, k, a) => {
    const n = Math.min(3, Math.floor(Math.max(0, a - 0.02) / BEAT)), b = a - 0.02 - n * BEAT; hall(t, (i, p) => ({ head: [0.3, (0.1 - (((i % 6) - 2.5) * 0.78)) * 0.35, 0], face: p.k > 0.5 ? X.down : X.front })); at(box, 0, P.TABLE.y, -0.2); const drop = go(b, 0, 0.1); at(slips[n], 0.0, lerp(1.95, 1.5, drop), 0.6, 0, 1.42, -0.12, 0.03 * (n % 2 ? 1 : -1) + 0.12 * (1 - drop)); at(taker, 0.34, lerp(1.95, 1.5, drop) - 0.06, 0.6, 0, 1.0); for (let i = 0; i < n; i++) at(slips[i], -0.62 - 0.05 * i, P.TABLE.y + 0.02 + i * 0.012, 0.3 + 0.03 * i, 0, 1.0, -H, 0.3 - 0.4 * i);
    light(0, 1.2, 0, 4, [-1.2, 8, 2.6], { k: 1.7, face: [0, 1.2, 2.6], color: '#ffe0a8', dust: 0.4 }, t); A.cam(t, [0.0, 2.1, 3.1], [0, 1.4, -0.1], { fov: 38, loose: 0.004 }); return look(t, { exposure: 0.98, sat: 1.2, vig: 0.54 });
  });
  // 5b  The last one has a little tent on it. He claps for the winner, shakes hands, and asks when the job begins.
  S(c5b, T('n6'), (t, k, a) => {
    const q = go(a, 0.95, 1.2); hall(t, (i, p) => (i === 2 || i === 3 ? null : { head: [0.05, clamp((0 - ((i % 6) - 2.5) * 0.78) * 0.6, -0.8, 0.8), 0], face: i % 3 ? X.polite : X.narrow, clap: true })); mob.list.forEach(({ o, p }) => { if (o.clap) clapping(p.rig, t * 0.8 + p.k * 4, 0.5); }); at(box, -0.78, P.TABLE.y, -0.1, 0.22, 0.92); at(slips[4], 0.02, P.TABLE.y + 0.215, 0.46, -0.04, 1.28, -0.16, 0); for (let i = 0; i < 4; i++) at(slips[i], 0.95 + 0.04 * i, P.TABLE.y + 0.02 + i * 0.012, 0.22 + 0.05 * i, 0, 0.95, -H, 0.3 - 0.4 * i);
    be(dev, t, -0.02, -0.82, 0.12 + 0.4 * q, { headZ: 0.08 * Sn(t * 6), lift: 0.03 * Math.abs(Sn(t * 10.5)) }, { mouth: 'grin', eyes: 0.96, blush: 0.9, browY: 0.5 }); const hs = V(0.4, 1.32 + 0.05 * Sn(t * 16) * q, -0.42); if (q < 0.5) clapping(dev, t, 1, 0.42, 0.42); else { grab(dev, 'L', hs, { out: 0.4 }); grab(dev, 'R', front(dev, -0.1, 0.36, 0.3), { out: 0.6 }); } be(captain, t, 0.86, -0.72, -0.62, {}, { mouth: 'smirk', eyes: 0.95, browY: 0.5, brow: -0.4, lookX: -0.5 }); if (q >= 0.5) grab(captain, 'R', hs.clone().add(V(0.05, 0, 0.02)), { out: 0.4 }); else clapping(captain, t + 0.2, 0.6);
    light(0, 1.2, -0.4, 4, [-1.2, 8, 3.4], { k: 1.7, face: [-0.1, 1.2, 3.0], color: '#ffe0a8', dust: 0.4 }, t); A.cam(t, [lerp(0.26, 0.12, k), lerp(1.95, 2.0, k), lerp(3.35, 3.05, k)], [lerp(0.12, 0.1, k), lerp(1.1, 1.18, k), -0.5], { fov: 41 }); return look(t, { exposure: 0.98, sat: 1.2, vig: 0.5 });
  });

  // ---- Aisha ----
  const s1 = P.seatOf(AI), DY = P.TH ? 0.92 : 0, desk1 = (t, n) => { at(peek, s1.x + 0.2, DY + 0.012, 0.735, 0, 1, -H, -0.35); at(note, s1.x + 0.02, DY + 0.02, 0.58, 0, 0.62); return n; };
  const penAt = (o, w, x, z, down, t) => { const wr = 0.02 * Sn(t * 17) * (1 - down), y = lerp(DY + 0.13, DY + 0.018, down), px = lerp(x - 0.1 + wr, x - 0.26, down), pz = lerp(z, z - 0.03, down); at(o, px, y, pz, 0, 0.9, lerp(-0.5, H, down), lerp(0.45, 0, down)); grab(w, 'R', [px + lerp(-0.01, 0.0, down), y + 0.02 + 0.04 * down, pz - 0.05], { out: 0.6 }); };
  // 6a  On every list there is one name at the top.
  const c6b = W('n6', 0.43);
  S(T('n6'), c6b, (t, k, a) => {
    A.on(klass.g); desk1(t); crowd(t, (i, s, p) => ({ pose: 'write', head: [0.34, 0, 0], face: X.down }), [0, AI, 2], 4); [[laugh, 0], [captain, 2]].forEach(([w, i]) => sitAt(w, t, i, { lean: 0.2, headX: 0.3 }, { mouth: 'flat', eyes: 0.6, lookY: 0.7 })); sitAt(aisha, t, AI, { lean: 0.0, headX: 0.1 }, { mouth: 'smirk', eyes: 0.8, lookY: 0.5 }); penAt(pens[0], aisha, s1.x + 0.05, 0.62, 0, t); grab(aisha, 'L', [s1.x + 0.22, DY + 0.05, 0.56]);
    light(-2.6, 1.7, 0.6, 4.6, [3.4, 6.4, 6.2], { k: 2.6, face: [1.6, 0.8, 2.6] }, t); const s = smooth(inv(0.1, 0.56, k)); A.cam(t, [lerp(-1.75, -2.95, s), lerp(2.3, 2.55, s), lerp(3.55, 3.2, s)], [lerp(-3.85, -1.42, s), lerp(2.1, 1.2, s), lerp(2.0, 0.1, s)], { fov: 41 }); return look(t);
  });
  // 6b  She puts her pen down. Then everybody puts the pen down.
  S(c6b, T('n7'), (t, k, a) => {
    A.on(klass.g); desk1(t); const d = go(a, 0.45, 0.75), e = (q) => go(a, 0.85 + q, 1.05 + q); crowd(t, (i, s, p) => { const u = e(0.14 + s.r * 0.09 + p.k * 0.1); return { pose: u > 0.5 ? 'desk' : 'write', head: [lerp(0.36, 0.0, u), u * clamp((s1.x - s.x) * 0.3, -0.7, 0.7), 0], face: u > 0.5 ? X.front : X.down }; }, [0, AI, 2], 6);
    [[laugh, 0, 1, 0.0], [captain, 2, 2, 0.07]].forEach(([w, i, n, q]) => { const s = P.seatOf(i), u = e(q); sitAt(w, t, i, { lean: 0.16 * (1 - u), headX: 0.32 * (1 - u) }, { mouth: 'flat', eyes: lerp(0.62, 1, u), lookY: 0.6 * (1 - u), lookX: (i ? -0.8 : 0.8) * u, browY: 0.3 * u }); w.head.rotation.y = (i ? -0.35 : 0.35) * u; penAt(pens[n], w, s.x + 0.05, 0.62, u, t + i); grab(w, 'L', [s.x + 0.22, DY + 0.05, 0.56]); });
    sitAt(aisha, t, AI, { lean: 0.02 - 0.03 * d, headX: 0.12 * (1 - d) }, { mouth: 'smirk', eyes: lerp(0.8, 0.98, d), lookY: 0.5 * (1 - d), browY: 0.25, blush: 0.3 }); penAt(pens[0], aisha, s1.x + 0.05, 0.62, d, t); grab(aisha, 'L', [s1.x + 0.22, DY + 0.05, 0.56]);
    light(s1.x, 1.3, 0, 4.2, DAYKEY, { k: 2.8, face: [0.5, 0.8, 2.6] }, t); A.cam(t, [s1.x + lerp(0.24, 0.05, k), lerp(1.74, 1.68, k), lerp(4.5, 3.25, smooth(k))], [s1.x + 0.02, lerp(1.24, 1.32, k), 0], { fov: 40 }); return look(t);
  });
  // 7a  A hand wants to go up. One centimetre. The other hand takes it down.
  const c7b = W('n7', 0.5);
  S(T('n7'), c7b, (t, k, a) => {
    A.on(klass.g); desk1(t); crowd(t, (i, s, p) => ({ pose: 'desk', head: [0, 0.2 * Sn(p.k * 30), 0], face: X.front }), [AI], 6); const u = go(a, 0.2, 0.62), see = go(a, 0.62, 0.8), down = go(a, 0.98, 1.24), h = 0.34 * u * (1 - down) + 0.07 * bump(a, 1.42, 1.7), hx = s1.x - 0.3, hy = DY + 0.09 + h; sitAt(aisha, t, AI, { lean: 0.03, headX: 0.2 * see }, { mouth: see > 0.5 ? 'worry' : 'smirk', eyes: see > 0.5 ? 1.12 : 0.95, lookX: -0.8 * see, lookY: 0.5 * see, brow: -0.8 * see, browY: 0.4 }); aisha.head.rotation.y = -0.3 * see;
    grab(aisha, 'R', [hx, hy, 0.46], { out: 0.7 }); const o = lerp(0, 1, go(a, 0.8, 0.98)); grab(aisha, 'L', V(lerp(s1.x + 0.22, hx + 0.03, o), lerp(DY + 0.06, hy + 0.11, o), lerp(0.52, 0.5, o)), { out: 0.35 }); at(pens[0], s1.x + 0.36, DY + 0.018, 0.55, 0, 0.9, H);
    light(s1.x, 1.3, 0, 3.4, DAYKEY, { k: 2.4, face: [0.5, 0.6, 2.0] }, t); A.cam(t, [s1.x + lerp(-0.1, -0.16, k), lerp(1.62, 1.58, k), lerp(2.62, 2.4, k)], [s1.x - 0.08, 1.33, 0.1], { fov: 39 }); return look(t);
  });
  // 7b  Three in the morning. She looks the answer up, in nine books, alone.
  const lampRoom = (t, desk) => { A.paint(NIGHT); A.on(room.g); room.desk.visible = desk; room.nook.visible = !desk; };
  S(c7b, T('n8'), (t, k, a) => {
    lampRoom(t, true); be(aisha, t, 0, -0.78, 0, { ...poseOf('desk', t, true), lean: 0.16, headX: 0.12 }, { mouth: 'flat', eyes: 0.66, lookY: 0.75, brow: -0.4 }, { seat: true }); aisha.head.rotation.y = 0.34 * Sn(a * 2.1); [[-0.98, -0.2, 0.42], [-0.98, 0.36, 0.2], [-0.4, 0.42, -0.06], [0.24, 0.44, 0.08], [0.92, 0.38, -0.22], [0.96, -0.18, -0.4], [-0.36, -0.06, 0.05], [0.32, -0.04, -0.06], [-0.05, 0.2, 0]].forEach(([x, z, r], i) => at(books[i], x, 0.96 + (i === 8 ? 0.055 : 0), z, r, 0.88)); grab(aisha, 'R', [-0.22 + 0.14 * Sn(a * 2.4), 1.06, 0.1], { out: 0.6 }); grab(aisha, 'L', [0.34, 1.03, -0.02], { out: 0.6 }); at(lamp, 0.62, 0.94, -0.36, -0.7, 1.15); at(clock, -0.62, 0.94, -0.42, 0.25); clock.at(3.02 + a * 0.02); at(cup, 1.2, 0.94, 0.14, 0.4);
    light(0, 1, 0, 3, [1.6, 7.4, 1.5], { k: 0.9, face: [0.3, 1.2, 1.7], color: '#ffd8a0', dust: 0.5, rimDir: [-4, 6, -5] }, t); A.lamp([0.5, 1.75, 0.1], 1.5, '#ffca78', 5); A.cam(t, [lerp(-0.2, 0.14, k), lerp(2.75, 2.6, k), lerp(3.05, 2.8, k)], [0, lerp(0.92, 1.0, k), lerp(-0.08, -0.14, k)], { fov: 43, roll: lerp(-0.03, 0.03, k) }); return look(t, { exposure: 1.2, vig: 0.55, bloom: 0.5 });
  });
  // 8  She has read it until it became cloth. On the mirror hangs her admit card, with a ruler. From the line to her own eyes.
  S(T('n8'), T('n9'), (t, k, a) => {
    lampRoom(t, false); const X0 = -0.36, m = smooth(inv(0.3, 0.72, k)), low = { mouth: 'worry', eyes: 0.66, lookY: 0.7, brow: -0.9 }, seen = { mouth: 'worry', eyes: 0.98, brow: -1.0, browY: 0.15, lookX: 0.25 }, up = go(a, 1.18, 1.62), body = { ...poseOf('hold', t), headX: lerp(0.4, 0.05, up) }; aisha.plait(false);
    be(aisha, t, X0, 0.94, PI, body, low); be(aisha2, t, X0, -0.94, 0, body, up > 0.4 ? seen : low); aisha2.head.rotation.y = 0.2 * up; held(mine, aisha, 0, 0.36, 0.46, { rx: -0.75 }); mine.at({ t }); for (const [h, s] of [['L', 1], ['R', -1]]) onEdge(aisha, h, mine, -s * 0.17, -0.12); held(extra[0], aisha2, 0, 0.36, 0.46, { rx: -0.75, s: 1.15 }); extra[0].at({ t }); for (const [h, s] of [['L', 1], ['R', -1]]) onEdge(aisha2, h, extra[0], -s * 0.16, -0.12);
    at(admit, 0.12, 2.21, 0.03, 0, 0.84, 0, -0.04); at(lamp, -1.55, 0.72, -2.3, 0.7, 1.3);
    light(X0, 1.7, -0.6, 3, [2.4, 6.4, 5.4], { k: 2.2, face: [0.75, 0.1, 0.35], color: '#ffd8a4', dust: 0.4, rimDir: [-4, 5, -4] }, t); A.lamp([0.7, 2.2, 0.6], 1.6, '#ffc878', 5); A.cam(t, [lerp(0.64, 0.38, m), lerp(2.15, 1.96, m), lerp(2.4, 1.72, m)], [lerp(-0.26, -0.19, m), lerp(1.42, 1.73, m), lerp(0.2, -0.4, m)], { fov: lerp(43, 41, m), loose: 0.01 }); return look(t, { exposure: 1.2, vig: 0.55, sat: 1.06 });
  });

  // ---- the corridor: here the sun begins ----
  const SUN = [-7, 4.0, 3.4], sunAt = (t) => lerp(0.0, 1, clamp((t - T('n9')) / (T('n13') + 1.6 - T('n9'))) ** 1.15), street = (t, o = {}) => { const s = sunAt(t); A.paint(sunUp(s)); cor.at({ sun: s, glowC: '#' + c1.set('#c8dcd0').lerp(c2.set('#ffdf9a'), s).getHexString(), glowK: lerp(0.8, 1.5, s), ...o }); return s; };
  const walkA = (t, x, z, yaw, sp, t0, face) => { const d = (t - t0) * sp; return be(aisha, t, x + Sn(yaw) * d, z + Cs(yaw) * d, yaw, { ...walkPose(t * 0.98, { A: 0.36, K: 0.75 }), headX: 0.12 }, face); };
  const carry = (w, o, y = 0.3, z = 0.4, rx = -0.6, s = 1) => { held(o, w, 0, y, z, { rx, s }); for (const [h, e] of [['L', 1], ['R', -1]]) onEdge(w, h, o, -e * 0.175, -0.12); };
  // 9a  One morning. A bag, an ironed shirt, the letter in both hands.
  const c9b = W('n9', 0.56);
  S(T('n9'), c9b, (t, k, a) => {
    street(t, { turned: true }); aisha.plait(false); aisha.bag.visible = true; walkA(t, -0.36, -2.6, PI, 1.25, T('n9'), 'down'); carry(aisha, mine); mine.at({ t }); const z = aisha.root.position.z; light(0, 1.4, z, 7, SUN, { k: 1.4, face: [-1.2, 1.4, 2.0] }, t); A.cam(t, [lerp(0.42, 0.3, k), lerp(1.55, 1.7, k), z + lerp(4.5, 4.1, k)], [0.1, lerp(1.3, 1.36, k), z - 2], { fov: 41 }); return look(t, { exposure: 1.12 });
  });
  // 9b  "Good morning. It is me." At the corner she lets the cleaning machine go first.
  S(c9b, T('n10'), (t, k, a) => {
    street(t); aisha.bag.visible = true; const b = bump(a, 0.45, 1.2); be(aisha, t, -0.55, -7.6, PI - 0.12, { lean: 0.02 + 0.22 * b, headX: 0.05 + 0.12 * b }, { mouth: a < 0.5 ? (Sn(t * 19) > -0.1 ? 'talk' : 'flat') : 'smirk', eyes: 1.0 - 0.3 * b, brow: -0.7, browY: 0.2, lookX: 0 }); carry(aisha, mine, 0.34, 0.4, -0.75); mine.at({ t }); const x = lerp(2.1, 0.12, outCubic(k * 1.05)); at(scrub, x, 0, -8.95, -H - 0.12, 0.94); scrub.brush.forEach((o, i) => { o.rotation.y = t * 9 * (i ? 1 : -1); }); scrub.lamp.visible = scrub.halo.visible = (t * 2.6) % 1 < 0.6; const r = mob.put(7, t, { x: x + 0.3, y: 0.2, z: -8.93, yaw: -H - 0.12, seat: true, hide: 4, face: X.polite, head: [0.1 * b, 0.55, 0] }); for (const s of ['L', 'R']) P.reach(r, s, V(x - 0.22, 1.12, -8.93 + (s === 'L' ? 0.14 : -0.14)));
    light(0, 1.3, -8, 5, [-7, 4.0, -1.5], { k: 2.4, face: [-0.5, 1.2, -2.8] }, t); A.cam(t, [lerp(-0.25, -0.1, k), 1.8, lerp(-13.6, -13.1, k)], [lerp(-0.05, 0.0, k), 1.02, -8.1], { fov: 40 }); return look(t, { exposure: 1.12 });
  });

  // ---- the queue ----
  const QX = (i) => 0.62 + 0.36 * Sn(i * 1.9 + 0.6), QZ = (i) => -0.2 - i * 0.98, YAW = (i) => -0.5 + 0.26 * Sn(i * 2.7), LETTERS = (i) => i % 3 === 1;
  const queue = (t, fn, { from = 0, to = 58, skip = [] } = {}) => { mob.paper('soft'); for (let i = from; i < to; i++) { if (skip.includes(i)) continue; const p = mob.who[i], o = fn(i, p) || {}, x = QX(i), z = QZ(i); mob.put(i, t, { x, z, yaw: YAW(i), hide: p.hide, ...(LETTERS(i) ? { sheet: [0.28, 0.42, -0.55, 0, 0.36] } : {}), ...o }); mob.sack(i, x + (i % 2 ? 0.5 : -0.42) * 0.9, 0, z + 0.3, p.k * 2, 0.92); } };
  const teaMan = (t, z = -6.4, face = 'down', o = {}) => { be(tea, t, -1.02, z, 0.75, { headX: 0.36, ...o }, face); grab(tea, 'R', front(tea, -0.3, 0.12, 0.4)); const p = tea.hand.R.localToWorld(V(0, -0.1, 0.02)); at(kettle, p.x, p.y - 0.46, p.z, 0.4, 0.9); };
  const kabirSits = (t, face, o = {}, yaw = -0.5) => { kabir.corner.visible = false; at(chair, 0.62, 0, 0.42, yaw); be(kabir, t, 0.62, 0.47, yaw, { ...poseOf('sit', t, true), lean: 0.14, ...o }, face, { seat: true }); };
  // 10  There was a queue, from the office to the end of the world. They look at their shoes. Then the first one looks up. Then all of them.
  S(T('n10'), T('a1'), (t, k, a) => {
    street(t); mob.far = 13; const t0 = W('n10', 1) + 0.04, eye = V(-0.4, 2.3, 3.0), upK = (d) => go(t - t0 - d, 0, 0.26); queue(t, (i, p) => { const u = upK(0.34 + Math.min(i, 40) * 0.009 + p.q * 0.2), z = QZ(i), yaw = YAW(i), want = Math.atan2(eye.x - QX(i), eye.z - z) - yaw; return { head: [lerp(0.5, -0.03, u), clamp(want, -1, 1) * u, 0.06 * Sn(p.k * 20)], face: u > 0.5 ? (p.k > 0.45 ? X.wow : X.front) : X.down }; }, { from: 1 });
    const f = upK(0); kabirSits(t, f > 0.5 ? { mouth: 'sip', eyes: 1.12, browY: 0.6, brow: -0.5 } : { mouth: 'worry', eyes: 0.5, lookY: 0.9, brow: -0.8 }, { headX: 0.5 * (1 - f) }); if (f > 0) gaze(kabir, eye.x, eye.y, eye.z, f); held(his, kabir, 0, 0.16, 0.44, { rx: -1.0 }); his.at({ t }); for (const [h, s] of [['L', 1], ['R', -1]]) onEdge(kabir, h, his, -s * 0.17, -0.1); teaMan(t, -6.4, upK(0.5) > 0.5 ? 'o' : 'down', { headX: 0.36 * (1 - upK(0.5)) });
    aisha.plait(false); aisha.bag.visible = true; const w = go(a, 0, 0.45), z = lerp(2.5, 1.95, w); be(aisha, t, -0.72, z, PI, w < 0.98 ? { ...walkPose(t * 0.98, { A: 0.3 * (1 - w), K: 0.6 * (1 - w) }) } : {}, 'o'); carry(aisha, mine, 0.26, 0.4); mine.at({ t });
    light(0, 1.2, -3.5, 9, SUN, { k: 2.4, face: [-1.0, 1.6, 5.4] }, t); const r = smooth(inv(0.08, 0.8, k)); A.cam(t, [lerp(-0.12, -0.42, r), lerp(1.95, 2.78, r), lerp(5.2, 5.7, r)], [lerp(0.2, 0.42, r), lerp(1.45, 0.7, r), -4.5], { fov: 42, loose: 0.01 }); return look(t, { exposure: 1.1, bloom: 0.5 });
  });
  // 11  The turn. The loudest boy in class, on the chair he has brought. Her letter and his letter.
  const pairUp = (t, kf, af, o = {}) => { kabirSits(t, kf, o, -0.42); be(aisha, t, -0.42, 0.5, 0.62, { headX: 0.16 }, af); };
  S(T('a1'), T('k1'), (t, k, a) => {
    street(t); queue(t, (i, p) => ({ head: [i < 5 ? 0.05 : 0.2, 0, 0], face: X.worry }), { from: 1, to: 34 }); const u = go(a, 0.45, 0.85); aisha.bag.visible = true; pairUp(t, { mouth: 'worry', eyes: 1.0, brow: -0.9, lookX: -0.5, lookY: -0.3 }, { mouth: 'worry', eyes: 1.05, brow: -0.7, browY: 0.4, lookX: 0.4, lookY: 0.3 }, { headX: -0.18 * u }); kabir.head.rotation.y = -0.42 * u; aisha.head.rotation.y = 0.22; held(mine, aisha, 0.04, 0.2, 0.42, { rx: -0.35, turn: 0, ry: -0.5 }); mine.at({ t }); onEdge(aisha, 'L', mine, 0.19, -0.1); onEdge(aisha, 'R', mine, -0.19, -0.1); held(his, kabir, 0.02, 0.44, 0.44, { rx: -0.25, turn: 0, ry: 0.32 }); his.at({ t }); onEdge(kabir, 'L', his, 0.19, -0.1); onEdge(kabir, 'R', his, -0.19, -0.1);
    light(0, 1.3, 0.2, 4.4, SUN, { k: 2.8, face: [-0.4, 0.9, 3.0] }, t); A.cam(t, [lerp(-0.02, 0.06, k), 1.72, lerp(4.9, 4.55, k)], [0.1, lerp(1.08, 1.1, k), 0.4], { fov: 39, loose: 0.01 }); return look(t, { exposure: 1.08 });
  });
  // 12  "I think it is me." The line is marked, twice. Three people turn round. No. Me.
  S(T('k1'), T('n11'), (t, k, a) => {
    street(t); const d = (i) => go(a, 0.62 + i * 0.14, 0.86 + i * 0.14), spots = [[-0.42, -0.95], [0.22, -1.35], [1.16, -0.92]]; queue(t, () => ({ face: X.worry }), { from: 4, to: 30 }); const rigs = spots.map(([x, z], i) => { const u = d(i), r = mob.put([2, 4, 9][i], t, { x, z, yaw: lerp(PI - 0.4 * (i - 1), 0.05 - 0.2 * (i - 1), u), face: u > 0.6 ? X.worry : X.down, hide: [1, 0, 3][i] }); if (u > 0.5) P.reach(r, 'R', r.torso.localToWorld(V(0.02, 0.36, 0.27)), { out: 0.7 }); return r; }); rigs.forEach((r, i) => said(says[i], r, inv(0.86 + i * 0.14, 1.0 + i * 0.14, a), [0.27, 0.26, -0.2][i], [0.46, 0.72, 0.5][i]));
    const e = go(a, 0.9, 1.15); kabirSits(t, e > 0.5 ? { mouth: 'flat', eyes: 1.1, lookX: 0.8, browY: 0.6 } : { mouth: 'worry', eyes: 0.82, brow: -1, lookY: 0.2, blush: 0.6 }, { headX: 0.06 }, -0.2); kabir.head.rotation.y = -0.05 + 0.2 * e; at(his, 0.12, 1.08, 0.98, -0.1, 0.84, -0.22, 0.04); his.at({ t }); onEdge(kabir, 'R', his, -0.2, 0.0); grab(kabir, 'L', front(kabir, 0.03, 0.4, 0.25), { out: 0.8 });
    light(0.4, 1.4, 0, 3.8, SUN, { k: 2.6, face: [-0.7, 0.7, 2.6] }, t); A.cam(t, [lerp(0.22, 0.3, k), lerp(1.84, 1.92, k), lerp(3.75, 3.6, k)], [0.42, lerp(1.2, 1.24, k), 0.2], { fov: 41, loose: 0.01 }); return look(t, { exposure: 1.08 });
  });
  // 13a  Along the queue: out of the cap, out of the sock, from behind the phone. One by one they begin to smile.
  const c13b = W('n11', 0.52), ROW = [[captain, -7.2, 0.0], [laugh, -8.25, 0.28], [singer, -9.3, 0.56]];
  S(T('n11'), c13b, (t, k, a) => {
    street(t); queue(t, (i, p) => { const u = go(a, 0.7 + p.k * 0.5, 0.95 + p.k * 0.5); return { yaw: -0.75, face: u > 0.5 ? X.laugh : X.worry, head: [0.06, 0, 0] }; }, { from: 11, to: 44, skip: [] }); ROW.forEach(([w, z, d], j) => { const u = go(a, 0.02 + d, 0.36 + d), s = go(a, 0.3 + d, 0.52 + d); be(w, t, 0.72 + 0.12 * (j % 2), z, -0.72, { headX: 0.14 * (1 - s), lean: j === 1 ? 0.0 : 0.02 }, s > 0.5 ? { mouth: 'grin', eyes: 0.92, blush: 0.75, browY: 0.45 } : { mouth: 'worry', eyes: 0.9, brow: -0.8, lookX: -0.4 }); const src = j === 0 ? w.head.localToWorld(V(0.12, 0.6, 0.3)) : j === 1 ? front(w, 0.12, -0.2, 0.3) : front(w, 0.0, 0.3, 0.36), dst = front(w, 0, 0.3, 0.44), L = extra[j]; held(L, w, 0, 0.3, 0.44, { rx: -0.25, turn: 0, s: lerp(0.45, 1.05, u) }); L.root.position.lerpVectors(src, dst, u).add(V(j ? 0 : 0.42 * bump(u, 0, 1), 0, 0.14 * bump(u, 0, 1))); L.root.updateMatrixWorld(true); L.at({ open: lerp(0.1, 1, u), t }); onEdge(w, 'L', L, 0.17, -0.09); if (j === 0 && u < 0.6) { w.cap.position.y = 0.5 + 0.14 * bump(u, 0, 0.6); grab(w, 'R', w.head.localToWorld(V(-0.3, 0.6 + 0.14 * bump(u, 0, 0.6), 0.16))); } else onEdge(w, 'R', L, -0.17, -0.09); w.corner && (w.corner.visible = false); });
    singer.root.updateMatrixWorld(true); const pp = front(singer, 0.24, 0.02, 0.26); at(phone, pp.x, pp.y, pp.z, -0.72, 0.9, -0.1, 0.1);
    light(0.4, 1.3, -8.2, 4.8, [-7, 4.2, 4.4], { k: 1.8, face: [-1.6, 0.8, 1.8] }, t); A.cam(t, [lerp(-1.62, -1.4, k), 1.72, lerp(-3.7, -5.9, k)], [lerp(0.74, 0.8, k), 1.22, lerp(-7.5, -9.2, k)], { fov: 42 }); return look(t, { exposure: 1.06 });
  });
  // 13b  Even the girl with the gold medal. She holds it in her fist, so that nobody can take it away. She has a receipt.
  S(c13b, T('n12'), (t, k, a) => {
    street(t); queue(t, (i, p) => ({ yaw: -0.5, face: p.k > 0.3 ? X.laugh : X.polite }), { from: 12, to: 40, skip: [] }); const s = go(a, 0.62, 0.92); be(medal, t, 0.62, -10.2, -0.32, { headX: 0.1 * (1 - s), armL: [0.6, 0.1, -0.2] }, s > 0.5 ? { mouth: 'grin', eyes: 0.75, blush: 0.9, brow: -0.5, browY: 0.4 } : { mouth: 'worry', eyes: 0.92, brow: -0.9, lookX: 0.3, lookY: 0.4 }); grab(medal, 'R', front(medal, -0.055, 0.25, 0.3), { out: 0.8 }); const r = go(a, 0.18, 0.5), q = front(medal, 0.36, lerp(0.1, 0.44, r), 0.36); at(rec, q.x, q.y + 0.12, q.z, -0.25, 1.05, -0.08, -0.06); grab(medal, 'L', q.clone().add(V(0, -0.04, -0.02)), { out: 0.5 });
    light(0.5, 1.4, -10.2, 3.8, [-7, 4.2, 5], { k: 2.6, face: [-0.9, 0.7, 2.2] }, t); A.cam(t, [lerp(0.0, 0.12, k), 1.76, lerp(-7.1, -7.45, k)], [lerp(0.62, 0.66, k), 1.5, -10.2], { fov: 38, loose: 0.012 }); return look(t, { exposure: 1.06 });
  });

  // ---- sir ----
  const END = [-7, 4.2, 5.4], place = (t, s = sunAt(t)) => { A.paint(sunUp(s)); office.at(s); return s; }, behindSir = (t, face = X.front) => { mob.paper('soft'); [[1.32, 0.95, -0.95, 12], [1.6, 1.75, -1.1, 30], [-1.55, 1.0, 1.0, 21]].forEach(([x, z, yaw, i], j) => mob.put(i, t, { x, z, yaw, face, head: [0.05, 0, 0], ...(j === 1 ? { sheet: [0.28, 0.42, -0.55, 0, 0.36] } : {}) })); mob.sack(30, 1.75, 0, 1.2, 0.3); };
  const quarter = (t, y = 0.24, z = 0.42) => { held(old, sir, 0, y, z, { rx: -0.3, turn: 0 }); old.at({ t }); };
  // 14a  The end of the line, or its beginning. A box of chalk, two old shoes, and a letter in four pieces.
  const c14b = W('n12', 0.5);
  S(T('n12'), c14b, (t, k, a) => {
    place(t); behindSir(t); room.nook.visible = false; at(clerk.root, 0, -9, 0); clerk.root.visible = false; sir.corner.visible = false; be(sir, t, 0, 1.25, 0.06, { headX: 0.24 * (1 - go(a, 1.3, 1.9)), lean: 0.03 }, { mouth: 'flat', eyes: 0.85, brow: -0.5, lookY: 0.4 * (1 - go(a, 1.3, 1.9)) }); quarter(t, 0.34); onEdge(sir, 'L', old, 0.2, -0.1); onEdge(sir, 'R', old, -0.2, -0.1); at(chalk, -0.64, 0, 1.6, 0.35, 0.95);
    light(0, 1.2, 1.2, 4.2, END, { k: 2.4, face: [-0.5, 0.9, 2.6] }, t); const r = smooth(inv(0.12, 0.86, k)); A.cam(t, [lerp(-0.42, -0.06, r), lerp(0.62, 1.78, r), lerp(4.15, 4.7, r)], [lerp(-0.12, 0, r), lerp(0.42, 1.2, r), 1.2], { fov: 41, loose: 0.01 }); return look(t, { exposure: 1.06 });
  });
  // 14b  He wants to say something, as a professor. Nothing comes. He takes off his glasses.
  S(c14b, T('c1'), (t, k, a) => {
    place(t); behindSir(t, X.worry); const sp = bump(a, 0.25, 0.75), off = go(a, 0.95, 1.45), e = go(a, 1.5, 2.1); be(sir, t, 0, 1.25, 0.05, { headX: 0.03 + 0.1 * bump(a, 0.9, 1.6), lean: 0.02, headZ: 0.03 * e }, a < 0.95 ? { mouth: sp > 0.35 ? 'sip' : 'flat', eyes: 0.95, brow: -0.5 - 0.3 * sp, browY: 0.3 * sp } : e < 0.5 ? { mouth: 'flat', eyes: 0.7, brow: -0.9, lookY: 0.35 } : { mouth: 'worry', eyes: 0.88, brow: -1.05, browY: 0.2, blush: 0.55 }); sir.specs.visible = false; sir.corner.visible = false; sir.root.updateMatrixWorld(true);
    const p0 = sir.head.localToWorld(V(0, 0.284, 0.268)), p1 = front(sir, -0.15, 0.72, 0.42), p = p0.clone().lerp(p1, off).add(V(-0.05 * bump(off, 0, 1), 0.02 * bump(off, 0, 1), 0.12 * bump(off, 0, 1))); at(specs, p.x, p.y, p.z, sir.root.rotation.y * (1 - off) - 0.35 * off, 1, 0.35 * off, -0.12 * off); if (a > 0.55) grab(sir, 'R', p.clone().add(V(-0.2 * (1 - 0.2 * off), -0.05, 0.02)), { out: 0.9, palm: 0.05 }); quarter(t, 0.14); onEdge(sir, 'L', old, 0.2, -0.05);
    tear.forEach((o, i) => { o.visible = e > 0.3; if (e > 0.3) { o.position.copy(sir.head.localToWorld(V((i ? 1 : -1) * 0.15, lerp(0.232, 0.222, go(a, 1.6, 2.8)), 0.262))); o.scale.setScalar(0.6 + 0.4 * e); } });
    light(0, 1.6, 1.2, 3.6, END, { k: 1.8, face: [-0.55, 0.45, 2.0], dust: 0.6 }, t); A.cam(t, [lerp(-0.2, -0.12, k), lerp(1.86, 1.88, k), lerp(3.75, 3.42, smooth(k))], [-0.02, lerp(1.6, 1.62, k), 1.25], { fov: 38, loose: 0.006 }); return look(t, { exposure: 1.05 });
  });

  // 15a  The clerk holds the letter to the lamp. He looks at the printer. The printer looks back.
  const c15b = W('c1', 0.83);
  S(T('c1'), c15b, (t, k, a) => {
    place(t, Math.max(0.72, sunAt(t))); const up = 1 - go(a, 0.5, 0.95), turn = go(a, 0.62, 0.95) * (1 - go(a, 1.55, 1.85)); at(printer, 0.62, 0.14, -2.35, -0.22, 0.82); printer.look(-0.9 * go(a, 0.9, 1.1), (t * 0.9) % 1 < 0.08 ? 0.1 : 1, -0.4); printer.out.root.visible = false;
    be(clerk, t, -0.34, -0.72, 0.16, { lean: 0.04, headX: -0.16 * up }, { mouth: 'flat', eyes: up > 0.5 ? 0.8 : 0.72, brow: -0.1, lookX: 0.8 * turn, lookY: -0.6 * up }); clerk.head.rotation.y = 0.62 * turn - 0.1 * up; clerk.head.rotation.x += 0; const c = V(lerp(-0.12, -0.2, up), lerp(1.42, 2.0, up), lerp(-0.2, -0.3, up)); at(old, c.x, c.y, c.z, lerp(0.1, 0.35, up), 0.86, lerp(-0.5, 0.05, up), 0.04); old.at({ t }); onEdge(clerk, 'L', old, 0.2, -0.12); onEdge(clerk, 'R', old, -0.2, -0.12); at(stamp, 0.42, 1.14, 0.12);
    light(0, 1.7, -0.6, 3.8, [2.2, 5.6, 6.6], { k: 3.0, face: [0.15, 0.5, 1.6], color: '#ffe0b0', dust: 0.4 }, t); A.lamp([-0.6, 2.5, -1.0], 3.0, '#ffd890', 6); A.cam(t, [lerp(0.1, 0.02, k), 1.8, lerp(3.05, 2.35, smooth(k))], [0.02, lerp(1.72, 1.76, k), -0.6], { fov: 38, loose: 0.006 }); return look(t, { exposure: 1.06 });
  });
  // 15b  Twenty years of service, one medal. Very quietly it prints one more.
  S(c15b, T('n13'), (t, k, a) => {
    place(t, Math.max(0.72, sunAt(t))); at(printer, 0.62, 0.14, -2.35, -0.22, 0.82); printer.look(a < 0.42 ? -0.9 : a < 0.75 ? 0.9 : 0, a > 0.75 && a < 0.83 ? 0.1 : 1, a > 0.8 ? 0.9 : -0.6); const o = printer.out; o.root.visible = true; const q = go(a, 0.28, 1.0); o.root.position.set(0, 0.165, lerp(0.02, 0.5, q)); o.at({ t, sag: 0.3 }); be(clerk, t, -0.5, -0.85, 0.16, {}, 'flat');
    light(0.6, 1.6, -2.2, 3.0, [1.2, 5.2, 7], { k: 0.7, face: [-0.35, 0.7, 1.9], color: '#ffe0b0', dust: 0.4 }, t); A.lamp([-0.6, 2.5, -1.0], 1.0, '#ffd890', 6); A.cam(t, [lerp(0.36, 0.4, k), lerp(2.12, 2.06, k), lerp(-0.1, -0.35, k)], [0.6, lerp(1.3, 1.28, k), -2.3], { fov: 42, loose: 0.006 }); return look(t, { exposure: 0.86 });
  });

  // ---- nobody too many ----
  const FAR = [7, 4.6, -3.2], turnRound = (t, o = {}) => { street(t, { near: false, ...o }); cor.g.rotation.y = PI; cor.g.position.z = -57; }, SX = (i) => 0.16 + 0.5 * Sn(i * 1.9 + 0.6), SZ = (i) => -9.6 - i * 0.86, sit = (t, i, u) => ({ ...mix(poseOf('stand', t), poseOf(i % 4 === 1 ? 'cheer' : 'sit', t, true), u), lift: 0 });
  const LINE = (t, t0, fn = () => ({}), n = 50) => { mob.paper('soft'); mob.far = 12; for (let i = 0; i < n; i++) { const p = mob.who[i], u = go(t - t0 - p.q * 0.35 - Math.min(i, 30) * 0.012, 0, 0.34), z = SZ(i), x = SX(i), yaw = 0.5 * Sn(i * 2.3); mob.put(i, t, { x, z, yaw, pose: { ...mix(poseOf('stand', t + p.k * 5), poseOf('sit', t + p.k * 5, true), u) }, face: p.k > 0.62 ? X.shut : p.k > 0.12 ? X.laugh : X.polite, head: [-0.04 - 0.1 * p.q, 0.3 * Sn(t * 1.4 + p.k * 20), 0.12 * Sn(t * 2.2 + p.k * 9)], hide: p.hide, ...fn(i, p, u) }); mob.sack(i, x - Sn(yaw) * 0.1 * u + (1 - u) * 0.46, 0, z - 0.12 * u, yaw, 1.02); } };
  const PAL = { x: -0.02, z: -7.55 };
  const friends = (t, a, s, hand) => { // sir has made room on his bag; her hand goes up, all the way
    sir.corner.visible = false; mob.sack(5, PAL.x + 0.34, 0, PAL.z - 0.1, 0.05, 1.06); mob.sack(2, PAL.x - 0.34, 0, PAL.z - 0.1, -0.05, 1.06); A.put(sir, t, { x: lerp(PAL.x, PAL.x + 0.44, go(a, 0.05, 0.4)), z: PAL.z, yaw: -0.22, seat: true, pose: { ...poseOf('sit', t, true), lean: 0.03 }, face: { mouth: 'grin', eyes: 0.85, blush: 0.8, browY: 0.4, lookX: -0.5 } }); sir.head.rotation.y = -0.35; sir.specs.visible = true; const q = front(sir, 0.12, 0.12, 0.36); at(old, q.x, q.y, q.z, -0.2, 0.9, -0.9, 0); old.at({ t }); grab(sir, 'L', q.clone().add(V(0.14, 0, 0)));
    A.put(aisha, t, { x: lerp(PAL.x - 0.86, PAL.x - 0.4, s), z: lerp(PAL.z + 0.2, PAL.z, s), yaw: 0.12, seat: true, pose: { ...mix(poseOf('stand', t), poseOf('sit', t, true), s), headX: -0.06 }, face: hand > 0.4 ? { mouth: 'grin', eyes: 0.98, blush: 0.85, browY: 0.55 } : { mouth: 'smirk', eyes: 0.95, blush: 0.6, browY: 0.3 } }); aisha.root.updateMatrixWorld(true); const h = aisha.torso.localToWorld(V(-0.36, lerp(0.1, 1.42, hand), lerp(0.36, 0.08, hand))); grab(aisha, 'R', h, { out: 1.1 }); aisha.arm.R.scale.y = 1 + 0.28 * clamp(hand); };
  // 16a  Nothing. Then somebody laughs. Then the whole corridor sits down on its bags, and a hand goes up.
  const c16b = W('n13', 0.78);
  S(T('n13'), c16b, (t, k, a) => {
    turnRound(t); LINE(t, T('n13') + 0.24, (i) => (i === 1 || i === 2 ? {} : {})); friends(t, a, go(a, 0.2, 0.55), outBack(inv(0.72, 1.15, a))); kabirAt(t, a); light(0, 1.3, -8, 6, FAR, { k: 2.6, face: [0.4, 0.9, 3.4] }, t); A.cam(t, [lerp(0.0, -0.08, k), lerp(1.9, 2.15, k), lerp(-3.4, -3.2, k)], [-0.06, lerp(1.0, 1.08, k), -7.8], { fov: 41 }); return look(t, { exposure: 1.04, bloom: 0.5 });
  });
  // 16b  One long line, nobody too many. The letters fly. And round the corner comes Dev, in pyjamas, with a pan. He has never read his.
  S(c16b, LAST + 1, (t, k0, a) => {
    const k = inv(c16b, LAST, t); turnRound(t, { lamps: false }); LINE(t, T('n13') + 0.1, (i, p) => (i % 5 === 2 ? { hide: -1, pose: { ...poseOf('sit', t, true), armL: [2.8 + 0.12 * Sn(t * 7 + i), 0.3], armR: [2.8 - 0.12 * Sn(t * 7 + i), 0.3], elbowL: 0.2, elbowR: 0.2 } } : { hide: i % 4 ? -1 : p.hide })); friends(t, 9, 1, 1 + 0.03 * Sn(t * 6)); kabirAt(t, 9);
    const e = go(a, 0.7, 1.5), up = outBack(inv(1.45, 1.75, a)), w = walkPose(t * 1.15, { A: 0.32, K: 0.7 }), dx = lerp(-3.2, -1.5, e); be(devP, t, dx, -7.95, lerp(1.2, 0.35, go(a, 1.2, 1.6)), e < 0.98 ? w : { headZ: 0.08 * Sn(t * 3) }, { mouth: 'grin', eyes: 0.98, blush: 0.9, browY: 0.6 }); const pp = V(dx + 0.16, lerp(0.98, 1.16, up), -7.42); at(pan, pp.x, pp.y, pp.z, PI * 1.12, 1.3, 0.3, 0); grab(devP, 'R', pp.clone().add(V(-0.44, 0.05, 0.02)), { out: 0.7 }); if (up > 0) { said(breakfast, devP, inv(1.6, 1.8, a), 0.42, 0.78); }
    planes.each((i) => { if (i % 6 === 0) { const u = a - 0.15 - i * 0.03, s = i % 12 ? 1 : -1; if (u < 0) return null; return [s * (0.75 + u * 0.24) + 0.1 * Sn(u * 2 + i), 1.6 + 1.75 * (1 - Math.exp(-u * 0.9)) + 0.1 * Sn(u * 3 + i), -9.2 - i * 0.12 + u * 1.25, s * 0.2 + 0.2 * Sn(u * 1.6 + i), 0.3 * Math.exp(-u), 0.3 * Sn(u * 1.9 + i), 1.1 * Math.min(1, u * 5)]; } const r = (n) => P.frac(Sn((i + 1) * n) * 4375.85), t1 = 0.05 + r(3.3) * 1.5, u = a - t1; if (u < 0) return null; const z0 = -8.6 - r(1.7) * 24, x0 = -0.5 + r(9.4) * 1.3, yaw = (r(5.5) - 0.5) * 1.3 + 0.25 * Sn(u * 1.3 + i), v = 0.7 + r(2.9) * 0.6, h = 1.7 + 3.4 * (1 - Math.exp(-u * (0.55 + r(6.1) * 0.5))) + 0.14 * Sn(u * 2.4 + i); return [x0 + Sn(yaw) * u * v + 0.35 * Sn(u * 0.9 + i), h, z0 + Cs(yaw) * u * v * 1.3, yaw, 0.32 * Math.exp(-u * 0.6), 0.34 * Sn(u * 1.7 + i), 1.35 * Math.min(1, u * 5)]; });
    light(0, 1.2, -9.5, 9, FAR, { k: 2.2, face: [0.6, 2.4, 4.4], dust: 1 }, t); const r = outCubic(k * 1.15); A.cam(t, [lerp(-0.08, -0.1, r), lerp(2.4, 5.7, r), lerp(-2.6, -0.2, r)], [lerp(-0.06, -0.12, r), lerp(1.35, 1.0, r), lerp(-8.4, -10.2, r)], { fov: 43, loose: 0.01 }); return look(t, { exposure: 1.02, bloom: 0.56, vig: 0.34 });
  });
  function kabirAt(t, a) { kabir.corner.visible = false; const s = go(a, 0.3, 0.65); at(chair, 1.22, 0, -8.36, -0.3); A.put(kabir, t, { x: 1.22, z: -8.3, yaw: -0.3, seat: true, pose: poseOf(a > 0.9 ? 'cheer' : 'sit', t, true), face: { mouth: 'grin', eyes: 0.9, blush: 0.8, browY: 0.5 } }); return s; }
  const tear = [0, 1].map(() => own(P.tearDrop())), each0 = A.each; A.each = (t) => { each0(t); cor.g.rotation.y = 0; cor.g.position.z = 0; };
  return A.reel();
}
