// Daksha, episode 10: Nobody Complained About the Dal. A whole college without feelings, and one fall that brings the laughter back.
// ONE value drives the picture: life(t), 0 (order: one step, one spoon, one mouth, grey) .. 1 (colour, wind, disorder).
// Court: the north wing at z -9, the gate at z +12.4. The cracks are in the sky over the gate (+z). He falls at FALL, the college stands around CEN.
import * as THREE from 'three';
import { V, rng, lerp, clamp, ss, smooth, noise, inCubic, outCubic } from '/lib.js';
import { film } from '/cine/film.js';
import { campus, snapshot } from '/cine/places.js';
import { person, POSES, CURLS } from '/cine/people.js';
import { parrot } from '/cine/beings.js';
import { fewShadows } from '/reels/dk-102-do-not-laugh/props.js';
import { bough, ribbon, meeraThings, glasses, fringe, register, pen, phone } from '/reels/dk-103-present-sir/props.js';
import '/reels/dk-105-tell-him-yourself/props.js'; // the grey man: LOOKS.dkGrey
import { softLips } from '/reels/dk-106-elbows/props.js';
import { livingFeather, pocket, pinchOf, cleanNails } from '/reels/dk-107-four-minutes-at-sunset/props.js';
import * as P from './props.js';

const PI = Math.PI, HALF = PI / 2, UP = V(0, 1, 0), sin = Math.sin, cos = Math.cos;
const FIST = [0.7, 1.1, 1.15, 1.2, 1.25], PINCH = [0.50, 0.44, 0.54, 0.74, 0.86], OPEN = [0.1, 0.08, 0.08, 0.10, 0.14];
const pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t)), xyz = (p) => ({ x: p.x, y: p.y, z: p.z }), yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), dir = (yaw, y = 0) => V(sin(yaw), y, cos(yaw));
const tintOf = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
const hash = (i, s = 0) => { const x = sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };

