// Daksha, episode 6: Elbows. The night of the falling stars at the lake, and the white archive of Veloria.
// Talk scenes: the camera stands on land or in the shallow water and looks at the lake (-z), Prince is left, Daksha is right.
// From the question about the end of the story on (a4) the camera stands over the water and looks at the shore: the moon now lights their faces.
import * as THREE from 'three';
import { film } from '/cine/film.js';
import { lake, nature as N } from '/cine/nature.js';
import { person, twoShot, CURLS } from '/cine/people.js';
import { parrot, transform } from '/cine/beings.js';
import { V, lerp, clamp, smooth, ss, outBack } from '/lib.js';
import { sash as sashOf } from '/reels/dk-101-the-parrot-who-knew-my-name/props.js';
import { fewShadows } from '/reels/dk-102-do-not-laugh/props.js';
import * as P from './props.js';

const MOON = [0.16, 0.30, -1], RADIANT = V(0.22, 0.66, -1), GREEN = '#8dffa6', WARM = '#ffe6c4', SILVER = '#cfe4ff', SKIN_RIM = '#8fd6ff', HALF = Math.PI / 2;
// a look that travels from point a to point b, seen from the eyes at `from`: a head never jumps from one target to the next
const glide = (from, a, b, k) => { const way = (p) => p.clone().sub(from).normalize(); return way(a).lerp(way(b), clamp(k)).normalize().multiplyScalar(lerp(a.distanceTo(from), b.distanceTo(from), clamp(k))).add(from); }, eyesAt = (p, h = 1.52) => p.clone().add(V(0, h, 0));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t)), xyz = (p) => ({ x: p.x, y: p.y, z: p.z });
const turned = (x, y, z, yaw) => V(x, y, z).applyAxisAngle(V(0, 1, 0), yaw); // a way in the frame of somebody who is turned by yaw

