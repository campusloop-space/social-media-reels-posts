// Daksha, episode 9: Things I Must Not Forget. Her hiding place between giant roots, an hour before the hunters.
// The room: +z is the door with the curtain of starlight, -z the window with the dawn and the silver crack. In the talk scenes the camera
// stands on the +z side, Prince is left (-x), Daksha is right (+x). When the scouts come it changes to the -z side and looks at the door.
import * as THREE from 'three';
import { film } from '/cine/film.js';
import { jungle, nature as N } from '/cine/nature.js';
import { person, twoShot } from '/cine/people.js';
import { parrot, transform, cracks } from '/cine/beings.js';
import { V, lerp, clamp, smooth, ss, outBack } from '/lib.js';
import { sash as sashOf, laces, phone as phoneOf, beam as beamOf } from '/reels/dk-101-the-parrot-who-knew-my-name/props.js';
import { fewShadows } from '/reels/dk-102-do-not-laugh/props.js';
import { girl, softLips, eyeStars } from '/reels/dk-106-elbows/props.js';
import { livingFeather, cleanNails } from '/reels/dk-107-four-minutes-at-sunset/props.js';
import { shelter, bigLeaf, scout, thorn, thread, dewdrop } from './props.js';

const WARM = '#ffe6c4', SKIN_RIM = '#8fd6ff', SILVER = '#cfe4ff', TORCH = '#ffe9c8', HALF = Math.PI / 2, UP = V(0, 1, 0);
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t)), xyz = (p) => ({ x: p.x, y: p.y, z: p.z });
const turned = (x, y, z, yaw) => V(x, y, z).applyAxisAngle(UP, yaw), eyesAt = (p, h = 1.5) => p.clone().add(V(0, h, 0));
// a look that travels from a to b, seen from the eyes at `from`: a head never jumps
const glide = (from, a, b, k) => { const way = (p) => p.clone().sub(from).normalize(); return way(a).lerp(way(b), clamp(k)).normalize().multiplyScalar(lerp(a.distanceTo(from), b.distanceTo(from), clamp(k))).add(from); };

