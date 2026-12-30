// THE BILL HAS ONE EXTRA LINE. A canteen machine adds one true line to every bill, and one day it reads "All paid".
// Every cut hangs on a spoken line: T('n4') is when line n4 starts (see engine/clock.py).
import { stage, THREE, V, clamp, lerp, inv, ss, smooth, outCubic, outBack, poseOf } from '/aura.js';
import * as P from './props.js';

const { TOP, BAR, NAIL, TIED, reach, palmOf } = P, PI = Math.PI, H = PI / 2, S1 = Math.sin, TZ = 1.3, SEAT = 0.48, MAROON = '#8e1733';
const DAY = { top: '#7ab4ea', mid: '#cfe0f0', low: '#ffe6bc', stars: 0, fog: '#e8d0b4', fogD: 0.006, hemi: '#fff0dc', ground: '#7a5a3a', hemiK: 0.72, key: '#fff0cc', keyK: 1.45, rim: '#ffe0b0', rimK: 0.6, warm: '#ff9a5a', warmK: 0.4 };
const DAWN = { ...DAY, mid: '#f6c6a4', low: '#ffd48a', key: '#ffd49a', keyK: 1.7, hemi: '#ffe6cc', hemiK: 0.62, rim: '#ffcf90', rimK: 0.8 };
const EVE = { ...DAY, top: '#1a1436', mid: '#5a3450', low: '#c46a4a', fog: '#3a2028', fogD: 0.008, hemi: '#ffd2a6', ground: '#4a2618', hemiK: 0.52, key: '#ffcf96', keyK: 1.0, rim: '#ffab62', rimK: 0.8 };
const NIGHT = { ...EVE, top: '#0a0c24', mid: '#1c2350', low: '#38407a', stars: 1, fog: '#1a1c38', hemi: '#ecc6a4', ground: '#4a2a26', hemiK: 0.34, key: '#ffd4a8', keyK: 0.5, rim: '#9fa6ff', rimK: 0.45, warmK: 0.25 };
const COOL = { ...DAY, hemi: '#dfe9ff', ground: '#4a5270', hemiK: 0.7, key: '#e6eeff', keyK: 1.1, rim: '#bcd0ff', rimK: 0.6, warmK: 0.1 };

