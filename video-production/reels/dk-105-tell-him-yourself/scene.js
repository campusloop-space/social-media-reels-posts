// Daksha, episode 5: Tell Him Yourself. Two o'clock at night on the roof: a silent man teaches a parrot what he cannot say to his nephew.
// The roof: she stands on the wall (-z), uncle sits beside it on a bucket with his back to a black tank, and Prince hides behind the tank.
// The room: as in episode 2, bed on the left (-x), window at -z, door at +z. Across the road stands the man in the grey suit.
import * as THREE from 'three';
import { V, lerp, clamp, ss, smooth, outCubic } from '/lib.js';
import { film } from '/cine/film.js';
import { person, POSES, CURLS } from '/cine/people.js';
import { parrot } from '/cine/beings.js';
import { room, rooftop } from '/cine/places.js';
import { motes } from '/cine/nature.js';
import { clearRoom, door, dinner, ribbon, recolour, fewShadows } from '/reels/dk-102-do-not-laugh/props.js';
import * as P from './props.js';

const GREEN = '#86ff8e', GOLD = '#ffc860', PI = Math.PI, HALF = PI / 2;
const on = (A, o) => ({ ...A, ...o }), up = (p, x, y, z) => [p.x + x, p.y + y, p.z + z], pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t));
const PINCH = [0.50, 0.44, 0.54, 0.74, 0.86];

// ---- poses of this episode; act is set by the shot just before the pose is asked for ----
const act = { rub: 0 };
const GLASS = (b, H) => ({ g: 1, h: [0.15, H + 0.17, 0.30], p: [1, -0.7, -0.2], f: [-0.55, 0.10, 0.85], n: [-0.85, 0, -0.5], c: [0.55, 0.62, 0.66, 0.70, 0.78] });
const stool = (t, b, o = {}) => { const H = (o.seat ?? 0.36) + 0.095 * b.u, S = POSES.sit(t, b, o); return on(S, { sp: [0.24 - 0.014 * Math.sin(t * 1.5), 0, 0.01], hd: [0.02, 0, 0], L: GLASS(b, H) }); };
Object.assign(POSES, {
  dkStool: stool,
  dkKnee: (t, b, o) => { const S = stool(t, b, o), a = act.rub * 5.4; return on(S, { sp: [0.36, 0, -0.05], hd: [0.20, 0, 0], R: { g: 1, h: [b.hw + 0.035 + 0.018 * Math.sin(a), 0.36 + 0.285 * b.u + 0.010 * Math.cos(a), b.th * 0.74 + 0.030 * Math.cos(a)], p: [1, -0.1, -0.7], f: [-0.25, -0.35, 1], n: [0, -1, -0.15], c: [0.10, 0.34, 0.34, 0.36, 0.42] } }); },
  dkSky: (t, b, o) => { const S = stool(t, b, o); return on(S, { sp: [0.02, 0, 0.02], hd: [-0.42, 0, 0.02], shr: [0, 0] }); },
  dkHide: (t, b) => { const S = POSES.stand(t, b); return on(S, { sp: [-0.02, 0, 0], hd: [0.04, 0, 0], shr: [0.10, 0.10], L: { h: [0.030, -0.235, 0.205], p: [0.8, -1, 0], f: [-0.72, 0.62, 0.05], n: [0, 0, -1], c: [0.15, 0.22, 0.24, 0.26, 0.32] }, R: { h: [0.010, -0.290, 0.190], p: [0.8, -1, 0], f: [-0.80, 0.50, 0.05], n: [0, 0, -1], c: [0.15, 0.22, 0.24, 0.26, 0.32] } }); },
  dkPeep: (t, b) => { const S = POSES.stand(t, b); return on(S, { hip: [0, -0.10, -0.03], sp: [0.24, 0, 0], hd: [-0.08, 0, 0], shr: [0.06, 0.02] }); },
  dkPlate: (t, b) => { const S = POSES.stand(t, b); return on(S, { sp: [0.03, 0, 0], shr: [0, 0.03], R: { h: [0.02, -b.arm * 0.50, b.arm * 0.52], p: [1, -0.8, -0.3], f: [-0.45, 0.05, 1], n: [0, 1, 0], c: CURLS.cup }, L: { h: [0.10, -b.arm * 0.50, b.arm * 0.50], p: [1, -0.8, -0.3], f: [-0.5, 0.05, 1], n: [-0.2, 0.9, 0], c: CURLS.cup } }); },
  dkEat: (t, b, o) => { const S = POSES.sit(t, b, o); return on(S, { sp: [0.16, 0, 0.01], hd: [0.02, 0, 0], L: { h: [0.02, -b.arm * 0.56, b.arm * 0.46], p: [1, -0.8, -0.3], f: [-0.75, 0.05, 0.8], n: [0, 1, 0], c: CURLS.cup } }); },
  dkSick: (t, b) => on(POSES.lie(t, b), { sp: [0.16 - 0.02 * Math.sin(t * 1.5), 0, 0], hd: [0.10, 0, 0] }),
  // asleep on the floor beside the bed: folded legs, his cheek on his own arm at the edge of the mattress
  dkVigil: (t, b) => { const S = POSES.sitSide(t, b), q = Math.sin(t * 1.25); return on(S, { hip: [0, -(b.hip - 0.13 * b.u), 0.02], hipR: [0.10, 0, 0], sp: [0.66 - 0.018 * q, 0, 0.02], hd: [0.42, 0.95, 0.10], shr: [0.10, 0.12], L: { g: 1, h: [0.05, 0.640, 0.44], p: [1, 0.1, -0.1], f: [-0.75, 0.05, 0.60], n: [0, -1, 0], c: CURLS.rest } }); },
  dkFrame: (t, b) => { const S = POSES.stand(t, b); return on(S, { hip: [0.03, -0.015, 0], sp: [0.05, 0, -0.03], hd: [0.03, 0, 0], shr: [0.08, 0] }); },
  dkCurtain: (t, b) => { const S = POSES.stand(t, b); return on(S, { sp: [0.10, 0, 0], hd: [0.02, 0, 0], R: { ...S.R, h: [b.sh + 0.03, -b.arm * 0.88, 0.10] } }); },
});

