// Daksha, episode 2: Do Not Laugh. One room, one night. Prince may not laugh, the parrot is very funny, uncle says almost nothing.
// The room: bed on the left, desk under the window (-z), door in front (+z). She stands on a tower of books, later beside his notebook, last on the sill.
import * as THREE from 'three';
import { V, lerp, clamp, ss, smooth, noise, inv, outBack, outCubic } from '/lib.js';
import { film } from '/cine/film.js';
import { person, POSES, CURLS } from '/cine/people.js';
import { parrot } from '/cine/beings.js';
import { room } from '/cine/places.js';
import { clearRoom, door, tower, dinner, pillow, starGlass, notebook, ribbon, recolour, EYE, EYE_W, DEEP, EYE_SKY, DOOR, TOWER, STOOL, BOOK, DESK_Y, fewShadows } from './props.js';

const GREEN = '#86ff8e', GOLD = '#ffc860', WARM = '#ffbe70';
const on = (P, o) => ({ ...P, ...o });

// ---- poses of this episode ----
const jolt = (t) => { const x = (t * 1.9) % 1, a = Math.max(0, Math.sin(x * Math.PI * 2)) ** 2; return a * (0.55 + 0.45 * noise(t * 1.3, 4)); }; // a swallowed laugh: the shoulders jump
const OVER_MOUTH = { L: { e: 1, h: [0.094, -0.126, 0.074], p: [0.9, -1, 0.1], f: [-0.93, 0.36, 0.10], n: [-0.10, 0.02, -1], c: [0.05, 0.16, 0.18, 0.20, 0.24] }, R: { e: 1, h: [0.090, -0.150, 0.095], p: [0.9, -1, 0.1], f: [-0.90, 0.44, 0.06], n: [-0.10, 0.02, -1], c: [0.05, 0.16, 0.18, 0.20, 0.24] } };
const serve = { y: 0.6, k: 0 }, reach = { k: 0 }; // set by the shot just before the pose is asked for
Object.assign(POSES, {
  dkServe: (t, b) => { const P = POSES.stand(t, b); return on(P, { hip: [0, -0.36, -0.06], sp: [1.22, 0, 0], hd: [0.10, 0, 0], R: { g: 1, h: [-0.13, serve.y, 0.38], p: [1, 0.3, -0.2], f: [-0.25, -0.35, 1], n: [0, -1, -0.2], c: CURLS.rest } }); },
  dkReach: (t, b) => { const P = POSES.stand(t, b), k = reach.k; return on(P, { sp: [0.05 + 0.16 * k, 0, 0], L: { h: [0.02, -b.arm * lerp(0.9, 0.22, k), b.arm * lerp(0.1, 0.80, k)], p: [1, -1, -0.3], f: [0, lerp(-1, 0.15, k), lerp(0.2, 1, k)], n: [lerp(-1, 0, k), lerp(0, -1, k), 0.3 * k], c: k > 0.5 ? CURLS.open : CURLS.rest } }); },
  dkMouth: (t, b, o) => { const P = POSES.sit(t, b, o), j = jolt(t); return on(P, { sp: [0.17 + 0.045 * j, 0, 0.01], hd: [0.05 - 0.05 * j, 0, 0.03], shr: [0.10 + 0.10 * j, 0.10 + 0.10 * j], ...OVER_MOUTH }); },
  dkBite: (t, b, o) => { const P = POSES.sit(t, b, o), j = jolt(t), kick = 0.5 + 0.5 * Math.sin(t * 9.5), arm = (y) => ({ e: 1, h: [0.225, y, 0.085], p: [1, -0.8, -0.2], f: [-0.25, 0.15, 1], n: [-1, 0, -0.15], c: [0.3, 0.5, 0.55, 0.6, 0.65] }), leg = (k) => ({ air: 1, p: [b.hw * 0.7, -b.leg * lerp(0.36, 0.30, k), b.leg * lerp(0.52, 0.66, k)], r: [-0.35 * k, 0, 0], k: [0.1, 0.8, 0.6], up: 0 }); return on(P, { sp: [0.28 + 0.05 * j, 0, 0.02], hd: [0.04 - 0.06 * j, 0, 0.09], shr: [0.12 + 0.08 * j, 0.12 + 0.08 * j], L: arm(-0.13), R: arm(-0.17), a: leg(kick), b: leg(1 - kick) }); },
  dkBeg: (t, b, o) => { const P = POSES.sit(t, b, o); return on(P, { sp: [0.24, 0, 0], hd: [0.02, 0, 0.12], shr: [0.10, 0.10], L: { h: [0.012, -b.arm * 0.14, b.arm * 0.42], p: [0.8, -1, -0.1], f: [-0.06, 1, 0.22], n: [-1, 0, 0], c: CURLS.open }, R: { h: [0.012, -b.arm * 0.14, b.arm * 0.42], p: [0.8, -1, -0.1], f: [-0.06, 1, 0.22], n: [-1, 0, 0], c: CURLS.open } }); },
  dkFloor: (t, b) => { const P = POSES.sitGround(t, b); return on(P, { sp: [0.50, 0, 0], hd: [0.42, 0, 0.03] }); },
  dkWindow: (t, b, o) => { const P = POSES.sit(t, b, o); return on(P, { hip: [0, P.hip[1], 0.02], sp: [0.42, 0, 0.02], hd: [-0.34, 0, 0.03], shr: [0.10, 0.10], L: { g: 1, h: [0.10, 0.815, 0.44], p: [1, 0.05, -0.2], f: [-1, 0, 0.25], n: [0, -1, 0], c: CURLS.rest }, R: { g: 1, h: [0.09, 0.835, 0.41], p: [1, 0.05, -0.2], f: [-1, 0, 0.12], n: [0, -1, 0], c: CURLS.rest } }); },
  dkPlate: (t, b) => { const P = POSES.stand(t, b); return on(P, { sp: [0.03, 0, 0], shr: [0, 0.03], R: { h: [0.02, -b.arm * 0.50, b.arm * 0.52], p: [1, -0.8, -0.3], f: [-0.45, 0.05, 1], n: [0, 1, 0], c: CURLS.cup }, L: { h: [0.10, -b.arm * 0.50, b.arm * 0.50], p: [1, -0.8, -0.3], f: [-0.5, 0.05, 1], n: [-0.2, 0.9, 0], c: CURLS.cup } }); },
});