export async function build(ctx) {
  const A = stage(ctx, { place: 'sky', palette: DAY }), { scene } = A, lines = Object.fromEntries(ctx.script.lines.map((l) => [l.id, l])), T = (id) => Math.max(0, lines[id].at - 0.12), end = (id) => lines[id].at + lines[id].secs, part = (id, k) => lerp(T(id), end(id), k), LAST = ctx.script.duration;
  const own = (o) => { A.own(o.g || o); return o; }, many = (n, fn) => Array.from({ length: n }, (_, i) => own(fn(i)));
  const R = own(P.canteen(scene, A.logoTex)), DOOR = own(P.interview(scene)), dev = P.devActor(A), dev2 = P.officeDev(A), bhaiya = P.bhaiyaActor(A), old = P.photoActor(A), fresh = P.newBoy(A), gym = P.gymActor(A), girl = P.girlActor(A), sleepy = P.sleepyActor(A), cool = P.coffeeActor(A), sir = P.sirActor(A), guests = ['x3', 'x7'].map((n) => A.actor(n));
  const B = {
    exam: P.billOf([['1 CHAI', '₹10'], ['1 BISCUIT', '₹5']], ['YOUR EXAM', 'IS TODAY.']), diet: P.billOf([['4 SAMOSA', '₹60'], ['1 CHAI', '₹10']], ['YOU ARE', 'ON A DIET.']), reply: P.billOf([['1 MOMOS', '₹50']], ['SHE IS NOT', 'GOING TO', 'REPLY.']), sir: P.billOf([['1 COLD COFFEE', '₹40']], ['SIR IS', 'BEHIND YOU.']),
    loss: P.billOf([['1 CHAI', '₹10']], ['THEIR LOSS.'], { big: 112 }), eat: P.billOf([['1 CHAI', '₹10']], ['THEIR LOSS', 'AGAIN. EAT', 'SOMETHING.']), paid: P.billOf([['88 CHAI', '₹880']], ['ALL PAID.', 'BY A BOY', 'WHO FAILED', '12 TIMES.']), last: P.billOf([['1 CHAI', '₹10']], ['Take a', 'samosa too.', 'It’s paid.', '– Dev'], { hand: true }),
  };
  const M = own(new P.Printer(B)), hod = own(P.slipOf(P.billOf([['1 COLD COFFEE', '₹40']], ['SO IS', 'THE HOD.']), 0.36)), read = own(P.slipOf(B.paid, 0.34)), first = own(P.slipOf(B.loss, 0.34)), long = own(new P.Strip(P.listTex(), 1.36, { w: 0.38, n: 170, both: true, repeat: true, k: 0.24 })), wet = own(P.wetSlip());
  const tables = many(3, () => P.table()), stools = many(6, (i) => P.stool(['#dd5a3a', '#e8b23a', '#3f9a8a'][i % 3])), TIE_C = ['#7C3AED', '#e2503c', '#2f8f7a', '#e0a63a', '#c2477a', '#3f6fd0'], cups = many(12, (i) => P.kulhad(TIE_C[i % 6], ['#c9683c', '#b75a34', '#d47a48'][i % 3])), cup = own(P.kulhad()), steam = own(new P.Steam()), smoke = own(new P.Steam(14, '#cfc6d8'));
  const samosas = many(4, () => P.samosa()), dish = own(P.plate(0.4)), momos = many(6, () => P.momo()), phone = own(P.phone()), icy = many(2, () => P.coldCoffee()), hung = own(P.hangTie()), tongs = own(P.tongs()), pot = own(P.kettle()), snack = own(P.biscuit()), rag = own(P.rag()), tub = own(P.tub()), foam = own(P.foam()), dog = own(P.dog()), flag = own(P.banner()), sorry = own(P.notice('SORRY')), bye = own(P.byeHand()), frame = own(P.photoWindow()), wall = own(P.cupWall());
  const money = [...['5', '2', '1', '1', '2', '1'].map((n) => P.coin(n, '#e3c06a', '#6a4a14', n === '5' ? 0.09 : 0.075)), P.coin('BUS', '#c9544a', '#fff0d0', 0.085, 0.1)].map(own), buttons = many(2, () => P.button()), bowtie = own(P.tinyTie(MAROON, true)), taker = own(P.takingHand());

  // ---- how things are placed and held ----
  const at = (o, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };
  const room = (t, pal, { tie = true, tab = true, side = true, up = false, keep = true, week = 0 } = {}) => {
    A.on(R.g); A.paint(pal); if (tab) at(tables[0], 0, 0, TZ); if (tie) at(hung, NAIL.x, NAIL.y + 0.02, NAIL.z + 0.03, 0, 1, 0, S1(t * 1.3) * 0.02); if (week) at(flag, 0.05, 3.3, -1.9, 0, week, 0, S1(t * 1.1) * 0.008); if (keep) A.put(bhaiya, t, { x: -0.62, z: -4.2, yaw: 0.1, pose: { ...poseOf('hold', t), headX: 0.12, headY: S1(t * 0.9) * 0.2 }, face: 'calm' });
    if (side) { at(tables[1], -2.35, 0, -0.9); at(tables[2], 2.75, 0, -1.6); if (up) [[-2.75, -0.9, 0], [-1.9, -0.9, 1], [2.4, -1.6, 2], [3.2, -1.6, 3]].forEach(([x, z, i]) => at(stools[i], x, TOP + 0.47, z, i, 1, PI)); else { at(stools[0], -2.3, 0, -1.72); at(stools[1], 2.7, 0, -2.42); A.put(guests[0], t, { x: -2.3, z: -1.72, yaw: 0.2, pose: 'hold', seat: true, face: 'smile' }); A.put(guests[1], t, { x: 2.7, z: -2.42, yaw: -0.2, pose: 'think', seat: true, face: 'calm' }); } }
  };
  const sit = (w, t, x, pose, face, o = {}) => { at(stools[4], x, 0, SEAT); return A.put(w, t, { x, z: SEAT, pose: typeof pose === 'string' ? poseOf(pose, t, true) : { ...poseOf('sit', t, true), ...pose }, face, seat: true, ...o }); };
  const grab = (w, k, p) => reach(w, k, p.isVector3 ? p : V(...p)), light = (t, x, y, z, k = 3.6, color = '#ffe0b8', face = [0.4, 1.6, 2.4], size = 5) => A.lit(V(x, y, z), size, { face, k, color }, t);
  const look = (t, o = {}) => A.look(t, { exposure: 1.06, bloom: 0.5, vig: 0.5, dark: ss(LAST - 0.6, LAST - 0.02, t), ...o }), S = (a, b, fn) => A.shot(a, b, (t, k) => fn(t, k, t - a)); // k runs 0..1 over the shot, age is in seconds
  const cupAt = (i) => { let r = 0, n = 4; while (i >= n) { i -= n; r++; n = Math.max(1, 4 - r); } return V((i - (n - 1) / 2) * 0.226, TOP + r * 0.203, 1.62 - r * 0.004); }, pile = (n, x = 0, drop = 0) => { for (let i = 0; i < n; i++) { const p = cupAt(i); at(cups[i], p.x + x, p.y + (i === n - 1 ? drop : 0), p.z, S1(i * 3) * 0.12); } };
  const inPocket = (on) => { dev.note.visible = on; };
  A.each = () => { inPocket(false); dev.tie.set({ on: false }); fresh.tie.set({ on: false }); old.tie.set(TIED.askew); };

  // 1. The machine is proud of its bill. The boy has not read it yet.
  const c1 = part('n1', 0.62), dunk = (t, who, x, y0, k) => { const mx = 0.36, cp = V(0.02, TOP, 1.62), dip = y0, slip = V(cp.x, TOP + 0.3 + dip, cp.z); at(cup, cp.x, cp.y, cp.z); at(wet, slip.x, slip.y, slip.z, 0.1, 1, 0, S1(t * 3) * 0.05); return { mx, hand: slip.clone().add(V(0.05, 0.12, 0.03)) }; };
  S(0, c1, (t, k, age) => {
    room(t, DAY); const seen = smooth(inv(0.5, 0.72, k)); sit(sleepy, t, -0.33, { headX: lerp(-0.08, 0.06, seen), headY: lerp(0, 0.3, seen) }, seen > 0.4 ? { mouth: 'flat', eyes: 1.15, brow: -0.4, browY: 0.6, lookX: 0.75, lookY: 0.2 } : { mouth: 'sip', eyes: 0.5, browY: 0.2 }, { yaw: 0.12 });
    const lip = V(-0.3, lerp(1.24, 1.06, seen), lerp(0.98, 1.16, seen)); at(cup, lip.x, lip.y, lip.z, 0, 1, lerp(-0.35, 0, seen)); grab(sleepy, 'L', lip.clone().add(V(0.12, 0.1, 0))); grab(sleepy, 'R', lip.clone().add(V(-0.12, 0.1, 0))); steam.at(lip.clone().add(V(0, 0.2, 0)), t);
    M.at(t, V(0.27, TOP, 1.5), { s: 0.92, ry: -0.08, bill: 'exam', rows: 2.34, curl: 0.3 + S1(age * 7) * 0.2 * Math.exp(-age * 1.6), look: [lerp(0, -0.7, smooth(inv(0.3, 0.42, k))), 0.2], browY: 1 + S1(t * 9) * 0.3, sq: Math.max(0, S1(age * 12)) * 0.03 * Math.exp(-age * 3), happy: k > 0.75, L: V(0.62, 1.5, 1.58), R: V(-0.03, 1.36, 1.62) });
    light(t, 0, 0.5, 1.2, 3.5); A.cam(t, [lerp(0.02, -0.02, k), lerp(1.78, 1.72, k), lerp(4.1, 3.72, smooth(k))], [0.02, 1.46, 1.3], { fov: 42, loose: 0.006 }); return look(t);
  });
  // 2. He has read it. The machine dips its own paper in his chai.
  S(c1, T('n2'), (t, k, age) => {
    room(t, DAY); const d = Math.abs(S1(age * 4.2)) * 0.12; sit(sleepy, t, -0.2, { ...poseOf('shock', t, true), headY: 0.05 }, { mouth: 'scream', eyes: 1.25, brow: -0.6, browY: 0.9, lookX: 0.2, lookY: 0.4 }, { y: Math.abs(S1(age * 11)) * 0.03 }); const q = dunk(t, sleepy, 0, d, k); steam.at(V(0.02, TOP + 0.22, 1.62), t);
    M.at(t, V(0.4, TOP, 1.48), { s: 0.86, ry: -0.28, bill: 'exam', curl: 0.35, look: [-0.8, -0.6], happy: d < 0.05, browY: 1, lean: 0.05, R: q.hand }); light(t, 0, 0.5, 1.2, 3.6); A.cam(t, [lerp(0.3, 0.2, k), lerp(2.35, 2.25, k), lerp(3.75, 3.5, smooth(k))], [0.05, 1.22, 0.95], { fov: 45, roll: lerp(-0.03, 0.01, k) }); return look(t);
  });
  // 3. Leg day and four samosas. One of them covers the last line.
  S(T('n2'), T('n3'), (t, k) => {
    room(t, DAY); const out = lerp(0, 0.35, inv(0.18, 0.4, k)) + lerp(0, 0.65, inv(0.42, 0.58, k)), low = k > 0.56, hide = smooth(inv(0.74, 0.88, k)), px = -0.34; at(dish, px, TOP, 1.24); const Q = [[-0.14, 0, 0.1], [0.14, 0, 0.1], [0, 0, -0.14]];
    sit(gym, t, -0.22, { lean: 0.06 + 0.2 * smooth(inv(0.64, 0.8, k)), headX: low ? 0.04 : -0.04, headY: low && hide < 0.8 ? 0.35 : 0.05, headZ: hide * 0.08 }, hide > 0.9 ? { mouth: 'grin', eyes: 0.95, brow: -0.5, browY: 0.7, blush: 0.6 } : low ? { mouth: 'flat', eyes: 1.15, brow: -0.6, browY: 0.5, lookX: 0.8, lookY: 0.3 } : { mouth: 'grin', eyes: 0.9, brow: 0.3, blush: 0.4, lookY: 0.5 });
    Q.forEach(([x, y, z], i) => at(samosas[i], px + x * 0.8, TOP + 0.015 + y, 1.24 + z * 0.8, i * 1.3, 0.78)); const home = V(px, TOP + 0.19, 1.26), over = V(0.4, TOP + 0.415, 1.2), arc = V(0, S1(hide * PI) * 0.16, 0), g = grab(gym, 'L', V(lerp(0.12, 0.13, hide), TOP + lerp(0.12, 0.54, hide), lerp(1.1, 1.18, hide)).lerp(home.clone().add(V(0.12, 0.16, 0)), S1(clamp((k - 0.62) / 0.24) * PI) * 0.9).add(arc)), p = hide > 0.02 ? home.clone().lerp(over, hide).add(arc) : home; if (hide > 0.5) p.copy(over).lerp(g.clone().add(V(0.21, -0.1, 0.04)), 0.6); at(samosas[3], p.x, p.y, p.z, 0.4 * (1 - hide), lerp(0.78, 1.02, hide));
    grab(gym, 'R', V(px - 0.36, TOP + 0.07, 1.06)); M.at(t, V(0.4, TOP, 1.02), { s: 0.82, ry: -0.06, bill: 'diet', out, curl: 0.3, look: [-0.7, hide * 0.6], brow: low ? 0.7 : 0, browY: 0.6, mouth: hide > 0.8 ? 'o' : 'flat', L: V(0.74, TOP + 0.2, 1.06) });
    light(t, 0, 0.5, 1.2, 3.7); const q = smooth(inv(0.3, 0.7, k)); A.cam(t, [lerp(-0.2, 0.1, q), lerp(1.55, 1.92, q), lerp(4.35, 3.9, q)], [lerp(0.0, 0.05, q), lerp(1.33, 1.26, q), 1.1], { fov: 45 }); return look(t);
  });
  // 4. Six momos look at the phone with her. She turns it over.
  const c4 = part('n3', 0.5), PH = V(0.16, TOP, 1.66), plateOf = (x, z, s = 1, face = 0.35) => { at(dish, x, TOP, z, 0, s); momos.forEach((o, i) => { const a = i / 5 * PI * 2, r = i < 5 ? 0.2 * s : 0; at(o, x + S1(a) * r, TOP + 0.015 + (i === 5 ? 0.06 : 0), z + Math.cos(a) * r, face + S1(i * 5) * 0.12, s); }); };
  const flip = (k, t) => { phone.visible = true; phone.scale.setScalar(1); phone.rotation.set(0, 0.12, PI * k, 'YXZ'); phone.position.set(PH.x - S1(PI * k) * 0.02, TOP + 0.005 + S1(PI * k) * 0.15 + (k > 0.5 ? 0.034 : 0), PH.z); };
  S(T('n3'), c4, (t, k) => {
    room(t, EVE); plateOf(-0.3, 1.45, 0.95, 0.85); const f = smooth(inv(0.62, 0.86, k)); flip(f, t); sit(girl, t, -0.06, { ...poseOf('think', t, true), headX: lerp(0.3, 0.16, f), headY: 0.12, headZ: 0.1 }, { mouth: f > 0.7 ? 'flat' : 'worry', eyes: f > 0.7 ? 0.5 : 0.8, brow: -0.8, lookY: 0.8, lookX: 0.3 }); grab(girl, 'L', k > 0.45 ? V(PH.x + 0.12 - S1(PI * f) * 0.05 - f * 0.05, TOP + 0.1 + S1(PI * f) * 0.18, PH.z - 0.1) : V(0.4, TOP + 0.07, 1.2));
    M.at(t, V(0.56, TOP, 1.2), { s: 0.76, ry: -0.5, look: [-0.7, -0.4], brow: -0.8, browY: 0.5, mouth: 'flat' }); light(t, 0, 0.5, 1.2, 3.2, '#ffd6a8'); A.lamp([PH.x, 1.5, 1.75], 0.7 * (1 - f), '#b9a2ff', 3); A.cam(t, [lerp(0.2, 0.08, k), lerp(2.45, 2.3, k), lerp(3.75, 3.5, smooth(k))], [0.03, 1.02, 1.15], { fov: 44 }); return look(t, { exposure: 1.12 });
  });
  // 5. The machine turns it back, and prints.
  S(c4, T('n4'), (t, k) => {
    room(t, EVE); const f = 1 - smooth(inv(0.03, 0.24, k)); flip(f, t); plateOf(-0.34, 1.5, 0.8, 0.8); const sob = k > 0.62; sit(girl, t, -0.3, { headX: sob ? 0.02 : 0.12, headY: 0.25 }, sob ? { mouth: 'worry', eyes: 0.95, brow: -1, lookX: 0.6, lookY: 0.2 } : { mouth: 'flat', eyes: 0.75, brow: -0.7, lookX: 0.6, lookY: 0.5 }); grab(girl, 'L', [-0.02, TOP + 0.06, 1.12]); grab(girl, 'R', [-0.62, TOP + 0.06, 1.12]);
    const h = V(PH.x + 0.13, TOP + 0.09 + S1(PI * f) * 0.16, PH.z - 0.1); M.at(t, V(0.32, TOP, 1.22), { s: 0.88, ry: -0.06, bill: 'reply', out: lerp(0, 1, inv(0.2, 0.62, k)), curl: 0.3, look: [k < 0.3 ? -0.2 : -0.7, k < 0.3 ? -1 : 0.1], brow: -0.7, browY: 0.8, mouth: 'flat', L: k < 0.34 ? h : null });
    light(t, 0, 0.5, 1.2, 3.3, '#ffd6a8'); A.lamp([PH.x, 1.5, 1.75], 0.7 * (1 - f), '#b9a2ff', 3); A.cam(t, [lerp(0.12, 0.06, k), lerp(2.0, 1.86, k), lerp(3.95, 3.65, smooth(k))], [0.04, 1.25, 1.1], { fov: 42, loose: 0.006 }); return look(t, { exposure: 1.12 });
  });
  // 6. He laughs at his bill. Sir has the same coffee.
  S(T('n4'), T('n5'), (t, k) => {
    room(t, DAY); const come = outCubic(inv(0.42, 0.64, k)), know = k > 0.72, laugh = !know, j = laugh ? S1(t * 15) : 0; sit(cool, t, -0.02, { headX: laugh ? -0.12 + j * 0.05 : 0.02, headZ: laugh ? j * 0.05 : 0, headY: laugh ? 0.12 : 0, lean: j * 0.02 }, laugh ? { mouth: 'grin', eyes: 0.55, brow: 0.2, browY: 1, blush: 0.7, lookX: 0.6 } : { mouth: 'flat', eyes: 1.25, brow: -0.5, browY: 0.8, lookX: k > 0.84 ? -0.95 : 0 });
    at(icy[0], -0.4, TOP, 1.36, 0, 0.92); grab(cool, 'R', [-0.3, TOP + 0.15, 1.3]); grab(cool, 'L', [0.34, TOP + 0.06, 1.08]); const sx = lerp(-1.9, -0.5, come); A.put(sir, t, { x: sx, z: -0.22, yaw: 0.22, pose: poseOf('stand', t), face: { mouth: 'smirk', eyes: 0.8, brow: 0.35, lookX: 0.6, lookY: 0.4 } }); const pin = V(sx + 0.55, 2.2, 0.12); grab(sir, 'L', pin.clone().add(V(-0.12, 0.02, -0.05))); at(hod, pin.x, pin.y - 0.08, pin.z, 0.05, 1, 0, S1(t * 3) * 0.03); const g = V(sx - 0.12, 1.24, 0.2); grab(sir, 'R', g.clone().add(V(-0.12, 0.16, -0.03))); at(icy[1], g.x, g.y, g.z, 0, 0.85);
    M.at(t, V(0.4, TOP, 1.46), { s: 0.84, ry: -0.08, bill: 'sir', out: lerp(0.42, 1, inv(0.3, 0.56, k)), curl: 0.3, look: [know ? 0 : -0.6, 0.3], browY: 1, brow: -0.4, mouth: know ? 'o' : 'smile' }); light(t, -0.05, 0.5, 0.9, 3.7); A.cam(t, [lerp(0.16, 0.04, smooth(k)), 1.7, lerp(4.3, 4.65, smooth(inv(0.3, 0.8, k)))], [0, 1.47, 1.0], { fov: 46 }); return look(t);
  });
  // 7. Placements. One shirt, ironed on the arm with a kettle.
  const c7 = part('n5', 0.5);
  S(T('n5'), c7, (t, k, age) => {
    room(t, DAY, { week: 1 }); const q = 0.5 - 0.5 * Math.cos(age * 4.2), kx = lerp(-0.5, -0.36, q), kz = lerp(1.08, 0.86, q), burn = k > 0.7; A.put(dev, t, { x: 0.02, z: 0.58, yaw: -0.06, pose: { ...poseOf('stand', t), lean: 0.1, headX: burn ? -0.05 : 0.2, headY: -0.12 }, face: burn ? { mouth: 'worry', eyes: 1.1, brow: -0.8, browY: 0.7 } : { mouth: 'smirk', eyes: 0.8, brow: 0.3, lookX: -0.5, lookY: 0.7 } });
    grab(dev, 'R', [-0.52, TOP + 0.08, 1.2]); at(pot, kx, TOP + 0.17, kz, 0.4, 0.66, 0, 0.06); grab(dev, 'L', [kx + 0.03, TOP + 0.44, kz]); steam.at(V(kx, TOP + 0.2, kz + 0.14), t, { k: 2.2, rise: 0.6, size: 0.26, wide: 0.16 }); M.at(t, V(0.5, TOP, 1.4), { s: 0.84, ry: -0.3, look: [-0.8, 0.1], brow: burn ? -0.8 : 0.2, browY: burn ? 1 : 0.2, mouth: burn ? 'o' : 'flat' });
    light(t, 0, 0.6, 0.9, 3.8); A.cam(t, [lerp(0.22, 0.06, smooth(k)), 1.62, lerp(4.75, 4.45, smooth(k))], [0.04, 1.62, 1.0], { fov: 48 }); return look(t);
  });
  // 8. The tie on the nail: wrong, wrong, and then the tongs.
  const under = (who, t, k, wrongs, fix) => { const n = k < 0.56 ? wrongs[0] : k < 0.74 ? wrongs[1] : fix; who.tie.set(TIED[n]); }, lift = (k) => smooth(inv(0.2, 0.42, k)), tilt = (t, k, who, x) => { const u = lift(k); A.cam(t, [lerp(1.2, 1.0, u), lerp(2.25, 1.78, u), lerp(-2.45, -1.6, u)], [lerp(1.22, 0.98, u), lerp(2.38, 1.47, u), -4.85], { fov: 46, loose: 0.008 }); };
  const side = (k) => lerp(0.52, 1.05, smooth(inv(0.14, 0.4, k)));
  const pull = (w, t, k) => { const tug = S1(clamp(k / 0.14) * PI) * 0.05, d = smooth(inv(0.13, 0.38, k)), x = NAIL.x + 0.5 * smooth(inv(0.13, 0.26, k)), y = NAIL.y + 0.02 - tug - 1.12 * d, z = NAIL.z + 0.03 + 0.85 * smooth(inv(0.13, 0.3, k)); at(hung, x, y, z, 0, 1, 0, S1(t * 9) * 0.05 * d); grab(w, 'L', V(x + 0.04, lerp(y - 0.93, y - 0.42, smooth(inv(0.13, 0.24, k))), z + 0.04)); };
  const chest = (w, y = 0.24, z = 0.25, x = 0) => { w.root.updateMatrixWorld(true); return w.torso.localToWorld(V(x, y, z)); };
  S(c7, T('n6'), (t, k) => {
    room(t, DAY, { tie: false, keep: false, tab: false }); const u = lift(k), fix = inv(0.74, 0.86, k), ok = k > 0.88; A.put(dev, t, { x: side(k), z: -4.78, pose: { ...poseOf('stand', t), headX: ok ? -0.04 : u > 0.8 ? 0.16 : -0.2 }, face: ok ? { mouth: 'grin', eyes: 1, browY: 0.5, blush: 0.4 } : u > 0.8 ? { mouth: 'worry', eyes: 0.9, brow: -0.6, lookY: 0.9 } : { mouth: 'smirk', eyes: 1, lookY: -0.8 } });
    if (k < 0.38) pull(dev, t, k); else { under(dev, t, k, ['side', 'short'], 'right'); if (k < 0.74) { const p = chest(dev, 0.5, 0.3), w = S1(t * 16) * 0.025; grab(dev, 'L', p.clone().add(V(0.12, w, 0))); grab(dev, 'R', p.clone().add(V(-0.12, -w, 0))); } }
    if (u > 0.5) { A.put(bhaiya, t, { x: 0.18, z: -4.62, yaw: 0.75, pose: { ...poseOf('stand', t), headX: 0.1 }, face: { mouth: 'smirk', eyes: 0.7, brow: 0.3, lookX: 0.5 } }); const tip = chest(dev, 0.42, 0.3, -0.02), h = V(0.5, 1.36, -4.2).lerp(tip.clone().add(V(-0.42, -0.08, 0.3)), smooth(fix)), g = grab(bhaiya, 'L', h); tongs.aim(g, V(0.66, 1.92, -4.15).lerp(tip, smooth(fix)), k > 0.86 ? 0.13 : 0.06, 0.6); }
    light(t, 1.0, 0.6, -4.5, lerp(2.3, 3.6, u), '#ffe0b8', [0.2, 1.6, 2.5]); tilt(t, k); return look(t);
  });
  // 9. In. 10. Out. 11. Chai.
  const c9 = lines.n6.at + 1.8, c10 = lines.n6.at + 2.95, hall = (t, warm = 0, o = {}) => { A.on(DOOR.g); A.paint(warm > 0.5 ? DAWN : COOL); DOOR.set({ warm, ...o }); };
  S(T('n6'), c9, (t, k) => {
    const turn = smooth(inv(0.42, 0.58, k)), go = inv(0.52, 1, k); hall(t, 0, { num: 1, open: 1.35 * smooth(inv(0.3, 0.5, k)) }); dev.tie.set(TIED.right); const p = go > 0 ? A.walkPose(t, { hands: 'free' }) : { ...poseOf('stand', t) }; A.put(dev, t, { x: 0.02, z: 1.35 - go * 2.5, yaw: turn * PI, pose: p, face: { mouth: 'grin', eyes: 1, brow: 0.3, browY: 0.3 } }); if (go <= 0) { const c = chest(dev, 0.5, 0.29); grab(dev, 'L', c.clone().add(V(0.1, 0, 0))); grab(dev, 'R', c.clone().add(V(-0.1, S1(t * 9) * 0.01, 0))); }
    light(t, 0, 0.3, 0.9, 3.4, '#fff0e0', [0.3, 1.9, 2.6]); A.cam(t, [0, 1.62, lerp(5.35, 5.1, k)], [0, 1.6, 0], { fov: 44, loose: 0.006 }); return look(t);
  });
  S(c9, c10, (t, k) => {
    const go = outCubic(inv(0.1, 0.7, k)); hall(t, 0, { num: 2, open: 1.35 * smooth(inv(0, 0.2, k)) * (1 - 0.6 * inv(0.7, 1, k)) }); dev.tie.set(TIED.askew); A.put(dev, t, { x: 0.02, z: lerp(-0.7, 1.55, go), pose: go < 0.97 ? A.walkPose(t, { hands: 'free' }) : { ...poseOf('stand', t), headX: 0.1 }, face: { mouth: 'worry', eyes: 0.8, brow: -0.9 } }); const c = chest(dev, 0.3, 0.42); at(sorry, c.x, c.y, c.z, 0, 1.3, -0.1, 0.04); grab(dev, 'L', c.clone().add(V(0.25, -0.04, -0.02))); grab(dev, 'R', c.clone().add(V(-0.25, -0.04, -0.02)));
    light(t, 0, 0.3, 1.2, 3.4, '#fff0e0', [0.3, 1.9, 2.6]); A.cam(t, [0, 1.62, lerp(5.1, 4.9, k)], [0, 1.32, 0], { fov: 44, loose: 0.006 }); return look(t);
  });
  S(c10, T('n7'), (t, k, age) => {
    room(t, DAY, { tie: false, week: 0.84, side: false }); const n = Math.min(4, 1 + Math.floor(k * 4)), f = (k * 4) % 1, drop = (1 - clamp(f / 0.35)) ** 2 * 0.5; pile(n, 0, drop); dev.tie.set(TIED[['right', 'askew', 'askew', 'loose'][n - 1]]); sit(dev, t, 0, { headX: 0.06 + n * 0.02, headZ: [0, 0.06, -0.08, 0.12][n - 1], headY: [0, 0.1, -0.1, 0][n - 1] }, { mouth: ['smirk', 'flat', 'flat', 'worry'][n - 1], eyes: [1, 0.85, 0.65, 0.5][n - 1], brow: [0, -0.3, -0.5, -0.8][n - 1], lookY: 0.6 });
    const c = cupAt(n - 1); grab(dev, 'R', [c.x - 0.14, c.y + 0.16 + drop, c.z - 0.06]); grab(dev, 'L', [0.4, TOP + 0.06, 1.1]); light(t, 0, 0.5, 1.2, 3.6); A.cam(t, [lerp(-0.18, 0.1, k), 1.36, lerp(3.75, 3.6, k)], [0, 1.4, 1.0], { fov: 44, loose: 0.008 }); return look(t);
  });
  // 12. The first bill goes into the pocket like money.
  S(T('n7'), T('n8'), (t, k) => {
    room(t, DAY, { tie: false, side: false }); dev.tie.set(TIED.askew); const out = lerp(0, 1, inv(0.08, 0.5, k)), warm = k > 0.6, tear = inv(0.72, 0.78, k), put = smooth(inv(0.78, 0.94, k)); sit(dev, t, -0.24, { headX: lerp(0.12, 0.04, put), headY: tear > 0 ? 0 : 0.3 }, warm ? { mouth: 'smirk', eyes: put > 0.5 ? 0.6 : 0.95, brow: -0.35, browY: 0.4, blush: 0.6, lookX: put > 0 ? 0.3 : 0.7, lookY: put > 0 ? 0.8 : 0.1 } : { mouth: 'worry', eyes: 0.8, brow: -0.8, lookX: 0.8, lookY: 0.2 });
    at(cup, -0.38, TOP, 1.5); steam.at(V(-0.38, TOP + 0.2, 1.5), t); inPocket(put > 0.85); const c = chest(dev, 0.44, 0.3, 0.15); grab(dev, 'R', tear > 0 ? V(0.2, 1.5, 1.35).lerp(c.clone().add(V(-0.05, 0, 0.02)), put) : V(-0.5, TOP + 0.16, 1.38)); grab(dev, 'L', [0.06, TOP + 0.06, 1.12]);
    M.at(t, V(0.37, TOP, 1.4), { s: 0.84, ry: -0.08, bill: tear > 0 ? null : 'loss', out, curl: 0.3, look: [-0.7, 0.3], happy: warm, browY: 0.8, brow: -0.4, hop: tear > 0 && tear < 1 ? 0.02 : 0 }); if (tear > 0 && put < 0.9) { const p = palmOf(dev, 'R', -0.12, 0.05); at(first, p.x, p.y, p.z, 0, 0.62, 0, 0.2); }
    light(t, 0, 0.5, 1.2, 3.6, '#ffdcae'); A.cam(t, [lerp(0.16, 0.06, smooth(k)), 1.66, lerp(4.05, 3.85, smooth(k))], [0.04, 1.32, 1.1], { fov: 45 }); return look(t);
  });
  // 13. The fifth. He sleeps; it pushes a biscuit at him.
  S(T('n8'), T('n9'), (t, k) => {
    room(t, EVE, { tie: false, side: false }); dev.tie.set(TIED.loose); inPocket(true); const push = smooth(inv(0.62, 0.8, k)), wake = k > 0.86; sit(dev, t, -0.2, { lean: 0.34, headX: 0.12, headZ: 0.26, headY: 0.1 + S1(t * 1.6) * 0.015 }, wake ? { mouth: 'smirk', eyes: 0.4, brow: -0.3, lookX: 0.5, lookY: 0.7, blush: 0.4 } : { mouth: 'sip', eyes: 0.05, brow: -0.2 }); grab(dev, 'R', [-0.34, 1.36, 0.92]); grab(dev, 'L', [0.06, TOP + 0.06, 1.16]);
    for (let i = 0; i < 5; i++) at(cups[i], [-0.52, -0.52, -0.5, -0.5, -0.36][i], TOP + [0, 0.203, 0, 0.203, 0][i], [1.5, 1.5, 1.24, 1.24, 1.7][i], [0.1, -0.1, 0.05, 0.3, 0.2][i]); at(snack, lerp(0.3, 0.04, push), TOP, 1.58, -0.1, 1); const h = V(lerp(0.3, 0.04, push) + 0.22, TOP + 0.06, 1.56);
    M.at(t, V(lerp(0.4, 0.36, push), TOP, 1.24), { s: 0.84, ry: -0.12, tip: -push * 0.04, bill: 'eat', out: lerp(0, 0.6, inv(0.06, 0.36, k)) + lerp(0, 0.4, inv(0.52, 0.72, k)), curl: 0.3, look: [-0.8, -0.3], brow: -0.7, browY: 0.7, mouth: push > 0.8 ? 'smile' : 'flat', R: k > 0.5 ? h : null }); steam.at(V(-0.36, TOP + 0.2, 1.7), t, { k: 0.6 });
    light(t, 0, 0.5, 1.2, 3.2, '#ffd0a0'); const q = smooth(inv(0.4, 0.85, k)); A.cam(t, [lerp(0.0, 0.04, q), lerp(1.62, 2.02, q), lerp(4.2, 3.98, q)], [0.0, lerp(1.36, 1.17, q), 1.1], { fov: 44, loose: 0.006 }); return look(t, { exposure: 1.12 });
  });
  // 14. Night, from above: all he has, in a circle.
  S(T('n9'), T('d1'), (t, k, age) => {
    room(t, NIGHT, { tie: false, up: true, keep: false }); dev.tie.set(TIED.loose); inPocket(true); const up = smooth(inv(0.62, 0.84, k)); sit(dev, t, 0, { lean: lerp(0.16, 0.0, up), headX: lerp(0.34, -0.46, up) }, up > 0.5 ? { mouth: 'worry', eyes: 0.95, brow: -1, lookY: -0.3 } : { mouth: 'flat', eyes: 0.6, brow: -0.6, lookY: 0.9 }); const push = smooth(inv(0.1, 0.42, k)), all = [...money, ...buttons]; all.forEach((o, i) => { const a = i / all.length * PI * 2 - 1.1, last = i === 6; const p = V(S1(a) * 0.32, TOP, 1.42 + Math.cos(a) * 0.2); if (last) p.lerp(V(0.46, TOP, 1.62), 1 - push); at(o, p.x, p.y, p.z, S1(i * 7) * 0.7, 1.12); });
    const b = V(S1(6 / 9 * PI * 2 - 1.1) * 0.32, TOP, 1.42 + Math.cos(6 / 9 * PI * 2 - 1.1) * 0.2).lerp(V(0.46, TOP, 1.62), 1 - push); grab(dev, 'L', k > 0.46 ? V(0.36, TOP + 0.06, 1.12) : b.add(V(0.04, 0.09, -0.1))); grab(dev, 'R', [-0.38, TOP + 0.06, 1.12]); at(cup, -0.56, TOP, 1.3); M.at(t, V(0.6, TOP, 1.12), { s: 0.7, ry: -0.35, open: 0.35, mouth: 'flat', look: [-0.6, -0.5] });
    A.lit(V(0, 0.8, 1.2), 4, { face: [0.1, 2.6, 0.9], k: 5.2, color: '#ffce94' }, t); A.cam(t, [lerp(0.1, 0.02, k), lerp(4.0, 3.75, smooth(k)), lerp(3.3, 3.2, k)], [0.02, 1.04, 1.2], { fov: 38, roll: lerp(0.03, -0.01, k) }); return look(t, { exposure: 1.2 });
  });
  // 15. At the counter, already washing a cup.
  S(T('d1'), T('n10'), (t, k, age) => {
    room(t, NIGHT, { tie: false, up: true, keep: false, tab: false }); dev.tie.set(TIED.loose); inPocket(true); A.put(dev, t, { x: 1.66, z: -3.15, yaw: -0.62, pose: { ...poseOf('stand', t), headX: 0.02, headY: -0.12 }, face: { mouth: 'worry', eyes: 0.95, brow: -0.95, lookX: -0.6 } }); at(tub, 0.98, BAR, -3.24, 0, 0.82); const c = V(1.02, BAR + 0.3 + S1(age * 7) * 0.012, -3.12); at(cup, c.x, c.y, c.z, 0, 1, 0, 0.7); at(foam, c.x, c.y, c.z + 0.02); grab(dev, 'R', c.clone().add(V(-0.02, 0.14 + S1(age * 14) * 0.03, 0.1))); grab(dev, 'L', c.clone().add(V(0.17, 0.06, 0.03)));
    A.put(bhaiya, t, { x: 0.36, z: -4.12, yaw: 0.42, pose: { ...poseOf('stand', t), headX: 0.06, headY: 0.18 }, face: { mouth: 'flat', eyes: 0.8, brow: -0.25, lookX: 0.6 } }); grab(bhaiya, 'L', [0.6, BAR + 0.06, -3.68]); grab(bhaiya, 'R', [0.08, BAR + 0.06, -3.68]); M.at(t, V(0.24, BAR, -3.3), { s: 0.7, ry: 0.4, look: [0.8, 0.2], brow: -0.6, mouth: 'flat' });
    light(t, 1.05, 0.7, -3.3, 3.4, '#ffd09a', [0.1, 1.6, 2.6]); A.lamp([0.2, 2.8, -3], 5, '#ffc070', 7); A.cam(t, [lerp(0.96, 1.04, k), 1.72, lerp(0.65, 0.4, smooth(k))], [1.06, 1.47, -3.4], { fov: 43 }); return look(t, { exposure: 1.2 });
  });
  // 16. The bill: out of the machine, over his arms, over the table, down to a dog who brings the end back.
  const c16 = part('n10', 0.56), DG = V(0.42, 0, 0.42), PATH = new THREE.CatmullRomCurve3([[-0.42, BAR + 0.4, -3.24], [-0.42, 2.0, -3.2], [-0.38, 1.98, -2.92], [-0.2, 1.6, -2.4], [0.12, 1.4, -1.98], [0.5, 1.33, -1.9], [0.88, 1.36, -1.92], [1.02, 1.2, -1.6], [0.82, 1.07, -1.12], [0.35, 1.06, -0.86], [-0.18, 1.06, -0.62], [-0.5, 1.06, -0.3], [-0.58, 0.98, -0.02], [-0.6, 0.5, 0.14], [-0.52, 0.06, 0.38], [-0.3, 0.03, 0.72], [0.0, 0.03, 1.0], [0.26, 0.12, 1.1], [0.38, 0.45, 0.98], [0.4, 0.78, 0.84]].map((p) => V(...p)), false, 'centripetal');
  const roll = Array.from({ length: 171 }, (_, i) => { const u = i / 170, p = PATH.getPointAt(u), d = PATH.getTangentAt(u), n = V(0, 0.35 + 0.9 * Math.hypot(d.x, d.z), 0.75); return [p, d.cross(n).normalize()]; }), LEN = PATH.getLength();
  S(T('n10'), c16, (t, k) => {
    room(t, NIGHT, { tie: false, up: true, keep: false, tab: false }); at(tables[0], 0, 0, -0.62); dev.tie.set(TIED.loose); inPocket(true); long.lay(roll, LEN + t * 0.35); A.put(dev, t, { x: 0.5, z: -2.4, yaw: -0.05, pose: { ...poseOf('stand', t), headX: lerp(0.24, 0.05, k), headY: lerp(-0.3, 0.05, smooth(k)) }, face: { mouth: 'scream', eyes: 1.2, brow: -0.7, browY: 0.8, lookX: lerp(-0.6, 0, k), lookY: 0.6 } }); grab(dev, 'R', [0.13, 1.33, -1.98]); grab(dev, 'L', [0.88, 1.29, -1.94]); A.put(bhaiya, t, { x: -1.1, z: -4.15, yaw: 0.3, pose: poseOf('stand', t), face: 'flat' });
    M.at(t, V(-0.42, BAR, -3.26), { s: 0.8, ry: 0.05, look: [0.4, -0.4], mouth: 'o', brow: -0.5, browY: 0.8, sq: Math.abs(S1(t * 14)) * 0.02 }); dog.root.visible = true; dog.root.position.copy(DG); dog.root.rotation.y = -0.08; dog.tick(t, 0.02, -0.08); const q = smooth(inv(0.08, 0.72, k)); A.lit(V(0.1, 0.6, lerp(-2.6, -0.6, q)), 6, { face: [0.3, 1.9, 2.6], k: 4, color: '#ffd09a' }, t); A.lamp([0.1, 3.0, -1.6], 6, '#ffc070', 7);
    A.cam(t, [lerp(0.12, 0.0, q), lerp(2.0, 2.75, q), lerp(-0.1, 3.75, q)], [lerp(0.05, 0.02, q), lerp(1.62, 0.76, q), lerp(-2.8, -0.9, q)], { fov: lerp(44, 48, q) }); return look(t, { exposure: 1.2 });
  });
  // 17. The machine smokes. One more line.
  S(c16, T('b1'), (t, k) => {
    room(t, NIGHT, { tie: false, up: true, keep: false, tab: false }); dev.tie.set(TIED.loose); inPocket(true); const out = inv(0.3, 0.62, k), sh = k < 0.62 ? S1(t * 46) * 0.008 : 0; M.at(t, V(0.32 + sh, BAR, -3.12), { s: 0.95, ry: -0.05, bill: 'paid', rows: lerp(0.02, 1.08, out), curl: 0.12, open: k < 0.62 ? 0.4 : 1, brow: k < 0.62 ? 0.9 : -0.5, browY: k < 0.62 ? -0.4 : 0.9, mouth: k < 0.62 ? 'flat' : 'o', sq: k < 0.62 ? Math.abs(S1(t * 17)) * 0.03 : 0, look: [k > 0.66 ? -0.6 : 0, 0.3] }); smoke.at(V(0.45, BAR + 0.44, -3.2), t, { k: 1.3 - k * 0.5, rise: 0.95, size: 0.42, wide: 0.12 });
    A.put(dev, t, { x: -0.4, z: -2.66, yaw: 0.42, pose: { ...poseOf('stand', t), headX: 0.1, headY: 0.12, lean: 0.06 }, face: { mouth: k > 0.62 ? 'sip' : 'worry', eyes: k > 0.62 ? 1.2 : 0.95, brow: -0.8, browY: k > 0.62 ? 0.8 : 0.2, lookX: 0.75, lookY: 0.4 } }); grab(dev, 'L', [0.0, BAR + 0.07, -2.86]); light(t, 0, 0.7, -2.8, 3.3, '#ffd09a', [0.5, 1.5, 2.3]); A.lamp([0.2, 2.8, -3], 4, '#ffc070', 7);
    A.cam(t, [lerp(0.02, -0.04, k), 1.86, lerp(0.62, 0.3, smooth(k))], [-0.06, 1.52, -3.0], { fov: 43 }); return look(t, { exposure: 1.2 });
  });
  // 18. Dev cannot read it aloud. Bhaiya can. He keeps his eyes on the counter.
  S(T('b1'), T('d2'), (t, k, age) => {
    room(t, NIGHT, { tie: false, up: true, keep: false, tab: false }); const w = age < 2.9 ? S1(age * 2.6) : S1(2.9 * 2.6), up = smooth(inv(0.8, 0.95, k)); A.put(bhaiya, t, { x: 0.02, z: -4.1, pose: { ...poseOf('stand', t), lean: 0.1, headX: lerp(0.34, 0.02, up), headY: -0.08 + w * 0.03 }, face: { mouth: 'flat', eyes: lerp(0.5, 0.9, up), brow: -0.6, lookY: lerp(1.4, 0, up), lookX: -0.3 * (1 - up) + w * 0.1 } });
    at(rag, -0.22 + w * 0.12, BAR, -3.42, w * 0.2, 1); grab(bhaiya, 'R', [-0.22 + w * 0.12, BAR + 0.11, -3.47]); const p = V(0.29, 1.43, -3.55); at(read, p.x, p.y, p.z, -0.12, 1, -0.15, 0.03); grab(bhaiya, 'L', [p.x + 0.05, p.y - 0.2, p.z - 0.04]);
    light(t, 0, 0.8, -3.9, 3.1, '#ffce94', [0.5, 1.3, 2.2]); A.lamp([-0.1, 2.8, -3.2], 4, '#ffc070', 7); A.cam(t, [lerp(0.16, 0.05, k), lerp(1.74, 1.7, k), lerp(-0.95, -1.3, smooth(k))], [0.02, lerp(1.46, 1.5, k), -4.0], { fov: 40, loose: 0.005 }); return look(t, { exposure: 1.18 });
  });
  // 19. Who? There is nobody here.
  S(T('d2'), T('b2'), (t, k) => {
    room(t, NIGHT, { tie: false, up: true }); dev.tie.set(TIED.loose); inPocket(true); const low = smooth(inv(0.5, 0.72, k)); A.put(dev, t, { x: 0.35, z: -0.35, yaw: lerp(0, -0.35, low), pose: { ...poseOf('stand', t), lean: low * 1.05, headX: lerp(0, 0.1, low), headY: k < 0.5 ? (k < 0.25 ? -0.7 : 0.7) : 0, headZ: low * 0.3, hipL: low * 0.5, hipR: low * 0.5, kneeL: low * 0.9, kneeR: low * 0.9 }, face: { mouth: low ? 'flat' : 'worry', eyes: 1.1, brow: -0.6, browY: 0.5, lookX: k < 0.25 ? -0.6 : k < 0.5 ? 0.6 : 0 } }); M.at(t, V(0.35, BAR, -3.2), { s: 0.8, bill: 'paid', curl: 0.3, look: [0, -0.2] });
    A.lit(V(0.2, 0.6, 0), 6, { face: [0.4, 2.0, 2.6], k: 4.2, color: '#ffd09a' }, t); A.lamp([0, 3.0, -1.6], 7, '#ffc070', 9); A.cam(t, [lerp(0.55, 0.4, k), lerp(3.0, 2.9, k), lerp(5.4, 5.2, k)], [0.1, 1.25, -1.4], { fov: 56, loose: 0.006 }); return look(t, { exposure: 1.25 });
  });
  // 20. The tongs find the burn mark.
  const c20 = end('b2') - 0.1, c21 = lines.n11.at + 0.32;
  S(T('b2'), c20, (t, k) => {
    room(t, NIGHT, { tie: false, up: true, keep: false, tab: false }); dev.tie.set(TIED.right); inPocket(true); const tap = smooth(inv(0.02, 0.24, k)), seen = k > 0.3; A.put(dev, t, { x: 0.98, z: -2.35, yaw: -0.08, pose: { ...poseOf('stand', t), headX: seen ? 0.26 : 0, headY: seen ? 0 : -0.3 }, face: seen ? { mouth: 'sip', eyes: 0.95, brow: -0.7, browY: 0.6, lookY: 0.95 } : { mouth: 'flat', eyes: 1.05, brow: -0.6, lookX: -0.7 } }); const tip = chest(dev, 0.24, 0.27, -0.03); A.put(bhaiya, t, { x: 0.06, z: -2.62, yaw: 0.7, pose: { ...poseOf('stand', t) }, face: { mouth: 'smirk', eyes: 0.75, brow: -0.5, lookX: 0.5, lookY: 0.4 } });
    const g = grab(bhaiya, 'L', tip.clone().add(V(-0.6, -0.12, 0.1)).lerp(tip.clone().add(V(-0.5, 0.02, 0.16)), tap)); tongs.aim(g, tip.clone().add(V(-0.12 * (1 - tap), 0, 0)), 0.05, 0.5); light(t, 0.8, 0.8, -2.3, 3.3, '#ffd09a', [0.5, 1.3, 2.2]); A.lamp([0.2, 2.8, -3], 5, '#ffc070', 7); A.cam(t, [lerp(0.8, 0.86, k), 1.64, lerp(0.62, 0.34, smooth(k))], [0.82, lerp(1.32, 1.28, k), -2.3], { fov: 46, loose: 0.005 }); return look(t, { exposure: 1.18 });
  });
  // 21. The photo on the wall: the same tie, also tied wrong, and a wall of cups behind him.
  S(c20, c21, (t, k) => {
    room(t, DAWN, { tie: false, tab: false, side: false, keep: false }); A.put(old, t, { x: -0.5, z: -2.5, pose: { ...poseOf('stand', 1), headZ: 0.05 }, face: { mouth: 'grin', eyes: 0.95, brow: -0.2, browY: 0.3, blush: 0.4, lookX: 0 } }); grab(old, 'L', [-0.02, 1.36, -2.1]); at(cup, -0.12, 1.3, -2.12, 0, 1); at(wall, -0.5, BAR, -3.3); light(t, -0.5, 0.7, -2.4, 3.4, '#ffd8a0', [0.4, 1.5, 2.4]); A.cam(t, [-0.5, 1.66, lerp(1.1, 0.95, smooth(k))], [-0.5, 1.6, -2.5], { fov: 40, loose: 0.004 });
    frame.visible = true; frame.scale.setScalar(1); frame.quaternion.copy(A.camera.quaternion); A.camera.updateMatrixWorld(true); frame.position.copy(A.camera.localToWorld(V(0, 0.05, lerp(-1.16, -1.06, smooth(k))))); return look(t, { exposure: 1.06, sat: 0.62, tint: '#ffe9c8', vig: 0.7 });
  });
  // 22. Twelve closes. It opens again, to say bye.
  const c22 = lines.n11.at + 1.68;
  S(c21, c22, (t, k) => {
    const shut = 1 - outCubic(inv(0, 0.2, k)), peek = smooth(inv(0.44, 0.58, k)); hall(t, 0, { num: 12, open: shut * 1.1 + peek * 0.62 }); dev.tie.set(TIED.askew); inPocket(true); A.put(dev, t, { x: -0.3, z: 1.35, yaw: 0.08, pose: { ...poseOf('stand', t), headX: 0.08, headY: peek > 0.5 ? 0.3 : 0 }, face: { mouth: 'flat', eyes: peek > 0.5 ? 0.8 : 0.55, brow: peek > 0.5 ? 0.2 : -0.8, lookX: peek > 0.5 ? 0.9 : 0 } }); if (peek > 0.02) at(bye, lerp(0.95, 0.52, peek), 1.62, 0.2, -0.1, 1, 0, S1(t * 13) * 0.22);
    light(t, -0.2, 0.3, 1.0, 3.3, '#fff0e0', [0.3, 1.9, 2.6]); A.cam(t, [0, 1.62, lerp(5.3, 5.15, k)], [0, 1.6, 0], { fov: 44, loose: 0.006 }); return look(t);
  });
  // 23. Thirteen opens, and the light falls on the tie.
  S(c22, T('n12'), (t, k) => {
    const o = smooth(inv(0.06, 0.45, k)), glad = k > 0.55; hall(t, o, { num: 13, open: o * 1.35, light: 1 - o * 0.12 }); dev.tie.set(TIED.askew); inPocket(true); const back = smooth(inv(0.12, 0.3, k)) * (1 - smooth(inv(0.42, 0.56, k))); A.put(dev, t, { x: -0.08, z: 1.5, yaw: back * 1.7, pose: { ...poseOf('stand', t), headX: glad ? -0.08 : 0.06, headY: back * 0.5 }, face: glad ? { mouth: 'grin', eyes: 1.05, brow: -0.6, browY: 0.9, blush: 0.8 } : { mouth: 'worry', eyes: 0.8, brow: -0.8 } }); if (glad) { const c = chest(dev, 0.36, 0.3); grab(dev, 'R', c.clone().add(V(-0.03, 0, 0.02))); grab(dev, 'L', c.clone().add(V(0.05, -0.12, 0.02))); }
    A.lit(V(-0.1, 0.3, 1.1), 5, { face: [0.5, 1.7, 2.4], k: 3.1 - 0.4 * o, color: o > 0.5 ? '#ffd08a' : '#fff0e0' }, t); A.lamp([0.2, 2.2, 0.5], 4.5 * o, '#ffc060', 6); A.cam(t, [0, lerp(1.62, 1.6, k), lerp(5.15, 4.3, smooth(inv(0.3, 1, k)))], [lerp(0, -0.04, k), lerp(1.6, 1.56, k), 0.3], { fov: 44, loose: 0.006 }); return look(t, { exposure: 1.04 });
  });
  // 24. Next January: the same nail, the same tie, a new boy, the same mistake.
  S(T('n12'), T('n13'), (t, k) => {
    room(t, DAWN, { tie: false, keep: false, tab: false }); const u = lift(k), down = smooth(inv(0.3, 0.46, k)); A.put(fresh, t, { x: side(k), y: lerp(0.62, 0.46, down), z: -4.72, pose: { ...poseOf('sit', t, true), headX: u > 0.8 ? 0.2 : -0.3, headZ: S1(t * 1.4) * 0.03 }, face: u > 0.8 ? { mouth: k > 0.8 ? 'smirk' : 'worry', eyes: 0.95, brow: -0.7, lookY: k > 0.8 ? 0 : 0.9, lookX: k > 0.8 ? -0.5 : 0 } : { mouth: 'sip', eyes: 1.1, lookY: -0.8, browY: 0.5 }, seat: true });
    if (k < 0.38) pull(fresh, t, k); else { fresh.tie.set(TIED[k < 0.6 ? 'side' : 'askew']); const p = chest(fresh, 0.5, 0.3), w = S1(t * 14) * 0.025; if (k < 0.86) { grab(fresh, 'L', p.clone().add(V(0.12, w, 0))); grab(fresh, 'R', p.clone().add(V(-0.12, -w, 0))); } }
    if (u > 0.5) { A.put(bhaiya, t, { x: 0.18, z: -4.62, yaw: 0.75, pose: { ...poseOf('stand', t), headX: 0.12 }, face: { mouth: 'smirk', eyes: 0.75, brow: -0.2, lookX: 0.5, blush: 0.4 } }); const tip = chest(fresh, 0.44, 0.32, -0.04), hold = V(0.52, 1.42, -4.16), g = grab(bhaiya, 'L', hold); tongs.aim(g, V(0.62, 1.95, -4.1).lerp(tip, smooth(inv(0.84, 0.97, k))), 0.05 + Math.max(0, S1(t * 9)) * 0.12 * (k > 0.55 ? 1 : 0), 0.6); }
    light(t, 1.0, 0.6, -4.5, lerp(2.2, 3.5, u), '#ffd8a4', [0.2, 1.6, 2.5]); tilt(t, k); return look(t, { exposure: 1.1 });
  });
  // 25. One chai. The machine looks at him for a long time.
  S(T('n13'), T('n14'), (t, k) => {
    room(t, DAWN, { tie: false }); fresh.tie.set(TIED.askew); const dip = smooth(inv(0.42, 0.6, k)) * (1 - smooth(inv(0.78, 0.94, k))), wake = smooth(inv(0.02, 0.14, k)); sit(fresh, t, -0.36, { headX: 0.18, headY: 0.1 }, { mouth: 'worry', eyes: 0.75, brow: -0.8, lookY: 0.8, lookX: 0.3 }, { yaw: 0.12 }); grab(fresh, 'L', [-0.16, TOP + 0.06, 1.12]); grab(fresh, 'R', [-0.6, TOP + 0.06, 1.12]); const q = dunk(t, fresh, 0, 0.16 * (1 - dip), k); steam.at(V(0.02, TOP + 0.22, 1.62), t);
    M.at(t, V(0.35, TOP, 1.4), { s: 0.84, ry: -0.12, open: lerp(0.1, 1, wake), look: [k < 0.42 ? -0.75 : -0.6, k < 0.42 ? 0.35 : -0.9 * dip], brow: -0.7 * wake, browY: 0.6 * wake, mouth: k > 0.8 ? 'smile' : 'flat', R: k > 0.2 ? q.hand : null }); if (k <= 0.2) wet.visible = false; light(t, 0, 0.5, 1.2, 3.3, '#ffd49a'); A.cam(t, [lerp(0.02, -0.02, k), lerp(1.7, 1.66, k), lerp(4.3, 4.0, smooth(k))], [0.0, 1.3, 1.3], { fov: 42, loose: 0.005 }); return look(t, { exposure: 1.1 });
  });
  // 26. A new line in a new hand. Outside the window somebody is in a hurry.
  const OX = 3.02, OZ = -3.35;
  S(T('n14'), LAST + 1, (t, k, age) => {
    room(t, DAWN, { tie: false, side: false, keep: false, tab: false }); at(tables[0], OX, 0, OZ - 0.05); const full = LAST - T('n14'), out = lerp(0.1, 1, smooth(inv(0.0, 2.3, age))), away = inv(2.7, full + 0.2, age), walk = away > 0, dx = lerp(3.38, 3.98, away), dz = lerp(-6.75, -8.5, away); M.at(t, V(OX - 0.25, TOP, OZ), { s: 0.8, ry: 0.06, bill: 'last', out, curl: 0.2, look: [age < 2.6 ? 0.2 : 0.8, age < 2.6 ? 0.5 : 0.6], happy: age > 3.6, browY: 0.8, brow: -0.3, R: V(OX - 0.52, TOP + 0.1, OZ + 0.3), L: V(OX + 0.1, TOP + 0.12, OZ + 0.32) });
    const sy = TOP + 0.015; at(dish, OX + 0.19, TOP, OZ + 0.26, 0, 0.62); at(samosas[0], OX + 0.19, sy, OZ + 0.26, 0, 1.02); at(bowtie, OX + 0.19, sy + 0.165, OZ + 0.43, 0, 1.7, -0.42); at(cup, OX - 0.02, TOP, OZ + 0.44, 0, 0.8); steam.at(V(OX - 0.02, TOP + 0.17, OZ + 0.42), t, { k: 0.8, rise: 0.26, size: 0.1 });
    const back = age < 2.5; A.put(dev2, t, { x: dx, z: dz, y: 0.2, yaw: back ? -0.12 : lerp(-0.12, 2.0, smooth(inv(2.5, 2.9, age))), pose: walk ? { ...A.walkPose(t, { hands: { armL: [0.1, 0.12], elbowL: 0.4, armR: [0.1, 0.12], elbowR: 0.4 } }), headY: -1.15 } : { ...poseOf('stand', t), headY: -0.12 }, face: { mouth: 'grin', eyes: 0.95, brow: -0.3, browY: 0.6, blush: 0.7, lookX: -0.3 } }); if (back) grab(dev2, 'L', [dx + 0.36, 2.2 + S1(t * 8) * 0.04, -6.35]);
    const come = smooth(inv(3.1, 4.1, age)); if (come > 0) { const p = V(OX + 0.66, TOP - 0.1, OZ + 1.15).lerp(V(OX + 0.35, TOP + 0.14, OZ + 0.36), come); at(taker, p.x, p.y, p.z, 0.2, 0.95, -0.95, 0.55); }
    A.lit(V(OX, 0.7, OZ), 6, { face: [-0.3, 1.7, 2.6], k: 1.9, color: '#ffd6a2' }, t); A.lamp([3.7, 2.6, -5.75], 3.6, '#ffe8cc', 4); A.cam(t, [lerp(OX + 0.02, OX - 0.02, k), lerp(1.74, 1.7, k), lerp(-0.78, -1.02, smooth(k))], [OX, lerp(1.4, 1.42, k), OZ], { fov: 40, loose: 0.005 }); return look(t, { exposure: 1.1 });
  });
  return A.reel();
}