export async function build(ctx) {
  const F = await film(ctx, { hour: 2 }), { T, end, part } = F, own = (o) => F.own(o), S = F.film;
  const roof = own(rooftop(F)), R = own(room(F)); clearRoom(R); P.clearBed(R);
  const D = own(door()), food = own(dinner()), bird = own(parrot(F)), tie = ribbon(bird), prince = own(await person(F, 'prince')), uncle = own(await person(F, 'uncle')), man = own(await person(F, 'dkGrey'));
  fewShadows(bird.root, 6); strip(prince); recolour(uncle, 'vec3(0.70, 0.66, 0.56)', 'vec3(0.60, 0.50, 0.30)'); recolour(uncle, 'vec3(0.26, 0.135, 0.062)', 'vec3(0.045, 0.065, 0.135)'); P.paleWrist(uncle); // khaki shirt and navy pullover: the uniform of a night guard
  recolour(prince, 'vec3(0.035, 0.034, 0.045)', 'vec3(0.36, 0.35, 0.42)'); recolour(prince, 'vec3(0.42, 0.40, 0.40)', 'vec3(0.30, 0.29, 0.36)');
  const seat = own(P.bucket(0.36)), glass = own(P.tea()), cone = own(P.paperCone()), nut = own(P.peanut()), tank = own(P.roofTank(1.5)), slip = own(P.receipt(uncle)), card = own(P.idCard(prince)), clock = own(P.wallClock()), spoon = own(P.spoon()), cloth = own(P.foldedCloth()), watch = own(P.steelWatch(V(), 0.25)), road = own(P.street()), rain = own(P.dryRain()), drop = own(P.eyeDrop(man)), glints = [own(P.dot('#5dff86', 1.5)), own(P.dot('#5dff86', 1.5))];
  const flies = own(motes({ n: 26, box: [-3, 0.6, -9, 5, 2.6, -5.8], seed: 6, size: 0.020, power: 0.8 }));

  // ---- the bed in two states: made, and the night of the fever ----
  const M = P.fabrics(), LIE = { x: P.BED.x, y: P.BED.top, z: -0.70, yaw: 0, pose: 'dkSick' }, relief = P.reliefOf(prince, LIE), bed = (map, a, b, c, edge) => [own(P.lay(map, { edge, end: 0.39, mat: a, lift: 0.006, drop: 0.30, seed: 3 })), own(P.lay(map, { edge, end: edge + 0.12, nv: 14, mat: b, lift: 0.014, drop: 0.29, seed: 3 })), own(P.lay(map, { edge: edge + 0.15, end: 0.37, mat: c, lift: 0.026, drop: 0.17, seed: 5 }))];
  const SICK = bed(relief, M.blue, M.cream, M.quilt, -1.06), MADE = bed(() => 0.012, M.blue, M.cream, M.quilt, -0.98), pil = own(P.pillow(M.cream));

  // ---- places ----
  const U = V(0.28, 0, -4.90), SEAT = { x: U.x, z: U.z, seat: 0.36, yaw: 1.92 }, WALL = V(1.04, 0.995, -5.33), TANK = V(-1.20, 0, -3.15), HIDE = V(-2.42, 0, -3.10), PEEP = V(-2.24, 0, -4.03);
  const wear = roof.root.children.filter((o) => o.isMesh && o.material?.userData?.u?.uW && o.geometry.type === 'PlaneGeometry'); // the clothes on the lines: 0 shirt, 1 towel, 2 sheet, 3 jeans, 4 red shirt, 5 kurta, 6 towel
  // where the camera must stand (its z) so that its line to a point (hx, hz) just touches the tank: the tank cuts the face there
  const graze = (cx, hx, hz) => { let a = -4.9, b = -3.6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, dx = hx - cx, dz = hz - m, d = Math.abs(dz * (TANK.x - cx) - dx * (TANK.z - m)) / Math.hypot(dx, dz); if (d > tank.r) a = m; else b = m; } return (a + b) / 2; };
  const palm = roof.root.children.find((o) => o.isInstancedMesh && o.count === 3); // the young palms on the wall at x 2.45: some cameras stand among their leaves
  const curtains = R.root.children.filter((o) => o.isMesh && o.material?.userData?.u?.uGl && Math.abs((o.geometry.parameters?.width ?? 0) - 0.42) < 1e-6), far = R.root.children.filter((o) => { if (!o.isMesh || !o.geometry.boundingSphere) { o.geometry?.computeBoundingSphere?.(); } const s = o.geometry?.boundingSphere; return o.isMesh && s && s.center.z < -5; }), CURTAIN_X = curtains.map((c) => c.position.x);
  const talk = (who, t) => F.saying(who, t), light = (p, k = 0.5, color = GREEN, reach = 2.2) => F.lamp(3, p, k, color, reach);
  // the roof at two at night. moon: where it stands, dry: which clothes hang there
  const night = (t, { moon = [-0.75, 0.18, -0.645], key = [0.40, 0.55, -0.72], hang = [0, 4, 5, 6], leaves = true, sky = {}, air = {}, fly = 1, ...o } = {}) => {
    roof.at(t, { hour: 2, bulb: 0.55, fairy: 0.85, wind: 0.5, city: 0.8, ...o, sky: { moon, light: key, clouds: 0.22, stars: 1.5, milky: 1.1, ...sky }, air: { density: 0.006, height: 5, ...air } }); wear.forEach((c, i) => { c.visible = hang.includes(i); }); palm.visible = leaves;
    seat.at(U, 0.6); tank.at(TANK); cone.at(V(-0.56, WALL.y, -5.36), 0.35); flies.at(fly);
  };
  // uncle on his bucket. The glass is in his left hand unless it stands somewhere else
  const sits = (t, o = {}, { at: spot = null, level = 0.55, hot = 0.5, paper = true } = {}) => {
    uncle.at(t, { ...SEAT, pose: 'dkStool', wind: 0.25, ...o }); if (paper) slip.at(); const palm = uncle.hand('left'), d = V(Math.sin(SEAT.yaw), 0, Math.cos(SEAT.yaw)), r = V(-d.z, 0, d.x); glass.at(t, spot || palm.clone().addScaledVector(d, 0.018).addScaledVector(r, 0.030).add(V(0, -0.052, 0)), { level, hot, face: 0.7 }); return uncle.head();
  };
  // his right hand with a peanut between two fingers, somewhere in the air
  const offer = (to, k = 1) => ({ right: { to, f: V(0.92, 0.16, -0.30), n: V(-0.22, -0.40, -0.90), p: V(-0.3, -1, 0.5), c: PINCH, k } }), tip = (n) => { const a = uncle.part(n + '3R'), b = uncle.part(n + '2R'); return a.add(a.clone().sub(b).multiplyScalar(0.75)); }, pinch = () => { const i = tip('index'), h = tip('thumb'); nut.at(i.lerp(h, 0.45).add(V(0.013, 0.004, -0.004)), V(0.9, 0.42, -0.25)); nut.root.scale.setScalar(1.3); };
  // the bird with her own light, as in episode 2
  const her = (t, o, { k = 0.24, warm = 0, reach = 2.2, front = 0.30 } = {}) => {
    const c = new THREE.Color(GREEN).lerp(new THREE.Color(GOLD), warm), glow = o.glow ?? 0.28; bird.U.uGlowC.value.set('#8dff86').lerp(new THREE.Color('#ffd070'), warm); bird.halo.material.color.copy(bird.U.uGlowC.value);
    bird.at(t, { flat: true, scale: 1.35, stars: 0.6, glow, wind: 0.2, perch: WALL, act: 'sit', yaw: -0.98, ...o, look: o.look?.head ? o.look.head() : o.look }); tie.at(t, { wind: 0.25 });
    if (k > 0) light(bird.chest.clone().add(V(Math.sin(o.yaw ?? -0.98) * front, 0.12, Math.cos(o.yaw ?? -0.98) * front)), k, '#' + c.getHexString(), reach); return bird;
  };
  const peep = (t, o = {}) => prince.at(t, { x: PEEP.x, z: PEEP.z, yaw: 1.79, pose: 'dkPeep', ...o });
  // the room in the grey morning, or at another hour
  const home = (t, { open = 0, sick = false, land = true, wall = 7.166, sec = 0, plate = null, cover = null, hot = 0, pull = 0, ...o } = {}) => {
    R.at(t, { hour: 7.4, lamp: 0.25, fairy: 0.55, rain: 0.35, fan: 1.6, nest: true, wind: 0.4, ...o, sky: { clouds: 0.9, ...(o.sky || {}) } }); D.at(open, { lit: land }); F.on(...(sick ? SICK : MADE), pil); clock.at(wall, sec); clock.root.position.set(0.75, 2.345, 1.632); clock.root.rotation.set(0, PI, 0);
    curtains.forEach((c, i) => { c.position.x = CURTAIN_X[i] + (i ? 0 : pull); }); food.at(t, { plate, cover, steam: hot }); M.breathe(sick ? 0.004 * Math.sin(t * 1.55) : 0, 0); far.forEach((m) => { m.visible = false; }); // no camera of this episode looks at the garden of the room: across the road stands our own street
  };
  // day: the light of the landing comes through the door
  const through = (c = '#ffe0a8', sun = 2.6, power = 1.2) => { S.lights.sun.color.set(c); S.lights.sun.intensity = sun; S.P.light.set(c); S.P.power = power; };
  const DOORWAY = V(0.68, 0, 1.44), BEDSIDE = { x: -0.96, z: -0.34, seat: 0.50 };

  // 1 ------------------------------------------------------------ two old friends at a tea stall
  const PEEK = part('n1', 0.60);
  F.shot(0, PEEK, (t, k, age) => {
    // she has just landed and folds her wings; he goes on talking and brings the peanut; she bends down and takes it
    const fold = ss(0.10, 0.75, age), take = ss(0.95, 1.40, age), open = 0.95 * (1 - fold) + 0.06 * Math.sin(age * 17) * (1 - fold), give = ss(0.20, 1.20, age); night(t, { leaves: false, hang: [], moon: [-0.75, 0.148, -0.645] });
    her(t, { perch: V(0.93, WALL.y, -5.29), look: V(0.44, 1.14, -4.92).lerp(V(0.80, 1.05, -5.19), take), cock: 0.30 * pulse(age, 0.45, 1.05, 0.2), openL: open, openR: open, liftL: 0.8 * (1 - fold), liftR: 0.8 * (1 - fold), lean: 0.34 * take, beak: 0.55 * pulse(age, 1.15, 1.62, 0.16), crest: 0.25 + 0.35 * (1 - fold) + 0.2 * take, glow: 0.42, life: 0.7 }, { k: 0.42, reach: 2.6 });
    const h = sits(t, { look: bird.eye, say: true, face: { soft: 0.5, happy: 0.25, BRW_Surprised: 0.3 }, nod: 0.07 * Math.sin(age * 5.2), lean: [0.02 + 0.08 * give, 0, 0], hands: offer(V(0.60, 1.10, -5.02).lerp(V(0.75, 1.055, -5.13), give).add(V(0, 0.016 * Math.sin(age * 8) * (1 - give), 0))) }); pinch(); F.rimFor(h, { k: 1.5, face: 1.2, rimColor: '#bfe0ff', rim: 1.1 });
    F.cam(t, [3.15 - 0.16 * k, 1.04, -2.98 - 0.14 * k], [0.69, 1.02, -5.02], { fov: lerp(36, 31.5, smooth(k)), hand: 0.008, focus: h }); return { exposure: 1.1, bloom: 0.7 };
  });
  // 2 ------------------------------------------------------------ one eye at the edge of the tank
  F.shot(PEEK, T('n2'), (t, k, age) => {
    night(t); const q = ss(0.12, 0.60, age); peep(t, { z: PEEP.z + 0.08 - 0.07 * q, look: V(0.4, 1.1, -5.0), face: { BRW_Surprised: 0.35 + 0.45 * q, EYE_Surprised: 0.25 + 0.35 * q, BRW_Sorrow: 0.3, MTH_Down: 0.3, wet: 0.7, spark: 1.5 }, blink: 0, gaze: [0.10, 0] });
    const h = prince.head(); light(h.clone().add(V(0.75, -0.22, -0.40)), 0.30, GREEN, 1.8); F.rimFor(h, { k: 0.8, face: 1, rimColor: '#ffc27a', side: 1 });
    F.cam(t, [-0.10, 1.40, graze(-0.10, PEEP.x + 0.12, PEEP.z - 0.010)], [PEEP.x + 0.12, h.y - 0.015, PEEP.z - 0.02], { fov: 12.5 - 1.2 * smooth(k), hand: 0.002, focus: h }); return { exposure: 1.1, bloom: 0.6 };
  });
  // 3 ------------------------------------------------------------ a day of that month: he walks past and points at the fan
  const FAN = part('n2', 0.60);
  F.shot(T('n2'), FAN, (t, k, age) => {
    home(t, { hour: 13, wall: 1.09, open: 1.45, lamp: 0, fairy: 0, rain: 0, fan: 0, sky: { clouds: 0.1, light: [1.2, 0.95, 2.4] } }); through('#ffe2ae', 3.0, 1.4); const x = 1.36 - 0.56 * outCubic(clamp(age / 1.3)) - 0.42 * Math.max(0, age - 1.95) ** 1.4, step = 0.5 * (1 - ss(0.6, 1.2, age)) + 0.45 * ss(1.95, 2.4, age), reach = pulse(t, T('n2') + 0.62, T('n2') + 2.05, 0.32); // he stops for one breath
    uncle.at(t, { x, z: 2.30, yaw: -HALF, walk: step, dist: 1.36 - x, look: V(0.0, 1.75, 0.2), lookK: 0.70 * reach, face: { neutral: 0.7, tired: 0.4 }, hands: { left: { to: V(x - 0.30, 1.66, 2.12), f: V(-0.45, 0.80, -0.55), n: V(-0.3, -0.6, 0), p: V(-0.4, -1, 0), c: CURLS.point, k: reach } } }); F.rimFor(uncle.head(), { k: 0.8, face: 1, rimColor: '#ffe6b0' });
    F.cam(t, [0.02, 1.32, -1.10], [0.62, 1.30, 1.6], { fov: 50, hand: 0.008, focus: 2.9 }); return { exposure: 1.1, bloom: 0.55, sat: 0.92, grain: 0.032 };
  });
  // 4 ------------------------------------------------------------ the fan is off
  F.shot(FAN, T('n3'), (t, k, age) => {
    home(t, { hour: 13, wall: 1.09, open: 1.45, lamp: 0, fairy: 0, rain: 0, fan: 0, sky: { clouds: 0.1 } }); const q = ss(0.25, 0.7, age), b = ss(1.35, 1.5, age) * (1 - ss(1.65, 1.8, age)); prince.at(t, { ...BEDSIDE, x: -0.80, z: -0.05, yaw: 0.55, pose: 'sit', look: q > 0 ? V(0, 2.46, 0.05) : V(0.7, 1.4, 1.6), lookK: 0.4 + 0.55 * q, nod: -0.42 * q, lean: [-0.10 * q, 0, 0], face: { BRW_Surprised: 0.55 * q, EYE_Surprised: 0.15, MTH_Down: 0.35 * q, neutral: 0.4 }, blink: b });
    const h = prince.head(); F.rimFor(h, { k: 0.7, face: 0.9 }); F.cam(t, [0.36, 2.66, 0.74 - 0.03 * k], [-0.42, 1.46, 0.00], { fov: 54, hand: 0.004, focus: h }); return { exposure: 1.1, bloom: 0.45, sat: 0.92, grain: 0.032 };
  });
  // 5 ------------------------------------------------------------ squeezed in: he holds his ID card so that it does not click
  F.shot(T('n3'), T('u1') - 0.05, (t, k, age) => {
    night(t, { bulb: 1.0 }); const breath = 0.5 + 0.5 * Math.sin(age * 5.2), hideO = { x: HIDE.x, z: HIDE.z, yaw: HALF + 0.30, pose: 'dkHide', look: V(0.3, 1.25, -5.4), lookK: 0.72, gaze: [0.35 * ss(0.3, 0.55, age), 0], lean: [-0.02 - 0.012 * breath, 0, 0], shoulders: 0.4 + 0.25 * breath, face: { worried: 0.8, BRW_Surprised: 0.3, MTH_Down: 0.45, wet: 0.6 }, blink: 0 }; prince.at(t, hideO); card.at(t, { wind: 0 });
    // both hands close over the card: found on the body first, then the arms go there
    const c = card.where(), a = HALF + 0.30, fw = V(Math.sin(a), 0, Math.cos(a)), lf = V(fw.z, 0, -fw.x), at = (l, y, f) => c.clone().addScaledVector(lf, l).addScaledVector(fw, f).add(V(0, y, 0)); prince.at(t, { ...hideO, hands: { left: { to: at(0.078, -0.075, 0.034), f: lf.clone().multiplyScalar(-0.80).add(V(0, 0.55, 0)), n: fw.clone().negate(), p: V(0.1, -1, -0.5), c: [0.25, 0.30, 0.32, 0.34, 0.38], k: 1 }, right: { to: at(-0.070, -0.105, 0.058), f: lf.clone().multiplyScalar(0.85).add(V(0, 0.42, 0)), n: fw.clone().negate(), p: V(0.1, -1, 0.5), c: [0.30, 0.34, 0.36, 0.38, 0.42], k: 1 } } }); card.at(t, { wind: 0 });
    const h = prince.head(); light(h.clone().add(V(0.10, 0.0, -0.75)), 0.40, '#bfe8d8', 1.6); F.rimFor(h, { k: 0.8, rimColor: '#ffc27a' }); F.cam(t, [-1.98, 1.36, -4.30 + 0.05 * k], [-2.40, 1.335, -3.1], { fov: 40, hand: 0.010, focus: h }); return { exposure: 1.15, bloom: 0.6 };
  });
  // 6 ------------------------------------------------------------ say mithu
  const NUT = V(0.70, 1.075, -5.10);
  F.shot(T('u1') - 0.05, T('n4'), (t, k, age) => {
    night(t, { leaves: false, hang: [] }); her(t, { look: V(0.62, 1.12, -5.0), nod: 0.1, glow: 0.34 }, { k: 0.30 }); const h = sits(t, { lean: [0.20 * ss(-0.3, 0.4, age), 0, 0], look: bird.eye, say: talk('uncle', t), face: { happy: 0.45, BRW_Surprised: 0.55 }, hands: offer(NUT) }); pinch(); F.rimFor(h, { k: 1.3, face: 1.1, rimColor: '#bfe0ff' });
    F.cam(t, [2.70 - 0.05 * k, 1.47, -4.38], [0.73, 1.05, -5.07], { fov: 38, hand: 0.008, focus: h }); return { exposure: 1.1, bloom: 0.6 };
  });
  // 7 ------------------------------------------------------------ the word is new
  const TRY = part('n4', 0.50);
  F.shot(T('n4'), TRY, (t, k, age) => {
    night(t); const q = ss(0.7, 1.25, age); her(t, { yaw: -0.80, look: up3(WALL, -0.55, 0.16, 0.42), cock: 0.62 * q, eye: 0.95, pupil: 0.62, crest: 0.25 + 0.25 * q, blink: age > 1.7 && age < 1.86 ? 1 : 0, life: 0.35, glow: 0.24 }, { k: 0.20 });
    F.cam(t, up(WALL, -0.60 + 0.03 * k, 0.12, 0.62), up(WALL, 0.005, 0.105, 0), { fov: 22 - 2 * smooth(k), hand: 0.004, focus: bird.eye }); return { exposure: 1.15, bloom: 0.6 };
  });
  // 8 ------------------------------------------------------------ he nods to help her, makes the word with his lips, and gives her the peanut anyway
  F.shot(TRY, T('u2'), (t, k, age) => {
    night(t, { bulb: 0.9 }); const lips = (m) => Math.max(0, Math.sin(clamp(m) * PI)), give = ss(1.35, 1.95, age); her(t, { yaw: -1.10, look: V(0.62, 1.15, -4.95), cock: 0.35 * (1 - give), nod: 0.35 * give, neck: 0.2, glow: 0.22 }, { k: 0.15 });
    const h = sits(t, { lean: [0.09 + 0.05 * give, 0, 0], look: V(1.02, 1.04, -5.30), lookK: 1, gaze: [0, -0.17], nod: -0.20 + 0.12 * Math.sin(clamp((age - 0.15) / 1.0) * PI * 2) ** 2, blink: age > 1.5 && age < 1.64 ? 1 : 0, face: { soft: 0.65 * give, BRW_Surprised: 0.75 * (1 - give), BRW_Sorrow: 0.35 * give, EYE_Surprised: 0.30 * (1 - give), MTH_Fun: 0.45 * give, MTH_I: 0.8 * lips((age - 0.25) / 0.38), MTH_U: 0.9 * lips((age - 0.65) / 0.48) }, hands: offer(V(0.70, 1.035, -5.10).lerp(V(0.79, 1.040, -5.17), give)) }); pinch(); F.rimFor(h, { k: 1.0, face: 1, rimColor: '#ffc88a' });
    F.cam(t, [1.72, 1.56, -5.62 + 0.02 * k], [0.62, 1.12, -5.04], { fov: 29, hand: 0.006, focus: h }); return { exposure: 1.15, bloom: 0.65, dof: 1.2 };
  });
  // 9 ------------------------------------------------------------ he makes sure that he is alone; behind him somebody ducks
  F.shot(T('u2'), T('n5'), (t, k, age) => {
    night(t, { bulb: 1.0 }); const w = T('u2') + 0.60, back = pulse(t, T('u2') + 0.02, T('u2') + 0.62, 0.22), other = pulse(t, T('u2') + 0.55, T('u2') + 1.0, 0.18), duck = ss(0.18, 0.36, age) * (1 - ss(1.25, 1.75, age)), shy = ss(part('u2', 0.55), end('u2'), t);
    const h = sits(t, { lean: [0.16, 0, 0], look: back > 0.02 ? V(-3, 1.3, -2.5) : V(1.25, 1.05, -5.1), lookK: back > 0.02 ? 0.55 * back : 0.85, nod: -0.18, turn: 0.45 * back - 0.32 * other, gaze: [0.35 * back - 0.35 * other, -0.03 - 0.08 * shy], say: talk('uncle', t), face: { worried: 0.35 * Math.max(back, other), soft: 0.35 * ss(w, w + 0.4, t), BRW_Surprised: 0.35 * ss(w, w + 0.4, t) * (1 - shy), BRW_Sorrow: 0.45 * shy, happy: 0.15 * shy, blush: 0.35 * shy, wet: 0.4, MTH_U: 0.35 } }); her(t, { look: h }, { k: 0 });
    peep(t, { z: PEEP.z - 0.10 + 0.62 * duck, look: h, face: { worried: 0.8, BRW_Surprised: 0.3, MTH_Down: 0.45 }, lite: true }); light(h.clone().add(V(0.55, -0.02, -0.12)), 0.14, GREEN, 1.6); F.rimFor(h, { k: 1.0, face: 1, rimColor: '#ffc27a' });
    F.cam(t, [lerp(1.42, 1.26, smooth(k)), 1.05, -5.13], [h.x - 0.02, h.y - 0.025, h.z + 0.01], { fov: 28 - 2 * smooth(k), hand: 0.006, focus: h }); return { exposure: 1.15, bloom: 0.6 };
  });
  // 10 ----------------------------------------------------------- he understands what kind of lesson this is
  F.shot(T('n5'), T('u3'), (t, k, age) => {
    night(t, { bulb: 1.0 }); const q = ss(0.35, 1.05, age); peep(t, { x: PEEP.x - 0.06, z: PEEP.z - 0.02, yaw: 2.0, look: V(0.3, 1.1 - 0.12 * ss(1.1, 1.5, age), -5.0), face: { BRW_Surprised: 0.45 * (1 - q), BRW_Sorrow: 0.35 + 0.6 * q, EYE_Surprised: 0.25 * (1 - q), EYE_Sorrow: 0.35 * q, MTH_Down: 0.3 * (1 - q), MTH_Sorrow: 0.25 * q, wet: 0.5 + 0.5 * q, spark: 1.5, blush: 0.2 * q }, tears: 0.25 * q, blink: age > 0.42 && age < 0.56 ? 1 : 0 });
    const h = prince.head(); light(h.clone().add(V(0.55, -0.12, -0.45)), 0.34, GREEN, 1.6); F.rimFor(h, { k: 0.8, rimColor: '#ffc27a', side: 1 }); F.cam(t, up(h, 0.62 - 0.05 * k, -0.03, -0.62), up(h, 0.0, -0.045, -0.045), { fov: 25, hand: 0.005, focus: h }); return { exposure: 1.15, bloom: 0.6 };
  });
  // 11 ----------------------------------------------------------- he talks to his knee; the receipt looks out of his pocket
  const SKY = end('u3') - 0.35;
  F.shot(T('u3'), SKY, (t, k, age) => {
    night(t, { moon: [-0.60, 0.215, -0.80] }); her(t, { look: V(0.6, 0.9, -4.8), glow: 0.3 }, { k: 0.26 }); act.rub = age; const h = sits(t, { pose: 'dkKnee', look: V(0.75, 0.55, -4.78), lookK: 0.55, gaze: [0, -0.15], say: talk('uncle', t), face: { tired: 0.4, soft: 0.35, BRW_Sorrow: 0.3, blush: 0.2 }, nod: 0.05 * Math.sin(age * 3) }); F.rimFor(h, { k: 0.95, rimColor: '#bfe0ff', face: 1 });
    F.cam(t, [1.86, 1.06, -3.52 - 0.05 * k], [0.50, 0.94, -4.98], { fov: 38, hand: 0.007, focus: h }); return { exposure: 1.15, bloom: 0.55 };
  });
  // 12 ----------------------------------------------------------- he looks at the sky for a long time
  F.shot(SKY, T('u4'), (t, k, age) => {
    night(t, { moon: [0.42, 0.62, -0.80], hang: [], sky: { milky: 1.6, stars: 1.8, meteors: 0.5 } }); her(t, { look: V(0.5, 1.2, -4.95), life: 0.1, glow: 0.4 }, { k: 0.4 }); act.rub = SKY - T('u3'); const h = sits(t, { blend: ['dkKnee', 'dkSky', ss(-0.1, 0.55, age)], face: { soft: 0.4, BRW_Sorrow: 0.35 }, blink: age > 0.8 && age < 0.95 ? 1 : 0 }); F.rimFor(h, { k: 0.85, rimColor: '#cfe6ff', rim: 1.4 });
    F.cam(t, [1.35, 0.42, -2.25 + 0.05 * k], [0.63, 1.48, -5.0], { fov: 48, hand: 0.008, focus: h }); return { exposure: 1.15, bloom: 0.75 };
  });
  // 13 ----------------------------------------------------------- the last word; he has to look away from a parrot
  F.shot(T('u4'), T('n6'), (t, k, age) => {
    night(t); const e = part('u4', 0.66), away = ss(e + 0.1, e + 0.75, t), swallow = pulse(t, e + 0.9, e + 1.4, 0.2); const h = sits(t, { lean: [0.10, 0, 0], look: away > 0.001 ? V(2.4, 1.05, -3.2) : V(1.16, 1.14, -5.33), lookK: 0.85, turn: 0, gaze: [0.10 * away, -0.10 * away], nod: 0.04 * swallow, say: talk('uncle', t), face: { soft: 0.4 * (1 - away), BRW_Sorrow: 0.55 + 0.45 * away, EYE_Sorrow: 0.3 + 0.3 * away, MTH_Down: 0.45 * away, MTH_U: 0.30 * (1 - away), wet: 0.6 + 0.4 * away, spark: 1.4, blush: 0.25 }, tears: 0.55 * ss(e + 0.5, e + 1.6, t), blink: pulse(t, e + 0.55, e + 0.75, 0.08) });
    light(h.clone().add(V(0.50, -0.05, -0.20)), 0.16, GREEN, 1.6); F.rimFor(h, { k: 1.2, face: 1.1, rimColor: '#bfe0ff' }); F.cam(t, [1.20, 1.16, -4.36], [h.x + 0.01, h.y - 0.030, h.z + 0.01], { fov: 25, hand: 0.003, focus: h }); return { exposure: 1.15, bloom: 0.6 };
  });
  // 14 ----------------------------------------------------------- she opens her beak, thinks of the rule, opens it again
  F.shot(T('n6'), T('p1'), (t, k, age) => {
    const L = T('p1') - T('n6'), a = pulse(age, 0.55, 1.15, 0.2), no = ss(1.15, 1.5, age) * (1 - ss(L - 0.95, L - 0.55, age)), go = ss(L - 0.42, L - 0.1, age); night(t); her(t, { yaw: -0.62, look: up3(WALL, lerp(-0.49, 0.10, no), lerp(0.185, 0.06, no), lerp(0.43, 0.75, no)), eye: 0.95, pupil: 0.6, beak: 0.45 * a + 0.28 * go, crest: 0.15 + 0.25 * a + 0.3 * go, tilt: -0.15 * no, wet: 0.6, glow: 0.26 + 0.20 * go, blink: age > 1.32 && age < 1.5 ? 1 : 0, life: 0.3 }, { k: 0.18 + 0.16 * go });
    F.cam(t, up(WALL, -0.16 + 0.03 * k, 0.055, 0.60), up(WALL, 0.012, 0.112, 0), { fov: 23 - 3 * smooth(k), hand: 0.003, focus: bird.eye }); return { exposure: 1.15, bloom: 0.65 };
  });
  // 15 ----------------------------------------------------------- tell him yourself. Nobody moves
  F.shot(T('p1'), T('u5'), (t, k, age) => {
    night(t, { moon: [-0.235, 0.165, -1], hang: [], fly: 0.6, sky: { clouds: 0.12 } }); const s = end('p1'), hit = ss(s - 0.25, s - 0.05, t), still = t < s ? t : s + (t - s) * 0.05; her(still, { yaw: -1.15, look: V(0.55, 1.18, -4.92), say: talk('parrot', t), crest: 0.45, eye: 0.95, glow: 0.46, life: 0.1, blink: 0 }, { k: 0.5, reach: 2.8 });
    const h = sits(still, { lean: [0.08 - 0.05 * hit, 0, 0], look: bird.eye, face: { soft: 0.3 * (1 - hit), BRW_Surprised: 0.9 * hit, EYE_Surprised: 0.55 * hit, MTH_O: 0.30 * hit, wet: 0.9 }, tears: 0.4, hands: offer(V(0.68, 1.09, -5.04)), blink: 0 }); pinch(); F.rimFor(h, { k: 0.8, rimColor: '#dcecff', rim: 1.4 });
    F.cam(t, [1.42 - 0.03 * k, 1.13, -2.15 - 0.07 * smooth(k)], [0.66, 1.04, -5.1], { fov: 36, hand: 0.003, focus: h }); return { exposure: 1.15, bloom: 0.7 };
  });
  // 16 ----------------------------------------------------------- I need sleep: the glass far away from himself
  F.shot(T('u5'), T('n7'), (t, k, age) => {
    // he puts the glass on the wall, then pushes it a little farther away with two fingers
    night(t, { bulb: 0.8, leaves: false, hang: [] }); const put = ss(0.0, 0.36, age), push = ss(0.46, 0.78, age), free = ss(0.86, 1.2, age), G = V(lerp(0.70, 0.86, push), WALL.y, lerp(-5.16, -5.20, push)), hold = V(0.46, 0.86, -5.05).lerp(G.clone().add(V(-0.085, 0.060, -0.038)), put).add(V(-0.14 * free, 0.02 * free, 0)); her(t, { look: age < 0.95 ? G : V(0.45, 1.2, -4.95), cock: 0.4 * push, glow: 0.3 }, { k: 0.26 });
    const h = sits(t, { lean: [0.10 + 0.14 * push * (1 - free), 0, 0], look: G.clone().add(V(0, 0.06, 0)), lookK: 0.75, say: talk('uncle', t), face: { tired: 0.55, BRW_Sorrow: 0.5, BRW_Surprised: 0.2, wet: 0.7, MTH_U: 0.3 }, hands: { left: { to: hold, f: V(0.98, -0.10, -0.10), n: V(0.10, -0.05, 1), p: V(-0.2, -1, -0.5), c: [0.40, 0.50, 0.54, 0.58, 0.66].map((c) => c * (1 - 0.6 * push)), k: 1 } } }, { at: put > 0.98 ? G : null, hot: 0.5, level: 0.45 }); F.rimFor(h, { k: 0.95, face: 1, rimColor: '#ffc88a' });
    F.cam(t, [2.26 - 0.05 * k, 1.34, -4.10], [0.76, 1.06, -5.08], { fov: 42, hand: 0.008, focus: h }); return { exposure: 1.12, bloom: 0.6 };
  });
  // 17 ----------------------------------------------------------- a full minute at the door
  F.shot(T('n7'), T('u6'), (t, k, age) => {
    const m = smooth(k), inhale = pulse(t, T('n7') + 0.9, T('n7') + 1.9, 0.4); home(t, { open: 1.45, wall: 7 + (10 + m) / 60, sec: m, sky: { light: [0.10, 0.62, 2.4] } }); through(); 
    uncle.at(t, { x: DOORWAY.x, z: DOORWAY.z, yaw: PI + 0.16, pose: 'dkPlate', look: age < 0.7 || inhale > 0.3 ? V(-0.9, 1.15, -0.4) : V(0.2, 0.9, 0.6), lookK: 0.55, lean: [-0.03 * inhale, 0, 0], shoulders: 0.7 * inhale, nod: 0.12 * ss(1.9, 2.4, age), face: { soft: 0.2, BRW_Sorrow: 0.35 + 0.35 * inhale, MTH_A: 0.22 * inhale, BRW_Surprised: 0.3 * inhale } }); const h = uncle.head(), p = uncle.hand('right').lerp(uncle.hand('left'), 0.5).add(V(0, 0.03, 0)); food.at(t, { plate: p, cover: p }); F.rimFor(h, { k: 0.95, face: 1, rimColor: '#ffe0a0' });
    F.cam(t, [0.34, 1.36, -1.32 + 0.05 * k], [0.70, 1.49, 1.6], { fov: 45, hand: 0.005, focus: h }); return { exposure: 1.1, bloom: 0.6 };
  });
  // 18 ----------------------------------------------------------- said to the door frame
  F.shot(T('u6'), T('n8'), (t, k, age) => {
    home(t, { open: 1.45, sky: { light: [0.10, 0.62, 2.4] } }); through(); const e = end('u6'), q = ss(e - 0.38, e - 0.16, t) * (1 - ss(e + 0.22, e + 0.42, t)); uncle.at(t, { x: DOORWAY.x + 0.02, z: DOORWAY.z - 0.02, yaw: PI + 0.10, pose: 'dkFrame', look: q > 0.01 ? V(-0.55, 1.30, -0.4) : V(0.30, 1.38, 1.44), lookK: q > 0.01 ? 0.35 + 0.55 * q : 0.62, gaze: [0, -0.08 * (1 - q)], say: talk('uncle', t), face: { soft: 0.3 + 0.4 * q, BRW_Sorrow: 0.5, blush: 0.4, wet: 0.6 + 0.3 * q }, blink: pulse(t, e - 0.42, e - 0.26, 0.07), hands: { left: { to: V(0.325, 1.30, 1.50), f: V(-0.1, 1, 0.25), n: V(-1, 0, 0), p: V(-0.3, -1, -0.4), c: [0.1, 0.15, 0.15, 0.18, 0.25], k: 1 } } });
    const h = uncle.head(); F.rimFor(h, { k: 0.95, face: 1, rimColor: '#ffe0a0' }); F.cam(t, [0.22, h.y - 0.08, 0.02], [h.x - 0.155, h.y - 0.115, h.z], { fov: 40 - 2 * smooth(k), hand: 0.005, focus: h }); return { exposure: 1.1, bloom: 0.55 };
  });
  // 19 ----------------------------------------------------------- the spoon has stopped, he nods too often
  F.shot(T('n8'), T('n9'), (t, k, age) => {
    const n = Math.sin(age * 8.2) * ss(0.35, 0.6, age) * (1 - ss(1.95, 2.3, age)); home(t, { open: 1.3, sky: { light: [1.9, 0.9, 1.6] } }); through('#ffe6bd', 1.8, 0.9); prince.at(t, { ...BEDSIDE, x: -0.92, yaw: 0.95, pose: 'dkEat', look: V(0.55, 1.42, 1.5), nod: 0.13 * n, face: { BRW_Surprised: 0.75, EYE_Surprised: 0.45, MTH_A: 0.35, MTH_Fun: 0.2, wet: 0.8, blush: 0.5, spark: 1.4 }, blink: age > 1.2 && age < 1.32 ? 1 : 0 });
    // the hand goes to the place in front of his mouth, so the spoon follows his nod a little late
    const m = prince.onFace(0, -0.075, 0.125), back = V(0.35, -0.42, 0.75).normalize(), o = { ...BEDSIDE, x: -0.92, yaw: 0.95, pose: 'dkEat', look: V(0.55, 1.42, 1.5), nod: 0.13 * n, face: { BRW_Surprised: 0.75, EYE_Surprised: 0.45, MTH_A: 0.35, MTH_Fun: 0.2, wet: 0.8, blush: 0.5, spark: 1.4 }, blink: age > 1.2 && age < 1.32 ? 1 : 0 }, grip = m.clone().addScaledVector(back, 0.135); prince.at(t, { ...o, hands: { right: { to: grip.clone().add(V(0.035, -0.055, 0.045)), f: V(-0.55, 0.62, -0.45), n: V(-0.6, -0.1, -0.7), p: V(-0.3, -1, 0.3), c: CURLS.pen, k: 1 } } }); spoon.at(m, back);
    const lap = prince.hand('left').add(V(0.03, 0.028, 0.03)), h = prince.head(); food.at(t, { plate: lap, cover: null, steam: 0.7, turn: 0.6 }); F.rimFor(h, { k: 0.75, face: 0.9, rimColor: '#ffe6bd', side: 1 }); F.cam(t, up(h, 0.52, -0.04, 0.74 - 0.04 * k), up(h, 0.03, -0.13, 0.02), { fov: 34, hand: 0.006, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 20 ----------------------------------------------------------- where a watch should be, and where it is
  const PAD = part('n9', 0.27), THAT = part('n9', 0.56), WATCH = V(-0.985, 0.0, -1.215);
  F.shot(T('n9'), PAD, (t, k, age) => {
    home(t, { open: 1.45, sky: { light: [0.10, 0.62, 2.4] } }); through(); uncle.at(t, { x: DOORWAY.x + 0.02, z: DOORWAY.z - 0.02, yaw: PI + 0.10, pose: 'dkFrame', look: V(-0.5, 1.3, -0.4), face: { soft: 0.6 }, hands: { left: { to: V(0.325, 1.30, 1.50), f: V(-0.1, 1, 0.25), n: V(-1, 0, 0), p: V(-0.3, -1, -0.4), c: [0.1, 0.15, 0.15, 0.18, 0.25], k: 1 } } });
    const w = uncle.part('handL'), p = w.isVector3 ? w : V(0.325, 1.30, 1.50); F.rimFor(p, { k: 0.7, rimColor: '#ffe0a0' }); F.cam(t, up(p, -0.10, -0.04 + 0.03 * k, -0.58), up(p, 0.012, 0.022 + 0.015 * k, 0), { fov: 29, hand: 0.005, focus: p }); return { exposure: 1.1, bloom: 0.5 };
  });
  F.shot(PAD, THAT, (t, k, age) => {
    home(t, { open: 0.9, sky: { light: [0.5, 0.75, -0.6] } }); const y = P.BED.top + 0.128, W = V(-1.12, y, -1.25); watch.root.visible = true; watch.root.position.copy(W).add(V(0.052 * Math.cos(-0.9), 0, 0.052 * Math.sin(0.9))); watch.root.rotation.set(0, -0.9, 0); // W is the middle of the dial // his fingers come and lie down on the watch
    const near = ss(-0.1, 0.50, age), to = W.clone().add(V(0.070, 0.042, 0.106)).lerp(W.clone().add(V(0.17, 0.10, 0.26)), 1 - near); prince.at(t, { ...BEDSIDE, x: -0.92, z: -0.66, yaw: HALF, pose: 'sit', turn: 0.4, lean: [0, 0.25, 0], look: W, face: 'soft', hands: { left: { to, f: V(-0.62, -0.22, -0.75), n: V(0, -1, 0.1), p: V(1, -0.1, -0.2), c: [0.12, 0.26, 0.22, 0.26, 0.34], k: 1 } } }); F.rimFor(W, { k: 0.8, rimColor: '#ffe6bd' }); light(W.clone().add(V(0.3, 0.25, -0.2)), 0.10, '#e8f4ff', 1.2);
    F.cam(t, [-0.70, y + 0.36, -1.52 + 0.02 * k], [-1.120, y - 0.012, -1.228], { fov: 22 - 1.5 * smooth(k), hand: 0.003, focus: W }); return { exposure: 0.80, bloom: 0.45, dof: 0.8, sat: 1.1 };
  });
  // 21 ----------------------------------------------------------- the night of the fever
  F.shot(THAT, T('u7'), (t, k, age) => {
    home(t, { hour: 4.1, sick: true, open: 0, lamp: 0.75, fairy: 0.30, rain: 0.8, wind: 0.5, wall: 4 + 10 / 60 }); prince.at(t, { ...LIE, face: { sleep: 0.8, tired: 0.3, blush: 0.9 }, blink: 1, lite: true }); const c = brow(), V0 = { x: -0.60, z: -0.98, yaw: -1.72 };
    uncle.at(t, { ...V0, pose: 'dkVigil', face: { sleep: 1 }, blink: 1, hands: { right: { to: c.p.clone().add(V(0.088, 0.036, -0.048)), f: V(-1, -0.22, -0.05), n: V(0, -1, -0.1), p: V(0.4, 0.3, -1), c: [0.42, 0.22, 0.22, 0.25, 0.3], k: 1 } } }); cloth.at(c.p, c.q); food.root.visible = D.root.visible = clock.root.visible = false; const h = uncle.head(); F.rimFor(h, { k: 0.75, rimColor: '#ffcf8a' }); F.rimFor(prince.head(), { k: 0.55, rimColor: '#9cc4ff' });
    F.cam(t, [-0.62 - 0.03 * k, 1.34 - 0.02 * k, 0.26 - 0.10 * smooth(k)], [-0.985, 0.60, -1.06], { fov: 41, hand: 0.006, focus: h }); return { exposure: 1.1, bloom: 0.6, grain: 0.032 };
  });
  // 22 ----------------------------------------------------------- one finger at the curtain
  F.shot(T('u7'), T('a1'), (t, k, age) => {
    const pull = ss(0.35, 0.95, age), say2 = part('u7', 0.60), q = ss(say2 - 0.1, say2 + 0.3, t) * (1 - ss(end('u7') - 0.1, end('u7') + 0.2, t)), edge = lerp(-0.02, -0.17, pull); home(t, { open: 0.4, pull: lerp(0.40, 0.25, pull), rain: 0.9, lamp: 0.35, sky: { light: [0.5, 0.5, -0.9] } }); road.root.visible = true; rain.at(t, 0.30);
    // Prince sits on the bed, behind the camera
    uncle.at(t, { x: -0.36, z: -1.02, yaw: PI - 0.12, pose: 'dkCurtain', lean: [0.10, 0, 0], look: q > 0.02 ? V(-0.9, 1.2, -0.1) : V(-0.5, 0.2, -8), lookK: q > 0.02 ? 0.6 * q : 0.6, turn: 0, gaze: [0, -0.05], say: talk('uncle', t), face: { neutral: 0.4, cold: 0.2, BRW_Angry: 0.25, BRW_Sorrow: 0.2 }, hands: { right: { to: V(edge - 0.040, 1.33, -1.40), f: V(-0.25, 0.45, -1), n: V(-1, 0, 0), p: V(0.35, -1, 0.3), c: CURLS.point, k: 1 } } });
    const h = uncle.head(); F.rimFor(h, { k: 0.85, face: 0.9, rimColor: '#dcefff', side: 1 }); F.cam(t, [0.95 - 0.05 * k, 1.45, -1.43], [-0.30, 1.40, -1.300], { fov: 47 - 2 * smooth(k), hand: 0.006, focus: h }); return { exposure: 1.1, bloom: 0.5 };
  });
  // 23 ----------------------------------------------------------- over both heads: it rains on everything but him
  const NEAR = part('u8', 0.34), outside = (t, o = {}) => { home(t, { rain: 0.15, lamp: 0.2, fairy: 0.3, ...o }); road.root.visible = true; }, stands = (t, o = {}) => man.at(t, { x: P.STREET.man.x, y: P.STREET.y + 0.155, z: P.STREET.man.z - 0.55, yaw: 0.07, pose: 'stand', face: { cold: 1 }, blink: 0, wind: 0, contact: 0.6, ...o });
  F.shot(T('a1'), NEAR, (t, k, age) => {
    outside(t, { pull: -0.05, sky: { light: [0.3, 0.7, -0.6] }, air: { density: 0.010, height: 9 } }); rain.at(t, 1.05); stands(t, { look: V(0, 1.6, -1.6), lite: true }); const m = man.head();
    [...MADE, pil, food.root, D.root].forEach((o) => { o.visible = false; }); // below and behind the picture
    uncle.at(t, { x: -0.35, z: -0.90, yaw: PI - 0.12, pose: 'dkCurtain', look: m, lookK: 0.8, say: talk('uncle', t), face: 'neutral', lite: true }); prince.at(t, { x: 0.27, z: -0.88, yaw: PI + 0.10, pose: 'stand', look: m, lookK: 0.8, say: talk('prince', t), lite: true, lean: [0.10 * ss(0.0, 0.5, age), 0, 0], face: 'worried' }); F.rimFor(prince.head(), { k: 0.6, rimColor: '#dcefff' });
    F.cam(t, [0.115, 2.14, 1.25 - 0.12 * smooth(k)], [-0.075, 1.27, -1.65], { fov: 32 - 3.5 * smooth(k), hand: 0.006, focus: m }); return { exposure: 1.1, bloom: 0.55, dof: 0.8 };
  });
  // 24 ----------------------------------------------------------- silver eyes, a drop on the open eye, and the green light goes out
  F.shot(NEAR, 999, (t, k, age) => {
    const e = end('u8'), run = ss(part('u8', 0.75), e + 1.0, t), out = ss(e + 0.55, e + 1.25, t); outside(t, { sky: { light: [-0.75, 0.5, -0.35] }, air: { density: 0.02, height: 9 } }); R.root.visible = false; D.root.visible = false; F.on(); hideRoom(); rain.at(t, 0.34, { floor: false });
    stands(t, { look: V(-0.30, P.STREET.y + 1.70, 0), lookK: 1, gaze: [0.0, 0.02], face: { cold: 1, MTH_Close: 0.3, wet: 0.5, spark: 1.6 + 0.8 * out } }); const h = man.head(); drop.at(run); F.lamp(0, h.clone().add(V(0.70, -0.25, 0.62)), 1.25 * (1 - out), '#4dff7c', 3); F.lamp(1, h.clone().add(V(-0.9, 0.6, 0.1)), 0.45, '#cfe4ff', 3); F.lamp(2); F.lamp(3);
    glints.forEach((g, i) => { const x = i ? 0.0335 : -0.0335; g.put(man.onFace(x + 0.004, -0.004, man.w.front(x, man.w.eyeC.y) - man.w.eyeC.z + 0.003), 0.013, 1 - out); }); F.rimFor(h, { k: 0.34, rim: 2.4, face: 0.55 - 0.15 * out, color: '#b9cde6', rimColor: '#e6f4ff', side: -1 });
    F.cam(t, up(h, -0.42, -0.02, 4.6), up(h, 0.004, -0.030, 0), { fov: lerp(5.8, 4.7, smooth(clamp(age / 3.4))), hand: 0.004, focus: h }); return { exposure: 0.90 - 0.10 * out, bloom: 0.7, sat: 0.9, vig: 0.8 };
  });
  return F.done();

  function hideRoom() { for (const o of [R.root, D.root, clock.root, pil, food.root, ...MADE, ...SICK]) o.visible = false; }
  function up3(p, x, y, z) { return V(p.x + x, p.y + y, p.z + z); }
  function brow() { const p = prince.onFace(0, 0.050, prince.w.front(0, prince.w.eyeC.y + 0.045) - prince.w.eyeC.z + 0.004), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(prince.faceDir(1, 0, 0), prince.faceDir(0, 0.36, 0.93), prince.faceDir(0, -0.93, 0.36))); return { p, q }; }
}
// at home he carries no bag: the kit of his look is only the bag and its strap
function strip(p) { const kit = p.w.kitMat, g = p.root.children.find((o) => o.material === kit)?.geometry; for (const o of p.root.children.filter((q) => q.geometry === g)) p.root.remove(o); p.lines = p.lines.filter((q) => q.geometry !== g); }