export async function build(ctx) {
  const F = await film(ctx, { hour: 23 }), { T, end, part } = F, own = (o) => F.own(o), S = F.film;
  const R = own(room(F)), { bar } = clearRoom(R); F.skyDome.hook(EYE_SKY, { uEyeAt: EYE, uEyeW: EYE_W, uDeep: DEEP });
  const D = own(door()), books = own(tower()), pile = own(tower({ tall: 0.085, seed: 8 })), food = own(dinner()), cushion = own(pillow()), pane = own(starGlass()), note = own(notebook()), bird = own(parrot(F)), tie = ribbon(bird), prince = own(await person(F, 'prince')), uncle = own(await person(F, 'uncle'));
  fewShadows(bird.root, 6); strip(prince); recolour(prince, 'vec3(0.035, 0.034, 0.045)', 'vec3(0.36, 0.35, 0.42)'); recolour(prince, 'vec3(0.42, 0.40, 0.40)', 'vec3(0.30, 0.29, 0.36)'); recolour(uncle, 'vec3(0.70, 0.66, 0.56)', 'vec3(0.60, 0.50, 0.30)'); recolour(uncle, 'vec3(0.26, 0.135, 0.062)', 'vec3(0.045, 0.065, 0.135)');

  // ---- helpers ----
  // the room at night. door: how far it is open; then the lamp of the landing takes the place of the moon and throws a real bar of light over the bed
  const place = (t, { open = 0, handle = 0, eye = 0, inside = true, eyeAt = null, eyeW = 0.2, deep = 0.55, late = false, served = false, sun = 3.4, ...o } = {}) => {
    bar.visible = true; if (late) { pile.move(READ.x, DESK_Y, READ.z - 0.03); F.on(pile); } // later no shot shows the place of the tower, and she has two books to stand on
    EYE_W.value = eyeW; DEEP.value = deep; faceShadow(false);
    const gate = open > 0.002; if (eyeAt) EYE.value.set(...eyeAt).normalize();
    R.at(t, { hour: 23, lamp: 0.85, fairy: 0.9, fan: 5, nest: true, wind: 0.4, ...o, sky: { clouds: 0.10, stars: 1.2, milky: 0.8, cracks: eye, ...(gate ? { light: [1.95, 0.72, 2.40] } : {}), ...(o.sky || {}) } });
    D.at(open, { handle, lit: inside }); if (!late) F.on(books); food.at(t, late || served ? { plate: food.top, cover: food.top.clone().add(V(0, 0.026, 0)), steam: 0.5 } : {}); note.at({});
    if (gate) { const c = new THREE.Color('#ffb648'); S.lights.sun.color.copy(c); S.lights.sun.intensity = sun; S.P.light.copy(c); S.P.power = 1.5; F.lamp(2, V(0.62, 2.2, 2.5), 2.6, '#ffc060', 4); }
  };
  const light = (p, k = 0.55, color = GREEN, reach = 2.2) => F.lamp(3, p, k, color, reach);
  // the bird, standing on something flat, with her own light. shut: [left eye, right eye] 0..1 closes one lid alone
  const her = (t, o, { k = 0.22, warm = 0, reach = 2.2, front = 0.30, shut = null, roll = null } = {}) => {
    const c = new THREE.Color(GREEN).lerp(new THREE.Color(GOLD), warm), glow = o.glow ?? 0.26; bird.U.uGlowC.value.set('#8dff86').lerp(new THREE.Color('#ffd070'), warm); bird.halo.material.color.copy(bird.U.uGlowC.value);
    const seen = o.look?.head ? o.look.head() : o.look; // the bird cannot look at a person object, only at a point
    bird.at(t, { flat: true, stars: 0.6, glow, wind: 0.12, ...o, look: seen }); tie.at(t, {}); if (roll) bird.eyes.forEach((e) => e.U.uGaze.value.set(roll[0], roll[1], 1).normalize()); if (shut) bird.eyes.forEach((e, i) => { const L = e.U.uLid.value; L.x = lerp(L.x, 0.05, shut[i]); L.y = lerp(L.y, 0.72, shut[i]); e.lash.rotation.x = Math.max(e.lash.rotation.x, shut[i] * 0.95); });
    if (k > 0) light(bird.chest.clone().add(V(Math.sin(o.yaw || 0) * front, 0.13, Math.cos(o.yaw || 0) * front)), k, '#' + c.getHexString(), reach); return bird;
  };
  const faceShadow = (k) => { prince.w.faceMat.uniforms.uShadow.value = k ? 1 : 0; faces.forEach((m) => { m.receiveShadow = !!k; }); }, faces = []; prince.root.traverse((m) => { if (m.material === prince.w.faceMat) faces.push(m); });
  const SEAT = { x: -0.96, z: -0.34, seat: 0.50 }, TOP = books.top.clone(), READ = V(0.085, DESK_Y + 0.085, -1.37), SILL = V(-0.088, R.spots.sill.y, -1.585), HM = V(0.66, 0, 1.42);
  const up = (p, x, y, z) => [p.x + x, p.y + y, p.z + z], talk = (who, t) => F.saying(who, t);

  // 1 ------------------------------------------------------------ hands over the mouth, the silver eye opens in the window behind him
  F.shot(0, T('n2'), (t, k, age) => {
    const slip = 1 - ss(1.35, 2.15, age), hard = ss(0.75, 1.1, age) * (1 - ss(1.9, 2.4, age)); place(t, { eye: 0.05 + 0.95 * slip, eyeAt: [0.715, 0.322, -1], eyeW: 0.096, lamp: 0.35, fairy: 0.7, deep: 0.4 });
    prince.at(t, { x: -0.72, z: -0.42, yaw: -0.42, seat: 0.5, pose: 'dkMouth', lean: [0.05 * hard, 0, 0.03 * noise(t * 9, 2)], nod: 0.06 * hard, face: { BRW_Sorrow: 0.9, EYE_Sorrow: 0.35 * (1 - hard), EYE_Joy: 0.85 * hard, EYE_Surprised: 0.25 * slip, blush: 1, wet: 1, spark: 1.4 }, gaze: [0.30 * ss(1.7, 2.1, age), 0.02], tears: 0.25 + 0.35 * hard, blink: 0 });
    const h = prince.head(); light(h.clone().add(V(0.36, -0.12, 0.20)), 0.6, GREEN, 1.6); F.rimFor(h, { k: 0.8, side: 1, rimColor: '#a8e4ff' });
    F.cam(t, [-1.25 + 0.03 * k, h.y - 0.08, 0.55 - 0.05 * k], [h.x + 0.125, h.y + 0.020, h.z], { fov: 36, hand: 0.012, focus: h }); return { exposure: 1.1, bloom: 0.5, dof: 0.05 };
  });
  // 2 ------------------------------------------------------------ the two of them: he shakes on his bed, she lectures on a tower of books
  F.shot(T('n2'), T('p1') - 0.02, (t, k) => {
    place(t, {}); prince.at(t, { ...SEAT, yaw: 1.05, pose: 'dkMouth', look: [-0.3, 1.05, 0.2], face: { BRW_Sorrow: 0.8, EYE_Joy: 0.7, blush: 1, wet: 1 }, blink: 0 });
    her(t, { act: 'talk', perch: TOP, yaw: -0.75, look: prince, since: T('n2'), beak: 0.35 * Math.max(0, Math.sin(t * 17)) * ss(0.1, 0.3, k) }); F.rimFor(prince.head(), { k: 0.5 });
    F.cam(t, [lerp(-0.80, -0.50, smooth(k)), 1.30, 2.05], [-0.65, 0.96, -0.40], { fov: 45, hand: 0.02, focus: bird.eye }); return { exposure: 1.1, bloom: 0.55 };
  });
  // 3 ------------------------------------------------------------ the professor
  F.shot(T('p1') - 0.02, T('a1'), (t, k) => {
    const tue = part('p1', 0.66), q = ss(tue - 0.35, tue, t); place(t, {}); her(t, { act: 'talk', perch: TOP, yaw: -0.80, look: up(TOP, -0.5, 0.11 + 0.05 * q, 0.47), say: talk('parrot', t), cock: 0.30 * q, crest: 0.35 + 0.4 * q, neck: 0.3 });
    F.cam(t, up(TOP, -0.50 + 0.05 * k, 0.10, 0.42), up(TOP, 0.0, 0.066, 0), { fov: 25 - 2 * smooth(k), hand: 0.006, focus: bird.eye }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 4 ------------------------------------------------------------ over her shoulder: he presses his lips together
  F.shot(T('a1'), T('p2'), (t, k) => {
    const held = ss(end('a1') - 0.08, end('a1') + 0.02, t); place(t, {}); prince.at(t, { ...SEAT, yaw: 1.40, pose: 'sit', lean: [0.10, 0, 0], look: [-0.26, 1.34, -0.36], gaze: [0, -0.10], face: { BRW_Surprised: 0.7 * (1 - held), BRW_Sorrow: 0.8 * held, EYE_Surprised: 0.45, MTH_U: 0.55 * held, MTH_Fun: 0.45 * held, blush: 1, wet: 1 }, say: talk('prince', t), blink: 0 }); her(t, { act: 'sit', perch: TOP, yaw: -1.5, look: prince });
    const h = prince.head(); F.rimFor(h, { k: 0.8 }); F.cam(t, [0.24 - 0.04 * k, 1.11, -0.24], [-0.80, h.y - 0.065, -0.395], { fov: 31, hand: 0.01, focus: h }); return { exposure: 1.1, bloom: 0.5, dof: 0.7 };
  });
  // 5 ------------------------------------------------------------ one eye half closed: irritation
  F.shot(T('p2'), T('n3'), (t, k) => {
    const q = ss(part('p2', 0.42), part('p2', 0.60), t); place(t, { fairy: 1.2 }); her(t, { act: 'sit', perch: TOP, yaw: -0.10, look: up(TOP, -0.10, 0.09, 0.6), say: talk('parrot', t), crest: 0.2, blink: 0, life: 0.4 }, { shut: [0, 0.62 * q] });
    F.cam(t, up(TOP, -0.09, 0.045, 0.52), up(TOP, 0.0, 0.092, 0), { fov: 19 - 2 * smooth(k), hand: 0.004, focus: bird.eye }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 6 ------------------------------------------------------------ the pillow
  F.shot(T('n3'), T('n4') - 0.08, (t, k) => {
    place(t, { lamp: 1.1, fairy: 1.2 }); const j = jolt(t); prince.at(t, { ...SEAT, x: -1.02, yaw: 0.80, pose: 'dkBite', face: { BRW_Sorrow: 0.45, BRW_Joy: 0.5, EYE_Joy: 1, MTH_Angry: 0.6, blush: 1, wet: 1 }, tears: 0.25, blink: 0 }); cushion.at(prince, j);
    const h = prince.head(); her(t, { act: 'tilt', since: T('n3') - 0.9, perch: TOP, yaw: -1.0, look: h }, { k: 0.08 }); F.rimFor(h, { k: 0.75 }); F.cam(t, up(h, 0.60, 0.06, 0.80 - 0.06 * k), up(h, 0.02, -0.13, 0), { fov: 42, hand: 0.03, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 7a ----------------------------------------------------------- the door: a bar of yellow light, her small shape against it
  const OPEN = T('n4') - 0.08, SEE = part('n4', 0.56); const doorAt = (t) => outCubic(clamp((t - OPEN - 0.35) / 0.9)) * 1.45;
  F.shot(OPEN, SEE, (t, k, age) => {
    place(t, { open: doorAt(t), handle: ss(0.05, 0.25, age) * (1 - ss(0.6, 0.9, age)), lamp: 0.4 }); her(t, { act: 'sit', perch: TOP, yaw: 0.35, look: [0.6, 1.5, 1.6], neck: 0.5 * ss(0.2, 0.5, age), glow: 0.16 }, { k: 0.12 });
    uncle.at(t, { x: HM.x, z: lerp(2.34, 1.62, ss(0.62, 1.70, age)), yaw: Math.PI, pose: 'dkPlate', walk: 0.4, look: [-0.3, 1.2, -0.8], face: 'neutral' }); const p = uncle.hand('right').lerp(uncle.hand('left'), 0.5).add(V(0, 0.03, 0)); food.at(t, { plate: p, cover: p }); F.rimFor(uncle.head(), { k: 0.6, rimColor: '#ffd080' });
    F.cam(t, [-0.38, 1.00, -1.12 + 0.06 * k], [0.30, 1.14, 1.0], { fov: 47, hand: 0.015, focus: 1.6 }); return { exposure: 1.05, bloom: 0.7 };
  });
  // 7b ----------------------------------------------------------- he sees something green
  F.shot(SEE, T('a2'), (t, k, age) => {
    place(t, { open: 1.45, lamp: 0.6 }); uncle.at(t, { x: HM.x, z: HM.z, yaw: Math.PI + 0.12, pose: 'dkPlate', look: age < 0.55 ? [-0.9, 1.2, -0.3] : TOP.clone().add(V(0, 0.1, 0)), lookK: 0.35 + 0.35 * ss(0.55, 0.9, age), gaze: [0.22 * ss(0.4, 0.55, age), -0.10], face: { BRW_Surprised: 0.25 + 0.4 * ss(0.6, 0.8, age), EYE_Surprised: 0.25 * ss(0.6, 0.8, age) } }); const h = uncle.head(); her(t, { act: 'sit', perch: TOP, yaw: 0.3 }, { k: 0.5 });
    const p = uncle.hand('right').lerp(uncle.hand('left'), 0.5).add(V(0, 0.03, 0)); food.at(t, { plate: p, cover: p }); F.rimFor(h, { k: 0.95, face: 1, rimColor: '#ffd080' });
    F.cam(t, [0.30, h.y - 0.16, 0.42], [h.x - 0.02, h.y - 0.075, h.z], { fov: 28 - 2 * smooth(k), hand: 0.008, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 8 ------------------------------------------------------------ he speaks without moving his lips
  F.shot(T('a2'), T('p3'), (t, k, age) => {
    place(t, { open: 1.45 }); prince.at(t, { ...SEAT, yaw: 0.75, pose: 'sit', look: [0.4, 1.35, 1.5], gaze: [0.34 * ss(0.25, 0.4, age) * (1 - ss(1.0, 1.15, age)), 0], face: { MTH_Fun: 1, BRW_Sorrow: 0.95, EYE_Surprised: 0.45, blush: 0.6, wet: 1 }, say: null, shoulders: 0.6, blink: 0 }); her(t, { act: 'sit', perch: TOP, yaw: 0.2 }, { k: 0.3 });
    const h = prince.head(); F.rimFor(h, { k: 0.9, face: 1, rimColor: '#ffd080', side: 1 }); F.cam(t, up(h, 0.40 - 0.06 * k, 0.0, 0.98 - 0.16 * k), up(h, 0.03, -0.04, 0), { fov: 24, hand: 0.006, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 9 ------------------------------------------------------------ only her eye rolls to him
  F.shot(T('p3'), T('a3'), (t, k, age) => {
    const q = ss(0.35, 0.6, age); place(t, { open: 1.45 }); her(t, { act: 'sit', perch: TOP, yaw: 0.30, look: [0.62, 1.32, 1.4], say: talk('parrot', t), eye: 0.9 - 0.22 * q, crest: 0.6, ruff: 0.2, life: 0.3, blink: 0 }, { roll: [-0.62 * q, 0.02] });
    F.cam(t, up(TOP, 0.20, 0.06, 0.70), up(TOP, -0.005, 0.078, 0), { fov: 17, hand: 0.004, focus: bird.eye }); return { exposure: 1.1, bloom: 0.55 };
  });
  // 10 ----------------------------------------------------------- please
  F.shot(T('a3'), T('p4'), (t, k, age) => {
    place(t, { open: 1.45 }); prince.at(t, { ...SEAT, x: -0.88, yaw: 1.15, blend: ['sit', 'dkBeg', ss(-0.1, 0.25, age)], look: bird.eye, face: { BRW_Sorrow: 1, EYE_Sorrow: 0.4, MTH_Sorrow: 0.3, blush: 0.8, wet: 1, spark: 1.3 }, say: talk('prince', t), tears: 0.2 }); const f = ss(0.55, 1.05, age);
    her(t, { act: 'sit', perch: TOP, yaw: -0.10, look: f < 0.5 ? prince : [0.5, 1.02, 0.9], crest: 0.6 * (1 - f), nod: 0.35 * f, crouch: 0.5 * f, eye: 0.9 - 0.3 * f, tilt: -0.5 * f }); F.rimFor(prince.head(), { k: 0.8, rimColor: '#ffd080' });
    F.cam(t, [0.85, 1.22, 0.55], [-0.46, 1.10, -0.35], { fov: 34, hand: 0.012, focus: bird.eye }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 11 ----------------------------------------------------------- the word, said to the wall
  const HUSH = end('p4') + 0.12;
  F.shot(T('p4'), HUSH, (t, k) => {
    place(t, { open: 1.45 }); her(t, { act: 'sit', perch: TOP, yaw: 0.95, look: [0.9, 1.10, 0.0], say: talk('parrot', t), eye: 0.5, crest: 0.5, blink: 0, life: 0.2 });
    F.cam(t, up(TOP, 0.05, 0.13, 0.66), up(TOP, 0.022, 0.092, 0), { fov: 15.5, hand: 0.003, focus: bird.eye }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 12 ----------------------------------------------------------- hm
  F.shot(HUSH, T('n5'), (t, k, age) => {
    const n = Math.sin(clamp((t - T('u1') - 0.12) / 0.6) * Math.PI); place(t, { open: 1.45, lamp: 0.5 }); her(t, { act: 'sit', perch: TOP, yaw: 0.25, look: [0.62, 1.5, 1.4], glow: 0.16 }, { k: 0.12 });
    uncle.at(t, { x: HM.x, z: HM.z, yaw: Math.PI + 0.25, pose: 'dkPlate', look: TOP.clone().add(V(0, 0.2, 0)), nod: 0.22 * n, say: talk('uncle', t), face: { BRW_Surprised: 0.2 * (1 - n), EYE_Close: 0.55 * n } }); const p = uncle.hand('right').lerp(uncle.hand('left'), 0.5).add(V(0, 0.03, 0)), h = uncle.head(); food.at(t, { plate: p, cover: p }); F.rimFor(h, { k: 0.95, face: 1, rimColor: '#ffd080' });
    F.cam(t, [-0.42, 1.075, -0.98], [0.22, 1.345, 0.8], { fov: 33, hand: 0.008, focus: h }); return { exposure: 1.1, bloom: 0.55 };
  });
  // 13 ----------------------------------------------------------- dinner, covered with a plate
  const GO = part('n5', 0.60), at0 = food.top;
  F.shot(T('n5'), GO, (t, k, age) => {
    place(t, { open: 1.45, lamp: 0.5 }); const d = 0.13 * (1 - ss(0.55, 1.35, age)), away = ss(2.0, 2.7, age), C = at0.clone().add(V(0, 0.026 + d, 0)); food.at(t, { plate: at0, cover: C, tilt: -0.25 * d / 0.13, steam: 1 });
    serve.y = C.y + 0.012 + 0.26 * away; serve.k = away; uncle.at(t, { x: at0.x + 0.15, z: at0.z + 0.45, yaw: Math.PI, pose: 'dkServe', look: at0, face: 'soft' }); F.rimFor(at0, { k: 0.4, rimColor: '#ffd080' });
    F.cam(t, [at0.x - 0.30 + 0.05 * k, at0.y + 0.34, at0.z - 0.62], up(at0, 0.0, 0.055, 0), { fov: 34 - 2 * k, hand: 0.008, focus: at0 }); return { exposure: 1.05, bloom: 0.5 };
  });
  // 14 ----------------------------------------------------------- the light grows narrow on his face
  F.shot(GO, T('n6'), (t, k, age) => {
    const way = clamp((t - GO) / (T('n6') - GO - 0.62)), dark = ss(0.80, 1, way); place(t, { open: way < 1 ? 0.27 + 0.98 * (1 - way) ** 1.7 : 0.012, lamp: 0.2, fairy: 0.45, sun: 5, served: true }); faceShadow(true); her(t, { act: 'sit', perch: TOP, yaw: 0.2 }, { k: 0.1 });
    prince.at(t, { ...SEAT, x: -0.92, z: -0.30, yaw: 0.85, pose: 'sit', look: [0.55, 1.35, 1.6], face: { BRW_Sorrow: 0.55, EYE_Sorrow: 0.35, wet: 1, blush: 0.25 }, lean: [0.06 * ss(0.8, 1, k), 0, 0], blink: ss(0.80, 0.86, k) * (1 - ss(0.93, 0.98, k)) }); const h = prince.head(); F.rimFor(h, { k: 0.26, rimColor: dark > 0.5 ? '#a8c4ff' : '#ffd080', face: 0.8, color: '#' + new THREE.Color('#ffcf9a').lerp(new THREE.Color('#b9c8ff'), dark).getHexString() });
    F.cam(t, up(h, 0.62, 0.02, 0.66 - 0.05 * k), up(h, 0.02, -0.03, 0), { fov: 27, hand: 0.006, focus: h }); return { exposure: 1.05, bloom: 0.5 };
  });
  // 15 ----------------------------------------------------------- he turns around: the lamp, the desk, his notebook
  const PAGE = part('n6', 0.60), reading = (t, o = {}, l = {}) => her(t, { act: 'sit', perch: READ, yaw: -0.05, look: BOOK.clone().add(V(-0.05, 0.02, 0.02)), nod: 0.2, ...o }, { k: 0.10, reach: 1.4, ...l });
  F.shot(T('n6'), PAGE, (t, k, age) => {
    const q = ss(0.15, 0.75, age); place(t, { late: true, lamp: 1 }); note.at({ turn: ss(1.0, 1.9, age), open: 'a', next: 'b' }); reading(t, { beak: 0.3 * Math.sin(clamp((age - 0.9) / 1.1) * 3.14) });
    prince.at(t, { x: -0.42, z: -0.02, yaw: lerp(0.9, 2.55, q), pose: 'stand', look: bird.eye, lookK: q, face: 'shock' }); F.rimFor(prince.head(), { k: 0.8, side: -1 });
    const go = ss(0.45, 1.35, age), A = { from: V(-0.02, 1.40, 1.12), look: V(-0.36, 1.31, -0.2), fov: 42, focus: prince.head() }, B = { from: V(-0.12, 1.17, -0.12 - 0.05 * k), look: V(0.05, 0.90, -1.35), fov: 35, focus: bird.eye }; F.move(go, A, B); return { exposure: 1.05, bloom: 0.5, dof: 0.7 };
  });
  // 16 ----------------------------------------------------------- dear tree
  F.shot(PAGE, T('a4'), (t, k) => {
    place(t, { late: true, lamp: 0.32 }); note.at({ open: 'letter', next: 'a' }); reading(t, { nod: 0.4 }, { k: 0.03 }); const c = BOOK.clone().add(V(-0.072, 0.01, 0));
    F.cam(t, up(c, 0.01, 0.345, 0.27 - 0.03 * k), up(c, 0.006, 0, -0.008 + 0.02 * k), { fov: 34, hand: 0.004, focus: c }); return { exposure: 0.85, bloom: 0.25 };
  });
  // 17 ----------------------------------------------------------- his hand stops in the air
  F.shot(T('a4'), T('p5'), (t, k, age) => {
    place(t, { late: true, lamp: 1 }); note.at({ open: 'letter', next: 'a' }); reading(t, { look: prince }); reach.k = outCubic(clamp(age / 0.45)) - 0.35 * ss(0.9, 1.7, age);
    prince.at(t, { x: -0.32, z: -0.58, yaw: 2.50, pose: 'dkReach', look: age < 1.0 ? BOOK : bird.eye, face: { BRW_Sorrow: 0.9, EYE_Sorrow: 0.5, blush: 0.7, wet: 1 }, say: talk('prince', t) }); const h = prince.head(); F.rimFor(h, { k: 0.75, face: 0.8 });
    F.cam(t, [0.31, 0.99, -1.60], [h.x - 0.03, h.y - 0.26, h.z], { fov: 46, hand: 0.01, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 18 ----------------------------------------------------------- she reads
  const ASK = part('p5', 0.52);
  F.shot(T('p5'), ASK, (t, k) => {
    place(t, { late: true, lamp: 0.9 }); note.at({ open: 'a', next: 'b' }); reading(t, { say: talk('parrot', t), look: BOOK.clone().add(V(-0.06 + 0.04 * Math.sin(t * 2.2), 0.01, 0.02)), blink: 0.4 });
    F.cam(t, [-0.06 + 0.05 * k, 0.905, -0.78 - 0.04 * smooth(k)], up(READ, 0, 0.066, 0), { fov: 21, hand: 0.005, focus: bird.eye }); return { exposure: 1.1, bloom: 0.6 };
  });
  // 19 ----------------------------------------------------------- the same sentence, again and again
  F.shot(ASK, T('n7'), (t, k) => {
    place(t, { late: true, lamp: 0.30 }); note.at({ open: 'a', next: 'b' }); reading(t, { nod: 0.4 }, { k: 0.03 }); const c = BOOK.clone().add(V(-0.02, 0.01, 0)), z = lerp(-0.050, 0.080, smooth(k));
    F.cam(t, up(c, -0.03, 0.27, z + 0.17), up(c, -0.052, 0, z), { fov: 36, roll: 0.10, hand: 0.004, focus: c }); return { exposure: 0.85, bloom: 0.25, dof: 0.6 };
  });
  // 20 ----------------------------------------------------------- the floor
  F.shot(T('n7'), T('p6'), (t, k) => {
    place(t, { late: true, lamp: 0.9, fairy: 0.6 }); note.at({ open: 'a', next: 'b' }); prince.at(t, { x: -0.70, z: -0.10, yaw: 1.15, pose: 'dkFloor', face: 'sad' }); her(t, { act: 'sit', perch: READ, yaw: -0.35, look: prince }); F.rimFor(prince.head(), { k: 0.7 });
    F.cam(t, [-0.16, 1.28, 3.40 - 0.12 * k], [-0.36, 0.86, -0.8], { fov: 34, hand: 0.01, focus: 3.6 }); return { exposure: 1.1, bloom: 0.55 };
  });
  // 21 ----------------------------------------------------------- the turn: I would notice
  const SOFT = end('p6') - 0.05;
  F.shot(T('p6'), SOFT, (t, k) => {
    const q = ss(part('p6', 0.50), part('p6', 0.72), t); place(t, { late: true, lamp: 0.7, fairy: 0.7 }); note.at({ open: 'a', next: 'b' }); her(t, { act: 'sit', perch: READ, yaw: -0.30, look: q > 0.02 ? BOOK.clone().lerp(V(-0.55, 0.80, -0.35), q) : BOOK, say: talk('parrot', t), eye: 0.86 + 0.08 * q, tilt: -0.06 - 0.3 * q, crest: 0.15 + 0.3 * q, wet: 0.6 * q, glow: 0.26 + 0.34 * q, blink: 1 - q }, { k: 0.12 + 0.20 * q, warm: q });
    F.cam(t, [-0.27, 0.935, -0.84], up(READ, 0, 0.078, 0), { fov: 20 - 3 * smooth(k), hand: 0.003, focus: bird.eye }); return { exposure: 1.1, bloom: 0.65 };
  });
  F.shot(SOFT, T('a5'), (t, k, age) => {
    place(t, { late: true, lamp: 0.6, fairy: 0.7 }); prince.at(t, { x: -0.70, z: -0.10, yaw: 1.95, pose: 'dkFloor', nod: -0.30 * ss(0.05, 0.6, age), look: READ.clone().add(V(0, 0.12, 0)), lookK: ss(0.1, 0.65, age), face: { BRW_Sorrow: 0.8, EYE_Surprised: 0.2, wet: 1, spark: 1.5, blush: 0.4 }, tears: 0.5, blink: 0 }); her(t, { act: 'sit', perch: READ, yaw: -0.3, look: prince }, { k: 0 });
    const h = prince.head(); light(h.clone().add(V(0.40, 0.02, -0.28)), 0.24, GOLD, 1.6); F.rimFor(h, { k: 0.6, rimColor: '#ffe0a0' }); F.cam(t, up(h, 0.52, 0.03, -0.36), up(h, 0, -0.02, 0), { fov: 31 - 1.5 * k, hand: 0.004, focus: h }); return { exposure: 1.1, bloom: 0.6 };
  });
  // 22 ----------------------------------------------------------- the two at the window
  const night = { lamp: 0.06, fairy: 0.35, wind: 0.6 };
  F.shot(T('a5'), T('p7'), (t, k) => {
    place(t, { late: true, ...night, deep: 0.9 }); note.at({ open: 'a', next: 'b' }); prince.at(t, { x: 0.28, z: -0.74, yaw: Math.PI, seat: 0.46, pose: 'dkWindow', look: bird.eye, lookK: 0.7, say: talk('prince', t), face: 'soft' }); her(t, { act: 'sit', perch: SILL, yaw: Math.PI, look: [-0.1, 2.0, -5] }, { front: -0.2, k: 0.2 }); F.rimFor(prince.head(), { k: 0.8 });
    F.cam(t, [0.08 + 0.05 * k, 1.36, 0.95 - 0.10 * k], [0.12, 1.24, -1.6], { fov: 36, hand: 0.01, focus: prince.head() }); return { exposure: 1.15, bloom: 0.7 };
  });
  // 23 ----------------------------------------------------------- from outside, through the bars
  F.shot(T('p7'), T('p8') - 0.10, (t, k) => {
    place(t, { late: true, ...night, lamp: 0.25, light: true }); prince.at(t, { x: 0.28, z: -0.74, yaw: Math.PI, seat: 0.46, pose: 'dkWindow', look: bird.eye, face: { BRW_Sorrow: 0.5, wet: 1 } }); her(t, { act: 'sit', perch: SILL, yaw: Math.PI - 0.2, look: [-0.3, 1.9, -5], say: talk('parrot', t), wet: 0.7, tilt: -0.35 }); bar.visible = false; pane.at(t); F.rimFor(prince.head(), { k: 0.7, face: 0.8 });
    F.cam(t, [-0.20 + 0.04 * k, 1.16, -2.62 + 0.08 * smooth(k)], [0.02, 1.075, -1.5], { fov: 32, hand: 0.006, focus: bird.eye }); return { exposure: 1.15, bloom: 0.7 };
  });
  // 24 ----------------------------------------------------------- I missed someone. She looks at him a little too long, and her light goes out
  F.shot(T('p8') - 0.10, 999, (t, k, age) => {
    const e = end('p8'), eyes = ss(e + 0.05, e + 0.22, t), turn = ss(e + 0.15, e + 0.95, t), out = ss(e + 1.25, e + 1.95, t), line = ss(e + 1.75, e + 2.25, t); place(t, { late: true, ...night, sky: { moon: [-0.05, 0.075, -1], clouds: 0.05 }, eye: 0.13 * line, eyeAt: [0.056, 0.140, -1], eyeW: 0.028, deep: 0.8 });
    her(t, { act: 'sit', perch: SILL, yaw: lerp(-1.25, -0.12, turn), look: V(-4, 2.5, 0.2).lerp(V(-0.06, 1.13, -0.95), turn), gx: 0.7 * eyes * (1 - turn), say: talk('parrot', t), wet: 1, tilt: -0.4, eye: 0.92, pupil: 0.58, crest: 0.60 - 0.2 * out, glow: 0.34 * (1 - out), stars: 0.7 - 0.5 * out, blink: 0, life: 0.35 }, { k: 0.16 * (1 - out) });
    F.rimFor(bird.eye, { k: 0.55, rimColor: '#cfe6ff', side: -1, rim: 1 + out }); F.cam(t, [-0.09, 1.095, -0.95 - 0.06 * smooth(clamp(age / 3.6))], up(SILL, 0.0, 0.088, 0), { fov: 21, hand: 0.003, focus: bird.eye }); return { exposure: 1.15, bloom: 0.6 };
  });
  return finishFilm();

  function finishFilm() { return F.done(); }
}
// at home he carries no bag: the kit of his look is only the bag and its strap
function strip(p) { const kit = p.w.kitMat, g = p.root.children.find((o) => o.material === kit)?.geometry; for (const o of p.root.children.filter((q) => q.geometry === g)) p.root.remove(o); p.lines = p.lines.filter((q) => q.geometry !== g); }
