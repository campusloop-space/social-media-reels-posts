// Daksha, episode 8: The Wrong One Passed. Two voices say that they are the girl he loves. He has four minutes, and the real one fails the test.
// The room of episode 7, the same evening. Window at -z, door at +z. In the wide pictures he stands exactly in the middle of the window (x 0.12).
// Zyn looks at the feather and never at him, until the sentence "No. I am Zyn." From there on she looks at him (and into the lens).
import * as THREE from 'three';
import { V, lerp, clamp, ss, smooth, outCubic, outBack } from '/lib.js';
import { film } from '/cine/film.js';
import { room } from '/cine/places.js';
import { steam } from '/cine/places-kit.js';
import { person, CURLS } from '/cine/people.js';
import { clearRoom, door, dinner, STOOL, fewShadows, recolour } from '/reels/dk-102-do-not-laugh/props.js';
import { meeraThings } from '/reels/dk-103-present-sir/props.js';
import { wallClock, fabrics, lay, pillow, clearBed } from '/reels/dk-105-tell-him-yourself/props.js';
import { softLips, archive } from '/reels/dk-106-elbows/props.js';
import { zyn, livingFeather, pinchOf, voiceOf, cleanNails, tableClock, FEATHER_LIGHT } from '/reels/dk-107-four-minutes-at-sunset/props.js';
import * as P from './props.js';

const PI = Math.PI, HALF = PI / 2, WARM = '#ffdcae', AMBER = '#ffb25e', RED = '#ff4a22', COLD = '#cfe0ff', ICE = '#a8d4ff', PINCH = [0.50, 0.44, 0.54, 0.74, 0.86], WOUND = P.WOUND;
const pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t)), xyz = (p) => ({ x: p.x, y: p.y, z: p.z }), mixV = (a, b, k) => a.clone().lerp(b, k);
const lazy = (make) => { let o = null; return () => (o ??= make()); };
// a value that goes from key to key: [[time, value], ...]
const keys = (t, list) => { if (t <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (t < list[i][0]) return lerp(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))); return list.at(-1)[1]; };