export async function build(ctx) {
  const F = await film(ctx, { hour: 12.6 }), { T, end: E, part: Q } = F, say = (who, t) => F.saying(who, t);
  // ---- people ------------------------------------------------------------------------------------------------------------------------
  const make = async (n) => F.own(P.vivid(softLips(await person(F, n))));
  const [prince, meera, veer, friend1, friend2, sir, cook, grey] = [await make('prince'), await make('meera'), await make('veer'), await make('friend1'), await make('friend2'), await make('dkSir'), await make('dkCook'), await make('dkGrey')];
  [prince, meera, veer].forEach((w) => cleanNails(w)); P.oneCorner(meera, 1);
  const things = F.own(meeraThings(meera)), specs = F.own(glasses()), hairOfSir = F.own(fringe(sir)), scoop = F.own(P.ladle()), hat = F.own(P.cookCap(cook)), glass = F.own(P.tumbler()), mine = F.own(P.dalSpoon()), note = F.own(P.littleBook()), biro = F.own(pen()), roll = F.own(register()), biro2 = F.own(pen('#1a1a2a')), feather = F.own(P.dying(livingFeather(F))), chest = F.own(pocket(prince, { cx: -0.066 }));
  const yard = F.own(campus(F)), hall = F.own(P.mess(F)), room = F.own(P.classRoom(F)), king = F.own(await P.chronos(F)); P.clearCourt(yard); const cords = cordsOf(prince);
  const crowns = []; yard.root.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.customDepthMaterial) return; o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere; if (Math.hypot(c.center.x - 3, c.center.z + 3) < 2.5 && c.center.y > 2.5 && c.radius < 8) crowns.push(o); });
  const paints = new Set(crowns.map((o) => o.material)), groves = []; yard.root.traverse((o) => { if (o.isMesh && paints.has(o.material) && !crowns.includes(o)) groves.push(o); }); const crown = (on, gate = on) => { crowns.forEach((o) => { o.visible = on; }); groves.forEach((o) => { o.visible = gate; }); }; // the tree of the court, and the trees behind the wall that would cover the cracks

  // ---- the one value -----------------------------------------------------------------------------------------------------------------
  const HIC = Q('n11', 0.70), HIC2 = Q('n11', 0.95), VEER = T('n12') + 0.55, ALL = Q('n12', 0.22), FULL = Q('n12', 0.80);
  const life = (t) => 0.05 * ss(HIC, HIC + 0.25, t) + 0.10 * ss(HIC2, HIC2 + 0.3, t) + 0.17 * ss(VEER, VEER + 0.5, t) + 0.68 * ss(ALL, FULL, t);
  // how the lens sees the world at the moment t. sat is also what the people of colour are measured against
  const lens = (t, o = {}) => { const l = life(t); return { exposure: lerp(1.0, 1.10, l), bloom: lerp(0.50, 0.75, l), sat: lerp(0.60, 1.16, l), tint: tintOf('#dfeaf8', '#fff1dc', l), vig: lerp(0.50, 0.38, l), dof: 0.14, grain: undefined, ...o }; };
  const tone = (who, own) => who.vivid(own * 1.12); // own: 1 all his colours, 0 none

  // ---- crowds ------------------------------------------------------------------------------------------------------------------------
  const FALL = V(-0.9, 0, 1.6), WAY = -1.28, BODY = dir(WAY), CEN = FALL.clone().addScaledVector(BODY, 0.85), HEAD = FALL.clone().addScaledVector(BODY, 1.62);
  const LANE = -2.7, ROW = 0.70, PACE = 1.12, march = [];
  for (let r = 0; r < 20; r++) for (let c = 0; c < 10; c++) { const s = c % 2 ? 1 : -1, n = Math.floor(c / 2); march.push({ x: LANE + s * (0.62 + n * 0.76), z: -2.75 + r * ROW, yaw: PI, near: r < 2 && n < 1 ? 0 : r < 5 && n < 3 ? 1 : r < 10 ? 2 : 3, row: r, col: c }); }
  const files = F.own(await P.cohort(F, march, { shadow: true, seed: 3 }));
  const back = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 11; c++) back.push({ x: -6.6 + c * 0.86, z: -0.85 - r * 0.92, yaw: HALF, near: r < 2 ? 1 : r < 4 ? 2 : 3, row: r, col: c });
  const behind = F.own(await P.cohort(F, back.filter((s) => Math.hypot(s.x - 3.3, s.z + 3.1) > 2.1), { shadow: true, seed: 5 }));
  const stars = { meera: -2.20, veer: 2.80, friend1: 2.42, friend2: 3.18, sir: -2.72, cook: 2.02 }, R0 = 2.05, spotOf = (n, r = R0) => CEN.clone().add(dir(stars[n]).multiplyScalar(r)), taken = Object.keys(stars).map((n) => spotOf(n)), rings = [];
  [2.05, 2.62, 3.2, 3.8, 4.4, 5.05, 5.7, 6.4].forEach((r, ri) => { const n = Math.round(r * 6.28 / (0.60 + ri * 0.035)); for (let i = 0; i < n; i++) { const a = (i + (ri % 2) * 0.5) / n * PI * 2, x = CEN.x + sin(a) * r, z = CEN.z + cos(a) * r; if (x < -6.9 || Math.hypot(x - 3.3, z + 3.1) < 2.2 || z > 11.2 || z < -8.0 || taken.some((p) => Math.hypot(p.x - x, p.z - z) < 0.60)) continue; rings.push({ x, z, yaw: a + PI, near: ri === 0 && cos(a) < -0.3 ? 0 : ri < 2 ? 1 : ri < 5 ? 2 : 3, ring: ri, a, r }); } });
  const circle = F.own(await P.cohort(F, rings, { shadow: true, seed: 9 }));
  const HERE = 2 * 16 + 10, eaters = Array.from({ length: P.MESS.seats }, (_, i) => ({ ...hall.spots.seat(i), i })).filter((s) => s.i !== HERE && !(s.table === 1 && s.place > (s.side < 0 ? 10 : 11)) && !(s.table !== 1 && s.place > 13)).map((s) => ({ ...s, near: s.table === 1 && s.place > 7 ? (s.place > 9 ? 0 : 1) : 2 }));
  const diners = F.own(await P.cohort(F, eaters, { seed: 4 })), cutlery = F.own(P.spoons(diners));
  const MINE = 9, pupilSpots = Array.from({ length: P.ROOM.seats }, (_, i) => ({ ...room.spots.seat(i), i })).filter((s) => s.i !== MINE).map((s) => ({ ...s, near: s.row < 2 ? 0 : s.row < 5 ? 1 : 2 })), pupils = F.own(await P.cohort(F, pupilSpots, { seed: 6 }));
  const walkers = F.own(await P.cohort(F, Array.from({ length: 14 }, (_, i) => ({ x: 0, z: 0, yaw: HALF, near: 1 })), { seed: 8 }));
  const UPON = HEAD.clone().addScaledVector(BODY, -0.2), near = F.own(await P.cohort(F, [0.86, 1.42, 2.05].flatMap((r, ri) => { const n = [9, 16, 24][ri]; return Array.from({ length: n }, (_, i) => { const a = (i + ri * 0.5) / n * PI * 2 + 0.17; return { x: UPON.x + sin(a) * r, z: UPON.z + cos(a) * r, yaw: a + PI, near: ri === 0 ? 0 : ri === 1 ? 1 : 2, a, r, i, ri }; }); }).filter((s) => !(s.ri === 0 && (s.i === 1 || s.i === 7))), { seed: 11 }));
  const strands = F.own(P.threads(F, 200)), birds = F.own(P.laughBirds(F, 150)), ball = F.own(P.football()), snake = F.own(P.lace()), midge = F.own(P.fly()), puff = F.own(P.dustBurst(F)), door = F.own(P.starDoor());

  // indoors the light of the sky is taken back, so that the bars of sun can be seen. After room.at()
  const skyLights = ctx.scene.children.filter((o) => o.isHemisphereLight || (o.isDirectionalLight && !o.castShadow)), dim = (k) => { skyLights.forEach((o) => { o.intensity *= k; }); ctx.scene.environmentIntensity *= k; };
  // ---- light and sky -----------------------------------------------------------------------------------------------------------------
  const NOON = [0.42, 0.74, 0.52], NORTH = [-0.62, 0.52, 0.62];
  const court = (t, { sun = NOON, at = CEN, size = 6, leaves = true, gate = leaves, sky = {}, air = {}, wind, hour = 12.6 } = {}) => { const l = life(t); yard.at(t, { hour, wind: wind ?? lerp(0.10, 1.2, l), sky: { sun, clouds: lerp(0.12, 0.30, l), ...sky }, air: { density: 0.005, rays: lerp(0.5, 1.1, l), ...air } }); F.lamp(0); F.lamp(1); crown(leaves, gate); F.focus(at, size); };
  const heaven = (t, o = {}) => { cords(!o.pocket); for (const c of [files, behind, circle, diners, pupils, walkers, near]) if (c.root.visible) c.cull(F.camera); king.at(t, { crack: 1, silver: 0.9, dull: lerp(0.42, 0, life(t)), ...o }); }; // in every shot, after the camera
  const around = (t, p, d, a, h, { shift = V(), ...o } = {}) => F.cam(t, [p.x + sin(a) * d, p.y + h, p.z + cos(a) * d], p.clone().add(shift), { fov: 30, hand: 0.004, focus: p, ...o });
  const COOL = { color: '#e6effb', rimColor: '#d8ecff' }, WARM = { color: '#ffe6c4', rimColor: '#ffd79a' };
  const faceLight = (who, t, o = {}) => { const l = life(t); F.rimFor(who.head(), { k: 0.95, key: 0.9, face: lerp(0.55, 0.8, l), rim: lerp(1.3, 1.9, l), color: tintOf(COOL.color, WARM.color, l), rimColor: tintOf(COOL.rimColor, WARM.rimColor, l), ...o }); };
  const step = (t, o = 0) => (t * PACE / P.STEP + o) % 1; // everybody's legs, all the time

  // 1  two hundred people with one step, and one who does not fit ------------------------------------------------------------------------
  F.shot(0, T('n2'), (t, k) => {
    const L = lens(t, { exposure: 1.02, dof: 0.05, vig: 0.44, bloom: 0.62 }); court(t, { sun: NORTH, at: V(LANE, 0.6, -1.5), size: 6.5, leaves: false, air: { density: 0.005, rays: 0.9 } }); files.at(t, (s) => ({ act: ['march', step(t)], z: s.z - PACE * t }));
    const b = V(LANE + 0.34 - 0.10 * k, 0, lerp(-0.9, -6.2, k * 0.92)); ball.at(b, V(-0.1, 0, -1), 5.3 * k); const turn = ss(0.55, 1.05, t), again = ss(1.75, 2.2, t), p = V(LANE - 0.06, 0, -3.55 - 0.10 * smooth(k)), eye = b.clone().setY(0.1).lerp(V(LANE + 1.4, 1.55, -4.4), again);
    prince.at(t, { ...xyz(p), yaw: PI + lerp(0.10, -0.55, turn) + 0.75 * again, blend: ['idle', 'wave', 1 - ss(1.15, 1.75, t)], lean: [0.05 * turn, 0.12 * turn - 0.2 * again, 0.05], look: eye, face: [{ worried: 0.45, BRW_Surprised: 0.5, MTH_Fun: 0.25 }, { worried: 0.8, BRW_Surprised: 0.3, MTH_Down: 0.45 }, ss(1.0, 1.6, t)], wind: 0.3 }); tone(prince, 1, L);
    faceLight(prince, t, { k: 1.1, rim: 2.0 }); F.cam(t, [LANE + 0.10, 2.34, lerp(-7.45, -6.95, smooth(k))], [LANE + 0.02, 1.80, -3], { fov: 62, hand: 0.006, focus: prince.head() }); heaven(t, { crack: 0.96 + 0.04 * k, silver: 1.05, dull: 0.25, net: V(0.03, 0.25, 1) }); return L;
  });

  // ---- the mess ----------------------------------------------------------------------------------------------------------------------
  const EATS = Q('n2', 0.36), bite = (t) => (((t - EATS) / 2.35 + P.EAT.mouth) % 1 + 1) % 1, ME = hall.spots.seat(HERE);
  const messAir = { density: 0.010, rays: 1.5, color: '#8ea6ba' }, dine = (t, o = {}) => { const q = bite(t); diners.at(t, () => ({ act: ['eat', q], mouth: 0.75 * pulse(q, 0.40, 0.50, 0.04) }), { blobs: 0 }); cutlery.at(q, o.hidden); };
  // 2  one spoon
  const c3 = Q('n2', 0.42);
  F.shot(T('n2'), c3, (t, k) => {
    const L = lens(t, { exposure: 1.06, dof: 0.12 }); hall.at(t, { air: messAir, at: V(0, 0.8, 9.4), size: 3.8, lamp: 0.34 }); dim(0.58); dine(t); const see = ss(0.25, 0.6, k), bowl = hall.spots.bowl(HERE);
    prince.at(t, { x: ME.x, z: ME.z, yaw: ME.yaw, pose: 'sit', seat: P.SEAT, table: P.TABLE, lean: [0.10, 0.12, 0], look: V(0.66, 1.18, 10.1).lerp(V(0.50, 1.16, 11.1), see), face: { worried: 0.7, BRW_Surprised: 0.45, MTH_Down: 0.3 }, wind: 0, hands: { right: { to: bowl.clone().add(V(-0.02, 0.31, 0.06)), f: V(-0.60, 0.25, -0.75), n: V(-0.5, -0.8, 0.2), p: V(-0.2, -0.8, 0.8), c: [0.62, 0.70, 0.95, 1.1, 1.2] }, left: { to: bowl.clone().add(V(-0.10, 0.03, 0.17)), f: V(1, 0, -0.1), n: V(0, -1, 0), p: V(-0.3, -1, 0.3), c: OPEN } } });
    const grip = pinchOf(prince, 'right'), way = V(-0.80, 0.05, -0.60).normalize(); mine.at(grip.clone().addScaledVector(way, 0.085), way.clone().negate()); tone(prince, 1, L); faceLight(prince, t); F.cam(t, [0.10, 1.40, lerp(13.85, 13.30, smooth(k))], [-0.16, 0.90, 7.4], { fov: 48, hand: 0.004, focus: V(-0.5, 1.1, 10) }); heaven(t); return L;
  });
  // 3  the cook waits for his fight
  F.shot(c3, T('n3'), (t, k, age) => {
    const L = lens(t, { exposure: 1.05, dof: 0.30 }), gone = ss(1.92, 2.25, age); hall.at(t, { air: messAir, at: V(0, 1.1, 1), size: 2.6, lampZ: 2.0, lamp: 0.9, steam: 1.2 }); dim(0.8); const A = V(-0.42, 0, 0.56), sink = ss(0.95, 1.55, age), left = ss(0.10, 0.28, age) * (1 - ss(0.50, 0.68, age)), right = ss(0.50, 0.68, age) * (1 - ss(1.00, 1.25, age)), quiver = ss(1.20, 1.45, age) * (1 - ss(1.88, 2.02, age));
    const hurt = { BRW_Sorrow: 0.95, EYE_Sorrow: 0.35, MTH_Sorrow: 0.35 + 0.35 * quiver * (0.5 + 0.5 * sin(t * 41)), MTH_Down: 0.3 + 0.4 * quiver * (0.5 + 0.5 * sin(t * 53 + 1)), wet: 0.9, spark: 1.2 };
    const grip = V(A.x - 0.33, lerp(1.30, 1.10, sink), A.z + lerp(0.20, 0.30, sink)); cook.at(t, { ...xyz(A), pose: 'dkFists', look: V(A.x - 1.3 * left + 1.3 * right, 1.52 - 0.5 * sink, 4), lookK: 0.9, lean: [0.05 * sink, 0, 0], nod: 0.10 * sink, blink: pulse(age, 0.46, 0.60, 0.05) + pulse(age, 1.02, 1.16, 0.05), wind: 0, face: gone > 0 ? Object.fromEntries(Object.entries(hurt).map(([n, x]) => [n, n === 'spark' ? lerp(x, 0.2, gone) : x * (1 - gone)])) : [{ BRW_Angry: 0.85, MTH_Down: 0.35, spark: 1.3 }, hurt, sink],
      hands: { right: { to: grip, f: V(0.75, 0.15, 0.55), n: V(0.45, -0.1, -0.8), p: V(-0.9, -0.8, -0.2), c: FIST } } });
    const up = V(0.10 + 0.75 * sink, lerp(-1, 0.55, sink), 0.12 + 0.2 * sink).normalize(), palm = cook.hand('right'); scoop.root.visible = true; scoop.root.position.copy(palm).addScaledVector(V(0.4, 0, 0.6), 0.02).addScaledVector(up, 0.05); scoop.root.quaternion.setFromUnitVectors(UP, up); tone(cook, 1 - gone, L); hat.at(); faceLight(cook, t, { side: 1 });
    F.cam(t, [-0.36, 1.50, 2.72], [-0.39, 1.445, 0.5], { fov: 31, hand: 0.003, focus: cook.head() }); heaven(t); return L;
  });

  // ---- the sky takes ours --------------------------------------------------------------------------------------------------------------
  const c4 = Q('n3', 0.33), CRACK = T('n3') + 0.42;
  // 4a  straight up: the glass breaks further
  F.shot(T('n3'), c4, (t, k, age) => {
    const L = lens(t, { exposure: 1.0, sat: 0.78, dof: 0.02, bloom: 0.7 }); court(t, { sun: NORTH, at: V(-2, 0, 3), leaves: false }); files.at(t, (s) => ({ act: ['march', step(t)], z: s.z + 1.5 - PACE * age })); F.shake(t, CRACK, 0.03, 0.4);
    F.cam(t, [LANE + 0.35, 0.45, -3.4], [LANE + 0.2 + 0.2 * k, 6.1, 4.2], { fov: 66, roll: -0.10 + 0.05 * k, hand: 0.004 }); heaven(t, { crack: lerp(0.62, 1, ss(0, 0.30, t - CRACK)) - 0.10 * (1 - ss(CRACK, CRACK + 0.05, t)), silver: 1.0 + 0.7 * pulse(t, CRACK, CRACK + 0.7, 0.08), dull: 0.12 }); return L;
  });
  // 4b  a thread of colour leaves every head
  F.shot(c4, T('n4'), (t, k, age) => {
    const L = lens(t, { exposure: 0.98, sat: 0.80, bloom: 0.85, dof: 0.10 }), up = smooth(clamp((age - 0.5) / 2.3)); court(t, { sun: NORTH, at: V(LANE, 1, 0), size: 5, leaves: false, air: { density: 0.009 } }); const heads = files.list.map((s) => V(s.x, 0, s.z)); files.at(t, (s) => { heads[s.id].set(s.x, 1.66 * s.tall, s.z + 0.8); return { act: ['still', 0], z: s.z + 0.8, yaw: PI, life: 0.95 * (1 - ss(0.2 + 1.6 * hash(s.id), 0.8 + 1.9 * hash(s.id), age)) }; });
    F.cam(t, [LANE - 0.35, lerp(1.62, 1.45, up), lerp(-4.3, -4.0, k)], [LANE + 0.1, lerp(1.75, 5.2, up), 1.2], { fov: 56, hand: 0.004, focus: 3.5 }); strands.at(t, heads, { k: 1.9, to: F.camera.position.clone().addScaledVector(king.C, 60), grow: ss(-0.3, 0.9, age), wide: 2.3 }); heaven(t, { silver: 1.15, dull: 0.20 }); return L;
  });

  // ---- the promise, and the clip ------------------------------------------------------------------------------------------------------
  const c6 = Q('n4', 0.42), GREY = V(0, 0, -0.9);
  // 5  a memory: the grey one makes his offer. The mouth is half a second late
  F.shot(T('n4'), c6, (t, k) => {
    F.sky({ hour: 5.1, sun: [0.3, 0.05, -1], clouds: 0.4, moon: 0 }); F.fog({ density: 0.05, rays: 0.6, color: '#3a5670' }); F.focus(GREY, 2); grey.at(t, { ...xyz(GREY), yaw: 0.10, pose: 'stand', wind: 0, blink: 0, face: { cold: 0.8, MTH_Fun: 0.15 }, look: V(0.1, 1.55, 3), say: { at: T('n4') + 0.62, secs: 1.15 } }); grey.vivid(1.1); F.lamp(0, V(-0.6, 2.2, 0.3), 1.5, '#9fd8ff', 4); door.root.position.set(0, 1.5, 0); door.at(t, 0.85);
    F.rimFor(grey.head(), { k: 0.9, key: 0.8, rim: 2.2, face: 0.5, color: '#d6ecff', rimColor: '#e6faff' }); const h = grey.head(); F.cam(t, [0.30, h.y + 0.01, 1.22 - 0.15 * k], [0.02, h.y - 0.13, -0.9], { fov: 32, hand: 0.004, focus: h }); heaven(t, { crack: 0, dull: 0 }); return { exposure: 1.02, bloom: 0.9, sat: 0.9, vig: 0.6, dof: 0.2, tint: '#dcecff' };
  });
  // 6  forty thousand laughing faces go out, one after another
  const twig = F.own(bough()), bird = F.own(parrot(F)), bow = ribbon(bird), old = F.own(phone(P.smilers, { back: '#26324a', w: 0.112, h: 0.210 })); fewShadows(bird.root, 6); const TW = V(2.3, 3.45, -0.8), shotOfHer = { root: twig.root, at(tt) { yard.root.visible = true; F.sky({ hour: 10.3, sun: [0.30, 0.50, -0.80], clouds: 0.3 }); F.focus(TW, 1.6); twig.root.position.copy(TW); twig.at(tt, { left: 1, right: 1 }); bird.body.visible = true; bird.at(tt, { ...xyz(TW), yaw: 0.05, scale: 1.35, glow: 0.12, stars: 0.35, wind: 0.2, beak: 0.8, neck: 0.8, crest: 0.8, look: TW.clone().add(V(-0.2, -0.2, 2)), openL: 0.2, openR: 0.2, outL: 0.4, outR: 0.4, blink: 0 }); bow.at(tt, { wind: 0.6, lift: 0.12 }); F.rimFor(bird.eye, { k: 1, reach: 1.6 }); } };
  const clip = snapshot(F, shotOfHer, { cam: { from: TW.clone().add(V(0.12, 0.10, 1.12)).toArray(), look: TW.clone().add(V(0, -0.05, 0)).toArray(), fov: 27 }, t: 2, size: 640, more: [yard.root, bird.root] }); clip.repeat.set(0.474, 1); clip.offset.set(0.263, 0);
  F.shot(c6, T('n5'), (t, k, age) => {
    const L = lens(t, { exposure: 1.0, sat: 0.86, dof: 0.34, bloom: 0.55 }); hall.at(t, { air: { density: 0.012, rays: 0.8, color: '#a9bccb' }, at: V(0, 0.8, 9.6), size: 2 }); dine(t); const slide = smooth(clamp(age / 0.45)), p = V(lerp(0.27, 0.105, slide), 0.751 + 0.098, 9.90); old.root.position.copy(p); old.root.rotation.set(-0.40, 0.10, 0.0); old.at({ grey: Math.round(clamp((age - 0.55) / 0.30, 0, 6) * 5) / 5, n: '40,000 SMILES' }, { picture: clip, light: 1.0 }); glass.root.visible = true; glass.root.position.set(p.x - 0.005, 0.751, p.z - 0.085);
    F.cam(t, [0.13, 1.12, 10.60 - 0.04 * k], [0.13, 0.800, 9.92], { fov: 33, hand: 0.003, focus: p }); heaven(t); return L;
  });

  // ---- the class ---------------------------------------------------------------------------------------------------------------------
  const c7 = Q('n5', 0.60), PRESENT = Q('n5', 0.40), DESK = room.spots.desk, SIR = room.spots.sir, roomAir = { density: 0.016, rays: 1.3, color: '#a7bccd' };
  const answer = (t) => { const a = t - PRESENT; return a < 0 || a > 0.95 ? 0 : clamp(Math.max(0.55 * pulse(a, 0, 0.22, 0.07), 0.85 * pulse(a, 0.17, 0.48, 0.09), 0.7 * pulse(a, 0.55, 0.90, 0.10))); }; // Pre - sent - sir
  const pupilsAt = (t) => pupils.at(t, () => ({ act: ['desk', 0], mouth: answer(t) }), { blobs: 0 });
  const lecturer = (t, o = {}) => { sir.at(t, { ...xyz(SIR), yaw: 0, pose: 'stand', wind: 0, ...o }); hairOfSir.at(); specs.wear(sir, 0.4); };
  // 7a  sixty people, one mouth
  F.shot(T('n5'), c7, (t, k) => {
    const L = lens(t, { exposure: 1.12, dof: 0.06 }); room.at(t, { air: roomAir, size: 5.2, at: V(0, 0.8, 5), lamp: 0.6 }); dim(0.70); pupilsAt(t); const me = room.spots.seat(MINE), turn = ss(PRESENT - 0.1, PRESENT + 0.35, t), other = ss(PRESENT + 0.75, PRESENT + 1.1, t);
    prince.at(t, { x: me.x, z: me.z, yaw: me.yaw, pose: 'dkDesk', look: V(0, 1.4, 0).lerp(V(me.x + 1.4, 1.15, me.z - 0.2), turn).lerp(V(me.x - 1.5, 1.2, me.z - 0.1), other), lean: [0.06, 0.15 * turn - 0.3 * other, 0], face: { worried: 0.8, BRW_Surprised: 0.5 * turn, MTH_Down: 0.4 }, wind: 0 }); tone(prince, 1, L); faceLight(prince, t, { k: 1.1 });
    F.cam(t, [0.14, 1.86, lerp(1.02, 1.42, smooth(k))], [0.04, 0.62, 5.6], { fov: 54, hand: 0.004, focus: 4 }); heaven(t); return L;
  });
  // 7b  Sir closes the book over sixty present people
  F.shot(c7, T('n6'), (t, k, age) => {
    const L = lens(t, { exposure: 1.02, dof: 0.34 }), shut = smooth(clamp((age - 0.35) / 0.55)), up = ss(0.9, 1.35, age); room.at(t, { air: roomAir, size: 3, at: V(0, 1.1, 2) }); pupilsAt(t); lecturer(t, { y: SIR.y - 0.10, z: SIR.z + 0.02, lean: [0.34, 0, 0], look: DESK.clone().add(V(0, 0.05, -0.1)).lerp(V(0.1, 1.25, 5), up), lookK: 0.9, face: { spark: 0.15, EYE_Close: 0.12 }, blink: pulse(age, 1.5, 1.68, 0.06), hands: { left: { to: DESK.clone().add(V(0.19, 0.038, -0.16)), f: V(-0.35, -0.05, 1), n: V(0, -1, 0), p: V(1, -0.2, -0.5), c: OPEN }, right: { to: DESK.clone().add(V(-0.19, 0.038, -0.16)), f: V(0.35, -0.05, 1), n: V(0, -1, 0), p: V(-1, -0.2, -0.5), c: OPEN } } }); tone(sir, 0.0, L);
    roll.root.position.copy(DESK).add(V(0, 0.012, 0)); roll.root.rotation.set(0, PI, 0); roll.at(0); void shut; const h = sir.head(); faceLight(sir, t); F.cam(t, [0.30 - 0.04 * k, 1.46, 3.42 - 0.10 * k], [0.03, 1.33, 1.0], { fov: 36, hand: 0.003, focus: h }); heaven(t); return L;
  });

  // ---- the corridor --------------------------------------------------------------------------------------------------------------------
  const FL = 0.15, A = V(-1.68, FL, -9.95), B = V(-0.92, FL, -10.02), corridor = (t, o = {}) => { court(t, { sun: [0.45, 0.55, 0.70], at: V(-1.3, 1.3, -9.8), size: 3.2, air: { density: 0.012, rays: 0.8 }, ...o }); F.lamp(1, V(-1.2, 2.9, -10.2), 1.5, '#dfeaff', 7); };
  const line = (t, { z = -11.12, gap = 0.80, v = 1.12, x0 = -9, dir: d = 1 } = {}) => walkers.at(t, (s, i) => { const n = i % 7, r = Math.floor(i / 7), span = 7 * gap; return { act: ['march', step(t)], x: d * (((n * gap + t * v) % span + span) % span) - 3.9 + (d < 0 ? 5.6 : 0), y: FL, z: z + 0.0 * r, yaw: d * HALF, hide: r > 0 }; });
  const herSelf = (t, o = {}) => { meera.at(t, { ...xyz(B), yaw: -HALF + 0.35, pose: 'stand', wind: 0.05, face: { spark: 0.35 }, ...o }); things.at(); };
  // 8  his best joke
  F.shot(T('n6'), T('m1'), (t, k, age) => {
    const L = lens(t, { exposure: 1.08, dof: 0.16 }); corridor(t); line(t); const s = age * 3.1, i = Math.floor(s), q = smooth(clamp((s - i) * 2.2)), a = i % 2 ? 'dkJokeB' : 'dkJokeA', b = i % 2 ? 'dkJokeA' : 'dkJokeB', bounce = 0.03 * Math.abs(sin(s * PI));
    prince.at(t, { ...xyz(A), y: FL, yaw: HALF - 0.42 + 0.12 * sin(s * 1.7), blend: [a, b, q], look: V(B.x, 1.60, B.z + 0.05), lean: [0.02, 0.1 * sin(s * 2.2), 0.06 * sin(s * 1.6)], face: [{ BRW_Surprised: 0.8, MTH_Joy: 0.35, spark: 1.5 }, { BRW_Joy: 0.6, EYE_Joy: 0.35, MTH_Fun: 0.4, spark: 1.4 }, 0.5 + 0.5 * sin(s * 2.4)], say: true, wind: 0.2, float: 0 * bounce }); herSelf(t, { look: prince.head(), hands: { left: { to: V(B.x - 0.17, 1.13, B.z + 0.14), f: V(-0.7, 0.5, 0.3), n: V(-0.3, 0.8, -0.2), p: V(0.6, -1, 0), c: OPEN } } }); meera.hold(note, 'left', [0, 0.02, 0.012], [0, 0, 0]);
    tone(prince, 1, L); tone(meera, 0.26, L); faceLight(prince, t, { side: -1 }); F.rimFor(meera.head(), { k: 0.8, key: 0.9, rim: 1.4, ...COOL }); F.cam(t, [-1.30 + 0.10 * k, 1.52, -6.72 - 0.10 * k], [-1.30, 1.22, -10], { fov: 38, hand: 0.005, focus: prince.head() }); heaven(t); return L;
  });
  // 9  "Noted."
  F.shot(T('m1'), T('v1'), (t, k, age) => {
    const L = lens(t, { exposure: 1.08, dof: 0.42 }); corridor(t); line(t, { z: -11.2 }); const up = ss(0.40, 0.62, age), PG = V(B.x - 0.22, 1.235, B.z + 0.20), n = V(0.35, 0.80, 0.15).normalize(), dot = PG.clone().add(V(0.0, 0.012, -0.012)), lift = 0.03 * ss(0.32, 0.46, age), scr = 0.012 * sin(age * 26) * (1 - ss(0.22, 0.32, age));
    note.root.visible = true; note.root.position.copy(PG); const y = V(-0.75, 0.42, 0.30).normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = y.clone().cross(z); note.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    herSelf(t, { yaw: -0.95, look: PG.clone().lerp(V(A.x, 1.62, A.z), up), lookK: 0.95, say: say('meera', t), blink: pulse(age, 0.36, 0.50, 0.05), hands: { left: { to: PG.clone().addScaledVector(z, -0.030).addScaledVector(y, -0.05), f: y, n: z, p: V(0.7, -1, 0), c: OPEN }, right: { to: dot.clone().add(V(0.05 + scr, 0.075 + lift, 0.055)), f: V(-0.60, -0.42, -0.50), n: V(-0.4, -0.7, 0.3), p: V(-0.5, -1, 0.3), c: CURLS.pen } } }); biro.root.visible = true; const pinch = pinchOf(meera, 'right'); biro.root.position.copy(dot).add(V(scr, lift, 0)); biro.root.quaternion.setFromUnitVectors(UP, pinch.clone().sub(biro.root.position).normalize());
    tone(meera, 0.26, L); const h = meera.head(); faceLight(meera, t); F.cam(t, [h.x - 1.02, h.y + 0.02, h.z + 1.06], [h.x - 0.06, h.y - 0.150, h.z + 0.02], { fov: 29, hand: 0.003, focus: h }); heaven(t); return L;
  });
  // 10, 11  a collar without hate
  const PV = V(-1.62, FL, -9.80), VV = V(-1.08, FL, -9.80), c11 = Q('v1', 0.54);
  const pair = (t, hold, fix, o = {}) => { // hold: how strong the fist is; fix 0..1: both hands make the collar straight and let go
    const he = { ...xyz(PV), yaw: HALF, pose: 'stand', wind: 0.05, lean: [-0.06 * hold, 0, 0], look: V(VV.x, 1.68, VV.z), face: { worried: 0.7, BRW_Surprised: 0.35, wet: 0.4, MTH_Down: 0.3 }, ...(o.prince || {}) }; prince.at(t, he); const N = prince.part('neck'), col = (side, x = 0.075, y = -0.035) => N.clone().add(V(x, y, side));
    const off = ss(0.72, 1.0, fix), both = ss(0.0, 0.25, fix), pat = 0.012 * sin(fix * 26) * pulse(fix, 0.25, 0.72, 0.1), R = col(0.030 + 0.030 * both).add(V(0.055 + 0.16 * off, -0.012 - 0.26 * off + pat, 0.0)), Lh = col(-0.060).add(V(0.055 + 0.16 * off, -0.012 - 0.26 * off - pat, -0.0));
    veer.at(t, { ...xyz(VV), yaw: -HALF, pose: 'stand', wind: 0.05, say: say('veer', t), hands: { right: { to: R, f: V(-1, lerp(0.15, 0.45, both) - 0.7 * off, -0.1), n: V(0.05, lerp(-0.25, -0.8, both), -1 + both), p: V(0.5, -1, 0.35), c: FIST.map((x, i) => lerp(x * lerp(0.62, 1, hold), PINCH[i] * 0.7, both)) }, left: { to: lerpV(V(VV.x - 0.02, FL + 0.84, VV.z - 0.24), Lh, both), f: V(-0.3 - 0.7 * both, -1 + 1.35 * both - 0.7 * off, 0), n: V(0, -0.3, 1), p: V(0.5, -1, -0.35), c: lerp(0, 1, both) > 0.5 ? PINCH.map((x) => x * 0.7) : CURLS.rest } }, ...(o.veer || {}) }); return veer.hand('right');
  };
  const lerpV = (a, b, k) => a.clone().lerp(b, k);
  F.shot(T('v1'), c11, (t, k, age) => {
    const L = lens(t, { exposure: 1.06, dof: 0.24 }); corridor(t); line(t, { z: -11.2 }); const down = ss(0.95, 1.35, age), hold = 1 - 0.85 * ss(0.8, 1.6, age), hand = V(-1.48, 1.44, -9.78); pair(t, hold, 0, { veer: { look: V(PV.x, 1.66, PV.z).lerp(hand, down), lean: [0.10 - 0.05 * down, 0, 0], face: [{ BRW_Angry: 0.55, EYE_Close: 0.05, spark: 0.8 }, { BRW_Sorrow: 0.7, BRW_Surprised: 0.3, spark: 1.0 }, down] } });
    tone(prince, 1, L); tone(veer, 0.30, L); faceLight(veer, t, { side: 1 }); F.rimFor(prince.head(), { k: 0.8, key: 0.8, rim: 1.4, ...COOL }); const s = smooth(k); F.cam(t, [lerp(-1.36, -1.34, s), lerp(1.55, 1.58, s), lerp(-7.45, -8.35, s)], [-1.35, lerp(1.40, 1.50, s), -9.8], { fov: 34, hand: 0.004, focus: veer.head() }); heaven(t); return L;
  });
  F.shot(c11, T('n7'), (t, k, age) => {
    const L = lens(t, { exposure: 1.08, dof: 0.44 }); corridor(t); line(t, { z: -11.2 }); const up = ss(0.50, 0.85, age), fix = clamp((age - 0.75) / 1.45); pair(t, 0.15, fix, { veer: { look: V(-1.50, 1.45, -9.78).lerp(V(PV.x, 1.67, PV.z), up), lean: [0.03, 0, 0], tilt: 0.06, face: { BRW_Sorrow: 0.85, EYE_Sorrow: 0.35, MTH_Sorrow: 0.18, wet: 0.65, spark: 1.2 } } });
    tone(prince, 1, L); tone(veer, 0.42, L); const h = veer.head(); faceLight(veer, t, { side: -1 }); F.cam(t, [PV.x - 0.36, FL + 1.42, PV.z + 0.98], [PV.x + 0.33, FL + 1.415, PV.z], { fov: 44, hand: 0.003, focus: h }); heaven(t); return L;
  });
  // 12  the feather in his pocket dies from the top down
  F.shot(T('n7'), T('n8'), (t, k, age) => {
    const L = lens(t, { exposure: 1.02, sat: 0.82, dof: 0.40, bloom: 0.7 }); corridor(t, { sun: [-0.35, 0.55, 0.75], at: V(-1.5, 1.3, -9.7), size: 1.6 }); const dead = clamp((age - 0.55) / 1.65), hand = ss(1.75, 2.35, age), P0 = V(-1.5, FL, -9.55), o = { ...xyz(P0), yaw: 0.15, pose: 'stand', wind: 0.06, look: V(-1.55, 1.18, -9.2), lookK: 0.8, nod: 0.05, face: { BRW_Sorrow: 0.9, EYE_Sorrow: 0.4, MTH_Sorrow: 0.35, wet: 0.9, spark: 1.3 } };
    prince.at(t, { ...o, quick: true }); chest.at(feather, t, { glow: 0.9 * (1 - dead) + 0.04, voice: 0.35 * (1 - dead) * (0.5 + 0.5 * sin(t * 5)), air: 0.6 * (1 - dead) }); const S = chest.spot.clone(); prince.at(t, { ...o, hands: hand > 0 ? { left: { to: S.clone().add(V(0.12 + 0.25 * (1 - hand), -0.07 - 0.28 * (1 - hand), 0.045 + 0.05 * (1 - hand))), f: V(-1, 0.55, 0.0), n: V(-0.05, 0.05, -1), p: V(1, -0.7, 0.1), c: [0.15, 0.12, 0.12, 0.14, 0.18], k: ss(0, 0.2, hand) } } : {} }); chest.at(feather, t, { glow: 0.9 * (1 - dead) + 0.04, voice: 0.35 * (1 - dead) * (0.5 + 0.5 * sin(t * 5)), air: 0.6 * (1 - dead) }); feather.dead(dead); if (dead < 1) feather.light(F, 3, 0.7 * (1 - dead), { off: V(0, 0.05, 0.12) });
    tone(prince, 1.08, L); faceLight(prince, t, { k: 0.8 }); F.cam(t, [S.x + 0.03, S.y + 0.05, S.z + lerp(0.80, 0.70, smooth(k))], [S.x + 0.035, S.y + 0.020, S.z], { fov: 32, hand: 0.003, focus: S }); heaven(t, { pocket: true }); return L;
  });

  // ---- the fall ------------------------------------------------------------------------------------------------------------------------
  const HIT = Q('n9', 0.31), c14 = Q('n8', 0.52), c16 = Q('n9', 0.82), crowdStop = (t) => ss(HIT + 0.02, HIT + 0.16, t);
  const ranks = (t, o = {}) => behind.at(t, (s) => { const stop = crowdStop(t), tt = Math.min(t, HIT + 0.05); return { act: ['march', step(tt)], to: ['still', 0], mix: stop, x: s.x + (((tt - T('n8')) * 0.0 + tt * PACE) % 0.86), yaw: HALF - 1.25 * ss(HIT + 0.55, HIT + 0.75, t) * (o.turn ?? 1), life: 0 }; });
  // 13  he runs to scream; behind him a long white snake
  F.shot(T('n8'), c14, (t, k, age) => {
    const L = lens(t, { exposure: 1.06, dof: 0.10, sat: 0.72 }), v = 4.3, x = 5.0 - v * age, z = 4.6, Pn = V(x, 0, z); court(t, { at: V(x, 0.8, z), size: 4 }); behind.at(t, (s) => ({ act: ['march', step(t)], x: s.x + (t * PACE) % 0.86, life: 0 })); prince.at(t, { ...xyz(Pn), yaw: -HALF, pose: 'run', walk: 0, dist: v * age, wind: 0.8, look: V(x - 4, 1.7, z + 0.4), face: { MTH_A: 0.75 * ss(0.5, 1.3, age), BRW_Sorrow: 0.7, BRW_Angry: 0.4, EYE_Close: 0.12, MTH_E: 0.3 }, fall: undefined });
    const f = prince.part('footL'), pts = [f.clone().add(V(-0.06, 0.035, 0.02)), f.clone().add(V(0.05, 0.02 + 0.2 * f.y, 0.06))]; for (let i = 1; i < 9; i++) { const q = i / 8, sx = f.x + 0.12 + q * 1.35, w = x + sx; pts.push(V(sx, 0.012 + 0.32 * f.y * (1 - q) ** 2 + 0.05 * Math.abs(sin(sx * 5 + t * 9)) * (1 - q), f.z + 0.06 + 0.10 * q * sin(sx * 7.5 + w * 0))); } snake.at(pts);
    tone(prince, 1, L); faceLight(prince, t); F.cam(t, [x - 0.55, 0.86, z + 3.7], [x + 0.12, 0.92, z], { fov: 40, hand: 0.02, focus: prince.head() }); heaven(t); return L;
  });
  // 14  the other foot
  const LAND = V(-0.4, 0, 1.6);
  F.shot(c14, T('n9'), (t, k, age) => {
    const L = lens(t, { exposure: 1.04, dof: 0.42, sat: 0.74 }), q = clamp(age / 1.18), land = q >= 1, tight = ss(1.18, 1.36, age); court(t, { at: LAND, size: 1.4 }); behind.at(t, () => ({ act: ['march', step(t)], life: 0 }), { simple: true }); prince.at(t, { ...xyz(LAND), yaw: WAY, pose: 'dkStep', fall: q, wind: 0.1, lean: [0.12, 0, 0] });
    const s = dir(WAY + HALF), at = (x, y, z) => LAND.clone().addScaledVector(s, x).addScaledVector(BODY, z).setY(y), f = prince.part('footL'), top = f.clone().addScaledVector(BODY, 0.085).add(V(0, 0.028, 0)), pull = 0.05 * (1 - tight);
    snake.at([top, top.clone().addScaledVector(s, -0.055).add(V(0, -0.02, 0)), at(0.00, 0.012, 0.30 - 0.05 * tight), at(-0.045, 0.007, 0.20 + pull), at(-0.075, 0.007, 0.10), at(-0.060, 0.007, 0.02), at(-0.10 - pull, 0.007, -0.10), at(-0.06, 0.007, -0.20), at(-0.13, 0.007, -0.30), at(-0.07, 0.007, -0.42), at(-0.12, 0.007, -0.55)]); if (tight > 0) F.shake(t, c14 + 1.18, 0.012, 0.25);
    tone(prince, 1, L); const c = at(-0.03, 0, 0.03); F.cam(t, c.clone().addScaledVector(s, -0.66).addScaledVector(BODY, 0.80).setY(0.50), c.clone().addScaledVector(BODY, 0.03).addScaledVector(s, 0.05).setY(0.060), { fov: 41, hand: 0.003, focus: c.clone().setY(0.06) }); heaven(t); return L;
  });
  // 15  like a book. The camera does not move
  const lying = (t, { lift = 1, pose = 'dkPlank', ...o } = {}) => { prince.at(t, { pose, fall: lift, contact: 0, wind: 0.02, ...o }); P.plank(prince, { at: FALL, yaw: WAY, pitch: HALF - 0.015, lift: pose === 'dkProne' ? -0.10 : 0 }); };
  F.shot(T('n9'), c16, (t) => {
    const L = lens(t, { exposure: 1.06, dof: 0.05, sat: 0.72 }); court(t, { at: CEN, size: 5 }); ranks(t); const a0 = HIT - 0.62, run = t < a0, fall = clamp((t - a0) / 0.62), pitch = (HALF - 0.015) * Math.pow(fall, 2.3), legs = ss(HIT - 0.02, HIT + 0.20, t) + 0.10 * sin((t - HIT) * 16) * Math.exp(-Math.max(0, t - HIT) * 5) * (t > HIT ? 1 : 0), face = { MTH_A: 0.5 * (1 - ss(a0, a0 + 0.2, t)), MTH_O: 0.5 * ss(a0, a0 + 0.2, t), BRW_Surprised: 1, EYE_Surprised: 0.7 };
    if (run) { const d = (a0 - t) * 4.2; prince.at(t, { ...xyz(FALL.clone().addScaledVector(BODY, -d)), yaw: WAY, pose: 'run', dist: -d, wind: 0.6, face }); } else { prince.at(t, { pose: fall < 1 ? undefined : 'dkPlank', ...(fall < 1 ? { blend: ['run', 'dkPlank', ss(0, 0.30, fall)] } : {}), dist: 0, fall: fall < 1 ? 0 : clamp(legs, 0, 1.08), contact: 0, wind: 0.1, face }); P.plank(prince, { at: FALL, yaw: WAY, pitch }); }
    puff.at(t - HIT, FALL.clone().addScaledVector(BODY, 0.2), HEAD, 1); tone(prince, 1, L); F.cam(t, [CEN.x - 0.16, 1.45, CEN.z + 6.5], [CEN.x - 0.16, 0.34, CEN.z], { fov: 36, hand: 0, focus: CEN }); heaven(t); return L;
  });
  // 16  two hundred smooth faces
  const watch = (t, fn, o) => circle.at(t, fn || ((s) => ({ act: ['down', 0], to: ['still', 0], mix: 0.35, life: 0 })), o);
  const cast = (t, L, lives, o = {}) => { const list = { meera, veer, friend1, friend2, sir, cook }; for (const [n, who] of Object.entries(list)) { if (o.only && !o.only.includes(n)) continue; const p = spotOf(n), l = lives?.[n] ?? 0, more = o[n] || {}; who.at(t, { ...xyz(p), yaw: stars[n] + PI, pose: 'stand', wind: 0.1 + 0.4 * l, look: V(HEAD.x, 0.15, HEAD.z), face: { spark: 0.3 }, ...(more.blend ? { pose: undefined } : {}), ...more }); tone(who, Math.max(0.05, l), L); if (n === 'meera') things.at(); if (n === 'cook') hat.at(); if (n === 'sir') { hairOfSir.at(); if (more.specs !== 0) specs.wear(sir, 0.3); } } };
  const c16b = T('n10') + 0.02;
  F.shot(c16, c16b, (t, k) => {
    const L = lens(t, { exposure: 1.04, dof: 0.04, vig: 0.55 }); court(t, { size: 7, leaves: false }); watch(t, null, { simple: 'mid' }); cast(t, L, null, { only: ['meera', 'veer', 'sir', 'cook'], meera: { lite: true }, veer: { lite: true }, sir: { lite: true }, cook: { lite: true } }); lying(t); tone(prince, 0.95, L); F.cam(t, [CEN.x + 0.2, lerp(7.4, 7.9, smooth(k)), CEN.z + lerp(4.9, 5.2, smooth(k))], [CEN.x, 0, CEN.z - 0.35], { fov: 46, hand: 0.004, focus: CEN }); heaven(t); return L;
  });
  // 16b  from the ground: a ring of faces against the broken sky
  F.shot(c16b, Q('n10', 0.33), (t, k) => {
    const L = lens(t, { exposure: 1.10, dof: 0.02, vig: 0.5 }); court(t, { sun: NORTH, at: V(UPON.x, 1.2, UPON.z), size: 3, leaves: false }); near.at(t, () => ({ act: ['over', 0], life: 0 }), { lit: 1.3, blobs: 0 });
    for (const [who, i] of [[meera, 1], [veer, 7]]) { const a = i / 9 * PI * 2 + 0.17; who.at(t, { x: UPON.x + sin(a) * 0.86, z: UPON.z + cos(a) * 0.86, yaw: a + PI, pose: 'stand', wind: 0.05, lean: [0.46, 0, 0], look: V(UPON.x, 0.1, UPON.z), face: { spark: 0.3 }, lit: 1.15 }); tone(who, 0.28, L); if (who === meera) things.at(); }
    F.cam(t, [UPON.x, 0.12, UPON.z - 0.05], [UPON.x + 0.01, 3, UPON.z + 0.42], { fov: 80, roll: lerp(-0.08, 0.08, k), hand: 0.004, focus: 1.5 }); heaven(t, { silver: 1.1, dull: 0.15, net: V(0.05, 1, 0.12) }); return L;
  });
  // 17  one eye, one fly
  const mound = F.own(dustMound()), EYE = () => prince.onFace(0.032, 0, 0.045);
  const low = (t, L, o = {}) => { court(t, { at: HEAD, size: 1.8, air: { density: 0.004 } }); watch(t, (s) => ({ act: ['still', 0], life: 0, hide: s.r < 3 && Math.abs(Math.atan2(sin(s.a - WAY), cos(s.a - WAY))) < 0.7 }), { simple: true }); lying(t, { pose: 'dkProne', ...o }); tone(prince, 1, L); const h = prince.head(), m = prince.onFace(0, -0.10, 0.05); mound.root.visible = true; mound.root.position.set(m.x, 0, m.z); mound.root.rotation.y = WAY; faceLight(prince, t, { k: 1.25, key: 1.05, face: 1.15 }); return h; };
  const lowCam = (t, h, d, o = {}) => { const s = dir(WAY + HALF); F.cam(t, h.clone().addScaledVector(BODY, d).addScaledVector(s, 0.30 * d).setY(0.15), h.clone().addScaledVector(s, 0.035).setY(0.080), { fov: 30, hand: 0, focus: h, ...o }); };
  F.shot(Q('n10', 0.33), T('a1'), (t, k, age) => {
    const L = lens(t, { exposure: 1.06, dof: 0.36, sat: 0.76 }), sit = ss(0.75, 0.95, age), away = ss(1.95, 2.2, age), E0 = V(); const h = low(t, L, { gaze: [0.10 - 0.22 * pulse(age, 0.7, 1.8, 0.2), -0.02], blink: pulse(age, 0.35, 0.50, 0.05) + pulse(age, 1.30, 1.42, 0.05), face: { worried: 0.7, BRW_Surprised: 0.4, MTH_Down: 0.5, spark: 1.3 } }); const nose = prince.onFace(0.012, -0.012, 0.105); E0.copy(h).addScaledVector(BODY, 0.18).setY(0.0); const air = h.clone().addScaledVector(BODY, 0.25).add(V(0.10 * sin(t * 5), 0.13 + 0.03 * sin(t * 7.3), 0.10 * cos(t * 4.2)));
    midge.at(t, air.clone().lerp(nose, sit).lerp(air, away), { fly: 1 - sit * (1 - away), yaw: WAY + 0.8, size: 2.2 }); lowCam(t, h, 1.10 - 0.06 * smooth(k)); heaven(t); return L;
  });
  // 18  the most dignified man in the world
  F.shot(T('a1'), T('n11'), (t, k, age) => {
    const L = lens(t, { exposure: 1.06, dof: 0.36, sat: 0.76 }), pride = ss(-0.05, 0.30, age), done = E('a1'); const h = low(t, L, { gaze: [0.02, 0.0], turn: 0.04, blink: pulse(t, done + 0.36, done + 0.56, 0.08), say: say('prince', t), face: [{ worried: 0.7, BRW_Surprised: 0.4, MTH_Down: 0.5, spark: 1.3 }, { BRW_Fun: 0.55, BRW_Angry: 0.22, EYE_Close: 0.30, MTH_Down: 0.22, spark: 1.3 }, pride] }); lowCam(t, h, 0.92, { fov: 29 }); heaven(t); return L;
  });

  // ---- the hiccup, and what it does ------------------------------------------------------------------------------------------------------
  const TO = V(HEAD.x, 0.15, HEAD.z);
  // 19  nothing, nothing, then one corner of her mouth
  F.shot(T('n11'), T('n12'), (t, k) => {
    const one = ss(HIC, HIC + 0.07, t) * (1 - 0.45 * ss(HIC + 0.25, HIC + 0.55, t)), two = ss(HIC2 - 0.03, HIC2 + 0.05, t), jolt = pulse(t, HIC, HIC + 0.24, 0.07) + pulse(t, HIC2 - 0.03, HIC2 + 0.25, 0.07), hand = ss(HIC + 0.20, HIC + 0.52, t), own = 0.06 + 0.35 * ss(HIC, HIC + 0.4, t) + 0.45 * ss(HIC2 - 0.03, HIC2 + 0.25, t), L = lens(t, { exposure: 1.08, dof: 0.46, sat: 0.66 }); court(t, { at: spotOf('meera'), size: 3 }); watch(t, (s) => ({ act: ['still', 0], life: 0, hide: Math.hypot(s.x - spotOf('meera').x, s.z - spotOf('meera').z) < 0.9 }), { simple: true }); const p = spotOf('meera'), yaw = stars.meera + PI;
    const base = { ...xyz(p), y: 0.012 * jolt, yaw, pose: 'stand', wind: 0.04 + 0.35 * own, look: TO, lookK: 0.72, nod: -0.05 * jolt, tilt: 0.05 * one, spark: 0.35 + 1.0 * own, blink: pulse(t, T('n11') + 1.15, T('n11') + 1.32, 0.06) + pulse(t, HIC + 0.30, HIC + 0.42, 0.05), face: { MTH_Corner: 1.05 * one + 0.35 * two, BRW_Surprised: 0.55 * ss(HIC + 0.10, HIC + 0.3, t) - 0.1 * two, EYE_Surprised: 0.25 * ss(HIC + 0.1, HIC + 0.3, t) * (1 - two), EYE_Joy: 0.45 * two, BRW_Joy: 0.4 * two, blush: 0.45 * ss(HIC, HIC2, t), wet: 0.5 * two } };
    meera.at(t, { ...base, quick: true }); const m = meera.onFace(-0.035, -0.105, 0.055), F1 = meera.faceDir(0.75, 0.55, 0.05), N1 = meera.faceDir(0.1, 0, -1), near = m.clone().addScaledVector(F1, -0.10).addScaledVector(N1, -0.045); meera.at(t, { ...base, hands: hand > 0 ? { right: { to: near.clone().add(V(0, -0.30 * (1 - hand), 0)), f: F1, n: N1, p: V(0, -1, 0).add(meera.faceDir(-0.8, 0, 0)), c: [0.2, 0.25, 0.3, 0.42, 0.55], k: ss(0, 0.25, hand) } } : {} }); things.at(); tone(meera, own, L);
    const h = meera.head(), d = lerp(1.42, 1.18, smooth(k)); faceLight(meera, t, { color: tintOf('#e6effb', '#ffe2c2', own), rimColor: tintOf('#d8ecff', '#ffd08a', own), face: 0.6 + 0.3 * own }); around(t, h, d, yaw + 0.16, -0.06, { fov: 27, hand: 0.002, shift: V(0, -0.055, 0) }); heaven(t); return L;
  });
  // 20a  then Veer
  const c20 = Q('n12', 0.24), c21 = Q('n12', 0.56), chuckle = (t, n) => (t * 1.75 + n) % 2;
  F.shot(T('n12'), c20, (t, k, age) => {
    const own = 0.12 + 0.95 * ss(0.30, 0.85, age), burst = ss(0.42, 0.62, age), swell = ss(0.12, 0.42, age), L = lens(t, { exposure: 1.10, dof: 0.42 }); court(t, { at: spotOf('veer'), size: 3 }); watch(t, (s) => ({ act: ['still', 0], life: 0.25 * own, hide: Math.hypot(s.x - spotOf('veer').x, s.z - spotOf('veer').z) < 0.9 }), { simple: true }); const p = spotOf('veer'), yaw = stars.veer + PI, sh = 0.03 * sin(age * 34) * burst;
    veer.at(t, { ...xyz(p), yaw, ...(burst > 0 ? { blend: ['stand', 'laugh', burst] } : { pose: 'stand' }), wind: 0.4 * own, look: burst < 0.5 ? TO : null, nod: sh, face: [{ BRW_Sorrow: 0.3, BRW_Surprised: 0.4 * swell, MTH_Fun: 0.9 * swell, MTH_Down: 0.3 * swell, spark: 0.4 + swell, blush: 0.4 * swell }, { laugh: 1, wet: 0.8, spark: 1.4 }, burst] }); tone(veer, own, L);
    const h = veer.head(); faceLight(veer, t, { color: tintOf('#e6effb', '#ffe2c2', own), rimColor: tintOf('#d8ecff', '#ffd08a', own) }); around(t, V(p.x, lerp(1.66, 1.60, burst), p.z), 1.55, yaw - 0.22, 0.02, { fov: 33, hand: 0.006, shift: V(0, -0.09, 0) }); heaven(t); return L;
  });
  // 20b  the friends, sir, the cook: one move along four faces, and the colour runs with it
  F.shot(c20, c21, (t, k, age) => {
    const L = lens(t, { exposure: 1.10, dof: 0.12, bloom: 0.7 }), wave = (a) => ss(-0.10 + a, 0.35 + a, age); court(t, { at: V(CEN.x, 1, CEN.z - 2), size: 4.5, leaves: false }); watch(t, (s) => { const d = Math.abs(Math.atan2(sin(s.a - 2.8), cos(s.a - 2.8))), l = ss(0, 0.4, age - 0.10 - d * 0.35 - (s.r - 2.4) * 0.12); return { act: ['still', 0], to: [['laugh', 'fold', 'roar', 'point'][Math.floor(hash(s.id) * 4)], t * (1.2 + 0.5 * hash(s.id, 3)) + hash(s.id, 2)], mix: smooth(l), life: l, mouth: 1.95 * l }; });
    const lives = { veer: 1, friend2: wave(0.0), sir: wave(0.15), friend1: wave(0.12), meera: 1, cook: wave(0.45) }, laugh = (n, l, s) => ({ blend: ['stand', s % 2 ? 'dkRoar' : 'laugh', smooth(l)], fall: t * 1.4 + s * 0.3, look: l > 0.4 ? null : TO, face: [{ spark: 0.3, BRW_Surprised: 0.5 * l }, { laugh: 1, spark: 1.3, blush: 0.3 }, l] });
    cast(t, L, lives, { only: ['veer', 'friend1', 'friend2', 'sir', 'cook'], veer: laugh('veer', 1, 0), friend1: laugh('friend1', lives.friend1, 1), friend2: laugh('friend2', lives.friend2, 2), sir: { ...laugh('sir', lives.sir, 4), hands: { right: { to: spotOf('sir').add(dir(stars.sir + PI).multiplyScalar(0.30)).setY(1.42), f: V(0, 1, 0.1), n: dir(stars.sir + PI).multiplyScalar(-1), p: V(-0.7, -1, 0), c: PINCH, k: smooth(lives.sir) } } }, cook: { ...laugh('cook', lives.cook, 1), hands: {} } });
    const s = smooth(k), aim = lerp(-2.95, 2.30, 0) * 0 + lerp(3.10, 2.36, s), from = CEN.clone().add(V(0.15, 1.45, 0.55)); F.rimFor(veer.head(), { k: 0.8, key: 0.9, rim: 1.6, ...WARM, reach: 2.4 }); F.cam(t, from, CEN.clone().add(dir(aim).multiplyScalar(2.6)).setY(1.36), { fov: 50, hand: 0.008, focus: 2.9 }); heaven(t); return L;
  });
  // 21  the laugh goes up like birds, and the cracks close like zips
  const roar = (t, s, l) => ({ act: ['still', 0], to: [['laugh', 'fold', 'roar', 'point'][Math.floor(hash(s.id) * 4)], t * (1.2 + 0.5 * hash(s.id, 3)) + hash(s.id, 2)], mix: smooth(l), life: l, mouth: 1.95 * l }), zipAt = (t) => (t < T('n13') ? 0.82 * clamp((t - c21 - 0.10) / (T('n13') - c21 - 0.15)) : lerp(0.82, 1, clamp((t - T('n13')) / 1.15)));
  const south = rings.map((s, i) => ({ ...s, i })).filter((s) => cos(s.a) > 0.1).map((s) => V(s.x, 1.62, s.z));
  F.shot(c21, T('n13'), (t, k, age) => {
    const L = lens(t, { exposure: 1.06, dof: 0.05, bloom: 0.85, sat: 1.10 }), up = smooth(clamp((age - 0.45) / 1.35)); court(t, { sun: NORTH, at: V(CEN.x, 0.8, CEN.z + 3), size: 6, leaves: false, air: { density: 0.007, rays: 1.2 } }); watch(t, (s) => roar(t, s, ss(0, 0.5, age + 0.55 - (s.r - 2.4) * 0.10 - 0.2 * hash(s.id, 5))));
    F.cam(t, [CEN.x + 0.2, 1.50, CEN.z - 1.0], [CEN.x + 0.15, lerp(1.62, 6.2, up), CEN.z + 5.5], { fov: 60, hand: 0.008, focus: 5 }); birds.at(age + 0.35, south, { k: 1, to: F.camera.position.clone().addScaledVector(king.C, 90), size: 1.5 }); heaven(t, { zip: zipAt(t), silver: 0.95 }); return L;
  });
  // 22  all of them, except the highest
  const OPEN0 = Q('n13', 0.62);
  F.shot(T('n13'), T('c1'), (t, k, age) => {
    const L = lens(t, { exposure: 1.02, dof: 0.02, bloom: 0.9, sat: 1.10, tint: tintOf('#fff1dc', '#ffe6b8', ss(OPEN0, OPEN0 + 1.5, t)) }), up = smooth(clamp((age - 0.35) / 1.7)), g = 0.055 * ss(OPEN0 - 0.35, OPEN0 + 0.15, t) + 0.20 * smooth(clamp((t - OPEN0 - 0.35) / 1.25)); court(t, { sun: NORTH, at: V(CEN.x, 0.8, CEN.z + 3), size: 6, leaves: false }); watch(t, (s) => ({ ...roar(t, s, 1 - 0.9 * ss(OPEN0 - 0.2 + 0.4 * hash(s.id), OPEN0 + 0.4 + 0.4 * hash(s.id), t)), life: 1 }));
    F.cam(t, [CEN.x + 0.2, 1.35, CEN.z - 1.0], [CEN.x + 0.15, lerp(5.4, 9.6, up), CEN.z + 5.5], { fov: lerp(60, 50, up), hand: 0.005 }); birds.at(age + 2.2, south, { k: 1 - 0.5 * ss(1.5, 2.8, age), to: F.camera.position.clone().addScaledVector(king.C, 90), size: 1.5 }); heaven(t, { zip: zipAt(t), silver: 0.9, gold: g, face: g > 0.09 ? 1 : 0, look: [0.12, -0.10], blink: 1 - ss(OPEN0 + 0.95, OPEN0 + 1.25, t), near: 1.5, side: 0.139, shine: 0.80 }); return L;
  });
  // 23  a face as big as the sky
  F.shot(T('c1'), 999, (t, k0, age) => {
    const open = lerp(0.30, 0.60, smooth(clamp((age + 0.15) / 1.10))), out = E('c1') + 0.95, breath = clamp((t - out) / 0.40), L = lens(t, { exposure: 0.92, bloom: 0.55, sat: 1.0, dof: 0.03, tint: '#fff0dc', vig: 0.52 }); court(t, { sun: [0.0, 1.30, 1], at: V(CEN.x, 1, CEN.z), size: 5, leaves: false, gate: true, air: { density: 0.0015, rays: 0.5, color: '#8a5a2a' } });
    const p = V(CEN.x + 0.30, 0, CEN.z - 0.9); watch(t, (s) => ({ act: ['still', 0], yaw: lerp(0, s.yaw, 0.06), life: 1, hide: Math.hypot(s.x - p.x, s.z - p.z) < 1.0 || s.z < p.z + 0.2 })); prince.at(t, { ...xyz(p), yaw: 0.12, pose: 'stand', wind: 0.5, nod: -0.42, look: null, hands: { right: { to: V(p.x - 0.30, 1.52, p.z + 0.26), f: V(0.15, 1, 0.1), n: V(0.5, 0, -0.8), p: V(-0.8, -1, 0), c: PINCH } } }); tone(prince, 1.0, L);
    const q = pinchOf(prince, 'right'); feather.dead(breath >= 1 ? 1 : 0); feather.at(t, { p: q, up: V(-0.05, 1, 0.05), face: V(0, 0.1, -1), glow: 1.1 * (1 - breath) + 0.02, voice: 0.4 * (1 - breath), size: 1.5, air: 0.8 + 2.5 * pulse(breath, 0, 1, 0.3) }); if (breath < 1) feather.light(F, 3, 0.9 * (1 - breath), { off: V(0, 0, -0.15) });
    F.rimFor(prince.head(), { k: 0.9, key: 0.5, rim: 2.4, face: 0.4, color: '#ffd98a', rimColor: '#ffcf70' }); F.cam(t, [p.x - 0.18, 0.92, p.z - lerp(1.75, 1.62, smooth(clamp(age / 3)))], [p.x - 0.05, 3.42, p.z + 1.25], { fov: 66, hand: 0.004 });
    heaven(t, { zip: 1, silver: 0.8, gold: open, face: 1, look: [0.02, -0.22 - 0.04 * breath], say: say('chronos', t), blink: pulse(t, out + 0.55, out + 0.85, 0.10), tilt: 0.05 * ss(0.4, 1.6, age), near: 1.38, up: -0.03, shine: 0.88 }); return L;
  });
  const done = F.done(), info = F.renderer.info, looking = new URLSearchParams(location.search).get('w') !== '1080'; info.autoReset = false; // small test pictures say how heavy they are
  return { ...done, frame: (t) => { info.reset(); const look = done.frame(t); if (looking) setTimeout(() => console.error(`t ${t.toFixed(2)} shot ${done.shotAt(t) + 1} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`), 0); return look; } };
}

