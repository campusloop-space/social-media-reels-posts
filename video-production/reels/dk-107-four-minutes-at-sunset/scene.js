// Daksha, episode 7: Four Minutes at Sunset. A feather calls him every evening. On the tenth day somebody knocks ten minutes too early.
// Roof: he sits on the wall (-z), the sun goes down behind it. Room: window and desk at -z, door at +z. From z1 on he stands left (-x) and she right (+x).
// The girl at the door is not Daksha: the ribbon is on her right wrist, nothing on her moves in the wind, she looks at the feather and never at him.
import * as THREE from 'three';
import { V, lerp, clamp, ss, smooth, outCubic } from '/lib.js';
import { film } from '/cine/film.js';
import { lake, nature as N } from '/cine/nature.js';
import { room, rooftop, campus } from '/cine/places.js';
import { person, POSES, CURLS } from '/cine/people.js';
import { parrot, transform } from '/cine/beings.js';
import { motes, uni } from '/cine/beings-kit.js';
import { clearRoom, door, notebook, BOOK, fewShadows, recolour } from '/reels/dk-102-do-not-laugh/props.js';
import { meeraThings, steelTable, pen } from '/reels/dk-103-present-sir/props.js';
import { wallClock, spoon, fabrics, lay, pillow, clearBed, dot } from '/reels/dk-105-tell-him-yourself/props.js';
import { softLips } from '/reels/dk-106-elbows/props.js';
import * as P from './props.js';

const PI = Math.PI, HALF = PI / 2, UP = V(0, 1, 0), WARM = '#ffdcae', AMBER = '#ffb25e', GREEN = P.FEATHER_LIGHT;
const PINCH = [0.50, 0.44, 0.54, 0.74, 0.86], PALM = [0.02, 0.10, 0.08, 0.10, 0.14];
const pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t)), xyz = (p) => ({ x: p.x, y: p.y, z: p.z }), yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const lazy = (make) => { let o = null; return () => (o ??= make()); }; // a place is built when a picture first needs it

