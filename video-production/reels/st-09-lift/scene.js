// THE LIFT KNOWS. A college lift takes everybody to the floor they deserve, and two friends climb two staircases for two years because of it.
// Every cut hangs on a spoken line: T('n4') is when line n4 starts (see engine/clock.py).
import { stage, THREE, V, clamp, lerp, inv, ss, smooth, outCubic, outBack, poseOf } from '/aura.js';
import * as P from './props.js';

const { FL, DH, HUT, CHAIR, reach } = P, PI = Math.PI, H = PI / 2, S1 = Math.sin, RED = '#ff4a3c', GOLD = '#ffc24a', CREAM = '#fff0d8';
const DAY = { top: '#7ab4ea', mid: '#cfe0f0', low: '#ffe6bc', stars: 0, fog: '#e8d0b4', fogD: 0.006, hemi: '#fff0dc', ground: '#7a5a3a', hemiK: 0.72, key: '#fff0cc', keyK: 1.45, rim: '#ffe0b0', rimK: 0.6, warm: '#ff9a5a', warmK: 0.4 };
const DUSK = { ...DAY, top: '#4a4aa4', mid: '#f0906a', low: '#ffd07c', fog: '#e89a70', fogD: 0.004, hemi: '#ffdcc0', ground: '#7a4438', hemiK: 0.68, key: '#ffc684', keyK: 1.6, rim: '#ff9a5a', rimK: 1.1 };
const AUTUMN = { ...DAY, top: '#86b8dc', mid: '#f4d8b0', low: '#ffd898', fog: '#f0cf9c', fogD: 0.014, key: '#ffd89a', keyK: 1.6, rim: '#ffc27a', rimK: 0.9 };
const BASE = { ...DAY, top: '#101c28', mid: '#1c3040', low: '#2a4454', fog: '#1c2e3c', fogD: 0.02, hemi: '#c4dcee', ground: '#30404e', hemiK: 0.6, key: '#ffe0b0', keyK: 1.0, rim: '#7fd8e8', rimK: 0.8, warmK: 0.4 };
const DEEP = { ...DAY, top: '#1c0a12', mid: '#3a1420', low: '#5a2028', fog: '#3a1622', fogD: 0.012, hemi: '#ffc4a4', ground: '#5a2428', hemiK: 0.6, key: '#ffd09a', keyK: 1.05, rim: '#ff7a5a', rimK: 0.8, warmK: 0.5 };
const CAR = { ...DAY, hemi: '#ffe4c4', ground: '#8a4a30', hemiK: 0.62, key: '#ffe2b4', keyK: 0.95, rim: '#ffc890', rimK: 0.7 };
const HOUSE = { ...DAY, top: '#2a2f78', mid: '#b0688c', low: '#ffb47a', stars: 0.6, fog: '#7a5078', fogD: 0.002, hemi: '#e8d8f0', ground: '#6a4458', hemiK: 0.52, key: '#ffd8a8', keyK: 1.0, rim: '#ff9a70', rimK: 0.7 };
const UNDER = { ...HOUSE, hemiK: 0.36, keyK: 0.6, rimK: 0.5 };
const NIGHT = { ...DAY, top: '#0b0d2c', mid: '#232862', low: '#5a4a8c', stars: 1, fog: '#1c1e48', fogD: 0.003, hemi: '#d8c8e8', ground: '#4a3448', hemiK: 0.5, key: '#ffd8ac', keyK: 0.75, rim: '#a4acff', rimK: 0.8, warmK: 0.3 };

