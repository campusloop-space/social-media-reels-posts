// Daksha, episode 4: One Tear. One room, one night of fever, one morning. The parrot plays doctor, then does what parrots cannot do.
// The bed stands on the left wall, his head towards the window wall (-z), his face up. When he lies, "up" of his face is -z and his left is +x.
import * as THREE from 'three';
import { V, lerp, clamp, ss, smooth, noise, inv, outBack, outCubic } from '/lib.js';
import { film } from '/cine/film.js';
import { person, POSES, CURLS } from '/cine/people.js';
import { parrot, burst } from '/cine/beings.js';

import { room } from '/cine/places.js';
import { clearRoom, door, ribbon, recolour, fewShadows, dinner, tower } from '/reels/dk-102-do-not-laugh/props.js';
import { phone } from '/reels/dk-103-present-sir/props.js';
import * as P from './props.js';

const GREEN = '#86ff8e', GOLD = '#ffc860', BLUE = '#7fc4ff';
const on = (A, o) => ({ ...A, ...o });
const wag = { a: 0 }, arm = { k: 0, to: 0 }; // set by the shot just before the pose is asked for
const lie = (t, b, o) => on(POSES.lie(t, b), { sp: [0.16 - 0.02 * Math.sin(t * 1.5), 0, 0], hd: [0.10, 0, 0], ...o });
Object.assign(POSES, {
  dkSick: (t, b) => lie(t, b),
  dkFinger: (t, b) => lie(t, b, { L: { e: 1, h: [0.106 + 0.012 * wag.a, -0.112, 0.080], p: [1, -1, -0.1], f: [-0.10 + 0.42 * wag.a, 1, 0.30], n: [-0.15, -0.25, 1], c: CURLS.point } }),
  dkTouch: (t, b) => lie(t, b, { L: { e: 1, h: [lerp(0.085, 0.138, arm.k), lerp(-0.055, -0.095, arm.k), lerp(0.090, 0.105, arm.k)], p: [1, -0.6, -0.3], f: [lerp(-0.80, -0.35, arm.k), lerp(0.75, 1, arm.k), lerp(-0.25, 0.1, arm.k)], n: [lerp(-0.2, -0.5, arm.k), lerp(-0.3, -0.1, arm.k), -1], c: CURLS.point } }),
  dkElbow: (t, b) => lie(t, b, { hipR: [-1.02, 0, 0], sp: [0.42, 0.16, -0.10], hd: [0.05, 0.1, 0.05], shr: [0.02, 0.10], L: { h: [0.03, -b.arm * 0.62, 0.17], p: [1, -0.2, -0.2], f: [-0.7, -0.5, 0.3], n: [0, -0.3, -1], c: CURLS.rest }, R: { g: 1, h: [b.sh + 0.10, 0.10, -0.12], p: [0.4, -0.2, -1], f: [-0.3, -0.1, 1], n: [0, -1, 0], c: CURLS.rest } }),
  dkMorning: (t, b) => lie(t, b, { L: { e: 1, h: [lerp(0.20, 0.140 + 0.010 * arm.to, arm.k), lerp(-0.26, 0.018 - 0.030 * arm.to, arm.k), lerp(0.04, 0.066 + 0.115 * arm.to, arm.k)], p: [1, -0.35, -0.55], f: [-0.9, lerp(0.8, 0.40, arm.k), lerp(-0.1, -0.20, arm.k)], n: [-0.1, -0.3, -1], c: [0.25, 0.30, 0.34, 0.42, 0.5] } }),
});