export async function build(ctx) {
  const F = await film(ctx, { hour: 18.3 }), { T, end: E, part: Q } = F, S = F.film, tail = ctx.script.endAt ?? ctx.script.duration, say = (who, t) => F.saying(who, t);
  const prince = F.own(softLips(await person(F, 'prince'))), copy = F.own(await P.zyn(F)), meera = F.own(await person(F, 'meera')), man = F.own(await person(F, 'dkGrey')), bird = F.own(parrot(F)); strip(prince); [prince, meera].forEach((w) => P.cleanNails(w)); fewShadows(bird.root, 6);
  recolour(prince, 'vec3(0.035, 0.034, 0.045)', 'vec3(0.36, 0.35, 0.42)'); recolour(prince, 'vec3(0.42, 0.40, 0.40)', 'vec3(0.30, 0.29, 0.36)');
  const feather = F.own(P.livingFeather(F)), book = F.own(notebook()), chest = F.own(P.pocket(prince, { cx: -0.066 })), change = F.own(transform(F)), line = F.own(P.echo(man, 2)), stems = F.own(P.trunks());
  const lines = F.own(P.tally(10, 0.034, 0.080)), pencil = F.own(P.pencil()), seat = F.own(P.cushion('#c8423c')), seat2 = F.own(P.cushion('#2f8f78', '#f4d27a')), birds = F.own(P.flock(11)), table = F.own(steelTable()), bowl = F.own(P.dalBowl()), scoop = F.own(spoon()), page = F.own(P.ledger()), blue = F.own(pen()), snack = F.own(P.samosa()), things = F.own(meeraThings(meera));
  const glory = F.own(dot('#ffb84e', 2.4)), crown = F.own(dot('#ffe9b0', 3.0)), under = F.own(P.underDoor()), clock = F.own(P.tableClock(wallClock)), gust = F.own(motes(F, 70, 'float t = uAge*(0.55 + 0.6*r.w) + r.x*3.0, k = fract(t/3.0); p = vec3(0.75 + (r.y - 0.5)*1.1 + (q.x - 0.5)*1.6*k, 0.15 + 2.0*r.z + 0.25*sin(t*3.0 + q.y*6.0), 2.4 - 4.0*k); s = 0.007*(0.4 + q.z); c = vec4(vec3(1.0, 0.78, 0.42)*1.5, sin(k*3.1416)*uK);', uni({ uK: 1 }), { seed: 9 })); scoop.root.children[2].visible = false;

  // ---- hands that really hold: the wrist is moved until thumb and finger meet at the wanted point -------------------------------------
  const grip = (who, t, o, side, want, h) => { const put = (to) => ({ ...o, hands: { ...(o.hands || {}), [side]: { ...h, to } } }), to = want.clone().addScaledVector(V(...h.f).normalize(), -0.12); for (let i = 0; i < 2; i++) { who.at(t, { ...put(to), quick: true }); to.add(want.clone().sub(P.pinchOf(who, side))); } who.at(t, put(to)); return P.pinchOf(who, side); };
  const around = (t, p, d, a, h, { shift = V(), ...o } = {}) => F.cam(t, [p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d], p.clone().add(shift), { fov: 30, hand: 0.005, focus: p, ...o });
  const herVoice = (t) => P.voiceOf(say('daksha', t), t), babble = (t) => clamp(0.55 + 0.35 * Math.sin(t * 13) + 0.25 * Math.sin(t * 7.3 + 1));

  // ---- the roof ----------------------------------------------------------------------------------------------------------------------
  const TOP = 0.997, WALL = V(0.30, TOP + 0.045, -5.37), roofOf = lazy(() => { const r = F.own(rooftop(F)); r.clothes = r.root.children.filter((o) => o.isMesh && o.material?.userData?.u?.uW && o.geometry.type === 'PlaneGeometry'); r.palm = r.root.children.find((o) => o.isInstancedMesh && o.count === 3); return r; });
  const roof = (t, { hour = 18.3, sun = [0.10, 0.055, -1], light = [0.40, 0.42, -0.80], hang = [], leaves = false, sky = {}, air = {}, size = 2, at = V(0.4, 1.2, -5), ...o } = {}) => { const r = roofOf(); r.at(t, { hour, bulb: 0, fairy: 0.35, wind: 0.6, ...o, sky: { sun, light, clouds: 0.5, ...sky }, air: { density: 0.0045, ...air } }); r.clothes.forEach((c, i) => { c.visible = hang.includes(i); }); r.palm.visible = leaves; F.focus(at, size); };
  const hisFace = (o = {}) => F.rimFor(prince.head(), { k: 1, key: 0.9, face: 0.7, rim: 1.6, color: WARM, rimColor: AMBER, ...o });

  // 1  a feather is a telephone ------------------------------------------------------------------------------------------------------
  F.shot(0, T('n2'), (t, k) => {
    roof(t, { sun: [0.085, 0.10, -1], sky: { clouds: 0.42 }, at: V(0.6, 1.4, -4.4), size: 1.4 }); const eye = V(0.62, 1.44, -2.92), glance = ss(1.08, 1.30, t) * (1 - ss(1.98, 2.18, t)), shrug = ss(2.18, 2.46, t), v = babble(t) * (1 - 0.7 * pulse(t, 2.1, 3.4, 0.2));
    const o = { x: 0.60, z: -4.42, yaw: 0.02, pose: 'idle', wind: 0.5, look: eye, turn: -0.16 * glance, tilt: -0.10 - 0.05 * glance + 0.05 * shrug, nod: 0.03 * glance - 0.03 * shrug, gaze: [-0.20 * glance, 0], shoulders: 0, lean: [0, -0.05, 0], face: [{ soft: 0.7, BRW_Surprised: 0.35, spark: 1.4 }, shrug > 0 ? { BRW_Sorrow: 0.75, MTH_Fun: 0.65, blush: 0.4, spark: 1.4 } : { love: 0.75, spark: 1.5 }, Math.max(glance, shrug)], blink: pulse(t, 1.04, 1.22, 0.07) };
    prince.at(t, { ...o, quick: true }); const ear = prince.onFace(-0.118, -0.128, 0.050), wait = prince.onFace(0.150, -0.165 - 0.035 * shrug, 0.200);
    const p = grip(prince, t, { ...o, hands: { left: { to: wait, f: V(-0.10 - 0.25 * shrug, 1, 0.10), n: V(-0.30, 0.05, 1), p: V(0.9, -1, -0.1), c: shrug > 0 ? CURLS.point.map((x, i) => lerp(x, CURLS.open[i], shrug)) : CURLS.point } } }, 'right', ear, { f: [0.22, 0.95, 0.12], n: [0.85, -0.1, 0.45], p: [-0.9, -1, 0], c: PINCH });
    feather.at(t, { p, up: V(-0.05, 1, 0.0), face: V(-0.25, 0.05, 1), glow: 1, voice: v, size: 1.55 }); feather.light(F, 3, 0.85, { off: V(0.02, 0, 0.12) }); hisFace({ key: 1.0, rim: 1.9 }); const h = prince.head(); F.cam(t, [0.59, 1.42, lerp(-2.90, -3.06, smooth(k))], [0.565, h.y - 0.055, -4.42], { fov: 32, hand: 0.004, focus: h.clone().lerp(feather.heart, 0.4) }); return { exposure: 1.10, bloom: 0.62, dof: 0.32, vig: 0.42, sat: 1.08 };
  });

  // ---- the lake in the morning after -------------------------------------------------------------------------------------------------
  const lakeOf = lazy(() => { const l = F.own(lake(F)); const kid = (i) => { const q = []; l.root.children[i].traverse((o) => { if (o.isMesh) q.push(o); }); return q; }; l.blades = kid(10).map((m) => [m, m.count]); [6, 7, 8, 9, 12].forEach((i) => kid(i).forEach((m) => { m.castShadow = false; })); l.water.hide.push(...[0, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16].map((i) => l.root.children[i]), man.root, line.root, stems.root, change.root, bird.root); return l; });
  const dawn = (t, { hour = 5.75, sun = [0.20, 0.13, -1], sky = {}, air = {}, grass = 0.6, broad = true, ...o } = {}) => { const l = lakeOf(); l.root.children[7].visible = broad; F.sky({ hour, sun, clouds: 0.35, ...sky }); F.fog({ ...l.air, density: 0.016, rays: 1.0, glow: 1.2, ...air }); l.at(t, { frame: 0.5, fireflies: 0.4, mist: 1.6, wind: 0.5, ...o }); l.blades.forEach(([m, n]) => { m.count = Math.round(n * grass); }); return l; };
  const c3 = Q('n2', 0.452) - 0.1, HER = V(0.06, 0, 0.15);
  // 2  the tall woman becomes small and flies away
  F.shot(T('n2'), c3, (t, k, age) => {
    const l = dawn(t, { air: { density: 0.010, glow: 0.9, rays: 1.2 } }), g = l.ground(HER.x, HER.z), turn = Math.max(0, age - 0.34), form = 3.25 - 3.4 * turn, a = 1 - ss(0.40, 0.66, age), seen = ss(1.00, 1.18, age), go = Math.max(0, age - 1.52), away = go * go * 2.2 + go * 1.2; F.focus(V(0, 1, 0), 3);
    if (a > 0.02) copy.at(t, { frozen: false, ribbon: true, wrist: false, x: HER.x, y: g, z: HER.z, yaw: 0.35, pose: 'stand', alpha: a, aura: 0.5, look: V(0.2, 1.4, 5), face: { sad: 0.5, soft: 0.4 }, wind: 0.3, glow: { k: 0.06 + 1.5 * ss(0.30, 0.60, age), color: '#dcffc0' } });
    const B = V(HER.x + 0.02, g + 1.34, HER.z); if (turn > 0) change.at(form, { p: V(HER.x, g, HER.z), height: 1.66, bird: B }); const back = ss(1.10, 1.22, age) * (1 - ss(1.42, 1.56, age)), p = B.clone().add(V(-0.55 * away, 0.62 * away, -1.55 * away));
    if (seen > 0.02) bird.at(t, { ...xyz(p), scale: 2.2 * (0.4 + 0.6 * seen), act: go > 0.05 ? 'fly' : 'flap', yaw: lerp(0.5, PI + 0.33, ss(1.38, 1.68, age)), look: back > 0.2 ? V(0.3, 1.3, 5) : null, glow: 0.7, stars: 0.8 });
    F.lamp(0, B.clone().add(V(0, 0, 0.3)), 0.5 * ss(0.35, 0.80, age) * (1 - ss(1.4, 2.1, age)), '#c8ffb0', 4); if (a > 0.02) F.rimFor(copy.head(), { k: 0.9 * a, key: 0.8, face: 0.7, rim: 2.0, color: '#ffe6d6', rimColor: '#ffdcae' }); F.cam(t, [0.22, 1.12, 3.62], [0.05, 1.30, -4], { fov: 38, hand: 0.006, focus: V(HER.x, 1.2, HER.z) }); return { exposure: 1.0, bloom: 0.8, dof: 0.12, tint: '#fff0e2', vig: 0.44, sat: 1.12 };
  });
  // 3  ten minutes later: three grey people with one step
  F.shot(c3, T('n3'), (t, k, age) => {
    const l = dawn(t, { hour: 5.45, sun: [-0.8, 0.14, -0.7], sky: { tint: '#dcecff', clouds: 0.8 }, air: { density: 0.052, color: '#93abbd', rays: 0.5 }, fireflies: 0, pollen: 0, frame: 0, grass: 0.4, broad: false }), v = 0.85, x = -0.95 + v * age, z = 0.72, gap = 0.74, s = smooth(k); F.focus(V(-0.2, 1, z), 3.0);
    man.at(t, { x, y: l.ground(x, z), z, yaw: HALF, floor: l.ground(x, z), walk: v, dist: v * age, face: { cold: 1 }, blink: 0, wind: 0, look: V(x + 4, 1.5, z), lookK: 0.6 }); line.at([[-gap, 0, 0.02], [-2 * gap, 0, 0.0]].map(([a, , c]) => [a, l.ground(x + a, z + c) - l.ground(x, z), c]));
    const from = V(2.75 + 0.22 * s, 1.34, 2.90), slide = lerp(0.36, -0.86, clamp(age / 1.25)); stems.at(V(from.x - 0.99 + 0.707 * slide, -0.1, from.z - 0.99 - 0.707 * slide), 0.785); F.rimFor(man.head(), { k: 0.9, key: 0.9, rim: 2.0, color: '#dbe8f4', rimColor: '#f2f8ff' }); F.cam(t, from, [lerp(-0.50, 0.42, s), 1.16, 0.7], { fov: 40, hand: 0.006, focus: V(x, 1.4, z) }); return { exposure: 0.90, bloom: 0.5, dof: 0.2, sat: 0.60, tint: '#d8e6f6', vig: 0.58 };
  });

  // ---- what she left ------------------------------------------------------------------------------------------------------------------
  const c5 = Q('n3', 0.563) - 0.1, LAND = V(0.66, TOP + 0.024, -5.40);
  // 4  a feather sinks out of an empty sky into his notebook
  F.shot(T('n3'), c5, (t, k, age) => {
    roof(t, { hour: 6.35, sun: [0.7, 0.16, -1], light: [0.95, 0.42, 0.05], fairy: 0, sky: { clouds: 0.25 }, at: V(0.6, 1.2, -5.1), size: 1.3 }); const f = clamp(age / 1.80), q = 1 - f, wave = Math.sin(f * 8.6 + 0.6) * Math.sqrt(q), tilt = Math.cos(f * 8.6 + 0.6) * ss(0.0, 0.25, q), look = ss(0.10, 0.5, age), rise = ss(0.15, 1.1, age), c = [0.10, 0.24, 0.24, 0.27, 0.32];
    const palm = V(LAND.x, 1.205 + 0.012 * ss(1.72, 1.86, age) * (1 - ss(1.86, 2.15, age)) * -1, -5.20), mid = palm.clone().add(V(0.17 * wave, 0.012 + 0.52 * q ** 1.15, -0.02 - 0.05 * q)), up = V(1, 0.10 + 0.55 * tilt, -0.10).normalize(), dy = lerp(-0.14, 0, rise);
    prince.at(t, { x: 0.66, z: -4.68, yaw: PI + 0.03, pose: 'stand', lean: [0.16, 0, 0], wind: 0.25, look: mid, lookK: 0.80, face: [{ sad: 0.5 }, { BRW_Sorrow: 0.70, BRW_Surprised: 0.45, EYE_Surprised: 0.15, MTH_Fun: 0.30, wet: 0.8, spark: 1.5 }, look], hands: { left: { to: V(LAND.x - 0.100, palm.y - 0.022 + dy, -5.045), f: V(0.42, 0.10, -0.90), n: V(0.30, 1, 0.05), p: V(-0.7, -1, 0.3), c }, right: { to: V(LAND.x + 0.100, palm.y - 0.022 + dy, -5.045), f: V(-0.42, 0.10, -0.90), n: V(-0.30, 1, 0.05), p: V(0.7, -1, 0.3), c } } });
    book.at({ open: 'letter', next: 'a' }); book.root.position.set(LAND.x, TOP, LAND.z); book.root.rotation.set(0, 0.03, 0);
    feather.at(t, { p: mid.clone().addScaledVector(up, -0.105), up, face: V(0.3 * tilt, 0.62, -0.78), glow: 0.50 * (1 - 0.6 * ss(1.80, 2.3, age)), voice: 0, air: 1.0, sparks: 1.6, size: 1.15 }); feather.light(F, 3, 1.2, { reach: 1 }); hisFace({ key: 1.0, rim: 1.4, color: '#ffe0c4', rimColor: '#ffd9a8' });
    const m = smooth(clamp((age - 0.1) / 1.9)); F.cam(t, [0.70, lerp(1.40, 1.44, m), -6.34], [0.665, lerp(1.50, 1.292, m), -5.0], { fov: 39, hand: 0.005, focus: mid.clone().lerp(prince.head(), 0.4) }); return { exposure: 1.10, bloom: 0.7, dof: 0.24, tint: '#fff4ea', vig: 0.38, sat: 1.08 };
  });
  // he sits on the wall, the city before him; the feather is in his right hand
  const sits = (t, o = {}, { want, up = V(0, 1, 0), face = V(0, 0, 1), side = 'right', f = [0.1, 1, -0.25], n = [-1, 0, 0.1], p = [1, -1, 0.3], ...fe } = {}) => { seat.at(V(WALL.x, TOP, WALL.z), 0.05); const at = { ...xyz(WALL), yaw: PI, floor: WALL.y, pose: 'dkCross', wind: 0.35, ...o }, q = grip(prince, t, at, side, want, { f, n, p, c: PINCH }); feather.at(t, { p: q, up, face, ...fe }); return q; };
  // 5  the sun touches the trees, and it wakes up
  F.shot(c5, T('d1'), (t, k, age) => {
    const low = lerp(0.060, 0.046, k), wake = ss(0.98, 1.22, age); roof(t, { sun: [-0.035, low, -1], hang: [0, 4], fairy: 0.5, at: V(0.4, 1.2, -5), size: 2.4 }); sits(t, { look: V(0.62, 1.62, -5.62), turn: 0, face: { love: 1 }, lean: [-0.05, 0, 0] }, { want: V(0.66, 1.50, -5.50), up: V(0.12, 1, 0), glow: wake, voice: wake * babble(t) * 0.9, size: 1.35 }); feather.light(F, 3, 1.8, { off: V(-0.05, 0, 0.16), reach: 2 });
    birds.at(t, { p: V(-9 + age * 1.6, 9.5, -46), size: 0.9 }); F.lamp(1); F.cam(t, [0.40, 1.62, lerp(-2.35, -2.75, smooth(k))], [0.42, 1.56, -5.4], { fov: 40, hand: 0.006, focus: V(0.4, 1.5, -5.4) }); return { exposure: 1.05, bloom: 0.95 + 0.4 * pulse(age, 0.95, 1.5, 0.2), dof: 0.12, vig: 0.45, sat: 1.08 };
  });
  // 6  her voice
  F.shot(T('d1'), E('d1') + 0.02, (t, k) => {
    roof(t, { sun: [0.16, 0.050, -1], at: V(0.6, 1.5, -5.5), size: 0.7 }); sits(t, { look: V(0.62, 1.62, -5.62), face: { love: 1 } }, { want: V(0.58, 1.44, -5.62), up: V(0.10, 1, 0.02), face: V(0.12, 0, 1), glow: 1, voice: herVoice(t), n: [-0.9, 0, 0.5] }); feather.light(F, 3, 0.75, { off: V(0, -0.06, 0.08) }); const h = feather.heart;
    F.cam(t, [h.x + lerp(0.10, 0.03, k), h.y - 0.05, h.z + lerp(0.56, 0.50, smooth(k))], [h.x + 0.002, h.y - 0.036, h.z], { fov: 29, hand: 0.003, focus: h }); return { exposure: 1.04, bloom: 0.55, dof: 0.55, vig: 0.45, sat: 1.08 };
  });
  // 7  one lentil
  F.shot(E('d1') + 0.02, T('d2'), (t, k, age) => {
    F.sky({ hour: 19.5, clouds: 0.3 }); F.fog({ density: 0.001 }); const o = V(0, 0.77, 0), push = ss(0.30, 0.62, age), x = -0.002 + 0.013 * push, z = 0.001 - 0.007 * push; F.focus(o, 0.6); F.on(table); table.root.position.set(0.10, o.y - 0.011, 0.02); table.root.rotation.y = 2.2; bowl.at(t, { x, z, ripple: 0.25 + 0.75 * push * (1 - 0.4 * k), turn: 2 * push }); bowl.root.position.copy(o);
    scoop.at(V(x - 0.027 - 0.020 * (1 - ss(0.05, 0.34, age)), o.y + 0.0500, z + 0.012), V(-0.55, 0.30, 0.80)); F.lamp(0, V(0.35, 1.7, -0.45), 1.1, '#ffc27a', 4); F.lamp(1, V(-0.6, 1.5, 0.4), 0.35, '#9db4ff', 4); F.cam(t, [0.004, o.y + lerp(0.40, 0.365, smooth(k)), 0.045], [0.002, o.y, 0.024], { fov: 34, hand: 0.002, focus: o.clone().add(V(0, 0.037, 0)) }); return { exposure: 1.1, bloom: 0.45, dof: 0.2, vig: 0.5 };
  });
  // 8  a ceremony for a lentil
  F.shot(T('d2'), T('m1'), (t, k, age) => {
    roof(t, { sun: [0.3, 0.06, -1], light: [0.25, 0.30, -0.92], fairy: 0.6, hang: [2, 4], at: V(0.3, 1.5, -5.4), size: 1.2 }); seat.at(V(WALL.x, TOP, WALL.z), 0.05); const bow = ss(0.16, 0.60, age), q = Math.sin(age * 21) * pulse(age, 0.62, 1.42, 0.15), v = herVoice(t);
    const o = { ...xyz(WALL), yaw: PI, floor: WALL.y, pose: 'dkCross', wind: 0.3, look: V(WALL.x, lerp(1.72, 1.40, bow), -5.84), lookK: 0.8, nod: 0.30 * bow, lean: [0.20 * bow + 0.006 * q, 0, 0], shoulders: 0.05 * Math.abs(q), face: [{ soft: 0.8 }, { calm: 0.85, MTH_Fun: 0.35, blush: 0.3 }, bow], hands: { left: { to: V(WALL.x - 0.03, 1.425 - 0.03 * bow, -5.625), f: V(0.12, 0.10, -1), n: V(0.10, 1, 0.05), p: V(-1, -1, 0), c: [0.14, 0.22, 0.22, 0.26, 0.32] } } };
    const p = grip(prince, t, o, 'right', V(WALL.x + 0.01, 1.555 - 0.03 * bow, -5.735), { f: [-0.30, 0.90, -0.25], n: [-1, -0.1, 0.1], p: [1, -1, 0], c: PINCH }); feather.at(t, { p, up: V(0, 1, -0.10), face: V(1, 0, 0.25), glow: 1, voice: v, size: 1.12 }); feather.light(F, 3, 1.2, { off: V(0.04, 0, 0.06) }); hisFace({ key: 0.9, rim: 1.7 });
    F.cam(t, [1.80, 1.58, -5.57], [0.28, 1.545, -5.595], { fov: 36, hand: 0.005, focus: prince.head() }); return { exposure: 1.06, bloom: 0.85, dof: 0.26, vig: 0.42 };
  });

  // ---- the canteen ----------------------------------------------------------------------------------------------------------------------
  const campusOf = lazy(() => F.own(campus(F))), TABLE = V(5.5, 0.7695, -4.0), FRONT = V(0.675, 0, -0.738), RIGHT = V(0.738, 0, 0.675), by = (d, r, y = 0) => TABLE.clone().setY(0).addScaledVector(FRONT, d).addScaledVector(RIGHT, r).setY(y), HE = by(0.67, -0.32), SHE = by(0.63, 0.34), DESK = TABLE.y + 0.0115;
  const noon = (t) => { campusOf().at(t, { hour: 13, sky: { sun: [0.30, 0.86, 0.35], clouds: 0.35 }, air: { density: 0.006, rays: 0.4 } }); F.lamp(0, V(7.4, 2.4, -5.4), 1.6, '#ffb765', 6); F.lamp(1); F.focus(by(0.5, 0, 0.9), 1.9); F.on(table); table.root.position.copy(TABLE); table.root.rotation.y = 0.4; };
  const eats = (t, o = {}) => prince.at(t, { ...xyz(HE), yaw: -0.52, pose: 'sit', seat: 0.46, wind: 0.1, ...o }), rep = (t, o = {}) => { meera.at(t, { ...xyz(SHE), yaw: -1.10, pose: 'sit', seat: 0.46, wind: 0.1, ...o }); things.at(); }, tucked = (t, o = {}) => chest.at(feather, t, { glow: 0, size: 0.92, ...o });
  const paperAt = (d, r, turn) => { page.root.position.copy(by(d, r, DESK + 0.024)); page.root.rotation.set(0, turn, 0); };
  // 9  "So you are dating a feather."
  F.shot(T('m1'), T('a2'), (t, k, age) => {
    noon(t); paperAt(0.20, 0.30, 2.55); page.at(0, 0); const chew = ss(0.0, 0.25, age), at = by(0.26, 0.135, DESK + 0.20);
    eats(t, { look: meera.head(), lookK: 0.85, face: { worried: 0.35, BRW_Surprised: 0.25 }, hands: { left: { to: by(0.30, -0.28, DESK + 0.05), f: V(0.1, -0.1, 1), n: V(0, -1, 0), c: CURLS.rest }, right: { to: by(0.32, -0.52, DESK + 0.05), f: V(0.1, -0.1, 1), n: V(0, -1, 0), c: CURLS.rest } } }); tucked(t);
    rep(t, { look: chest.spot.clone().add(V(0, 0.06, 0)), lean: [0.05, -0.08, 0], tilt: 0.12, say: say('meera', t), face: { smirk: 0.35, BRW_Surprised: 0.4 * chew, soft: 0.3 }, hands: { right: { to: at, f: V(-0.1, 1, 0.15), n: V(-0.7, 0.1, 0.5), p: V(0.1, -1, 0.1), c: [0.45, 0.6, 0.6, 0.7, 0.8] }, left: { to: by(0.24, 0.42, DESK + 0.035), f: V(-0.9, 0, -0.2), n: V(0, -1, 0), c: CURLS.rest } } }); meera.hold(snack, 'right', [0, 0.045, 0.012], [0.4, 0.5, 0]);
    F.rimFor(meera.head(), { k: 1.0 }); F.rimFor(prince.head(), { k: 0.8 }); const c = by(lerp(-1.62, -1.52, smooth(k)), 0.0, 1.38); F.cam(t, c, by(0.62, 0.015, 1.075), { fov: 43, hand: 0.008, focus: meera.head() }); return { exposure: 1.04, bloom: 0.5, dof: 0.16 };
  });
  // 10  the feather must not hear this
  F.shot(T('a2'), T('m2'), (t, k, age) => {
    noon(t); const over = ss(0.02, 0.32, age), o = { look: by(0.50, 0.40, 1.24), lookK: 0.9, say: say('prince', t), face: { determined: 0.35, worried: 0.3, blush: 0.5 }, lean: [0.04, 0.10, 0], tilt: 0.05 }; eats(t, { ...o, quick: true }); tucked(t); const s = chest.spot.clone().add(V(0.0, -0.005, 0.0)), d = V(Math.sin(-0.52), 0, Math.cos(-0.52)), r = V(d.z, 0, -d.x);
    eats(t, { ...o, hands: { left: { to: s.clone().addScaledVector(r, 0.110).addScaledVector(d, lerp(0.16, 0.052, over)).add(V(0, lerp(-0.16, -0.03, over), 0)), f: r.clone().multiplyScalar(-1).add(V(0, 0.30, 0)), n: d.clone().multiplyScalar(-1), p: V(0.8, -1, 0.2), c: [0.15, 0.20, 0.18, 0.20, 0.26] }, right: { to: by(0.32, -0.52, DESK + 0.05), f: V(0.1, -0.1, 1), n: V(0, -1, 0), c: CURLS.rest } } }); tucked(t, { dip: 0.3 * over }); const h = prince.head(); F.rimFor(h, { k: 1.05 });
    around(t, h, lerp(1.12, 1.04, smooth(k)), -0.40, -0.03, { fov: 34, shift: V(0.005, -0.128, 0), hand: 0.006 }); return { exposure: 1.06, bloom: 0.5, dof: 0.3 };
  });
  // 11  P, P, P, P
  const c12 = Q('m2', 0.459);
  F.shot(T('m2'), c12, (t, k, age) => {
    noon(t); paperAt(0.28, 0.16, 2.45); const n = lerp(0.34, 1, clamp(age / 1.25)) * 16, i = Math.max(0, Math.min(9, n - 6.2)), u = P.LEDGER.first + P.LEDGER.step * i; page.at(n / 16, 1); const tip = page.spot(u + 0.014, P.LEDGER.daksha + 0.030 * Math.sin(age * 34)).add(V(0, 0.002 + 0.005 * Math.abs(Math.sin(age * 17)), 0)), back = FRONT.clone().multiplyScalar(0.42).addScaledVector(RIGHT, 0.10).add(V(0, 0.80, 0)).normalize();
    grip(meera, t, { ...xyz(SHE), yaw: -1.10, pose: 'sit', seat: 0.46, wind: 0.1, look: tip, lookK: 0.6, lean: [0.06, -0.05, 0], face: { smirk: 0.5 } }, 'right', tip.clone().addScaledVector(back, 0.036), { f: [-0.80, -0.32, 0.28], n: [0.15, -1, 0.30], p: [0.2, -1, 0.1], c: CURLS.pen }); things.at(); blue.root.visible = true; blue.root.position.copy(tip); blue.root.quaternion.setFromUnitVectors(UP, back);
    const e = smooth(clamp((age - 0.05) / 1.3)), l = page.spot(lerp(0.43, 0.50, e), 0.66); F.focus(l, 0.6); F.cam(t, l.clone().addScaledVector(FRONT, 0.17).add(V(0, lerp(0.76, 0.71, e), 0)), l, { fov: 48, hand: 0.003, focus: page.spot(0.6, P.LEDGER.daksha) }); return { exposure: 0.98, bloom: 0.35, dof: 0.12 };
  });
  // 12  wet ink
  F.shot(c12, T('n4'), (t, k, age) => {
    noon(t); paperAt(0.28, 0.16, 2.45); page.at(1, 1); const blow = ss(0.75, 1.0, age) * (1 - ss(1.75, 1.95, age)), proud = ss(1.75, 2.0, age), up = ss(0.95, 1.30, age), spot = page.spot(0.62, 0.8);
    rep(t, { look: lerp(0, 1, proud) > 0.5 ? prince.head() : spot, lookK: 0.7, lean: [0.24 - 0.12 * proud, -0.10, 0], say: say('meera', t), face: [{ happy: 0.5, soft: 0.3 }, blow > 0.3 ? { MTH_U: 0.75, happy: 0.35, BRW_Joy: 0.4 } : { smirk: 0.5, happy: 0.55 }, Math.max(blow, proud)], hands: { left: { to: by(0.40, 0.05, DESK + 0.06), f: V(-0.6, 0, 0.4), n: V(0, -1, 0), c: CURLS.rest }, right: { to: by(0.24, 0.42, DESK + 0.075), f: V(-0.8, -0.1, 0.2), n: V(0, -1, 0), c: CURLS.rest } } });
    eats(t, { look: up > 0.02 ? spot.clone().lerp(V(HE.x - 0.3, 3.4, HE.z + 1.4), up) : spot, lookK: 0.85, lean: [0.12 * (1 - up), 0.12, 0], face: [{ worried: 0.6 }, { tired: 0.7, MTH_Down: 0.3 }, up] }); tucked(t); F.rimFor(meera.head(), { k: 1.0 }); F.rimFor(prince.head(), { k: 0.95 });
    F.cam(t, by(-0.55, 1.0, 1.13), by(0.66, lerp(0.01, -0.01, smooth(k)), 1.075), { fov: 41, hand: 0.006, focus: meera.head().lerp(prince.head(), 0.7 * ss(0.95, 1.2, age)) }); return { exposure: 1.04, bloom: 0.5, dof: 0.10 };
  });

  // ---- ten evenings --------------------------------------------------------------------------------------------------------------------
  const MARK = V(-2.796, 1.50, -3.86), c14 = Q('n4', 0.579) - 0.1;
  // 13  one line for every evening
  F.shot(T('n4'), c14, (t, k, age) => {
    roof(t, { hour: 18.15, sun: [0.3, 0.1, -1], light: [0.62, 0.30, -0.78], at: MARK, size: 1.0 }); lines.root.position.copy(MARK); lines.root.rotation.set(0, HALF, 0); const n = 9 + ss(0.55, 1.15, age); lines.at(n); const tip = lines.tip(Math.max(9.001, Math.min(n, 9.999))).add(V(0.0015 + 0.02 * (1 - ss(0.35, 0.55, age)) + 0.02 * ss(1.2, 1.5, age), 0.012 * (1 - ss(0.35, 0.55, age)), 0)), back = V(0.80, 0.10, -0.62).normalize();
    grip(prince, t, { x: -2.42, z: -4.42, yaw: -0.10, pose: 'idle', look: tip, lookK: 0.7, lean: [0.10, -0.10, 0], wind: 0.3, face: { soft: 0.9, love: 0.35 } }, 'right', tip.clone().addScaledVector(back, 0.040), { f: [-0.30, 0.10, 1], n: [-0.72, -0.62, 0.1], p: [0.5, -1, -0.2], c: CURLS.pen }); pencil.at(tip, back); hisFace({ key: 0.7, rim: 1.4 });
    const z = lerp(-4.02, -4.09, smooth(k)); F.cam(t, [lerp(-0.70, -0.82, smooth(k)), 1.50, z + 0.10], [-2.60, 1.42, z - 0.02], { fov: 42, hand: 0.004, focus: lines.tip(9.5) }); return { exposure: 1.06, bloom: 0.6, dof: 0.18, vig: 0.42 };
  });
  // 14  a second cushion
  F.shot(c14, T('n5'), (t, k, age) => {
    roof(t, { hour: 18.38, sun: [-0.016, 0.066, -1], light: [0.05, 0.25, -1], hang: [0, 1, 4], fairy: 0.25, sky: { clouds: 0.6 }, at: V(0.3, 1, -4.5), size: 3 }); S.lights.hemi.intensity *= 0.45; S.lights.fill.intensity *= 0.4; const a = V(-0.06, TOP, -5.38), b = V(0.62, TOP, -5.38); seat.at(a, 0.05); seat2.at(b, -0.08);
    prince.at(t, { x: a.x, y: a.y + 0.055, z: a.z, yaw: PI - 0.10, floor: a.y + 0.055, pose: 'dkCross', wind: 0.4, turn: -0.30 * ss(0.5, 1.1, age), nod: 0.10 * ss(0.5, 1.1, age), face: { love: 1 } }); feather.at(t, { p: b.clone().add(V(0.0, 0.084, 0)), up: V(-0.12, 1, 0), face: V(0.2, 0, 1), glow: 0.75, voice: 0.12 * babble(t), size: 1.7, ring: 0 }); feather.light(F, 3, 1.0, { reach: 1 });
    birds.at(t, { p: V(-11 + age * 2.2, 13.5, -52), size: 1.15 }); F.cam(t, [0.28, 1.12, 0.55], [0.28, 1.60, -5.4], { fov: 33, hand: 0.004, focus: V(0.3, 1.4, -5.4) }); return { exposure: 0.92, bloom: 0.95, dof: 0.05, vig: 0.5, sat: 1.15 };
  });

  // ---- the room --------------------------------------------------------------------------------------------------------------------------
  const roomOf = lazy(() => { const r = F.own(room(F)); clearRoom(r); clearBed(r); r.door = F.own(door()); r.M = fabrics(); r.pil = F.own(pillow(r.M.cream)); r.bed = [F.own(lay(() => 0.012, { edge: -0.98, end: 0.39, mat: r.M.blue, lift: 0.006, drop: 0.30, seed: 3 })), F.own(lay(() => 0.012, { edge: -0.98, end: -0.86, nv: 14, mat: r.M.cream, lift: 0.014, drop: 0.29, seed: 3 })), F.own(lay(() => 0.012, { edge: -0.83, end: 0.37, mat: r.M.quilt, lift: 0.026, drop: 0.17, seed: 5 }))]; r.wall = F.own(wallClock()); fewShadows(r.root, 7); r.front = r.root.children.filter((o) => { if (!o.visible) return false; let z = -9; o.traverse((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); z = Math.max(z, m.isInstancedMesh ? 9 : m.geometry.boundingBox.max.z + m.position.z + (m === o ? 0 : o.position.z)); }); return z < -1.2; }); return r; }); // front: what stands at the window, not needed when the picture looks at the door
  const home = (t, { open = 0, land = true, hour = 18.15, min = 11, sec = 0, sun = [0.03, 0.06, -1], light = [0.10, 0.34, -1], sky = {}, back = false, ...o } = {}) => {
    const r = roomOf(); r.front.forEach((m) => { m.visible = !back; }); r.at(t, { hour, lamp: 0, fairy: 0.25, rain: 0, fan: 0.7, nest: false, wind: 0.3, ...o, sky: { sun, light, clouds: 0.35, ...sky } }); r.door.at(open, { lit: land }); F.on(...r.bed, r.pil); r.wall.at(18 + min / 60, sec); r.wall.root.position.set(0.75, 2.345, 1.632); r.wall.root.rotation.set(0, PI, 0); clock.at(18 + min / 60, sec); clock.root.position.set(0.262, 0.779, -1.335); clock.root.rotation.set(0, -0.32, 0); return r;
  };
  const LIE = V(0.045, 0.797, -1.125), lies = (t, o = {}) => feather.at(t, { p: LIE, up: V(0.42, 0.03, -0.90), face: V(0.02, 1, 0.03), glow: 0, air: 0.15, sparks: 0, ...o }), opened = () => { book.at({ open: 'letter', next: 'a' }); book.root.position.copy(BOOK); book.root.rotation.set(0, 0, 0); };
  const doorLight = (c = '#ffdca0', k = 2.6, power = 1.2) => { S.lights.sun.color.set(c); S.lights.sun.intensity = k; S.P.light.set(c); S.P.power = power; };
  const c16 = Q('n5', 0.555), c17 = E('n5') + 0.10;
  // 15  eleven past six; the feather sleeps
  F.shot(T('n5'), c16, (t, k, age) => {
    home(t, { sec: (age + 12) / 60, light: [0.42, 0.36, -1] }); opened(); lies(t); const c = V(0.15, 0.835, -1.20); F.focus(c, 0.8); F.cam(t, [lerp(0.09, 0.11, k), lerp(1.17, 1.12, smooth(k)), lerp(-0.58, -0.68, smooth(k))], [0.172, 0.835, -1.23], { fov: 43, hand: 0.004, focus: c }); return { exposure: 1.10, bloom: 0.6, dof: 0.24, vig: 0.42 };
  });
  // 16  two feet in the light under the door
  F.shot(c16, c17, (t, k, age) => {
    home(t, { back: true, sec: 0.4, light: [-0.2, 0.55, -1], land: false, fairy: 0.1 }); S.lights.sun.intensity *= 0.55; S.lights.hemi.intensity *= 0.55; under.root.position.set(0.75, 0, 1.65); under.at(t, 1, 1); const go = clamp(age / 0.95), stop = 1 - (1 - go) ** 1.6; prince.at(t, { x: 0.235, z: lerp(0.22, 0.56, stop), yaw: 0.16, walk: 0.34 * (1 - ss(0.75, 1.0, go)), dist: 0.28 * stop, look: V(0.75, 1.0, 1.6), wind: 0, face: 'worried' });
    F.lamp(2, V(0.75, 0.14, 1.40), 0.8, '#ffc070', 2.4); F.lamp(3); F.lamp(0, V(-0.5, 0.9, -0.2), 0.30, '#8fa6ff', 2.2); F.cam(t, [0.41, 0.31, lerp(-0.62, -0.50, smooth(k))], [lerp(0.50, 0.52, smooth(k)), 0.15, 1.65], { fov: 47, hand: 0.005, focus: V(0.7, 0.05, 1.6) }); return { exposure: 1.12, bloom: 0.9, dof: 0.12, vig: 0.5 };
  });
  // 17  she
  const AT = V(0.75, 0, 1.98), glowKey = { color: '#ffe6c4', rimColor: '#ffe2a4' };
  F.shot(c17, T('n6'), (t, k, age) => {
    const o = outCubic(clamp((age - 0.02) / 0.42)); home(t, { back: true, open: 1.50 * o, light: [0.10, 0.50, 2.4], hour: 18.2, wind: 1.6 }); doorLight('#ffdf9e', 3.2 * o, 1.6 * o); S.lights.hemi.intensity *= 0.55; S.lights.fill.intensity *= 0.5; const burst = 1 + 0.9 * Math.exp(-Math.max(0, age - 0.30) * 2.6); glory.put(V(0.75, 1.40, 2.60), 3.0 * (0.8 + 0.2 * o), 0.50 * o * burst); crown.put(V(0.75, 1.50, 2.40), 1.5, 0.42 * o * burst); under.root.position.set(0.75, 0, 1.65); under.at(t, 1 - ss(0.0, 0.25, o), 1); gust.visible = true; gust.at(t); gust.u.uK.value = o;
    copy.at(t, { ...xyz(AT), yaw: PI, look: V(0.10, 0.9, -1.1), lookK: 0.55, say: say('zyn', t), face: P.lateSmile(t, E('z1'), 0.8, 0.15), stars: 0.42, sleeve: [1, 0.5] }); copy.shine(t, 0.7 * o, { lamp: 0 }); prince.at(t, { x: 0.20, z: 0.20, yaw: 0.30, pose: 'stand', look: copy.head(), wind: [0.1, 0.05, -1.1], face: 'awe', lean: [-0.05 * o, 0, 0] });
    F.lamp(0); F.rimFor(copy.head(), { k: 0.8 * o, key: 0.75, face: 0.8, rim: 2.2, ...glowKey }); F.cam(t, [0.47, 1.42, lerp(-0.92, -0.76, smooth(k))], [0.665, 1.20, 1.98], { fov: 42, hand: 0.006, focus: copy.head() }); return { exposure: 1.02, bloom: 0.7 + 0.8 * Math.exp(-Math.max(0, age - 0.38) * 3.0) * o, dof: 0.12, vig: 0.4, flash: 0.12 * pulse(age, 0.14, 0.60, 0.20) };
  });
  // 18  her eyes, her mouth, her wrist
  const c19 = E('n6') - 1.55, WRIST = V(0.665, 1.205, 1.735);
  F.shot(T('n6'), c19, (t, k, age) => {
    home(t, { back: true, open: 1.50, light: [0.10, 0.50, 2.4], hour: 18.2, wind: 1 }); doorLight('#ffdf9e', 2.6, 1.2); S.lights.hemi.intensity *= 0.6; S.lights.fill.intensity *= 0.6; gust.visible = true; gust.at(t); gust.u.uK.value = 0.6; copy.at(t, { ...xyz(AT), yaw: PI, look: V(0.30, 1.35, -0.6), lookK: 0.7, blink: 0, face: P.lateSmile(t, T('n6'), 0.9, 0.62), stars: 0.55, sleeve: [1, 0.22], hands: { right: { to: WRIST, f: V(-0.62, 0.72, -0.05), n: V(0.05, 0.1, 1), p: V(0.4, -1, -0.1), c: [0.12, 0.18, 0.2, 0.24, 0.3] } } }); copy.shine(t, 0.5, { lamp: 0, sparks: 0.4 });
    const h = copy.head(), lips = copy.onFace(0, -0.075, 0.03), wrist = copy.part('handR').add(V(-0.004, 0.014, -0.02)), a = smooth(clamp((age - 0.62) / 0.42)), b = smooth(clamp((age - 1.34) / 0.75)), at = h.clone().lerp(lips, a).lerp(wrist, b), d = lerp(lerp(0.42, 0.42, a), 0.47, b); F.focus(at, 0.7); F.lamp(0, V(0.30, 1.62, 1.35), 0.22, '#ffd9a0', 1.4); F.rimFor(h, { k: 0.55, key: 0.55, face: 0.5, rim: 2.2, ...glowKey }); F.rimFor(wrist, { k: 0.3 * b, key: 0.6, rim: 1.2, ...glowKey, reach: 1.2 });
    F.cam(t, [at.x - 0.05 + 0.03 * b, at.y + 0.01 - 0.02 * b, at.z - d], [at.x, at.y - 0.012, at.z], { fov: 27, hand: 0.002, focus: at }); return { exposure: 0.98, bloom: 0.6, dof: lerp(0.35, 0.5, b), vig: 0.45 };
  });
  // 19  he forgets how to stand
  F.shot(c19, T('z2'), (t, k, age) => {
    home(t, { open: 1.30, light: [0.16, 0.30, -1], hour: 18.2, sun: [-0.04, 0.10, -1] }); const melt = ss(0.25, 0.85, age), q = Math.sin(age * 15) * pulse(age, 0.75, 1.75, 0.25), o = { x: 0.60, z: 0.36, yaw: 0.10, pose: 'stand', look: V(0.72, 1.60, 1.6), lookK: 0.8, wind: 0.2, lean: [0.03 + 0.05 * melt + 0.008 * q, 0, 0.09 * melt], tilt: -0.05 * melt, nod: -0.05 * melt + 0.015 * q, face: [{ BRW_Surprised: 0.75, EYE_Surprised: 0.35, wet: 0.5, spark: 1.4 }, { BRW_Sorrow: 0.85, MTH_Fun: 0.95, EYE_Joy: 0.22, blush: 0.6, wet: 1, spark: 1.5 }, melt], tears: 0.55 * ss(0.8, 1.4, age), hands: { left: { to: V(1.035, 1.36 - 0.04 * melt, 0.86), f: V(0.10, 1, -0.18), n: V(1, 0, 0.12), p: V(0.4, -1, -0.5), c: [0.10, 0.18, 0.18, 0.22, 0.28] } } };
    prince.at(t, o); const h = prince.head(); F.lamp(0, V(0.7, 1.7, 1.5), 0.55, '#ffdca4', 2.4); F.focus(h, 1.0); hisFace({ key: 1.05, face: 0.8, rim: 1.9, color: '#ffe2b6' }); F.cam(t, [0.70, 1.50, lerp(1.46, 1.40, smooth(k))], [0.625, h.y - 0.085, 0.36], { fov: 38, hand: 0.006, focus: h }); return { exposure: 1.04, bloom: 0.7, dof: 0.30, vig: 0.4 };
  });
  // ---- they stand before the window: he left, she right -----------------------------------------------------------------------------------
  const LEFT = V(-0.40, 0, -0.42), HERS = V(0.50, 0, -0.42), GIVE = V(0.165, 1.150, -0.45), THERE = V(0.085, 1.185, -0.44);
  const offers = (t, o = {}, out = 1, dy = 0) => { const w = V(lerp(0.44, 0.272, out), lerp(0.88, 1.105, out) + dy, lerp(-0.60, -0.47, out)); copy.at(t, { ...xyz(HERS), yaw: -HALF, stars: 0.4, sleeve: [1, 0.35], face: { MTH_Fun: 0.15 }, ...o, hands: { right: { to: w, f: V(-1, 0.06, 0.10), n: V(0, 1, 0), p: V(0.2, -1, -0.4), c: PALM, k: ss(0, 0.12, out) }, ...(o.hands || {}) } }); };
  const gives = (t, o = {}, want = THERE, fe = {}) => { const p = grip(prince, t, { ...xyz(LEFT), yaw: HALF, pose: 'stand', wind: 0.1, face: { love: 1 }, look: copy.head(), ...o }, 'right', want, { f: [1, 0.10, 0.05], n: [0.05, -0.35, -1], p: [-0.2, -1, 0.5], c: PINCH }); feather.at(t, { p, up: V(0.30, 1, 0.0), face: V(-0.1, 0, 1), glow: 0, air: 0.25, sparks: 0, ...fe }); return p; };
  // 20  "Give it to me."
  F.shot(T('z2'), T('n7'), (t, k, age) => {
    home(t, { min: 16, sec: (age + 20) / 60, light: [-0.30, 0.30, -1], hour: 18.3, sun: [0.05, 0.05, -1], open: 0.0, land: false }); opened(); lies(t); const g = T('z2'), out = ss(Q('z2', 0.60) - g - 0.25, Q('z2', 0.60) - g + 0.45, age); offers(t, { look: LIE, lookK: 0.95, say: say('zyn', t), blink: 0, face: P.lateSmile(t, E('z2'), 0.9, -0.1) }, out, 0.07);
    F.lamp(0, V(0.0, 1.55, -1.35), 0.35, '#ffb066', 2.2); F.lamp(3, V(1.0, 2.2, 0.5), 0.30, '#ff9a70', 4); F.rimFor(copy.head(), { k: 0.8, key: 0.8, face: 0.7, rim: 1.7, color: '#ffcf96', rimColor: '#ffb060' });
    const s = smooth(k); F.cam(t, [lerp(-0.06, 0.02, s), 1.34, lerp(-1.50, -1.44, s)], [lerp(0.375, 0.39, s), 1.29, -0.42], { fov: 51, hand: 0.005, focus: copy.head() }); return { exposure: 1.06, bloom: 0.65, dof: 0.16, vig: 0.45 };
  });
  // 21  two fingers of space, one finger
  const TW = (t) => clamp((t - T('n7')) / (T('n8') - T('n7')));
  F.shot(T('n7'), T('n8'), (t, k) => {
    home(t, { min: 19, sec: 0.5, light: [0.1, 0.30, -1], hour: 18.38, sun: [0.012, 0.075, -1], open: 0, land: false }); const go = 1 - (1 - smooth(clamp(TW(t) * 1.12))) ** 1.25; offers(t, { look: GIVE, lookK: 1 }); gives(t, {}, V(-0.09, 1.150, -0.44).lerp(THERE, go)); const c = V(0.13, 1.175, -0.44); F.focus(c, 0.8); F.rimFor(c, { k: 0.55, key: 0.8, face: 0.5, rim: 1.8, color: '#ffc890', rimColor: '#ffa850', reach: 1.6 });
    F.cam(t, [0.11, lerp(1.215, 1.20, k), lerp(0.60, 0.42, smooth(k))], [0.10, 1.150, -0.44], { fov: 31, hand: 0.003, focus: c }); return { exposure: 1.05, bloom: 0.75, dof: 0.38, vig: 0.45 };
  });
  // 22  the sun goes
  const c23 = Q('n8', 0.481) - 0.11;
  F.shot(T('n8'), c23, (t, k) => {
    const s = smooth(k); home(t, { min: 20, sec: 0, hour: lerp(18.42, 18.95, s), sun: [0.060, lerp(0.072, 0.004, s), -1], light: [0.05, 0.22, -1], sky: { clouds: 0.4 }, open: 0, land: false, fairy: 0 }); S.lights.sun.color.lerp(new THREE.Color('#ff3c20'), 0.55 * s); S.lights.hemi.intensity *= lerp(0.7, 0.45, s); S.lights.fill.intensity *= 0.4; F.lamp(1); F.lamp(3); offers(t, { look: GIVE }); gives(t); F.focus(V(0, 1.1, -0.5), 1.6);
    F.cam(t, [0.075, 1.40, 1.42], [0.075, 1.36, -1.5], { fov: 50, hand: 0.003, focus: V(0.05, 1.3, -0.42) }); return { exposure: lerp(1.0, 0.82, s), bloom: 0.95, dof: 0.05, vig: 0.5, sat: 1.12, tint: s > 0.3 ? '#ffd8cc' : '#ffe8d8' };
  });
  const dusk = (t, o = {}) => { home(t, { min: 20, sec: 0.1, hour: 19.25, sun: [0.1, -0.1, -1], light: [0.2, 0.5, -1], open: 0, land: false, fairy: 0, sky: { clouds: 0.5 }, ...o }); S.lights.sun.intensity *= 0.45; S.lights.hemi.intensity *= 0.30; S.lights.fill.intensity *= 0.28; F.lamp(0); F.lamp(1); F.lamp(2); F.lamp(3); F.scene.environmentIntensity *= 0.5; };
  const c24 = c23 + 1.85, c25 = Q('d3', 0.215);
  // 23  it calls
  F.shot(c23, c24, (t, k, age) => {
    dusk(t); const on = ss(0.16, 0.26, age) * (1 - 0.35 * pulse(age, 0.30, 0.42, 0.05)), v = on * (0.45 + 0.5 * babble(t)); offers(t, { look: GIVE, blink: 0 }); gives(t, {}, THERE, { glow: 1.1 * on, voice: v, sparks: 1 }); feather.light(F, 3, 1.7, { off: V(0, 0.02, -0.10), reach: 1.5 }); const c = feather.heart.clone().lerp(GIVE, 0.4), snap = 1 - ss(0.10, 0.26, age); F.focus(c, 0.8);
    F.cam(t, [0.27, 1.33, lerp(-1.16, -1.10, k)], [0.125, 1.165, -0.44], { fov: 34, hand: 0.003, focus: lerp(0.70, 0.40, snap) }); return { exposure: 1.10, bloom: 0.65 + 0.6 * pulse(age, 0.16, 0.6, 0.12), dof: 0.45, vig: 0.5 };
  });
  // 24  the smile is still there
  F.shot(c24, c25, (t, k, age) => {
    dusk(t); const v = Math.max(herVoice(t), 0.22 * babble(t)), down = ss(0.42, 0.62, age); gives(t, { look: V(0.62, 1.58, -0.42).lerp(V(-0.09, 1.46, -0.37), down), lookK: lerp(0.9, 0.62, down), face: { soft: 0.75, BRW_Surprised: 0.35 * down, spark: 1.3 }, blink: pulse(age, 0.40, 0.60, 0.08), wind: 0 }, V(-0.120, 1.355, -0.365), { glow: 1.1, voice: v, up: V(0.10, 1, -0.04), face: V(0.9, 0, 0.42) }); feather.light(F, 3, 1.0, { off: V(0.02, 0.02, 0.03), reach: 1.2, color: '#9dffa0' }); const h = prince.head(); F.focus(h, 0.8); F.rimFor(h, { k: 0.60, key: 0.55, face: 0.5, rim: 1.9, color: '#c6d4ff', rimColor: '#86acff' });
    around(t, h, lerp(0.96, 0.89, smooth(k)), HALF - 0.42, -0.07, { fov: 34, shift: V(0.035, -0.065, -0.030), hand: 0.003, focus: h.clone().lerp(feather.heart, 0.35) }); return { exposure: 1.10, bloom: 0.75, dof: 0.24, vig: 0.52, tint: '#e6ecff' };
  });
  // 25  who is breathing next to you
  const HIM = V(0.03, 0, -0.46), NEXT = V(-0.170, 0, -0.10);
  F.shot(c25, Math.max(tail, ctx.script.duration) + 1, (t, k, age) => {
    const last = E('d3'), out = 1 - smooth(clamp((t - last - 1.10) / 0.45)), know = ss(last - 1.0, last - 0.2, t), her = ss(last + 0.10, last + 0.75, t), v = herVoice(t); dusk(t);
    copy.at(t, { ...xyz(NEXT), yaw: PI - 0.12, look: V(0.06, 1.45, -0.80), lookK: 0.55, tilt: lerp(0, 0.30, ss(last + 0.25, last + 1.0, t)), blink: 0, breath: pulse(t, last + 0.5, last + 1.7, 0.5), face: { MTH_Fun: 0.55 * ss(last + 0.55, last + 1.0, t), BRW_Fun: 0.15 }, spark: 1.6, stars: 0.35 * (1 - 0.6 * (1 - out)), aura: 0.35 });
    const p = grip(prince, t, { ...xyz(HIM), yaw: PI, pose: 'stand', look: V(0.05, 1.36, -0.84), lookK: lerp(0.62, 0.30, know), wind: 0, gaze: [0.34 * ss(last + 0.55, last + 0.72, t), 0], face: [{ soft: 0.7 }, { worried: 0.75, BRW_Surprised: 0.40, MTH_Fun: 0.30, EYE_Surprised: 0.35, small: 0.75, spark: 0.9 }, know], blink: 0 }, 'right', V(0.062, 1.352, -0.80), { f: [0.3, 0.75, -0.55], n: [0.9, 0.1, 0.2], p: [-1, -1, 0], c: PINCH });
    feather.at(t, { p, up: V(0.0, 1, 0.04), face: V(0, 0, -1), glow: 1.15 * out, voice: v, size: 0.9, sparks: out }); feather.light(F, 3, 1.1, { off: V(0.02, -0.02, 0.05), reach: 1.3, color: '#9dffa0' }); const h = prince.head(), g = copy.head(); F.focus(h, 0.9); F.rimFor(h, { k: 0.65, key: 0.55, face: 0.5, rim: 1.9, color: '#b8c8ff', rimColor: '#8fb4ff' }); F.rimFor(g, { k: lerp(0.30, 0.75, her), key: 0.7, face: 0.6, rim: 1.7, color: '#cfe0ff', rimColor: '#d8ecff' });
    const e = smooth(clamp(age / 3.6)); F.cam(t, [lerp(0.0, -0.04, e), 1.545, lerp(-1.44, -1.38, e)], [-0.045, h.y - 0.045, -0.46], { fov: 38, hand: 0.003, focus: h.clone().lerp(g, her) }); return { exposure: lerp(0.97, 1.10, out), bloom: 0.8, dof: 0.32, vig: 0.55, sat: lerp(0.88, 1.02, out), tint: '#e2eaff' };
  });

  // On the small pictures the cost of each one goes to the log
  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; const looking = new URLSearchParams(location.search).get('w') !== '1080';
  return { ...done, frame: (t) => { info.reset(); const look = done.frame(t); if (looking) setTimeout(() => console.error(`t ${t.toFixed(2)} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return look; } };
}
// at home and on the roof he carries no bag: the kit of his look is only the bag and its strap
function strip(p) { const kit = p.w.kitMat, g = p.root.children.find((o) => o.material === kit)?.geometry; for (const o of p.root.children.filter((q) => q.geometry === g)) p.root.remove(o); p.lines = p.lines.filter((q) => q.geometry !== g); }