// One foot in front, the other comes over it. fall 0..1: the right foot leaves the ground behind and lands beside the heel of the left
POSES.dkStep = (t, b, { k = 0 } = {}) => { const S = POSES.stand(t, b), e = smooth(k), up = 0.17 * sin(PI * Math.pow(k, 0.8)); return { ...S, hip: [0, -0.10, 0.02 + 0.10 * e], sp: [0.14, 0, 0], a: { p: [b.hw * 0.75, 0, lerp(0.34, 0.24, e)], r: [-0.25 * e, 0.05, 0], k: [0.05, 0, 1], up: 0 }, b: { p: [b.hw * 0.80, 0, lerp(-0.62, -0.06, e)], r: [lerp(-0.8, 0.0, ss(0.2, 0.95, k)), 0.0, 0], k: [0.05, 0, 1], up } }; };

// Dust that his face has pushed together. Origin: under his mouth, +z the way he looks
function dustMound() {
  const g = new THREE.SphereGeometry(1, 48, 24, 0, PI * 2, 0, HALF), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.22 * noise(x * 3 + 7, 2) + 0.16 * noise(z * 4 + x * 2, 5) + 0.07 * noise(x * 13 + z * 11, 8); p.setXYZ(i, x * 0.150 * n, y * 0.040 * n, z * 0.085 * n); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c2a184', roughness: 1 })); m.receiveShadow = m.castShadow = true; const root = new THREE.Group(); root.add(m); const r = rng(6); for (let i = 0; i < 16; i++) { const a = r() * 6.28, s = 0.004 + 0.008 * r(), c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), m.material); c.position.set(sin(a) * (0.14 + 0.09 * r()), s * 0.5, cos(a) * (0.09 + 0.08 * r())); c.castShadow = true; root.add(c); } root.visible = false; return { root };
}
void inCubic; void outCubic;

// The two cords of his hoodie and his bag: cords(false) hides them, because they would lie over the pocket
function cordsOf(p) { const g = p.root.children.find((o) => o.material === p.w.kitMat)?.geometry, list = p.root.children.filter((o) => o.geometry === g); p.lines = p.lines.filter((o) => o.geometry !== g); return (on) => list.forEach((o) => { o.visible = on; }); }