export async function build(ctx) {
  const F = await film(ctx, { hour: 22 }), { T, end: E, part: Q } = F, tail = ctx.script.endAt ?? ctx.script.duration;
  const shore = F.own(lake(F)), G = shore.ground, on = (x, z) => V(x, G(x, z), z), say = (who, t) => F.saying(who, t);
  const prince = F.own(P.softLips(await person(F, 'prince'))), her = F.own(await P.girl(F)), bird = F.own(parrot(F)), sash = sashOf(bird), eyes = P.eyeStars(bird); fewShadows(bird.root, 6);
  const change = F.own(transform(F)), fall = F.own(P.starfall()), drops = F.own(P.starsInWater()), lock = F.own(P.skyLock()), jump = F.own(P.splash(F)), pebble = F.own(P.flatStone()), hall = F.own(P.archive(F)), gem = F.own(P.crystal());
  const ROCK = V(-0.42, 0, -0.95), rock = F.own(P.boulder(ROCK.x, ROCK.z, G(ROCK.x, ROCK.z), 0.40));

  // ---- helpers ----------------------------------------------------------------------------------------------------------------
  const leafy = (() => { const l = new Set(); shore.root.traverse((o) => { if (o.material?.isMeshLambertMaterial) l.add(o.material); }); return [...l]; })();
  // Cost: ferns and bushes throw no shadow, the mirror of the lake leaves out what stands on this side. near: a close picture, without grass, flowers and mirror
  const kid = (i) => { const l = []; shore.root.children[i].traverse((o) => { if (o.isMesh) l.push(o); }); return l; }, meadow = [10, 13].map((i) => shore.root.children[i]), blades = kid(10).map((m) => [m, m.count]); [6, 7, 8, 9, 12].forEach((i) => kid(i).forEach((m) => { m.castShadow = false; })); shore.water.hide.push(...[0, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16].map((i) => shore.root.children[i]));
  const night = (t, o = {}, sky = {}) => {
    F.sky({ hour: 22, moon: MOON, clouds: 0.22, ...sky }); F.fog({ ...shore.air, color: shore.air.color.multiply(new THREE.Color(0.42, 0.50, 0.72)), ...(o.air || {}) }); shore.at(t, { frame: 0, glow: 1.5, reflect: !o.near, ...o }); meadow.forEach((m) => { m.visible = !o.near; }); blades.forEach(([m, n]) => { m.count = Math.round(n * 0.6); });
    const l = F.film.lights; l.sun.intensity *= o.sun ?? 0.8; l.hemi.intensity *= o.hemi ?? 0.45; l.fill.intensity *= o.fill ?? 0.4; F.scene.environmentIntensity *= o.env ?? 0.42; leafy.forEach((m) => m.color.set('#7f9fe6')); N.nBoost.value = o.boost ?? 1.25; N.nShade.value.set(0.42, 0.66, 1.2);
    fall.at(t + 1.7, o.fall ?? 0.45, RADIANT, o.long ?? 1.2, 0.80, 1.5); if (o.down) drops.at(t, o.down, o.over || [-4, -19, 9, -4], 0.75); // down: stars that come down over the far water
  };
  const he = (t, p, o = {}) => prince.at(t, { ...xyz(p), pose: 'stand', wind: 0.2, ...(o.walk || o.blend ? { pose: undefined } : {}), ...o });
  const she = (t, p, o = {}, shine = {}) => { her.at(t, { ...xyz(p), wind: 0.25, ...o }); if (!o.quick) her.shine(t, shine.k ?? 1, shine); return her; };
  const around = (t, p, d, a, h, { shift = V(), ...o } = {}) => F.cam(t, [p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d], p.clone().add(shift), { fov: 30, hand: 0.006, focus: p, ...o });
  const hisFace = (o = {}) => F.rimFor(prince.head(), { k: 0.8, key: 0.85, face: 0.55, rim: 1.5, color: WARM, rimColor: SKIN_RIM, ...o });
  const parrotAt = (t, p, o = {}) => { bird.at(t, { ...xyz(p), scale: 1.4, glow: 0.5, stars: 0.9, wind: 0.15, ...o }); sash.at(t, { on: true, lift: 0 }); return bird; };

  // ---- 1  the parrot on his shoulder, under a sky that falls ------------------------------------------------------------------
  const c1 = Q('n1', 0.587), HOME = on(-0.14, 0.50), HIS_YAW = 0.20, UP = V(0.45, 3.2, 4.6), HIGH = { moon: [0.235, 0.36, -1] };
  const WONDER = { BRW_Surprised: 0.7, EYE_Surprised: 0.35, MTH_Fun: 0.30, wet: 0.35, spark: 1.5 }; // his mouth stays shut: half open it shows two pointed teeth
  const upLook = (t, o = {}) => he(t, HOME, { yaw: HIS_YAW, look: UP, lookK: 0.62, face: WONDER, blink: 0, ...o });
  const shoulder = (x, y, z) => prince.part('upperArmL').add(turned(x, y, z, HIS_YAW));
  const SIDE = -0.11, LOW = -0.29; // from below: the moon stands behind the bird
  const cam1 = (t, k) => { const m = prince.head().lerp(shoulder(0.03, 0.19, 0.02), 0.62); around(t, m, lerp(1.42, 1.14, k), SIDE, LOW, { fov: 30, shift: V(0, -0.045, 0), hand: 0.004, focus: shoulder(0, 0.2, 0.05) }); };
  F.shot(0, c1, (t, k) => {
    night(t, { near: 1, fall: 1, fireflies: 1.3, down: 1 }, HIGH); fall.at(t + 1.7, 1, RADIANT, 1.5, 0.80, 2.2); upLook(t, { blink: pulse(t, 0.62, 0.84, 0.07) });
    const fond = smooth((t - 1.20) / 0.24); // the bird looks at the sky, then at him. A moment later it is a hand
    parrotAt(t, shoulder(0.012, 0.050, 0.022), { yaw: HIS_YAW + 0.16, look: UP.clone().lerp(prince.head().add(V(0.02, 0.03, 0.22)), fond), eye: 1.08, low: 1, pupil: 0.66 + 0.14 * fond, crest: 0.62 + 0.3 * fond, neck: 0.55, tilt: -0.10, blink: 0, life: 0.3, glow: 0.62 }); eyes.at(t, 1);
    F.lamp(0, bird.chest.clone().add(V(0.02, 0.10, 0.26)), 0.10, GREEN, 1.8); F.focus(prince.head(), 1.1); hisFace({ key: 0.9, rim: 1.8 }); F.rimFor(bird.eye, { k: 0.4, key: 0.8, face: 0.4, rim: 2.2, color: '#ffe2ae', rimColor: '#9fd0ff', reach: 1.6 });
    cam1(t, smooth(k)); return { exposure: 1.2, bloom: 0.75, dof: 0.22, vig: 0.5 };
  });

  // ---- 2  the same shoulder, the same frame: a hand ---------------------------------------------------------------------------
  F.shot(c1, T('n2'), (t, k, age) => {
    night(t, { near: 1, fall: 0.8, fireflies: 1.1, down: 0.8 }, HIGH); const see = smooth((age - 0.45) / 0.3); upLook(t, { look: null, nod: lerp(-0.24, 0.02, see), turn: lerp(0.12, 0.40, see), gaze: [lerp(0.0, 0.22, smooth((age - 0.30) / 0.14)), lerp(0.16, -0.14, smooth((age - 0.30) / 0.14))], face: [WONDER, { worried: 0.4, BRW_Surprised: 0.8, EYE_Surprised: 0.45, MTH_Down: 0.25 }, see] });
    const p = HOME.clone().add(turned(0.50, 0, -0.17, HIS_YAW)), wrist = shoulder(0.064, 0.088, 0.012); p.y = G(p.x, p.z);
    she(t, p, { yaw: HIS_YAW - 0.35, stars: 0.62, aura: 0.6, sea: 0.1, wind: 0.15, hands: { left: { to: wrist, f: turned(-1, -0.16, 0.42, HIS_YAW), n: turned(-0.12, -1, 0.08, HIS_YAW), p: turned(0.4, -1, -0.4, HIS_YAW), c: [0.05, 0.18, 0.20, 0.24, 0.30] } } }, { lamp: 0.10, sparks: 0.6, halo: 0.5, at: wrist.clone().add(V(0.02, 0.20, 0.26)), color: '#ffeccc' });
    F.focus(wrist, 0.9); hisFace({ rim: 0.8, key: 1.0, rimColor: '#e6f0d8' }); F.rimFor(wrist, { k: 0.32, key: 0.8, face: 0.5, rim: 0.9, color: WARM, rimColor: '#d8f0c8', reach: 1.0 });
    const m = prince.head().lerp(shoulder(0.03, 0.19, 0.02), 0.62), e = smooth(clamp(age / 1.3)), l = m.clone().lerp(shoulder(0.0, 0.11, 0.02), 0.75 * e); around(t, l, lerp(1.14, 0.90, e), SIDE, lerp(LOW, 0.03, e), { fov: 30, shift: V(0, -0.045, 0), hand: 0.004, focus: wrist }); return { exposure: 1.2, bloom: 0.7 + 0.9 * Math.exp(-age * 5), dof: 0.22, vig: 0.5, flash: 0.45 * Math.exp(-age * 10) };
  });

  // ---- 3  straight up: the lock in the sky turns, stops, and opens ------------------------------------------------------------
  const c3 = Q('n2', 0.60), breaks = Q('n2', 0.445);
  F.shot(T('n2'), c3, (t, k, age) => {
    night(t, { fall: 0.35 + 0.65 * ss(breaks - 0.1, breaks + 0.5, t), frame: 0.9, near: 1 }, { moon: [0.9, 0.3, 0.4], clouds: 0.1 }); const dir = V(0.05, 0.93, -0.36).normalize(), from = V(1.0, 1.3, -6.5), clicks = [0.30, 0.85, 1.40].map((a) => ss(a, a + 0.16, age)), turn = 0.40 * clicks[0] + 0.33 * clicks[1] + 0.27 * clicks[2], open = clamp((t - breaks) / 0.95);
    fall.at(t, 0.35 + 0.65 * open, dir, 1.3, 0.85, 1.6); lock.at(t, { p: from.clone().addScaledVector(dir, 30), size: 7.0, turn, open: smooth(open), k: 1.05 * (1 - 0.55 * ss(0.75, 1, open)), eye: from });
    F.focus(V(0, 4, 0), 6); F.cam(t, from, from.clone().addScaledVector(dir, 10).add(V(0, 0, -1.05)), { fov: 50 + 3 * smooth(k), roll: lerp(-0.10, 0.03, smooth(k)), hand: 0.02, focus: 30 }); if (open > 0) F.shake(t, breaks, 0.05, 0.5);
    return { exposure: 1.0, bloom: 0.9 + 0.5 * Math.sin(Math.PI * open), dof: 0, vig: 0.5, sat: 1.15, flash: 0.10 * pulse(t, breaks, breaks + 0.35, 0.12) };
  });

  // ---- 4  she comes down. The picture of this episode -------------------------------------------------------------------------
  const HERE = on(0.30, 0.02), HIS = on(-0.30, 0.56), c4 = Q('d1', 0.32);
  F.shot(c3, c4, (t, k, age) => {
    night(t, { fall: 1, fireflies: 1.8, mist: 1.2, down: 0.9, ripple: [HERE.x, HERE.z - 0.25, Math.max(0, age - 0.5), 0.8] }); const e = smooth(k), form = 1.35 + age * 1.15, down = smooth(clamp((age - 0.7) / 1.5)), high = lerp(0.24, 0, down), p = HERE.clone().add(V(0, high, 0));
    change.at(form, { p: p.clone().add(V(0, -high * 0.6, 0)), height: 1.57, bird: p.clone().add(V(0, 1.1, 0)) }); const seen = change.figure, open = smooth((age - 1.75) / 0.45), a = lerp(0.17, -0.09, e);
    if (seen > 0.01) she(t, p, { yaw: lerp(0.30, -0.12, smooth(k)), pose: 'arrive', floor: -high, alpha: seen, stars: lerp(0.9, 0.35, open), aura: 1 + 0.9 * (1 - ss(2.9, 4.2, form)), sea: lerp(0.75, 0.2, down), wind: 0.3, face: ['calm', { soft: 0.7, awe: 0.25 }, open], blink: 1 - open, look: V(HIS.x, 1.05, HIS.z), lookK: 0.75 * open, say: say('daksha', t), nod: lerp(0.12, 0, open) }, { k: seen, lamp: 1.6, reach: 4.2 });
    else F.lamp(0, p.clone().add(V(0, 1.0, 0.4)), 0.3 * change.light, '#c4ffb4', 4);
    he(t, HIS, { yaw: yawTo(HIS, HERE), pose: 'kneelBoth', lean: [-0.10, 0, 0], look: p.clone().add(V(0, 1.55, 0)), face: 'awe', blink: 0 }); F.focus(HERE.clone().setY(0.9), 2.6); if (seen > 0.01) her.lit({ k: 1.1, key: 1.25, face: 1.0, color: '#ffe9cc' }); F.rimFor(prince.head(), { k: 0.8, key: 0.5, face: 0.2, rim: 1.8, color: '#c4ffb4', rimColor: '#a8ffd0' });
    F.orbit(t, V(HERE.x, 0, HERE.z), lerp(3.05, 2.8, e), a, lerp(0.55, 1.05, e), V(HERE.x - 0.25 * e, 0.93 + high * 0.6, HERE.z), { fov: 43.5, hand: 0.010, focus: p.clone().add(V(0, 1.4, 0)) });
    return { exposure: 1.2, bloom: 0.85, dof: 0.18, vig: 0.5, flash: 0.10 * pulse(form, 2.4, 3.4, 0.4) };
  });

  // ---- 5  what are these? -----------------------------------------------------------------------------------------------------
  const AT = on(0.30, 0.16), HIM = on(-0.36, 0.78), H_YAW = yawTo(HIM, AT), D_YAW = yawTo(AT, HIM);
  F.shot(c4, T('a1'), (t, k, age) => {
    night(t, { near: 1, fall: 0.6, down: 0.5, fireflies: 1.4 }); const flap = 0.035 * Math.sin(Math.max(0, age - 0.42) * 11) * pulse(age, 0.40, 1.15, 0.1), lift = outBack(clamp((age + 0.06) / 0.42)) * 0.985, side = smooth((age - 0.62) / 0.25), him = HIM.clone().setY(HIM.y + 1.52), up = smooth((t - Q('d1', 0.84)) / 0.22);
    she(t, AT, { yaw: 0.02, blend: ['stand', 'elbows', clamp(lift + flap)], tilt: lerp(0.08, -0.08, side) * (1 - up), turn: lerp(0.62, -0.62, side) * (1 - up), nod: 0.10 * (1 - up), gaze: [lerp(0.18, -0.18, side) * (1 - up), -0.22 * (1 - up)], look: him, lookK: up * 0.85, face: { determined: 0.45, worried: 0.35, BRW_Surprised: 0.2, MTH_Down: 0.35 }, say: say('daksha', t), blink: pulse(age, 0.56, 0.72, 0.06) });
    F.focus(her.head().lerp(her.part('hips'), 0.4), 1.4); her.lit({ rim: 1.9 }); const h = her.head(); around(t, h, lerp(1.72, 1.60, smooth(k)), -0.12, 0.05, { fov: 34, shift: V(0.0, -0.13, 0), hand: 0.006 }); return { exposure: 1.2, bloom: 0.7, dof: 0.24 };
  });

  // ---- 6  both of them, each one with an elbow. He has never thought about them ------------------------------------------------
  F.shot(T('a1'), T('d2'), (t, k, age) => {
    night(t, { near: 1, fall: 0.6, down: 0.5, fireflies: 1.6 }); const own = smooth((age - 0.30) / 0.34), S = on(-0.33, 0.44), D = on(0.31, 0.20);
    she(t, D, { yaw: -0.62, pose: 'elbows', look: V(S.x, 1.50, S.z), lookK: 0.85 * smooth(age / 0.2), face: { soft: 0.2, worried: 0.3, BRW_Surprised: 0.45 }, blink: 0 });
    he(t, S, { yaw: 0.62, blend: ['stand', 'ownElbow', own], quick: true }); // the bones first: he looks at his own arm
    he(t, S, { yaw: 0.62, blend: ['stand', 'ownElbow', own], face: { worried: 0.2, BRW_Surprised: 0.55 }, say: say('prince', t), look: glide(prince.head(), her.part('lowerArmR'), prince.part('lowerArmL').add(V(0, 0.02, 0)), smooth((age - 0.34) / 0.24)), lookK: 0.75, blink: pulse(age, 0.28, 0.44, 0.06) });
    const m = prince.head().lerp(her.head(), 0.5); F.focus(m, 1.8); her.lit({ side: 1 }); hisFace({ side: -1 }); F.cam(t, [m.x + 0.04, m.y - 0.02, m.z + lerp(2.24, 2.14, smooth(k))], [m.x + 0.01, m.y - 0.20, m.z], { fov: 36, hand: 0.006, focus: m }); return { exposure: 1.2, bloom: 0.7, dof: 0.16 };
  });

  // ---- 7  fold, open, fold, open. Nothing useful happens ----------------------------------------------------------------------
  F.shot(T('d2'), T('a2'), (t, k, age) => {
    night(t, { near: 1, fall: 0.5, down: 0.4, fireflies: 1.2 }); const f = pulse(age, 0.02, 0.36, 0.15) + pulse(age, 0.48, 3, 0.16);
    she(t, AT, { yaw: 0.10, sleeve: [0.22, 0.8], blend: ['elbows', 'hinge', f], tilt: 0.12, turn: 0.55, nod: 0.02, gaze: [0.18, -0.08], face: { determined: 0.25, worried: 0.45, MTH_Down: 0.3, BRW_Surprised: 0.25 }, say: say('daksha', t), blink: 0, stars: 0.4 });
    const m = her.head().add(V(0.12, 0, 0)); F.focus(m, 1.1); her.lit(); around(t, m, 1.62, 0.14, 0.04, { fov: 33, shift: V(0.0, -0.085, 0), hand: 0.004, focus: her.part('lowerArmL').lerp(her.head(), 0.5) }); return { exposure: 1.2, bloom: 0.7, dof: 0.20 };
  });

  // ---- 8  the answer of an oral exam ------------------------------------------------------------------------------------------
  F.shot(T('a2'), T('n3'), (t, k, age) => {
    night(t, { near: 1, fall: 0.5, fireflies: 1.2 }); const heard = smooth((t - E('a2') - 0.10) / 0.16), think = 1 - smooth((age - 0.10) / 0.2); she(t, AT, { quick: true, yaw: D_YAW });
    he(t, HIM, { yaw: H_YAW - 0.12, look: glide(eyesAt(HIM), her.head(), V(1.6, 2.7, -0.4), think), lookK: 0.85 * (1 - heard), nod: 0.16 * heard, tilt: 0.05, face: [{ determined: 0.25, BRW_Surprised: 0.55, MTH_Down: 0.1 }, { tired: 0.5, worried: 0.45, EYE_Close: 0.6, MTH_Down: 0.4 }, heard], blink: heard > 0.02 ? heard : 0, say: say('prince', t), blush: 0.30 * heard });
    her.root.visible = false; F.lamp(0, HIM.clone().add(V(0.42, 1.36, -0.30)), 0.10, '#b8ffb8', 2.0); const h = prince.head(); F.focus(h, 1); hisFace({ key: 0.95 }); around(t, h, 1.10, H_YAW - 0.42, -0.02, { fov: 32, shift: V(0.0, -0.085, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.6, dof: 0.3 };
  });

  // ---- 9  galaxies under her skin ---------------------------------------------------------------------------------------------
  const c10 = Q('n3', 0.359) - 0.05;
  F.shot(T('n3'), c10, (t, k) => {
    night(t, { near: 1, fall: 0.8, fireflies: 1.0 }); she(t, AT, { yaw: -0.10, turn: -0.20, tilt: -0.06, stars: 1, aura: 0.35, galaxy: lerp(0.10, 0.92, smooth(clamp(k * 1.35))), face: { soft: 0.5 }, gaze: [-0.12, 0.10], blink: pulse(k, 0.42, 0.62, 0.08), sea: 0.3, spark: 1.4 }, { sparks: 0.5, lamp: 0.7 });
    const e = smooth(k), top = her.onFace(0.028, 0.012, 0.05), low = her.onFace(0.050, -0.105, 0.0), l = top.lerp(low, e * 0.8); F.focus(l, 0.7); her.lit({ key: 0.5, face: 0.25, rim: 2.4 }); around(t, l, lerp(0.56, 0.50, e), lerp(0.28, 0.86, e), 0.01, { fov: 29, shift: V(0, -0.028, 0), hand: 0.003 }); return { exposure: 1.2, bloom: 0.95, dof: 0.22, vig: 0.55 };
  });

  // ---- 10  she steps off the rock like a bird. Twice --------------------------------------------------------------------------
  const again = Q('n3', 0.738) - 0.10, STEP = 0.52, FALL = Math.sqrt((rock.top - G(ROCK.x + 0.5, ROCK.z)) / 4.9);
  // where she is when she stepped at t0: on the rock, in the air, in the water
  const tumble = (t, t0, land = ROCK.x + STEP) => { const u = t - t0, floor = G(land, ROCK.z), go = smooth(clamp((u + 0.34) / 0.46)), air = clamp(u / FALL), y = u < 0 ? rock.top : Math.max(floor, rock.top - 4.9 * u * u), x = lerp(ROCK.x + 0.02, ROCK.x + 0.26, go) + (land - ROCK.x - 0.26) * clamp(u / FALL), hit = u - FALL; return { p: V(x, y, ROCK.z), air, hit, floor }; };
  const flight = (t, t0) => { const m = tumble(t, t0), u = t - t0; const blend = u < 0 ? ['wings', 'step', smooth(clamp((u + 0.30) / 0.30))] : m.hit < 0 ? ['step', 'drop', smooth(clamp(u / 0.14))] : ['drop', 'wings', smooth(clamp(m.hit / 0.22))]; return { ...m, blend }; };
  F.shot(c10, T('n4'), (t, k) => {
    const t0 = t < again ? Q('n3', 0.529) : again + 0.24, m = flight(t, t0), wet = Math.max(0, m.hit), dip = m.hit > 0 ? 0.10 * Math.exp(-m.hit * 7) * Math.cos(m.hit * 14) : 0;
    night(t, { fall: 0.8, down: 0.7, fireflies: 1.6, ripple: m.hit > 0 ? [[m.p.x, m.p.z, wet, 1.6], [m.p.x + 0.05, m.p.z, Math.max(0, wet - 0.22), 1.0]] : [ROCK.x, ROCK.z, 3, 0.1] }); F.on(rock);
    she(t, m.p.clone().add(V(0, -dip, 0)), { yaw: 0.95, blend: m.blend, floor: m.hit > 0 ? 0 : -0.3, face: 'calm', blink: m.hit > 0.55 && m.hit < 0.70 ? 1 : 0, look: V(3, 1.9, 1.4), lookK: 0.5, wind: 0.3, sea: 0.2 }, { reach: 3.6 }); jump.at(m.hit, V(m.p.x, 0, m.p.z), 1.0);
    const S = on(0.66, 0.02); he(t, S, { yaw: yawTo(S, m.p) + 0.25, look: her.head(), face: { worried: 0.5, BRW_Surprised: 0.5 }, lite: true }); F.focus(V(0.1, 0.7, -0.7), 2.6); her.lit(); hisFace({ key: 0.6 });
    F.cam(t, [0.26, 1.00, 3.60], [0.06, 0.98, -0.9], { fov: 46, hand: 0.003, focus: m.p.clone().add(V(0, 1.3, 0)) }); return { exposure: 1.2, bloom: 0.7, dof: 0.12 };
  });

  // ---- the two of them, she in his arms ---------------------------------------------------------------------------------------
  const HOLD = on(0.24, -1.02), held = (t, k = 1, o = {}, his = {}) => {
    const { shine = {}, from = null, blend = ['drop', 'carried', k], ...more } = o, at = more.at || [-0.25, 0.10, 0.27]; he(t, HOLD, { quick: true, pose: 'holding', yaw: 0 }); const goal = prince.part('upperChest').add(V(at[0], at[1] + 0.005 * Math.sin(t * 1.4), at[2]));
    she(t, HOLD, { quick: true, yaw: HALF, pose: 'carried' }); const base = HOLD.clone().add(goal).sub(her.head()), p = from ? from.clone().lerp(base, k) : base;
    she(t, p, { yaw: HALF, floor: -0.5, blend, seams: k < 0.3, sleeve: lerp(1, 0.62, k), sea: 0.1, wind: 0.12, hands: k > 0.6 ? { left: { to: prince.part('upperChest').add(V(0.02, 0.05, 0.150)), f: V(0.1, 0.9, -0.3), n: V(0, -0.2, -1), p: V(0.8, -0.8, 0.3), c: [0.1, 0.2, 0.22, 0.26, 0.3], k: smooth((k - 0.6) / 0.4) } } : null, ...more }, { reach: 3.4, ...shine });
    const back = her.part('spine').lerp(her.part('upperChest'), 0.55), knee = her.part('lowerLegL').lerp(her.part('lowerLegR'), 0.5), { blend: hisBlend = ['ready', 'holding', k], ...mine } = his;
    he(t, HOLD, { yaw: 0, blend: hisBlend, hands: k > 0.5 ? { right: { to: back.clone().add(V(-0.02, -0.105, -0.02)), f: V(-0.25, 0.25, 1), n: V(0.25, 1, -0.1), p: V(-0.7, -1, -0.2), c: CURLS.cup, k: smooth((k - 0.5) / 0.4) }, left: { to: knee.clone().add(V(-0.04, -0.075, -0.06)), f: V(-0.15, 0.2, 1), n: V(-0.1, 1, 0), p: V(0.7, -1, -0.2), c: CURLS.cup, k: smooth((k - 0.5) / 0.4) } } : null, ...mine });
  };

  // ---- 11  the third time -----------------------------------------------------------------------------------------------------
  const caught = Q('n4', 0.50);
  F.shot(T('n4'), T('d3'), (t, k, age) => {
    const t0 = caught - 0.40, u = t - t0, c = smooth(clamp((t - caught + 0.14) / 0.20)), sink = t > caught ? 0.09 * Math.exp(-(t - caught) * 6) * Math.sin((t - caught) * 11 + 0.6) : 0, m = flight(Math.min(t, t0 + FALL * 0.9), t0), start = V(ROCK.x + 0.02, rock.top, ROCK.z + 0.16);
    const p = m.p.clone().add(V(0, 0, 0.16)); if (u > 0) p.set(lerp(ROCK.x + 0.26, HOLD.x, clamp(u / 0.40)), rock.top + 0.30 * u - 2.6 * u * u, start.z); night(t, { fall: 0.8, fireflies: 1.5, ripple: [[HOLD.x, HOLD.z, Math.max(0, t - caught), 1.2], [HOLD.x - 0.2, HOLD.z + 0.2, Math.max(0, t - caught - 0.3), 0.8]] }); F.on(rock);
    held(t, c, { from: p, blend: c > 0 ? ['drop', 'carried', c] : m.blend, face: ['calm', { awe: 0.55, soft: 0.2 }, c], look: prince, lookK: 0.30 * c, turn: -0.35 * c, blink: 0, wind: 0.2 }, { lean: [0.10 * sink * 8, 0, 0], y: HOLD.y - sink, look: her, lookK: 0.8, face: [{ determined: 0.4, BRW_Surprised: 0.5 }, { worried: 0.25, BRW_Surprised: 0.8, EYE_Surprised: 0.45, MTH_Down: 0.3 }, c], blink: 0 });
    drops.at(t, 0.45, [-1.5, -5.0, 1.8, -1.3]); F.focus(HOLD.clone().setY(0.8), 2.2); her.lit(); hisFace(); const e = smooth(clamp((t - caught + 0.35) / 0.80)), w = 1 - e; // wide while she stands on the rock, and the camera falls in together with her
    F.cam(t, [0.04 + 0.66 * w, 1.06 - 0.20 * w, 1.20 + 1.35 * w - 0.10 * clamp(age)], [0.04 - 0.16 * w, 0.70 + 0.48 * w, -0.9], { fov: 38 + 7 * w, hand: 0.010, focus: prince.head() }); F.shake(t, caught, 0.02, 0.4);
    return { exposure: 1.2, bloom: 0.75, dof: 0.18, vig: 0.5 };
  });

  // ---- 12  a machine with a fault ---------------------------------------------------------------------------------------------
  const beat = (t) => { const p = (t * 1.9) % 1; return Math.exp(-p * 9) + 0.6 * Math.exp(-Math.abs(p - 0.24) * 16); };
  F.shot(T('d3'), T('a3'), (t, k) => {
    night(t, { near: 1, fall: 0.6, down: 0.6, fireflies: 1.2, ripple: [HOLD.x, HOLD.z, 1.2 + k, 0.3] }); held(t, 1, { at: [-0.10, 0.06, 0.215], tilt: -0.34, turn: -0.80, nod: 0.0, look: null, gaze: [lerp(-0.22, 0.20, smooth((k - 0.62) / 0.12)), 0.05], face: { worried: 0.25, BRW_Surprised: 0.45, MTH_Down: 0.12 }, say: say('daksha', t), blink: pulse(k, 0.28, 0.36, 0.03) }, { look: null, nod: -0.05 });
    const chest = prince.part('upperChest').add(V(-0.05, 0.05, 0.16)); F.lamp(1, chest, 0.05 + 0.13 * beat(t), '#ffb070', 1.0); const h = her.head(); F.focus(h, 1); her.lit(); around(t, h, lerp(1.34, 1.24, smooth(k)), -0.04, 0.02, { fov: 32, shift: V(0.060, 0.050, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.7, dof: 0.26 };
  });

  // ---- 13  what an interesting tree -------------------------------------------------------------------------------------------
  F.shot(T('a3'), T('d4'), (t, k, age) => {
    night(t, { near: 1, fall: 0.6, down: 0.6, fireflies: 1.2 }); const e = smooth(age / 0.16); held(t, 1, { at: [-0.10, 0.06, 0.215], look: null, tilt: -0.34, turn: -0.80, gaze: [0.1, 0.2] }, { look: V(2.6, 2.7, 0.6), lookK: lerp(0.6, 0.95, e), face: { worried: 0.25, BRW_Surprised: 0.35, MTH_Down: 0.55 }, blush: 1, say: say('prince', t), blink: 0 });
    const chest = prince.part('upperChest').add(V(-0.05, 0.05, 0.16)); F.lamp(1, chest, 0.05 + 0.13 * beat(t), '#ffb070', 1.0); const h = prince.head(); F.focus(h, 1); hisFace({ color: '#ffdcc0' }); around(t, h, 1.02, -0.30, -0.02, { fov: 31, shift: V(0, -0.085, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.65, dof: 0.3 };
  });

  // ---- 14  a hand apart. The sky wins -----------------------------------------------------------------------------------------
  const c15 = Q('d4', 0.72), WADE = on(0.06, -0.34), pair = [WADE.x, WADE.y, WADE.z];
  F.shot(T('d4'), c15, (t, k) => {
    night(t, { fall: 0.6, fireflies: 1.2 }); const sky = smooth((t - Q('d4', 0.44)) / 0.35), lips = V(), now = say('daksha', t); twoShot('face', t, prince, her, { at: pair, gap: 0.38, a: { quick: true }, b: { quick: true } }); lips.copy(prince.onFace(0, -0.075, 0.05)); const eyes0 = her.head();
    twoShot('face', t, prince, her, { at: pair, gap: 0.38, a: { yaw: HALF - 0.16, lean: [0.05, 0, 0], face: { love: 0.55, BRW_Surprised: 0.3 }, blink: 0, blush: 0.6 }, b: { yaw: -HALF + 0.22, pose: 'stand', look: glide(eyes0, lips, V(-0.6, 5.5, -1.2), sky), lookK: 0.35 + 0.35 * sky, gaze: null, face: [{ love: 0.6 }, { worried: 0.35, soft: 0.3, BRW_Surprised: 0.2 }, sky], say: now, blink: pulse(t, Q('d4', 0.42), Q('d4', 0.42) + 0.2, 0.07) } });
    her.shine(t, 1, { reach: 3 }); drops.at(t, 0.4, [-1.6, -7, 1.9, -1.6]); const m = prince.head().lerp(her.head(), 0.5); F.focus(m, 1.3); her.lit({ side: 1 }); hisFace({ side: -1 }); F.cam(t, [m.x + 0.07, m.y - 0.10, m.z + lerp(1.86, 1.70, smooth(k))], [m.x + 0.03, m.y - 0.09, m.z], { fov: 33, hand: 0.005, focus: m.clone().add(V(0, 0, 0.05)) }); return { exposure: 1.2, bloom: 0.8, dof: 0.22 };
  });

  // ---- 15  told about a gas leak ----------------------------------------------------------------------------------------------
  F.shot(c15, T('n5'), (t, k, age) => {
    night(t, { near: 1, fall: 0.6, down: 0.5, fireflies: 1.2 }); const nod = pulse(age, 0.72, 1.02, 0.12) + 0.7 * pulse(age, 1.04, 1.34, 0.12), gulp = pulse(age, 0.28, 0.55, 0.1); twoShot('face', t, prince, her, { at: pair, gap: 0.60, a: { yaw: HALF - 0.42, nod: 0.12 * nod - 0.05 * gulp, lean: [0, 0, 0], look: her, lookK: 0.7, face: { worried: 0.35, BRW_Surprised: 0.55, MTH_Down: 0.35 + 0.5 * gulp }, blink: pulse(age, 0.30, 0.50, 0.07), blush: 0.7 }, b: { say: say('daksha', t) } });
    her.shine(t, 1, { sparks: 0.6 }); const h = prince.head(); F.focus(h, 1); hisFace({ key: 0.9 }); around(t, h, lerp(1.06, 1.0, k), 0.62, 0.0, { fov: 32, shift: V(-0.015, -0.09, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.65, dof: 0.28 };
  });

  // ---- 16  that was allowed ---------------------------------------------------------------------------------------------------
  F.shot(T('n5'), T('d5'), (t, k) => {
    night(t, { fall: 0.6, fireflies: 1.7, mist: 1.3, calm: 0.16, stars: 2, ripple: [WADE.x, WADE.z, 0.6 + k * 3, 0.35] }); twoShot('foreheads', t, prince, her, { at: pair, a: { blush: 0.4, wind: 0.1 }, b: { stars: 0.6, wind: 0.15, sea: 0.2, blush: 0.25, aura: 1.2 } }); her.shine(t, 1.2, { lamp: 0.9, at: prince.head().lerp(her.head(), 0.5).add(V(0, -0.24, 0.16)), reach: 3.4 }); drops.at(t, 0.4, [-2.0, -9, 2.4, -1.8]);
    const m = prince.head().lerp(her.head(), 0.5), e = smooth(k); F.focus(m.clone().setY(0.8), 2.0); hisFace({ side: -1, key: 0.55, color: '#d8ffc8' }); her.lit({ side: 1, key: 0.6 }); F.cam(t, [m.x + lerp(0.02, 0.10, e), lerp(1.36, 0.92, e), m.z + lerp(1.35, 2.75, e)], [m.x, lerp(m.y - 0.09, 0.98, e), m.z], { fov: lerp(32, 39, e), hand: 0.005, focus: m }); return { exposure: 1.2, bloom: 0.9, dof: 0.2, vig: 0.5 };
  });

  // ---- the archive ------------------------------------------------------------------------------------------------------------
  const white = (t, o = {}) => { F.sky({ hour: 11, clouds: 0, sun: [0.25, 1, 0.45] }); F.fog({ density: o.haze ?? 0.013, height: 40, rays: 0, gaps: 0, glow: 0, color: new THREE.Color('#d3e2f5') }); hall.at(t, { through: !!o.through }); const l = F.film.lights; l.sun.intensity *= o.sun ?? 0.42; l.hemi.intensity *= o.hemi ?? 0.75; l.fill.intensity *= 0.6; F.scene.environmentIntensity *= 0.8; };
  const keeper = (t, o) => her.at(t, { size: 1.02, coat: 1, stars: 0, sea: 0.02, wind: 0.05, spark: 0.7, ...o }), COLD = { color: '#eaf3ff', rimColor: '#a8d4ff', k: 0.5 };
  const c18 = Q('d5', 0.56);
  // ---- 17  shelves without end ------------------------------------------------------------------------------------------------
  F.shot(T('d5'), c18, (t, k, age) => {
    white(t, { sun: 0.62, hemi: 0.55 }); const v = 0.64, z = -3.2 - age * v, dark = V(P.DARK.x, 1.4, P.DARK.z), see = smooth((k - 0.45) / 0.3); keeper(t, { x: -0.10, y: 0, z, yaw: Math.PI, walk: v, dist: age * v, face: { cold: 0.7 }, look: see > 0 ? dark : null, lookK: 0.75 * see });
    F.focus(V(0, 1, z), 3.4); F.rimFor(her.head(), { ...COLD, key: 0.6 }); F.cam(t, [-0.62, 1.12 + 0.22 * smooth(k), z + 2.75], [lerp(0.10, 0.34, see), 1.36, z - 1.6], { fov: 46, hand: 0.008, focus: V(0, 1.3, z) }); return { exposure: 0.92, bloom: 0.45, dof: 0.10, sat: 0.9, vig: 0.25 };
  });

  // ---- 18  the forbidden one --------------------------------------------------------------------------------------------------
  F.shot(c18, T('d6'), (t, k, age) => { // the camera looks out of the dark shelf: the crystal, her finger, her face
    white(t, { sun: 0.25, haze: 0.006, through: true }); const c = V(P.DARK.x - 0.045, P.DARK.y + 0.031, P.DARK.z + 0.005), near = smooth((age - 0.15) / 1.0), s = V(0.90, 0, P.DARK.z - 0.02), way = V(0.22, -0.52, -0.80).normalize(), tip = c.clone().add(V(-0.010, 0.036, 0.008)).addScaledVector(way, -0.13 * (1 - near));
    keeper(t, { ...xyz(s), yaw: HALF, look: c, lookK: 0.75, nod: 0.10, face: [{ calm: 0.4 }, { awe: 0.55, worried: 0.15 }, near], blink: pulse(age, 0.30, 0.50, 0.07), lean: [0.22, 0, 0], sleeve: [0.6, 0.25], hands: { right: { to: tip.clone().addScaledVector(way, -0.172), f: way, n: V(-0.5, -0.7, 0.3), p: V(-0.3, -1, 0.6), c: CURLS.point } } }); gem.at(t, c, 0.35 + 0.45 * near + 0.08 * Math.sin(t * 5), [0, 0.75, 1.45], 1.2);
    F.lamp(1, c.clone().add(V(-0.12, 0.07, 0.02)), 0.035 + 0.045 * near, '#5dffb0', 1.1); const h = her.head(); F.focus(h, 0.9); F.rimFor(h, { ...COLD, key: 0.5, face: 0.5, color: '#d8ffe8' }); F.cam(t, [2.46 - 0.12 * smooth(k), P.DARK.y + 0.130, P.DARK.z + 0.03], [c.x - 0.30, lerp(P.DARK.y, h.y, 0.27), P.DARK.z + 0.012], { fov: 35, hand: 0.003, focus: lerp(0.98, 1.44, smooth((k - 0.45) / 0.3)) }); return { exposure: 1.0, bloom: 0.75, dof: 0.22, sat: 0.95, vig: 0.45 };
  });

  // ---- 19  nine hundred times -------------------------------------------------------------------------------------------------
  const stops = Q('d6', 0.531), hurts = Q('d6', 0.812);
  F.shot(T('d6'), T('a4'), (t, k) => {
    white(t, { sun: 0.22, hemi: 0.6, haze: 0.004 }); const live = t < stops ? 1 : t < hurts + 0.12 ? 1 - ss(stops, stops + 0.10, t) : ss(hurts + 0.12, hurts + 0.3, t), hurt = pulse(t, stops + 0.12, hurts + 0.25, 0.15), press = pulse(t, hurts, hurts + 0.24, 0.09), s = V(0.98, 0, P.DARK.z + 0.10);
    const sits = { ...xyz(s), yaw: -HALF + 0.75, pose: 'sitGround', nod: 0.06, tilt: 0.16 - 0.04 * hurt, sleeve: [0.2, 0.5] }; keeper(t, { ...sits, quick: true });
    keeper(t, { ...sits, face: [{ calm: 0.8, soft: 0.35 }, { sad: 0.75, worried: 0.3, EYE_Close: 0.15 }, hurt], blink: lerp(1, 0.30, hurt), hands: { left: { to: her.onFace(0.125, -0.115 + 0.006 * press, 0.010), f: her.faceDir(-0.10, 1, -0.12), n: her.faceDir(-1, 0.05, 0.15), p: V(-0.3, -1, 0.6), c: CURLS.hold } } });
    her.hold(gem, 'left', [0, 0.012, 0.004], [0, 0, 0.2]); gem.at(t, null, live * (0.75 + 0.2 * Math.sin(t * 17) * Math.sin(t * 5)), [0, 0, 0], 1.25); const h = her.head(), g = gem.root.position; F.lamp(1, g.clone().add(V(-0.08, 0.03, 0.12)), 0.09 * live, '#5dffb0', 1.0); F.focus(h, 0.9); F.rimFor(h, { ...COLD, key: 0.8, k: 0.6 }); around(t, h, lerp(1.10, 0.98, smooth(k)), -HALF + 1.02, -0.02, { fov: 32, shift: V(0.02, -0.085, 0), hand: 0.003 }); return { exposure: 0.98, bloom: 0.6, dof: 0.26, sat: 0.92, vig: 0.42 };
  });

  // ---- back at the lake, seen from the water: silver moonlight on both ---------------------------------------------------------
  const silver = (t, o = {}) => night(t, { near: 1, fall: 0.25, fireflies: 1.8, boost: 1.35, ...o }), SIT = on(0.27, 0.40), BESIDE = on(-0.29, 0.42), out = V(0.15, 0.7, -4), MOONLIT = { color: '#e6efff', rimColor: '#a8ffc8', key: 0.95, face: 0.6, rim: 1.2 };
  const seated = (t, a = {}, b = {}, shine = {}) => { he(t, SIT, { pose: 'sitGround', yaw: Math.PI - 0.18, quick: true }); she(t, BESIDE, { pose: 'sitGround', yaw: Math.PI + 0.22, look: prince.head(), ...b }, shine); he(t, SIT, { pose: 'sitGround', yaw: Math.PI - 0.18, look: her.head(), ...a }); };
  // ---- 20  a real question ----------------------------------------------------------------------------------------------------
  F.shot(T('a4'), T('d7'), (t, k) => {
    silver(t); seated(t, { face: { soft: 0.45, BRW_Surprised: 0.25 }, say: say('prince', t), lookK: 0.9, blink: pulse(k, 0.72, 0.84, 0.04) }, { look: out }); const h = prince.head(); F.focus(h, 1); hisFace(MOONLIT); around(t, h, lerp(1.10, 1.02, k), Math.PI + 0.30, 0.02, { fov: 32, shift: V(-0.03, -0.085, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.65, dof: 0.28 };
  });

  // ---- 21  always in the middle -----------------------------------------------------------------------------------------------
  F.shot(T('d7'), T('n6'), (t, k) => {
    silver(t, { fireflies: 1.4 }); const sad = pulse(t, Q('d7', 0.35), T('n6') - 0.02, 0.4), away = smooth((t - E('d7') - 0.22) / 0.25); seated(t, {}, { look: V(-0.1, 0.0, -2.2), lookK: 0.85, face: [{ calm: 0.3, soft: 0.2 }, { sad: 0.9, MTH_Down: 0.2 }, sad * (1 - away)], say: say('daksha', t), blink: Math.max(pulse(t, E('d7') + 0.16, E('d7') + 0.46, 0.1), 0), spark: 1.35 }, { k: 0.8, sparks: 0.5 });
    const h = her.head(); F.focus(h, 1); her.lit({ ...MOONLIT, rim: 1.6 }); around(t, h, lerp(0.98, 0.86, smooth(k)), Math.PI - 0.22, 0.0, { fov: 32, shift: V(0.02, -0.075, 0), hand: 0.003 }); return { exposure: 1.2, bloom: 0.75, dof: 0.28 };
  });

  // ---- 22  jealous of a recording ---------------------------------------------------------------------------------------------
  const go = Q('n6', 0.46), hops = [[0.02, -1.5, 0.36], [-0.10, -3.1, 0.66], [-0.20, -4.6, 0.92], [-0.28, -5.9, 1.13]];
  F.shot(T('n6'), T('a5'), (t, k) => {
    const u = t - go; night(t, { fall: 0.4, fireflies: 1.6, ripple: hops.map(([x, z, a]) => [x, z, u - a, 2.4]).filter((r) => r[2] >= 0) }); const S = on(0.27, 0.36), D = on(-0.52, 0.44), whip = smooth(clamp((u + 0.13) / 0.24));
    he(t, S, { yaw: Math.PI, blend: ['windUp', 'thrown', u < -0.13 ? 0 : whip], face: 'determined', look: V(-0.3, 0.2, -6), lookK: 0.6, wind: 0.3 }); const hand = prince.hand('right'); let p = hand.clone(), from = [hand.x, hand.z, 0, hand.y];
    if (u > 0) { const path = [[S.x + 0.16, S.z - 0.70, 0, 1.05], ...hops.map(([x, z, a]) => [x, z, a, 0.015])], i = path.findIndex(([, , a], j) => u >= a && u < (path[j + 1]?.[2] ?? 0)); if (i < 0) p = null; else { const [a, b] = [path[i], path[i + 1]], q = (u - a[2]) / (b[2] - a[2]); p = V(lerp(a[0], b[0], q), lerp(a[3], b[3], i ? q : q * q) + (i ? 0.62 / i * q * (1 - q) : 0), lerp(a[1], b[1], q)); } from = null; }
    if (p) pebble.at(p, t * 22, 0.15, u > 0 ? 1.8 : 1); she(t, D, { yaw: Math.PI - 0.80, look: glide(eyesAt(D), V(-0.1, 0.3, -5), prince.head(), smooth((u - 0.80) / 0.26)), lookK: 0.8, face: { soft: 0.4, BRW_Surprised: 0.3 } }); hops.forEach(([x, z, a], i) => { if (u - a > 0 && u - a < 0.3 && i === hops.findLastIndex(([, , b]) => u > b)) jump.at((u - a) * 1.4, V(x, 0, z), 0.95); });
    F.focus(V(0, 0.9, 0.3), 2.6); hisFace({ rim: 2.0 }); her.lit({ rim: 2.0 }); F.cam(t, [-0.12, 1.66, 3.50], [-0.08, 0.80, -1.6], { fov: 46, hand: 0.006, focus: S.clone().setY(1.2) }); return { exposure: 1.2, bloom: 0.75, dof: 0.10, dropped: from ? 1 : 0 };
  });

  // ---- 23  whose voice was it? ------------------------------------------------------------------------------------------------
  const NEAR = on(0.20, 0.34), CLOSE = on(-0.20, 0.36).setY(NEAR.y); // the bank is higher on her side: their eyes must be level here
  F.shot(T('a5'), T('d8'), (t, k, age) => {
    silver(t, { fall: 0.12, fireflies: 2.6 }); const turn = smooth((t - T('a5') - 0.45) / 0.7), lay = smooth((t - E('a5') - 0.05) / 0.75), feel = smooth((t - E('a5') - 0.75) / 0.35); he(t, NEAR, { yaw: Math.PI + 0.02, quick: true }); const f = turned(0, 0, 1, Math.PI + 0.02), chest = prince.part('upperChest').addScaledVector(f, 0.118).add(V(0, 0.045, 0)), wrist = chest.clone().add(V(-0.115, -0.050, -0.022)), low = CLOSE.clone().add(V(-0.06, 0.80, -0.20));
    he(t, NEAR, { yaw: Math.PI + 0.02, look: glide(prince.head(), V(0.1, 0.9, -5), V(NEAR.x - 0.14, chest.y - 0.02, chest.z - 0.1), feel), lookK: 0.56, face: [{ sad: 0.25, tired: 0.2 }, { worried: 0.3, BRW_Surprised: 0.5, soft: 0.2 }, feel], say: say('prince', t), blink: pulse(t, E('a5') + 0.62, E('a5') + 0.86, 0.08) });
    she(t, CLOSE, { yaw: lerp(Math.PI - 0.15, HALF + 0.55, turn), look: glide(eyesAt(CLOSE), out, prince.head(), turn), lookK: 0.85, face: [{ soft: 0.3 }, { love: 0.45, sad: 0.4 }, lay], hands: lay > 0 ? { left: { to: low.lerp(wrist, lay), f: V(0.95, 0.42, 0.12), n: V(0.10, -0.05, 1), p: V(-0.35, -1, -0.45), c: [0.05, 0.10, 0.12, 0.15, 0.20], k: smooth(lay * 3) } } : null }, { sparks: 0.7, lamp: 0.8 });
    const m = prince.head().lerp(her.head(), 0.5), e = smooth(k); F.focus(m, 1.4); hisFace({ ...MOONLIT, side: 1 }); her.lit({ ...MOONLIT, side: -1 }); F.cam(t, [m.x - 0.02, m.y - 0.02, m.z - lerp(2.10, 1.82, e)], [m.x, m.y - 0.165, m.z], { fov: 33, hand: 0.004, focus: m.clone().add(V(0, 0, -0.06)) }); return { exposure: 1.2, bloom: 0.75, dof: 0.2, vig: 0.48 };
  });

  // ---- 24  it was yours. Her light goes out -----------------------------------------------------------------------------------
  F.shot(T('d8'), Math.max(tail, ctx.script.duration) + 1, (t, k, age) => {
    const last = E('d8'), out0 = 1 - smooth((t - last - 0.35) / 1.1); silver(t, { fall: 0.12 * out0, fireflies: 0.9 + 1.5 * out0 }); he(t, NEAR, { yaw: Math.PI + 0.02, quick: true }); const him = prince.head().add(V(-0.05, 0.15, -0.75));
    she(t, CLOSE, { yaw: HALF + 0.95, look: him, lookK: 0.85, stars: 0.5 * out0, aura: out0, face: { love: 0.45, sad: 0.5, wet: 1 }, tears: 0.45 * smooth((t - last + 0.2) / 0.8), spark: 1.5, say: say('daksha', t), blink: pulse(t, last + 0.16, last + 0.42, 0.1), sea: 0.1 }, { k: out0, sparks: out0 }); prince.root.visible = false;
    const h = her.head(), e = smooth(clamp(age / 2.8)); F.focus(h, 0.9); her.lit({ ...MOONLIT, color: SILVER, key: 0.95 + 0.25 * (1 - out0), rimColor: out0 > 0.5 ? '#a8ffc8' : '#bcd8ff', rim: 1.5 }); around(t, h, lerp(0.84, 0.70, e), Math.PI + 0.02, 0.0, { fov: 31, shift: V(-0.012, -0.030, 0), hand: 0.003 }); return { exposure: 1.2 - 0.06 * (1 - out0), bloom: 0.75, dof: 0.26, sat: 1.05 - 0.2 * (1 - out0), vig: 0.45 + 0.12 * (1 - out0) };
  });

  // On the small pictures the cost of each one goes to the log
  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; const looking = new URLSearchParams(location.search).get('w') !== '1080';
  return { ...done, frame: (t) => { info.reset(); const look = done.frame(t); if (looking) setTimeout(() => console.error(`t ${t.toFixed(2)} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return look; } };
}
