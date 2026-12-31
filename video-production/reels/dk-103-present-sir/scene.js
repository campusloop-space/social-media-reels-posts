// Daksha, episode 3: Present, Sir. Places: the court with the neem tree, the roof, the corridor, the canteen.
// The class has its own frame, C(x, y, z): the lecturer stands at its origin and looks to +z, over the mats.
import * as THREE from 'three';
import { film } from '/cine/film.js';
import { campus, rooftop, snapshot } from '/cine/places.js';
import { person, CURLS } from '/cine/people.js';
import { parrot } from '/cine/beings.js';
import { motes } from '/cine/nature.js';
import { V, inv, lerp, clamp, smooth, ss, noise, outBack, inCubic, outCubic } from '/lib.js';
import * as P from './props.js';

const UP = V(0, 1, 0), HALF = Math.PI / 2, SCALE = 1.35, GREEN = '#8dffa6';
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), dirOf = (yaw, y = 0) => V(Math.sin(yaw), y, Math.cos(yaw)), pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t));
const frame = (at, yaw) => { const f = (x, y, z) => V(x, y, z).applyAxisAngle(UP, yaw).add(at); f.dir = (x, y, z) => V(x, y, z).applyAxisAngle(UP, yaw); f.set = (o) => { const r = o.root || o; r.position.copy(at); r.rotation.set(0, yaw, 0); return o; }; f.yaw = yaw; f.at = at; return f; };
const place = (o, p, yaw = 0) => { const r = o.root || o; r.position.copy(p); r.rotation.set(0, yaw, 0); r.visible = true; return o; };