export async function build(ctx) {
  const F = await film(ctx, { hour: 18.4 }), { T, end: E, part: Q } = F, S = F.film, tail = ctx.script.endAt ?? ctx.script.duration, say = (who, t) => F.saying(who, t);
  const prince = F.own(softLips(await person(F, 'prince'))), copy = F.own(P.withMask(await zyn(F))), meera = F.own(softLips(await person(F, 'meera'))); strip(prince); [prince, meera].forEach((w) => cleanNails(w));
  recolour(prince, 'vec3(0.035, 0.034, 0.045)', 'vec3(0.36, 0.35, 0.42)'); recolour(prince, 'vec3(0.42, 0.40, 0.40)', 'vec3(0.30, 0.29, 0.36)');
  const feather = F.own(P.bendable(livingFeather(F))), things = F.own(meeraThings(meera)), food = F.own(dinner()), clock = F.own(tableClock(wallClock)), red = F.own(P.redFingers()), paper = F.own(P.paperPile()), crack = F.own(P.skyCrack({ x: -4.2, w: 10, y0: 1.0, y1: 12.5 })), tear = F.own(P.oneTear(copy, { side: -1 })), wet = F.own(P.wetDrop());
  const mist = [0, 1].map((i) => F.own(steam(i ? 0.13 : 0.16, i ? 0.26 : 0.36, 1, '#ffe4bc'))); // thin steam from under the cover
  const hallOf = lazy(() => F.own(archive(F))), rowOf = lazy(() => F.own(P.tubes(F, { n: 14 }))), vialOf = lazy(() => F.own(P.tubes(F, { n: 1, scenes: ['laugh'], labels: false })));

  // ---- hands that really hold ----------------------------------------------------------------------------------------------------------
  const grip = (who, t, o, side, want, h, end = pinchOf) => { const put = (to) => ({ ...o, hands: { ...(o.hands || {}), [side]: { ...h, to } } }), to = want.clone().addScaledVector(V(...h.f).normalize(), -0.12); for (let i = 0; i < 3; i++) { who.at(t, { ...put(to), quick: true }); to.add(want.clone().sub(end(who, side))); } who.at(t, put(to)); return end(who, side); };
  const around = (t, p, d, a, h, { shift = V(), ...o } = {}) => F.cam(t, [p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d], p.clone().add(shift), { fov: 30, hand: 0.005, focus: p, ...o });
  const herVoice = (t) => voiceOf(say('daksha', t), t), babble = (t) => clamp(0.55 + 0.35 * Math.sin(t * 13) + 0.25 * Math.sin(t * 7.3 + 1));

  // ---- the room ------------------------------------------------------------------------------------------------------------------------
  const roomOf = lazy(() => { const r = F.own(room(F)); clearRoom(r); clearBed(r); r.door = F.own(door()); r.M = fabrics(); r.pil = F.own(pillow(r.M.cream)); r.bed = [F.own(lay(() => 0.012, { edge: -0.98, end: 0.39, mat: r.M.blue, lift: 0.006, drop: 0.30, seed: 3 })), F.own(lay(() => 0.012, { edge: -0.98, end: -0.86, nv: 14, mat: r.M.cream, lift: 0.014, drop: 0.29, seed: 3 })), F.own(lay(() => 0.012, { edge: -0.83, end: 0.37, mat: r.M.quilt, lift: 0.026, drop: 0.17, seed: 5 }))]; r.wall = F.own(wallClock()); fewShadows(r.root, 7); r.front = r.root.children.filter((o) => { if (!o.visible) return false; let z = -9; o.traverse((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); z = Math.max(z, m.isInstancedMesh ? 9 : m.geometry.boundingBox.max.z + m.position.z + (m === o ? 0 : o.position.z)); }); return z < -1.2; }); return r; }); // front: what stands at the window, not needed when the picture looks at the door
  const last = T('a2') + 0.5; // the last red light leaves the room
  // back: the picture looks at the door. bare: the bed is not in the picture. min: minutes past six
  const home = (t, { open = 0, land = false, hour = 18.4, min = 20, sec = 0, sun = [0.02, 0.06, -1], light = [0.05, 0.24, -1], sky = {}, back = false, bare = false, watch = true, ...o } = {}) => {
    const r = roomOf(); r.front.forEach((m) => { m.visible = !back; }); r.at(t, { hour, lamp: 0, fairy: 0.12, rain: 0, fan: 0.7, nest: false, wind: 0.3, ...o, sky: { sun, light, clouds: 0.4, ...sky } }); r.door.at(open, { lit: land }); if (!back) (r.door.root || r.door).visible = false; if (!bare) F.on(...r.bed, r.pil); if (back) { r.wall.at(18 + min / 60, sec); r.wall.root.position.set(0.75, 2.345, 1.632); r.wall.root.rotation.set(0, PI, 0); } if (watch && !back) { clock.at(18 + min / 60, sec); clock.root.position.set(0.262, 0.779, -1.335); clock.root.rotation.set(0, -0.32, 0); } return r;
  };
  // the evening: the sun sinks from the first picture to "You are not her." and the light gets redder
  const eve = (t, o = {}) => { const s = clamp(t / last); home(t, { min: 20 + Math.floor(4.4 * s), hour: lerp(18.42, 18.86, s), sun: [0.045, lerp(0.074, 0.010, s), -1], light: [0.05, 0.24, -1], ...o }); S.lights.sun.color.lerp(new THREE.Color(RED), 0.15 + 0.35 * s); S.lights.hemi.intensity *= lerp(0.80, 0.58, s); S.lights.fill.intensity *= lerp(0.6, 0.45, s); F.lamp(1); F.lamp(2); F.lamp(3); return s; };
  const dusk = (t, o = {}) => { home(t, { min: 25, sec: 0.1, hour: 19.25, sun: [0.1, -0.1, -1], light: [0.2, 0.5, -1], fairy: 0, sky: { clouds: 0.5 }, ...o }); S.lights.sun.intensity *= 0.45; S.lights.hemi.intensity *= 0.32; S.lights.fill.intensity *= 0.30; F.lamp(0); F.lamp(1); F.lamp(2); F.lamp(3); F.scene.environmentIntensity *= 0.5; };
  const PLATE = V(-0.60, 0, -0.64), plate = (t, o = {}) => { food.root.position.copy(PLATE).sub(STOOL); food.at(t, { plate: food.top, cover: food.top.clone().add(V(0, 0.026 + (o.up ?? 0), 0)), steam: 0.35, ...o }); return PLATE.clone().add(V(0, 0.47, 0)); };
  const face = (who, o = {}) => F.rimFor(who.head(), { k: 1, key: 0.95, face: 0.75, rim: 1.7, color: WARM, rimColor: AMBER, ...o });
  // the stars under her skin turn until she says her name; after it they stand still
  const NAME = Q('z3', 0.115), DONE = NAME + 1.75, mask = (t) => clamp((t - NAME) / 1.65), stars = (t) => P.starTime(t, NAME, DONE), she = (t, o = {}) => copy.at(t, { blink: 0, stars: 0.5, aura: 0.75, sky: stars(t), unmask: mask(t), face: { MTH_Fun: 0.10 }, ...o });
  const HIM = V(0.12, 0, -0.22), HER = V(0.440, 0, -0.44), LENS = V(0.12, 1.50, 1.95), SHOW = V(-0.140, 1.375, 0.00), LINE = { f: [0.05, 0.92, 0.30], n: [0.80, -0.1, 0.60], p: [-0.9, -1, -0.1], c: PINCH };

  // ---- 1  two voices, one face -----------------------------------------------------------------------------------------------------------
  const c2 = Q('n1', 0.627) - 0.10, GH = V(HER.x, 1.49, HER.z + 0.08), FH = V(-0.24, 1.52, -0.08);
  const tennis = (t) => keys(t, [[0, 0], [0.26, 0], [0.50, 1], [1.02, 1], [1.28, -1], [1.76, -1], [2.00, 1], [2.32, 1], [2.56, -1], [9, -1]]), aim = (s) => (s >= 0 ? mixV(LENS, GH, s) : mixV(LENS, FH, -s));
  const between = (t, s, o = {}) => { // he, the girl on his left, the feather in his right hand
    she(t, { ...xyz(HER), yaw: -0.06, look: V(0.14, 1.46, 2.2), lookK: 0.8, ...(o.her || {}) }); copy.shine(t, 0.55, { lamp: 0, sparks: 0.7 });
    const p = grip(prince, t, { ...xyz(HIM), yaw: 0, pose: 'stand', wind: 0.06, look: aim(s), lookK: lerp(0.95, 0.62, Math.abs(s)), gaze: [0.07 * s, 0], lean: [0, 0.05 * s, 0], face: [{ worried: 0.65, BRW_Surprised: 0.45, MTH_Down: 0.35, spark: 1.4 }, { worried: 0.40, BRW_Surprised: 0.70, MTH_Down: 0.25, spark: 1.3 }, Math.abs(s)], blink: 0, hands: { left: { to: V(0.315, 1.115, 0.080), f: V(0.55, 0.50, 0.55), n: V(-0.10, 0.95, 0.35), p: V(0.6, -1, -0.4), c: [0.05, 0.14, 0.18, 0.24, 0.30] } }, ...(o.him || {}) }, 'right', SHOW, LINE);
    feather.at(t, { p, up: V(-0.10, 1, 0.02), face: V(0.10, 0, 1), glow: 1.25, voice: 0.30 * babble(t), size: 1.55, air: 0.4, bend: 0.10 * Math.sin(t * 1.4), at: 0.6, ...(o.fe || {}) }); feather.light(F, 3, 0.95, { off: V(0.02, 0, 0.12) }); return p;
  };
  F.shot(0, c2, (t, k) => {
    eve(t, { bare: true, watch: false }); between(t, tennis(t)); face(prince, { key: 0.9, rim: 0.45, side: 1 }); face(copy, { key: 0.8, rim: 0.4, side: 1 }); F.focus(V(0.12, 1.2, -0.2), 1.3); F.cam(t, [0.135, 1.44, lerp(1.54, 1.46, smooth(k))], [0.135, 1.315, -0.25], { fov: 47, hand: 0.002, focus: prince.head() }); return { exposure: 0.98, bloom: 0.62, dof: 0.18, vig: 0.42, sat: 1.12 };
  });
  // ---- 2  neither of them helps ------------------------------------------------------------------------------------------------------------
  F.shot(c2, T('n2'), (t, k, age) => {
    eve(t, { bare: true }); const w = smooth(clamp((age - 0.80) / 0.20)); between(t, -1, { her: { look: V(0.40, 1.50, 0.9), stars: 0.65 }, him: { face: { worried: 0.5, BRW_Surprised: 0.5 } }, fe: { size: 1.30, bend: 0.34 * ss(1.18, 1.36, age) * (1 - 0.6 * ss(1.5, 1.7, age)), way: HALF, voice: 0.10 } }); const a = copy.head().add(V(-0.004, -0.040, 0)), b = feather.heart.clone().add(V(0.012, -0.022, 0)), at = mixV(a, b, w); F.focus(at, 0.8);
    face(copy, { key: lerp(0.85, 0.55, w), rim: lerp(1.6, 0.35, w), side: 1 }); F.cam(t, [at.x + lerp(-0.02, 0.04, w), at.y - 0.005, lerp(a.z + lerp(0.63, 0.56, clamp(age / 0.8)), b.z + lerp(0.52, 0.46, clamp((age - 1) / 0.9)), w)], at, { fov: 30, hand: 0.002, focus: at }); return { exposure: lerp(1.05, 0.86, w), bloom: 0.62, dof: 0.40, vig: lerp(0.44, 0.56, w), sat: 1.08 };
  });

  // ---- 3  four fingers of light, and a clock -------------------------------------------------------------------------------------------------
  const c3 = Q('n2', 0.44) - 0.06, WALL = V(-1.742, 1.56, 0.92), fingers = (t, o) => { red.root.position.copy(WALL); red.root.rotation.set(0, HALF, 0); red.at(t, o); };
  F.shot(T('n2'), c3, (t, k, age) => {
    eve(t, { bare: false }); S.lights.sun.intensity *= 0.5; S.lights.hemi.intensity *= 0.72; fingers(t, { n: 4, k: 1.35, up: 0.02 * k }); F.lamp(0, WALL.clone().add(V(0.45, 0, 0)), 0.30, '#ff5a36', 1.8); F.focus(WALL, 1.4);
    prince.at(t, { x: -0.18, z: -0.205, yaw: -0.95, pose: 'stand', look: WALL, lookK: 0.8, wind: 0.05, lite: true, face: { worried: 0.7, BRW_Surprised: 0.4 } }); F.rimFor(prince.head(), { k: 0.8, key: 0.4, rim: 2.2, color: '#ff9a70', rimColor: '#ff6a3c' });
    F.cam(t, [lerp(0.60, 0.54, smooth(k)), 1.545, -0.44], [-1.74, 1.55, lerp(0.74, 0.77, smooth(k))], { fov: 34, hand: 0.004, focus: WALL }); return { exposure: 1.02, bloom: 0.85, dof: 0.22, vig: 0.5, sat: 1.1 };
  });
  F.shot(c3, T('z1'), (t, k, age) => {
    const n = Math.floor(age / 0.5 + 0.35), f = age / 0.5 + 0.35 - n, step = n - 1 + outBack(clamp(f / 0.22)); eve(t, { min: 20, sec: (24 + step) / 60, bare: true, light: [0.42, 0.34, -1] }); const c = V(0.262, 0.848, -1.330); F.lamp(0, V(0.02, 1.02, -0.92), 0.16, '#ff8a5a', 1.1); F.lamp(3, V(0.42, 1.0, -1.1), 0.045 * (0.8 + 0.2 * babble(t)), FEATHER_LIGHT, 0.9); F.focus(c, 0.6);
    F.cam(t, [lerp(0.150, 0.165, k), 0.872 + 0.003 * Math.exp(-f * 9), lerp(-0.985, -1.035, smooth(k))], [0.262, 0.862, -1.33], { fov: 33, hand: 0.0015, focus: c }); return { exposure: 1.06, bloom: 0.55, dof: 0.42, vig: 0.5, sat: 1.06 };
  });

  // ---- 4  calm like still water --------------------------------------------------------------------------------------------------------------
  F.shot(T('z1'), T('d1'), (t, k) => {
    eve(t, { bare: true }); she(t, { ...xyz(HER), yaw: 0.05, look: V(-0.30, 1.44, 0.30), lookK: 0.62, say: 0.62 * say('zyn', t), face: { MTH_Fun: 0.10, BRW_Fun: 0.10 }, stars: 0.6 }); copy.shine(t, 0.5, { lamp: 0, sparks: 0.5 }); const h = copy.head(); F.lamp(3, V(-0.05, 1.45, 0.20), 0.035, FEATHER_LIGHT, 1.0); F.focus(h, 0.8); face(copy, { key: 0.95, rim: 2.0, side: 1 });
    around(t, h, lerp(0.86, 0.73, smooth(k)), -0.20, 0.0, { shift: V(0.004, -0.052, 0), fov: 31, hand: 0.002 }); return { exposure: 1.06, bloom: 0.62, dof: 0.30, vig: 0.44, sat: 1.06 };
  });
  // ---- 5  somebody has been insulted -----------------------------------------------------------------------------------------------------------
  F.shot(T('d1'), T('n3'), (t, k, age) => {
    eve(t, { bare: true }); const up = ss(0.14, 0.26, age), away = ss(Q('d1', 0.56) - T('d1'), Q('d1', 0.56) - T('d1') + 0.30, age), wob = Math.exp(-Math.max(0, age - 0.24) * 5) * Math.sin((age - 0.24) * 24) * up, v = herVoice(t), want = V(-0.075, 1.348, 0.10);
    const p = grip(prince, t, { ...xyz(HIM), yaw: 0, pose: 'stand', wind: 0.05, look: V(-0.06, 1.47, 0.10), lookK: 0.85, lean: [-0.05 * up, 0, 0], face: [{ worried: 0.5 }, { BRW_Surprised: 0.85, EYE_Surprised: 0.30, MTH_Down: 0.35, spark: 1.3 }, up], blink: pulse(age, 1.35, 1.55, 0.07) }, 'right', want, { f: [0.10, 0.92, 0.25], n: [0.85, -0.1, 0.5], p: [-0.8, -1, -0.1], c: PINCH });
    feather.at(t, { p, up: V(-0.06, 1, 0.0), face: V(Math.sin(-1.15 * away - 0.05), 0, Math.cos(-1.15 * away - 0.05)), glow: 1.05, voice: v, size: 1.12, bend: 0.62 * (1 - up) - 0.20 * wob - 0.10 * up, at: 0.45, soft: 0.07 }); feather.light(F, 3, 0.9, { off: V(0.02, 0, 0.09) }); const h = prince.head(); F.focus(feather.heart, 0.8); face(prince, { key: 0.75, rim: 1.8 });
    const c = V(-0.020, 1.428, 0.08); F.cam(t, [-0.125, 1.440, lerp(0.70, 0.64, smooth(k))], c, { fov: 31, hand: 0.003, focus: mixV(feather.heart, h, 0.16) }); return { exposure: 1.05, bloom: 0.60, dof: 0.26, vig: 0.44, sat: 1.08 };
  });

  // ---- 6  Meera ----------------------------------------------------------------------------------------------------------------------------------
  const lit = { land: true }, IN = V(0.375, 0, 0.80), OUT = V(0.76, 0, 2.02);
  F.shot(T('n3'), T('m1'), (t, k, age) => {
    const o = outCubic(clamp((age - 0.06) / 0.26)), w = smooth(clamp((age - 0.02) / 0.24)), go = clamp((age - 0.10) / 1.12), way = 1 - (1 - go) ** 1.4, stop = ss(0.86, 1.22, age), at = mixV(OUT, IN, way), len = OUT.distanceTo(IN), see = ss(1.18, 1.34, age), more = ss(1.62, 1.78, age); eve(t, { back: true, bare: true, open: 1.52 * o, ...lit }); S.lights.hemi.intensity *= 0.9;
    const M = { ...xyz(at), yaw: PI + 0.10, ...(stop < 1 ? { walk: 0.95, dist: len * way, blend: ['walk', 'stand', stop] } : { pose: 'stand' }), wind: 0.1, look: see > 0 ? mixV(V(0.14, 1.5, -0.25), V(0.56, 1.5, -0.25), more) : V(0.3, 1.45, -0.6), lookK: 0.8, face: [{ happy: 0.35, MTH_A: 0.42 * (0.5 + 0.5 * Math.sin(age * 21)), BRW_Joy: 0.3 }, { BRW_Surprised: 0.95, EYE_Surprised: 0.55, MTH_O: 0.20, spark: 1.2 }, see], blink: pulse(age, 1.42, 1.60, 0.06) }; paper.carry(meera, t, M, { slip: ss(1.00, 1.45, age) }); things.at();
    prince.at(t, { x: 0.150, z: -0.30, yaw: 0.06, pose: 'stand', look: at.clone().setY(1.5), lite: true, wind: 0.03, face: 'worried' }); she(t, { x: 0.548, z: -0.30, yaw: -0.05, look: V(0.2, 1.4, 1.2), lite: true });
    F.lamp(2, V(0.66, 2.15, 2.25), 1.1, '#ffc47c', 3.6); F.lamp(0, V(0.36, 1.75, 0.10), 0.50, '#ff9a6a', 2.4); F.rimFor(meera.head(), { k: 0.95, key: 0.9, rim: 1.7, face: 0.8, color: '#ffd8b0', rimColor: '#ffd08a' }); F.focus(at.clone().setY(1.1), 1.6);
    F.cam(t, [0.350, 1.78, -1.02], [lerp(-0.95, 0.352, w), 1.13, 1.05], { fov: 39, hand: 0.006, focus: meera.head(), roll: -0.05 * pulse(age, 0, 0.36, 0.1) }); return { exposure: 1.05, bloom: 0.62, dof: 0.20, vig: 0.44 };
  });

  // ---- 7  once around her, like somebody who buys a mango -------------------------------------------------------------------------------------------
  const GIRL = V(0.50, 0, -0.10), R0 = 0.42, SIDE = V(-0.06, 0, -0.46);
  F.shot(T('m1'), T('n4'), (t, k, age) => {
    const u = clamp((age + 0.10) / 3.55), e = lerp(u, smooth(u), 0.35), f = lerp(0.42, -5.62, e), at = GIRL.clone().add(V(Math.sin(f), 0, Math.cos(f)).multiplyScalar(R0)), stop = ss(3.05, 3.50, age), eye = copy.head(); eve(t, { bare: true, watch: false });
    she(t, { ...xyz(GIRL), yaw: -0.14, look: V(0.1, 1.45, 2.4), lookK: 0.5, gaze: [0.26 * pulse(age, 0.05, 1.0, 0.25) * (f < 0.2 ? -1 : 0) + 0.24 * ss(2.75, 2.95, age), 0] }); const h = copy.head();
    const M = { ...xyz(at), yaw: f - HALF - 0.50 - 0.75 * stop, ...(stop < 1 ? { walk: 0.78, dist: R0 * (0.42 - f), blend: ['walk', 'stand', stop] } : { pose: 'stand' }), lean: [0.10 + 0.05 * Math.sin(age * 3), 0, 0], look: h, lookK: 0.95, wind: 0.05, say: say('meera', t), face: [{ BRW_Angry: 0.30, EYE_Close: 0.18, MTH_Down: 0.10 }, { smirk: 0.55, BRW_Surprised: 0.45 }, ss(Q('m1', 0.55), Q('m1', 0.68), t)] }; paper.carry(meera, t, M, { slip: 1 }); things.at();
    const dodge = ss(0.10, -0.45, f) * (1 - ss(-1.9, -2.6, f)); // the pile passes: he pulls the feather out of its way
    grip(prince, t, { ...xyz(SIDE), lean: [-0.06 * dodge, 0, 0], yaw: 0.45, pose: 'stand', look: meera.head(), lookK: 0.9, wind: 0.05, face: { worried: 0.6, BRW_Surprised: 0.5, MTH_Down: 0.2 } }, 'right', mixV(V(-0.045, 1.33, -0.08), V(-0.130, 1.45, -0.25), dodge), { f: [0.05, 0.92, 0.30], n: [0.80, -0.1, 0.60], p: [-0.9, -1, -0.1], c: PINCH }); feather.at(t, { p: pinchOf(prince, 'right'), up: V(-0.05, 1, 0), face: V(0.3, 0, 1), glow: 0.95, voice: 0.05, size: 1.25, bend: 0.25 * Math.sin(age * 1.5), way: HALF }); feather.light(F, 3, 1.0, { off: V(0, 0, 0.10) });
    F.lamp(0, V(0.55, 1.95, 1.35), 0.60, '#ffb884', 3.0); face(copy, { key: 0.75, rim: 0.4, side: 1 }); face(meera, { key: 0.75, rim: 0.4 }); F.focus(V(0.3, 1.1, -0.1), 1.7);
    const s = smooth(k); F.cam(t, [lerp(0.40, 0.36, s), 1.44, lerp(2.42, 2.28, s)], [lerp(0.358, 0.350, s), 1.235, -0.15], { fov: 39, hand: 0.006, focus: copy.head() }); return { exposure: 0.99, bloom: 0.55, dof: 0.12, vig: 0.42, sat: 1.08 };
  });
  // ---- 8  nobody wears eyeliner ---------------------------------------------------------------------------------------------------------------------
  F.shot(T('n4'), T('a1'), (t, k, age) => {
    eve(t, { bare: true, watch: false }); const inn = ss(0.0, 0.40, age), nope = ss(1.38, 1.66, age), scan = Math.sin(clamp((age - 0.45) / 0.75) * PI * 2) * 0.12; she(t, { x: 0.50, z: -0.10, yaw: -0.03, look: V(0.47, 1.49, 2.4), lookK: 0.9, stars: 0.4 }); copy.shine(t, 0.3, { lamp: 0, sparks: 0 }); const h = copy.head(), eyeL = copy.onFace(0.035, 0.0, 0.02), eyeR = copy.onFace(-0.035, 0.0, 0.02);
    meera.at(t, { x: 0.850 + 0.16 * (1 - inn) - 0.02 * nope, z: -0.070, yaw: -HALF + 0.24, pose: 'stand', lean: [0.36 * inn - 0.12 * nope, -0.25 * nope, 0], nod: -0.05 + 0.10 * nope, look: mixV(eyeL.clone().add(V(0, scan * 0.3, 0.10)), V(0.56, 1.40, 0.7), 0.5 * nope), lookK: 0.8, wind: 0, face: [{ BRW_Angry: 0.45, EYE_Close: 0.20, MTH_U: 0.12 }, { tired: 0.65, sad: 0.25, MTH_Down: 0.55 }, nope], blink: pulse(age, 1.36, 1.62, 0.09) }); things.at();
    const p = grip(prince, t, { x: 0.145 - 0.15 * (1 - inn), z: -0.020, yaw: HALF - 0.28, pose: 'stand', lean: [0.33 * inn, 0, 0], nod: -0.05, look: mixV(eyeR.clone().add(V(0, 0, 0.08)), meera.head(), ss(1.70, 1.86, age)), lookK: 0.8, wind: 0, face: { BRW_Surprised: 0.55, BRW_Sorrow: 0.25, EYE_Surprised: 0.2, MTH_U: 0.10 }, blink: pulse(age, 0.75, 0.95, 0.07) }, 'right', V(0.350, 1.285 - 0.05 * (1 - inn), 0.170), { f: [0.35, 0.90, -0.05], n: [0.35, -0.2, -0.90], p: [-0.5, -1, 0.4], c: PINCH });
    feather.at(t, { p, up: V(0.12, 1, -0.05), face: V(0.25, 0, 1), glow: 0.95, voice: 0.05, size: 0.98, bend: 0.80 * ss(0.12, 0.50, age) - 0.25 * nope, way: HALF, at: 0.55, soft: 0.06, sparks: 0.6 }); feather.light(F, 3, 0.55, { off: V(0, 0, 0.08) }); face(copy, { key: 0.80, rim: 0.6, side: 1 }); F.rimFor(meera.head(), { k: 0.9, key: 0.9, rim: 0.4, face: 1.0, side: -1, color: '#ffd8b0', rimColor: '#ffd08a' }); F.lamp(0, V(0.2, 1.75, 0.75), 0.22, '#ffc090', 1.8); F.focus(h, 1.0);
    F.cam(t, [0.492, 1.50, lerp(1.50, 1.40, smooth(k))], [0.500, 1.430, -0.10], { fov: 36, hand: 0.003, focus: h }); return { exposure: 0.97, bloom: 0.52, dof: 0.14, vig: 0.46, sat: 1.08 };
  });

  // ---- 9  the test -------------------------------------------------------------------------------------------------------------------------------------
  F.shot(T('a1'), T('z2'), (t, k, age) => {
    eve(t, { bare: true }); she(t, { x: 0.315, z: -0.56, yaw: -0.10, look: V(0.0, 1.45, 0.4), lookK: 0.6 }); const ask = ss(E('a1') - 0.1, E('a1') + 0.1, t);
    const p = grip(prince, t, { ...xyz(HIM), yaw: 0, pose: 'stand', wind: 0.04, look: V(0.16, 1.50, 1.4), lookK: 0.85, say: say('prince', t), lean: [0.03, 0, 0], tilt: -0.03, face: [{ determined: 0.25, worried: 0.40 }, { worried: 0.55, BRW_Surprised: 0.25, MTH_Down: 0.25 }, ask], blink: pulse(age, 0.02, 0.26, 0.09) }, 'right', V(0.022, 1.395, 0.02), LINE); feather.at(t, { p, up: V(-0.12, 1, 0), face: V(0.35, 0, 1), glow: 1, voice: 0.08, size: 1.10, bend: 0.10 * Math.sin(age * 2) }); feather.light(F, 3, 0.8, { off: V(0.02, 0, 0.08) });
    const h = prince.head(); face(prince, { key: 1.0, rim: 1.9, side: 1 }); F.rimFor(copy.head(), { k: 0.55, key: 0.6, rim: 1.6, color: WARM, rimColor: AMBER }); F.focus(h, 1); around(t, h, lerp(1.24, 1.12, smooth(k)), 0.06, -0.045, { shift: V(0.014, -0.075, 0), fov: 34, hand: 0.004 }); return { exposure: 1.06, bloom: 0.60, dof: 0.28, vig: 0.46 };
  });
  // ---- 10  the answer of the parrot -----------------------------------------------------------------------------------------------------------------------
  F.shot(T('z2'), T('n5'), (t, k, age) => {
    eve(t, { bare: true }); const jerk = ss(0.02, 0.10, age), back = ss(0.72, 0.80, age); she(t, { ...xyz(HER), yaw: -0.10, tilt: 0.36 * jerk - 0.12 * back, turn: 0.10 * jerk - 0.16 * back, nod: -0.05 * jerk, look: V(0.06, 1.49, 0.9), lookK: 0.8, say: 0.62 * say('zyn', t), spark: 1.6, face: { BRW_Surprised: 0.30, MTH_Fun: 0.10 }, stars: 0.6 }); copy.shine(t, 0.4, { lamp: 0, sparks: 0 }); const h = copy.head(); face(copy, { key: 0.95, rim: 1.9, side: 1 }); F.focus(h, 0.6);
    around(t, h, lerp(0.50, 0.46, k), 0.30, 0.01, { shift: V(-0.004, -0.030, 0), fov: 30, hand: 0.0015 }); return { exposure: 1.04, bloom: 0.55, dof: 0.34, vig: 0.5 };
  });

  // ---- 11  one finger left ----------------------------------------------------------------------------------------------------------------------------------
  F.shot(T('n5'), T('d2'), (t, k, age) => {
    eve(t); S.lights.sun.intensity *= 0.10; S.lights.hemi.intensity *= 0.34; S.lights.fill.intensity *= 0.4; const n = lerp(0.95, 0.42, smooth(k)) - 0.03 * Math.exp(-((age * 3) % 1) * 7), c = WALL.clone().add(V(0, 0, 0.273)); fingers(t, { n, k: 1.5, up: 0.05 + 0.03 * k }); F.lamp(0, c.clone().add(V(0.35, 0.1, 0)), 0.07 * n, '#ff4a2a', 1.2); F.focus(c, 0.9);
    F.cam(t, [lerp(-0.62, -0.92, smooth(k)), 1.56, 0.98], [-1.742, lerp(1.57, 1.60, k), 1.165], { fov: 40, hand: 0.003, focus: c }); return { exposure: 1.02, bloom: 0.95, dof: 0.15, vig: 0.6, sat: 1.1 };
  });

  // ---- 12, 13  "I do not know." -------------------------------------------------------------------------------------------------------------------------------
  const c13 = Q('d2', 0.66), MEERA = V(0.50, 0, 0.55);
  F.shot(T('d2'), c13, (t, k, age) => {
    eve(t, { bare: true }); S.lights.sun.intensity *= 0.7; const g = P.tubeLight(age, c13 - T('d2')), want = V(0.06, 1.355, 0.02); const p = grip(prince, t, { ...xyz(HIM), yaw: 0, pose: 'stand', wind: 0, look: V(0.06, 1.46, 0.0), lookK: 0.7, face: { worried: 0.8, BRW_Surprised: 0.2, MTH_Down: 0.3 } }, 'right', want, LINE);
    feather.at(t, { p, up: V(-0.10, 1, 0.04), face: V(0.12, 0, 1), glow: 1.15 * g, voice: herVoice(t) * (0.3 + 0.7 * g), size: 1.02, bend: 0.12 + 0.34 * ss(0.5, 1.1, age), at: 0.55, soft: 0.07, way: 0.6, sparks: g }); feather.light(F, 3, 1.1, { off: V(0.0, 0.02, 0.10) }); const h = feather.heart; F.focus(h, 0.6); F.rimFor(prince.head(), { k: 0.35, key: 0.5, rim: 2.0, color: '#ffb08a', rimColor: '#ff7a48' });
    F.cam(t, [lerp(0.10, 0.075, k), 1.415, lerp(0.455, 0.405, smooth(k))], [0.060, 1.420, 0.02], { fov: 31, hand: 0.003, focus: h }); return { exposure: 1.04, bloom: 0.62, dof: 0.50, vig: 0.52 };
  });
  F.shot(c13, T('n6'), (t, k, age) => {
    eve(t, { back: true, bare: true, open: 1.52, ...lit }); const down = ss(0.10, 0.42, age); meera.at(t, { ...xyz(MEERA), yaw: PI + 0.22, pose: 'stand', wind: 0.02, look: mixV(V(0.30, 1.50, -0.4), V(0.05, 1.20, -0.40), down), lookK: 0.85, face: [{ BRW_Sorrow: 0.35, MTH_Down: 0.15 }, { BRW_Sorrow: 0.75, EYE_Sorrow: 0.35, MTH_Down: 0.35, wet: 0.5 }, down], blink: pulse(age, 0.18, 0.38, 0.07) }); things.at(); const h = meera.head();
    F.lamp(2, V(0.66, 2.15, 2.25), 0.9, '#ffc47c', 3.6); F.rimFor(h, { k: 0.9, key: 0.85, rim: 1.8, face: 0.7, color: '#ffc4a0', rimColor: '#ffcf88', side: -1 }); F.focus(h, 1); around(t, h, lerp(0.86, 0.80, smooth(k)), PI + 0.42, -0.02, { shift: V(-0.015, -0.060, 0), fov: 33, hand: 0.003 }); return { exposure: 1.03, bloom: 0.60, dof: 0.30, vig: 0.5 };
  });

  // ---- 14  both hands --------------------------------------------------------------------------------------------------------------------------------------------
  // he holds the feather like a stick, one fist at each end, and bends it. arch: radians. His face is to -z here, his right hand at +x
  const NOW = V(0.12, 0, -0.34), palmOf = (who, side) => who.hand(side);
  const breaks = (t, o, mid, arch, fe = {}, size = 1.30) => {
    const a = arch / 2, y = V(-Math.cos(a), Math.sin(a), 0), foot = mid.clone().addScaledVector(y, -0.088 * size); feather.at(t, { p: foot, up: y, face: V(0, 0.18, -1), size, bend: arch, at: 0.5, soft: 0.055, way: HALF, ...fe }); const A = feather.along(0.03), B = feather.along(0.97), fist = (roll) => ({ f: [roll * 0.25, 0.30, -0.92], n: [roll * 0.12, -0.95, -0.30], p: [-roll * 0.9, -1, 0.3], c: [0.80, 1.06, 1.08, 1.10, 1.12] }), up = V(0, 0.026, 0.012);
    const R = A.clone().add(up), L = B.clone().add(up), to = { right: R.clone().addScaledVector(V(0, -0.2, 1), 0.075), left: L.clone().addScaledVector(V(0, -0.2, 1), 0.075) }, put = () => ({ ...o, hands: { right: { ...fist(-1), to: to.right }, left: { ...fist(1), to: to.left } } }); for (let i = 0; i < 3; i++) { prince.at(t, { ...put(), quick: true }); to.right.add(R.clone().sub(palmOf(prince, 'right'))); to.left.add(L.clone().sub(palmOf(prince, 'left'))); } prince.at(t, put());
  };
  const c15 = Q('n6', 0.555), press = (t) => keys(t, [[T('n6'), 0.05], [T('n6') + 0.5, 0.10], [Q('n6', 0.32), 0.42], [Q('n6', 0.45), 0.50], [c15, 0.95], [T('d3'), 1.22], [T('d3') + 0.25, 1.26], [99, 1.26]]);
  F.shot(T('n6'), c15, (t, k, age) => {
    eve(t, { back: true, open: 1.52, ...lit }); S.lights.sun.intensity *= 0.30; S.lights.hemi.intensity *= 0.9; const a = press(t), q = 0.004 * Math.sin(age * 47) * ss(0.7, 1.4, age), mid = V(0.12, 1.265 + q, -0.665); breaks(t, { ...xyz(NOW), yaw: PI, pose: 'stand', wind: 0, look: mid, lookK: 0.8, face: { determined: 0.8, worried: 0.3 } }, mid, a, { glow: 1.05 + 0.25 * Math.sin(age * 31) * ss(0.7, 1.2, age), voice: 0.35 * ss(0.6, 1.2, age), sparks: 1 }); feather.light(F, 3, 2.0, { off: V(0, 0.05, -0.05), reach: 1.1 });
    F.rimFor(mid, { k: 0.45, key: 0.8, rim: 1.6, face: 0.4, color: '#ff9a72', rimColor: '#ff6a3a', reach: 1.6 }); F.focus(mid, 0.7); F.cam(t, [lerp(0.16, 0.13, k), lerp(1.56, 1.53, smooth(k)), lerp(-1.22, -1.16, smooth(k))], [0.12, 1.215, -0.60], { fov: 49, hand: 0.004, focus: feather.heart }); return { exposure: 1.02, bloom: 0.70, dof: 0.22, vig: 0.55 };
  });
  // ---- 15  the first thing that she has ever wanted ----------------------------------------------------------------------------------------------------------------
  F.shot(c15, T('d3'), (t, k, age) => {
    eve(t, { back: true, open: 1.52, ...lit }); S.lights.hemi.intensity *= 0.8; const want = ss(0.40, 1.15, age), a = press(t), mid = V(0.13, 1.400 + 0.003 * Math.sin(age * 51), -0.60);
    she(t, { x: -0.135, z: 0.02, yaw: PI - 0.10, lean: [0.075 * want, 0, 0], nod: -0.05 * want, look: mid, lookK: 0.8, face: [{ MTH_Fun: 0.08 }, { MTH_A: 0.10, BRW_Surprised: 0.35, EYE_Surprised: 0.30, spark: 1.7 }, want], spark: 1.2 + 0.6 * want, stars: 0.55 + 0.2 * want });
    breaks(t, { ...xyz(NOW), yaw: PI, pose: 'stand', wind: 0, look: mid, lookK: 0.62, face: { determined: 0.75, BRW_Sorrow: 0.35, MTH_Down: 0.4, wet: 0.5 }, blink: 0 }, mid, a, { glow: 0.95, voice: 0.2, sparks: 1 }, 1.25); feather.light(F, 3, 1.5, { off: V(0, 0.04, -0.06), reach: 1.2 });
    const h = prince.head(), g = copy.head(); F.rimFor(h, { k: 0.75, key: 0.75, rim: 1.8, face: 0.5, color: '#ffb48c', rimColor: '#ff8a50', side: -1 }); F.rimFor(g, { k: 0.75, key: 0.8, rim: 1.8, face: 0.6, color: '#ffc8a0', rimColor: '#ffd08a' }); F.focus(h, 1.1);
    F.cam(t, [0.110, 1.52, lerp(-1.42, -1.35, smooth(k))], [0.040, 1.405, -0.34], { fov: 41, hand: 0.003, focus: mixV(h, g, ss(0.30, 0.62, age)) }); return { exposure: 1.03, bloom: 0.62, dof: 0.24, vig: 0.52 };
  });

  // ---- 16  "Did you eat today?" ----------------------------------------------------------------------------------------------------------------------------------------
  F.shot(T('d3'), T('n7'), (t, k, age) => {
    eve(t, { back: true, open: 1.0, ...lit }); S.lights.hemi.intensity *= 0.8; const g = T('d3'), heard = ss(Q('d3', 0.24) - g, Q('d3', 0.24) - g + 0.16, age), eat = ss(Q('d3', 0.74) - g, Q('d3', 0.74) - g + 0.30, age), mid = V(0.13, 1.262, -0.60), dish = V(-0.62, 0.62, -0.72), q = 0.003 * Math.sin(age * 49) * (1 - heard), front = V(0.05, 1.42, -1.6);
    breaks(t, { ...xyz(NOW), yaw: PI, pose: 'stand', wind: 0, look: mixV(mixV(mid, front, heard), dish, eat), lookK: lerp(0.62, 0.58, eat), gaze: [0.06 * eat, 0], face: [[{ determined: 0.7, BRW_Sorrow: 0.35, MTH_Down: 0.4, wet: 0.5 }, { BRW_Surprised: 0.55, EYE_Surprised: 0.35, wet: 0.6, spark: 1.3 }, heard], { BRW_Sorrow: 0.30, BRW_Surprised: 0.15, wet: 1.0, spark: 1.5 }, eat], blink: pulse(age, 1.98, 2.24, 0.09) }, mid.clone().add(V(0, q, 0)), lerp(1.26, 1.05, eat), { glow: 0.75, voice: herVoice(t), sparks: 1 }, 1.2); feather.light(F, 3, 1.2, { off: V(0, 0.05, -0.07), reach: 1.1 });
    const h = prince.head(); F.rimFor(h, { k: 0.95, key: 0.85, rim: 1.7, face: 0.65, color: '#ffbf98', rimColor: '#ff9a60', side: -1 }); F.focus(h, 1); around(t, h, lerp(0.86, 0.74, smooth(k)), PI + 0.10, -0.005, { shift: V(0.0, -0.058, 0), fov: 33, hand: 0.0015 }); return { exposure: 1.04, bloom: 0.58, dof: 0.28, vig: 0.5 };
  });
  // ---- 17  one of them had a question --------------------------------------------------------------------------------------------------------------------------------------
  const c18 = Q('n7', 0.49) - 0.04;
  F.shot(T('n7'), c18, (t, k, age) => {
    eve(t, { back: true, open: 0.6, ...lit }); const smile = ss(0.30, 1.15, age), free = ss(0.0, 0.55, age); she(t, { x: 0.375, z: 0.35, yaw: PI + 0.36, look: V(0.05, 1.45, -0.6), lookK: 0.7, face: { MTH_Fun: 0.10 } });
    const p = grip(prince, t, { ...xyz(NOW), yaw: PI, pose: 'stand', wind: 0.03, look: V(0.04, 1.42, -0.64), lookK: 0.75, nod: 0.03, tilt: 0.06 * smile, face: [{ BRW_Sorrow: 0.35, wet: 1, spark: 1.4 }, { BRW_Sorrow: 0.55, MTH_Fun: 0.80, EYE_Joy: 0.18, wet: 1, spark: 1.6 }, smile], tears: 0.60 * ss(0.7, 1.5, age), blink: pulse(age, 0.62, 0.86, 0.09), hands: { left: { to: V(-0.055, 1.245, -0.545), f: V(0.62, 0.35, -0.55), n: V(0.10, 0.92, 0.25), p: V(-0.6, -1, 0.3), c: lerpC(CURLS.fist, [0.10, 0.18, 0.20, 0.24, 0.30], free) } } }, 'right', V(0.118, 1.335, -0.625), { f: [-0.35, 0.80, -0.35], n: [-0.80, 0.0, 0.25], p: [0.9, -1, 0.2], c: PINCH });
    feather.at(t, { p, up: V(-0.18, 1, 0.02), face: V(-0.65, 0, -0.75), glow: 0.95, voice: 0.12 * babble(t) * smile, size: 1.18, sparks: 1, ...WOUND, bend: lerp(1.0, WOUND.bend, free), way: -HALF }); feather.light(F, 3, 1.1, { off: V(-0.02, 0.02, -0.06), reach: 1.2 }); const h = prince.head(); F.rimFor(h, { k: 1.0, key: 0.9, rim: 1.8, face: 0.7, color: '#ffc8a0', rimColor: '#ffb070', side: -1 }); F.rimFor(copy.head(), { k: 0.5, key: 0.6, rim: 1.4, color: '#ffc8a0', rimColor: '#ffd08a' }); F.focus(h, 1);
    F.cam(t, [lerp(-0.36, -0.33, k), 1.475, lerp(-1.22, -1.18, smooth(k))], [0.140, 1.395, -0.430], { fov: 36, hand: 0.003, focus: mixV(feather.heart, h, ss(0.38, 0.80, age)) }); return { exposure: 1.06, bloom: 0.62, dof: 0.30, vig: 0.46, sat: 1.06 };
  });
  // ---- 18  the plate ----------------------------------------------------------------------------------------------------------------------------------------------------------
  F.shot(c18, T('a2'), (t, k, age) => {
    eve(t, { fairy: 0.4 }); mist.forEach((m, i) => { m.visible = true; m.at(t + i * 7.3); m.u.uK.value = i ? 0.75 : 0.95; m.position.set(-0.60 + (i ? 0.055 : -0.050), 0.476, -0.64 + (i ? -0.105 : -0.075)); m.rotation.y = 0.52; }); const c = plate(t, { steam: 0, tilt: -0.016 * pulse(age, 0.8, 0.95, 0.05) - 0.012 * pulse(age, 1.7, 1.85, 0.05), up: 0.002 }); F.lamp(0, V(-0.40, 0.98, -0.98), 0.62, '#ffb45c', 1.8); F.lamp(1, V(-0.22, 0.86, -0.30), 0.20, '#ffa060', 1.5); F.lamp(2, V(-1.2, 1.2, -0.5), 0.30, '#ff8a50', 1.8); F.focus(c, 0.7); S.lights.hemi.intensity *= 0.42; F.scene.environmentIntensity *= 0.35;
    F.cam(t, [lerp(-0.27, -0.315, smooth(k)), lerp(0.76, 0.73, smooth(k)), lerp(-0.08, -0.155, smooth(k))], [-0.600, 0.485, -0.64], { fov: 39, hand: 0.002, focus: c.clone().add(V(0.05, 0.02, 0.08)) }); return { exposure: 1.10, bloom: 0.65, dof: 0.34, vig: 0.5 };
  });

  // ---- 19  "You are not her." ----------------------------------------------------------------------------------------------------------------------------------------------------
  const THIN = V(0.05, 0, -0.16), ZYN = V(0.30, 0, 0.62), BESIDE = V(0.358, 1.330, -0.44);
  F.shot(T('a2'), T('z3'), (t, k, age) => {
    const out = ss(0.55, 0.98, age); eve(t, { back: true, open: 0 }); S.lights.sun.intensity *= 1 - 0.75 * out; S.lights.hemi.intensity *= 0.7 - 0.25 * out; const step = ss(0.0, 0.34, age); she(t, { ...xyz(ZYN), yaw: PI + 0.02, look: V(0.10, 1.40, -0.7), lookK: 0.6, face: { MTH_Fun: 0.10 } });
    const p = grip(prince, t, { x: lerp(-0.12, THIN.x, step), z: THIN.z, yaw: 0.22, pose: 'stand', look: copy.head(), lookK: 0.9, say: say('prince', t), wind: 0.05, face: { determined: 0.8 } }, 'left', BESIDE, { f: [0.10, 0.90, -0.40], n: [-0.70, 0.0, -0.60], p: [0.9, -1, -0.2], c: PINCH });
    feather.at(t, { p, up: V(0.10, 1, -0.02), face: V(0.05, 0, -1), glow: 1.0, voice: 0.15 * babble(t), size: 1.15, ...WOUND, way: HALF }); feather.light(F, 3, 0.9, { off: V(-0.02, 0, -0.08), reach: 1.3 }); const g = copy.head(); F.rimFor(g, { k: 1.0, key: lerp(0.9, 0.42, out), rim: 0.45, reach: 2.2, face: lerp(0.8, 0.5, out), color: mixC('#ff7a4c', '#b8c8ff', out), rimColor: mixC('#ffb070', '#8fb4ff', out), side: -1 }); F.rimFor(prince.head(), { k: 0.7, key: 0.5, rim: 1.0, reach: 1.6, color: '#ff9a72', rimColor: '#9ab4ff' });
    F.lamp(0, V(0.9, 1.5, -0.6), 0.5 * (1 - out), '#ff4a26', 3.0); F.focus(g, 1.2); F.cam(t, [lerp(0.275, 0.262, k), 1.475, -1.13], [0.258, 1.40, 0.3], { fov: 38, hand: 0.004, focus: mixV(feather.heart, g, ss(0.12, 0.40, age)) }); return { exposure: lerp(1.05, 1.08, out), bloom: 0.62, dof: 0.24, vig: 0.52 };
  });

  // ---- 20  the mask ---------------------------------------------------------------------------------------------------------------------------------------------------------------
  const c21 = Q('z3', 0.415) - 0.02, c22 = Q('z3', 0.812) - 0.06;
  F.shot(T('z3'), c21, (t, k, age) => {
    dusk(t, { back: true, bare: true }); const u = mask(t), cool = ss(0, 0.6, u), h0 = V(0.30, 1.50, 0.56); she(t, { ...xyz(ZYN), yaw: PI, look: V(0.27, 1.485, -0.9), lookK: 0.95, say: 0.62 * say('zyn', t), stars: 0.75, spark: 1.35, face: [{ MTH_Fun: 0.10 }, { BRW_Sorrow: 0.10, MTH_Down: 0.10, EYE_Close: 0.05 }, u], glow: { k: 0.26 * (1 - cool), color: '#dcffc0' } }); copy.shine(t, 0.5 * (1 - cool), { lamp: 0, sparks: 1 }); const h = copy.head();
    F.lamp(3, V(0.62, 1.42, -0.05), 0.045, '#9dffa0', 1.2); F.rimFor(h, { k: 0.85, key: lerp(0.95, 1.15, cool), face: 0.95, rim: 2.0, color: mixC('#ffcfa6', '#eef5ff', cool), rimColor: mixC('#ffb87a', '#d8ecff', cool), side: -1 }); F.focus(h, 0.8); around(t, h, lerp(0.74, 0.60, smooth(k)), PI + 0.05, -0.004, { shift: V(-0.002, -0.047, 0), fov: 33, hand: 0.0015 }); return { exposure: 1.10, bloom: 0.68, dof: 0.30, vig: 0.55, sat: lerp(1.04, 0.96, cool), tint: '#f2f5fb' };
  });

  // ---- 21  the archive -------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const white = (t, o = {}) => { F.sky({ hour: 11, clouds: 0, sun: [0.25, 1, 0.45] }); F.fog({ density: o.haze ?? 0.010, height: 40, rays: 0, gaps: 0, glow: 0, color: new THREE.Color(o.air ?? '#6d86a8') }); hallOf().at(t, {}); const l = S.lights; l.sun.intensity *= o.sun ?? 0.08; l.hemi.intensity *= o.hemi ?? 0.24; l.fill.intensity *= 0.20; F.scene.environmentIntensity *= 0.32; };
  const keeper = (t, o) => copy.at(t, { size: 1.0, coat: 1, blink: 0, unmask: 1, stars: 0, wind: 0, spark: 0.9, wrist: false, ...o }), BOARD = V(1.50, 1.273, -3.2);
  F.shot(c21, c22, (t, k, age) => {
    white(t, { sun: 0, hemi: 0.13, air: '#3f5678' }); const row = rowOf(), z = lerp(-3.52, -2.98, lerp(k, smooth(k), 0.5)), n = 6.5 + (z + 0.006 - BOARD.z) / 0.112; row.root.position.copy(BOARD); row.root.rotation.set(0, -HALF, 0); row.at(t, { glow: 1.45 }); const cap = V(1.485, BOARD.y + 0.232 + 0.010 * Math.abs(Math.sin(n * PI)), z + 0.035);
    grip(copy, t, { x: 1.02, z: z - 0.42, yaw: 0.35, size: 1.0, coat: 1, blink: 0, unmask: 1, stars: 0, wind: 0, wrist: false, look: cap, lookK: 0.6, sleeve: [0.4, 0.4], face: { cold: 0.6 } }, 'left', cap, { f: [0.62, -0.40, 0.66], n: [0.1, -0.90, -0.3], p: [0.6, -1, -0.4], c: CURLS.point }, (who, side) => P.fingerEnd(who, 'index', side));
    const c = V(1.49, 1.350, z); F.lamp(1, c.clone().add(V(-0.16, 0.02, 0)), 0.010, '#dfeaff', 0.9); F.focus(c, 0.8); F.cam(t, [0.885, 1.405, z + 0.055], [1.50, 1.318, z + 0.010], { fov: 45, hand: 0.002, focus: c }); return { exposure: 0.76, bloom: 0.80, dof: 0.24, sat: 1.10, vig: 0.66, tint: '#dbe7ff' };
  });
  F.shot(c22, T('z4'), (t, k, age) => {
    white(t, { sun: 0.05, hemi: 0.22 }); const vial = vialOf(), stand = V(0.14, 0, -4.10), lift = V(0.040, 1.560, -3.860), near = smooth(clamp(age / 1.2)), o = { ...xyz(stand), yaw: 0, look: lift.clone().add(V(0, 0.03, 0)), lookK: 0.55, face: [{ cold: 0.5 }, { BRW_Sorrow: 0.30, BRW_Surprised: 0.25, MTH_Fun: 0.10 }, near], tilt: 0.08 * near, sleeve: [0.6, 0.35] };
    keeper(t, { ...o, hands: { right: { to: lift.clone().add(V(-0.075, -0.135, -0.02)), f: V(0.42, 0.86, 0.10), n: V(0.80, -0.20, 0.45), p: V(-0.8, -1, 0), c: [0.35, 0.42, 0.44, 0.48, 0.52] } } }); vial.root.position.copy(lift).add(V(0, -0.088, 0)); vial.root.rotation.set(0, 0.05, 0.06); vial.at(t, { glow: 1.0 + 0.15 * Math.sin(t * 5) }); const h = copy.head(); F.lamp(1, lift.clone().add(V(0.03, 0.02, -0.10)), 0.055, '#ffb560', 1.0); F.rimFor(h, { k: 0.45, key: 0.5, face: 0.5, rim: 1.6, color: '#eaf3ff', rimColor: ICE });
    F.focus(h, 0.9); F.cam(t, [0.100, 1.600, lerp(-2.98, -3.06, smooth(k))], [0.098, 1.570, -4.0], { fov: 33, hand: 0.002, focus: mixV(lift, h, ss(0.75, 1.15, age)) }); return { exposure: 0.96, bloom: 0.66, dof: 0.34, sat: 1.0, vig: 0.46 };
  });

  // ---- 22  she says it to the wall ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const c23 = Q('z4', 0.665), ALONE = V(0.20, 0, -0.30);
  F.shot(T('z4'), c23, (t, k, age) => {
    dusk(t); const run = keys(t, [[T('z4'), 0.30], [T('z4') + 1.5, 1], [99, 1]]); crack.at(t, { run, k: 1.6, x: -6.0, flash: 1 - ss(0.95, 1, run) }); she(t, { ...xyz(ALONE), yaw: -HALF + 0.86, look: V(-1.7, 1.42, 1.10), lookK: 0.7, say: 0.62 * say('zyn', t), face: { cold: 0.35, BRW_Sorrow: 0.20 }, stars: 0.5, aura: 0.2 }); const h = copy.head(); tear.at(0.13 * ss(0.9, 1.5, age));
    F.lamp(1, V(0.05, 1.75, -1.35), 0.16 * (0.4 + 0.6 * run), '#cfe6ff', 1.6); F.lamp(3, V(-0.55, 1.35, 0.45), 0.10, '#9dffa0', 1.8); F.rimFor(h, { k: 0.95, key: 0.80, face: 0.7, rim: 2.2, color: '#c4d6ff', rimColor: '#d8ecff', side: -1 }); F.focus(h, 1.3);
    const e = smooth(k); F.cam(t, [lerp(0.60, 0.33, e), 1.445, lerp(0.92, 1.00, e)], [lerp(0.045, 0.030, e), 1.435, -0.34], { fov: 37, hand: 0.004, focus: h }); return { exposure: 1.0, bloom: 0.85, dof: 0.12, vig: 0.56, sat: 0.98, tint: '#e8effd' };
  });
  // ---- 23  not away, nearer -------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const FACED = V(0.27, 0, -0.33), CLOSE = V(0.235, 0, 0.090);
  F.shot(c23, T('m2'), (t, k, age) => {
    dusk(t, { watch: false, bare: true }); const near = ss(0.0, 0.50, age), up = ss(0.40, 0.86, age); she(t, { ...xyz(FACED), yaw: -0.24, look: V(0.12, 1.45, 0.20), lookK: 0.8, say: 0.62 * say('zyn', t), face: { cold: 0.25, BRW_Sorrow: 0.30, wet: 0.8 }, stars: 0.5, aura: 0.2, spark: 1.4 }); const g = copy.head(); tear.at(lerp(0.16, 0.58, ss(0.35, 1.5, age)));
    const o = { ...xyz(CLOSE.clone().add(V(0.0, 0, 0.16).multiplyScalar(1 - near))), yaw: PI + 0.30, pose: 'stand', wind: 0, look: g, lookK: 0.85, face: { BRW_Sorrow: 0.75, soft: 0.35, wet: 0.7, MTH_Down: 0.10 }, tilt: -0.05 }; meera.at(t, { ...o, quick: true }); const cheek = meera.onFace(0.046, -0.050, 0.030).add(V(-0.02, -0.16, 0.0).multiplyScalar(1 - up)); grip(meera, t, o, 'left', cheek, { f: [0.45, 0.78, -0.10], n: [0.62, -0.15, -0.7], p: [-0.7, -1, 0.1], c: [0.55, 0.92, 0.96, 0.86, 0.02] }, (who, side) => P.fingerEnd(who, 'little', side)); things.at();
    F.lamp(1, V(-0.20, 1.75, -1.25), 0.20, '#cfe6ff', 2.2); F.lamp(3, V(-0.35, 1.30, 0.45), 0.05, '#9dffa0', 1.4); F.rimFor(g, { k: 0.95, key: 0.95, face: 0.85, rim: 0.7, side: -1, color: '#eaf2ff', rimColor: '#d8ecff' }); F.rimFor(meera.head(), { k: 0.80, key: 0.75, rim: 0.6, face: 0.7, color: '#ffe0c8', rimColor: '#b8d0ff' }); F.focus(V(0.25, 1.4, -0.12), 1.0);
    F.cam(t, [lerp(-0.86, -0.80, smooth(k)), 1.49, lerp(0.30, 0.27, smooth(k))], [0.250, 1.390, -0.125], { fov: 44, hand: 0.003, focus: mixV(g, meera.head(), 0.6 * pulse(age, 0.55, 1.35, 0.2)) }); return { exposure: 0.98, bloom: 0.66, dof: 0.18, vig: 0.58, sat: 1.0, tint: '#e8effd' };
  });

  // ---- 24  a word that she does not have --------------------------------------------------------------------------------------------------------------------------------------------------------
  const asked = E('m2'), STILL = V(0.10, 0, -0.30);
  F.shot(T('m2'), Math.max(tail, ctx.script.duration) + 1, (t, k, age) => {
    const run = lerp(0.58, 0.80, ss(0.15, 1.15, age)), hand = ss(asked - 0.22, asked + 0.60, t), away = ss(asked + 0.86, asked + 1.38, t), out = ss(asked + 1.42, asked + 1.95, t), took = ss(asked + 0.60, asked + 0.80, t), sees = ss(asked + 0.92, asked + 1.22, t); dusk(t, { bare: true }); crack.at(t, { run: 1, k: 1.0, x: -3.4 });
    const o = { ...xyz(STILL), yaw: 0.10, look: V(0.16, 1.485, 1.4), lookK: 0.95, stars: 0.55, aura: 0.15, spark: 1.5, face: [{ cold: 0.25, BRW_Sorrow: 0.15 }, { BRW_Sorrow: 0.55, BRW_Surprised: 0.30, MTH_A: 0.05, wet: 1 }, sees], blink: pulse(t, asked + 0.20, asked + 0.46, 0.10), tilt: 0.05 * sees }; she(t, { ...o, quick: true });
    const eyes = V(0.16, 1.485, 1.4), rest = copy.onFace(-0.105, -0.300, 0.120), spot = copy.onFace(-0.040, -0.058, 0.026), show = copy.onFace(-0.058, -0.066, 0.105), want = mixV(mixV(rest, spot, hand), show, away), look = mixV(eyes, show, sees);
    const at = { ...o, look, lookK: lerp(0.95, 0.55, sees) }, h0 = { f: [0.42, 0.88, lerp(-0.25, 0.05, away)], n: [lerp(0.55, 0.80, away), -0.15, lerp(-0.80, -0.45, away)], p: [-0.7, -1, 0.1], c: [0.45, 0.06, 0.62, 0.74, 0.82] }; let tip = null; if (hand > 0.001) tip = grip({ at: (tt, oo) => she(tt, oo), part: (b) => copy.part(b) }, t, at, 'right', want, h0, (who, side) => P.fingerEnd(who, 'index', side)); else she(t, at);
    tear.at(run, 1, took); const g = copy.head(); if (tip) wet.at(tip.clone().add(V(0.002, 0.003, 0.004)), took, V(0.1, 0, 1));
    F.lamp(1, V(-0.20, 1.80, -1.20), 0.34, '#cfe6ff', 2.4); F.lamp(3, V(0.52, 1.40, 0.10), 0.085 * (1 - out), '#8dff9a', 1.4); F.rimFor(g, { k: 0.95, key: lerp(1.0, 0.92, out), face: 0.95, rim: lerp(2.0, 2.7, out), color: '#eaf2ff', rimColor: '#dcf0ff', side: -1 }); F.focus(g, 0.8);
    const e = smooth(clamp(age / 3.6)); F.cam(t, [lerp(0.155, 0.145, e), 1.475, lerp(0.48, 0.43, e)], [0.086, g.y - 0.056, -0.22], { fov: 33, hand: 0.001, focus: mixV(g, tip || g, 0.35 * sees) }); return { exposure: lerp(1.10, 1.04, out), bloom: 0.75, dof: 0.26, vig: lerp(0.54, 0.64, out), sat: 0.98, tint: '#eef3fd' };
  });

  // On the small pictures the cost of each one goes to the log
  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; const looking = new URLSearchParams(location.search).get('w') !== '1080';
  return { ...done, frame: (t) => { info.reset(); const look = done.frame(t); if (looking) setTimeout(() => console.error(`t ${t.toFixed(2)} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return look; } };
}
const lerpC = (a, b, k) => a.map((x, i) => lerp(x, b[i], k)), mixC = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
// at home he carries no bag: the kit of his look is only the bag and its strap
function strip(p) { const kit = p.w.kitMat, g = p.root.children.find((o) => o.material === kit)?.geometry; for (const o of p.root.children.filter((q) => q.geometry === g)) p.root.remove(o); p.lines = p.lines.filter((q) => q.geometry !== g); }