export async function build(ctx) {
  const F = await film(ctx, { hour: 5 }), { T, end: E, part: Q } = F, say = (who, t) => F.saying(who, t), line = (id) => ctx.script.lines.find((l) => l.id === id);
  const home = F.own(shelter(F)), G = home.ground, on = (x, z) => V(x, G(x, z), z), way = F.own(jungle(F)), rift = F.own(cracks(F));
  const prince = F.own(softLips(await person(F, 'prince'))), her = F.own(await girl(F)), bird = F.own(parrot(F)), sash = sashOf(bird), eyes = eyeStars(bird), change = F.own(transform(F)); fewShadows(bird.root, 6); cleanNails(prince);
  const grey = []; for (let i = 0; i < 3; i++) grey.push(F.own(await scout(F, { seed: i, tall: [1.10, 1.13, 1.07][i] })));
  const L = Object.fromEntries(['prince', 'ears', 'shoe', 'plate', 'laugh', 'graph', 'fine', 'blank'].map((n) => [n, F.own(bigLeaf(n))])), lie = F.own(bigLeaf('lie', { wet: true, alive: true })), last = F.own(bigLeaf('blank', { wet: true, alive: true })), strings = [0, 1, 2, 3, 4, 5].map(() => F.own(thread()));
  const plume = F.own(livingFeather(F)), pen = F.own(thorn()), drops = [0, 1].map(() => F.own(dewdrop())), phone = F.own(phoneOf()), beam = F.own(beamOf());

  // ---- the light of the room ------------------------------------------------------------------------------------------------------
  // cold 0: gold of the leaves in the violet of dawn; cold 1: silver. dim: everything goes down
  let hung = {}; const LAMPS = [V(0.1, 3.8, -1.7), V(-0.1, 3.9, 0.9)], bare = LAMPS.map((p) => [p, p.clone().add(V(0, 0.1, 0)), 0.95]); // no leaf hangs near a lamp: it would burn white
  const room = (t, o = {}) => {
    const c = o.cold ?? 0, dim = o.dim ?? 1; F.sky({ hour: 5.0, moon: 0, light: o.light ?? [0.30, 0.52, -1], clouds: 0.3 }); F.fog({ ...home.air, ...(o.air || {}) });
    hung = { leafT: t, silver: 0, crack: 0, glow: lerp(0.40, 0.12, c) * dim, near: false, ...o }; home.at(t, hung); const l = F.film.lights;
    l.sun.intensity *= (o.sun ?? 0.9) * dim; l.hemi.intensity *= (o.hemi ?? 0.55) * dim; l.fill.intensity *= (o.fill ?? 0.45) * dim; F.scene.environmentIntensity *= (o.env ?? 0.45) * dim; const gold = (o.warm ?? 1) * dim * (1 - c); F.lamp(2, LAMPS[0], 0.32 * gold + 0.40 * c * dim, c > 0.5 ? '#bcd4ff' : '#ffc873', 5.5); F.lamp(3, LAMPS[1], 0.24 * gold + 0.30 * c * dim, c > 0.5 ? '#bcd4ff' : '#ffd28a', 5); N.nBoost.value = o.boost ?? 1.2; N.nShade.value.set(...(c > 0.5 ? [0.50, 0.66, 1.1] : [0.72, 0.66, 1.0]));
  };
  way.root.traverse((o) => { if (o.isInstancedMesh && o.count > 900) o.count = Math.round(o.count * 0.5); });
  const people = [prince, her], vec = (p) => (p.isVector3 ? p : V(...p));
  // the camera: leaves between the lens and the face, and leaves inside a head, are left out
  const view = (t, from, look, { free = 0.17, keep = [], ...o } = {}) => { F.cam(t, from, look, o); home.crowd.at(hung.leafT, { ...hung, clear: [[vec(from), vec(o.focus?.isVector3 ? o.focus : look), free], ...people.filter((p) => p.root.visible).map((p) => [p.head(), p.head().add(V(0, 0.12, 0)), 0.24]), ...bare, ...keep] }); };
  const around = (t, p, d, a, h, { shift = V(), ...o } = {}) => view(t, [p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d], p.clone().add(shift), { fov: 30, hand: 0.004, focus: p.clone(), ...o });
  const he = (t, p, o = {}) => prince.at(t, { ...xyz(p), pose: 'stand', wind: 0.08, ...(o.walk || o.blend ? { pose: undefined } : {}), ...o });
  const she = (t, p, o = {}, shine = {}) => { her.at(t, { ...xyz(p), wind: 0.10, ...o }); if (!o.quick) her.shine(t, shine.k ?? 1, { lamp: 0.8, sparks: 0.6, halo: 0.7, ...shine }); return her; };
  const hisFace = (o = {}) => F.rimFor(prince.head(), { k: 0.8, key: 0.85, face: 0.55, rim: 1.5, color: WARM, rimColor: SKIN_RIM, ...o }), herFace = (o = {}) => her.lit({ color: WARM, rimColor: '#a8e8d8', ...o });
  // a leaf that somebody holds like a passport: the palm behind it, the thumb in front. p: the middle of the writing, eye: who reads it. It returns the hand
  const held = (leaf, t, p, eye, { up = UP, size = 0.19, side = 1, low = 0.44, in: x0 = 0.10, flat = 0, deep = 0.036, ...o } = {}) => { // flat 1: the hand comes from the side, 0: from below
    leaf.at(t, { p, face: eye.clone().sub(p), up, size, ...o }); const z = eye.clone().sub(p).normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(), x = y.clone().cross(z), grab = p.clone().addScaledVector(y, -size * low).addScaledVector(x, side * size * x0);
    return { to: grab.clone().addScaledVector(y, lerp(-0.080, -0.052, flat)).addScaledVector(z, -deep).addScaledVector(x, side * lerp(0.030, 0.066, flat)), f: y.clone().multiplyScalar(lerp(1, 0.62, flat)).addScaledVector(x, -side * lerp(0.30, 0.80, flat)), n: z.clone(), p: V(0, -1, 0).addScaledVector(x, side * lerp(0.5, 1.6, flat)).addScaledVector(z, 0.3), c: [0.42, 0.03, 0.05, 0.08, 0.14] };
  };
  // a leaf that hangs on its own thread
  const hangs = (i, leaf, t, p, face, o = {}) => { leaf.at(t, { p, face, ...o }); strings[i].at(leaf.stem(), leaf.stem().add(V(0.02, 1.9, -0.02))); };

  // ---- the open lace of his shoe: asked from the body once --------------------------------------------------------------------------
  const KNEEL = on(0.02, 0.62), SHOE_YAW = 0.35; prince.at(0, { ...xyz(KNEEL), yaw: SHOE_YAW, pose: 'crouch', lean: [0.22, 0, 0] });
  const foot = prince.part('footL'), toe = prince.part('toeBaseL'), dir = toe.clone().sub(foot).setY(0).normalize(), out = V(dir.z, 0, -dir.x), skin = [];
  { const v = V(); prince.root.traverse((o) => { if (!o.isMesh || !o.getVertexPosition || o.userData.ink) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).sub(foot); const f = v.dot(dir), s = v.dot(out); if (Math.abs(s) < 0.07 && f > -0.04 && f < 0.24 && v.y < 0.06) skin.push([f, s, v.y + foot.y]); } }); }
  const onShoe = (f, s, up = 0.004) => { let y = -9; for (let R = 0.008; y < -8 && R < 0.05; R *= 1.6) for (const [a, b, h] of skin) if (Math.hypot(a - f, b - s) < R && h > y) y = h; return foot.clone().addScaledVector(dir, f).addScaledVector(out, s).setY(Math.max(y, G(foot.x, foot.z)) + up); };
  const onFloor = (f, s, up = 0.006) => { const p = foot.clone().addScaledVector(dir, f).addScaledVector(out, s); p.y = G(p.x, p.z) + up; return p; }, cross = (m) => [onShoe(0.146, -0.022 * m, 0.008), onShoe(0.134, 0, 0.011 + 0.002 * m), onShoe(0.122, 0.026 * m, 0.009), onShoe(0.110, 0, 0.012 + 0.002 * m), onShoe(0.098, -0.026 * m, 0.010)];
  const lace = F.own(laces([[...cross(1), onShoe(0.104, -0.046, 0.008), onFloor(0.118, -0.078), onFloor(0.165, -0.092), onFloor(0.205, -0.060), onFloor(0.262, -0.078)], [...cross(-1), onShoe(0.100, 0.047, 0.008), onFloor(0.112, 0.082), onFloor(0.150, 0.118), onFloor(0.196, 0.098), onFloor(0.222, 0.054), onFloor(0.270, 0.050)]]));

  // ==== 1  her eyes: a leaf with his name, and he himself behind it ==================================================================
  const c1 = Q('n1', 0.47), HERS = on(0.62, -0.46), HIS = on(-0.62, -0.30), H1 = yawTo(HIS, HERS), D1 = yawTo(HERS, HIS);
  const AMAZED = { worried: 0.35, BRW_Surprised: 0.55, BRW_Sorrow: 0.3, wet: 0.6, spark: 1.6 };
  const rackOf = (age) => smooth((age - 1.0) / 0.4);
  F.shot(0, c1, (t, k, age) => {
    room(t, { near: true }); he(t, HIS, { yaw: H1, look: eyesAt(HERS, 1.44), face: AMAZED, blink: pulse(t, 0.40, 0.58, 0.06) + pulse(t, 1.42, 1.60, 0.06), tilt: 0.05 * rackOf(age), lean: [0.05, 0, 0] });
    const eye = V(HERS.x - 0.02, HERS.y + 1.44, HERS.z), f = turned(0, 0, 1, D1), r = turned(-1, 0, 0, D1), e = smooth(k), rack = smooth((age - 0.86) / 0.32), p = eye.clone().addScaledVector(f, 0.42 - 0.02 * e).addScaledVector(r, -0.020 - 0.016 * rack).add(V(0.0, -0.028 - 0.022 * rack - 0.006 * Math.sin(t * 2.1), 0));
    const up = V(0, 1, 0).addScaledVector(r, 0.10), back = eye.clone().sub(p).normalize(); L.prince.at(t, { p, face: back.clone().addScaledVector(r, 0.10), up, size: 0.116, lift: 0.10, bend: 0.5 });
    const h = { to: p.clone().add(V(0, -0.158, 0)).addScaledVector(r, 0.045).addScaledVector(back, 0.020), f: V(0, 1, 0).addScaledVector(r, -0.24).addScaledVector(f, 0.10), n: f.clone(), p: V(0, -1, 0).addScaledVector(r, 0.7), c: [0.35, 0.10, 0.12, 0.16, 0.24] };
    she(t, HERS, { yaw: D1, lean: [0.06, 0, 0], hands: { right: h }, stars: 1, sleeve: 0.12, blink: 0 }, { at: p.clone().addScaledVector(f, -0.12).add(V(0, -0.1, 0)), lamp: 0.22, reach: 1.6, sparks: 0, halo: 0 });
    F.focus(p, 1.2); hisFace({ key: 1.1, face: 0.7 }); F.rimFor(h.to, { k: 0.4, key: 0.7, face: 0.6, rim: 1.5, color: WARM, rimColor: '#a8ffd0', reach: 0.8 });
    view(t, eye.clone().addScaledVector(f, 0.03), eye.clone().addScaledVector(f, 1).addScaledVector(r, 0.035).add(V(0, -0.080, 0)), { fov: 45 - 2.5 * e, hand: 0.006, focus: lerp(0.40, prince.head().distanceTo(eye) - 0.03, rack), free: 0.25, keep: [[p, prince.head(), 0.25]] }); return { exposure: 1.2, bloom: 0.75, dof: 0.20, vig: 0.5 };
  });

  // ==== 2  she checks him like a passport ============================================================================================
  F.shot(c1, T('n2'), (t, k, age) => {
    room(t, { near: true }); const up1 = smooth((age - 0.38) / 0.18), dn = smooth((age - 0.98) / 0.16), up2 = smooth((age - 1.62) / 0.2), see = up1 * (1 - dn) + up2, him = eyesAt(HIS, 1.55), eye = eyesAt(HERS, 1.44), f = turned(0, 0, 1, D1), r = turned(-1, 0, 0, D1);
    const p = eye.clone().addScaledVector(f, 0.33).addScaledVector(r, 0.02).add(V(0, -0.015, 0)), h = held(L.prince, t, p, eye, { size: 0.15, lift: 0.10, deep: 0.020, low: 0.40 });
    she(t, HERS, { yaw: D1, hands: { right: h }, look: glide(eye, p, him, see), lookK: 0.62, gaze: [0, lerp(-0.10, 0.05, see)], tilt: 0.05 * up2 - 0.02, face: { determined: 0.35, BRW_Surprised: 0.15 + 0.35 * up2, MTH_Down: 0.25, spark: 1.4 }, blink: pulse(age, 0.90, 1.06, 0.06) + pulse(age, 1.50, 1.66, 0.06), stars: 0.4 }, { lamp: 0.2 });
    he(t, HIS, { yaw: H1, quick: true }); prince.root.visible = false; const m = her.head(); F.focus(m, 1); herFace(); around(t, m, lerp(1.14, 1.07, k), -0.62, 0.02, { fov: 35, shift: V(-0.10, -0.11, 0) }); return { exposure: 1.2, bloom: 0.7, dof: 0.26 };
  });

  // ==== 3  he has run all night ======================================================================================================
  const c3 = Q('n2', 0.60);
  F.shot(T('n2'), c3, (t, k, age) => {
    F.sky({ hour: 4.6, moon: 0, light: [-0.25, 0.55, 1], clouds: 0.25 }); F.fog({ ...way.air, density: 0.017 }); way.at(t, { frame: 0.5, fireflies: 0.6, wind: 1.6 }); const l = F.film.lights; l.sun.intensity *= 0.9; l.hemi.intensity *= 0.42; l.fill.intensity *= 0.35; F.scene.environmentIntensity *= 0.42; N.nBoost.value = 1.25; N.nShade.value.set(0.42, 0.66, 1.2);
    const v = 4.0, z = 2.6 - age * v, x = lerp(0.1, -0.25, clamp((2.6 - z) / 5)), g = way.ground(x, z), p = V(x, g, z), over = pulse(age, 0.35, 1.25, 0.25), swing = Math.sin(age * 13);
    rift.at(3 + t, { dir: V(0.12, 0.36, 1), spread: 1.0, width: 0.9, light: 1.2, color: '#a8dcff', roll: 0.3 });
    const palm = V(x + 0.13, g + 1.08 + 0.06 * swing, z - 0.38), fist = V(x - 0.14, g + 1.19 - 0.05 * swing, z - 0.30);
    prince.at(t, { ...xyz(p), yaw: Math.PI, walk: v, dist: age * v, lean: [0.16, 0, 0], look: V(x + 0.5 - 1.0 * over, g + 1.9, z - 4), lookK: 0.8, turn: 0.35 * over, wind: 1.2, face: { determined: 0.35, scared: 0.45, MTH_O: 0.15, wet: 0.7 }, hands: { right: { to: palm, f: V(0, 0.30, -0.9), n: V(-0.3, 0.7, 0.4), p: V(0.3, -1, 0.2), c: [0.45, 0.4, 0.5, 0.6, 0.7] }, left: { to: fist, f: V(0.45, 0.8, -0.3), n: V(0.3, 0.1, 0.9), p: V(-0.4, -1, 0.3), c: [0.6, 0.75, 0.85, 0.95, 1] } } });
    prince.hold(phone, 'right'); phone.at(1); const q = phone.out(); beam.at(t, q, q.clone().add(V(0.35 + 0.1 * swing, -0.55, -2.6)), { wide: 0.5, k: 0.5 }); F.lamp(1, q.clone().add(V(0, 0.05, -0.12)), 0.35, TORCH, 2.2);
    plume.at(t, { p: prince.hand('left').add(V(0.02, 0.05, -0.02)), up: V(-0.25, 1, 0.15), face: V(-0.1, 0.1, -1), glow: 0.05, size: 1.1, air: 1.5 }); F.focus(p.clone().setY(1.2), 3); F.rimFor(prince.head(), { k: 1.0, key: 0.9, face: 0.6, rim: 2.6, color: '#ffe9d0', rimColor: '#b8deff' });
    F.cam(t, [x - 0.42, g + 1.02, z - 1.75 - 0.15 * k], [x + 0.02, g + 1.42, z + 0.4], { fov: 47, hand: 0.045, roll: 0.02 * swing, focus: prince.head() }); return { exposure: 1.25, bloom: 0.8, dof: 0.14, streak: 0.2 };
  });

  // ==== 4  through the curtain, onto his knees =======================================================================================
  F.shot(c3, T('n3'), (t, k, age) => {
    room(t, { open: 1 - 0.75 * ss(0.35, 1.25, age), veil: 1.25, air: { density: 0.024 } }); const run = clamp(age / 0.42), down = smooth(clamp((age - 0.26) / 0.36)), up = smooth((age - 0.72) / 0.35), z = lerp(2.75, 1.35, 1 - (1 - clamp(age / 0.62)) ** 2), p = on(0.02, z);
    he(t, p, { yaw: Math.PI, blend: ['run', 'kneelBoth', down], walk: 3.4 * (1 - down) || undefined, dist: age * 3, lean: [0.26 * down + 0.16 * pulse(age, 0.3, 1.0, 0.25), 0, 0.05 * down], look: down > 0.6 ? V(0.1, lerp(0.7, 3.4, up), -1.2) : V(0, 1.2, -1), lookK: 0.8 * down, face: ['scared', { awe: 0.7, BRW_Sorrow: 0.3, MTH_O: 0.15, wet: 0.7 }, up], wind: 0.8 * (1 - run), blink: 0 });
    F.focus(V(0, 1.2, 1.2), 3.4); hisFace({ k: 1, key: 1.0, face: 0.7, rim: 2.4, rimColor: SILVER }); view(t, [0.42 - 0.06 * k, 0.36, -0.75 + 0.10 * k], [0.02, 1.50, 2.2], { fov: 60, hand: 0.008, roll: -0.02, focus: p.clone().setY(1.1), free: 0.3 }); return { exposure: 1.25, bloom: 0.85, dof: 0.10, vig: 0.5 };
  });

  // ==== 5  a parrot walks in under the leaves, and she becomes a woman ===============================================================
  const c5 = Q('n3', 0.60), LEFT = on(-0.50, 0.50), COMES = on(0.34, -0.62);
  F.shot(T('n3'), c5, (t, k, age) => {
    room(t, { veil: 1 }); const e = smooth(k), form = age - 0.42, SECS = 1.75, step = clamp(age / 0.6), b = on(lerp(0.66, COMES.x, step), lerp(-0.72, COMES.z, step)); change.at(form, { p: COMES, height: 1.57, bird: COMES.clone().add(V(0, 0.18, 0)), secs: SECS }); const seen = change.figure;
    if (form < 0.34) { bird.at(t, { ...xyz(b), y: b.y + 0.02 * Math.abs(Math.sin(age * 16)), yaw: lerp(-1.0, -0.65, step), scale: 1.7, glow: 0.7, stars: 1, wind: 0.1, look: eyesAt(LEFT, 0.9), crest: 0.4 }); sash.at(t, { on: true, lift: 0 }); eyes.at(t, 1); F.lamp(0, b.clone().add(V(0, 0.45, 0.3)), 0.35, '#c4ffb4', 3); } else F.lamp(0, COMES.clone().add(V(0, 0.9, 0.4)), 0.35 + 0.5 * change.light, '#c4ffb4', 4.5);
    if (seen > 0.01) she(t, COMES, { yaw: yawTo(COMES, LEFT) + 0.25, alpha: seen, stars: 0.9, aura: 1.6, look: eyesAt(LEFT, 0.95), lookK: 0.7, face: { soft: 0.6 }, blink: 1 - ss(0.3, 0.9, seen), sea: 0.5 }, { k: seen, lamp: 1.3, reach: 4 });
    he(t, LEFT, { yaw: yawTo(LEFT, COMES), pose: 'kneelBoth', look: COMES.clone().add(V(0, lerp(0.3, 1.45, smooth(clamp(form / 1.4))), 0)), face: 'awe', blink: 0 }); F.focus(COMES.clone().setY(0.9), 2.8); if (seen > 0.01) herFace({ k: 1.1 * seen }); F.rimFor(prince.head(), { k: 0.8, key: 0.5, face: 0.25, rim: 1.8, color: '#c4ffb4', rimColor: '#a8ffd0' });
    const a = lerp(0.30, 0.02, e), R = lerp(2.5, 3.0, smooth(clamp(age / 1.7))); view(t, [0.05 + Math.sin(a) * R, lerp(0.62, 1.20, e), -0.35 + Math.cos(a) * R], [lerp(0.10, 0.0, e), lerp(0.22, 1.12, smooth(clamp((age - 0.25) / 1.40))), -0.5], { fov: 47, hand: 0.008, focus: COMES.clone().setY(1.0), free: 0.3 }); return { exposure: 1.2, bloom: 0.9, dof: 0.12, vig: 0.5, flash: 0.10 * pulse(form, 0.9, 1.7, 0.3) };
  });

  // ==== 6  what she has written down: a shoe, a plate, a boy who laughs ==============================================================
  F.shot(c5, T('d1'), (t, k, age) => {
    room(t, { near: true }); const e = smooth(clamp(age / 1.4)), sway = (i) => 0.16 * Math.sin(t * 0.9 + i * 2.1), P = [V(-0.42, 1.60, 0.10), V(-0.12, 1.50, -0.12), V(0.20, 1.56, 0.02)], names = ['shoe', 'plate', 'laugh'];
    P.forEach((p, i) => hangs(i, L[names[i]], t, p, V(sway(i) + 0.05, 0.02, 1), { size: 0.20, lift: 0.12 + 0.16 * (i === 2) * e, bend: 0.6, up: V(0.05 * Math.sin(t * 0.7 + i), 1, 0) })); const x = lerp(-0.44, 0.18, e), last = P[2], m = lerp(0.76, 0.66, e);
    F.focus(V(x, 1.55, 0), 1.2); F.rimFor(V(x, 1.55, 0.02), { k: 0.5, key: 0.55, face: 0.4, rim: 1.2, color: WARM, rimColor: '#ffe9b0', reach: 1.2 }); view(t, [x - 0.03, 1.50, m], [x + 0.03 * e, 1.495, 0], { fov: 34, hand: 0.005, focus: V(x, 1.54, lerp(0.10, 0.02, e)), free: 0.42 }); return { exposure: 1.2, bloom: 0.7, dof: 0.24, last: last.x };
  });

  // ==== 7  two big ears. It is him. Do not bite ======================================================================================
  const HIM = on(-0.30, -0.36), SHE = on(0.28, -0.46), HY = yawTo(HIM, SHE), DY = yawTo(SHE, HIM);
  F.shot(T('d1'), T('d2'), (t, k, age) => {
    room(t, { near: true }); const bite = Q('d1', 0.52), low = smooth((t - bite - 0.55) / 0.35), at = smooth((age - 0.55) / 0.2), eye = eyesAt(SHE, 1.44), ear = smooth((t - bite - 0.75) / 0.35);
    he(t, HIM, { yaw: 0.62, quick: true }); const hd = prince.head(), up = hd.clone().add(V(0.215, 0.050, 0.05)), down = V(0.04, 1.12, -0.12), p = up.clone().lerp(down, low), lens = V(0.02, 1.4, 1.9), h = held(L.ears, t, p, eye.clone().lerp(lens, 0.72), { size: 0.165, lift: 0.12, side: 1 });
    he(t, HIM, { yaw: 0.62, look: glide(hd, p, eyesAt(SHE, 1.45), smooth((t - bite) / 0.25)), lookK: 0.6, tilt: -0.05, face: { worried: 0.4, BRW_Surprised: 0.6, MTH_Down: 0.3 }, blush: 0.5 * ear, blink: pulse(t, bite + 0.35, bite + 0.53, 0.07), hands: ear > 0 ? { right: { to: hd.clone().add(turned(-0.125, -0.13, 0.04, 0.62)).lerp(V(HIM.x - 0.2, 0.9, HIM.z + 0.1), 1 - ear), f: turned(0.10, 1, -0.05, 0.62), n: turned(1, 0, 0.1, 0.62), p: V(-0.6, -1, 0), c: [0.3, 0.2, 0.5, 0.7, 0.8], k: smooth(ear * 2.5) } } : null });
    she(t, SHE, { yaw: DY + 0.55, look: glide(eye, hd, p, 1 - at * (1 - pulse(t, bite - 0.35, bite + 0.0, 0.12))), lookK: 0.75, tilt: 0.10 * pulse(age, 0.4, 1.3, 0.25), nod: 0.10 * pulse(t, bite + 0.30, bite + 0.75, 0.18), face: { determined: 0.45, BRW_Surprised: 0.15, soft: 0.2 * low }, say: say('daksha', t), hands: { right: h }, blink: pulse(age, 0.45, 0.6, 0.06) });
    const m = prince.head().lerp(her.head(), 0.5); F.focus(m, 1.8); hisFace({ side: -1 }); herFace({ side: 1 }); view(t, [m.x + 0.02, m.y - 0.02, m.z + lerp(2.12, 2.00, smooth(k))], [m.x, m.y - 0.19, m.z], { fov: 36, focus: m }); return { exposure: 1.2, bloom: 0.7, dof: 0.18 };
  });

  // ==== 8  he says: I am fine ========================================================================================================
  F.shot(T('d2'), T('a1'), (t, k, age) => {
    room(t, { near: true }); const f0 = Q('d2', 0.80), up = smooth((t - f0) / 0.30), soft = smooth((t - f0 - 0.35) / 0.5), eye = eyesAt(SHE, 1.44), f = turned(0, 0, 1, DY), r = turned(-1, 0, 0, DY), read = Math.sin(age * 4.2) * 0.10 * (1 - up), him = eyesAt(HIM, 1.55);
    const p = eye.clone().addScaledVector(f, 0.33).addScaledVector(r, 0.02).add(V(0, -0.050 - 0.05 * soft, 0)), h = held(L.fine, t, p, eye, { size: 0.16, lift: 0.10, deep: 0.020, low: 0.40 });
    she(t, SHE, { yaw: DY, hands: { right: h }, look: glide(eye, p, him, up), lookK: 0.60, gaze: [read, lerp(-0.10, 0.06, up)], tilt: 0.09 * soft, face: [{ determined: 0.35, BRW_Surprised: 0.15 }, { sad: 0.45, soft: 0.45, BRW_Sorrow: 0.35, wet: 0.7 }, soft], say: say('daksha', t), blink: pulse(t, f0 - 0.05, f0 + 0.12, 0.06), stars: 0.4 }, { lamp: 0.2 });
    he(t, HIM, { yaw: HY, quick: true }); prince.root.visible = false; const m = her.head(); F.focus(m, 1); herFace(); around(t, m, lerp(1.10, 0.93, smooth(k)), -0.46, 0.03, { fov: 35, shift: V(-0.115, -0.095, 0), hand: 0.003 }); return { exposure: 1.2, bloom: 0.72, dof: 0.27 };
  });

  // ==== 9  he pulls. She is not heavy. She has decided ===============================================================================
  F.shot(T('a1'), T('d3'), (t, k, age) => {
    room(t, { near: true }); const take = smooth(age / 0.28), go = smooth((age - 0.30) / 0.42), back = pulse(age, 0.72, 1.02, 0.10) * 0.05, stop = smooth((age - 1.05) / 0.35), D = on(0.34, -0.55), p = on(lerp(-0.38, -0.20, go), lerp(-0.30, 0.20, go) - back), tug = 0.012 * Math.sin(age * 26) * pulse(age, 0.70, 1.15, 0.12);
    const grip = V(lerp(0.02, 0.10, go) + tug, 1.02 + 0.03 * go, lerp(-0.30, -0.14, go) - back * 0.5), hy = lerp(HY, 0.12, go) + 0.55 * stop;
    she(t, D, { yaw: DY + 0.55, look: p.clone().add(V(0, 1.54, 0)), lookK: 0.8, lean: [0.05 * go, 0, 0], face: { soft: 0.35, sad: 0.25, BRW_Sorrow: 0.2 }, blink: pulse(age, 0.95, 1.12, 0.06), hands: { left: { to: grip.clone().add(V(0.055, 0.01, -0.045)), f: V(-0.75, -0.12, 0.65), n: V(-0.3, -0.85, -0.35), p: V(0.4, -1, -0.2), c: [0.35, 0.40, 0.44, 0.48, 0.52] } } });
    he(t, p, { yaw: hy, ...(go > 0.02 && go < 0.98 ? { blend: ['walk', 'stand', smooth(clamp((age - 0.62) / 0.25))], walk: 1.6, dist: go * 0.5 } : {}), lean: [0.16 * go * (1 - 0.6 * stop), 0, 0], look: glide(eyesAt(p), V(0.1, 1.4, 3), eyesAt(D, 1.44), age < 0.3 ? 1 - age / 0.3 * 0.7 : lerp(0.3, 1, stop) * (stop > 0 ? 1 : 1 - go) ), lookK: 0.8, face: [{ worried: 0.6, scared: 0.3 }, { worried: 0.7, BRW_Surprised: 0.4, MTH_Down: 0.35 }, stop], say: say('prince', t), hands: { left: { to: grip.clone().add(V(-0.050, 0.02, 0.050)), f: V(0.70, -0.10, -0.62), n: V(0.25, 0.85, 0.30), p: V(-0.3, -1, 0.1), c: [0.5, 0.55, 0.6, 0.65, 0.7], k: Math.max(0.01, take) } } });
    const m = prince.head().lerp(her.head(), 0.5); F.focus(m, 1.8); hisFace({ side: -1 }); herFace({ side: 1 }); view(t, [0.05, 1.36, m.z + 2.20], [0.09, 1.24, m.z], { fov: 38, hand: 0.012, focus: m }); return { exposure: 1.2, bloom: 0.7, dof: 0.16 };
  });

  // ==== 10  a question, as if it were about somebody else ============================================================================
  const c10 = Q('d3', 0.455), stopped = Q('d3', 0.36);
  F.shot(T('d3'), c10, (t, k, age) => {
    room(t, { near: true, leafT: Math.min(t, stopped), crack: 0.45 }); const one = outBack(clamp((age - 0.02) / 0.30)), eye = eyesAt(SHE, 1.44); she(t, SHE, { yaw: DY + 0.30, quick: true }); const hd = her.head(), y0 = DY + 0.30, tip = hd.clone().add(turned(0.165, -0.185, 0.12, y0)), rest = hd.clone().add(turned(0.16, -0.48, 0.16, y0));
    she(t, SHE, { yaw: y0, look: eyesAt(HIM, 1.55), lookK: 0.85, tilt: lerp(0.02, 0.17, smooth((age - 0.35) / 0.35)), face: { determined: 0.30, BRW_Surprised: 0.40, soft: 0.1 }, say: say('daksha', t), blink: pulse(age, 0.40, 0.56, 0.06), stars: 0.4, sleeve: [0.4, 1], seams: false, hands: { left: { to: rest.lerp(tip, one), f: turned(-0.12, 1, 0.05, y0), n: turned(-0.45, 0, 1, y0), p: V(0.7, -1, 0), c: [0.75, 0.02, 0.92, 1, 1] } } }, { sparks: t < stopped ? 0.6 : 0.3 });
    he(t, HIM, { yaw: HY, quick: true }); prince.root.visible = false; F.focus(hd, 1); herFace(); around(t, hd, 1.14, -0.44, 0.0, { fov: 32, shift: V(0.035, -0.10, 0), hand: 0.003 }); return { exposure: 1.2, bloom: 0.72, dof: 0.25 };
  });

  // ==== 11  the leaf with the three lines, and the crack behind it ===================================================================
  F.shot(c10, T('a2'), (t, k, age) => {
    room(t, { near: false, leafT: stopped, crack: 0.75 + 0.15 * k, crackDir: V(-0.03, 0.36, -1), dim: 0.9 }); const p = V(0.10, 1.60, -1.15); hangs(0, L.laugh, t, p, V(-0.12, 0.0, 1), { size: 0.21, lift: 0.20, bend: 0.5 }); const e = smooth(k);
    F.focus(p, 1.3); F.rimFor(p, { k: 0.5, key: 0.5, face: 0.4, rim: 1.6, color: WARM, rimColor: '#a8dcff', reach: 1.2 }); view(t, [lerp(0.34, 0.12, e), 1.47, -1.15 + lerp(0.92, 0.80, e)], [lerp(0.06, 0.08, e), 1.565, -1.15], { fov: 36, hand: 0.004, focus: p, free: 0.36, keep: [[p, V(-0.1, 2.6, -3.6), 0.30]] }); return { exposure: 1.2, bloom: 0.85, dof: 0.16 };
  });

  // ==== 12  my whole life ============================================================================================================
  F.shot(T('a2'), T('d4'), (t, k, age) => {
    room(t, { near: true, leafT: stopped, crack: 0.6 }); she(t, SHE, { yaw: DY, quick: true }); const eye = her.head(); he(t, HIM, { yaw: HY, look: eye, lookK: 0.9, nod: 0.03 * smooth((t - E('a2') + 0.1) / 0.3), face: { BRW_Sorrow: 0.55, sad: 0.25, determined: 0.15, wet: 0.9, spark: 1.6 }, say: say('prince', t), blink: 0 }); her.root.visible = false;
    const m = prince.head(); F.focus(m, 1); hisFace({ key: 0.95 }); F.lamp(0, eye.clone().add(V(-0.2, -0.2, 0.1)), 0.10, '#dcffc0', 1.6); around(t, m, lerp(0.90, 0.84, smooth(k)), 1.02, -0.02, { fov: 31, shift: V(0.0, -0.065, 0), hand: 0.002 }); return { exposure: 1.2, bloom: 0.65, dof: 0.28 };
  });

  // ==== 13  her thumb where the laugh would be =======================================================================================
  const PAIR = [-0.02, G(0, -0.41), -0.41], TOUCH = { at: PAIR, yaw: Math.PI, gap: 0.54, far: true };
  F.shot(T('d4'), T('d5'), (t, k, age) => {
    room(t, { near: true, leafT: stopped, crack: 0.6 }); const lay = smooth((age - 0.02) / 0.50), warm = smooth((age - 0.75) / 0.6);
    twoShot('cheek', t, her, prince, { ...TOUCH, a: { quick: true }, b: { quick: true } }); const wrist = prince.onFace(-0.088, -0.184 - 0.10 * (1 - lay), 0.014 + 0.18 * (1 - lay)), f = prince.faceDir(0.06, 0.80, -0.62), n = prince.faceDir(1, 0.10, -0.10);
    twoShot('cheek', t, her, prince, { ...TOUCH, a: { wind: 0.1, sleeve: [0.25, 1], face: { love: 0.4, sad: 0.45, wet: 0.8 }, say: say('daksha', t), stars: 0.5, blink: pulse(age, 1.55, 1.75, 0.07), hands: { left: { to: wrist, f, n, p: V(0.2, -1, 0.35), c: [0.02, 0.16, 0.18, 0.2, 0.24] } } }, b: { wind: 0.05, face: { BRW_Sorrow: 0.6, sad: 0.2, soft: 0.25 * warm, wet: 1, spark: 1.6 }, blush: 0.45 * warm, blink: pulse(age, 0.60, 0.95, 0.12) } });
    her.shine(t, 1, { lamp: 0.28, sparks: 0.5, halo: 0.6 }); const m = prince.head(); F.focus(m, 1.1); hisFace({ key: 0.9 }); around(t, m, lerp(1.02, 0.90, smooth(k)), 0.66, 0.0, { fov: 32, shift: V(0.030, -0.070, 0), hand: 0.002 }); return { exposure: 1.2, bloom: 0.72, dof: 0.22, vig: 0.5 };
  });

  // ==== 14  she has measured it ======================================================================================================
  const CHART = V(0.08, 1.60, -0.30);
  F.shot(T('d5'), T('a3'), (t, k, age) => {
    room(t, { near: true, crack: 0.6 }); const tall = smooth((age - 0.05) / 0.35), show = smooth((t - Q('d5', 0.50)) / 0.28), y0 = DY + 0.95; hangs(0, L.graph, t, CHART, V(-0.10 + 0.05 * Math.sin(t * 1.3), 0, 1), { size: 0.20, lift: 0.14 }); const S = on(0.46, -0.50); she(t, S, { yaw: y0, quick: true });
    const hd = her.head(), from = hd.clone().add(turned(0.05, -0.42, 0.20, y0)), tip = L.graph.edge(0.18, -0.62).add(V(0.150, -0.05, -0.02)), him = V(-0.55, 1.56, 0.25);
    she(t, S, { yaw: y0, sleeve: [1, 0.55], lean: [0.05 * (1 - tall) - 0.03 * tall, 0, 0], look: glide(hd, him, CHART, pulse(t, Q('d5', 0.50), Q('d5', 0.86), 0.2)), lookK: 0.75, nod: -0.05 * tall + 0.06 * pulse(t, E('d5') - 0.35, E('d5') + 0.05, 0.15), face: { determined: 0.55, BRW_Surprised: 0.20, MTH_Close: 0.1 }, say: say('daksha', t), blink: pulse(age, 0.15, 0.31, 0.06), hands: { right: { to: from.lerp(tip, show), f: V(-1, 0.18, 0.05), n: V(0.1, -0.5, 1), p: V(0.2, -1, 0.3), c: [0.7, 0.02, 0.9, 1, 1] } } });
    he(t, on(-0.62, 0.18), { yaw: yawTo(on(-0.62, 0.18), S), look: hd, lookK: 0.7, face: { worried: 0.4, BRW_Surprised: 0.3 }, lite: false }); F.focus(hd, 1.4); herFace(); hisFace({ key: 0.3, face: 0.2 }); view(t, [0.26, 1.50, 1.24], [0.245, 1.37, -0.45], { fov: 42, hand: 0.003, focus: hd }); return { exposure: 1.2, bloom: 0.7, dof: 0.18 };
  });

  // ==== 15  one dot ==================================================================================================================
  const c15 = E('a3') - 0.10;
  F.shot(T('a3'), c15, (t, k) => {
    room(t, { near: true, crack: 0.5 }); hangs(0, L.graph, t, CHART, V(0.05, 0, 1), { size: 0.20, lift: 0.18, bend: 0.35 }); const e = smooth(clamp(k * 1.1)), d = L.graph.edge(0.06, -0.392), c = CHART.clone().add(V(0, -0.005, 0)).lerp(d, e * 0.8);
    F.focus(CHART, 0.9); F.rimFor(CHART, { k: 0.5, key: 0.55, face: 0.4, rim: 1.2, color: WARM, rimColor: '#ffe9b0', reach: 1 }); view(t, [c.x + 0.02, c.y - 0.03, CHART.z + lerp(0.68, 0.45, e)], c.clone().add(V(0, lerp(-0.050, -0.035, e), 0)), { fov: 34, hand: 0.004, focus: CHART, free: 0.4 }); return { exposure: 1.18, bloom: 0.6, dof: 0.2 };
  });

  // ==== 16  she is the dot ===========================================================================================================
  F.shot(c15, T('n4'), (t, k, age) => {
    room(t, { near: true, crack: 0.5 }); const him = eyesAt(HIM, 1.55), up = smooth((t - E('d6') - 0.05) / 0.22), eye = eyesAt(SHE, 1.44), dotAt = V(0.0, 1.50, -0.30), warm = smooth((t - E('d6') - 0.18) / 0.3);
    she(t, SHE, { yaw: DY + 0.25, look: glide(eye, dotAt, him, up), lookK: 0.8, face: [{ determined: 0.3, soft: 0.2 }, { shy: 0.5, soft: 0.6, BRW_Surprised: 0.25 }, warm], blush: 0.45 * warm, say: say('daksha', t), blink: pulse(t, E('d6') + 0.0, E('d6') + 0.16, 0.06), stars: 0.45 }); const m = her.head(); F.focus(m, 1); herFace(); around(t, m, 0.90, -0.40, -0.01, { fov: 31, shift: V(0.012, -0.075, 0), hand: 0.002 }); return { exposure: 1.2, bloom: 0.75, dof: 0.28 };
  });

  // ==== 17  the roots turn silver ====================================================================================================
  F.shot(T('n4'), T('s1'), (t, k, age) => {
    const s = smooth(clamp((age - 0.10) / 1.8)); room(t, { silver: lerp(0.10, 0.97, s), cold: s, crack: 0.8, light: [0.2, 0.6, -1], glow: lerp(0.5, 0.25, s) }); const e = smooth(k), A = on(-0.34, -0.10), B = on(0.10, -0.32), up = V(0.2, lerp(1.6, 4.2, s), -2.2);
    he(t, A, { yaw: Math.PI - 0.35, look: up, lookK: 0.8, face: 'scared' }); she(t, B, { yaw: Math.PI + 0.25, look: up, lookK: 0.8, face: { worried: 0.5 }, stars: 0.4 }, { k: 1 - 0.4 * s }); F.focus(V(0, 1.6, -0.8), 3.4); F.rimFor(her.head(), { k: 1, key: 0.6, face: 0.4, rim: 2, color: '#dfe9ff', rimColor: SILVER });
    view(t, [0.10, lerp(1.10, 0.92, e), 1.95], [0.02, lerp(1.15, 2.70, e), -1.6], { fov: 60, hand: 0.010, roll: 0.02 * e, focus: V(0, 1.6, -0.6), free: 0.3 }); return { exposure: 1.2, bloom: 0.8, dof: 0.06, sat: lerp(1.05, 0.88, s), tint: null };
  });

  // ==== 18  three of them behind the starlight =======================================================================================
  const SV = { silver: 0.98, cold: 1, white: 1, crack: 0, glow: 0.16, air: { density: 0.016 } }, MEN = [[0.0, 3.10], [-0.47, 3.45], [0.49, 3.50]].map(([x, z]) => on(x, z)), WAIT = on(0.28, 0.72), STAY = on(-0.30, 0.10), LIT = { color: '#e8f0ff', rimColor: '#e6f0ff', key: 0.8, face: 0.55, rim: 2.2 };
  const men = (t, o = {}) => grey.forEach((g, i) => { g.at(t, { ...xyz(MEN[i]), yaw: Math.PI, look: V(WAIT.x, 1.5, WAIT.z), lookK: 0.5, line: i ? null : line('s1'), eyes: 0.8, lit: 0.62, lite: i > 0, ...o }); }), c18 = Q('s1', 0.40);
  F.shot(T('s1'), c18, (t, k) => {
    room(t, { ...SV, near: true }); men(t, { lite: true }); he(t, on(-0.50, 0.55), { yaw: 0.10, lite: true, look: V(0, 1.6, 3), lookK: 0.8, face: 'scared', lean: [0.02, 0, 0] }); she(t, on(0.48, 0.70), { yaw: -0.05, look: V(0, 1.6, 3), lookK: 0.8, face: 'empty' }, { k: 0.6 }); F.focus(V(0, 1.2, 2), 3.6); F.rimFor(her.head(), { ...LIT, k: 1 }); hisFace({ ...LIT, k: 1 });
    view(t, [-0.02, 1.30, -1.40], [0.0, 1.42, 2.8], { fov: 42, hand: 0.004, focus: V(0, 1.4, 2.6), free: 0.45 }); return { exposure: 1.1, bloom: 0.85, dof: 0.08, sat: 0.9 };
  });
  F.shot(c18, T('a4'), (t, k) => {
    room(t, { ...SV, veil: 0.7 }); men(t, { eyes: 1 }); const h = grey[0].head(); F.focus(h, 1.2); F.rimFor(h, { ...LIT, k: 0.9, key: 0.75, face: 0.45, rim: 1.4 }); view(t, [h.x + 0.10, h.y - 0.06, h.z - lerp(1.28, 1.12, smooth(k))], [h.x + 0.02, h.y - 0.085, h.z], { fov: 32, hand: 0.0, focus: h }); return { exposure: 1.1, bloom: 0.7, dof: 0.2, sat: 0.85 };
  });

  // ==== 19  two fingers on her sleeve ================================================================================================
  const S_YAW = 0.10; // she looks at the door; he stands behind her, a little left
  const waits = (t, o = {}, shine = {}) => she(t, WAIT, { yaw: S_YAW, face: 'empty', stars: 0.35, seams: false, ...o }, { k: 0.6, sparks: 0.3, ...shine });
  const c19 = E('a4') + 0.10;
  F.shot(T('a4'), c19, (t, k, age) => {
    room(t, { ...SV, near: true }); const w = Q('a4', 0.36), ask = smooth((t - w) / 0.4);     const NEAR = on(-0.06, 0.24); waits(t, {}); const g = her.part('upperArmR').lerp(her.part('lowerArmR'), 0.42).add(V(-0.050, 0.0, -0.01));
    he(t, NEAR, { yaw: yawTo(NEAR, WAIT) - 0.25, look: her.head(), lookK: 0.85, lean: [0.06, 0, 0], face: [{ worried: 0.7, scared: 0.2, wet: 1 }, { sad: 0.8, BRW_Sorrow: 0.3, wet: 1 }, ask], tears: 0.35 * ask, spark: 1.6, say: say('prince', t), blink: pulse(t, w - 0.22, w - 0.04, 0.07), hands: { left: { to: g.clone().add(V(-0.115, -0.015, -0.055)), f: V(0.90, 0.10, 0.42), n: V(0.35, -0.25, -0.90), p: V(-0.3, -1, -0.2), c: [0.50, 0.42, 0.66, 0.90, 1.0] } } });
    const h = prince.head(); F.focus(h, 1.1); hisFace({ ...LIT, key: 0.95 }); view(t, [-0.62, 1.50, 1.28], [h.x + 0.150, h.y - 0.15, h.z], { fov: 43, hand: 0.012, focus: h.clone() }); return { exposure: 1.15, bloom: 0.6, dof: 0.2, sat: 0.92 };
  });

  // ==== 20  no. A perfect face =======================================================================================================
  F.shot(c19, T('n5'), (t, k) => {
    room(t, { ...SV, near: true, air: { density: 0.012 } }); men(t); const eye = V(-0.02, 1.56, 0.02); waits(t, { yaw: Math.PI + 0.42, look: eye, lookK: 0.9, face: { empty: 1, spark: 0.9 }, say: say('daksha', t), blink: 0, stars: 0.22, wind: 0.02 }, { k: 0.35, sparks: 0 }); const h = her.head(); F.focus(h, 1); her.lit({ ...LIT, key: 0.9, face: 0.65, rim: 2.4 });
    view(t, [h.x - 0.30, h.y - 0.01, h.z - 0.80], [h.x - 0.01, h.y - 0.07, h.z], { fov: 31, hand: 0, focus: h }); return { exposure: 1.12, bloom: 0.7, dof: 0.24, sat: 0.88 };
  });
  // ---- she opens his fingers, one after the other
  const c20 = T('n5') + 1.05;
  F.shot(T('n5'), c20, (t, k, age) => {
    room(t, { ...SV, near: true }); const palm = V(0.02, 1.13, 0.42), a = [0.10, 0.34, 0.58, 0.80], open = a.map((x) => smooth((age - x) / 0.20)), who = (b) => he(t, STAY, { yaw: yawTo(STAY, WAIT), look: palm, face: 'sad', lean: [0.05, 0, 0], ...b, hands: { left: { to: palm.clone().add(V(-0.075, 0, -0.050)), f: V(0.84, 0.10, 0.55), n: V(-0.10, 1, -0.10), p: V(-0.3, -1, -0.3), c: [0.45 - 0.3 * open[3], ...open.map((q, i) => lerp(0.86, 0.10 + 0.04 * i, q))] } } }); who();
    const tips = ['index', 'middle', 'ring', 'little'].map((n) => prince.part(n + '3L')), at = clamp((age - 0.10) / 0.24, 0, 3), i = Math.floor(Math.min(at, 2.999)), tip = tips[i].clone().lerp(tips[i + 1], smooth(at - i)), away = smooth((age - 0.92) / 0.3), f = V(-0.62, -0.38, -0.68).normalize();
    waits(t, { yaw: Math.PI + 0.42, look: palm, sleeve: [0.2, 0.5], stars: 0.8, hands: { left: { to: tip.clone().addScaledVector(f, -0.128).add(V(0.0, 0.012 + 0.02 * Math.sin(Math.PI * (at - i)) + 0.10 * away, 0.0)), f, n: V(-0.35, -0.80, 0.40), p: V(0.5, -0.7, 0.5), c: [0.40, 0.14, 0.50, 0.72, 0.85] } } });
    F.focus(palm, 0.8); F.rimFor(palm.clone().add(V(0.05, 0.03, 0)), { ...LIT, k: 0.5, key: 0.8, reach: 1 }); view(t, [palm.x + 0.40, palm.y + 0.34, palm.z - 0.40], [palm.x + 0.030, palm.y + 0.020, palm.z + 0.035], { fov: 31, hand: 0.002, focus: palm }); return { exposure: 1.15, bloom: 0.6, dof: 0.2, sat: 0.9 };
  });

  // ==== 21  into the light ===========================================================================================================
  const c21 = Q('n5', 0.56);
  F.shot(c20, c21, (t, k, age) => {
    const u = age / (c21 - c20), z = 1.05 + age * 1.45, gone = ss(2.45, 3.1, z), shut = ss(1.15, 1.6, age), outL = 1 - ss(1.35, 1.85, age); room(t, { ...SV, white: outL, open: 0.95 * ss(0, 0.4, age) * (1 - shut), veil: lerp(0.18, 1, outL), dim: lerp(0.42, 1, outL), silver: 0.98 });
    he(t, STAY, { yaw: 0.10, look: V(0.05, 1.4, 3), face: 'sad', hands: { left: { to: V(0.02, lerp(1.10, 0.86, smooth(age / 1.2)), 0.42), f: V(0.35, -0.35, 0.85), n: V(0.5, -0.7, 0), p: V(-0.2, -1, -0.4), c: [0.2, 0.15, 0.2, 0.25, 0.3], k: 1 - 0.8 * smooth((age - 0.4) / 1.2) } } }); if (z < 3.6) she(t, on(lerp(0.24, 0.02, u), z), { yaw: 0, walk: 1.45, dist: age * 1.45 + 0.3, face: 'empty', alpha: 1 - ss(3.0, 3.5, z), lite: true }, { k: 0.4 * (1 - gone), sparks: 0 });
    F.focus(V(0, 1.2, 1.5), 3.6); hisFace({ ...LIT, k: 1, rim: 2.6 * outL + 0.5 }); view(t, [0.02, 1.30, -1.70 - 0.08 * k], [0.06, 1.38, 2.4], { fov: 44, hand: 0.006, focus: V(0, 1.3, 1.6), free: 0.45 }); return { exposure: lerp(0.95, 1.1, outL), bloom: 0.9, dof: 0.08, sat: 0.86, vig: 0.5 };
  });

  // ==== 22  he wants to throw one. It is his shoe ====================================================================================
  const DARK = { silver: 0.98, cold: 1, white: 0, veil: 0.35, dim: 0.62, crack: 0.2, glow: 0.10, near: true, sun: 1.1 };
  F.shot(c21, T('n6'), (t, k, age) => {
    room(t, { ...DARK }); const y0 = 0.25, tear = ss(0.18, 0.34, age), wind = smooth((age - 0.34) / 0.26), see = smooth((age - 0.86) / 0.22), low = smooth((age - 1.15) / 0.55), P0 = STAY; he(t, P0, { yaw: y0, quick: true }); const hd = prince.head();
    const lens = hd.clone().add(turned(0.45, 0.05, 1.1, y0)), hang = hd.clone().add(turned(-0.10, 0.17, 0.30, y0)), high = hd.clone().add(turned(-0.235, 0.115, 0.07, y0)), face = hd.clone().add(turned(-0.030, -0.088, 0.240, y0)), stem = hang.clone().lerp(high, wind * (1 - low)).lerp(face, low); // he holds it by the stem
    stem.x += 0.005 * Math.sin(age * 38) * (1 - low) * tear; const sway = 0.30 * Math.sin((age - 0.34) * 9) * Math.exp(-Math.max(0, age - 0.34) * 1.6) * tear, hangsBy = turned(sway, 1, 0, y0).normalize(); L.shoe.at(t, { p: stem.clone().addScaledVector(hangsBy, -0.480 * 0.165), face: lens.clone().sub(stem).setY(0.05), up: hangsBy, size: 0.165, lift: 0.26, bend: 0.45 }); if (tear < 1) strings[0].at(L.shoe.stem(), L.shoe.stem().add(V(0.02, 1.9, -0.02)));
    const f = turned(0.93, 0.22, 0.28, y0).normalize(), h = { to: stem.clone().addScaledVector(f, -0.128).add(V(0, 0.012, 0)), f, n: turned(0.25, -0.30, -0.92, y0), p: turned(-0.7, -1, 0, y0), c: [0.55, 0.48, 0.66, 0.86, 0.95] };
    he(t, P0, { yaw: y0, lean: [0.06 - 0.10 * wind * (1 - low) + 0.05 * low, 0.12 * wind * (1 - low), 0], look: glide(hd, V(0.3, 1.3, 3), L.shoe.root.position.clone(), Math.max(see, 1 - wind)), lookK: 0.62, gaze: [0, -0.06 * see], face: [{ anger: 0.55, sad: 0.4, wet: 1 }, { sad: 0.95, wet: 1 }, low], tears: 0.35 + 0.3 * low, blink: pulse(age, 1.25, 1.5, 0.09), hands: { right: h } });
    F.focus(hd, 1.1); hisFace({ color: '#dfe8ff', rimColor: SILVER, key: 0.9, rim: 1.8 }); around(t, hd, lerp(1.20, 1.06, smooth(k)), y0 + 0.40, 0.0, { fov: 36, shift: V(lerp(-0.095, -0.055, low), -0.105, 0), hand: 0.008 }); return { exposure: 1.2, bloom: 0.6, dof: 0.2, sat: 0.88, vig: 0.5 };
  });

  // ==== 23  one more leaf ============================================================================================================
  const c23 = Q('n6', 0.62), LEAF = onFloor(0.165, -0.185, 0.016);
  F.shot(T('n6'), c23, (t, k, age) => {
    room(t, { ...DARK, dim: 0.8 }); const come = smooth((age - 1.20) / 0.62), up = dir.clone().multiplyScalar(-0.8).addScaledVector(out, 0.45), c = onFloor(0.14, -0.105, 0.03), e = smooth(clamp(age / 1.3));
    last.at(t, { p: LEAF, face: V(0.06, 1, 0.10), up, size: 0.150, lift: 0.30, bend: -0.7, roll: -0.3 }); const spot = [last.edge(-0.16, -0.40), last.edge(0.14, -0.68)]; drops[0].at(spot[0].add(V(0, 0.002, 0)), UP, 0.0085); drops[1].at(spot[1].add(V(0, 0.002, 0)), UP, 0.0055);
    const touch = last.edge(0.30, -0.55).add(V(0, 0.012, 0)), from = touch.clone().addScaledVector(dir, -0.30).add(V(0, 0.42, 0)), f = V(0, -0.72, 0).addScaledVector(dir, 0.62).addScaledVector(out, 0.25).normalize(), tip = from.lerp(touch, come);
    he(t, KNEEL, { yaw: SHOE_YAW, pose: 'crouch', look: LEAF, lookK: 0.8, lean: [0.22, 0, 0], face: 'sad', hands: { right: { to: tip.addScaledVector(f, -0.165), f, n: V(0, -0.6, 0).addScaledVector(dir, -0.8), p: out.clone().multiplyScalar(-1).add(V(0, 0.4, 0)), c: [0.35, 0.18, 0.26, 0.36, 0.45] } } }); F.on(lace);
    F.focus(c, 0.9); F.lamp(1, c.clone().add(V(0, 0.75, 0)).addScaledVector(dir, 0.30), 0.85, '#dfe8ff', 2.0); F.lamp(0, LEAF.clone().add(V(0, 0.12, 0)), 0.018, '#ffd890', 0.9); view(t, c.clone().addScaledVector(dir, 0.70).addScaledVector(out, 0.05).add(V(0, 0.62, 0)), c.clone().addScaledVector(dir, 0.045).add(V(0, lerp(0.24, 0, e), 0)), { fov: 34, hand: 0.004, focus: LEAF }); return { exposure: 1.2, bloom: 0.6, dof: 0.18, sat: 0.92 };
  });
  F.shot(c23, T('d8'), (t, k, age) => {
    room(t, { ...DARK, dim: 0.85 }); const flip = smooth((age + 0.10) / 0.55), P0 = STAY, y0 = 0.10; he(t, P0, { yaw: y0, pose: 'kneelBoth', quick: true }); const hd = prince.head(), f = turned(0, 0, 1, y0), r = turned(-1, 0, 0, y0), p = hd.clone().addScaledVector(f, 0.42).add(V(0, -0.27, 0)), eye = hd.clone().add(V(0, 0.05, 0)), a = (1 - flip) * 1.35;
    const z = eye.clone().sub(p).normalize(), face = z.clone().multiplyScalar(Math.cos(a)).addScaledVector(r, Math.sin(a)), h = held(lie, t, p, eye, { size: 0.19, deep: 0.055, low: 0.52 }); lie.at(t, { p, face, up: UP, size: 0.19, lift: 0.34 }); he(t, P0, { yaw: y0, pose: 'kneelBoth', look: p, lookK: 0.6, hands: { right: h }, face: { sad: 0.6 } });
    drops[0].at(lie.edge(0.16, -0.30, 0.006), z, 0.006); F.focus(p, 0.9); F.lamp(1, p.clone().add(V(0.2, 0.5, 0.5)), 0.30, '#dfe8ff', 2.4); F.rimFor(p, { k: 0.5, key: 0.7, face: 0.5, rim: 1.4, color: '#fff0d8', rimColor: SILVER, reach: 1 }); view(t, eye.clone().addScaledVector(r, 0.10).addScaledVector(f, 0.09 + 0.05 * k).add(V(0, 0.10, 0)), p.clone().add(V(0, -0.035, 0)), { fov: 40, hand: 0.004, focus: p, free: 0.3 }); prince.root.visible = true; return { exposure: 1.2, bloom: 0.65, dof: 0.2, sat: 0.95 };
  });

  // ==== 24  before he came: she writes, and practises the face =======================================================================
  const c24 = Q('d8', 0.66), SEAT = on(0.10, -0.55), W_YAW = 0.25, NIGHT = { dim: 0.95, glow: 0.62, crack: 0.15, veil: 1, near: true };
  const sits = (t, o = {}, shine = {}) => she(t, SEAT, { yaw: W_YAW, pose: 'sitGround', seams: false, ...o }, { lamp: 0.7, ...shine });
  const others = (t) => [['shoe', -0.40, 1.02, -1.75], ['plate', 0.22, 1.17, -1.85], ['laugh', -0.14, 1.38, -2.15], ['ears', 0.30, 0.80, -1.60], ['graph', -0.74, 0.88, -1.60], ['fine', -0.42, 0.62, -2.00]].forEach(([n, x, y, z], i) => hangs(i, L[n], t, V(x, y, z), V(0.25 * Math.sin(t * 0.7 + i * 1.9), 0, 1), { size: 0.19, lift: 0.22 }));
  F.shot(T('d8'), c24, (t, k, age) => {
    room(t, NIGHT); others(t); sits(t, { quick: true }); const hd = her.head(), p = hd.clone().add(turned(0.02, -0.355, 0.33, W_YAW)), up = turned(0, 0.35, 1, W_YAW), face = turned(0, 1, -0.10, W_YAW), jot = Math.sin(age * 21) * 0.5 + Math.sin(age * 13) * 0.5; lie.at(t, { p, face, up, size: 0.19, lift: 0.4 }); const tip = lie.edge(-0.12 + 0.22 * clamp(age / 1.4), -0.60 + 0.012 * jot, 0.004), way2 = turned(-0.30, 0.8, -0.35, W_YAW).normalize(); pen.at(tip, way2);
    const g = tip.clone().addScaledVector(way2, 0.045); sits(t, { look: tip, lookK: 0.62, gaze: [0, -0.10], face: { sad: 0.55, BRW_Sorrow: 0.3, wet: 1 }, tears: 0.6, say: say('daksha', t), blink: pulse(age, 0.7, 0.9, 0.07), stars: 0.5, hands: { right: { to: g.clone().add(turned(-0.075, 0.02, -0.085, W_YAW)), f: turned(0.62, -0.28, 0.72, W_YAW), n: turned(0.55, -0.75, -0.25, W_YAW), p: turned(-0.6, -1, 0, W_YAW), c: [0.55, 0.50, 0.62, 0.8, 0.85] }, left: { to: lie.edge(0.42, -0.62).add(turned(0.075, -0.02, -0.06, W_YAW)), f: turned(-0.75, 0.05, 0.6, W_YAW), n: turned(0, 1, 0.1, W_YAW), p: turned(0.6, -1, 0, W_YAW), c: [0.4, 0.2, 0.25, 0.3, 0.35] } } });
    F.focus(hd.clone().lerp(p, 0.4), 1.4); herFace({ key: 0.9 }); view(t, [hd.x + 0.50, hd.y + 0.34, hd.z + 1.46], [hd.x + 0.05, hd.y - 0.31, hd.z + 0.10], { fov: 40, hand: 0.004, focus: hd, free: 0.26 }); return { exposure: 1.2, bloom: 0.75, dof: 0.2, vig: 0.5 };
  });
  F.shot(c24, 999, (t, k, age) => {
    const wipe = pulse(age, 0.30, 1.35, 0.32), stroke = smooth((age - 0.52) / 0.5), empty = smooth((age - 1.15) / 0.40), fade = smooth((age - 1.9) / 0.9); room(t, { ...NIGHT, glow: 0.62 - 0.30 * fade, dim: 0.95 - 0.12 * fade }); others(t); sits(t, { quick: true, lean: [-0.20, 0, 0] }); const hd = her.head(), lens = V(hd.x + 0.10, hd.y + 0.0, hd.z + 1.2);
    const cheek = her.onFace(0.050 + 0.035 * stroke, -0.052 - 0.012 * stroke, 0.055 - 0.02 * stroke), restH = hd.clone().add(turned(0.16, -0.46, 0.18, W_YAW)); sits(t, { lean: [-0.20, 0, 0], look: lens, lookK: 0.9, nod: 0.05 * (1 - empty), face: [{ sad: 0.65, wet: 1 }, { empty: 1, MTH_Close: 0.3, wet: 0.7, spark: 1.2 }, empty], tears: Math.max(0.55 * (1 - stroke), 0.50 * fade), say: say('daksha', t), blink: Math.max(pulse(age, 0.45, 1.12, 0.12), 0), stars: 0.45 - 0.15 * fade, hands: wipe > 0.001 ? { left: { to: restH.lerp(cheek.clone().add(her.faceDir(0.035, -0.075, 0.03).multiplyScalar(0.088)), wipe), f: her.faceDir(-0.45, 0.88, 0.05), n: her.faceDir(0.35, 0.15, 1), p: V(0.8, -1, 0), c: [0.4, 0.45, 0.5, 0.55, 0.6], k: smooth(wipe * 2) } } : null }, { k: 1 - 0.35 * fade, sparks: 0.6 });
    F.focus(hd, 0.9); herFace({ key: 0.78, face: 0.42, rim: 2.0 }); around(t, hd, lerp(1.00, 0.80, smooth(clamp(age / 3.0))), W_YAW - 0.10, 0.01, { fov: 31, shift: V(0, -0.055, 0), hand: 0.002, focus: hd }); return { exposure: 1.2, bloom: 0.8, dof: 0.27, vig: 0.5 };
  });

  // On the small pictures the cost of each one goes to the log
  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; const looking = new URLSearchParams(location.search).get('w') !== '1080';
  return { ...done, frame: (t) => { info.reset(); const look = done.frame(t); if (looking) setTimeout(() => console.error(`t ${t.toFixed(2)} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return look; } };
}