export async function build(ctx) {
  const F = await film(ctx, { hour: 10.3 }), { T, end: E, part: Q } = F, tail = ctx.script.endAt ?? ctx.script.duration;
  const yard = F.own(campus(F)), roofTop = F.own(rooftop(F)), bird = F.own(parrot(F)), bow = P.ribbon(bird);
  const [prince, meera, veer, friend1, friend2, sir] = await Promise.all(['prince', 'meera', 'veer', 'friend1', 'friend2', 'dkSir'].map(async (n) => F.own(await person(F, n))));
  const card = F.own(P.idCard(prince)), things = F.own(P.meeraThings(meera)), specs = F.own(P.glasses()), hairOfSir = F.own(P.fringe(sir));

  // --- the court ------------------------------------------------------------------------------------------------------------------
  const C = frame(V(2.0, 0, -0.9), -0.57), SUN = [0.41, 0.70, -0.585], LOW = [0.10, 0.46, -0.88], mats = F.own(P.mats()), desk = F.own(P.desk()), chair = F.own(P.chair()), book = F.own(P.register()), pen = F.own(P.pen()), paint = F.own(P.painting());
  const PALM_UP = [0.5, 0.12, 0.10, 0.14, 0.20]; // a phone lies on the open fingers, so that they do not cover its picture
  const DESK = C(0.10, 0, 0.60), BOOK = C(0.02, 0.8375, 0.55), PILLAR = V(-2.6, 0.15, -8.985), R = frame(BOOK, C.yaw + Math.PI + 0.06); C.set(mats); place(desk, DESK, C.yaw); R.set(book); place(paint, PILLAR); [desk, paint].forEach((o) => { o.root.visible = false; });
  const local = (p) => p.clone().sub(C.at).applyAxisAngle(UP, -C.yaw), taken = Array.from({ length: P.CLASS.cols * P.CLASS.rows }, (_, i) => i).filter((i) => !P.CLASS.empty.includes(i)), acts = ['sit', 'write', 'sit', 'up', 'write', 'sit', 'giggle', 'write'];
  const painter = local(V(-2.42, 0, -8.42)), spots = taken.map((i, k) => ({ ...P.seat(i), id: i, yaw: Math.PI + (k % 3 - 1) * 0.06, do: acts[k % acts.length], model: i === P.CLASS.meera ? 3 : [0, 2, 1, 3, 0, 1, 2][k % 7], ...(i === P.CLASS.meera ? { top: '#e8b84a' } : {}) }));
  const pupils = F.own(await P.students(F, [...spots, { x: painter.x, z: painter.z, yaw: Math.PI - C.yaw, do: 'brush', model: 0, top: '#e8e4da', low: '#8a8f98', id: 50 }], { seed: 5, shadow: false }));
  const crowns = []; yard.root.traverse((o) => { if (o.isMesh && o.material?.userData?.depth && o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere(); }); yard.root.traverse((o) => { if (!o.isMesh || !o.geometry.boundingSphere) return; const c = o.geometry.boundingSphere, tall = c.center.y; if (!o.isInstancedMesh && o.customDepthMaterial && Math.hypot(c.center.x - 3, c.center.z + 3) < 2.5 && tall > 2.5 && c.radius < 8) crowns.push(o); });
  const crown = (on) => crowns.forEach((o) => { o.material.colorWrite = o.material.depthWrite = on; }); // the crown always gives its shadow; near the lens it may be left out of the picture
  const court = (t, { sun = SUN, size = 6.5, at = C(0, 0.6, 2.6), leaves = true, air = {}, sky = {} } = {}) => { yard.at(t, { hour: 10.3, wind: 0.9, sky: { sun, clouds: 0.35, ...sky }, air: { density: 0.006, rays: 0.9, ...air } }); F.lamp(0); F.lamp(1); crown(leaves); F.focus(at, size); F.on(mats, desk, chair, paint); place(chair, C(0.02, 0, -0.42), C.yaw); book.at(0); };
  const klass = (t, o = {}) => { pupils.at(t, { x: C.at.x, z: C.at.z, yaw: C.yaw, look: o.look, lookK: o.lookK ?? 0.8, ...o }); };
  const teacher = (t, o = {}) => { sir.at(t, { x: C.at.x, z: C.at.z, yaw: C.yaw, pose: 'stand', face: 'tired', ...o }); hairOfSir.at(); if (o.specs !== 0) specs.wear(sir, 0.4); return sir; };
  const LOOKDOWN = C(0, 0.84, 0.6), reading = (t, o = {}) => teacher(t, { pose: 'idle', lean: [0.16, 0, 0], look: LOOKDOWN, hands: { left: { to: C(0.20, 0.90, 0.36), f: C.dir(-0.35, -0.25, 1), n: V(0, -1, 0), c: CURLS.rest }, right: { to: C(-0.13, 0.905, 0.38), f: C.dir(0.25, -0.35, 1), n: V(0, -1, 0), c: CURLS.pen } }, ...o });

  // --- the bough: she sits above the lecturer and looks over the class ---------------------------------------------------------------
  const bough = F.own(P.bough()), B = frame(C(0.30, 3.45, 0.55), C.yaw); B.set(bough); const gold = F.own(motes({ n: 90, box: (q) => { const w = (q() - 0.5) * 1.5, y = 0.1 + (q() - 0.5) * 1.1, d = 0.16 + q() * 0.75, p = B(0.86 * w - 0.51 * d, y, -0.51 * w - 0.86 * d); return [p.x, p.y, p.z]; }, kind: 'pollen', color: '#ffd98a', size: 0.012, power: 1.5, seed: 4 }));
  const shine = F.own(P.glint()), she = (t, o = {}) => { const p = o.p || B.at; bird.body.visible = true; bird.at(t, { x: p.x, y: p.y, z: p.z, yaw: B.yaw, scale: SCALE, glow: 0.12, stars: 0.35, wind: 0.2, ...o }); bow.at(t, { wind: o.breeze ?? 0.6, lift: o.lift ?? 0.12 }); return bird; };
  // a camera at the distance d from a point; a: angle around it in the world (0 is +z), h: how much higher
  const around = (t, p, d, a, h, o = {}) => F.cam(t, [p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d], p.clone().add(o.shift || V()), { fov: 28, hand: 0.006, focus: p, ...o });

  // --- the roof -----------------------------------------------------------------------------------------------------------------------
  const door = F.own(P.ironDoor()), DOOR = V(-2.70, 0, -2.05), tank = F.own(P.tank(0.72)), TANK = V(-0.15, 0.30, -2.36), key = F.own(P.key()), phone = F.own(P.phone(P.recording, { back: '#c8344a' })), wall = F.own(P.parapet()), stand = F.own(P.plinth()), notice = F.own(P.roofNotice()); place(door, DOOR, HALF); door.root.visible = false;
  const roof = (t, { open = 0, rattle = 0, sun = [0.34, 0.60, -0.72], size = 4, at = V(-0.8, 1, -1.8), air = {}, sky = {}, wind = 1 } = {}) => { roofTop.at(t, { hour: 10.3, bulb: 0, fairy: 0, wind, sky: { sun, light: undefined, moon: 0, clouds: 0.45, ...sky }, air: { density: 0.004, rays: 0.5, ...air } }); F.lamp(2); F.focus(at, size); door.at(t, { open, rattle }); place(tank, TANK); place(stand, V(TANK.x, 0, TANK.z)); place(notice, V(-2.752, 1.75, -3.35), HALF); };
  const TOP = V(TANK.x, TANK.y + tank.top, TANK.z), M = V(-1.30, 0, -1.90), H = V(0.30, 0, -1.55), headOf = (p, y = 1.56) => V(p.x, y, p.z);
  const boy = (t, o = {}) => { prince.at(t, { x: H.x, z: H.z, yaw: yawTo(H, M), wind: 0.35, ...o }); card.at(t, { wind: o.breeze ?? 0.5, turn: o.turnCard ?? 0 }); return prince; };
  const rep = (t, o = {}) => { meera.at(t, { x: M.x, z: M.z, yaw: yawTo(M, H), wind: 0.35, ...o }); things.at(); return meera; };

  // 1  the neem tree: a parrot sings like at the opera and looks at us
  const c1 = Q('n1', 0.66);
  F.shot(0, c1, (t, k, age) => {
    court(t, { sun: LOW, at: B.at, size: 1.6, air: { density: 0.012, rays: 1.5 } }); bough.at(t, { left: 0.94, right: 0.94 }); gold.at(1); const a = B.yaw + 0.74, note = Math.max(pulse(t, -0.5, 1.10, 0.2), pulse(t, 1.24, 1.80, 0.12) * 0.85, pulse(t, 1.95, 2.95, 0.15));
    she(t, { yaw: B.yaw + 0.30, beak: 0.12 + 0.88 * note, neck: 0.45 + 0.2 * note, lean: -0.16 - 0.06 * note, nod: -0.46 * note, crest: 0.55 + 0.45 * note, look: B(0.55, 0.06, 1), eye: 1.05, low: 1.02, pupil: 0.5 - 0.1 * note, openL: 0.20 + 0.16 * note, openR: 0.20 + 0.16 * note, outL: 0.42, outR: 0.42, liftL: 0.16 * note, liftR: 0.16 * note, ruff: 0.35, fan: 0.4, blink: 0, glow: 0.22, gx: 0.05, gy: -0.18 * note });
    F.rimFor(bird.eye, { k: 1.05, key: 0.9, rim: 1.9, color: '#fff0c8', rimColor: '#ffe08a', reach: 1.5 }); around(t, B(0, 0.115, 0), lerp(0.92, 0.78, smooth(k)), a, -0.15, { fov: 27, shift: V(0, -0.032, 0), hand: 0.004 }); return { exposure: 1.26, bloom: 0.95, dof: 0.45, tint: '#fff6e2' };
  });

  // 2  the class from above: eleven empty mats
  F.shot(c1, T('n2'), (t, k) => {
    court(t, { size: 7.5 }); klass(t, { look: C(0, 1.6, 0), lookK: 0.5 }); reading(t, { lite: true });
    F.cam(t, C(-1.1 + 0.25 * k, 7.6 - 0.3 * k, 10.2 - 0.2 * k), C(-0.15, 0.2, 2.0), { fov: 40, hand: 0.02 }); return { exposure: 1.06, dof: 0.1 };
  });

  // 3  the register: his finger goes along the red marks to 74
  const c3 = Q('n2', 0.54);
  F.shot(T('n2'), c3, (t, k) => {
    court(t, { at: BOOK, size: 1.0 }); const u = lerp(0.36, 0.905, smooth(clamp((k - 0.06) / 0.66))), tap = pulse(k, 0.78, 0.92, 0.05), tip = book.spot(u, P.PAGE.today[1] + 0.005), wrist = tip.clone().add(R.dir(0.030, 0.070 + 0.012 * tap, 0.158)), over = C(0.02, 0, 0.10);
    teacher(t, { x: over.x, z: over.z, pose: 'idle', lean: [0.62, 0, 0], look: tip, hands: { right: { to: wrist, f: R.dir(-0.16, -0.42, -1), n: R.dir(-0.15, -1, 0.35), p: C.dir(-1, -0.2, -0.4), c: CURLS.point }, left: { to: C(0.38, 0.90, 0.42), f: C.dir(-0.5, -0.2, 1), n: V(0, -1, 0), c: CURLS.rest } } });
    const see = book.spot(lerp(0.40, 0.84, smooth(clamp((k - 0.05) / 0.66))), 0.63); F.rimFor(BOOK.clone().add(V(0, 0.1, 0)), { k: 0.6, rim: 0.3 }); F.cam(t, see.clone().add(R.dir(0, 0.37, 0.13)), see.clone().add(R.dir(0, 0, 0.012)), { fov: 40, roll: 0.05, hand: 0.004 }); return { exposure: 0.98, bloom: 0.35, dof: 0.35 };
  });

  // 4  the roof: the iron door does not open
  F.shot(c3, T('n3'), (t, k, age) => {
    const pull = Math.max(pulse(age, 0.10, 0.62, 0.1), pulse(age, 0.80, 1.35, 0.1), 0.9 * pulse(age, 1.55, 1.95, 0.1)), rest = ss(1.95, 2.3, age); roof(t, { rattle: pull, size: 3, at: V(-1.8, 1, -1.8) }); const h = door.handle(), p = V(-2.20 + 0.09 * pull, 0, -2.18);
    boy(t, { x: p.x, z: p.z, yaw: -HALF + 0.34, blend: ['stand', 'idle', rest], lean: [-0.10 - 0.16 * pull, 0.1, 0], look: rest > 0.5 ? V(-1.5, 1.35, 0.4) : V(-2.6, 1.2, -1.4), face: ['determined', 'worried', rest], feet: { left: V(p.x - 0.28, 0, p.z + 0.12) }, breeze: 0.6 + pull, hands: { right: { to: h.clone().add(V(0.068, -0.01, 0.02)), f: V(-1, 0, 0.1), n: V(0, 0.1, -1), c: CURLS.fist, k: 1 }, left: { to: h.clone().add(V(0.078, -0.11, 0.05)), f: V(-1, 0.1, -0.2), n: V(0, 0.2, -1), c: CURLS.fist, k: 1 - 0.75 * rest } } });
    F.shake(t, c3 + 0.12, 0.05, 0.5); F.shake(t, c3 + 0.82, 0.05, 0.5); F.shake(t, c3 + 1.57, 0.035, 0.4); const hd = prince.head(); F.rimFor(hd, { k: 1.1 }); F.cam(t, [-1.42, 1.40, 0.36], [-2.20, 1.20, -2.10], { fov: 38, hand: 0.03, focus: hd }); return { exposure: 1.1 };
  });

  // 5  over his shoulder: the class is as small as a chess board
  const c5 = Q('n3', 0.70), HIGH = V(0.35, 7.6, 12.0);
  F.shot(T('n3'), c5, (t, k) => {
    court(t, { size: 8, at: V(0.6, 3, 4) }); F.focus(V(0.6, 5, 7), 11); klass(t, { look: C(0, 1.6, 0) }); reading(t, { lite: true }); place(wall, V(HIGH.x, HIGH.y, HIGH.z - 0.46)); const lift = smooth(k);
    prince.at(t, { x: HIGH.x, y: HIGH.y, z: HIGH.z, yaw: Math.PI - 0.06, pose: 'stand', lean: [0.24, 0, 0], look: C(0, 0.4, 2.4), face: 'worried', wind: 0.6, hands: { left: { to: V(HIGH.x - 0.42, HIGH.y + 1.045, HIGH.z - 0.33), f: V(0.3, -0.12, -1), n: V(0, -1, 0), c: CURLS.rest }, right: { to: V(HIGH.x + 0.42, HIGH.y + 1.045, HIGH.z - 0.33), f: V(-0.3, -0.12, -1), n: V(0, -1, 0), c: CURLS.rest } } });
    F.rimFor(prince.head(), { k: 0.8, face: 0.5 }); F.cam(t, [HIGH.x + 0.30, HIGH.y + 2.72 + 0.12 * lift, HIGH.z + 0.52 - 0.06 * lift], [0.42, 0, 3.0], { fov: 54, hand: 0.02, focus: C(0, 0.4, 2.4) }); return { exposure: 1.05, dof: 0.18 };
  });

  // 6  he opens his mouth to shout and closes it again
  const EDGE = V(1.35, 0, -4.78);
  F.shot(c5, T('n4'), (t, k, age) => {
    const wide = pulse(age, 0.28, 1.02, 0.22), give = ss(1.05, 1.6, age); roof(t, { at: V(EDGE.x, 1.2, EDGE.z), size: 1.6, sun: [0.55, 0.6, -0.58] }); boy(t, { x: EDGE.x, z: EDGE.z, yaw: Math.PI - 0.55, pose: 'stand', lean: [0.16 + 0.05 * wide - 0.04 * give, 0, 0], look: V(-1.4, 0.2 - 0.5 * give, -9), face: wide > 0.02 || give < 0.5 ? { worried: 0.7, MTH_A: 0.75 * wide } : { sad: 0.6, worried: 0.3 }, wind: 0.7, hands: { left: { to: V(EDGE.x - 0.32, 1.045, EDGE.z - 0.30), f: V(0.2, -0.1, -1), n: V(0, -1, 0), c: CURLS.rest }, right: { to: V(EDGE.x + 0.30, 1.045, EDGE.z - 0.30), f: V(-0.2, -0.1, -1), n: V(0, -1, 0), c: CURLS.rest } } });
    const h = prince.head(); F.rimFor(h, { k: 1.1, face: 1.2 }); around(t, h, lerp(1.10, 1.03, k), Math.PI - 0.95, 0.0, { fov: 30, shift: V(0.026, -0.030, 0.036) }); return { exposure: 1.06, dof: 0.45 };
  });

  // 7a  two leaves part: one amber eye
  const c7 = Q('n4', 0.52);
  F.shot(T('n4'), c7, (t, k, age) => {
    court(t, { sun: LOW, at: B.at, size: 1.2, air: { density: 0.010, rays: 1.2 } }); const o = smooth(clamp((age - 0.22) / 0.65)); bough.at(t, { left: 0.10 + 0.46 * o, right: 0.04 + 0.56 * smooth(clamp((age - 0.32) / 0.65)) }); gold.at(0.8);
    she(t, { gy: -0.25, eye: 0.95 + 0.15 * o, neck: 0.4, lean: 0.24, crouch: 0.4, crest: 0.3 + 0.4 * o, pupil: lerp(0.62, 0.40, o), cock: 0.22 * smooth(clamp((age - 0.95) / 0.3)), blink: 0, yaw: B.yaw + 1.0, look: B(1.2, -0.55, 0.62) });
    F.rimFor(bird.eye, { k: 0.9, key: 0.9, rim: 1.4, rimColor: '#ffe08a', reach: 1.3 }); around(t, bird.eye, 0.47, B.yaw + 0.06, -0.03, { fov: 25, shift: B.dir(-0.012, -0.016, 0), hand: 0.003 }); return { exposure: 1.18, bloom: 0.8, dof: 0.35 };
  });
  // 7b  what she sees: a very smooth head
  F.shot(c7, T('p1'), (t, k) => {
    court(t, { leaves: false, at: C(0.1, 1, 0.8), size: 2.4 }); reading(t, { nod: 0.10 * smooth(k) }); shine.at(sir.onFace(0.02, 0.118, -0.045), pulse(k, 0.28, 0.80, 0.16));
    const h = sir.head(); F.rimFor(h.clone().add(V(0, 0.1, 0)), { k: 0.7, rim: 1.0 }); F.cam(t, B(0.02, 0.25 - 0.12 * k, 0.10), h.clone().add(C.dir(-0.02, 0, 0.17)), { fov: 31, roll: 0.10 - 0.05 * k, hand: 0.006, focus: h }); return { exposure: 1.10, dof: 0.24 };
  });

  // 8a  present ...
  const c8 = Q('p1', 0.55);
  F.shot(T('p1'), c8, (t, k) => {
    court(t, { sun: LOW, at: B.at, size: 1.2 }); bough.at(t, { near: false }); gold.at(1); she(t, { say: F.saying('parrot', t), look: C(0.3, 1.7, 1.2), neck: 0.55, crest: 0.6, nod: -0.05, eye: 1.0, yaw: B.yaw - 0.55, blink: 0, lean: 0.06 });
    F.rimFor(bird.eye, { k: 0.95, key: 0.9, rim: 1.5, rimColor: '#ffe08a', reach: 1.3 }); around(t, B(0, 0.128, 0), 0.66, B.yaw - 0.88, -0.045, { fov: 27, hand: 0.003, shift: V(Math.cos(B.yaw - 0.88), 0, -Math.sin(B.yaw - 0.88)).multiplyScalar(0.022) }); return { exposure: 1.1, bloom: 0.7, dof: 0.42 };
  });
  // 8b  ... and a neat P beside his name
  F.shot(c8, T('n5'), (t, k, age) => {
    court(t, { at: BOOK, size: 1.0 }); const w = clamp((age - 0.10) / 0.52), up = smooth(clamp((age - 0.70) / 0.2)); book.at(w); const tip = book.tip(w).add(R.dir(0.02 * up, 0.03 * up, 0.01 * up)), d = R.dir(0.62, 0.72, 0.30).normalize(), wrist = tip.clone().add(R.dir(0.128, 0.072, 0.052)), over = C(0.10, 0, 0.10);
    teacher(t, { x: over.x, z: over.z, pose: 'idle', lean: [0.62, 0, 0], look: tip, hands: { right: { to: wrist, f: R.dir(-0.66, -0.24, -0.70), n: R.dir(-0.40, -0.86, 0.1), p: C.dir(-1, -0.2, -0.4), c: CURLS.pen }, left: { to: C(0.38, 0.90, 0.42), f: C.dir(-0.5, -0.2, 1), n: V(0, -1, 0), c: CURLS.rest } } });
    pen.root.visible = true; pen.root.position.copy(tip); pen.root.quaternion.setFromUnitVectors(UP, d); F.rimFor(BOOK.clone().add(V(0, 0.1, 0)), { k: 0.6, rim: 0.3 }); const see = book.spot(0.20, 0.60); F.cam(t, see.clone().add(R.dir(0, 0.30, 0.11)), see.clone().add(R.dir(0, 0, 0.016)), { fov: 36, roll: -0.06, hand: 0.003 }); return { exposure: 0.98, bloom: 0.35, dof: 0.3 };
  });

  // 9  he has stopped breathing; the smile starts
  F.shot(T('n5'), T('p2'), (t, k, age) => {
    roof(t, { at: V(EDGE.x, 1.2, EDGE.z), size: 1.6, sun: [0.55, 0.6, -0.58] }); const s = smooth(clamp((age - 0.55) / 0.9)), hand = smooth(clamp((age - 1.45) / 0.45)); boy(t, { x: EDGE.x, z: EDGE.z, yaw: Math.PI + 0.75, pose: 'stand', lean: [0.10, 0, 0], look: V(-1.4, 0.2, -9), lookK: 0.8, face: s < 0.01 ? { shock: 0.55 } : [{ shock: 0.55 }, { happy: 0.5, awe: 0.45, worried: 0.25 }, s], blink: age < 0.6 ? 0 : undefined, wind: 0.5 });
    const f = prince.onFace(-0.118, -0.118, 0.100); if (hand > 0) boy(t, { x: EDGE.x, z: EDGE.z, yaw: Math.PI + 0.75, pose: 'stand', lean: [0.10 + 0.05 * hand, 0, 0], look: V(-1.4, 0.2, -9), lookK: 0.8, face: { happy: 0.5 + 0.2 * hand, awe: 0.45, worried: 0.25 * (1 - hand), MTH_Joy: 0.25 * hand }, wind: 0.5, hands: { right: { to: f, f: prince.faceDir(0.95, 0.28, 0.06), n: prince.faceDir(0, 0.1, -1), c: [0.2, 0.18, 0.18, 0.22, 0.28], k: hand } } });
    const h = prince.head(); F.rimFor(h, { k: 1.15, face: 1.2 }); around(t, h, lerp(0.98, 0.76, smooth(k)), Math.PI + 1.10, -0.01, { fov: 30, shift: V(0, -0.045, 0) }); return { exposure: 1.08, dof: 0.45 };
  });

  // 10  three students, one bird
  const a10 = T('p2'), b10 = Q('p2', 0.41), d10 = Q('p2', 0.77);
  const face10 = (t, o, a, d, h, shift) => { court(t, { sun: LOW, at: B.at, size: 1.2 }); bough.at(t, { left: 0.97, right: 0.97 }); gold.at(1); she(t, { say: F.saying('parrot', t), blink: 0, ...o }); F.rimFor(bird.eye, { k: 1.0, key: 0.95, rim: 1.5, rimColor: '#ffe08a', reach: 1.3 }); around(t, B(0, 0.135, 0), d, B.yaw + a, h, { fov: 27, hand: 0.003, shift }); return { exposure: 1.1, bloom: 0.7, dof: 0.42 }; };
  F.shot(a10, b10, (t, k, age) => face10(t, { neck: 1.9 * outBack(clamp(age / 0.2)), look: B(1.2, 0.35, 0.9), eye: 1.12, crest: 0.95, pupil: 0.36, yaw: B.yaw + 0.25 }, 0.42, 0.62, 0.02, V(0, 0.012, 0)));
  F.shot(b10, d10, (t, k, age) => face10(t, { neck: -0.8, look: B(-1.0, 0.0, 0.9), eye: 0.52, low: 0.35, bend: -0.05, crest: 0.05, ruff: 0.7, crouch: 0.9, cock: -0.32, nod: 0.12, pupil: 0.62, yaw: B.yaw - 0.35 }, -0.25, 0.53, -0.035, V(-0.020 * Math.cos(B.yaw - 0.25), -0.022, 0.020 * Math.sin(B.yaw - 0.25))));
  F.shot(d10, T('n6'), (t, k, age) => face10(t, { neck: 0.9, look: B(0.1, 1.0, 1.0), lean: -0.34, eye: 1.0, crest: 0.8, ruff: 0.55, openL: 0.12, openR: 0.12, outL: 0.5, outR: 0.5, chin: 0.2, tilt: 0.25, yaw: B.yaw + 0.05 }, 0.10, 0.72, -0.13, V(0, -0.005, 0)));

  // 11  full attendance: he has to sit down
  F.shot(T('n6'), T('n7'), (t, k, age) => {
    court(t, { at: C(0, 0.9, 0), size: 2.4 }); const sit = smooth(clamp((age - 0.15) / 0.95)), take = smooth(clamp((age - 1.05) / 0.5)), wipe = smooth(clamp((age - 1.55) / 0.35)); const at = C(0, 0, lerp(0.12, -0.22, sit));
    const o = { x: at.x, z: at.z, pose: undefined, blend: ['stand', 'sit', sit], seat: 0.45, lean: [0.05 + 0.18 * Math.sin(sit * Math.PI), 0, 0], look: C(-0.6, 0.6, 3).lerp(C(0.35, 1.12, 1.4), wipe), face: ['tired', { smileCry: 0.65, happy: 0.35 }, smooth(clamp((age - 0.6) / 0.8))], tears: 0.35 * wipe }; teacher(t, { ...o, specs: 0 });
    const lens = sir.onFace(-0.075, -0.012, 0.045), chest = C(-0.02, 1.02, 0.12), hold = lens.clone().lerp(chest, wipe), rub = 0.012 * Math.sin(age * 15) * wipe; teacher(t, { ...o, specs: take > 0.55 ? 0 : 1, hands: { right: { to: hold.clone().add(C.dir(-0.07, -0.10, 0.02 + 0.03 * wipe)), f: C.dir(0.5, 0.8 - 0.5 * wipe, 0.12), n: C.dir(0.5, 0, -0.8), c: [0.6, 0.7, 0.8, 0.9, 0.9], k: take }, left: { to: chest.clone().add(C.dir(0.095 + rub, -0.08 + rub, 0.02)), f: C.dir(-0.75, 0.55, 0.2), n: C.dir(-0.3, 0.1, -0.9), c: [0.5, 0.6, 0.7, 0.8, 0.8], k: wipe } } });
    if (take > 0.55) { specs.root.visible = true; specs.root.position.copy(hold).add(C.dir(0.02, 0, 0.03)); specs.root.rotation.set(0.5 * wipe, C.yaw + 0.3, 0.12 + 0.2 * wipe); } const h = sir.head(); F.rimFor(h, { k: 1.0 }); F.cam(t, C(0.80, 0.99 - 0.02 * k, 2.05 - 0.15 * k), C(-0.02, 1.13 - 0.08 * sit, 0), { fov: 38, hand: 0.012, focus: h }); return { exposure: 1.06, dof: 0.35 };
  });

  // --- the corridor -------------------------------------------------------------------------------------------------------------------
  const horn = F.own(P.speaker()), ringsOf = F.own(P.rings()), S = frame(V(-5.2, 2.25, -9.76), HALF), VP = V(-2.13, 0.15, -9.42), FA = V(-1.62, 0.15, -10.45), FB = V(-1.20, 0.15, -10.75), film2 = F.own(P.phone(P.clip, { back: '#2f6fd0' }));
  S.set(horn); S.set(ringsOf); horn.root.visible = ringsOf.root.visible = false; const hall = (t) => { yard.at(t, { hour: 10.4, sky: { sun: [0.45, 0.55, 0.70], clouds: 0.35 }, air: { density: 0.012, rays: 0.8 } }); crown(true); F.lamp(0); F.lamp(1, V(-1.2, 2.9, -10.4), 1.6, '#ffe6b8', 7); F.on(horn); F.focus(V(-2, 1.4, -9.6), 4.2); };
  const spin = (t) => t * 10.5, tipOf = (p) => p.part('index3R').add(p.part('index3R').sub(p.part('index2R')).multiplyScalar(0.7));
  const duo = (t, o = {}) => { friend1.at(t, { x: FA.x, y: FA.y, z: FA.z, yaw: 0.35, pose: 'phone', face: 'laugh', lean: [0.05 + 0.03 * Math.sin(t * 9), 0, 0], look: V(-1.20, 1.25, -9.80), ...o.a }); friend2.at(t, { x: FB.x, y: FB.y, z: FB.z, yaw: -0.75, pose: 'laugh', face: 'laugh', look: V(-1.20, 1.28, -9.80), ...o.b }); if (o.phone !== false) { friend1.hold(film2, 'right', [0, 0.01, 0]); film2.at({ n: 0 }); } };
  const RELAX = { x: VP.x, y: VP.y, z: VP.z, yaw: 0.62, lean: [-0.10, 0.05, 0.13], face: 'smirk' }, lazy = (t) => ({ right: { to: V(VP.x - 0.05, 1.42, VP.z + 0.40), f: V(0.3, 0.9, 0.25), n: V(0.4, -0.1, -0.8), c: CURLS.point } });

  // 12  Veer spins the key of the roof on his finger
  F.shot(T('n7'), T('p3'), (t, k) => {
    hall(t); const ring = V(VP.x + 0.12, 1.60, VP.z + 0.46), glance = smooth(clamp((k - 0.50) / 0.12)); F.focus(V(-1.9, 1.5, -9.6), 2.2);
    veer.at(t, { ...RELAX, yaw: 0.20, pose: 'idle', look: ring.clone().lerp(V(-1.95, 1.62, -7.9), glance), tilt: -0.08 * glance, hands: { right: { to: V(VP.x + 0.09, 1.40, VP.z + 0.42), f: V(0.12, 0.97, 0.20), n: V(0.5, 0, -0.85), p: V(-0.9, -1, 0.2), c: CURLS.point } }, feet: { left: V(VP.x + 0.16, VP.y, VP.z + 0.12) } });
    duo(t, { a: { yaw: -0.10, look: ring }, b: { yaw: -0.35, look: ring, lite: true } }); const q = tipOf(veer), a = spin(t); key.root.visible = true; key.root.position.copy(q).add(V(0, -0.012, 0)); key.root.rotation.set(1.25, a, 0, 'YXZ');
    const h = veer.head(); F.rimFor(h, { k: 1.05 }); F.rimFor(friend1.head(), { k: 0.7 }); const x = lerp(-2.00, -1.84, smooth(k)); F.cam(t, [x, 1.58, -7.70 - 0.12 * k], [lerp(-1.93, -1.90, smooth(k)), 1.46, -9.5], { fov: 45, hand: 0.012, focus: h.clone().lerp(ring, 0.4) }); return { exposure: 1.1, dof: 0.30 };
  });

  // 13a  the voice of the head of department comes out of the old loudspeaker
  const c13 = Q('p3', 0.46);
  F.shot(T('p3'), c13, (t, k, age) => {
    hall(t); const up = smooth(clamp((age - 0.12) / 0.16)), turn = smooth(clamp((age - 0.45) / 0.3)), h0 = V(-5.2, 2.2, -9.8); veer.at(t, { x: VP.x + 0.05 * up, y: VP.y, z: VP.z - 0.10 * up, yaw: lerp(0.62, -0.9, turn), blend: ['idle', 'stand', up], lean: [lerp(-0.10, -0.07, up), 0, 0.13 * (1 - up)], face: ['smirk', 'scared', up], look: up > 0.5 ? h0 : V(-1.0, 1.35, -9.3), hands: { right: { ...lazy(t).right, k: 1 } } });
    duo(t, { a: { lite: true, face: ['laugh', 'shock', up], look: up > 0.5 ? h0 : undefined, pose: 'phone' }, b: { lite: true, face: ['laugh', 'shock', up], blend: ['laugh', 'stand', up], pose: undefined, look: h0 } }); const p = tipOf(veer); key.root.visible = true; key.root.position.copy(p).add(V(0, -0.012, 0)); key.root.rotation.set(1.25 * (1 - up), spin(Math.min(t, T('p3') + 0.2)), 0, 'YXZ');
    const loud = 0.5 + 0.5 * Math.sin(t * 22); ringsOf.at(age, 1); horn.root.scale.setScalar(1 + 0.018 * loud); F.shake(t, T('p3') + 0.08, 0.05, 0.8); F.shake(t, T('p3') + 0.75, 0.04, 0.8); F.rimFor(veer.head(), { k: 1.0 }); F.cam(t, [-7.15 + 0.12 * k, 0.72, -10.62], [-3.3, 1.72, -9.75], { fov: 58, hand: 0.015, focus: V(-3.4, 1.4, -9.6) }); return { exposure: 1.16, dof: 0.16 };
  });
  // 13b  she sits behind it; the key falls, he runs
  F.shot(c13, T('n8'), (t, k, age) => {
    hall(t); const go = smooth(clamp((age - 0.28) / 0.25)), dist = Math.max(0, age - 0.28) * 3.4 * go, home = V(VP.x + 0.05, VP.y, VP.z - 0.10), v = home.clone().add(V(dist, 0, -0.55 * go - 0.06 * dist)); veer.at(t, { x: v.x, y: v.y, z: v.z, yaw: lerp(-0.9, HALF, smooth(clamp((age - 0.10) / 0.35))), ...(age > 0.3 ? { walk: 3.6, dist } : { pose: 'stand' }), face: 'scared', lite: true });
    duo(t, { a: { lite: true, face: 'shock', look: v.clone().setY(1.5), pose: 'phone', x: FA.x + 0.1, z: FA.z - 0.40 }, b: { lite: true, face: 'shock', pose: 'stand', look: v.clone().setY(1.5), z: FB.z - 0.20 } }); const y0 = 1.62, fall = Math.max(0, age - 0.05), hit = Math.sqrt((y0 - 0.17) / 4.9), y = fall < hit ? y0 - 4.9 * fall * fall : 0.17 + Math.max(0, 0.9 * (fall - hit) - 4.9 * (fall - hit) ** 2); key.root.visible = true; key.root.position.set(VP.x - 0.35, y, VP.z - 0.42); key.root.rotation.set(fall * 9 * (fall < hit ? 1 : 0) + HALF, fall * 4 * (fall < hit ? 1 : 0), 0);
    const p = S(0.10, -0.065, -0.45), proud = smooth(clamp((t - E('p3') + 0.32) / 0.22)), eyeUs = S(0.26, 0.16, -1.05); she(t, { p, yaw: HALF + 0.70 + 0.50 * proud, scale: SCALE, say: F.saying('parrot', t), look: proud > 0.5 ? eyeUs : S(0.50, 0.03, -0.52), lean: 0.12 * (1 - proud), neck: 0.4, chin: 0.4 * (1 - proud), crest: 0.9, ruff: 0.4, tilt: 0.3 * (1 - proud), low: lerp(1, 0.6, proud), bend: -0.22 * proud, blink: 0 }); const loud = 0.5 + 0.5 * Math.sin(t * 22), on = F.saying('parrot', t) ? 1 : 0; ringsOf.at(age, on); horn.root.scale.setScalar(1 + 0.012 * loud * on);
    F.rimFor(bird.eye, { k: 0.95, reach: 1.6 }); F.rimFor(veer.head(), { k: 0.8 }); F.cam(t, eyeUs, S(0.10, -0.09, 0), { fov: 47, hand: 0.006, focus: bird.eye }); return { exposure: 1.16, dof: 0.12 };
  });

  // 14  the iron door opens: Meera
  F.shot(T('n8'), T('m1'), (t, k, age) => {
    const open = lerp(0.50, 1, outCubic(clamp(age / 0.60))), out = smooth(clamp((age - 0.18) / 1.0)), D = V(lerp(-2.50, M.x - 0.25, out), 0, lerp(-2.08, M.z, out)), still = Math.max(1 - smooth(clamp((age - 0.18) / 0.22)), smooth(clamp((out - 0.75) / 0.25))); roof(t, { open, size: 3.4, at: V(-1.4, 1, -1.9) }); const breath = Math.sin(age * 7) * (1 - 0.4 * k);
    rep(t, { x: D.x, z: D.z, yaw: HALF - 0.15, ...(out < 0.98 ? { walk: 1.1, dist: out * 0.95, blend: ['walk', 'idle', still] } : { pose: 'idle' }), lean: [0.10 + 0.035 * breath, 0, 0], face: { awe: 0.45, happy: 0.35, MTH_A: 0.14 + 0.10 * breath }, look: V(1.2, 1.55, -1.0), hands: { right: { to: V(D.x + 0.24, 1.22, D.z + 0.40), f: V(0.30, 0.90, 0.15), n: V(0.75, 0.1, 0.4), p: V(-0.3, -1, 0.5), c: CURLS.hold }, left: { to: V(D.x + 0.26, 1.10, D.z - 0.20), f: V(0.8, 0.45, 0.25), n: V(-0.3, 0.8, 0.4), p: V(0, -1, -0.5), c: CURLS.hold } } });
    meera.hold(key, 'right', [0, 0.03, 0.01]); key.root.visible = true; meera.hold(phone, 'left', [0, 0.01, 0]); phone.at({ s: 47 }); const h = meera.head(); F.rimFor(h, { k: 1.1, rim: 0.05 + 0.95 * smooth(clamp((out - 0.55) / 0.45)) }); F.cam(t, [0.95 - 0.2 * k, 1.42, -0.55], [-2.0 + 0.40 * out, 1.20, -1.86 + 0.02 * out], { fov: 41, hand: 0.018, focus: h }); return { exposure: 1.1 };
  });

  // 15  she counts the facts; the last finger is for herself
  const c15 = Q('m1', 0.60), PALM = V(M.x + 0.30, 1.20, M.z - 0.05);
  const counting = (t) => { const n = t < Q('m1', 0.26) ? 0 : t < Q('m1', 0.60) ? 1 : 2; return n; };
  F.shot(T('m1'), c15, (t, k, age) => {
    roof(t, { open: 1, size: 2.4, at: V(-1.1, 1.2, -1.9) }); const n = counting(t), y = yawTo(M, H), f = frame(V(M.x, 0, M.z), y), palm = f(0.040, 1.185, 0.33), tap = 0.02 * Math.abs(Math.sin(age * 5)), tip = f(0.036 - 0.022 * n, 1.318 - 0.012 * n, 0.345); rep(t, { pose: 'idle', say: F.saying('meera', t), face: { neutral: 0.7, happy: 0.2 }, look: headOf(H), nod: 0.04 * Math.sin(age * 6), hands: { left: { to: palm, f: f.dir(-0.18, 1, 0.12), n: f.dir(-0.55, 0.1, -0.85), p: f.dir(0.6, -1, 0), c: [0.2, n > 0 ? 0 : 0.1, n > 0 ? 0.05 : 0.6, 0.9, 1.0] }, right: { to: tip.clone().add(f.dir(-0.135, -0.055 + tap, 0.02)), f: f.dir(0.95, 0.30, -0.1), n: f.dir(0.1, -0.3, -0.9), p: f.dir(-0.6, -1, 0), c: CURLS.point } } });
    const h = meera.head(); F.rimFor(h, { k: 1.15 }); around(t, h, lerp(1.28, 1.20, k), y - 0.30, -0.02, { fov: 32, shift: V(0, -0.13, 0) }); return { exposure: 1.08, dof: 0.42 };
  });
  F.shot(c15, T('p4'), (t, k, age) => {
    roof(t, { open: 1, size: 2.0, at: V(-1.1, 1.2, -1.9) }); const y = yawTo(M, H), f = frame(V(M.x, 0, M.z), y), me = smooth(clamp((age - 0.05) / 0.28)); rep(t, { pose: 'idle', say: F.saying('meera', t), face: { angry: 0, determined: 0.35, happy: 0.25 }, look: headOf(H), nod: -0.05 * me, tilt: 0.08, hands: { right: { to: f(-0.10, 1.22, 0.36).lerp(f(-0.055, 1.300, 0.300), me), f: f.dir(0.42, 0.10, -0.90), n: f.dir(0.85, -0.25, 0.4), p: f.dir(-0.9, -0.8, 0.2), c: CURLS.point, k: 1 }, left: { to: f(0.16, 1.02, 0.30), f: f.dir(-0.4, 0.5, 0.6), n: f.dir(-0.5, 0.6, -0.5), c: CURLS.rest } } });
    const h = meera.head(); F.rimFor(h, { k: 1.15 }); around(t, h, lerp(0.92, 0.86, k), y + 0.42, 0.0, { fov: 30, shift: V(0, -0.075, 0) }); return { exposure: 1.08, dof: 0.45 };
  });

  // 16  the bird asks, Meera thinks
  F.shot(T('p4'), T('m2'), (t, k, age) => {
    const MB = V(-0.84, 0, -2.44); roof(t, { open: 1, size: 3, at: V(-0.6, 1.2, -2.4) }); const land = smooth(clamp(age / 0.38)), y = yawTo(M, TOP) * 1, ask = age > 0.55; const p = TOP.clone().lerp(TOP.clone().add(V(0.7, 0.75, 0.5)), 1 - land); she(t, { p, yaw: -0.78, ...(land < 0.97 ? { act: 'flap' } : { act: 'tilt', from: 'flap', since: T('p4') + 0.38, fromSince: T('p4'), over: 0.25 }), say: F.saying('parrot', t), look: ask ? V(MB.x + 0.20, 1.52, MB.z + 0.42) : V(-0.6, 1.5, -1.0), scale: SCALE * 1.05, flat: false });
    rep(t, { x: MB.x, z: MB.z, pose: 'idle', yaw: yawTo(MB, TOP) - 0.85, look: bird.eye.clone().add(V(-0.12, 0, 0.42)), face: age < 1.7 ? { neutral: 1 } : { neutral: 0.6, soft: 0.3, gaze: [0.18, 0.16] }, tilt: 0.10 * smooth(clamp((age - 1.4) / 0.5)), hands: { right: { to: V(MB.x + 0.16, 1.27, MB.z + 0.27), f: V(-0.25, 0.9, -0.45), n: V(-0.2, 0.3, -0.9), p: V(0.2, -1, 0.5), c: CURLS.point, k: smooth(clamp((age - 1.3) / 0.5)) } } });
    const h = meera.head(); F.rimFor(bird.chest, { k: 0.9, reach: 1.8 }); F.rimFor(h, { k: 1.1 }); F.cam(t, [-0.42, 1.52, 0.34 - 0.16 * k], [-0.50, 1.33, -2.40], { fov: 38, hand: 0.012, focus: h.clone().lerp(bird.eye, 0.5) }); return { exposure: 1.08, dof: 0.22 };
  });

  // 17  for her it is clear as water
  F.shot(T('m2'), T('n9'), (t, k, age) => {
    roof(t, { open: 1, size: 1.8, at: V(M.x, 1.3, M.z), sun: [0.25, 0.42, -0.87], air: { rays: 1.2 } }); const y = yawTo(M, V(-1.08, 0, -0.6)), s = pulse(age, 0.35, 1.15, 0.25), warm = smooth(clamp((t - Q('m2', 0.55)) / 0.5)), f = frame(V(M.x, 0, M.z), y); rep(t, { yaw: y, pose: 'idle', say: F.saying('meera', t), look: headOf(V(-0.72, 0, -0.5), 1.55), face: [{ neutral: 0.6, happy: 0.2 }, { happy: 0.75, soft: 0.4 }, warm], lean: [0, 0, 0.03 * s], tilt: 0.10 * s + 0.05 * warm, hands: { right: { to: f(-0.30, 1.13 + 0.05 * s, 0.26), f: f.dir(-0.55, 0.25, 0.75), n: f.dir(0.1, 0.95, -0.1), p: f.dir(-0.4, -1, -0.2), c: CURLS.open, k: 0.35 + 0.65 * s }, left: { to: f(0.30, 1.13 + 0.05 * s, 0.26), f: f.dir(0.55, 0.25, 0.75), n: f.dir(-0.1, 0.95, -0.1), p: f.dir(0.4, -1, -0.2), c: CURLS.open, k: 0.35 + 0.65 * s } } });
    const h = meera.head(); F.rimFor(h, { k: 1.15, rim: 1.5, rimColor: '#ffe9b0' }); around(t, h, lerp(1.10, 0.96, smooth(k)), y - 0.10, -0.05, { fov: 31, shift: V(0, -0.085, 0) }); return { exposure: 1.1, bloom: 0.75, dof: 0.45 };
  });

  // 18  he looks at the town, so that they do not see his eyes
  F.shot(T('n9'), T('n10'), (t, k, age) => {
    const E2 = V(1.35, 0, -4.80); roof(t, { open: 1, size: 1.7, at: V(E2.x, 1.2, E2.z), sun: [0.66, 0.36, -0.66], air: { rays: 1.1 }, wind: 0.7 }); const swallow = smooth(clamp((age - 1.6) / 0.9)); boy(t, { x: E2.x, z: E2.z, yaw: Math.PI, pose: 'stand', lean: [0.10, 0, 0], look: V(E2.x - 1.2, 1.35, -14), face: [{ soft: 0.45, sad: 0.35 }, { smileCry: 0.55, soft: 0.45 }, swallow], wind: 0.45, turnCard: 0.9 * Math.sin(age * 0.9), breeze: 0.8, hands: { left: { to: V(E2.x - 0.32, 1.045, E2.z - 0.28), f: V(0.2, -0.1, -1), n: V(0, -1, 0), c: CURLS.rest }, right: { to: V(E2.x + 0.30, 1.045, E2.z - 0.28), f: V(-0.2, -0.1, -1), n: V(0, -1, 0), c: CURLS.rest } } });
    const h = prince.head(); F.rimFor(h, { k: 1.1, face: 1.1, rimColor: '#ffe9b0' }); F.cam(t, [h.x - 1.16 + 0.05 * k, h.y - 0.03, h.z + 0.02], [h.x + 0.02, h.y - 0.12, h.z + 0.035], { fov: 33, hand: 0.006, focus: h }); return { exposure: 1.08, bloom: 0.75, dof: 0.45 };
  });

  // --- the film on every phone ----------------------------------------------------------------------------------------------------------
  const shotOfHer = { root: bough.root, at(t) { yard.root.visible = true; F.sky({ hour: 10.3, sun: [0.30, 0.50, -0.80], clouds: 0.3 }); F.focus(B.at, 1.6); bough.at(t, { left: 1, right: 1 }); she(t, { beak: 0.8, neck: 0.8, crest: 0.8, look: B(-0.2, -0.3, 2), openL: 0.2, openR: 0.2, outL: 0.4, outR: 0.4, blink: 0 }); F.rimFor(bird.eye, { k: 1, reach: 1.6 }); } };
  const clipPicture = snapshot(F, shotOfHer, { cam: { from: B(0.12, 0.06, 1.05).toArray(), look: B(0, 0.055, 0).toArray(), fov: 27 }, t: 2, size: 640, more: [yard.root, bird.root] }); clipPicture.repeat.set(0.474, 1); clipPicture.offset.set(0.263, 0);

  // 19a  Meera has filmed it
  const MAT = P.seat(P.CLASS.meera), SEATED = C(MAT.x, 0.014, MAT.z), c19 = Q('n10', 0.42);
  F.shot(T('n10'), c19, (t, k) => {
    court(t, { at: C(MAT.x, 0.8, MAT.z - 0.5), size: 3.4, sun: LOW }); reading(t); const f = frame(SEATED, C.yaw + Math.PI + 0.12), up = f(-0.13, 0.94, 0.33), eye = f(-0.30, 0.80, -0.52), face = eye.clone().sub(up).normalize(), along = V(0, 1, 0).addScaledVector(face, -face.y).normalize();
    meera.at(t, { x: SEATED.x, y: SEATED.y, z: SEATED.z, yaw: f.yaw, pose: 'dkCross', look: up.clone().add(V(0, 0.10, 0)), face: { happy: 0.5, awe: 0.3 }, hands: { right: { to: up.clone().addScaledVector(along, -0.135), f: along, n: face, p: f.dir(-0.7, -1, 0), c: PALM_UP } } }); things.at();
    meera.hold(phone, 'right', [0, 0.050, 0.004]); phone.at({ s: 12 + Math.floor(k * 1.6) }, { picture: clipPicture }); F.rimFor(meera.head(), { k: 0.9, rimColor: '#ffe08a' }); F.cam(t, eye, f(-0.072, 0.875, 0.33), { fov: 31, hand: 0.012, focus: phone.root.position }); return { exposure: 1.08, bloom: 0.7, dof: 0.35 };
  });

  // --- the canteen -----------------------------------------------------------------------------------------------------------------------
  const TABLE = V(5.5, 0.7695, -4.0), steel = F.own(P.steelTable()), talk = F.own(P.phone(P.chat, { back: '#2b2f3a' })), glass = F.own(P.glassScreen()), fan = F.own(P.fan()); place(steel, TABLE, 0.4); steel.root.visible = false;
  const canteen = (t, { dim = 1 } = {}) => { yard.at(t, { hour: 13, sky: { sun: [0.30, 0.86, 0.35], clouds: 0.35 }, air: { density: 0.006, rays: 0.4 } }); crown(true); F.lamp(0, V(7.4, 2.4, -5.4), 1.6 * dim, '#ffb765', 6); F.lamp(1); F.focus(V(5.6, 0.8, -4.6), 3.2); F.on(steel); fan.at(t); place(fan, V(5.75, 2.55, -5.1)); };
  // 19b  forty thousand by lunch
  F.shot(c19, T('n11'), (t, k, age) => {
    canteen(t); const n = Math.round(lerp(1200, 40000, Math.pow(smooth(clamp((t - c19) / (Q('n10', 0.80) - c19))), 1.6)) / 1) , o = film2.root; F.focus(TABLE, 1.0); film2.at({ n: n >= 39900 ? 40000 : n }, { picture: clipPicture }); o.position.set(TABLE.x - 0.02, TABLE.y + 0.0205, TABLE.z + 0.02); o.rotation.set(-HALF, 0, 0.10, 'YXZ'); o.rotation.order = 'YXZ'; const p = o.position; F.rimFor(p.clone().add(V(0, 0.1, 0)), { k: 0.4 });
    F.cam(t, [p.x + 0.02, p.y + lerp(0.47, 0.375, smooth(k)), p.z + lerp(0.16, 0.12, smooth(k))], [p.x + 0.003, p.y, p.z + 0.018], { fov: 34, hand: 0.004 }); return { exposure: 0.98, bloom: 0.4, dof: 0.25 };
  });
  // 20  a new number without a name
  const c20 = Q('n11', 0.66), SIT = V(5.62, 0, -5.02);
  F.shot(T('n11'), c20, (t, k, age) => {
    canteen(t); const join = clamp((age - 0.75) / 0.30), me = { x: SIT.x, z: SIT.z, yaw: 0.05, pose: 'idle', face: 'worried' }, spot = V(SIT.x - 0.01, 1.24, SIT.z + 0.36); prince.at(t, { ...me, look: spot }); const eye = prince.head().add(V(0.0, 0.0, lerp(0.13, 0.155, k))), face = eye.clone().sub(spot).normalize(), along = V(0, 1, 0).addScaledVector(face, -face.y).normalize();
    prince.at(t, { ...me, look: spot, hands: { right: { to: spot.clone().addScaledVector(along, -0.135), f: along, n: face, p: V(-0.7, -1, 0), c: PALM_UP } } }); card.at(t, { wind: 0.1 }); prince.hold(talk, 'right', [0, 0.070, 0.009]); talk.at({ join: Math.round(join * 12) / 12 }); const c = talk.root.position.clone();
    F.focus(c, 1.0); F.cam(t, eye, c.clone().addScaledVector(along, -0.013), { fov: 40, hand: 0.003, focus: c }); return { exposure: 0.95, bloom: 0.4, dof: 0.4 };
  });
  // 21  all phones light up, all heads go down; only he looks up
  const POSE21 = V(5.75, 0, -5.15), room = F.own(await P.students(F, [[4.55, -6.35, 0.9], [5.10, -7.05, 0.35], [6.05, -7.10, -0.2], [6.85, -6.35, -0.8], [5.0, -8.0, 0.2], [6.5, -8.0, -0.3], [4.62, -5.40, 1.2]].map(([x, z, yaw], i) => ({ x, z, yaw, do: i % 3 === 1 ? 'dipCross' : 'dip', model: [0, 2, 1, 3][i % 4], beat: 0, id: i })), { seed: 9, shadow: false })), lit = F.own(P.phonesOf(room));
  F.shot(c20, T('s1'), (t, k, age) => {
    const all = smooth(clamp((age - 0.42) / 0.55)), on = ss(0.30, 0.36, age), up = smooth(clamp((age - 0.55) / 0.45)); canteen(t, { dim: 0.6 * (1 - 0.5 * on) }); room.at(all * 0.999, { lookK: 0, lit: lerp(1.0, 0.70, on) }); lit.at(all, on); const mine = V(POSE21.x - 0.05, 1.17, POSE21.z + 0.30);
    prince.at(t, { x: POSE21.x, z: POSE21.z, yaw: 0.0, pose: 'idle', face: ['neutral', 'worried', up], look: mine.clone().lerp(V(5.75 + 1.4 * Math.sin((age - 0.8) * 1.1), 1.42, -2.5), up), hands: { right: { to: mine.clone().add(V(-0.02, -0.09, -0.05)), f: V(0.12, 0.80, 0.55), n: V(0, 0.55, -0.80), p: V(-0.7, -1, 0), c: CURLS.hold }, left: { to: V(POSE21.x + 0.10, 1.05, POSE21.z + 0.25), f: V(-0.8, 0.35, 0.3), n: V(-0.1, 0.8, -0.5), p: V(0.7, -1, 0), c: CURLS.rest } } }); card.at(t, { wind: 0.1 }); prince.hold(talk, 'right', [0, 0.045, 0]); talk.at({ join: 1 });
    const s = prince.part('upperArmL').add(V(0.035, 0.070, 0.055)); she(t, { p: s, yaw: 0.10, scale: 1.25, look: V(4.6, 1.3, -3), breeze: 0.2, glow: 0.35, neck: 0.5 }); F.lamp(2, mine.clone().add(V(0, 0.03, -0.06)), 0.28 * on, '#a8d8ff', 1.2); F.rimFor(prince.head(), { k: 1.05, rimColor: '#a8d8ff' }); F.cam(t, [5.55, 1.72, lerp(-2.35, -1.55, smooth(k))], [5.72, 1.42, -5.4], { fov: 50, hand: 0.01, focus: prince.head() }); return { exposure: lerp(1.0, 0.80, on), bloom: 0.9, dof: 0.12 };
  });
  // 22  the message, letter by letter; in the dark glass he and the bird; her green light goes out
  const gone = Math.min(T('s1') + 2.55, tail - 1.0);
  F.shot(T('s1'), 1e9, (t, k, age) => {
    canteen(t, { dim: 0.5 }); const n = Math.floor(clamp((t - T('s1') - 0.12) / Math.max(0.6, E('s1') - T('s1') - 0.1)) * P.MESSAGE.length + 0.001), g = 1 - smooth(clamp((t - gone) / 0.35)), hush = smooth(clamp((t - gone - 0.1) / 0.5)); const at = V(5.75, 0, -5.15); prince.at(t, { x: at.x, z: at.z, yaw: 0, pose: 'phone', face: ['worried', { scared: 0.75, shock: 0.2 }, smooth(clamp((age - 0.9) / 0.6))], look: V(at.x, 1.22, at.z + 0.5), lookK: 0.8, blink: 0 }); card.at(t, { wind: 0.1 });
    const s = prince.part('upperArmL').add(V(0.0, 0.074, 0.0)); she(t, { p: s, yaw: -0.15, scale: 1.25, look: V(at.x, 1.2, at.z + 0.5), breeze: 0.1, glow: 1.3 * g, stars: 0.8 * g, neck: 0.4 - 0.8 * hush, crest: 0.5 - 0.4 * hush, crouch: 0.6 * hush, eye: 1.05, blink: 0 }); F.lamp(2, bird.eye.clone().add(V(-0.03, 0.12, 0.16)), 0.42 * g, GREEN, 2.4); const h = prince.head(); F.rimFor(h, { k: 1.0, color: '#cfe2ff', face: 1.4, rimColor: g > 0.5 ? GREEN : '#a8c8ff' });
    F.cam(t, [h.x + 0.075, h.y - 0.10, h.z + 1.06], [h.x + 0.075, h.y + 0.020, h.z], { fov: 40, hand: 0.004, focus: h }); glass.at(F.camera, n, n < P.MESSAGE.length || Math.floor(t * 2) % 2 === 0); return { exposure: 1.25, bloom: 0.8, dof: 0.12, vig: 0.45 };
  });

  return F.done();
}
