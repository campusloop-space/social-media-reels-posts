// ST35. In this college one person does the group project and the other three fall asleep. It works like a light switch, and the switch is a key on a laptop.
// Every cut hangs on a spoken line: T('n4') is when line n4 starts (see engine/clock.py). A finger touches a key; two frames later three foreheads are on the table.
import { stage, THREE, V, clamp, lerp, inv, ss, smooth, outCubic, outBack, poseOf, mix } from '/aura.js';
import * as P from './props.js';

const PI = Math.PI, H = PI / 2, Sn = Math.sin, Cs = Math.cos, { TOP, SEAT, frac, reach } = P, F = 1 / 30;
const NIGHT = { top: '#081038', mid: '#1c2c78', low: '#3a4aa0', stars: 1, fog: '#3a2450', fogD: 0.004, hemi: '#ffcfb0', ground: '#6a3a58', hemiK: 0.24, key: '#ffc890', keyK: 0.4, rim: '#ff9a6a', rimK: 0.6, warm: '#ff9a5a', warmK: 0.22 };
const BLUE = { ...NIGHT, hemi: '#a8c0ff', ground: '#4a4a86', hemiK: 0.62, key: '#a8c4ff', keyK: 0.75, rim: '#9ac0ff', rimK: 0.9, warm: '#8aa0ff', warmK: 0.3 };
const GOLD = { ...NIGHT, fog: '#ffce9a', hemi: '#ffe8cc', ground: '#a8685a', hemiK: 0.78, key: '#ffd08a', keyK: 1.5, rim: '#ffc070', rimK: 1.3, warm: '#ffb070', warmK: 0.6 };
const DAY = { top: '#4f9fee', mid: '#aed8f6', low: '#fff2d0', stars: 0, fog: '#ffe6c8', fogD: 0.003, hemi: '#fff2e0', ground: '#a87a5a', hemiK: 0.74, key: '#ffeccc', keyK: 1.25, rim: '#ffd8a0', rimK: 0.7, warm: '#ffb878', warmK: 0.5 };
const mixPal = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, typeof a[n] === 'number' ? lerp(a[n], b[n], k) : '#' + new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), k).getHexString()]));