export async function build(ctx) {
  const F = await film(ctx, { hour: 1.4 }), { T, end, part } = F, own = (o) => F.own(o), S = F.film;
  const R = own(room(F)); clearRoom(R); P.clearBed(R); P.makeRoomOnShelf(R); const three = own(P.ghosts(R));
  const D = own(door()), food = own(dinner()), books = own(tower({ tall: 0.30, seed: 8 })), side = own(P.bedside()), shoes = own(P.wetShoes(V(-0.36, 0, 0.80))), wet = own(P.rain()), bird = own(parrot(F)), tie = ribbon(bird), prince = own(await person(F, 'prince')), star = await person(F, 'daksha');
  fewShadows(bird.root, 6); strip(prince); recolour(prince, 'vec3(0.035, 0.034, 0.045)', 'vec3(0.36, 0.35, 0.42)'); recolour(prince, 'vec3(0.42, 0.40, 0.40)', 'vec3(0.30, 0.29, 0.36)'); P.wetHair(prince); P.hairline(prince); const brow = { x: -0.004, y: 0.047, z: prince.w.front(0, prince.w.eyeC.y + 0.045) - prince.w.eyeC.z + 0.019 }, fringe = P.pressedHair(prince, brow), beads = P.sweat(prince), veins = P.roots(prince), stick = P.thermometer(bird), eyes = P.eyeLight(bird), nails = P.talons(bird);
  const LIE = { x: P.BED.x, y: P.BED.top, z: -0.70, yaw: 0, pose: 'dkSick' }, M = P.fabrics(), pil = own(P.pillow(M.cream)), fresh = own(P.pillow(M.fresh));

  // ---- the bed in five states: normal, pulled up to the nose, feet out, sitting up, morning
  const relief = P.reliefOf(prince, LIE), waist = P.reliefOf(prince, { ...LIE, pose: 'dkElbow' }, { keep: (v) => v.z > -0.86 });
  const cover = (map, edge, end, o = {}) => { const { a = M.blue, b = M.cream, c = M.quilt, gap = 0.15 } = o; return [own(P.lay(map, { edge, end, mat: a, lift: 0.006, drop: 0.30, seed: 3 })), own(P.lay(map, { edge, end: edge + 0.12, nv: 14, mat: b, lift: 0.014, drop: 0.29, seed: 3 })), own(P.lay(map, { edge: edge + gap, end: end - 0.02, mat: c, lift: 0.026, drop: 0.17, seed: 5 }))]; };
  const BEDS = { warm: cover(relief, -1.06, 0.39), nose: cover(relief, -1.225, 0.39, { gap: 0.10 }), feet: cover(relief, -1.06, 0.03), waist: cover(waist, -0.60, 0.39), day: cover(relief, -0.98, 0.39, { a: M.fresh, b: M.fresh, c: M.mint, gap: 0.12 }) };
  const cloth = own(P.foldedCloth()), watch = own(P.steelWatch(V(-0.858, P.BED.top + 0.006, -1.198), -0.80)), plume = own(P.feather(V(-0.838, P.BED.top + 0.004, -1.262), 0.55)), bulb = own(P.onion()), tear = own(P.drop()), spark = own(P.sparks(F)), ring = own(burst(F)), lights1 = own(P.farLights()), wave = own(P.sparks(F, 160, 9)), drops = own(P.puddles([[-0.012, 0.030, 0.0050], [0.004, 0.041, 0.0030], [-0.020, -0.034, 0.0042], [0.010, -0.044, 0.0060], [-0.026, 0.008, 0.0028], [0.018, 0.052, 0.0036]].map(([x, z, q]) => [P.SHELF.x + x, P.SHELF.z + z, q, P.SHELF.y - 0.0005]))), map = own(phone(P.clinic, { glow: 0.95 })), chat = own(phone(P.family, { glow: 1.0 })), big = own(phone(P.family, { w: 0.074, h: 0.156, glow: 0.95 }));

  // ---- helpers ----
  const HEAD_AT = V(-1.27, 0.0, 0), her = {};
  // the room at night. bed: which state of the bed; rain: clock and look of the drops outside
  const place = (t, { bed = 'warm', hours = 1.35, drops = {}, day = false, plate = false, wetShoes = false, doorSeen = true, tableSeen = true, ...o } = {}) => {
    R.at(t, { hour: 1.4, lamp: 0.85, fairy: 0.30, rain: 0.9, fan: 4, nest: true, wind: 0.5, ...o }); if (doorSeen) D.at(0, {}); F.on(...BEDS[bed], day ? fresh : pil); if (tableSeen) side.at({ hours, morning: day }); if (!day) wet.at(t, { k: 0.34, ...drops }); if (wetShoes) F.on(shoes); if (plate) { food.at(t, { plate: food.top, cover: food.top.clone().add(V(0, 0.026, 0)), steam: 0 }); F.on(books); }
    fringe.at(day); M.breathe(0.004 * Math.sin(t * 1.55), 0); star.root.visible = false; three.fan.visible = true; prince.w.eyeC && beads.at(0); veins.at(0, 0); stick.hide(); eyes.at(t, 0); nails.at(false);
  };
  const sick = (t, o = {}, { shiver = 0, sweat = 1 } = {}) => { const q = shiver * Math.sin(t * 47) * (0.6 + 0.4 * noise(t * 2.2, 3)); prince.at(t, { ...LIE, ...o, lean: [(o.lean?.[0] || 0) + 0.006 * q, o.lean?.[1] || 0, (o.lean?.[2] || 0) + 0.005 * q], tilt: (o.tilt || 0) + 0.010 * q, face: { blush: 1, ...(o.face || { tired: 1 }) } }); beads.at(sweat); if (shiver) M.breathe(0.004 * Math.sin(t * 1.55), 0.0022 * shiver); return prince.head(); };
  const light = (p, k = 0.5, color = GREEN, reach = 2.2) => F.lamp(3, p, k, color, reach);
  const parrotAt = (t, o, { k = 0.24, warm = 0, reach = 2.0, front = 0.28, color = null } = {}) => {
    const c = new THREE.Color(color || GREEN).lerp(new THREE.Color(GOLD), warm), glow = o.glow ?? 0.26; bird.U.uGlowC.value.set('#8dff86').lerp(new THREE.Color('#ffd070'), warm); bird.halo.material.color.copy(bird.U.uGlowC.value);
    const seen = o.look?.head ? o.look.head() : o.look; bird.at(t, { flat: true, stars: 0.6, glow, wind: 0.12, ...o, look: seen }); tie.at(t, {}); const loose = 1 + 0.075 * Math.max(0, (o.ruff || 0) - 0.5); tie.root.scale.set(loose, 1, loose); // the ribbon gives way when her feathers stand up
    if (k > 0) light(bird.chest.clone().add(V(Math.sin(o.yaw || 0) * front, 0.13, Math.cos(o.yaw || 0) * front)), k, '#' + c.getHexString(), reach); return bird;
  };
  const onQuilt = (x, z, bed = 'warm') => V(x, Math.max(BEDS[bed][0].top(x, z), z > BEDS[bed][2].userData.edge ? BEDS[bed][2].top(x, z) : 0), z); for (const l of Object.values(BEDS)) l[2].userData.edge = l[2].geometry.attributes.position.getZ(8 * 77 + 38);
  const CHEST = onQuilt(-1.27, -0.84), BOARD = V(-1.27, 0.835, -1.595), FOOT = V(-1.27, 0.533, 0.445), SILL = V(-0.088, R.spots.sill.y, -1.585), up = (p, x, y, z) => [p.x + x, p.y + y, p.z + z], talk = (who, t) => F.saying(who, t);
  const claw = (i, x, y, z, rx = 0) => { const g = bird.feet.g.children[i]; g.position.set(x, y, z); g.rotation.x = rx; g.updateMatrixWorld(true); }, rest = bird.feet.g.children.map((g) => ({ p: g.position.clone(), r: g.rotation.clone() })), feetRest = () => bird.feet.g.children.forEach((g, i) => { g.position.copy(rest[i].p); g.rotation.copy(rest[i].r); });

  // the stars of the tall woman, as he sees her from the pillow
  const EYES = V(-1.27, 0.80, -1.20), CEIL = V(-0.33, 1.60, -0.32), womanAt = V(-0.28, 0.10, -0.26), woman = own(P.starWoman(F, star, { x: womanAt.x, y: womanAt.y, z: womanAt.z, yaw: Math.atan2(EYES.x - womanAt.x, EYES.z - womanAt.z) + 0.30, pose: 'stand', look: EYES, wind: 0.2, tilt: 0.14 }, EYES, CEIL, 62)); console.error('stars', woman.count, 'chest', CHEST.toArray().map((x) => x.toFixed(3)).join(' '));

  // 1 ------------------------------------------------------------ from the pillow: the doctor, upside down, with a thermometer
  F.shot(0, T('n2'), (t, k, age) => {
    place(t, { lamp: 0.7, fairy: 1, doorSeen: false, tableSeen: false }); const us = ss(0.62, 0.74, age) * (1 - ss(1.34, 1.44, age)), near = ss(0.0, 0.55, age), shut = Math.sin(Math.PI * inv(0.50, 0.66, age)), beep = Math.floor(age / 0.32) % 2; // she reads the number, blinks, looks at us, and reads it again
    parrotAt(t, { perch: BOARD, act: 'wonder', lean: 0.60 + 0.05 * near + 0.02 * us, neck: 0.5 + 0.5 * near, nod: lerp(0.19, 0.06, us), look: EYES, eye: (1.05 + 0.08 * us) * (1 - 0.97 * shut), low: 1.0 - 0.6 * shut, tilt: -0.60, pupil: lerp(0.46, 0.60, us), gx: lerp(0.10 * Math.sin(t * 7), 0, us), gy: lerp(-0.25, 0.20, us), wet: 0.6, crest: 0.45 + 0.45 * us, beak: 0.12, life: 0.15, cock: lerp(-0.07, 0.12, us), blink: 0, glow: 0.30 }, { k: 0 }); stick.at({ up: true, roll: 0.05 + 0.03 * Math.sin(t * 3), light: age < 1.0 && beep ? 0.62 : 1 }); lights1.at(t);
    light(V(-1.12, 0.80, -1.26), 0.30, '#ffd9a0', 1.3); F.cam(t, [-1.275 + 0.012 * k, 0.765 - 0.010 * k, -1.275 + 0.012 * k], bird.head.localToWorld(V(0, 3.0, 3.2)).lerp(V(-1.27, 0.93, -1.525), 0.35), { fov: 34 - 3.5 * smooth(k), roll: Math.PI, hand: 0.008, focus: bird.eye }); return { exposure: 1.12, bloom: 0.5, dof: 0.03 };
  });
  // 2 ------------------------------------------------------------ red cheeks, wet hair, two blankets
  const nurse = part('n2', 0.30), monday = part('n2', 0.64);
  F.shot(T('n2'), nurse, (t, k) => {
    place(t, { doorSeen: false, tableSeen: false }); const h = sick(t, { face: { tired: 0.75, BRW_Sorrow: 0.9, MTH_Sorrow: 0.3, wet: 1, spark: 1.2, blush: 1 }, look: V(-1.10, 1.5, -0.7), lookK: 0.4 }, { shiver: 1 }); F.rimFor(h, { k: 0.60, side: 1, rimColor: '#ffb070' });
    parrotAt(t, { perch: BOARD.clone().add(V(0.20, 0, 0)), yaw: -0.35, act: 'sit', lean: 0.30, look: h, tilt: -0.4 }, { k: 0.16 }); F.cam(t, [lerp(-1.02, -1.12, k), 1.27, lerp(-0.70, -0.74, k)], [h.x + 0.012, h.y - 0.02, h.z + 0.075], { fov: 38, roll: 0.05, hand: 0.012, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  F.shot(nurse, monday, (t, k) => {
    place(t, { wetShoes: true, lamp: 0.95, fairy: 0.12 }); const h = sick(t, { face: { tired: 1 } }, { shiver: 0.6, sweat: 0 }); F.rimFor(h, { k: 0.6 }); parrotAt(t, { perch: BOARD.clone().add(V(0.12, 0, 0)), yaw: 0.2, act: 'sit', lean: 0.3, look: h }, { k: 0.25 });
    F.cam(t, [lerp(-0.06, -0.14, smooth(k)), 0.62, 1.58], [-0.66, 0.14, -0.55], { fov: 60, hand: 0.010, focus: lerp(0.85, 2.5, ss(0.30, 0.62, k)) }); return { exposure: 1.12, bloom: 0.55, dof: 0.02 };
  });
  // 3 ------------------------------------------------------------ the clinic opens on Monday
  F.shot(monday, T('p1'), (t, k, age) => {
    place(t, { lamp: 0.35, fairy: 0.2 }); const h = sick(t, { face: { tired: 1, wet: 1, BRW_Sorrow: 0.8 }, look: V(-1.05, 0.90, -1.15), lookK: 0.8 }, { shiver: 0.7 }); map.at({ on: ss(0, 0.12, age) > 0.5 ? 1 : 0.2 }); map.root.position.set(-1.090, 0.690, -1.225); map.root.rotation.set(-0.95, -0.06, 0.05, 'YXZ'); map.root.scale.setScalar(1.12);
    light(V(-1.13, 0.83, -1.10), 0.16, '#9fd0ff', 0.9); F.rimFor(h, { k: 0.45, face: 0.8 }); F.cam(t, [-1.095 + 0.01 * k, 0.985 - 0.012 * k, -0.93], [-1.118, 0.690, -1.215], { fov: 37, hand: 0.006, focus: map.root.position }); return { exposure: 0.98, bloom: 0.35, dof: 0.010 };
  });
  // 4 ------------------------------------------------------------ she scrolls: green hearts in her eyes, then the advice itself
  const advice = part('p1', 0.40), PH = V(-1.00, 0.0, -0.80), scrolls = (age) => { let s = 0; for (const a of [0.25, 0.75, 1.2, 1.55]) s += ss(a, a + 0.22, age); return s; };
  const phoneOnBed = (p, state) => { chat.at(state); chat.root.position.copy(p).add(V(0, 0.012, 0)); chat.root.rotation.set(-Math.PI / 2 + 0.10, 0, 0, 'YXZ'); };
  F.shot(T('p1'), advice, (t, k, age) => {
    place(t, { lamp: 0.35, fairy: 0.5, doorSeen: false, tableSeen: false }); const spot = onQuilt(-1.12, -0.80), s = scrolls(age); sick(t, { face: { tired: 1 } }, { shiver: 0.4, sweat: 0 }); phoneOnBed(spot.clone().add(V(0, 0, 0.10)), { scroll: Math.round(s * 24) / 24 }); parrotAt(t, { perch: spot, yaw: 0, act: 'talk', say: talk('parrot', t), look: spot.clone().add(V(0, 0.02, 0.19)), nod: -0.10, eye: 1.05, low: 1.05, pupil: 0.62, gy: -0.25, crest: 0.45, life: 0.3, glow: 0.05, blink: 0.4 }, { k: 0 });
    const sw = (age * 2.2) % 1; claw(0, rest[0].p.x + 0.2, 0.9 + 0.5 * Math.sin(sw * 6.28), rest[0].p.z + 2.2 + 1.0 * Math.cos(sw * 6.28), -0.3); eyes.at(s * 1.4 + age * 0.2, 1); light(V(-1.10, spot.y + 0.06, -0.60), 0.17, BLUE, 0.9); F.cam(t, up(spot, 0.10 - 0.04 * k, 0.085, 0.40), up(spot, 0.0, 0.083, 0.02), { fov: 27, hand: 0.006, focus: bird.eye }); return { exposure: 1.08, bloom: 0.55 };
  });
  const bigPhone = (t, { scroll, tap, near = 0 }) => { const c = V(-1.02, 0.92, -0.62), a = 0.20; big.at({ scroll: Math.round(scroll * 24) / 24, tap }); big.root.position.copy(c); big.root.rotation.set(-a, 0, 0, 'YXZ'); big.root.scale.setScalar(1.7); const n = V(0, Math.sin(a), Math.cos(a)); return { c, n, on: (x, y, z = 0) => V(x, y, z).applyEuler(big.root.rotation).add(c) }; };
  F.shot(advice, T('a1'), (t, k, age) => {
    place(t, { lamp: 0.5, fairy: 1 }); const q = bigPhone(t, { scroll: 2 + 2.0 * ss(0.0, 0.35, age) - 0.18 * (1 - ss(0.35, 0.6, age)) * ss(0.0, 0.35, age), tap: 0 }), e = q.on(0.043, 0.000, 0.045), sw = Math.sin(Math.PI * inv(0, 0.35, age)); parrotAt(t, { scale: 0.72, x: e.x, y: e.y - 0.0915, z: e.z, yaw: -0.75, act: 'talk', say: talk('parrot', t), look: ss(1.1, 1.2, age) > 0.5 ? q.on(-0.02, -0.02, 0.55) : q.on(-0.03, 0.06, 0.01), eye: 0.95, life: 0.3, crest: 0.6, glow: 0.14, nod: 0.10 * sw }, { k: 0.06 });
    F.cam(t, q.on(0.004, 0.014, 0.585 - 0.03 * k), q.on(0.006, 0.014, 0), { fov: 27.5, hand: 0.004, focus: q.c }); return { exposure: 1.05, bloom: 0.3 };
  });
  // 5 ------------------------------------------------------------ over the blanket: one nose, one finger
  F.shot(T('a1'), T('p2') - 0.04, (t, k, age) => {
    place(t, { bed: 'nose' }); wag.a = Math.sin(age * 9.5) * ss(0.12, 0.3, age) * (1 - ss(1.05, 1.3, age)); const h = sick(t, { pose: 'dkFinger', face: { tired: 0.7, BRW_Angry: 0.2, wet: 1 }, look: V(-1.15, 1.25, -0.45), lookK: 0.55 }, { shiver: 0.3 }); F.rimFor(h, { k: 0.9, side: 1, rimColor: '#ffc080' });
    F.cam(t, [-1.19, 0.985, -0.56 - 0.02 * k], [h.x + 0.022, h.y - 0.034, h.z + 0.02], { fov: 37, hand: 0.008, focus: h }); return { exposure: 1.1, bloom: 0.5, dof: 0.02 };
  });
  // 6 ------------------------------------------------------------ the case is closed: she points with her beak
  const closed = end('p2') + 0.28;
  F.shot(T('p2') - 0.04, closed, (t, k, age) => {
    place(t, { lamp: 0.5, fairy: 1 }); const q = bigPhone(t, { scroll: 4, tap: ss(0.45, 0.5, age) > 0.5 ? 1 : 0 }), hit = ss(0.28, 0.46, age), aim = q.on(0.012, 0.0600, 0.105), e = q.on(-0.108 + 0.022 * hit, 0.064, 0.040); parrotAt(t, { scale: 0.80, x: e.x, y: e.y - 0.088, z: e.z, yaw: 0.95, act: 'talk', gx: ss(1.38, 1.48, age) > 0.5 ? 0 : 0.28, say: talk('parrot', t), look: ss(1.38, 1.48, age) > 0.5 ? q.on(0.02, 0.06, 0.6) : aim, lean: 0.06 + 0.20 * hit, neck: 0.3 + 0.5 * hit, eye: 0.80, low: 0.62, crest: 0.8, life: 0.2, glow: 0.10, blink: 0.5 }, { k: 0.06 });
    F.cam(t, q.on(-0.018, 0.046, 0.60 - 0.02 * k), q.on(-0.018, 0.044, 0), { fov: 31, hand: 0.004, focus: q.c }); return { exposure: 1.05, bloom: 0.3 };
  });
  // 7 ------------------------------------------------------------ an hour later: two feet with two onions. A clean pause, then the verdict
  const smell = part('p3', 0.50), sock = own(P.socks());
  F.shot(closed, smell, (t, k, age) => {
    place(t, { bed: 'feet', hours: 2.5, lamp: 1, fairy: 0.6, doorSeen: false }); sick(t, { face: { sleep: 0.6, tired: 0.5 }, x: LIE.x }, { sweat: 0 }); hideFeet(prince); sock.at(t, 0.5 * ss(0.9, 1.1, age)); bulb.at(V(-1.115, 0.541, 0.33), 1.45, 0.5, 0.4); parrotAt(t, { perch: FOOT, act: 'sit', yaw: 2.7, look: V(-1.18, 0.68, 0.2), eye: 0.9, glow: 0.22, crest: 0.3 }, { k: 0 });
    bird.root.visible = false; F.rimFor(V(-1.27, 0.66, 0.2), { k: 0.8 }); F.cam(t, [-1.21, 0.765, 1.34 - 0.10 * smooth(k)], [-1.268, 0.655, 0.10], { fov: 32, hand: 0.006, focus: V(-1.27, 0.68, 0.22) }); return { exposure: 1.12, bloom: 0.45, dof: 0.02 };
  });
  F.shot(smell, T('n3'), (t, k, age) => {
    place(t, { bed: 'feet', hours: 2.5, lamp: 1, fairy: 0.7, doorSeen: false }); const h = sick(t, { lite: true, face: { tired: 1 }, look: FOOT }, { sweat: 0 }); hideFeet(prince); sock.at(t, 1); const back = ss(0.30, 0.52, age), away = ss(0.95, 1.1, age); parrotAt(t, { x: -1.10 + 0.07 * back, y: FOOT.y, z: FOOT.z, yaw: 0.35 + 0.35 * away, act: 'talk', say: talk('parrot', t), look: away > 0.5 ? V(-0.70, 0.72, 1.4) : V(-1.20, 0.68, 0.22), crouch: 0.3, lean: -0.22 * back, chin: -0.4 * back, eye: lerp(0.95, 0.46, back), low: lerp(1, 0.50, back), bend: -0.1, tilt: 0.3 * back, crest: lerp(0.7, 0.05, back), ruff: 0.4 * back, neck: 0.5 * back, openL: 0.18 * back, outL: 0.8 * back, liftL: 0.5 * back, life: 0.3, rise: 1.2 * Math.sin(Math.PI * inv(0.30, 0.52, age)) }, { k: 0.2 });
    F.cam(t, [-1.075, 0.675, 1.04], [-1.062, 0.632, 0.30], { fov: 33, hand: 0.006, focus: bird.eye }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 8 ------------------------------------------------------------ the laugh does not arrive
  const dark = part('n3', 0.57);
  F.shot(T('n3'), dark, (t, k, age) => {
    const smile = ss(0.25, 0.7, age) * (1 - ss(0.95, 1.7, age)), shut = ss(1.25, 1.65, age) * (1 - 0.55 * ss(1.72, 1.82, age) * (1 - ss(1.9, 2.15, age))); place(t, { lamp: 1, fairy: 0.9, fan: 3 }); const h = sick(t, { turn: -0.50, face: { happy: 0.85 * smile, tired: 1 - 0.6 * smile, wet: 1, spark: 1.2 }, blink: shut, gaze: [-0.10, 0] }); F.rimFor(h, { k: 0.75, side: -1, rimColor: '#ffb860' });
    F.cam(t, [-1.98 + 0.03 * k, 1.00, -1.02], [h.x, h.y + 0.035, h.z + 0.02], { fov: 41, roll: 0.08 * smooth(k), hand: 0.010, focus: h }); return { exposure: 1.1, bloom: 0.55 + 0.35 * k, dof: 0.03 + 0.05 * smooth(k), vig: 0.3 + 0.4 * smooth(k) };
  });
  // 9 ------------------------------------------------------------ the ceiling turns: three fans, and for one blink somebody
  F.shot(dark, T('p4'), (t, k, age) => {
    const lid = ss(0.0, 0.22, age), sec = T('p4') - dark, b1 = 1 - ss(0.62, 0.70, age) * (1 - ss(0.76, 0.86, age)), last = 1 - ss(sec - 0.22, sec - 0.04, age); place(t, { lamp: 0.45, fairy: 1, fan: 2.2 }); three.at(t, 0.35 + 0.65 * ss(0, 0.6, age), 2.2); woman.at(t, ss(0.80, 1.05, age) * (1 - ss(1.45, 1.80, age)), 1.0);
    light(V(-0.6, 1.7, -0.4), 0.5 * ss(0.80, 1.0, age) * (1 - ss(1.45, 1.8, age)), '#9affd8', 2.4); F.cam(t, EYES, CEIL, { fov: 62, roll: -0.10 + 0.16 * k, hand: 0.02, focus: 2.0 }); return { exposure: 1.12 * lid * b1 * last, bloom: 0.75, dof: 0.02, vig: 0.7 };
  });
  // 10 ----------------------------------------------------------- "This is not funny"
  const alone = part('p4', 0.58);
  F.shot(T('p4'), alone, (t, k, age) => {
    place(t, { lamp: 0.55, fairy: 0.15, doorSeen: false, tableSeen: false }); const tap = (a) => Math.sin(Math.PI * inv(a, a + 0.26, age)), hit = Math.max(tap(0.55), tap(1.20)), h = sick(t, { turn: 0.34 + 0.04 * hit, tilt: 0.02 * hit, face: { tired: 0.5, sleep: 0.5 }, blink: 1 }), cheek = prince.onFace(0.050, -0.040, 0.050), at = onQuilt(-1.150, -1.010); parrotAt(t, { perch: at, yaw: 3.62, act: 'talk', say: talk('parrot', t), look: cheek, lean: 0.30 + 0.34 * hit, neck: 0.4 + 0.6 * hit, fwd: 1.0 * hit, eye: 1.05, tilt: -0.5, pupil: 0.5, crest: 0.2, ruff: 0.2, life: 0.3, glow: 0.18 }, { k: 0.12, front: 0.10, reach: 1.2 }); F.rimFor(h, { k: 0.42, key: 0.7, side: -1 });
    F.shake(t, T('p4') + 0.55, 0.014, 0.25); F.shake(t, T('p4') + 1.20, 0.018, 0.25); F.cam(t, [-0.80, 1.48 - 0.02 * k, -1.00], [-1.205, 0.785, -1.135], { fov: 37, roll: 0.62, hand: 0.04, focus: cheek }); return { exposure: 0.98, bloom: 0.5 };
  });
  F.shot(alone, T('n4'), (t, k, age) => {
    place(t, { lamp: 0.40, fairy: 0.05, doorSeen: false, tableSeen: false }); const h = sick(t, { face: { sleep: 1 }, blink: 1 }, { sweat: 0 }), listen = 1 - ss(0.75, 0.95, age), back = ss(1.55, 1.75, age); parrotAt(t, { perch: CHEST, yaw: lerp(2.05, 0.75, ss(0.72, 0.95, age)), act: 'sit', look: back > 0.5 ? h : listen > 0.5 ? CHEST.clone().add(V(-0.02, -0.05, -0.12)) : V(0.75, 0.9, 1.6), cock: 0.55 * listen, lean: 0.40 * listen, crouch: 0.5 * listen, eye: 1.05, low: 1.0, tilt: -0.55, crest: 0.05, ruff: 0.05, pupil: 0.55, wet: 0.6, life: 0.2, glow: 0.22, say: talk('parrot', t) }, { k: 0.30 }); F.rimFor(h, { k: 0.5 });
    F.cam(t, [lerp(-0.80, -0.84, k), 0.95, -0.36], [-1.238, 0.805, -0.920], { fov: 40, hand: 0.022, focus: bird.eye }); return { exposure: 1.06, bloom: 0.5, vig: 0.5 };
  });
  // 11 ----------------------------------------------------------- water in an amber eye; it fills with light
  const falls = part('n4', 0.52), lands = falls + 0.52, BEND = { perch: onQuilt(-1.27, -1.00), yaw: Math.PI, act: 'sad', lean: 0.62, neck: 0.5, nod: 0.25, crouch: 0.2, eye: 0.98, low: 0.90, tilt: -0.5, pupil: 0.60, life: 0.05, blink: 0, crest: 0.05, ruff: 0.1, glow: 0.22 };
  const lidDrop = () => { const e = bird.eyes[0].g; e.updateWorldMatrix(true, false); return e.localToWorld(V(0.06, -0.80 * 1.3, 0.80 * 1.3)); };
  F.shot(T('n4'), falls, (t, k, age) => {
    place(t, { lamp: 0.45, fairy: 0.8 }); const h = sick(t, { face: { sleep: 1 }, blink: 1 }, { sweat: 0 }), w = ss(0.2, 2.1, age), fill = ss(1.1, 2.2, age); parrotAt(t, { ...BEND, look: h, wet: 0.5 + 1.0 * w, eye: 0.98 + 0.06 * Math.sin(t * 5) * w, glow: 0.20 + 0.16 * fill }, { k: 0.30 + 0.25 * fill, front: -0.10 }); const p = lidDrop(), side1 = bird.eyes[0].g.localToWorld(V(0, 0, 9)).sub(bird.eyes[0].g.localToWorld(V())).normalize();
    tear.at(t, p.clone().add(V(0, -0.0012 * w, 0)), 0.0040 * w ** 0.6 + 1e-5, fill, 0.10 * w); const c = bird.eyes[0].g.localToWorld(V(0, -0.15, 1.0)); F.cam(t, c.clone().addScaledVector(side1, 0.105 - 0.012 * k).add(V(0.005, -0.012, 0)), c.clone().lerp(p, 0.72), { fov: 29, hand: 0.0012, focus: p }); return { exposure: 1.1, bloom: 0.55, dof: 0.004 };
  });
  // 12 ----------------------------------------------------------- it lands between his eyebrows, and light runs under his skin like roots
  F.shot(falls, T('n5'), (t, k, age) => {
    const hit = Math.max(0, t - lands), front = 1.35 * outCubic(clamp(hit / 1.15)), gone = 1 - ss(0.95, 1.55, hit); place(t, { lamp: 0.42, fairy: 0.05 }); const h = sick(t, { face: { sleep: 1, blush: 1 - 0.8 * ss(0.3, 1.4, hit) }, blink: 1, look: null }, { sweat: 1 - ss(0.3, 1.0, hit) }), spot = prince.onFace(0, P.BROW, prince.w.front(0, prince.w.eyeC.y + P.BROW) - prince.w.eyeC.z);
    veins.at(front, hit > 0 ? 1.5 * gone : 0, hit > 0 ? 0.9 * Math.exp(-hit * 1.6) : 0); const f = clamp((t - falls) / 0.52), p = spot.clone().add(V(0, 0.30 * (1 - f * f), 0)); if (hit <= 0) tear.at(t, p, 0.0052, 1, 0.5 * f); spark.at(hit, spot, { size: 0.05, k: gone }); 
    light(hit > 0 ? spot.clone().add(V(0.05, 0.12, 0.07)) : p.clone().add(V(0.03, 0, 0.03)), hit > 0 ? 0.12 * gone + 0.02 : 0.06, '#9dffa0', 0.8); F.rimFor(h, { k: 0.45, key: 0.6, side: 1, rimColor: '#ffb870' }); const A = { from: V(-1.205, 1.10, -1.01), look: p.clone().lerp(spot, 0.45), fov: 33, hand: 0.004, focus: p }, B = { from: V(-1.235, 1.045, -1.03), look: V(h.x, h.y, h.z + 0.012), fov: 30, hand: 0.004, focus: spot }; F.move(inv(0.25, 1.0, age), A, B); return { exposure: 0.92, bloom: 0.6, vig: 0.5 };
  });
  // 13 ----------------------------------------------------------- one wave of light through the room and out of the window; the rain waits
  const out = part('n5', 0.62);
  F.shot(T('n5'), T('n6'), (t, k, age) => {
    const go = inv(0.05, 0.95, age), h0 = V(-1.27, 0.80, -1.18), W = V(0.12, 1.62, -1.65), at = h0.clone().lerp(W, smooth(go)).add(V(0, 0.25 * Math.sin(go * Math.PI), 0.35 * Math.sin(go * Math.PI))), a = out - T('n5'), stop = clamp((age - a) / 0.18), again = Math.max(0, age - a - 0.80), clock = 40 + Math.min(age, a) + (age > a ? 0.09 * (1 - Math.exp(-(age - a) * 6)) : 0) + (again > 0 ? again * ss(0, 0.35, again) : 0), hang = stop * (1 - ss(0, 0.30, again)), glow = Math.sin(Math.PI * Math.min(1, go)) ;
    place(t, { lamp: 0.25, fairy: 0.10, fan: 3, doorSeen: false, drops: { k: lerp(0.40, 1.15, hang), len: lerp(0.16, 0.012, hang), color: hang > 0.02 ? '#b8ffd8' : '#cfe4ff' } }); wet.at(clock, { k: lerp(0.45, 2.2, hang), len: lerp(0.16, 0.012, hang), color: hang > 0.02 ? '#a8ffd0' : '#cfe4ff' }); const h = sick(t, { face: { sleep: 1, blush: 0.3 }, blink: 1 }, { sweat: 0 }); parrotAt(t, { perch: CHEST, yaw: 0.9, act: 'wonder', look: at, glow: 0.3 }, { k: 0 });
    light(at, 1.5 * glow + 0.25, '#8dffb0', 4.5); wave.at(0.35 + go * 1.3, at.clone().add(V(0, -0.25, 0)), { size: 0.55, k: glow }); for (const [i, r] of [0.0].entries()) ring.at(age - r, { p: V(-1.27, 0.86, -1.18), size: 2.1, life: 1.15, color: '#7dffb0', flat: true }); F.rimFor(h, { k: 0.4 }); F.cam(t, [0.60, 1.26, 1.18], [-0.62, 1.05, -1.0], { fov: 56, hand: 0.004, focus: 2.6 }); return { exposure: 1.1, bloom: 0.75 };
  });
  // 14 ----------------------------------------------------------- twice her size
  F.shot(T('n6'), T('p5'), (t, k, age) => {
    place(t, { lamp: 0.95, fairy: 1, doorSeen: false, tableSeen: false }); const puff = outBack(clamp(age / 0.35)), h = sick(t, { face: { soft: 0.5, tired: 0.3, blush: 0.4 } }, { sweat: 0 }); parrotAt(t, { perch: CHEST, yaw: 0.15 + 0.05 * Math.sin(t * 3), act: 'angry', look: up(CHEST, 0.0, 0.16, 0.6) && V(...up(CHEST, 0.02, 0.10, 0.6)), scale: 1 + 0.40 * puff, ruff: 2.3 * puff + 0.14 * Math.sin(t * 38), crest: 1, wind: 0.5, eye: 0.50, low: 0.70, tilt: 1.45, pupil: 0.30, glow: 0.16, life: 0.2, blink: 0, roll: 0.03 * Math.sin(t * 30) * Math.exp(-age * 1.2), outL: 0.75, outR: 0.75, openL: 0.30, openR: 0.30, liftL: 0.15, liftR: 0.15, beak: 0.16 + 0.12 * Math.max(0, Math.sin(t * 7)) }, { k: 0.13, warm: 0.15 });
    F.cam(t, up(CHEST, 0.06, 0.045, 0.62 - 0.04 * k), up(CHEST, 0.0, 0.088, 0), { fov: 32, hand: 0.010, focus: bird.eye }); return { exposure: 1.12, bloom: 0.55 };
  });
  // 15 ----------------------------------------------------------- the march of the teacher
  const stops = part('p5', 0.33);
  F.shot(T('p5'), stops, (t, k, age) => {
    const sec = stops - T('p5'), way = clamp(age / (sec - 0.22)), z = lerp(-0.70, -0.95, way), at = onQuilt(-1.22, z), step = Math.sin(way * Math.PI * 7), face = Math.PI + 0.35; place(t, { lamp: 0.95, fairy: 0.7 }); const h = sick(t, { face: { soft: 0.2, sad: 0.35, tired: 0.2, blush: 0.35, wet: 1 }, look: () => at.clone().add(V(0, 0.09, 0)), nod: 0.12 }, { sweat: 0 });
    parrotAt(t, { perch: at, yaw: face, act: 'angry', look: h, scale: 1.18, ruff: 0.9, side: 0.35 * step * (1 - ss(0.95, 1, way)), roll: 0.10 * step * (1 - ss(0.95, 1, way)), say: talk('parrot', t), beak: 0, eye: 0.55, tilt: 1.35, liftL: -0.3, liftR: -0.3, openL: 0.12, openR: 0.12, glow: 0.2 }, { k: 0.11, warm: 0.2, front: 0.22 }); claw(0, rest[0].p.x, 0.7 * Math.max(0, step), rest[0].p.z + 0.8 * Math.cos(way * Math.PI * 7)); claw(1, rest[1].p.x, 0.7 * Math.max(0, -step), rest[1].p.z - 0.8 * Math.cos(way * Math.PI * 7)); F.rimFor(h, { k: 0.7 });
    F.cam(t, [-1.98, 1.09, -1.50], [-1.240, 0.815, lerp(-1.070, -1.090, smooth(k))], { fov: 51, hand: 0.012, focus: bird.eye }); return { exposure: 1.08, bloom: 0.5 };
  });
  // 16 ----------------------------------------------------------- the feathers go down. Is he in there?
  F.shot(stops, T('a2'), (t, k, age) => {
    place(t, { lamp: 0.75, fairy: 0.9, tableSeen: false }); const h = sick(t, { face: { soft: 0.5, sad: 0.3, wet: 1, blush: 0.3 } }, { sweat: 0 }), q = ss(0.35, 1.5, age), small = ss(1.35, 1.9, age), at = onQuilt(-1.25, -0.80), eye = V(...up(at, 0.05, 0.115, -0.42)); parrotAt(t, { perch: at, yaw: Math.PI, act: 'angry', pose: q > 0.98 ? 'sad' : undefined, mix: 1, look: eye, scale: lerp(1.18, 1, q), ruff: lerp(0.9, 0.05, q), crest: lerp(1, 0.05, q), tilt: lerp(1.0, -0.50, q), eye: lerp(0.66, 1.02, q), low: lerp(0.9, 0.95, q), pupil: lerp(0.3, 0.62, q), openL: 0.2 * (1 - q), openR: 0.2 * (1 - q), outL: 0.4 * (1 - q), outR: 0.4 * (1 - q), lean: 0.10 + 0.10 * small, nod: 0.10 * q, cock: 0.24 * small, fan: 0.1, tail: 0, crouch: 0.4, wet: 1.0 * q, beak: 0, say: talk('parrot', t), life: 0.25, shake: 0, chin: 0.1, glow: 0.26, gx: 0.12 * Math.sin(age * 4) * small }, { k: 0.26 });
    F.cam(t, up(at, 0.05, 0.110, -0.42 + 0.06 * smooth(k)), up(at, 0.0, 0.088, -0.02), { fov: 27, hand: 0.005, focus: bird.eye }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 17 ----------------------------------------------------------- his finger still shines
  F.shot(T('a2'), T('p6'), (t, k, age) => {
    arm.k = ss(0.30, 0.68, age); place(t, { lamp: 0.55, fairy: 0.6 }); const h = sick(t, { pose: 'dkTouch', face: { awe: 0.6 * arm.k, soft: 0.4, wet: 1, spark: 1.5, blush: 0.25 }, say: talk('prince', t), gaze: [0.26 * arm.k, 0.02], turn: 0.16 * arm.k }, { sweat: 0 }); const tip = prince.part('index3L').add(prince.part('index3L').sub(prince.part('index2L')).multiplyScalar(0.9)); spark.at(age + 0.4, tip, { size: 0.030, k: 0.8 }); glowTip.visible = true; glowTip.put(tip, 0.060, 0.85); light(tip.clone().add(V(-0.01, 0.04, 0.05)), 0.10, '#a0ffa0', 0.8); F.rimFor(h, { k: 0.6, side: 1, rimColor: '#a8ffb0' });
    F.cam(t, [-1.10, 1.20, -0.80], [h.x + 0.066, h.y + 0.01, h.z + 0.010], { fov: 36, hand: 0.010, focus: tip.clone().lerp(h, 0.5) }); return { exposure: 1.08, bloom: 0.55 };
  });
  const glowTip = own(P.spot('#a8ffb0'));
  // 18 ----------------------------------------------------------- the wet place on her own claw
  F.shot(T('p6'), T('a3'), (t, k, age) => {
    place(t, { lamp: 0.50, fairy: 0.6 }); const lookDown = 1 - ss(1.75, 1.95, age); parrotAt(t, { perch: SILL, yaw: 0.10, act: 'sad', say: talk('parrot', t), look: lookDown > 0.5 ? V(SILL.x - 0.055, SILL.y + 0.050, SILL.z + 0.13) : V(...up(SILL, -0.35, 0.05, 0.6)), lean: 0.04, crouch: 0.2, roll: 0.07, eye: 1.05, low: 0.98, tilt: -0.60, crest: 0.15, ruff: 0.12, wet: 0.9, life: 0.15, nod: 0.1, glow: 0.24 }, { k: 0.20 });
    const up1 = rest[1].p.x < rest[0].p.x ? 1 : 0; claw(up1, rest[up1].p.x - 2.1, 4.3 + 0.12 * Math.sin(t * 2), rest[up1].p.z + 4.6, -0.85); const tip = bird.feet.g.children[up1].localToWorld(V(-0.1, 0.4, 1.5)); spark.at(age + 0.5, tip, { size: 0.022, k: 0.7 }); glowTip.visible = true; glowTip.put(tip, 0.050, 0.75);
    F.cam(t, up(SILL, -0.10 + 0.02 * k, 0.050, 0.42), up(SILL, -0.006, 0.066, 0.02), { fov: 29, hand: 0.005, focus: bird.eye }); return { exposure: 1.12, bloom: 0.5 };
  });
  // 19 ----------------------------------------------------------- over his shoulder: a dark shape against the window
  F.shot(T('a3'), T('p7'), (t, k) => {
    place(t, { bed: 'waist', lamp: 0.55, fairy: 0.35 }); prince.at(t, { ...LIE, pose: 'dkElbow', look: SILL.clone().add(V(0, 0.09, 0)), face: { sad: 0.4, soft: 0.4, wet: 1 }, say: talk('prince', t) }); parrotAt(t, { perch: SILL, yaw: 0.6, act: 'sit', look: prince, crest: 0.1, glow: 0.16, eye: 1 }, { k: 0.10 }); F.rimFor(prince.head(), { k: 0.6 });
    F.cam(t, [-1.98, 1.42 - 0.02 * k, -0.42], [-0.62, 1.10, -1.30], { fov: 40, hand: 0.010, focus: bird.eye }); return { exposure: 1.12, bloom: 0.55 };
  });
  // 20 ----------------------------------------------------------- like someone who came in to get something and lost the reason
  F.shot(T('p7'), T('n7') - 0.25, (t, k, age) => {
    const q1 = ss(0.55, 0.65, age), q2 = ss(1.25, 1.35, age), q3 = ss(2.0, 2.12, age), to = q3 > 0.5 ? V(...up(SILL, 0.12, 0.02, 0.5)) : q2 > 0.5 ? V(0.75, 1.2, 1.6) : q1 > 0.5 ? V(0.02, 0.5, 0.86) : V(-0.9, 1.0, -0.3); place(t, { lamp: 0.55, fairy: 0.5, rain: 0.35, plate: true, drops: { k: 0.10 } });
    parrotAt(t, { perch: SILL, yaw: lerp(-0.15, 0.30, ss(0.5, 2.1, age)), act: 'sit', say: talk('parrot', t), look: to, eye: 1.04, low: 1, tilt: -0.40, pupil: 0.58, crest: 0.12, wet: 0.9, cock: 0.18 * Math.sin(age * 1.6), life: 0.2, nod: 0.18 * q3, glow: 0.24 - 0.08 * q3 }, { k: 0.18 }); F.cam(t, up(SILL, 0.10, 0.12, 0.62 - 0.05 * smooth(k)), up(SILL, 0.02, 0.095, 0), { fov: 31, hand: 0.006, focus: bird.eye }); return { exposure: 1.12, bloom: 0.5 };
  });
  // 21, 22 ------------------------------------------------------- morning: she sleeps far away from him; a cloth, folded neatly
  const cut = part('n7', 0.30), SH = P.SHELF, morning = (t, o = {}) => { place(t, { day: true, bed: 'day', hour: 6.75, hours: 6.5, lamp: 0, fairy: 0, rain: 0, fan: 1.2, nest: true, wind: 0.6, air: { density: 0.010, rays: 1.2 }, ...o }); };
  const asleep = (t, o = {}) => { parrotAt(t, { perch: SH, yaw: -1.60, act: 'sleep', glow: 0.22, stars: 0.5, flat: false, ...o }, { k: 0 }); };
  const onBrow = () => { const p = prince.onFace(brow.x, brow.y, brow.z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(prince.faceDir(1, 0, 0), prince.faceDir(0, 0.20, 0.98), prince.faceDir(0, -0.98, 0.20))); return { p, q }; };
  F.shot(T('n7') - 0.25, cut, (t, k) => {
    morning(t, { doorSeen: false }); arm.k = 0; arm.to = 0; const h = prince.at(t, { ...LIE, pose: 'dkSick', lite: true, face: { sleep: 1 }, blink: 1 }).head(), c = onBrow(); cloth.at(c.p, c.q); asleep(t, { shake: 1.7, turn: 0.5, cock: 0.1 }); F.rimFor(h, { k: 0.6 }); F.rimFor(bird.eye, { k: 0.5 });
    F.cam(t, [lerp(2.02, 1.98, k), 2.07, 0.87], [-0.74, 1.02, -0.33], { fov: 48, hand: 0.006, focus: lerp(0.55, 3.2, ss(0.35, 0.75, k)) }); return { exposure: 1.02, bloom: 0.55, dof: 0.012 };
  });
  const strap = end('n7') - 0.02; for (const [from, to] of [[cut, strap], [strap, T('n8')]]) F.shot(from, to, (t) => {
    const age = t - cut, k = inv(cut, strap, t), near = from === strap;
    const lift = part('n7', 0.76) - cut; arm.k = ss(lift - 0.95, lift - 0.25, age); arm.to = ss(lift, lift + 0.60, age); morning(t, { doorSeen: false, tableSeen: near }); const open = ss(0.7, 0.95, age), h = prince.at(t, { ...LIE, pose: 'dkMorning', face: { soft: 0.3 + 0.4 * open, awe: 0.35 * arm.to, wet: 0.6, blush: 0.15 }, blink: 1 - open, gaze: [0.05, 0.10 * arm.to] }).head(), c = onBrow(); watch.root.visible = true; // half hidden, for one second of silence
   
    if (arm.to > 0.01) { const f = prince.part('index3L').lerp(prince.part('thumb3L'), 0.5), e = smooth(clamp(arm.to * 4)); cloth.at(c.p.clone().lerp(f.clone().add(V(-0.047, -0.004, -0.022)), e), c.q.clone().slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, 0.1, 0.12)), smooth(arm.to)), arm.to > 0.35); } else cloth.at(c.p, c.q); F.rimFor(h, { k: 0.6 });
    if (near) { F.on(plume); const q = inv(strap, T('n8'), t), w = V(-0.894, 0.527, -1.236); F.cam(t, [-0.605 - 0.02 * q, 0.80, -1.035], [-0.866, 0.522, -1.226], { fov: 30 - 2.0 * smooth(q), hand: 0.004, focus: w }); glowTip.put(w.clone().add(V(0.004, 0.012, 0.010)), 0.045, 0.70 * Math.sin(Math.PI * inv(0.25, 0.75, q))); return { exposure: 1.02, bloom: 0.55, dof: 0.012 }; }
    F.cam(t, [-1.225, 1.46 - 0.03 * smooth(k), -0.92], [-1.240, 0.70, -1.228], { fov: 39, hand: 0.005, focus: h }); return { exposure: 1.0, bloom: 0.5 };
  });
  // 23 ----------------------------------------------------------- parrots do not have hands
  F.shot(T('n8'), ctx.script.duration + 1, (t, k, age) => {
    const last = ctx.script.endAt - T('n8'), push = smooth(clamp(age / (last - 0.1))), off = ss(last - 1.25, last - 0.55, age), c = V(1.562, SH.y, SH.z); morning(t); [...BEDS.day, fresh, side.root, D.root || D.g].forEach((o) => { o.visible = false; }); parrotAt(t, { perch: c, yaw: -Math.PI / 2, act: 'sleep', flat: false, crouch: -1.1, ruff: 0.3, nod: 0.62, neck: -0.4, glow: lerp(0.13, 0.0, off), stars: lerp(0.9, 0.1, off), grip: 0.10, radius: 0.8 }, { k: 0 }); nails.at(true); F.on(drops); light(V(c.x - 0.13, c.y + 0.05, c.z + 0.05), 0.040 * (1 - off), '#7dff9a', 0.8);
    F.rimFor(V(c.x, c.y + 0.03, c.z), { k: 0.7, side: 1, rimColor: '#ffe0a0' }); F.cam(t, [c.x - lerp(0.46, 0.275, push), c.y + lerp(0.100, 0.072, push), c.z + lerp(0.24, 0.085, push)], [c.x - 0.004, c.y + lerp(0.066, 0.025, push), c.z], { fov: 30, hand: 0.003, focus: V(c.x - 0.012, c.y + 0.01, c.z) }); return { exposure: 1.02 + 0.10 * push, bloom: 0.5, dof: 0.006 };
  });

  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; const loud = new URLSearchParams(location.search).get('w') !== '1080';
  return { ...done, frame: (t) => { info.reset(); feetRest(); showFeet(prince); const G = done.frame(t); if (loud) setTimeout(() => console.error(`t ${t} shot ${done.shotAt(t) + 1} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return G; } };
}
function strip(p) { const kit = p.w.kitMat, g = p.root.children.find((o) => o.material === kit)?.geometry; for (const o of p.root.children.filter((q) => q.geometry === g)) p.root.remove(o); p.lines = p.lines.filter((q) => q.geometry !== g); } // his school bag stays by the door
// The feet that stick out are the ones with the onions: his own legs end under the blanket
function showFeet(p) { for (const s of ['L', 'R']) p.rig.bone['lowerLeg' + s].scale.setScalar(1); }
function hideFeet(p) { for (const s of ['L', 'R']) { p.rig.bone['lowerLeg' + s].scale.setScalar(0.02); } p.root.updateMatrixWorld(true); }