export async function build(ctx) {
  const A = stage(ctx, { place: 'sky', palette: DAY }), { scene } = A, lines = Object.fromEntries(ctx.script.lines.map((l) => [l.id, l])), T = (id) => Math.max(0, lines[id].at - 0.12), end = (id) => lines[id].at + lines[id].secs, part = (id, k) => lerp(T(id), end(id), k), LAST = ctx.script.duration;
  const own = (o) => { A.own(o.g || o); return o; }, many = (n, fn) => Array.from({ length: n }, (_, i) => own(fn(i)));
  const LOBBY = own(P.lobby(scene)), ROOF = own(P.roof(scene)), CELLAR = own(P.basement(scene)), DEN = own(P.den(scene)), STEPS = own(P.flight(scene)), PARK = own(P.garden(scene)), DOLL = own(P.dollhouse(scene)), X = own(new P.Lift());
  const veer = P.copyBoy(A), tara = P.topperActor(A), kush = P.cakeBoy(A), meera = P.meeraActor(A), nisha = P.nishaActor(A), camp = P.camper(A);
  const paper = own(P.sheet()), rat = own(P.rat()), box = own(P.crate()), bird = own(P.pigeon()), chair = own(P.deckChair()), table = own(P.sideTable()), nut = own(P.coconut()), cream = own(P.creamSign()), cake = own(P.cake()), wedge = own(P.slice()), stand = own(P.cakeTable()), low = own(P.stool()), forks = many(2, () => P.fork()), cherry = own(P.cherry()), book = own(P.notes()), bones = own(P.skeleton()), liz = own(P.lizard()), brolly = own(P.umbrella()), flag = own(P.flagPole('6TH FLOOR')), tent = own(P.tent());
  const bagM = [own(P.trolley('#e2503c')), own(P.duffel('#e0912f'))], bagN = [own(P.trunk('#3f8f9f')), own(P.trolley('#3f8f9f')), own(P.duffel('#8258e6'))], ball = many(5, (i) => P.balloon(['#ffb52e', '#ff6a78', '#8fe0c8', '#ff8fae', '#a48cf0'][i])), wind = own(new P.Breeze()), leaves = own(new P.Leaves()), puff = own(new P.Puffs(16)), spark = own(new P.Puffs(22, { add: true })), stars = own(P.stars());

  // ---- how things are placed, held and lit ----
  const at = (o, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };
  const grab = (w, k, p) => reach(w, k, p.isVector3 ? p : V(...p)), light = (t, x, y, z, k = 3.6, color = '#ffe0b8', face = [0.5, 1.8, 2.6], size = 5) => A.lit(V(x, y, z), size, { face, k, color }, t), bump = (k, a, b) => S1(clamp((k - a) / (b - a)) * PI), go = (k, a, b) => smooth(inv(a, b, k));
  const look = (t, o = {}) => A.look(t, { exposure: 1.06, bloom: 0.5, vig: 0.5, dark: ss(LAST - 0.5, LAST - 0.02, t), ...o }), S = (a, b, fn) => A.shot(a, b, (t, k) => fn(t, k, t - a)); // k runs 0..1 over the shot, age is in seconds
  const place = (g, pal) => { A.on(g); A.paint(pal); }, sit = (w, t, x, y, z, pose = {}, face = 'calm', o = {}) => A.put(w, t, { x, y: y - 0.48, z, pose: { ...poseOf('sit', t, true), ...pose }, face, seat: true, ...o });
  const HOME = X.home, swap = (k) => { const a = HOME['6'], b = HOME.B, up = S1(k * PI); return { B: [(a.x - b.x) * k + up * 0.05, (a.y - b.y) * k, up * 0.07], 6: [(b.x - a.x) * k - up * 0.05, (b.y - a.y) * k, up * 0.03] }; };
  const inside = (t, o = {}, pal = CAR) => { A.paint(pal); return X.at(t, { front: false, arms: false, ...o }); }; // the camera stands where the doors were
  const lizardOn = (n, t) => { const p = FL.at(n), y = V(0, FL.rise, FL.run).normalize(), z = V(-1, 0, 0), x = y.clone().cross(z); liz.g.visible = true; liz.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); liz.g.position.set(1.78, p.y + 2.8, p.z); liz.g.scale.setScalar(2.1); liz.at(t * 2.2, {}); };
  const climber = (w, t, side, u, dir = 1, face = 'calm', still = false) => { const p = DH.on(side, u, dir); w.root.scale.setScalar(DH.s); A.put(w, t, { x: p.x, y: p.y, z: -0.24, yaw: p.yaw, pose: still ? poseOf('down', t) : A.walkPose(t * 1.1, { hands: 'free' }), face }); return p; };
  const floors = (y) => { const n = Math.round(y / DH.h); return n >= 1 ? String(Math.min(6, n)) : n === 0 ? 'G' : n === -1 ? 'B' : n === -2 ? '-1' : 'cream'; };
  const DN = { z: 2.54, ry: PI }; // the lift as it stands in minus two
  A.each = () => { [meera, nisha, tara, veer, kush].forEach((w) => w.root.scale.setScalar(1)); meera.wear(); kush.cheeks.forEach((c) => c.scale.setScalar(0.01)); ROOF.lid.visible = ROOF.hut.visible = true; ROOF.sun.visible = ROOF.moon.visible = ROOF.big.visible = false; tara.mane.at(0, 0); PARK.line.visible = PARK.back.visible = true; };

  // 1. The rule in one picture: a lift with a face has a boy in its mouth. He presses six, it has read his soul.
  const c1 = part('n1', 0.56);
  S(0, c1, (t, k, age) => {
    place(LOBBY, DAY); const w = S1(age * 8) * 0.14, bite = bump(k, 0.5, 0.68) + bump(k, 0.72, 0.9) * 0.8, felt = k > 0.56; X.at(t, { open: 1 - bite * 0.4, tongue: 1, eye: k < 0.4 ? [0.12, -0.75] : k < 0.52 ? [-0.05, 0] : [0.05, -0.8], lid: 0.66 - bite * 0.12, sq: bite * 0.02, low: 0.16, brow: 0.85, show: ['YOU DESERVE', 'B ▼', RED], up: 'R', R: V(-1.22 + w, 2.52, 0.95), L: V(1.36, 1.35, 0.7), sway: S1(age * 3) * 0.006, lit: { 6: 'green' } });
    A.put(veer, t, { x: -0.16, y: 0.02, z: -0.62, yaw: 0.1, pose: { ...poseOf('stand', t), armR: [0.1, 0.5, 0], elbowR: 1.7, headY: felt ? -0.12 : 0.06, headX: felt ? -0.1 : 0, headZ: felt ? 0 : 0.08 + S1(age * 5) * 0.03 }, face: felt ? { mouth: 'worry', eyes: 1.25, brow: -0.7, browY: 0.9, lookY: -0.7 } : { mouth: 'grin', eyes: 0.95, brow: 0.3, browY: 0.7 } }); grab(veer, 'L', X.key('6'));
    light(t, 0, 0.6, 0.2, 3.7, '#ffe4c0', [0.4, 1.9, 3.2]); A.lamp([0, 2.3, -1.0], 1.3, '#ffc880', 4); A.cam(t, [lerp(0.4, -0.05, k), lerp(2.3, 2.4, k), lerp(6.8, 5.7, smooth(k))], [0, lerp(2.34, 2.46, k), 0], { fov: 46, loose: 0.006 }); return look(t);
  });
  // 2. Six runs from his finger. B jumps under it.
  S(c1, T('n2'), (t, k, age) => {
    const q = go(k, 0.16, 0.44), hit = k > 0.52; inside(t, { show: ['YOU DESERVE', hit ? 'B' : '?', RED], move: swap(q), lit: { [hit ? 'B' : '6']: hit ? 'red' : 'green' } }); A.put(veer, t, { x: -0.32, z: -0.86, yaw: 0.42, pose: { ...poseOf('stand', t), headX: hit ? -0.04 : 0.1, headY: hit ? -0.25 : 0.2, lean: 0.05 }, face: hit ? { mouth: 'worry', eyes: 1.25, brow: -0.7, browY: 0.9, lookX: 0.8, lookY: 0.2 } : { mouth: 'smirk', eyes: 0.8, lookX: 0.8, lookY: 0.5 } });
    const n = X.panel.localToWorld(V(-0.125, 0.22, lerp(0.22, 0.08, go(k, 0.36, 0.52)))); grab(veer, 'L', n); light(t, 0, 0.5, -0.8, 3.4, '#ffe0b8', [0.0, 1.6, 2.4]); if (hit) A.lamp([0.3, 1.6, -0.7], 1.6, '#ff4a3a', 3); A.cam(t, [lerp(-0.3, -0.2, k), 1.72, lerp(2.2, 2.0, smooth(k))], [0.08, 1.52, -1.1], { fov: 45, loose: 0.006, hits: [c1 + (T('n2') - c1) * 0.52], amp: 0.08 }); return look(t);
  });
  // 3. The topper steps out on the roof. The wind has been waiting for her.
  const c3 = part('n2', 0.52);
  const roof = (t, pal, sun) => { place(ROOF, pal); (sun ? ROOF.sun : ROOF.moon).visible = true; };
  S(T('n2'), c3, (t, k, age) => {
    roof(t, DUSK, true); X.at(t, { x: HUT.x, z: HUT.z, open: go(k, 0, 0.22), tongue: go(k, 0.05, 0.4), happy: true, blush: 1, show: ['YOU DESERVE', 'ROOF', GOLD], L: V(HUT.x + 1.45, 1.95 + S1(age * 9) * 0.05, HUT.z + 0.8), R: V(HUT.x - 1.35, 2.5, HUT.z + 0.7), browY: 1 });
    A.put(tara, t, { x: HUT.x + 0.1, y: 0.02, z: lerp(-2.6, -1.35, k), yaw: 0.12, pose: A.walkPose(t, { hands: { armL: [0.15, 0.35, 0], elbowL: 0.5, armR: [0.2, 0.5, 0], elbowR: 1.6 } }), face: 'cool' }); const w = go(k, 0.18, 0.45); tara.mane.at(t, w, V(1, 0.2, -0.15)); wind.at(V(HUT.x + 0.35, 1.42, -1.25), t, { k: w, w: 2.6, h: 0.55 });
    light(t, HUT.x, 0.6, -1.6, 4.4, '#ffdcae', [0.6, 1.7, 3]); A.cam(t, [lerp(0.5, 0.1, k), lerp(1.5, 1.7, k), lerp(4.1, 3.6, k)], [HUT.x + 0.12, 2.28, -2.4], { fov: 47, roll: 0.012 }); return look(t, { exposure: 1.02 });
  });
  // 4. Her breeze is private. The pigeon would like some.
  const lounge = (t, face, head = {}, blow = 1) => { at(chair, CHAIR.x, 0, CHAIR.z); at(table, CHAIR.x - 0.86, 0, CHAIR.z - 0.05); A.put(tara, t, { x: CHAIR.x, y: 0.24, z: CHAIR.z + 0.12, tilt: -0.52, pose: { ...poseOf('sit', t, true), hipL: 1.05, hipR: 1.12, kneeL: 0.42, kneeR: 0.62, lean: 0, armL: [0.2, 0.55, 0], elbowL: 0.9, headX: 0.3, ...head }, face, seat: true }); tara.mane.at(t, blow, V(1, 0.1, 0.12)); };
  S(c3, T('n3'), (t, k, age) => {
    roof(t, DUSK, true); lounge(t, 'cool', { headY: -0.12 }); at(nut, CHAIR.x - 0.86, 0.6, CHAIR.z - 0.05); grab(tara, 'R', [CHAIR.x - 0.7, 0.78, CHAIR.z + 0.04]); wind.at(V(CHAIR.x - 0.05, 1.28, CHAIR.z), t, { w: 2.3, h: 0.7, sp: 0.8 }); const hop = go(k, 0.34, 0.5), bl = go(k, 0.5, 0.6); at(bird, CHAIR.x + 0.47, lerp(0.95, 0.74, hop) + S1(hop * PI) * 0.12, CHAIR.z + 0.22, -0.5, 1.0).at(t, { turn: -0.5, blown: bl });
    light(t, CHAIR.x, 0.6, CHAIR.z, 4.2, '#ffd8a8', [-0.4, 1.6, 2.6]); A.cam(t, [lerp(-0.85, -0.6, k), lerp(1.8, 1.65, k), lerp(4.75, 4.4, k)], [CHAIR.x + 0.12, 1.14, CHAIR.z - 0.3], { fov: 45 }); return look(t, { exposure: 1.02 });
  });
  // 5. The basement. He copied everything, also her name.
  const c5 = part('n3', 0.58);
  S(T('n3'), c5, (t, k, age) => {
    place(CELLAR, BASE); X.at(t, { z: -2.54, open: go(k, 0, 0.16), tongue: go(k, 0.05, 0.3), eye: [-0.1, -0.7], lid: 0.55, low: 0.3, brow: 0.4, browY: 0.6, show: ['YOU DESERVE', 'B', RED], up: 'L', L: V(1.12, 1.95, -1.5) }); const z = -1.75; A.put(veer, t, { x: 0.2, y: 0, z, yaw: -0.06, pose: { ...poseOf('stand', t), headY: k > 0.62 ? -0.3 : 0, headX: k > 0.62 ? 0.12 : 0 }, face: k > 0.62 ? { mouth: 'worry', eyes: 1.2, brow: -0.8, browY: 0.8, lookX: -0.8, lookY: 0.4 } : { mouth: 'grin', eyes: 0.95, brow: -0.2, browY: 0.5 } });
    const s = V(-0.36, 1.4 + S1(age * 3) * 0.01, z + 0.42); at(paper, s.x, s.y, s.z, 0.12, 0.95, -0.05, 0.05); grab(veer, 'R', s.clone().add(V(-0.2, -0.3, -0.03))); grab(veer, 'L', s.clone().add(V(0.3, -0.16, -0.02)));
    light(t, 0, 0.6, -1.4, 4.2, '#ffe2bc', [0.3, 1.5, 2.8]); const q = go(k, 0.3, 0.8); A.cam(t, [lerp(0.25, -0.02, q), lerp(1.95, 1.62, q), lerp(3.3, 1.3, q)], [lerp(0.05, -0.06, q), lerp(1.95, 1.5, q), -1.7], { fov: 46, loose: 0.006 }); return look(t, { exposure: 1.12 });
  });
  // 6. The rat has read it too. The rat is disappointed.
  S(c5, T('n4'), (t, k, age) => {
    place(CELLAR, BASE); X.at(t, { z: -2.54, eye: [0.05, -0.55], lid: 0.45, low: 0.2, show: ['YOU DESERVE', 'B', RED] }); at(box, -0.5, 0, 0.15, 0.12); const no = go(k, 0.3, 0.4) * (1 - go(k, 0.62, 0.7)), z = go(k, 0.66, 0.78); at(rat, -0.52, 0.72, 0.12, 0.24, 1.32).at(t, { look: [lerp(0.55, 0.1, go(k, 0.24, 0.34)) + S1(age * 15) * 0.42 * no, -0.1], arms: [[1.0, 0.35], [lerp(0.9, 1.9, z), 0.1]] }); const s = V(0.15, 1.27, 0.42); at(paper, s.x, s.y, s.z, -0.12, 0.8, -0.04, -0.04).zero(z);
    A.put(veer, t, { x: 0.5, z: -0.42, yaw: -0.22, pose: { ...poseOf('stand', t), headX: 0.14, headY: -0.25, headZ: -0.08 }, face: z > 0.5 ? { mouth: 'worry', eyes: 1.2, brow: -1, browY: 0.9, lookX: -0.6, lookY: 0.7 } : { mouth: 'grin', eyes: 1.05, brow: -0.6, browY: 0.7, lookX: -0.7, lookY: 0.4 } }); grab(veer, 'R', s.clone().add(V(0.02, -0.28, -0.05))); grab(veer, 'L', s.clone().add(V(0.27, -0.12, -0.03)));
    light(t, 0, 0.6, 0.1, 4.0, '#ffe2bc', [0.1, 1.5, 2.6]); A.cam(t, [lerp(-0.12, 0.02, k), 1.72, lerp(3.75, 3.35, smooth(k))], [-0.07, 1.36, 0], { fov: 43, loose: 0.006 }); return look(t, { exposure: 1.12 });
  });
  // 7. The cake for tomorrow, today. He is found with his mouth full.
  const c7 = part('n4', 0.6), party = (t, warm = 1) => { [[-1.75, 1.5, -1.9, 0], [-2.1, 1.9, -2.1, 1], [1.6, 1.55, -2.0, 2], [1.95, 1.95, -2.15, 3]].forEach(([x, y, z, i]) => at(ball[i], x + S1(t * 0.9 + i) * 0.03, y + S1(t * 1.2 + i * 2) * 0.03, z, i, warm, 0, S1(t + i) * 0.05)); };
  S(T('n4'), c7, (t, k, age) => {
    place(DEN, { ...DEEP, hemi: '#ffe2c4', hemiK: 0.8, key: '#ffe6bc', keyK: 1.35 }); party(t); at(stand, 0.06, 0, 0.0); at(cake, 0.12, 0.8, 0, 0.0, 0.86).at(t, 1); const got = k > 0.42, ch = got ? 0 : S1(age * 17); kush.cheeks.forEach((c, i) => c.scale.setScalar(1 + ch * (i ? 0.16 : -0.16)));
    A.put(kush, t, { x: -0.36, z: -0.78, yaw: 0.1, pose: { ...poseOf('stand', t), headX: got ? -0.02 : 0.1 + ch * 0.03, headY: got ? 0.05 : 0.12, lift: 0, lean: 0.04 }, face: got ? { mouth: 'flat', eyes: 1.3, brow: -0.7, browY: 1, lookX: k > 0.75 ? 0.9 : 0 } : { mouth: 'smirk', eyes: 0.35, browY: 0.3, blush: 0.6 } }); const h = V(-0.86, 1.38 + (got ? 0 : ch * 0.01), -0.32); grab(kush, 'R', h); at(wedge, h.x, h.y + 0.05, h.z + 0.06, 0.5, 0.72); grab(kush, 'L', [0.1, 0.92, -0.46]);
    light(t, 0, 0.6, -0.4, got ? 4.6 : 3.2, '#ffe4be', [0.5, 1.6, 3.0]); A.cam(t, [lerp(0.1, -0.02, k), lerp(2.2, 2.1, k), lerp(4.1, 3.75, smooth(k))], [-0.06, 1.62, -0.8], { fov: 47, hits: got ? [lerp(T('n4'), c7, 0.42)] : [], amp: 0.05 }); return look(t, { exposure: 1.1 });
  });
  // 8. The lift eats the boy with the cake. The candle blows itself out.
  S(c7, T('n5'), (t, k, age) => {
    place(LOBBY, { ...DAY, hemiK: 0.6, keyK: 1.25 }); const shut = go(k, 0.56, 0.72), gulp = bump(k, 0.72, 0.96); X.at(t, { open: 1 - shut, tongue: 1 - go(k, 0.44, 0.6), eye: k < 0.6 ? [0, -0.8] : [0, 0.1], lid: k > 0.72 ? 0.5 : 0.7, low: 0.22, brow: 1, show: ['YOU DESERVE', 'cream'], up: 'R', R: V(-1.3, 2.55 + S1(age * 10) * 0.06, 0.9), sq: gulp * 0.045 });
    A.put(kush, t, { x: 0, y: 0.02, z: -0.55, pose: { ...poseOf('hold', t), headX: 0.08 }, face: { mouth: 'worry', eyes: 1.25, brow: -1, browY: 0.9, lookY: k > 0.35 ? 0.7 : -0.3 } }); kush.cheeks.forEach((c) => c.scale.setScalar(1)); at(cake, 0, 1.3, -0.12, 0, 0.66).at(t, 1 - go(k, 0.3, 0.38), age - 0.36 * (T('n5') - c7)); grab(kush, 'L', [0.34, 1.3, -0.2]); grab(kush, 'R', [-0.34, 1.3, -0.2]);
    light(t, 0, 0.6, 0.2, 3.8, '#ffe0b8', [-0.3, 1.9, 3.1]); A.lamp([0, 2.1, -0.1], 2.4 * (1 - shut), '#ff8a5a', 5); A.cam(t, [lerp(-0.3, -0.1, k), lerp(2.0, 2.15, k), lerp(5.9, 5.5, k)], [0, 2.2, 0], { fov: 45, roll: -0.012, hits: [lerp(c7, T('n5'), 0.72)], amp: 0.1 }); return look(t);
  });
  // 9. The plan of the building ends at the basement. Somebody has added one floor, in cream.
  const c9 = part('n5', 0.66);
  S(T('n5'), c9, (t, k) => {
    place(LOBBY, DAY); at(cream, -2.0, 1.16, 0.09, 0, 1.0, 0, 0.03); const hide = go(k, 0.66, 0.92); X.at(t, { eye: [-1, -0.6], lid: 0.8, brow: -0.6, browY: 0.8, show: ['', '...', GOLD], R: V(lerp(-1.25, -1.86, hide), lerp(0.9, 1.12, hide), lerp(0.4, 0.3, hide)) });
    light(t, -2, 1.0, 0.3, 3.0, '#ffe8c8', [0.6, 1.0, 2.6], 3); const q = go(k, 0.08, 0.52); A.cam(t, [-1.92, lerp(2.3, 1.72, q), lerp(2.7, 2.95, q)], [-1.95, lerp(2.36, 1.12, q), 0], { fov: 42, loose: 0.005 }); return look(t);
  });
  // 10. The lift knows nothing about it. It coughs red dust.
  S(c9, T('n6'), (t, k, age) => {
    place(LOBBY, DAY); const c = Math.max(bump(k, 0.3, 0.5), bump(k, 0.54, 0.74)), side = k < 0.28 ? [-0.8, 0.2] : k > 0.78 ? [0.85, 0.15] : [0, -0.3]; X.at(t, { open: c * 0.42, eye: side, lid: 0.85 - c * 0.7, low: 0.1 + c * 0.3, brow: -0.8, browY: 1, show: ['', 'WHO? ME?', GOLD], sq: c * 0.05, L: V(lerp(1.3, 0.24, go(k, 0.12, 0.28)), lerp(1.3, 1.78, go(k, 0.12, 0.28)), 0.62), glowIn: 0.3 });
    puff.each((i) => { const b = (i % 2 ? 0.36 : 0.6) * (T('n6') - c9), q = (age - b - (i % 5) * 0.03) / 1.1; if (q < 0 || q > 1) return null; const a = i * 2.4, r = q * (0.5 + (i % 4) * 0.22); return [S1(a) * r * 1.1, 1.45 + Math.cos(a) * r * 0.7 + q * 0.25, 0.4 + q * 1.5, 0.45 + q * 1.2, (1 - q) ** 1.1, i % 3 ? '#e0483a' : '#ff8a6a']; });
    light(t, 0, 1.2, 0.2, 3.8, '#ffe4c0', [0.5, 1.6, 3.2]); A.lamp([0, 1.3, -0.3], 6 * c, '#ff2a1a', 5); A.cam(t, [lerp(0.5, 0.36, k), 2.45, lerp(5.0, 4.6, k)], [0.04, 2.36, 0], { fov: 46, roll: S1(age * 26) * 0.006 * c }); return look(t);
  });
  // 11. Two years of stairs. The seasons change, and a lizard is faster.
  const c11 = part('n6', 0.62);
  S(T('n6'), c11, (t, k) => {
    place(STEPS, DAY); STEPS.season(Math.min(3, Math.floor(k * 4))); const n = lerp(11.1, 12.3, k), p = FL.at(n), c = FL.at(lerp(9.9, 10.8, k)); meera.wear({ pack: true }); A.put(meera, t, { x: -0.34, y: p.y, z: p.z, yaw: -0.3, pose: { ...A.walkPose(t * 1.2, { hands: 'free' }), lean: 0.16, headX: -0.06, headY: k > 0.62 ? 0.3 : -0.25 }, face: k > 0.62 ? { mouth: 'flat', eyes: 0.7, brow: -0.3, lookX: 0.8 } : { mouth: 'worry', eyes: 0.75, brow: -0.7, blush: 0.9 } }); lizardOn(lerp(4.2, 12, inv(0.1, 1, k)), t);
    light(t, p.x, p.y + 0.8, p.z, 4.0, '#ffe6c4', [-1.9, 1.7, 1.9]); A.cam(t, [-3.6, c.y + 2.2, c.z + 2.4], [0.0, c.y + 1.62, c.z - 0.2], { fov: 48, loose: 0.01 }); return look(t);
  });
  // 12. The whole building, cut open. Two dots climb it. Nobody says so.
  const doll = (t, { y = 0, open = 1, eye = [0, 0], lift = {}, m = null, n = null, red = 0.3, arms = false, pal = HOUSE } = {}) => { place(DOLL, pal); DOLL.red.emissiveIntensity = red; if (m !== null) climber(meera, t, -1, m); if (n !== null) climber(nisha, t, 1, n); return X.at(t, { s: 0.415, y, z: -0.3, open, eye, arms, show: ['', floors(y), y < -0.5 ? RED : GOLD], ...lift }); };
  S(c11, T('n7'), (t, k, age) => {
    doll(t, { y: DH.h * 3, open: 0, eye: [S1(age * 4) > 0 ? -0.9 : 0.9, 0.1], m: 2.05 + age * 0.55, n: 3.4 + age * 0.55 }); A.lit(V(0, 4.6, 0), 15, { face: [0, 3, 9], k: 20, color: '#ffe8c8', dust: 0 }, t); A.cam(t, [lerp(-0.7, 0.3, k), lerp(5.9, 5.6, k), lerp(20.4, 15.8, smooth(k))], [0, lerp(4.9, 4.5, k), 0], { fov: 41, loose: 0.004 }); return look(t, { exposure: 1.12 });
  });
  // 13. The fight. One bench, one line of chalk.
  const c13 = part('n7', 0.58), c14 = part('n7', 0.86), pout = { mouth: 'flat', eyes: 0.6, brow: 0.9, lookY: 0.2 };
  const arms = (t) => { const c = poseOf('cross', t, true); return { armL: c.armL, armR: c.armR, elbowL: c.elbowL, elbowR: c.elbowR }; }, bench = (t, who, x, yaw, pose, face) => sit(who, t, x, P.BENCH.y, 0.02, { ...arms(t), ...pose }, face, { yaw });
  S(T('n7'), c13, (t, k, age) => {
    place(PARK, AUTUMN); leaves.at(t); const j = S1(age * 6) * 0.02; bench(t, meera, -0.72, -0.42, { headY: k > 0.6 ? 0.55 : -0.3, headX: -0.06 }, k > 0.6 ? { mouth: 'flat', eyes: 0.8, brow: 1, lookX: 0.9 } : pout); bench(t, nisha, 0.72, 0.42, { headY: 0.3, headX: 0.02 + j }, { ...pout, brow: 0.6 });
    light(t, 0, 0.6, 0.2, 4.4, '#ffe6c0', [0.2, 1.7, 3.4], 6); A.cam(t, [lerp(0.4, 0.05, k), lerp(1.75, 1.6, k), lerp(6.0, 5.3, smooth(k))], [0, 1.24, 0], { fov: 44 }); return look(t);
  });
  // 14. She says it over her shoulder. Behind her, a friend hears it.
  S(c13, c14, (t, k) => {
    place(PARK, AUTUMN); leaves.at(t, 4); bench(t, meera, -0.62, 0.2, { headY: 0.28, headX: -0.08, lean: 0.06 }, { mouth: S1(t * 27) > -0.2 ? 'talk' : 'flat', eyes: 0.95, brow: 1, browY: -0.2, lookX: 0.5, blush: 0.8 }); bench(t, nisha, 0.55, -0.05, { headY: k > 0.5 ? -0.35 : 0.1, headX: 0.1 }, { mouth: k > 0.5 ? 'worry' : 'flat', eyes: k > 0.5 ? 1.05 : 0.8, brow: -0.9, browY: 0.6, lookX: k > 0.5 ? -0.8 : 0, lookY: 0.2 });
    light(t, -0.3, 0.7, 0.2, 4.2, '#ffe6c0', [0.2, 1.4, 2.6]); A.cam(t, [lerp(-1.6, -1.5, k), 1.62, lerp(2.95, 2.7, smooth(k))], [-0.12, 1.42, 0], { fov: 52, loose: 0.006 }); return look(t);
  });
  // 15. The notes stay on the empty half. They were written for her.
  S(c14, T('n8'), (t, k) => {
    place(PARK, AUTUMN); leaves.at(t, 4); const q = go(k, 0.0, 0.2); bench(t, meera, -0.78, 0.12, { headY: 0.4 * go(k, 0.3, 0.5), headX: lerp(0, 0.24, go(k, 0.3, 0.5)), armL: [0.3, 0.05, 0.2], elbowL: 0.8, armR: [0.3, 0.05, 0.2], elbowR: 0.8 }, { mouth: k > 0.45 ? 'worry' : 'flat', eyes: 0.95, brow: k > 0.45 ? -0.9 : 0.5, lookX: 0.6, lookY: 0.7 }); at(book, 0.52, P.BENCH.y + 0.33 + (1 - q) * 0.9, -0.17, (1 - q) * 0.5, 1.02, 1.12 * q + (1 - q) * 0.5, (1 - q) * 0.4 - 0.03);
    light(t, 0, 0.6, 0.2, 3.8, '#ffe6c0', [0.4, 2, 2.4]); A.cam(t, [lerp(0.46, 0.4, k), lerp(1.9, 1.8, k), lerp(3.95, 3.6, smooth(k))], [0.06, 1.1, 0], { fov: 45, hits: [c14 + 0.26], amp: 0.05 }); return look(t);
  });
  // 16. The last day. Six floors look like a mountain. There is a flag, and somebody camps on the way.
  const c16 = part('n8', 0.35), c17 = part('n8', 0.7);
  S(T('n8'), c16, (t, k, age) => {
    place(STEPS, DAY); STEPS.season(0); X.at(t, { z: -9.14, eye: [0, 0.35], lid: 0.9, browY: 1, brow: -0.6, show: ['', 'HI.', GOLD] }); const f = FL.at(22), c = FL.at(15); at(flag, 0.12, f.y, f.z, 0.3 + S1(t * 3) * 0.05, 1.0).f.rotation.y = S1(t * 6) * 0.16; at(tent, 0.82, c.y, c.z - 0.1, -0.1, 1.02); A.put(camp, t, { x: -0.5, y: c.y - 0.22, z: c.z - 0.3, yaw: 0.0, pose: { ...poseOf('hold', t), headX: -0.3 }, face: 'sleepy' }); meera.wear({ pack: true, knee: true }); A.put(meera, t, { x: -0.05, z: -5.9, pose: { ...poseOf('look', t), headX: -0.5 }, face: { mouth: 'o', eyes: 1.2, brow: -1, browY: 1, lookY: -0.8 } }); at(bagM[0], 0.75, 0, -5.8, 0.2, 1); at(bagM[1], -0.8, 0, -5.6, 0.3, 1);
    light(t, 0, 4.4, 1.2, 9, '#ffe8cc', [0, 4.5, 4.5], 9); const p = FL.at(30); A.cam(t, [lerp(-0.35, 0.1, k), p.y + lerp(3.1, 3.5, k), p.z + 0.5], [0, 2.35, -2.6], { fov: 50, roll: lerp(0.02, 0, k) }); return look(t);
  });
  // 17. Three bags. One bad knee. The umbrella has a new job.
  S(c16, c17, (t, k) => {
    place(LOBBY, DAY); meera.wear({ pack: true, knee: true }); const x = 0.75, z = 4.2, ouch = bump(k, 0.42, 0.62); A.put(meera, t, { x, z, yaw: -0.05, pose: { ...poseOf('stand', t), kneeR: 0.35 + ouch * 0.2, hipR: 0.3, toeR: -0.1, headX: k < 0.62 ? 0.3 : -0.1, headY: k > 0.62 ? 0.3 : 0, roll: 0.04 }, face: k > 0.62 ? { mouth: 'flat', eyes: 0.9, brow: -0.7, browY: 0.6, lookX: 0.7, lookY: -0.4 } : { mouth: 'worry', eyes: 0.9, brow: -1, lookY: 0.8 } });
    const h = V(x - 0.42, 1.1, z + 0.22); X.at(t, { eye: [0.35, -0.35], lid: 0.88, brow: -0.7, browY: 0.8, show: ['', '...', GOLD] }); at(brolly, h.x + 0.0, 0, h.z, 0.4, 0.94, 0, 0.02); grab(meera, 'R', h.clone().add(V(0.05, 0.0, 0))); at(bagM[0], x + 0.58, 0, z + 0.02, -0.12, 1); grab(meera, 'L', [x + 0.5, 1.37, z - 0.06]); const d = go(k, 0.02, 0.14); at(bagM[1], x + 0.02, (1 - d) * 0.9, z + 0.5, 0.05, 0.78);
    light(t, x, 0.7, z, 4.2, '#ffe6c4', [0.4, 1.5, 2.8]); const q = go(k, 0.36, 0.8); A.cam(t, [x + lerp(0.36, 0.1, q), lerp(1.0, 1.62, q), z + lerp(3.9, 3.5, q)], [x + 0.06, lerp(1.08, 1.5, q), z], { fov: 45, hits: [lerp(c16, c17, 0.14)], amp: 0.06 }); return look(t);
  });
  // 18. The lift opens by itself, and rolls out its tongue.
  S(c17, T('n9'), (t, k, age) => {
    place(LOBBY, DAY); const o = go(k, 0.12, 0.4), b = S1(age * 9) * 0.1; X.at(t, { open: o, tongue: outBack(go(k, 0.3, 0.62)), eye: [0.35, -0.4], lid: 0.92, brow: -0.9, browY: 1, show: ['', 'COME IN', GOLD], L: V(0.95 - b, 1.55 + b, 1.0), sway: 0.012 }); meera.wear({ pack: true, knee: true }); const x = 0.62, z = 2.9; A.put(meera, t, { x, z, yaw: PI - 0.12, pose: { ...poseOf('stand', t), headY: 0.25, headX: -0.18, kneeR: 0.3, hipR: 0.2 }, face: 'worry' }); at(brolly, x + 0.42, 0, z - 0.15, 0.4, 0.94); grab(meera, 'R', [x + 0.38, 1.1, z - 0.15]); at(bagM[0], x - 0.62, 0, z + 0.0, PI, 1); grab(meera, 'L', [x - 0.5, 1.36, z + 0.05]);
    light(t, 0.2, 0.7, 1.2, 4.6, '#ffe4c0', [-0.6, 2.0, 3.2], 6); A.lamp([0, 2.0, 0.2], 3 * o, '#ffc070', 6); A.cam(t, [lerp(-0.55, -0.35, k), lerp(2.45, 2.55, k), lerp(8.2, 7.7, smooth(k))], [0.1, 2.24, 0], { fov: 44 }); return look(t);
  });
  // 19. She presses six with her eyes shut.
  const c19 = part('n9', 0.47), ride = (t, pose, face, float = 0, x = -0.14) => { meera.wear({ pack: true, knee: true }); A.put(meera, t, { x, z: -0.86, y: float * 0.06, yaw: 0.06, pose: { ...poseOf('stand', t), ...pose }, face }); at(bagM[0], -0.66, float * 0.72, -0.5, 0.3, 0.92, 0, float * 0.2); at(bagM[1], 0.42, float * 0.95 + 0.0, -0.36, -0.3, 0.86, float * 0.3, -float * 0.25); };
  S(T('n9'), c19, (t, k) => {
    const hit = k > 0.5; inside(t, { show: ['', hit ? '6 ▲' : 'WHERE?', GOLD], lit: hit ? { 6: 'green' } : {} }); ride(t, { headX: 0.06, headY: -0.12, headZ: -0.05 }, { mouth: 'worry', eyes: 0.03, brow: -1, browY: 0.6 }); const q = X.panel.localToWorld(V(-0.125, 0.22, lerp(0.34, 0.07, go(k, 0.2, 0.5)))); grab(meera, 'L', q); grab(meera, 'R', [-0.42, 1.36, -0.5]);
    light(t, -0.1, 0.6, -0.8, 3.7, '#ffe2bc', [-0.2, 1.5, 2.5]); A.cam(t, [lerp(-0.18, -0.04, k), 1.82, lerp(2.5, 2.25, smooth(k))], [0.08, 1.62, -0.9], { fov: 42, loose: 0.006 }); return look(t);
  });
  // 20. Six goes out. The lift goes down, and pats her on the head.
  S(c19, T('n10'), (t, k, age) => {
    const pat = go(k, 0.36, 0.5), tap = Math.max(0, S1(age * 12)) * 0.07 * pat, f = go(k, 0.08, 0.3) * 0.45; inside(t, { arms: true, show: ['', '▼', RED], lit: { 6: k < 0.1 ? 'green' : 'dead', B: S1(t * 14) > 0 ? 'red' : 'off' }, R: V(lerp(-1.6, -0.2, pat), 2.38 + tap, lerp(0.2, -0.62, pat)), L: V(2.6, 1.2, 0.6) }); ride(t, { headX: 0.05 + tap * 0.6, lift: 0, headY: k < 0.4 ? 0.35 : 0 }, k < 0.4 ? { mouth: 'o', eyes: 1.25, brow: -0.8, browY: 1, lookX: 0.8, lookY: 0.2 } : { mouth: 'flat', eyes: 1.0, brow: -0.8, browY: 0.5, lookX: 0, lookY: -0.7 }, f);
    light(t, -0.1, 0.6, -0.8, 3.6, '#ffdcb4', [0.2, 1.5, 2.5]); A.cam(t, [lerp(-0.62, -0.5, k), 1.2 + S1(age * 31) * 0.006, lerp(1.65, 1.5, k)], [0.03, 1.74, -0.9], { fov: 50, roll: 0.03 * go(k, 0, 0.2), loose: 0.01 }); return look(t);
  });
  // 21. Down past the basement, past the skeleton with a token, to a floor that is not on the plan.
  const c21 = part('n10', 0.72), wave = (t, o = {}) => { at(rat, -1.42, -DH.h, 0.0, 0.4, 0.86).at(t, { arms: [[0.5, 0.3], [2.6 + S1(t * 13) * 0.3, 0.3]], look: [0.4, 0], ...o.rat }); at(bones, 1.62, -2 * DH.h, -0.2, -0.3, 0.86).at(t, { turn: -0.5, wave: 1, ...o.bones }); };
  const riders = (t, y, pair) => { const z = -0.52; meera.root.scale.setScalar(DH.s); if (pair) { nisha.root.scale.setScalar(DH.s); const hi = S1(t * 11) * 0.25; A.put(meera, t, { x: -0.17, y, z, yaw: 0.2, pose: { ...poseOf('stand', t), armR: [1.5, 0.75 + hi, 0], elbowR: 0.7 }, face: 'grin' }); A.put(nisha, t, { x: 0.17, y, z, yaw: -0.2, pose: { ...poseOf('stand', t), armL: [1.5, 0.75 - hi, 0], elbowL: 0.7 }, face: 'grin' }); } else { meera.wear({ pack: true, knee: true }); A.put(meera, t, { x: 0.02, y, z, pose: 'shock', face: { mouth: 'scream', eyes: 1.25, brow: -1, browY: 1 } }); } };
  S(T('n10'), c21, (t, k, age) => {
    const y = DH.h * (lerp(0.2, -1, go(k, 0, 0.3)) - go(k, 0.42, 0.6) - go(k, 0.76, 0.98)), P2 = t * 2; doll(t, { y, red: 0.3, pal: UNDER, lift: { eye: [0, -0.8], brow: 0.3, lid: 0.8, glowIn: 1.2 } }); riders(t, y); wave(t, { rat: { look: [0.5, clamp((y + DH.h) * 0.4, -0.6, 0.6)] }, bones: { turn: -0.5 } }); void P2; void age;
    A.lit(V(0, y + 0.4, 0), 9, { face: [0.4, 1.4, 4.5], k: 6.5, color: '#ffe0b8', dust: 0 }, t); A.lamp([0.0, -4.0, 1.0], 4, '#ff5a38', 4); A.cam(t, [lerp(0.4, -0.2, k), y + 1.3, 8.6], [0, y + 0.42, 0], { fov: 40, loose: 0.006 }); return look(t, { exposure: 1.12 });
  });
  // 22. Minus two, written in cream. The bags come down again.
  S(c21, T('n11'), (t, k, age) => {
    const f = 1 - inv(0.42, 0.52, k) ** 2; inside(t, { show: ['', 'cream'], glowIn: 0.55, lit: { B: 'red' } }, { ...DEEP, hemiK: 0.5 }); ride(t, { ...(f > 0.05 ? poseOf('shock', t) : poseOf('stand', t)), headX: f > 0.05 ? -0.05 : 0.08, headY: k > 0.6 ? 0.3 : 0 }, k > 0.6 ? { mouth: 'worry', eyes: 1.1, brow: -1, browY: 0.7, lookX: 0.8 } : { mouth: 'o', eyes: 1.3, brow: -1, browY: 1 }, f * 0.85 + S1(age * 9) * 0.03 * f);
    light(t, -0.1, 0.6, -0.8, 3.2, '#ff9a78', [-0.7, 1.0, 2.5]); A.lamp([0.6, 0.5, 0.3], 3.4, '#ff3a2a', 5); A.cam(t, [-0.3, 1.78, lerp(1.6, 1.35, smooth(k))], [0.13, 1.6, -0.95], { fov: 43, hits: [lerp(c21, T('n11'), 0.52)], amp: 0.14 }); return look(t, { exposure: 1.1 });
  });
  // 23. The door opens. Red room, warm light on her face.
  const c23 = part('n11', 0.31), c24 = part('n11', 0.68);
  const den = (t, pal = DEEP) => { place(DEN, pal); party(t); }, seat = (t, x, z, pose, face, yaw = 0, y = 0.48) => { at(bagN[0], x, 0, z, 0, 1); return sit(nisha, t, x, y, z + 0.06, pose, face, { yaw }); };
  const wait = (t, pose, face, food = true) => { seat(t, 0.02, -1.25, pose, face); at(bagN[1], 1.05, 0, -1.55, -0.25, 1); at(bagN[2], -1.02, 0, -1.3, 0.3, 1); if (food) { at(low, 0.0, 0, -0.42, 0, 0.94); at(cake, 0.0, 0.5, -0.42, 0.4, 0.68).at(t, 1); } };
  S(T('n11'), c23, (t, k) => {
    den(t); const o = go(k, 0.12, 0.62); X.at(t, { ...DN, open: o, tongue: go(k, 0.5, 0.9), eye: [0, -0.7], lid: 0.8, brow: -0.8, browY: 1, show: ['YOU DESERVE', 'cream'], blush: 1 }); meera.wear({ pack: true, knee: true }); const mz = lerp(3.32, 3.05, go(k, 0.3, 0.7)); A.put(meera, t, { x: 0.02, y: 0.02, z: mz, yaw: PI, pose: { ...poseOf('hold', t), headX: 0.02 }, face: { mouth: k > 0.62 ? 'o' : 'worry', eyes: lerp(0.8, 1.2, o), brow: -1, browY: 0.8 } }); at(bagM[0], 0.62, 0, mz - 0.05, PI, 0.92); grab(meera, 'R', [0.45, 1.27, mz - 0.15]); at(low, 0, -9, 0);
    A.lit(V(0, 0.6, 2.4), 5, { face: [0.3, 1.2, -2.8], k: 4.4, color: '#ffcf9c', key: [2, 5, -4], rimDir: [-2, 3, 4] }, t); A.lamp([0, 2.3, 3.7], 1.3 * o, '#ffd08a', 5); A.cam(t, [lerp(-0.3, -0.06, k), lerp(2.2, 2.0, k), lerp(-2.35, -1.7, smooth(k))], [0, lerp(2.36, 2.24, k), 2.6], { fov: 55 }); return look(t, { exposure: 1.12 });
  });
  // 24. Over her shoulder: the banner, the cake, and somebody on a suitcase.
  S(c23, c24, (t, k) => {
    den(t, { ...DEEP, hemi: '#ffd2ac', hemiK: 0.68 }); wait(t, { headX: lerp(0.3, 0.02, go(k, 0.36, 0.6)) }, { mouth: 'flat', eyes: 0.95, brow: -0.7, browY: 0.4, lookY: k < 0.4 ? 0.6 : 0 }); grab(nisha, 'L', [0.24, 0.86, -0.82]); grab(nisha, 'R', [-0.2, 0.86, -0.82]); meera.wear({ pack: true, knee: true }); A.put(meera, t, { x: 0.36, z: lerp(2.35, 1.95, k), yaw: PI + 0.14, pose: poseOf('stand', t), face: 'o' });
    light(t, 0, 0.6, -0.9, 4.6, '#ffd8a4', [-0.7, 1.7, 2.0], 6); A.cam(t, [lerp(-0.42, -0.28, k), lerp(2.2, 1.95, k), lerp(4.0, 3.0, smooth(k))], [lerp(0.12, 0.04, k), 1.5, -1.2], { fov: 48, loose: 0.006 }); return look(t, { exposure: 1.12 });
  });
  // 25. Nisha. The same three bags, and two forks. Nobody speaks.
  const twoForks = (w, a, b) => { [['L', a], ['R', b]].forEach(([s, p], i) => { if (!p) return; const h = grab(w, s, p); at(forks[i], h.x, h.y + 0.02, h.z + 0.06, 0, 1.12, 0.1, i ? 0.12 : -0.12); }); };
  S(c24, T('m1'), (t, k) => {
    den(t, { ...DEEP, hemi: '#ffd2ac', hemiK: 0.68 }); const f = go(k, 0.42, 0.58); wait(t, { headX: 0.0, headY: 0.02, headZ: 0.06 * f }, { mouth: f > 0.5 ? 'smirk' : 'flat', eyes: 1.0, brow: -0.9, browY: 0.6, lookY: -0.1 }); twoForks(nisha, V(0.32, lerp(0.95, 1.2, f), -0.72), V(-0.3, 0.95, -0.72));
    light(t, 0, 0.6, -1.0, 4.4, '#ffd8a4', [0.4, 1.3, 2.6]); A.cam(t, [lerp(0.16, 0.08, k), 1.5, lerp(2.35, 2.05, smooth(k))], [0.02, 1.24, -1.0], { fov: 42, loose: 0.004 }); return look(t, { exposure: 1.12 });
  });
  // 26. "I've been taking the stairs." The strap slides from her shoulder.
  const face2 = (t, x, z) => A.lit(V(x, 0.7, z), 4.5, { face: [0.5, 1.2, -2.5], k: 4.0, color: '#ffd6a4', key: [2.5, 5, -4], rimDir: [-2, 3, 4] }, t);
  S(T('m1'), T('i1'), (t, k) => {
    den(t); X.at(t, { ...DN, open: 1, eye: [0, -0.8], lid: 0.85, brow: -0.9, browY: 1, show: ['YOU DESERVE', 'cream'] }); meera.wear({ pack: true, knee: true, strap: go(k, 0.42, 0.72) }); A.put(meera, t, { x: 0.05, z: 1.7, yaw: PI + 0.05, pose: { ...poseOf('stand', t), headX: 0.05, headZ: 0.05, armL: [0.05, lerp(0.1, 0.24, go(k, 0.4, 0.7)), 0] }, face: { mouth: 'worry', eyes: 0.95, brow: -1, browY: 0.5, lookY: 0.1 } });
    face2(t, 0, 1.7); A.cam(t, [lerp(-0.1, -0.02, k), 1.74, lerp(-1.1, -0.8, smooth(k))], [0.04, 1.56, 1.7], { fov: 42, loose: 0.004 }); return look(t, { exposure: 1.14 });
  });
  // 27. "Me too."
  const c27 = part('i1', 0.4);
  S(T('i1'), c27, (t, k) => {
    den(t, { ...DEEP, hemi: '#ffd2ac', hemiK: 0.68 }); wait(t, { headX: 0.02, headY: 0.1, headZ: 0.07 }, { mouth: 'smirk', eyes: 0.95, brow: -1, browY: 0.6, blush: 0.6 }, false); twoForks(nisha, V(0.34, 1.12, -0.74), V(-0.3, 0.92, -0.72)); light(t, 0, 0.7, -1.0, 4.4, '#ffd8a4', [0.4, 1.2, 2.4]); A.cam(t, [lerp(-0.22, -0.18, k), 1.55, 1.2], [0.0, 1.32, -1.1], { fov: 40, loose: 0.004 }); return look(t, { exposure: 1.14 });
  });
  // 28. "The other ones." For two years they passed each other with one lift between them. It looked at both.
  S(c27, T('n12'), (t, k) => {
    const w = clamp(k / 0.62), u = lerp(1.45, 1.999, w), v = lerp(2.55, 2.001, w), s = k < 0.4 ? -0.95 : k < 0.72 ? 0.95 : 0; doll(t, { y: DH.h * 2, open: 0, eye: [s, k > 0.7 ? -0.3 : 0.05], lift: { brow: -1, browY: 1, lid: 0.85, low: 0.08, show: ['', '...', GOLD] } }); climber(meera, t, -1, u, 1, 'sad', w >= 1); climber(nisha, t, 1, v, -1, 'sad', w >= 1);
    A.lit(V(0, 4.4, 0), 8, { face: [0, 1.6, 4.5], k: 9, color: '#ffe2ba', dust: 0 }, t); A.cam(t, [0, 4.6, lerp(9.2, 7.9, smooth(k))], [0, lerp(3.9, 3.75, k), 0], { fov: 41, loose: 0.004 }); return look(t, { exposure: 1.04 });
  });
  // 29. Every button. First with fingers.
  const c29 = part('n12', 0.24), c30 = part('n12', 0.5), KEY = ['6', '3', 'G', '5', '2', 'B', '4', '1'];
  S(T('n12'), c29, (t, k, age) => {
    const i = Math.floor(age * 8), a = KEY[i % 8], b = KEY[(i + 3) % 8]; inside(t, { show: ['', 'NO.', RED], lit: { [a]: 'red', [b]: 'red' } }); A.put(meera, t, { x: -0.5, z: -0.66, yaw: 0.6, pose: { ...poseOf('stand', t), headY: 0.1, headX: 0.12, lean: 0.12 }, face: { mouth: 'worry', eyes: 1, brow: -0.6, lookX: 0.8, lookY: 0.5 } }); A.put(nisha, t, { x: 0.06, z: -1.34, yaw: 0.34, pose: { ...poseOf('stand', t), headY: 0.0, headX: 0.1 }, face: { mouth: 'worry', eyes: 1, brow: -0.6, lookX: 0.6, lookY: 0.5 } });
    grab(meera, 'L', X.key(a)); grab(nisha, 'L', X.key(b)); light(t, 0, 0.6, -0.8, 3.7, '#ffe2bc', [0.1, 1.6, 2.4]); A.cam(t, [lerp(0.06, 0.12, k), 1.86, 1.95], [0.1, 1.5, -1.0], { fov: 47, loose: 0.02 }); return look(t);
  });
  // 30. Then with elbows, a back, and the cake.
  S(c29, c30, (t, k, age) => {
    const j = Math.abs(S1(age * 9)); inside(t, { show: ['', 'NO.', RED], lit: j > 0.6 ? Object.fromEntries(KEY.map((n) => [n, 'red'])) : {} }); A.put(meera, t, { x: 0.17 + j * 0.06, z: -0.86, yaw: -0.3, y: j * 0.04, pose: { ...poseOf('stand', t), lean: -0.16, armL: [-0.5, 0.5, 0], elbowL: 1.8, headX: -0.05, armR: [0.3, 0.6, 0], elbowR: 0.6 }, face: { mouth: 'scream', eyes: 0.4, brow: 0.8 } }); A.put(nisha, t, { x: -0.5, z: -0.66, yaw: 0.35, pose: { ...poseOf('hold', t), headY: 0.1 }, face: { mouth: 'worry', eyes: 1.15, brow: -0.8, browY: 0.7, lookX: 0.7 } });
    const c = V(-0.36 + j * 0.05, 1.16, -0.26); at(cake, c.x, c.y, c.z, 0.5, 0.62, 0, -0.1 * j).at(t, 1); grab(nisha, 'L', c.clone().add(V(0.24, 0, -0.1))); grab(nisha, 'R', c.clone().add(V(-0.26, 0, -0.1))); light(t, 0, 0.6, -0.8, 3.7, '#ffe2bc', [0.1, 1.6, 2.6]); A.cam(t, [-0.12, 1.85, 2.4], [0.0, 1.55, -0.9], { fov: 49, roll: S1(age * 9) * 0.02, loose: 0.02 }); return look(t);
  });
  // 31. The lift folds its arms. It wants two words.
  S(c30, T('m2'), (t, k, age) => {
    den(t); const c = go(k, 0.06, 0.24), pt = k > 0.6; X.at(t, { ...DN, open: 1, cross: c, eye: k < 0.3 ? [0, 0.3] : [0.1, -0.7], lid: 0.62, low: 0.1, brow: 0.55, browY: 0.4, show: ['', k > 0.34 ? 'SAY IT.' : 'NO.', k > 0.34 ? GOLD : RED], sq: bump(k, 0.06, 0.2) * 0.03 }); const up = go(k, 0.38, 0.5); for (const [w, x, d] of [[meera, 0.4, 1], [nisha, -0.42, -1]]) A.put(w, t, { x, y: 0.02, z: 3.3, yaw: PI + d * 0.2, pose: { ...poseOf('stand', t), headX: -0.3 * up * (pt ? 0 : 1), headY: pt ? d * 0.55 : 0 }, face: pt ? { mouth: 'flat', eyes: 0.9, brow: -0.9, browY: 0.4, lookX: d * 0.7, lookY: 0.4 } : { mouth: 'o', eyes: 1.15, brow: -0.8, browY: 0.9, lookY: -0.8 } });
    A.lit(V(0, 0.8, 2.5), 5, { face: [0.3, 1.8, -3.2], k: 5.2, color: '#ffdcb0', key: [2, 5, -4], rimDir: [-2, 3, 4] }, t); A.lamp([0, 2.3, 3.75], 1.4, '#ffd08a', 5); A.cam(t, [lerp(0.3, 0.08, k), 2.4, lerp(-2.45, -2.1, smooth(k))], [0, 2.3, 2.6], { fov: 52, roll: 0.01 }); return look(t, { exposure: 1.12 }); void age;
  });
  // 32. "I'm sorry, Nisha." Every button lights up, slowly.
  const all = (k) => Object.fromEntries(['G', 'B', '2', '1', '4', '3', '6', '5'].filter((_, i) => k * 8 > i).map((n) => [n, 'gold']));
  S(T('m2'), T('i2'), (t, k) => {
    const g = go(k, 0.42, 0.95); inside(t, { show: ['', k > 0.6 ? '♥' : 'SAY IT.', GOLD], lit: all(g), glowIn: lerp(0.8, 1.3, g) }); A.put(meera, t, { x: -0.1, z: -0.7, yaw: -0.16, pose: { ...poseOf('stand', t), headX: 0.08, headZ: 0.05, headY: -0.08 }, face: { mouth: 'worry', eyes: 0.98, brow: -1, browY: 0.7, lookX: -0.35, lookY: 0.1, blush: 0.6 } });
    light(t, -0.1, 0.7, -0.7, 3.6, '#ffdcae', [-0.4, 1.3, 2.3]); A.lamp([0.35, 1.4, -0.7], 1.9 * g, '#ffc060', 4); A.cam(t, [lerp(-0.1, -0.05, k), 1.76, lerp(1.95, 1.75, smooth(k))], [0.12, 1.55, -0.9], { fov: 42, loose: 0.004 }); return look(t);
  });
  // 33. "I was going to say it first." The second fork. The cherry is already gone.
  const pair = (t, a, b, fa = {}, fb = {}) => { at(bagN[0], 0, 0, -0.9, 0, 1.06); sit(meera, t, -0.36, 0.5, -0.84, { headY: 0.35, headX: 0.05, ...fa }, a, { yaw: 0.16 }); sit(nisha, t, 0.36, 0.5, -0.84, { headY: -0.35, headX: 0.05, ...fb }, b, { yaw: -0.16 }); at(cake, 0, 0.86, -0.24, 0.0, 0.6).at(t, 1); };
  S(T('i2'), T('n13'), (t, k) => {
    inside(t, { show: ['', '♥', GOLD], lit: all(1), glowIn: 1.25 }); const g = go(k, 0.3, 0.52), chew = k > 0.72; pair(t, { mouth: g > 0.6 ? 'grin' : 'worry', eyes: 0.95, brow: -0.7, browY: 0.6, lookX: 0.6, lookY: 0.3 * (1 - g), blush: 0.8 }, chew ? { mouth: 'smirk', eyes: 0.8, brow: -0.2, browY: 0.8, lookX: 0.5, blush: 1 } : { mouth: 'smirk', eyes: 0.95, brow: -0.8, browY: 0.6, lookX: -0.7, blush: 0.6 }, { headX: 0.02 }, { headZ: 0.05 });
    grab(meera, 'L', [-0.24, 0.92, -0.42]); const f = V(lerp(0.2, -0.14, g), 0.98 + S1(g * PI) * 0.08, lerp(-0.3, -0.2, g)), h = grab(nisha, 'R', f); at(forks[0], h.x - 0.02, h.y + 0.05, h.z + 0.05, 0, 1.0, 0, lerp(0, 0.28, g)); if (g > 0.8) grab(meera, 'L', h.clone().add(V(-0.1, -0.06, 0.02))); const n = grab(nisha, 'L', [0.62, lerp(1.0, 1.14, go(k, 0.6, 0.72)), -0.34]); at(forks[1], n.x, n.y + 0.03, n.z + 0.05, 0, 1.0, 0, -0.15); if (k > 0.56) at(cherry, n.x + 0.045, n.y + 0.36, n.z + 0.05, 0, 1.15);
    light(t, 0, 0.7, -0.7, 3.8, '#ffe0b4', [0.1, 1.3, 2.5]); A.cam(t, [lerp(0.08, 0.0, k), 1.6, lerp(2.5, 2.25, smooth(k))], [0, 1.3, -0.8], { fov: 43, loose: 0.004 }); return look(t);
  });
  // 34. The doors close, and the lift smiles.
  const c34 = part('n13', 0.42);
  S(T('n13'), c34, (t, k, age) => {
    den(t); const c = go(k, 0.26, 0.66), hop = k > 0.72; X.at(t, { ...DN, open: 1 - c, tongue: 1 - go(k, 0.1, 0.3), happy: k > 0.34, eye: [0, -0.7], lid: 0.9, browY: 1, show: ['YOU DESERVE', hop ? '▲ ▲ ▲' : '♥', GOLD], L: V(-1.3, lerp(1.4, 2.5, c), 1.8), R: V(1.3, lerp(1.4, 2.5, c), 1.8), sq: hop ? S1(age * 16) * 0.012 : 0, blush: 1 }); at(bagN[0], 0, 0.02, 3.42, 0, 1.06); sit(meera, t, 0.36, 0.5, 3.36, { headY: 0.3 }, 'smile', { yaw: PI + 0.12 }); sit(nisha, t, -0.36, 0.5, 3.36, { headY: -0.3 }, 'smile', { yaw: PI - 0.12 }); at(cake, 0, 0.86, 2.86, PI, 0.6).at(t, 1);
    A.lit(V(0, 0.8, 2.5), 5, { face: [0.2, 1.6, -3.2], k: 5.0, color: '#ffe0b4', key: [2, 5, -4], rimDir: [-2, 3, 4] }, t); A.lamp([0, 2.0, 2.6], 3 * (1 - c), '#ffd08a', 5); A.cam(t, [lerp(-0.2, 0, k), 2.15, lerp(-2.7, -2.3, smooth(k))], [0, 2.28, 2.6], { fov: 52 }); return look(t, { exposure: 1.12 });
  });
  // 35. Up: out of the red, past the grey, into the gold. The skeleton is happy for them.
  S(c34, T('n14'), (t, k, age) => {
    const y = DH.h * lerp(-3, 5.4, k ** 1.55), sh = S1(age * 24) * 0.004; doll(t, { y, red: 0.45, arms: true, lift: { happy: true, blush: 1, glowIn: 1.4, L: V(0.5, y + 1.25, 0.35), R: V(-0.5, y + 1.25, 0.35), show: ['', y > 0 ? '▲' : floors(y), GOLD] } }); riders(t, y, true); wave(t); spark.each((i) => { const q = ((age * 1.5 + i / 22) % 1), s = (i % 2 ? 1 : -1) * (0.12 + (i % 5) * 0.09); return [s, y - 0.1 - q * 2.4, 0.2, 0.2 * (1 - q) + 0.05, 0.8 * (1 - q), i % 3 ? '#ffc050' : '#ff8a5a']; });
    A.lit(V(0, y + 0.4, 0), 9, { face: [0.2, 1.4, 4.6], k: 10, color: '#ffe4bc', dust: 0 }, t); A.lamp([0, y - 0.4, 1.0], 4, '#ffb050', 6); A.cam(t, [sh, y + 0.9, lerp(8.4, 9.6, k)], [sh, y + lerp(0.5, 0.35, k), 0], { fov: 41, loose: 0.01 }); return look(t, { exposure: 1.08 });
  });
  const treat = (t, age, x, y, z) => {
    const kick = (i) => ({ kneeL: 1.15 + S1(age * 3.1 + i) * 0.32, kneeR: 1.15 - S1(age * 3.1 + i) * 0.32 }), sz = z - 0.12; sit(meera, t, x - 0.4, y + 0.13, sz, { ...kick(0), headY: 0.32, headZ: -0.12, roll: -0.05 }, { mouth: 'grin', eyes: 0.85, brow: -0.2, browY: 0.7, blush: 1, lookX: 0.4 }, { yaw: 0.1 }); sit(nisha, t, x + 0.4, y + 0.13, sz, { ...kick(1.6), headY: -0.32, headZ: 0.12, roll: 0.05 }, { mouth: 'smirk', eyes: 0.85, brow: -0.2, browY: 0.7, blush: 1, lookX: -0.4 }, { yaw: -0.1 }); at(cake, x, y + 0.07, z - 0.02, 0, 0.62).at(t, 1);
    grab(meera, 'L', [x - 0.16, y + 0.62, z + 0.12]); at(forks[0], x - 0.17, y + 0.68, z + 0.2, 0, 0.95, 0, -0.35); grab(nisha, 'R', [x + 0.16, y + 0.62, z + 0.12]); at(forks[1], x + 0.17, y + 0.68, z + 0.2, 0, 0.95, 0, 0.35);
  };
  // 36. On the roof the topper feels her chair tremble, and looks up.
  const c36 = part('n14', 0.95);
  S(T('n14'), c36, (t, k, age) => {
    roof(t, NIGHT, false); A.on(stars); const sh = 1 - go(k, 0.44, 0.6), up = go(k, 0.42, 0.62), j = S1(age * 37) * 0.012 * sh; lounge(t, up > 0.4 ? { mouth: 'o', eyes: 1.2, browY: 1, lookY: -0.6, lookX: -0.4 } : sh > 0.5 && k > 0.2 ? { mouth: 'flat', eyes: 1.0, browY: 0.8, lookX: -0.8 } : 'cool', { headX: lerp(0.3, -0.2, up), headY: lerp(0.1, -0.35, up), headZ: j * 2 }, 0.75 + up * 0.25); chair.position.x += j; tara.root.position.x += j; at(nut, CHAIR.x - 0.86 + j, 0.6 + Math.abs(j), CHAIR.z - 0.05, 0, 1, 0, j * 5); at(bird, 1.5, 0, 1.3, -0.5, 1.35).at(t, { turn: -0.2 }); const y = lerp(-4.6, 7.4, inv(0.26, 1, k) ** 1.45), gold = go(k, 0.12, 0.55); ROOF.lid.position.y = 4.72 + Math.abs(j) * 3; ROOF.lid.visible = y < 0.2; treat(t, age, HUT.x, y, HUT.z); X.at(t, { x: HUT.x, y, z: HUT.z, open: 1, happy: true, show: ['YOU DESERVE', '★', GOLD], shell: true, L: V(HUT.x + 1.7, y + 3.0, HUT.z + 0.5), R: V(HUT.x - 1.7, y + 3.0, HUT.z + 0.5) });
    light(t, CHAIR.x, 0.6, CHAIR.z, 4.4, '#ffdcb0', [-0.3, 1.8, 2.6]); A.lamp([HUT.x + 0.3, Math.max(2.2, y + 1.6), HUT.z + 1.5], 6 * gold, '#ffc060', 9); A.cam(t, [lerp(0.35, -0.15, k), lerp(1.5, 1.35, k), lerp(4.8, 4.5, k)], [lerp(0.4, 0.2, up), lerp(1.25, 1.7, up), CHAIR.z - 0.3], { fov: 48, amp: 0.05, loose: 0.01 + sh * 0.02 }); return look(t, { exposure: 1.2, bloom: 0.6 });
  });
  // 37. The lift does not stop at the roof. Two friends sit in its mouth, and their feet hang over everything.
  S(c36, LAST + 1, (t, k, age) => {
    roof(t, NIGHT, false); A.on(stars); const q = clamp(age / (LAST - c36)), y = lerp(5.4, 15.4, smooth(clamp(q * 1.12))), x = HUT.x, z = HUT.z; ROOF.lid.visible = false; ROOF.moon.visible = false; ROOF.big.visible = true; lounge(t, 'cool', { headX: -0.25 }, 1); at(nut, CHAIR.x - 0.86, 0.6, CHAIR.z - 0.05); at(bird, 1.5, 0, 1.3, -0.5, 1.35).at(t, { turn: -0.2 });
    const sw = S1(age * 1.7) * 0.03; X.at(t, { x, y, z, sway: sw * 0.6, open: 1, happy: true, blush: 1, browY: 1, glowIn: 1.35, shell: true, show: ['YOU DESERVE', '★', GOLD], lit: all(1), L: V(x + 1.55, y + 2.75 + S1(age * 3) * 0.1, z + 0.5), R: V(x - 1.55, y + 2.75 + S1(age * 3 + 1) * 0.1, z + 0.5) });
    treat(t, age, x, y, z); spark.each((i) => { const u = ((age * 0.55 + i / 22) % 1), s = S1(i * 2.4) * 0.9; return [x + s * (1 - u * 0.4), y - 0.2 - u * 4.2, z - 0.8, 0.34 * (1 - u) + 0.06, 0.75 * (1 - u), i % 3 ? '#ffc050' : '#ff9a6a']; });
    const e = smooth(clamp(q * 1.18)), e2 = smooth(clamp(q * 1.7)); A.lit(V(x, y + 0.8, z + 0.2), 6, { face: [0.3, 1.2, 3.2], k: 5.4, color: '#ffdcae', rimDir: [-3, 4, -4], dust: 0 }, t); A.lamp([x, y + 1.9, z + 0.1], 2.6, '#ffc878', 6); A.cam(t, [lerp(1.0, -0.2, e), lerp(1.25, y + 1.5, e), lerp(6.2, 5.8, e)], [lerp(0.0, x, e2), lerp(5.2, y + 1.85, e2), lerp(-2, z, e2)], { fov: lerp(56, 43, e), loose: 0.006 }); puff.each((i) => { const a = i * 2.4, w = 3 + (i % 5) * 1.6; return [x + S1(a) * w + S1(age * 0.3 + i) * 0.2, y - 2.6 - (i % 4) * 0.55, z - 1.5 - (i % 6), 3.2 + (i % 3) * 1.3, 0.36 * e, i % 2 ? '#8a7ad8' : '#c79ad0']; }); return look(t, { exposure: 1.18, bloom: 0.62 });
  });
  return A.reel();
}