export async function build(ctx) {
  const A = stage(ctx, { place: 'sky', palette: NIGHT }), { scene, camera } = A, lines = Object.fromEntries(ctx.script.lines.map((l) => [l.id, l])), T = (id) => Math.max(0, lines[id].at - 0.12), end = (id) => lines[id].at + lines[id].secs, part = (id, k) => lerp(T(id), end(id), k), cue = (s) => ctx.script.captions.find((c) => c.text.startsWith(s)).at, LAST = ctx.script.duration;
  scene.children.forEach((o) => { if (o.isInstancedMesh) o.visible = false; }); A.L.pulse.decay = 1.3;
  const mine = [], own = (o) => { A.own(o); mine.push(o.root || o.g || o); return o; }, who = (w) => { mine.push(w.root); return w; };
  const SCR = new THREE.PointLight('#bcdcff', 0, 3.6, 1.5); scene.add(SCR); // the light of the laptop that really falls on faces
  // ---- places, people, things ----
  const ROOM = own(new P.NightRoom(scene)), LAMP = own(P.lamp()), LAP = own(new P.Laptop()), BAG = own(new P.SamosaBag()), CUPS = ['#ff7a4a', '#ffd23a', '#4fb0e8', '#ff8fb0', '#6ac46a', '#fff0d8', '#e2443c'].map((c) => own(P.cup(c))), PENS = own(P.penStand()), BOTTLE = own(P.bottle()), SPECS = own(P.specs()), SPOON = own(P.spoon()), FOLD = own(P.foldedBlanket()), BOOK = own(P.textbook()), NOTES = ['#ffd23a', '#ff8fb0', '#8fe0d0'].map((c) => own(P.spiralBook(c))), PUFF = own(new P.Puff(30));
  const priya = who(P.priyaActor(A)), dev = who(P.devActor(A)), tee = who(P.devActor(A, 'dev', true)), curl = who(P.curlyActor(A)), pink = who(P.pinkActor(A)), all = [priya, dev, tee, curl, pink];
  P.shawl(priya, P.blanketTex(), { edge: '#fff0d8', low: 0.06, open: 0.52 });

  P.jacket(priya); const lead = who(P.leaderActor(A)), prof = who(P.profActor(A)), day = [pink, dev, curl, priya];
  const SPAR = own(new P.Sparrow()), FALL = own(new P.Falling(120)), LAWN = own(P.lawn(scene)), CLASS = own(P.firstClass(scene)), FILE = own(new P.ReportFile()), PENCIL = own(P.pencilOf()), BIG = own(new P.Laptop());
  const renderer = ctx.renderer, RT = renderer ? new THREE.WebGLRenderTarget(1450, 1000, { type: THREE.HalfFloatType, samples: 4 }) : null, BOARD = own(new P.PhotoBoard(RT)); BOARD.root.position.set(0, 2, 40);
  const ZZ = [0, 1, 2].map(() => own(P.word('z', 0.3, 0.3, { size: 0.9 }))), HOPE = own(P.halo('#8fe0ff', 0.7)), RECIPE = own(P.word('RECIPE?', 0.86, 0.3, { bg: '#fffaf0', fg: '#d8301e', size: 0.6 })), ELEVEN = own(P.word('11?', 0.5, 0.34, { bg: '#ffd23a', fg: '#8a1430', size: 0.74 }));

  // ---- how things are placed, lit and held ----
  const Sh = (a, b, fn) => A.shot(a, b, (t, k) => fn(t, k, t - a)), look = (t, o = {}) => A.look(t, { exposure: 1.06, bloom: 0.42, vig: 0.44, dark: ss(LAST - 0.45, LAST - 0.03, t), ...o }), go = (k, a, b) => smooth(inv(a, b, k));
  const at = (o, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(s); o.updateMatrixWorld(true); return o; };
  const light = (t, x, y, z, { size = 4, face = [0.3, 1.0, 2.6], k = 2.4, color = '#ffe0bc', ...o } = {}) => A.lit(V(x, y, z), size, { face, k, color, ...o }, t);
  const be = (w, t, x, z, yaw, pose, face, o = {}) => A.put(w, t, { x, z, yaw, pose: typeof pose === 'string' ? poseOf(pose, t) : { ...poseOf(pose.base || 'stand', t), ...pose }, face: { blush: 0, ...face }, ...o });
  const headAt = (w, x = 0, y = 0.29, z = 0) => { w.root.updateMatrixWorld(true); return w.head.localToWorld(V(x, y, z)); };
  // The switch. downs and ups are the moments a key is touched and let go. fallen: 0 sits, 1 forehead on the table, two frames after the touch.
  const swing = (t, downs, ups) => { const d = Math.max(-9, ...downs.filter((x) => x <= t + 1e-4)), u = Math.max(-9, ...ups.filter((x) => x <= t + 1e-4)); return d > u ? { on: true, age: t - d } : { on: false, age: t - u }; };
  const KNOCK = 2 * F, fallen = ({ on, age }, late = 0) => { const a = age - late; if (on) return a >= KNOCK - 1e-3 ? 1 - 0.13 * Math.abs(Sn((a - KNOCK) * 19)) * Math.exp(-(a - KNOCK) * 11) : a < 0 ? 0 : 0.36 + 0.4 * (a / KNOCK) * 1.6; const r = clamp((a + F) / 0.16); return 1 - outBack(r); };
  const shake = (s, i = 0) => { const a = s.on ? s.age - KNOCK : -1; return a < 0 || a > 0.8 ? 0 : (0.6 + 0.6 * frac(i * 0.618)) * Math.abs(Sn(a * 15)) * Math.exp(-a * 7); };
  const seat = (w, t, name, pose, face, { dx = 0, dz = 0, dyaw = 0, at: p = SEAT[name] } = {}) => { const [x, z, yaw] = p; A.put(w, t, { x: x + dx, z: z + dz, yaw: yaw + dyaw, pose: { ...poseOf('sit', t, true), ...pose }, face: { blush: 0, ...face } }); w.seatAt = [x + dx, z + dz, yaw + dyaw]; };
  const ahead = (w, f, side, y) => { const [x, z, a] = w.seatAt; return V(x + Sn(a) * f + Cs(a) * side, y, z + Cs(a) * f - Sn(a) * side); }; // f in front of a seat, side to its left hand
  // One of the three. q: how far he has fallen; roll: the sleeping head turns its cheek to the notebook.
  const three = (w, t, name, q, { roll = 0, awake = {}, face, o = {}, hands = true } = {}) => {
    const up = { lean: -0.04, headX: -0.04, headY: 0, ...awake }, e = clamp(q), over = q - e; seat(w, t, name, { ...up, lean: lerp(up.lean, 0.515, e) + over * 0.5, headX: lerp(up.headX, 0.93, e), headY: lerp(up.headY, roll, e), headZ: lerp(up.headZ || 0, 0, e) }, face || (e > 0.3 ? { mouth: roll ? 'sip' : 'flat', eyes: 0.06, brow: -0.1 } : { mouth: 'sip', eyes: 1.2, browY: 0.7 }), o);
    if (hands) for (const [k, s] of [['L', 1], ['R', -1]]) reach(w, k, ahead(w, lerp(0.42, 0.62, e), s * lerp(0.3, 0.42, e), TOP + 0.09 + 0.1 * Math.max(0, -over)), { out: 0.7 }); return w;
  };
  const table = (t, s = { on: true, age: 9 }, { lap = {}, bag = {}, cups = 7, cupZ = 0.56, pens = true, bottle = true, books = [1, 1, 1], book = true, gone = [], calm = 1 } = {}) => {
    const j = (i) => 0.09 * calm * shake(s, i), r = (i) => 0.5 * calm * shake(s, i + 3) * (i % 2 ? 1 : -1); const L = { x: 0.38, z: -0.02, ry: 0.0, tilt: 1.12, ...lap }; LAP.at(L.x, TOP + 0.25 * j(2), L.z, L.ry, L);
    const b = { x: -0.06, y: 0, z: -0.42, ry: 0.12, ...bag }; if (!gone.includes('bag')) BAG.at(V(b.x, TOP + b.y + 0.6 * j(4), b.z), { ...b, rz: (b.rz || 0) + 0.3 * r(4) });
    for (let i = 0; i < cups; i++) at(CUPS[i], -0.54 + i * 0.18, TOP + j(i), cupZ + 0.02 * Sn(i * 2.3), 0.5 + i * 0.9, 0.86, 0, 0.4 * r(i)); if (pens) at(PENS, 0.9, TOP + 0.7 * j(5), -0.2, 0.2, 1, 0, 0.3 * r(5)); if (bottle) at(BOTTLE, -0.92, TOP + 0.5 * j(6), -0.42, 0.3, 1, 0, 0.2 * r(6)); if (book) at(BOOK, 0.92, TOP + 0.05, -0.5, 0.2, 0.8, -H, 0);
    [['dev', -0.5, -0.36, 0], ['pink', -0.68, 0.36, 0.86], ['curl', 0.68, 0.36, -0.86]].forEach(([, x, z, ry], i) => { if (books[i]) at(NOTES[i], x, TOP + 0.4 * j(i + 1), z, ry, 0.94); });
  };
  const room = (t, o = {}, pal = NIGHT) => { A.paint(pal); ROOM.at(t, o); }, hang = (s, k = 1, amp = 1) => { const a = s.on ? s.age - KNOCK : 2, w = a < 0 ? 0 : 0.055 * amp * Math.exp(-a * 1.1) * Sn(a * 5.4); const p = LAMP.at([w * 0.5, w], k); LAMP.position.set(0, 4.25, -0.12); A.lamp(LAMP.at([w * 0.5, w], k), 3.9 * k, '#ffb868', 8); return p; };
  LAMP.position.set(0, 4.25, -0.12);
  const glare = (k = 1.6) => { SCR.position.copy(LAP.face(-0.3)).add(V(0, 0.2, 0)); SCR.intensity = k * 0.42; };
  const QF = new THREE.Quaternion(), point = (w, k, tip, dir = V(0, -0.86, 0.5), o = {}) => { const s = k === 'L' ? 1 : -1, y = dir.clone().normalize().negate(), z = V(0, 1, 0).addScaledVector(y, -y.y).normalize(); QF.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); const org = tip.clone().sub(V(-s * 0.03, -0.225, 0.03).applyQuaternion(QF)); reach(w, k, org, { out: 0.4, palm: 0, back: -1.0, ...o }); const h = w.hand[k]; h.quaternion.copy(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(QF)); w.root.updateMatrixWorld(true); };
  // Priya's one finger. press: 1 on the key
  const finger = (key, press, { hold = 0 } = {}) => { priya.hands(null, 'one'); point(priya, 'R', LAP.key(key, 0.015 + 0.13 * (1 - press) + hold)); }, rests = (w, k, f, s, y = TOP + 0.08) => reach(w, k, ahead(w, f, s, y), { out: 0.7 });
  const KEY = 41, S_KEY = 41, taps = (t, r = 3.2) => Math.max(0, Sn(t * r * PI * 2)) ** 0.6; // she types with one finger, on and on
  A.each = () => { all.forEach((w) => { w.root.rotation.order = 'XYZ'; w.hands(); w.iron(0); w.print.visible = false; if (w.moons) w.moons.visible = false; if (w.shawl) w.shawl.visible = false; if (w.jacket) w.jacket.visible = false; if (w.five) for (const k of ['L', 'R']) w.hand[k].rotation.set(0, 0, 0); if (w.logo) w.logo.visible = true; }); priya.moons.visible = priya.head.visible = dev.head.visible = true; lead.root.rotation.order = 'XYZ'; lead.season(0); lead.nest.visible = false; priya.o.glasses = true; SCR.intensity = 0; scene.environmentIntensity = 0.24; };
  // A head that lies: which way its top and its face point, in the world. q blends from the pose.
  const M4 = new THREE.Matrix4(), setHead = (w, up, f, q = 1) => { w.root.updateMatrixWorld(true); const z = f.clone().normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(), want = new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(y.clone().cross(z), y, z)); w.head.quaternion.slerp(w.torso.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(want), q); w.root.updateMatrixWorld(true); };
  // Priya goes to sleep: her left cheek on the folded blanket, her face to the room. q: 0 sits, 1 lies.
  const PIL = V(0.8, TOP, -0.4), rest = (t, q, face, o = {}) => { const e = clamp(q), br = 0.012 * Sn(t * 1.7) * e; seat(priya, t, 'priya', { lean: lerp(0.08, 0.5, e) + br, headX: lerp(0.06, 0.3, e), ...o.pose }, face, { dyaw: 0.92 * e, dz: 0.2 * e, dx: -0.04 * e }); setHead(priya, V(0.78, 0.2, 0.55), V(-0.52, 0.16, 0.84), smooth(e)); if (o.hands !== false) { reach(priya, 'R', V(lerp(0.2, 0.42, e), TOP + 0.08, lerp(-0.4, -0.28, e)), { out: 0.6 }); reach(priya, 'L', V(lerp(0.72, 0.86, e), TOP + lerp(0.08, 0.1, e), lerp(-0.42, -0.08, e)), { out: 0.6 }); } };
  const pillow = () => at(FOLD, PIL.x, PIL.y, PIL.z, -0.5, 1), near = (w, k, x, y, z, o) => reach(w, k, V(x, y, z), o);
  // The camera straight before a screen: d metres away, moved by dx and dy
  const onScreen = (t, d, { dx = 0, dy = 0, fov = 40, lx = 0, ly = 0, roll = 0, hits = [], amp = 0.02 } = {}) => { const e = LAP.lid.localToWorld(V(dx, 0.21 + dy, -d)), l = LAP.lid.localToWorld(V(lx, 0.21 + ly, 0)); A.cam(t, e.toArray(), l, { fov, roll, hits, amp }); };
  const thumb = (w, k, p, o = {}) => { reach(w, k, p, { out: 1.2, back: 0.1, ...o }); const h = w.hand[k], m = h.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); h.quaternion.copy(m.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(PI - 0.15 + (o.down || 0), 0, o.tip || 0)))); w.root.updateMatrixWorld(true); };
  const glassesOn = (w, q = 1) => { w.root.updateMatrixWorld(true); SPECS.visible = true; SPECS.position.copy(w.head.localToWorld(V(0, 0.284, 0.272))); SPECS.quaternion.copy(w.head.getWorldQuaternion(new THREE.Quaternion())); SPECS.scale.setScalar(1); SPECS.updateMatrixWorld(true); };
  const snore = (t, p, k = 1, s = 1) => ZZ.forEach((o, i) => { const q = frac(t * 0.42 + i / 3); if (k <= 0) return; at(o, p.x + 0.16 * Sn(q * 5 + i) + 0.2 * q, p.y + 0.62 * q, p.z, 0, s * k * (0.45 + 0.7 * q) * Math.sin(Math.min(1, q * 1.1) * PI) ** 0.4, 0, 0.3 * Sn(q * 6)); o.lookAt(camera.position); });
  const film = (rt, aspect, set) => { const keep = camera.aspect; set(); if (renderer && rt) { camera.aspect = aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); camera.aspect = keep; camera.updateProjectionMatrix(); } mine.forEach((o) => { o.visible = false; }); A.each(0); }, once = new Set();
  const OUTL = { at: [-1.2, 0.1, 0.34] }, OUTR = { at: [1.32, 0.12, -0.34] };
  const AWAY = { at: [1.5, 0.25, -0.8] };
  const zz = { eyes: 0.06, mouth: 'sip', brow: -0.1 };

  // 1a. The rule, before anybody explains it: a finger touches a key, three foreheads hit the table; the hands go up, three people sit there with flat hair.
  const UP1 = 0.8, DOWN2 = 1.66, BUMPS = [V(-0.5, TOP + 0.08, -0.36), V(-0.66, TOP + 0.08, 0.36), V(0.66, TOP + 0.08, 0.36)];
  const iron3 = (print = true) => [dev, pink, curl].forEach((w, i) => { w.iron([1, 1, -1][i]); w.print.visible = print; }), inBag = (hop = 0) => reach(dev, 'L', V(-0.09, TOP + 0.24 + 0.05 * hop, -0.45), { out: 0.6 });
  Sh(0, DOWN2, (t, k) => {
    const s = swing(t, [0], [UP1]), q = fallen(s), hop = shake(s), lift = go(t, UP1 - 0.03, UP1 + 0.12), p = t > 0.3 ? taps(t) : 0; room(t, {}); table(t, s, { lap: { screen: ['doc'], hot: KEY, press: s.on ? 1 - 0.8 * p : 0 } }); hang(s); glare(1.5);
    const aw = (h) => ({ awake: { headY: h, headX: -0.08 }, roll: 0 }); three(dev, t, 'dev', q, aw(0.3)); three(pink, t, 'pink', q, aw(-0.5)); three(curl, t, 'curl', q, aw(0.5)); if (t > 0.4) iron3(); inBag(hop);
    seat(priya, t, 'priya', { lean: 0.14, headX: 0.02 - 0.05 * lift }, { mouth: 'flat', eyes: 0.72, lookY: lift > 0.5 ? 0 : 0.6 }); finger(KEY, s.on ? 1 - 0.7 * p : 0, { hold: 0.5 * lift }); if (lift > 0) near(priya, 'L', 0.8, TOP + 0.1 + 0.6 * lift, -0.42, { out: 0.7 }); else rests(priya, 'L', 0.5, 0.36);
    PUFF.at(s.on ? s.age - KNOCK : -1, BUMPS); light(t, 0, 1.2, -0.2, { size: 3.4, face: [0.2, 1.3, 3.2], k: 2.6 }); A.cam(t, [lerp(0.05, 0.02, k), lerp(3.5, 3.4, k), lerp(5.05, 4.9, k)], [0.0, 1.32, -0.3], { fov: 48, hits: [KNOCK], amp: 0.12, d: 0.35, loose: 0.006 }); return look(t);
  });
  // 1b. Straight from above: her finger, the page, and three heads that go down round it.
  const c1 = part('n1', 0.6);
  Sh(DOWN2, c1, (t, k) => {
    const s = swing(t, [DOWN2], [0]), q = fallen(s), r = go(t, DOWN2 + 0.45, DOWN2 + 0.95), p = s.age > 0.3 ? taps(t) : 0; room(t, { front: true }); table(t, s, { lap: { screen: ['doc'], hot: KEY, press: 1 - 0.8 * p, tilt: 0.5, lum: 0.8 }, cupZ: 0.56 }); hang(s); LAMP.visible = false; glare(1.0);
    three(dev, t, 'dev', q, { roll: 0.7 * r }); three(pink, t, 'pink', q, { roll: 0.8 * r }); three(curl, t, 'curl', q, { roll: -0.8 * r }); iron3(); inBag(shake(s));
    seat(priya, t, 'priya', { lean: 0.06, headX: 0.1 }, zz); finger(KEY, 1 - 0.7 * p); rests(priya, 'L', 0.56, 0.34); PUFF.at(s.age - KNOCK, BUMPS);
    light(t, 0, 1.0, 0, { size: 3, face: [0.2, 1.5, -0.6], k: 2.2 }); const e = smooth(k); A.cam(t, [0.04, lerp(3.62, 3.44, e), lerp(-0.66, -0.64, e)], [0.04, 0.86, 0.02], { fov: 58, hits: [DOWN2 + KNOCK], amp: 0.06, d: 0.3 }); return look(t);
  });
  // 1c. She types on, eyes on the screen; round her the three of them breathe.
  Sh(c1, T('n2'), (t, k) => {
    const s = { on: true, age: 9 }, p = taps(t), br = 0.02 * Sn(t * 2.2); room(t, {}); table(t, s, { lap: { screen: ['doc'], hot: KEY, press: 1 - 0.8 * p } }); hang(s); glare(2.4);
    three(dev, t, 'dev', 1 - Math.abs(br), { roll: 0.7 }); three(pink, t, 'pink', 1 - Math.abs(br), { roll: -1.15 }); three(curl, t, 'curl', 1 - Math.abs(br), { roll: 1.15, o: { at: [1.4, 0.12, -0.8] } }); iron3(); inBag();
    seat(priya, t, 'priya', { lean: 0.14, headX: 0.04, headZ: 0.03 * Sn(t * 1.4) }, { mouth: 'flat', eyes: 0.66, lookY: 0.6, lookX: 0.4 * Sn(t * 3) }); finger(KEY, 1 - 0.7 * p); rests(priya, 'L', 0.5, 0.36); snore(t, V(-0.42, 1.5, 0.1), 1, 0.7);
    light(t, 0.3, 1.2, -0.7, { size: 3, face: [0.4, 0.8, 2.4], k: 2.2 }); const e = smooth(k); A.cam(t, [lerp(0.12, 0.3, e), lerp(2.45, 2.0, e), lerp(3.5, 2.45, e)], [lerp(0.08, 0.3, e), lerp(1.18, 1.3, e), -0.8], { fov: 45 }); return look(t);
  });

  // 2. All four in one line. Hands up: three awake. One key: three down. She has stopped finding it interesting.
  const u2 = lines.n2.at + 0.1, d2 = u2 + 0.92, u3 = d2 + 0.4;
  Sh(T('n2'), T('d1'), (t) => {
    const s = swing(t, [T('n2') - 1, d2], [u2, u3]), q = fallen(s), lift = s.on ? 1 - go(s.age, -0.2, 0) : go(s.age, -0.03, 0.12), P4 = { pink: [-1.04, 0.14, 0.62], curl: [1.04, 0.14, -0.62] }; room(t, {}); table(t, s, { lap: { screen: ['doc'], hot: KEY, press: s.on ? 1 : 0 }, books: [1, 0, 0] }); hang(s); glare(1.6);
    const wide = { mouth: 'sip', eyes: 1.2, browY: 0.8, lookX: s.age > 0.45 ? 0.6 * Math.sign(Sn(t * 7)) : 0 }; [[dev, 'dev', 0.05], [pink, 'pink', -0.4], [curl, 'curl', 0.4]].forEach(([w, n, h]) => three(w, t, n, q, { awake: { headY: h, headX: -0.06, headZ: 0.05 * w.side * clamp(s.age * 3) }, roll: 0, face: s.on ? { ...zz, mouth: 'flat' } : wide, o: P4[n] ? { at: P4[n] } : {} })); iron3(); inBag(shake(s));
    seat(priya, t, 'priya', { lean: 0.06, headX: 0.02 }, { mouth: 'flat', eyes: 0.5, lookY: s.on ? 0.5 : 0 }); finger(KEY, s.on ? 1 : 0, { hold: 0.42 * (s.on ? 0 : 1) * lift }); if (!s.on) near(priya, 'L', 0.84, TOP + 0.1 + 0.52 * lift, -0.42, { out: 0.7 }); else rests(priya, 'L', 0.5, 0.36);
    PUFF.at(s.on && t > d2 ? s.age - KNOCK : -1, BUMPS); light(t, 0, 1.2, -0.2, { size: 3.4, face: [0.2, 0.9, 3.2], k: 2.8 }); A.cam(t, [0, 2.36, 4.3], [0, 1.24, -0.3], { fov: 51, hits: [d2 + KNOCK], amp: 0.05, d: 0.25, loose: 0 }); return look(t);
  });

  // 3. Dev is proud. The laptop knows who wrote what.
  Sh(T('d1'), T('n3'), (t, k) => {
    const s = { on: false, age: 2 }, u = outBack(inv(-0.1, 0.3, t - T('d1'))); room(t, {}); table(t, s, { lap: { x: 0.42, z: -0.32, ry: PI - 0.22, tilt: 0.16, screen: ['p61'], hot: KEY, lum: 0.8 }, bag: { x: -0.94, z: -0.3 }, bottle: false, pens: false }); hang(s);
    seat(dev, t, 'dev', { lean: 0.22 + 0.02 * Sn(t * 9), headX: -0.18, headY: 0.12, headZ: -0.08 + 0.03 * Sn(t * 6) }, { mouth: 'grin', eyes: 1.0, browY: 0.7, brow: -0.1 }, { dx: 0.1 }); dev.hands('one', 'one'); dev.iron(1); dev.print.visible = true; for (const [w, a] of [['L', 0.36], ['R', -0.36]]) thumb(dev, w, ahead(dev, 0.56, a, lerp(0.95, 1.24, u) + 0.02 * Sn(t * 9)));
    seat(priya, t, 'priya', { headX: 0.02, headY: -0.3, headZ: 0.06 }, { mouth: 'flat', eyes: 0.42, lookX: -0.7 }, { dx: 0.12, dz: -0.24 }); rests(priya, 'L', 0.46, 0.3); rests(priya, 'R', 0.46, -0.2);
    light(t, -0.2, 1.4, -0.5, { size: 2.6, face: [-0.2, 0.6, 2.2], k: 2.4 }); A.cam(t, [lerp(0.1, 0.12, k), lerp(1.66, 1.62, k), lerp(2.66, 2.5, k)], [0.14, 1.26, -0.6], { fov: 46 }); return look(t);
  });

  // 4a. The leader sleeps standing. Leaves, a scarf, a kite string: the seasons change, he does not. A sparrow has moved in.
  const n3 = T('n3'), sea = [0, 0.56, 1.06, 1.56].map((x) => n3 + x), roll = part('n3', 0.68), LX = -2.3, LZ = -0.8;
  const lawnOf = (t, i) => { const p = LAWN.at('day'); A.paint(i === 1 ? { ...p, top: '#6aa0e0', mid: '#ffd8a0', low: '#ffb870', fog: '#ffd0a0', key: '#ffc070', hemi: '#ffe2c0' } : i === 2 ? { ...p, top: '#9ab4d8', mid: '#dfe8f4', low: '#fff0e0', fog: '#e6eef8', fogD: 0.03, key: '#dfe8ff', hemi: '#e6eeff' } : p); };
  Sh(n3, roll, (t, k) => {
    const i = t < sea[1] ? 0 : t < sea[2] ? 1 : t < sea[3] ? 2 : 3, a = t - sea[i]; lawnOf(t, i); lead.season(i); lead.nest.visible = i > 0; lead.nest.children[1].visible = i > 1;
    be(lead, t, LX, LZ, 0, { armL: [0.05, 0.1, 0], armR: [0.05, 0.1, 0], lean: 0.06, headX: 0.12 + 0.03 * Sn(t * 2), headZ: 0.12, hipTwist: 0, roll: 0.03 * Sn(t * 1.6) }, zz); if (i > 0) { const h = headAt(lead, 0.02, 0.72, 0.02); SPAR.at(t, h, { s: 1.25, yaw: 0.5 * Sn(i * 2), look: 0.6 * Sn(t * 5), wing: i === 1 ? Math.max(0, 1 - a * 3) : 0 }); }
    if (i === 1) FALL.at(1.2 + a, V(LX, 3.2, LZ - 0.4), { out: 2.0, pop: 0.4, s: 0.2, n: 110 }); const hh = headAt(lead, 0.3, 0.5, 0.2); light(t, LX, 1.2, LZ, { size: 3.6, face: [0.6, 0.9, 2.6], k: 2.2 }); A.cam(t, [LX, 1.62, LZ + 3.9], [LX + 0.02, 1.36, LZ], { fov: 44, loose: 0 }); snore(t, hh.add(V(-0.95, -0.1, 0)), 1, 0.8); return look(t, { exposure: 0.96, bloom: 0.3 });
  });
  // 4b. Two of his group carry him like a carpet. Then somewhere somebody types.
  Sh(roll, T('n4'), (t, k, a) => {
    const drop = roll + 0.72, q = t < drop ? 0 : clamp((t - drop) / 0.2) ** 2, b = t > drop + 0.2 ? 0.07 * Math.abs(Sn((t - drop - 0.2) * 16)) * Math.exp(-(t - drop - 0.2) * 8) : 0; lawnOf(t, 3); const x = LX - 0.35 + Math.min(a, 0.74) * 0.95, step = Math.min(t, drop) * 1.5, up = { armL: [2.75, 0.25, 0], armR: [2.75, 0.25, 0], elbowL: 0.35, elbowR: 0.35 };
    [[pink, -0.66, 0], [curl, 0.66, 0.4]].forEach(([w, dx, ph]) => { w.root.rotation.order = 'YXZ'; const walk = A.walkPose(step + ph, { hands: up }); A.put(w, t, { x: x + dx - 0.3 * q, z: LZ, yaw: H, y: 0.1 * q, tilt: (dx > 0 ? -1.45 : 1.42) * q - 0.1 * b, pose: { ...walk, ...(q ? { hipL: 0, hipR: 0, kneeL: 0.1, kneeR: 0.1 } : {}), ...up, headY: -0.75 * (1 - q) }, face: q > 0.1 ? zz : { mouth: 'worry', eyes: 0.95, brow: -0.4, blush: 0 } }); });
    lead.season(3); lead.nest.visible = true; const y = lerp(2.32, 0.56, q) + 1.4 * b + 0.03 * Sn(step * 9) * (1 - q), r = lead.root; r.rotation.order = 'YXZ'; A.put(lead, t, { pose: { ...poseOf('stand', t), armL: [0, 0.05, 0], armR: [0, 0.05, 0], headX: 0 }, face: zz }); r.rotation.set(0, 0.0, -H + 0.05 * Sn(step * 5) * (1 - q)); r.position.set(x - 1.0, y, LZ + 0.05); r.updateMatrixWorld(true);
    const h = headAt(lead, 0, 0.62, 0); SPAR.at(t, V(h.x + 0.1, h.y + 0.18 + 0.5 * q, h.z + 0.05), { s: 1.3, yaw: H, wing: q ? Math.abs(Sn(t * 30)) : 0.1 }); PUFF.at(t - drop - 0.2, [V(x + 0.9, 0.2, LZ), V(x - 0.2, 0.2, LZ), V(x - 0.9, 0.2, LZ)], { r: 0.8 }); light(t, x, 1.1, LZ, { size: 4, face: [0.4, 0.8, 3], k: 2.2 }); A.cam(t, [x + 0.06, 1.5, LZ + 5.0], [x + 0.08, 1.4, LZ], { fov: 51, hits: [drop + 0.2], amp: 0.12, d: 0.4 }); return look(t, { exposure: 0.96, bloom: 0.3 });
  });

  // 5. The group photo: a flash in the classroom, then the print on the board. Three have the notebook on their cheek; the fourth has two dark half moons.
  const inClass = (t, words = 'GROUP\u00a07') => { A.paint(DAY); CLASS.at(t, words, 99, 'front'); }, CZ = -3.7;
  const team = (t, smile = 1) => { day.forEach((w, i) => { const x = (i - 1.5) * 0.67, z = CZ + (i % 2 ? 0.04 : 0); be(w, t, x, z, 0, { headZ: [0.16, -0.2, 0.14, 0.05][i], headX: [0.06, 0.1, 0.02, 0][i], headY: 0 }, i < 3 ? { eyes: 0.06, mouth: i === 1 ? 'grin' : 'smirk', brow: -0.1 } : { eyes: 0.62, mouth: 'smirk', lookX: 0 }); }); iron3(); day.forEach((w, i) => { w.root.updateMatrixWorld(true); }); day.forEach((w, i) => { const L = day[i + 1], R = day[i - 1]; if (L) reach(w, 'L', L.torso.localToWorld(V(-0.12, 0.6, 0.2)), { out: 1, back: -0.1 }); if (R) reach(w, 'R', R.torso.localToWorld(V(0.12, 0.58, 0.19)), { out: 1, back: -0.1 }); }); reach(priya, 'L', priya.torso.localToWorld(V(0.42, 0.1, 0.12)), { out: 0.8 }); const h = headAt(curl, 0.02, 0.44, 0.262); at(PENCIL, h.x, h.y, h.z, 0, 1.1, 0.25, 1.15); };
  const snapPhoto = () => { if (once.has('photo')) return; once.add('photo'); film(RT, 1.45, () => { inClass(0); team(0.4); light(0, 0, 1.4, CZ, { size: 4, face: [0.3, 1.0, 2.8], k: 3.4 }); A.cam(0, [0, 1.66, CZ + 3.5], [0, 1.44, CZ], { fov: 32, loose: 0 }); }); };
  const c5 = T('n4') + 1.0;
  Sh(T('n4'), c5, (t, k, a) => {
    snapPhoto();
    inClass(t); team(t); light(t, 0, 1.4, CZ, { size: 4, face: [0.3, 1.0, 2.8], k: 2.6 }); A.cam(t, [0, 1.8, CZ + 4.75 - 0.25 * k], [0, 1.34, CZ], { fov: 54 }); const f = a - 0.42; return look(t, { exposure: 0.98, flash: f > 0 ? 0.95 * Math.exp(-f * 7) : 0, bloom: 0.34 });
  });
  Sh(c5, T('n5'), (t, k) => {
    snapPhoto(); A.paint(DAY); BOARD.root.visible = true; const c = BOARD.root.position, p = go(k, 0.12, 0.42), m = go(k, 0.36, 0.84), x = lerp(lerp(0, -0.52, p), 0.6, m), d = lerp(4.5, 1.72, p); light(t, c.x + x, c.y, c.z, { size: 3, face: [0.6, 0.8, 2.6], k: 2.2, dust: 0.4 });
    A.cam(t, [c.x + x, c.y + lerp(-0.1, 0.1, p), c.z + d], [c.x + x + 0.02, c.y + lerp(-0.34, 0.0, p), c.z], { fov: 42, roll: lerp(0.02, 0.03, p) }); return look(t, { exposure: 0.98, bloom: 0.25, flash: 0.5 * Math.exp(-(t - c5) * 9) });
  });

  // 6a. Her side of the table: seven cups in a row, and at the end of them her face.
  const c6 = cue('For three') - 0.1, slow = (t) => taps(t, lerp(2.4, 1.1, inv(T('n5'), end('n5'), t))), SL = { on: true, age: 9 };
  Sh(T('n5'), c6, (t, k) => {
    room(t, { clock: [2, 40] }); const p = slow(t), e = smooth(k); table(t, SL, { lap: { screen: ['doc'], hot: KEY, press: 1 - 0.8 * p }, bag: { ry: 0.2 }, cupZ: 0.5 }); hang(SL); glare(2.4); priya.shawl.visible = true; three(dev, t, 'dev', 1, { roll: 0.7 }); three(pink, t, 'pink', 1, { roll: -1.1 }); three(curl, t, 'curl', 1, { roll: 1.1, o: AWAY }); iron3(); inBag();
    seat(priya, t, 'priya', { lean: 0.16, headX: 0.04, headZ: 0.08 + 0.05 * Sn(t * 1.2) }, { mouth: 'flat', eyes: 0.42, lookY: 0.5 }); finger(KEY, 1 - 0.7 * p); rests(priya, 'L', 0.46, 0.3); light(t, 0.2, 1.1, -0.2, { size: 3, face: [0.4, 0.9, 2.0], k: 2.2 }); A.cam(t, [lerp(-0.6, 0.36, e), lerp(1.12, 1.52, e), lerp(1.42, 1.5, e)], [lerp(-0.3, 0.42, e), lerp(0.98, 1.4, e), lerp(0.4, -0.9, e)], { fov: lerp(46, 40, e) }); return look(t);
  });
  // 6b. One finger holds an eye open. She drinks from the pen stand and does not notice.
  Sh(c6, T('n6'), (t, k) => {
    room(t, { clock: [3, 30] }); table(t, SL, { lap: { screen: ['doc'], hot: KEY }, pens: false, cupZ: 0.5 }); hang(SL); glare(2.4); priya.shawl.visible = true; three(dev, t, 'dev', 1, { roll: 0.7 }); three(curl, t, 'curl', 1, { roll: 1.1, o: AWAY }); iron3(); inBag(); const u = go(k, 0.2, 0.45) * (1 - go(k, 0.84, 1));
    seat(priya, t, 'priya', { lean: 0.1 - 0.06 * u, headX: 0.02 - 0.14 * u, headZ: 0.06 }, { mouth: u > 0.6 ? 'sip' : 'flat', eyes: 0.88, lookY: u > 0.5 ? 0.2 : 0.4, brow: -0.2, browY: 0.2 }); priya.hands('one', null); const e = headAt(priya, 0.15, 0.4, 0.27); reach(priya, 'L', e.add(V(0.05, 0.02, 0.05)), { out: 1.1, palm: 0.22, back: 0.1 }); const m = headAt(priya, -0.03, 0.05, 0.36), g = V(0.2, TOP + 0.02, -0.36).lerp(m, u); at(PENS, g.x, g.y - 0.08 + 0.05 * u, g.z + 0.02, 0.3, 1, -0.62 * u, 0.1 * u); reach(priya, 'R', PENS.localToWorld(V(-0.07, 0.08, 0.05)), { out: 0.8 });
    light(t, 0.42, 1.4, -0.7, { size: 2.6, face: [0.2, 0.5, 1.9], k: 2.0 }); A.cam(t, [lerp(0.5, 0.56, k), 1.62, lerp(1.35, 1.15, smooth(k))], [0.5, 1.48, -0.9], { fov: 42 }); return look(t);
  });

  // 7a. Four in the morning. The glasses come off, her hands leave the keys.
  const c7 = cue('she stopped') + 0.42, off = cue('she stopped');
  Sh(T('n6'), c7, (t, k, a) => {
    room(t, { clock: [4, 0] }); table(t, SL, { lap: { screen: ['still'], hot: KEY }, cupZ: 0.5 }); hang(SL); glare(2.2); priya.shawl.visible = true; three(dev, t, 'dev', 1, { roll: 0.7 }); three(curl, t, 'curl', 1, { roll: 1.1, o: AWAY }); iron3(); inBag(); const g = go(a, 0.45, 0.95), u = go(a, 1.0, 1.35); priya.o.glasses = g < 0.02;
    seat(priya, t, 'priya', { lean: 0.08, headX: 0.04 + 0.12 * u, headZ: 0.04 }, { mouth: 'flat', eyes: lerp(0.4, 0.06, u), brow: -0.3 }); if (g >= 0.02) { glassesOn(priya); const f = SPECS.position.clone(), to = V(0.74, TOP + 0.09, -0.34); SPECS.position.lerpVectors(f, to, g); SPECS.position.y += 0.1 * Sn(g * PI); SPECS.rotation.set(-0.5 * g, 0.3 * g, 0); SPECS.updateMatrixWorld(true); }
    const eL = headAt(priya, 0.12, 0.27, 0.36), eR = headAt(priya, -0.12, 0.27, 0.36); reach(priya, 'L', g < 0.02 ? V(0.7, TOP + 0.09, -0.4).lerp(headAt(priya, 0.2, 0.27, 0.32), go(a, 0.2, 0.44)) : (u > 0 ? SPECS.position.clone().add(V(0.05, 0.03, -0.04)).lerp(eL, u) : SPECS.position.clone().add(V(0.05, 0.03, -0.04))), { out: 0.8 }); reach(priya, 'R', V(0.2, TOP + 0.09, -0.36).lerp(eR, u), { out: 0.8 });
    light(t, 0.4, 1.4, -0.8, { size: 2.6, face: [0.1, 0.5, 1.9], k: 2.0 }); A.cam(t, [lerp(0.24, 0.27, k), 1.46, lerp(1.25, 1.1, k)], [0.32, lerp(1.72, 1.66, k), -0.9], { fov: 52 }); return look(t, { vig: 0.5 });
  });
  // 7b. The laptop is worried. So, in a moment, will be the heads.
  Sh(c7, T('n7'), (t, k) => {
    room(t, { front: true, clock: [4, 0] }); table(t, SL, { lap: { screen: ['still'], hot: KEY, tilt: 0.5, ry: 0.12 }, cupZ: 0.5 }); hang(SL, 0.9); glare(1.0); const w1 = go(k, 0.62, 0.9); three(dev, t, 'dev', 1 - 0.1 * w1, { roll: -0.5 + 0.2 * w1 }); three(pink, t, 'pink', 1, { roll: 0.8 }); three(curl, t, 'curl', 1, { roll: -0.8, o: AWAY }); iron3(); at(SPECS, 0.74, TOP + 0.05, -0.36, PI + 0.3, 1); inBag();
    light(t, 0, 1.2, 0, { size: 3, face: [0.2, 1.0, -0.8], k: 1.6 }); const e = go(k, 0.42, 1); A.cam(t, [lerp(0.5, 0.2, e), lerp(1.76, 1.9, e), lerp(-1.02, -1.35, e)], [lerp(0.43, -0.1, e), lerp(1.02, 0.98, e), lerp(0.1, -0.05, e)], { fov: 48 }); return look(t, { vig: 0.5 });
  });

  // 8a. Dev wakes up, thumb first. A paper bag has woken up with him.
  const c8 = cue('He saw') - 0.03, c8b = cue('Then he') - 0.08, NP = { ...NIGHT, warmK: 0.3 };
  const bagEar = (rot = 0) => { dev.root.updateMatrixWorld(true); const p = dev.head.localToWorld(V(0.3, 0.27, 0.0)); BAG.at(p, { n: 2 }); BAG.root.quaternion.copy(dev.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, -1.25 + rot))); BAG.root.updateMatrixWorld(true); };
  const palms = (u = 1) => { reach(priya, 'L', V(0.7, TOP + 0.09, -0.4).lerp(headAt(priya, 0.12, 0.27, 0.37), u), { out: 0.8 }); reach(priya, 'R', V(0.2, TOP + 0.09, -0.36).lerp(headAt(priya, -0.12, 0.27, 0.37), u), { out: 0.8 }); };
  Sh(T('n7'), c8, (t, k, a) => {
    room(t, { clock: [4, 1] }, NP); table(t, { on: false, age: 9 }, { lap: { screen: ['p80'], hot: KEY }, bag: {}, gone: ['bag'], cupZ: 0.5 }); hang(SL); glare(1.4); const u = outBack(inv(0.02, 0.46, a)); dev.iron(1); dev.print.visible = true; three(dev, t, 'dev', 1 - u, { roll: 0, awake: { headX: -0.06, headY: 0.06, headZ: -0.12 }, face: { mouth: a > 0.42 ? 'grin' : 'flat', eyes: lerp(0.06, 0.62, go(a, 0.2, 0.6)), brow: -0.2, browY: 0.3 * u }, hands: false }); rests(dev, 'R', 0.46, -0.3); dev.hands('one', null); thumb(dev, 'L', ahead(dev, 0.5, 0.4, lerp(0.95, 1.2, go(a, 0.4, 0.62)))); bagEar();
    priya.o.glasses = false; seat(priya, t, 'priya', { lean: 0.1, headX: 0.18 }, zz); palms(); light(t, -0.5, 1.4, -0.8, { size: 2.6, face: [0.1, 0.5, 1.9], k: 2.2 }); A.cam(t, [lerp(-0.42, -0.4, k), 1.5, lerp(1.15, 0.98, k)], [-0.36, 1.4, -0.9], { fov: 44 }); return look(t);
  });
  // 8b. The screen: eighty pages and one name.
  Sh(c8, c8b, (t, k) => {
    room(t, { front: true }, NP); table(t, SL, { lap: { screen: ['p80'], hot: KEY, tilt: 0.4, ry: -0.04 }, gone: ['bag'], cupZ: 0.5 }); hang(SL, 0.8); light(t, 0.3, 1.0, 0, { size: 3, face: [0.1, 0.9, -0.8], k: 1.2 }); onScreen(t, lerp(1.7, 1.5, smooth(k)), { fov: 41, dy: 0.04, ly: -0.05 }); return look(t, { vig: 0.5 });
  });
  // 8c. Then her. The thumb goes down. The bag comes off his ear, very slowly, because it rustles.
  const twoOf = (t) => { room(t, { clock: [4, 2] }, NP); table(t, SL, { lap: { screen: ['p80'], hot: KEY }, gone: ['bag'], cupZ: 0.5 }); hang(SL); glare(1.6); priya.o.glasses = false; at(SPECS, 0.74, TOP + 0.05, -0.36, 0.2, 1); };
  Sh(c8b, T('d2'), (t, k) => {
    twoOf(t); const tu = go(k, 0.0, 0.16), dn = go(k, 0.22, 0.52), r = go(k, 0.5, 0.98), pl = 1 - go(k, 0.55, 0.85); dev.iron(1); dev.print.visible = true; seat(dev, t, 'dev', { lean: 0.02, headY: 0.85 * tu, headX: 0.02, headZ: -0.05, twist: 0.2 * tu }, { mouth: tu > 0.5 ? 'flat' : 'grin', eyes: 0.95, lookX: 0.5 * tu, brow: -0.75 * tu, browY: 0.3 }); dev.hands(null, 'one'); thumb(dev, 'R', ahead(dev, 0.48, -0.42, lerp(1.2, 0.96, dn)), { tip: -0.6 * dn });
    bagEar(); const p0 = BAG.root.position.clone(), q0 = BAG.root.quaternion.clone(), p1 = V(-0.05, TOP + 0.02, -0.3), q1 = new THREE.Quaternion(); BAG.root.position.lerpVectors(p0, p1, r); BAG.root.position.z += 0.3 * Sn(r * PI); BAG.root.quaternion.copy(q0).slerp(q1, r); BAG.root.updateMatrixWorld(true); reach(dev, 'L', BAG.root.localToWorld(V(0.02, 0.17, 0.12)), { out: 0.8 });
    seat(priya, t, 'priya', { lean: 0.08, headX: lerp(0.06, 0.2, pl), headZ: 0.04 }, { mouth: 'flat', eyes: pl > 0.5 ? 0.06 : 0.4, brow: -0.4, lookY: 0.4 }); palms(pl); light(t, 0, 1.4, -0.7, { size: 2.8, face: [0.1, 0.6, 2.3], k: 2.2 }); A.cam(t, [lerp(-0.2, 0.02, smooth(k)), 1.6, lerp(2.0, 1.75, smooth(k))], [lerp(-0.2, 0.0, smooth(k)), 1.36, -0.9], { fov: 48 }); return look(t);
  });

  // 9. He whispers, the lamp between them. The other two are awake as well and find the ceiling interesting.
  Sh(T('d2'), T('p1'), (t, k) => {
    twoOf(t); BAG.at(V(-0.02, TOP, -0.3), { n: 2 }); iron3(); seat(dev, t, 'dev', { lean: 0.1, headY: 0.62, headX: 0.04, headZ: 0.06, twist: 0.2 }, { mouth: 'flat', eyes: 0.9, lookX: 0.4, brow: -0.8, browY: 0.2 }, { dx: 0.14 }); rests(dev, 'L', 0.5, 0.2); rests(dev, 'R', 0.46, -0.3); seat(priya, t, 'priya', { lean: 0.04, headX: 0.04, headY: -0.16, headZ: 0.05 }, { mouth: 'flat', eyes: 0.42, brow: -0.4, lookX: -0.3 }, { dx: -0.04 }); rests(priya, 'L', 0.46, 0.28); rests(priya, 'R', 0.46, -0.2);
    for (const [w, n, s] of [[pink, 'pink', -1], [curl, 'curl', 1]]) { seat(w, t, n, { lean: -0.08, headX: -0.5 + 0.03 * Sn(t * 2 + s), headY: s * 0.35, headZ: -s * 0.06 }, { mouth: 'sip', eyes: 1.05, lookY: -0.9, lookX: 0.3 * Sn(t * 4 + s), browY: 0.6 }, { at: [s * 0.8, 0.02, -s * 0.5] }); reach(w, 'L', ahead(w, 0.34, 0.12, 1.0), { out: 0.9 }); reach(w, 'R', ahead(w, 0.34, -0.12, 1.0), { out: 0.9 }); }
    light(t, 0, 1.3, -0.4, { size: 3, face: [0.1, 0.7, 3.0], k: 2.6 }); A.cam(t, [0, lerp(1.62, 1.6, k), lerp(4.0, 3.8, k)], [0, 1.42, -0.5], { fov: 54 }); return look(t, { vig: 0.52 });
  });

  // 10. She has a real question. The calendar behind her knows. She counts on her fingers and needs one of his.
  Sh(T('p1'), T('n8'), (t, k, a) => {
    twoOf(t); BAG.at(V(-0.02, TOP, -0.3), { n: 2 }); const st = 0.45, n = Math.floor(clamp((a - st) / 0.075, 0, 10)), up = go(a, st - 0.25, st), one = go(a, st + 0.72, st + 0.98); seat(priya, t, 'priya', { lean: 0.06, headX: 0.02 + 0.1 * go(a, st, st + 0.2) - 0.08 * one, headZ: 0.08, headY: -0.1 - 0.12 * one }, { mouth: 'worry', eyes: 0.78, brow: -0.9, browY: 0.3, lookY: a > st && one < 0.5 ? 0.8 : 0, lookX: one > 0.5 ? -0.7 : 0 }); priya.hands(Math.max(0, n - 5), Math.min(5, n)); if (up > 0) { near(priya, 'R', 0.2, lerp(0.95, 1.2, up), -0.42, { out: 0.9 }); near(priya, 'L', 0.6, lerp(0.95, 1.2, up), -0.42, { out: 0.9 }); for (const w of ['L', 'R']) { const h = priya.hand[w], m = h.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); h.quaternion.copy(m.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(PI, 0, 0)))); } } else { rests(priya, 'L', 0.46, 0.2); rests(priya, 'R', 0.46, -0.2); }
    if (one > 0) { seat(dev, t, 'dev', { lean: 0.1, headY: 0.6 }, { mouth: 'flat' }, { dx: -0.06 }); dev.hands('one', null); thumb(dev, 'L', V(lerp(-0.4, -0.02, one), 1.16, -0.4)); } if (one > 0.9) at(ELEVEN, 0.42, 2.0, -0.72, 0, outBack(inv(st + 0.95, st + 1.12, a)), 0, 0.06);
    light(t, 0.42, 1.5, -0.8, { size: 2.4, face: [0.0, 0.45, 1.7], k: 2.0 }); A.cam(t, [0.44, 1.54, lerp(1.06, 1.0, k)], [0.53, 1.42, -0.9], { fov: 45, loose: 0.008 }); return look(t, { vig: 0.52 });
  });

  // 11a. Her hand goes to the keys. A second hand comes from the left and is there first.
  const tS = cue('Dev was') + 0.14, c11 = tS + 0.3, WARM = { ...NIGHT, hemi: '#ffd0a0', key: '#ffb870', warm: '#ffa05a', warmK: 0.4, hemiK: 0.26 };
  const quietTable = (t, o = {}) => { room(t, { clock: [4, 5], ...o.room }, o.pal || WARM); table(t, SL, { pens: false, book: false, cupZ: 0.54, ...o }); hang(SL, o.lamp ?? 1); };
  Sh(T('n8'), c11, (t, k) => {
    const pr = clamp((t - tS + 2 * F) / (2 * F)), go1 = go(t, T('n8') + 0.1, tS + 0.1); quietTable(t, { lap: { screen: ['S', pr > 0.9 ? 1 : 0], hot: S_KEY, press: pr, tilt: 1.3, lum: 0.62 }, bag: { x: -0.24, z: -0.5 } }); pillow(); glare(1.6); seat(priya, t, 'priya', { lean: 0.16, headX: 0.1 }, { eyes: 0.3, mouth: 'flat' }); priya.hands(null, 'one'); point(priya, 'R', V(0.5, TOP + 0.3, -0.5).lerp(LAP.key(S_KEY, 0.16).add(V(0.12, 0, -0.03)), go1), V(-0.25, -0.8, 0.5)); rests(priya, 'L', 0.42, 0.36);
    const d0 = V(-0.3, TOP + 0.3, -0.45), d1 = LAP.key(S_KEY, 0.12), d2k = LAP.key(S_KEY, 0.012), g = go(t, tS - 0.5, tS - 2 * F); seat(dev, t, 'dev', { lean: 0.2, headX: 0.1, headY: 0.3 }, { eyes: 0.8, mouth: 'flat' }, { dx: 0.06 }); dev.hands('one', null); point(dev, 'L', d0.lerp(d1, g).lerp(d2k, pr), V(0.45, -0.8, 0.35));
    light(t, 0.2, 1.0, -0.2, { size: 2.2, face: [-0.3, 1.0, 1.0], k: 1.7 }); const e = smooth(k); A.cam(t, [lerp(0.28, 0.25, e), lerp(1.98, 1.9, e), lerp(0.74, 0.66, e)], [lerp(0.27, 0.24, e), 0.9, -0.31], { fov: 41 }); return look(t, { exposure: 1.0, vig: 0.56 });
  });
  // 11b. Her head goes down, softly. He has her glasses in the same moment. The other two go down as well, and nobody catches them.
  Sh(c11, T('n9'), (t) => {
    quietTable(t, { lap: { screen: ['S', 1], hot: S_KEY, press: 1 }, bag: { x: -0.3, z: -0.1 } }); pillow(); glare(1.8); const q = ss(tS + 2 * F, tS + 1.3, t), sl = clamp(q); priya.o.glasses = false; rest(t, sl, { mouth: q > 0.9 ? 'smirk' : 'flat', eyes: q > 0.12 ? 0.06 : 0.3, brow: -0.2 }); glassesOn(priya); const g = go(t, tS + 0.34, tS + 0.86), hold = V(0.12, 1.2, -0.34), f = SPECS.position.clone(); SPECS.position.lerpVectors(f, hold, g); SPECS.position.y -= 0.05 * Sn(g * PI); if (g > 0) { SPECS.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0.2, 0.05)), g); } SPECS.updateMatrixWorld(true);
    const calm = go(t, tS + 1.2, tS + 1.8); seat(dev, t, 'dev', { lean: 0.26, headY: 0.72, headX: 0.12, twist: 0.32, headZ: 0.05 * calm }, { mouth: 'flat', eyes: lerp(1.05, 0.8, calm), lookX: 0.5, lookY: 0.4, brow: -0.6, browY: 0.3 }, { dx: 0.02 }); dev.iron(1); dev.print.visible = true; dev.hands('one', null); point(dev, 'L', LAP.key(S_KEY, 0.012), V(0.45, -0.8, 0.35)); const c = V(0.02, 1.02, -0.36).lerp(hold.clone().add(V(-0.1, -0.05, 0)), go(t, tS + 0.1, tS + 0.7)); reach(dev, 'R', c, { out: 0.5, back: 0.2 });
    const k1 = tS + 0.66, k2 = tS + 0.94, qp = fallen({ on: true, age: t - k1 }), qc = fallen({ on: true, age: t - k2 }); const awake = { mouth: 'sip', eyes: 1.0, browY: 0.5 }; three(pink, t, 'pink', t < k1 ? 0 : qp, { roll: -1.0 * go(t, k1 + 0.4, k1 + 1), awake: { headY: 0.2 }, face: t < k1 ? awake : { ...zz }, o: OUTL }); three(curl, t, 'curl', t < k2 ? 0 : qc, { roll: 1.0 * go(t, k2 + 0.4, k2 + 1), awake: { headY: -0.2 }, face: t < k2 ? awake : { ...zz }, o: OUTR }); pink.iron(1); curl.iron(-1); PUFF.at(t - k2 - KNOCK, [BUMPS[2]], { k: 0.2 });
    light(t, 0.1, 1.2, -0.5, { size: 3, face: [0.2, 0.8, 2.6], k: 2.2, color: '#ffd2a0' }); const e = ss(c11, T('n9') + 0.4, t); A.cam(t, [lerp(0.06, 0.1, e), lerp(2.86, 2.72, e), lerp(3.8, 3.35, e)], [lerp(0.02, 0.1, e), lerp(1.1, 1.12, e), -0.4], { fov: lerp(54, 51, e), loose: 0.01 }); return look(t, { exposure: 1.0, vig: 0.58, tint: '#fff2e2' });
  });

  // 12a. Dev alone is awake. He looks for the topic: on the screen, behind the screen.
  const DL = { x: -0.42, z: -0.06, ry: 0 }, sleepers = (t, both = true) => { three(pink, t, 'pink', 1, { roll: -1.0, o: { at: [-1.5, 0.25, 0.8] } }); if (both) three(curl, t, 'curl', 1, { roll: 1.0, o: AWAY }); pink.iron(1); curl.iron(-1); }, hers = (t, eyes = 0.06, o) => { priya.o.glasses = false; rest(t, 1, { mouth: 'smirk', eyes, brow: -0.2 }, o); at(SPECS, 0.3, TOP + 0.05, -0.12, 0.35, 1); pillow(); }, c12 = cue('Or the') - 0.05;
  const type1 = (w, t, key = 38, r = 1.6, k = 'R') => { const p = taps(t, r); w.hands(k === 'L' ? 'one' : null, k === 'R' ? 'one' : null); point(w, k, LAP.key(key, 0.015 + 0.1 * (1 - p))); return p; };
  Sh(T('n9'), c12, (t, k) => {
    quietTable(t, { lap: { ...DL, screen: ['fluid', 0], hot: 38, press: taps(t, 1.6) }, bag: { x: 0.12, z: -0.2 }, books: [0, 1, 1] }); glare(3.4); hers(t); sleepers(t); const b = go(k, 0.36, 0.58) * (1 - go(k, 0.84, 1)); dev.iron(1); dev.print.visible = true;
    seat(dev, t, 'dev', { lean: 0.1 - 0.02 * b, headX: 0.1 + 0.14 * b, headY: 0.4 * b, headZ: 0.2 * b, roll: 0.34 * b }, { mouth: 'worry', eyes: 1.0, lookY: 0.7, lookX: 0.4 * Sn(t * 5) * (1 - b), brow: -0.7, browY: 0.5 }); type1(dev, t); rests(dev, 'L', 0.42, 0.34);
    light(t, -0.4, 1.3, -0.8, { size: 2.6, face: [0.2, 0.5, 2.0], k: 1.5 }); const e = smooth(k); A.cam(t, [lerp(-0.38, -0.5, e), lerp(1.86, 1.8, e), lerp(1.62, 1.5, e)], [-0.52, 1.24, -0.66], { fov: 48 }); return look(t, { exposure: 1.0, vig: 0.56 });
  });
  // 12b. Nor the subject. He turns her book the right way up. It says FLUID MECHANICS. He looks at his water bottle, full of hope.
  Sh(c12, T('n10'), (t, k) => {
    quietTable(t, { lap: { ...DL, screen: ['fluid', 0], hot: 38, press: taps(t, 1.6) }, bag: { x: 0.12, z: -0.2 }, books: [0, 1, 1], bottle: false }); glare(2.4); hers(t); sleepers(t); const r = go(k, 0.2, 0.42), h = go(k, 0.62, 0.76); at(BOTTLE, -0.8, TOP, -0.36, 0.2, 1.15); HOPE.visible = true; HOPE.position.set(-0.82, TOP + 0.24, -0.62); HOPE.scale.setScalar(0.2 + 0.6 * h); HOPE.material.opacity = 0.5 * h; dev.iron(1); dev.print.visible = true;
    seat(dev, t, 'dev', { lean: 0.06, headX: lerp(0.2, 0.02, h), headY: lerp(0.24, -0.85, h), headZ: 0.12 * (1 - r) }, { mouth: h > 0.5 ? 'smirk' : 'flat', eyes: lerp(0.95, 1.12, h), lookY: h > 0.5 ? 0.3 : 0.7, brow: lerp(-0.3, -0.6, h), browY: 0.5 + 0.4 * h, lookX: -0.5 * h }); type1(dev, t); at(BOOK, -0.14, 1.27 + 0.1 * Sn(r * PI), -0.38, -0.12, 0.84, -0.08, PI * (1 - r)); reach(dev, 'L', V(0.05, 1.12, -0.42), { out: 0.8 });
    light(t, -0.4, 1.3, -0.7, { size: 2.6, face: [0.3, 0.5, 2.0], k: 1.7 }); A.cam(t, [lerp(-0.3, -0.42, k), 1.6, lerp(1.72, 1.64, k)], [lerp(-0.32, -0.45, k), 1.24, -0.7], { fov: 48 }); return look(t, { exposure: 1.0, vig: 0.56 });
  });

  // 13a. He stops to think. Behind him two eyelids begin to move.
  const c13 = T('n10') + 1.18, c13b = cue('she would') + 0.95, wildAt = cue('she would') + 0.5;
  Sh(T('n10'), c13, (t, k) => {
    quietTable(t, { lap: { ...DL, screen: ['fluid', 5], hot: 38 }, bag: { x: 0.08, z: 0.1 }, books: [0, 1, 1] }); glare(2.6); const o = go(k, 0.5, 1); hers(t, 0.06 + 0.12 * Math.round(o * 2)); sleepers(t, false); dev.iron(1); dev.print.visible = true; const u = go(k, 0, 0.25);
    seat(dev, t, 'dev', { lean: 0.02, headX: -0.14 * u, headY: -0.1, headZ: 0.14 * u }, { mouth: 'flat', eyes: 0.95, lookY: -0.8 * u, lookX: 0.4, browY: 0.5 }); dev.hands(null, 'one'); reach(dev, 'R', LAP.key(38, 0.1).lerp(headAt(dev, -0.1, 0.02, 0.34), u), { out: 0.8, palm: 0.2 }); rests(dev, 'L', 0.4, 0.3); light(t, 0.1, 1.3, -0.6, { size: 2.8, face: [0.8, 0.6, 2.2], k: 1.8 }); A.cam(t, [lerp(1.34, 1.28, k), 1.56, lerp(1.62, 1.5, k)], [lerp(0.17, 0.23, k), 1.17, -0.6], { fov: 58 }); return look(t, { exposure: 1.0, vig: 0.56 });
  });
  // 13b. From him to her: almost awake. Then the keys again, all of them, and the lids are still.
  Sh(c13, c13b, (t, k) => {
    quietTable(t, { lap: { ...DL, x: -0.2, screen: ['sorry', 12], hot: 38 }, bag: { x: -0.9, z: 0.1 }, books: [0, 1, 1] }); glare(2.0); const w = t > wildAt, e = w ? 0.4 * (1 - go(t, wildAt + 0.06, wildAt + 0.3)) : 0.16 + 0.24 * go(t, c13, wildAt - 0.06); hers(t, 0.06 + Math.round(e * 10) / 10 * 0.9); sleepers(t, false); dev.iron(1); seat(dev, t, 'dev', { lean: 0.16, headY: 0.8, headX: 0.1 }, { mouth: w ? 'worry' : 'scream', eyes: 1.2, brow: -0.8, browY: 0.7, lookX: 0.5 }, { dx: 0.16 }); if (w) { dev.hands(5, 5); for (const [a, s] of [['L', 1], ['R', -1]]) reach(dev, a, LAP.root.localToWorld(V(s * 0.12 + 0.05 * Sn(t * 31 + s), 0.13 + 0.05 * Sn(t * 43 + s * 2), -0.2)), { out: 0.9, palm: 0.2 }); } else { near(dev, 'L', 0.0, 1.3, -0.45, { out: 0.9 }); near(dev, 'R', -0.6, 1.25, -0.4, { out: 0.9 }); }
    light(t, 0.6, 1.2, -0.4, { size: 2.4, face: [-0.2, 0.6, 1.6], k: 1.8 }); const m = smooth(k); A.cam(t, [lerp(0.44, 0.5, m), lerp(1.4, 1.36, m), lerp(1.02, 0.94, m)], [lerp(0.7, 0.75, m), 1.03, -0.45], { fov: 45 }); return look(t, { exposure: 1.0, vig: 0.56 });
  });
  // 13c. What ten fingers write in a panic.
  const c14 = c13b + 1.05;
  Sh(c13b, c14, (t, k) => {
    room(t, { front: true, clock: [4, 9] }, WARM); table(t, SL, { lap: { ...DL, tilt: 0.42, screen: ['sorry', Math.floor(14 + 34 * k)], hot: 38 }, bag: { x: -0.95, z: 0.1 }, books: [0, 1, 1], pens: false, book: false, cupZ: 0.5 }); hang(SL, 0.8); seat(dev, t, 'dev', { lean: 0.1, headX: 0 }, zz, { dz: -0.2 }); dev.head.visible = false; dev.hands(5, 5); for (const [a, s] of [['L', 1], ['R', -1]]) reach(dev, a, LAP.root.localToWorld(V(s * 0.15 + 0.06 * Sn(t * 31 + s), 0.11 + 0.05 * Sn(t * 43 + s * 2), -0.24 + 0.04 * Sn(t * 27 + s))), { out: 0.9, palm: 0.2 });
    light(t, -0.4, 1.0, 0, { size: 2.4, face: [0.1, 0.9, -0.7], k: 1.4 }); onScreen(t, lerp(1.5, 1.38, k), { fov: 46, dy: 0.12, ly: -0.09, hits: [t], amp: 0 }); return look(t, { vig: 0.5 });
  });

  // 14. One locked picture; only the light moves: black, blue, gold. Two fingers, a spoon, a chin. She does not move once.
  Sh(c14, T('n12'), (t, k) => {
    const blue = go(k, 0.2, 0.42), gold = go(k, 0.52, 0.74), pal = gold > 0 ? mixPal(BLUE, GOLD, gold) : mixPal(NIGHT, BLUE, blue), idea = go(k, 0.88, 0.93), st = k < 0.32 ? 0 : k < 0.58 ? 1 : k < 0.76 ? 2 : 3, lamp = (1 - 0.5 * blue) * (1 - gold) + 1.2 * idea; A.paint(pal); ROOM.at(t, { blue, gold, clock: [lerp(4.2, 7, k), (k * 170) % 60] }); table(t, SL, { lap: { ...DL, screen: [st > 2 ? 'nine' : 'fluid', 13], hot: 38, press: taps(t, 3) }, gone: ['bag'], books: [0, 1, 1], pens: false, book: false }); hang(SL, lamp); glare(2.2 * (1 - 0.7 * gold)); pillow();
    priya.o.glasses = false; rest(0.4, 1, { mouth: 'smirk', eyes: 0.06, brow: -0.2 }); priya.jacket.visible = true; at(SPECS, 0.3, TOP + 0.05, -0.12, 0.35, 1); three(pink, 0.4, 'pink', 1, { roll: -1.0, o: OUTL }); three(curl, 0.4, 'curl', 1, { roll: 1.0, o: OUTR }); pink.iron(1); curl.iron(-1);
    tee.iron(1); tee.print.visible = st < 2; tee.moons.visible = st > 0; const bob = Math.abs(Sn(t * 13)), pick = go(k, 0.77, 0.84), F0 = [{ mouth: 'worry', eyes: 0.95, lookY: 0.6, brow: -0.5 }, { mouth: 'flat', eyes: 0.6, lookY: 0.6 }, { mouth: 'flat', eyes: 0.3, brow: -0.3 }, idea > 0.5 ? { mouth: 'grin', eyes: 1.15, browY: 0.9 } : { mouth: 'sip', eyes: 0.85, lookY: 0.4, lookX: 0.4 }][st];
    if (st < 2) { seat(tee, t, 'dev', { lean: 0.14, headX: 0.1, headZ: 0.05 * Sn(t * 6) }, F0); if (st === 0) { tee.hands('one', 'one'); const p = taps(t, 3), q = taps(t + 0.17, 3); point(tee, 'R', LAP.key(38, 0.015 + 0.1 * (1 - p))); point(tee, 'L', LAP.key(35, 0.015 + 0.1 * (1 - q))); } else { const p = taps(t, 3), q = LAP.key(37, 0.2 + 0.09 * (1 - p)); at(SPOON, q.x, q.y, q.z, 0, 1.15, -0.25, 0.15); reach(tee, 'R', q.clone().add(V(-0.01, 0.08, -0.03)), { out: 0.8 }); rests(tee, 'L', 0.42, 0.34); } }
    else if (st === 2) { seat(tee, t, 'dev', { lean: 0.44 + 0.04 * bob, headX: -0.3 + 0.1 * bob }, F0, { dz: 0.02 }); near(tee, 'L', 0.0, TOP + 0.08, -0.3, { out: 0.8 }); near(tee, 'R', -0.85, TOP + 0.08, -0.3, { out: 0.8 }); }
    else { seat(tee, t, 'dev', { lean: 0.06, headX: idea > 0.5 ? 0.02 : 0.14, headY: idea > 0.5 ? 0 : 0.3 }, F0); type1(tee, t, 38, 3); }
    if (st === 3) { const p = V(0.02, TOP, -0.25).lerp(V(-0.14, 1.22, -0.42), pick); BAG.at(p, { n: 0, sq: 0.9, rx: -0.45 * pick, rz: 0.12 * pick }); reach(tee, 'L', BAG.root.localToWorld(V(0.12, 0.12, 0.0)), { out: 0.8 }); } else BAG.at(V(0.02, TOP, -0.25), { n: st === 0 ? 2 : st === 1 ? 1 : 0, sq: 0.95 }); light(t, 0, 1.2, -0.5, { size: 3.2, face: [0.2, 0.9, 2.8], k: lerp(2.0, 2.6, gold), color: gold > 0.5 ? '#ffe0b0' : blue > 0.5 ? '#dfe6ff' : '#ffd6a8', key: gold > 0.3 ? [-6, 11, 8] : [6, 15, 9] }); A.cam(t, [0.04, 2.72, 3.75], [0.03, 1.5, -0.6], { fov: 53, loose: 0 }); return look(t, { exposure: 1.02, vig: lerp(0.54, 0.34, gold) });
  });

  // 15a. The professor and the thick file: ninety-eight, minus eleven.
  const c15 = cue('Chapter nine') - 0.08;
  Sh(T('n12'), c15, (t, k, a) => {
    inClass(t, 'FLUID MECHANICS'); const nod = 0.09 * Math.max(0, Sn(a * 9)) * (1 - go(a, 0.8, 1.0)), stop = go(a, 1.05, 1.2); be(prof, t, 0, CZ, 0, { lean: 0.03, headX: 0.22 + nod - 0.12 * stop, headY: 0 }, { mouth: stop > 0.5 ? 'sip' : 'flat', eyes: lerp(0.7, 1.15, stop), lookY: 0.8, browY: 0.9 * stop, brow: 0.1 }); const c = V(0, 1.24, CZ + 0.5); FILE.at(c, [-0.14, 0, 0.02 * Sn(t * 2)], { mark: inv(0.45, 1.1, a), s: 0.8 }); for (const [w, s] of [['L', 1], ['R', -1]]) reach(prof, w, FILE.root.localToWorld(V(s * 0.42, -0.12, -0.04)), { out: 0.8 });
    light(t, 0, 1.5, CZ, { size: 3, face: [0.4, 0.9, 2.6], k: 2.4 }); A.cam(t, [lerp(0.08, 0.02, k), 1.74, CZ + lerp(3.2, 2.95, smooth(k))], [0, 1.25, CZ + 0.5], { fov: 43 }); return look(t, { exposure: 0.96, bloom: 0.3 });
  });
  // 15b. He turns the file round. Chapter nine is a very careful samosa. From the drawing up to his eyebrows.
  Sh(c15, T('n13'), (t, k, a) => {
    inClass(t, 'FLUID MECHANICS'); const tr = go(a, 0, 0.34), up = go(a, 1.75, 2.15), ask = outBack(inv(2.12, 2.36, a)); be(prof, t, 0, CZ, 0, { lean: 0.02, headX: 0.06, headY: 0.04, headZ: 0.06 * up }, { mouth: ask > 0.3 ? 'sip' : 'flat', eyes: 1.0, lookY: 0.0, browY: 0.5 + 0.6 * up, brow: -0.2 }); const c = V(0, 1.31, CZ + 0.55); FILE.at(c, [0.06, PI * tr, 0.012 * Sn(t * 2)], { mark: 1, s: 0.78 }); for (const [w, s] of [['L', 1], ['R', -1]]) reach(prof, w, V(c.x + s * 0.33, c.y - 0.1, c.z - 0.04), { out: 0.8 }); if (ask > 0) at(RECIPE, 0.04, 2.24, CZ + 0.3, 0, 0.74 * ask, 0, -0.04);
    light(t, 0, 1.5, CZ, { size: 3, face: [0.4, 0.8, 2.6], k: 2.4 }); A.cam(t, [0.0, lerp(1.46, 1.76, up), CZ + lerp(2.5, 2.42, k)], [0, lerp(1.13, 1.62, up), CZ + 0.5], { fov: 41, loose: 0.006 }); return look(t, { exposure: 0.95, bloom: 0.28 });
  });

  // 16. Her cheek, with the row of pink rings. Then the four of them. Dev did the night, so now three hold up one.
  const nap = end('n13') + 0.1;
  Sh(T('n13'), LAST + 1, (t, k, a) => {
    inClass(t, 'GROUP\u00a07'); const o = go(a, 1.55, 2.75), z = CZ, tip = go(t, nap, nap + 0.5), sm = go(a, 0.7, 1.1), tch = go(a, 0.35, 0.75) * (1 - go(a, 1.5, 1.9)); priya.iron('wild'); priya.print.visible = true; priya.moons.visible = false; dev.moons.visible = true;
    be(priya, t, 0, z, 0, { headY: lerp(-0.3, -0.16, o), headZ: -0.05, headX: 0.02, lean: 0 }, { mouth: sm > 0.5 ? 'grin' : 'smirk', eyes: lerp(1.0, 0.86, sm), browY: 0.4, lookX: 0.5 * tip });
    be(dev, t, lerp(0.76, 0.66, o), z + 0.06, -0.06, { roll: -0.17 * tip, lean: 0.05 + 0.04 * tip, headX: 0.05 + 0.16 * tip, headZ: 0.12 - 0.36 * tip, headY: -0.1, armL: [0.05, 0.12, 0], armR: [0.05, 0.12, 0] }, tip > 0.4 ? { ...zz, mouth: 'smirk' } : { mouth: 'grin', eyes: lerp(0.62, 0.3, go(t, nap - 0.5, nap)), brow: -0.1, browY: 0.3 }); const run = go(t, nap + 0.12, nap + 0.62), hop = outBack(inv(nap + 0.5, nap + 0.8, t)), going = run > 0 && run < 1;
    be(curl, t, 1.3 + 0.24 * tip, z - 0.04, -0.12, { roll: 0.06 * tip, headY: -0.5 * tip, headZ: -0.05 }, { mouth: tip > 0.5 ? 'smirk' : 'grin', eyes: 0.95, lookX: -0.6 * tip, browY: 0.4 }); be(pink, t, lerp(-0.6, 0.42, run), z - 0.1 - 0.42 * Sn(Math.min(1, run * 1.6) * H), going ? 0.9 : 0.05, going ? A.walkPose(t * 2.4) : { headY: 0.1 * tip, headZ: 0.05 }, { mouth: hop > 0.5 ? 'grin' : going ? 'sip' : 'grin', eyes: going ? 1.15 : 0.95, lookX: 0.4 * tip, browY: 0.4 }, { y: 0.17 * hop });
    if (tch > 0) { priya.hands('one', null); reach(priya, 'L', priya.torso.localToWorld(V(0.42, 0.0, 0.2)).lerp(headAt(priya, 0.25, 0.08, 0.33), tch), { out: 0.9, palm: 0.2 }); } const D = (x, y, zz2) => dev.torso.localToWorld(V(x, y, zz2)); dev.root.updateMatrixWorld(true); if (tip > 0) { reach(priya, 'L', priya.torso.localToWorld(V(0.4, 0.0, 0.1)).lerp(D(-0.32, 0.4, 0.14), tip), { out: 0.8 }); reach(curl, 'R', curl.torso.localToWorld(V(-0.4, 0.0, 0.1)).lerp(D(0.32, 0.36, 0.14), tip), { out: 0.8 }); if (hop > 0) for (const [w, s] of [['L', 1], ['R', -1]]) reach(pink, w, D(s * 0.24, 0.62, 0.02), { out: 0.9 }); snore(t, headAt(dev, 0.2, 0.5, 0.2), go(t, nap + 0.5, nap + 0.8), 0.7); }
    light(t, 0.4, 1.4, z, { size: 3.6, face: [0.3, 0.9, 2.8], k: 2.6 }); const e = go(t, nap + 0.5, LAST - 0.2); A.cam(t, [lerp(0.42, lerp(0.34, 0.7, e), o), lerp(1.66, 1.86, o), z + lerp(1.72, lerp(4.9, 4.3, e), o)], [lerp(0.1, lerp(0.35, 0.76, e), o), lerp(1.55, lerp(1.36, 1.44, e), o), z], { fov: lerp(44, 48, o), loose: 0.01 }); return look(t, { exposure: 0.98, bloom: 0.3, vig: 0.36 });
  });

  return A.reel();
}
