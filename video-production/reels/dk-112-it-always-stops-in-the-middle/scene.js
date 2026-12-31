// Daksha, episode 12: It Always Stops in the Middle. The end of season 1.
// Places: the class (morning), the corridor, the room (evening), the clearing with the plain stone (night), the archive of Veloria, and three memories:
// the first night (episode 1), the lake at 00:04 and the archive (episode 6). Memories use the camera and the light of their episodes.
import * as THREE from 'three';
import { film } from '/cine/film.js';
import { clearing, lake, nature as N } from '/cine/nature.js';
import { campus, room } from '/cine/places.js';
import { person, CURLS } from '/cine/people.js';
import { parrot } from '/cine/beings.js';
import { V, lerp, clamp, smooth, ss, noise } from '/lib.js';
import { sash as sashOf, log } from '/reels/dk-101-the-parrot-who-knew-my-name/props.js';
import { fewShadows, dinner } from '/reels/dk-102-do-not-laugh/props.js';
import { ribbon, glasses, fringe, idCard, meeraThings, pen } from '/reels/dk-103-present-sir/props.js';
import { drop, sparks } from '/reels/dk-104-one-tear/props.js';
import { girl, softLips, archive, DARK, crystal, starfall } from '/reels/dk-106-elbows/props.js';
import { zyn, ledger, LEDGER, cleanNails } from '/reels/dk-107-four-minutes-at-sunset/props.js';
import { withMask, oneTear } from '/reels/dk-108-the-wrong-one-passed/props.js';
import { cohort } from '/reels/dk-110-nobody-complained-about-the-dal/cohort.js';
import * as P from './props.js';

const UP = V(0, 1, 0), HALF = Math.PI / 2, PI = Math.PI, GREEN = '#8dffa6', STONE = '#5dffb0', WARM = '#ffe6c4', sin = Math.sin;
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t)), xyz = (p) => ({ x: p.x, y: p.y, z: p.z }), turned = (x, y, z, yaw) => V(x, y, z).applyAxisAngle(UP, yaw);
// a look that travels: a head never jumps from one target to the next
const glide = (from, a, b, k) => { const way = (p) => p.clone().sub(from).normalize(); return way(a).lerp(way(b), clamp(k)).normalize().multiplyScalar(lerp(a.distanceTo(from), b.distanceTo(from), clamp(k))).add(from); };

export async function build(ctx) {
  const F = await film(ctx, { hour: 22 }), { T, end: E, part: Q } = F, say = (who, t) => F.saying(who, t), own = (o) => F.own(o);
  const hall = own(P.classMorning(F)), yard = own(campus(F)), home = own(room(F)), wood = own(clearing(F)), shore = own(lake(F)), white0 = own(archive(F)), last = own(P.lastShelf(F));
  const prince = own(softLips(await person(F, 'prince'))), meera = own(softLips(await person(F, 'meera'))), veer = own(softLips(await person(F, 'veer'))), friend1 = own(await person(F, 'friend1')), friend2 = own(await person(F, 'friend2')), sir = own(await person(F, 'dkSir')), uncle = own(await person(F, 'uncle'));
  const her = own(await girl(F)), copy = own(withMask(await zyn(F))), bird = own(parrot(F)), sash = sashOf(bird), glass = own(P.glassBird(F)), bow = ribbon(glass.bird); { const g = glass.bird.feet.g.children.at(-1); g.position.y = 0.70; g.traverse((o) => { if (o.material) { o.material.emissive.set('#1238c8'); o.material.emissiveIntensity = 0.9; } }); } fewShadows(bird.root, 6); cleanNails(prince); cleanNails(sir);
  const card = own(idCard(prince)), things = own(meeraThings(meera)), specs = own(glasses()), hairOfSir = own(fringe(sir)), biro = own(pen('#d8437a')), sheets = own(P.notes());
  const gem = own(crystal()), tear = own(drop()), motesOf = own(sparks(F, 50)), rings = own(P.voiceRings()), goldTear = own(oneTear(copy, { side: 1 }));
  { const c = new THREE.Color('#ffb53a'); prince.tears.track.material.color.copy(c).multiplyScalar(1.5); prince.tears.drops.material.uniforms.c.value = c.clone(); prince.tears.drops.material.uniforms.k.value = 1; tear.root.children[0].u.cA.value.set('#ff9a1e'); tear.root.children[0].u.cB.value.set('#ffe08a'); tear.root.children[1].material.color.set('#ffc45a'); }
  { const [bead, trail, spark, glow] = goldTear.root.children; bead.material.color.set('#ffd070'); bead.material.emissive.set('#ff9a1e'); bead.material.emissiveIntensity = 1.6; trail.material.blending = THREE.NormalBlending; trail.material.color.set('#f0940c').multiplyScalar(1.25); trail.material.opacity = 0.96; spark.material.color.set('#fff0c0'); glow.material.color.set('#ffb040'); trail.material.depthWrite = true; goldTear.root.children.forEach((o) => { o.renderOrder = 12; }); }
  const around = (t, p, d, a, h, { shift = V(), ...o } = {}) => F.cam(t, [p.x + sin(a) * d, p.y + h, p.z + Math.cos(a) * d], p.clone().add(shift), { fov: 30, hand: 0.005, focus: p, ...o });

  // ================================================================ the class ==========================================================
  const seat = hall.spots.seat, CHAIR = hall.spots.chair, SIR = hall.spots.sir, DESK = hall.spots.desk, SEATED = { prince: seat(0, 1), meera: seat(2, 1), veer: seat(2, 2), friend1: seat(3, 2), friend2: seat(1, 2) }, taken = new Set(['0,2', ...P.HALL.none, ...Object.values(SEATED).map((s) => `${s.c},${s.q}`)]);
  const rest = []; for (let q = 0; q < 5; q++) for (let c = 0; c < 5; c++) if (!taken.has(`${c},${q}`)) rest.push({ ...seat(c, q), near: c === 1 && q === 2 ? 0 : 1, model: [2, 0, 3, 1, 0, 2, 1, 3][(c * 3 + q * 5) % 8], top: ['#e8604a', '#3f8fd0', '#f0b840', '#58b07a', '#e6e2d6', '#b05ac0', '#f08a5a'][(c * 2 + q * 3) % 7] });
  const extra = [{ x: 0, z: 0, yaw: 0, near: 1, model: 1, top: '#f0b840' }, { x: 0, z: 0, yaw: 0, near: 1, model: 3, top: '#e8604a' }], pupils = own(await cohort(F, [...rest, ...extra], { seed: 6, shadow: true })), COUNT = rest.length;
  const bags = [['#e0563e', '#2a3a5a'], ['#2f7fc4', '#f0c850'], ['#f0b03a', '#5a3a2a'], ['#4a9a6a', '#22343a']].map(([a, b]) => own(P.bag(a, b))), planes = ['#fffdf4', '#ffe9a8', '#fffdf4', '#d8ecff'].map((c) => own(P.paperPlane(c)));
  const DAY = { color: '#fff0d0', rimColor: '#ffe2a0' }, sit = (who, t, s, o = {}) => who.at(t, { x: s.x, z: s.z, yaw: PI, pose: 'dkClass', wind: 0.05, ...o });
  const bagsAt = () => { bags[0].at(V(-3.42, 0, 5.62), HALF + 0.2, -0.16); bags[1].at(V(-3.40, 0, 6.05), HALF - 0.15, -0.14); bags[2].at(V(-1.98, 0, 5.30), 0.5, -0.10); bags[3].at(V(-1.98, 0, 4.02), 1.2, -0.10); };
  const quiet = (t, gone = []) => pupils.at(t, (s, i) => (i >= COUNT || gone.includes(`${s.c},${s.q}`) ? { hide: true } : { act: ['desk', 0], life: 1 }), { blobs: 0 });
  const teacher = (t, o = {}) => { sir.at(t, { ...xyz(SIR), yaw: 0, pose: 'stand', face: 'tired', wind: 0, ...o }); hairOfSir.at(); specs.wear(sir, o.slip ?? 1.0); return sir; };

  // 1  a loud class, and one chair in the sun
  F.shot(0, T('n2'), (t, k, age) => {
    hall.at(t, { at: V(-1.6, 0.8, 4.8), size: 4.6 }); { const l = F.film.lights; l.sun.intensity *= 3.0; l.hemi.intensity *= 0.60; } bagsAt(); const talk = (i, f = 7) => clamp(0.25 + 0.9 * sin(t * f + i * 2.4) * sin(t * 2.3 + i * 1.7)), laugh = (i) => 1 + clamp(0.6 + 0.5 * sin(t * 9 + i));
    pupils.at(t, (s, i) => {
      if (i === COUNT) return { act: ['laugh', t / 0.571], x: -1.66, z: 2.02, yaw: -0.25, mouth: laugh(1), life: 1 }; if (i === COUNT + 1) return { act: ['point', t * 0.9], x: -1.22, z: 2.45, yaw: -0.6, mouth: laugh(4), life: 1 }; if (s.c > 1) return { hide: true };
      const back = (i * 5) % 3 === 0; return { act: ['desk', 0], yaw: PI + (back ? (i % 2 ? 1.9 : -1.9) : (i % 2 ? 0.45 : -0.45)), turn: 0.45 * sin(t * 0.9 + i * 1.9), mouth: i % 3 ? talk(i) : laugh(i), life: 1 };
    }, { blobs: 0 });
    // Prince sits sideways in front of her desk, the only quiet one
    const me = SEATED.prince; prince.at(t, { x: me.x + 0.03, z: me.z + 0.02, yaw: 0.98, pose: 'sit', seat: P.SEAT, wind: 0.05, lean: [0.10, 0, 0], look: V(CHAIR.x, 0.62, CHAIR.z + 0.05), lookK: 0.8, face: { soft: 0.35, sad: 0.35 }, hands: { right: { to: V(CHAIR.x + 0.04, P.TABLE + 0.035, CHAIR.z - 0.56), f: V(0.25, -0.05, 1), n: V(0, -1, 0), p: V(-0.6, -0.6, -0.6), c: CURLS.rest } } }); card.at(t, { wind: 0.1 });
    const nap = SEATED.friend2; sit(friend2, t, nap, { pose: 'dkNap', face: 'sleep', blink: 0 });
    const S = V(-2.08, 0, 2.72), wave = sin(t * 5.2); veer.at(t, { ...xyz(S), yaw: 0.42, pose: 'stand', lean: [0.05, 0.1 * wave, 0], look: V(-1.2, 1.15, 4.6), face: 'laugh', say: true, hands: { right: { to: V(S.x - 0.33, 1.42 + 0.04 * wave, S.z + 0.30), f: V(0.1, 1, 0.1), n: V(0.1, 0, 1), p: V(-0.8, -1, 0), c: CURLS.hold } } }); const q = veer.hand('right'); sheets.root.visible = true; sheets.root.position.copy(q).add(V(0.01, 0.10, 0.035)); sheets.root.rotation.set(-0.12, 0.35 + 0.1 * wave, 0.08 + 0.10 * wave);
    planes[0].fly((t + 0.85) / 2.3, V(-0.3, 1.7, 9.2), V(-2.9, 1.8, 1.4), 0.36); planes[1].fly((t - 0.5) / 2.0, V(-1.2, 1.5, 2.2), V(-1.9, 1.7, 8.6), 0.50, 0.2); planes[2].fly((t - 1.7) / 2.1, V(-0.5, 1.6, 8.6), V(-2.6, 1.5, 2.0), 0.42);
    F.rimFor(V(CHAIR.x, 0.9, CHAIR.z), { k: 0.8, key: 0.7, face: 0.4, rim: 1.6, ...DAY, side: 1 }); F.rimFor(prince.head(), { k: 0.9, ...DAY });
    const e = smooth(k); F.cam(t, [lerp(-1.35, -1.58, e), lerp(1.70, 1.46, e), lerp(10.1, 8.9, e)], [lerp(-2.32, -2.44, e), lerp(1.00, 0.64, e), 5.0], { fov: 45, hand: 0.006, focus: V(CHAIR.x, 0.8, CHAIR.z) }); return { exposure: 1.10, bloom: 0.75, dof: 0.12, sat: 1.12, vig: 0.42, tint: '#fff4ec' };
  });

  // 2  the register: the last name, and a year of the same letter
  const c2 = Q('n2', 0.61), BOOK = DESK.clone().add(V(0, 0.040, 0.0)), page = own(ledger()), year = own(P.yearPage()), cover = P.bookBody(), book = own({ root: cover }); cover.position.copy(BOOK); cover.rotation.y = PI;
  const pageAt = () => { cover.visible = true; page.root.visible = true; page.root.position.copy(BOOK).add(V(0.212, 0.0035, 0)); page.root.rotation.set(0, PI, 0); page.at(1, 0); year.root.visible = true; year.root.position.copy(BOOK).add(V(-0.212, 0.004, 0)); year.root.rotation.set(0, PI, 0); page.root.updateMatrixWorld(true); year.root.updateMatrixWorld(true); }; void book;
  F.shot(T('n2'), c2, (t, k, age) => {
    hall.at(t, { at: BOOK, size: 1.2, sun: [-0.70, 0.60, 0.20] }); pageAt(); const go = clamp(age / 1.25), step = smooth(clamp(go * 3 % 1 * 1.6)), row = go >= 1 ? 1 : (Math.floor(go * 3) + step) / 3, v = lerp(0.255, LEDGER.daksha, row), away = smooth((age - 1.30) / 0.95), tip = page.spot(lerp(0.052, 0.10, row), v - 0.006), wrist = tip.clone().add(V(-0.050, 0.075, -0.155)).add(V(0.10, 0.05, -0.06).multiplyScalar(away));
    sir.at(t, { x: 0.16, y: SIR.y, z: 0.98, yaw: 0, pose: 'idle', lean: [0.60, 0, 0], look: tip, wind: 0, hands: { right: { to: wrist, f: V(0.24, -0.42, 1), n: V(0.15, -1, -0.35), p: V(-1, -0.2, -0.4), c: CURLS.point }, left: { to: V(0.56, 0.90, 1.28), f: V(-0.5, -0.2, 1), n: V(0, -1, 0), c: CURLS.rest } } });
    const a = page.spot(0.24, lerp(0.46, 0.79, smooth(clamp(age / 0.95)))), b = year.spot(0.50, 0.47), see = a.clone().lerp(b, away); F.rimFor(see.clone().add(V(0, 0.12, 0)), { k: 0.8, key: 1.0, rim: 0.2, color: '#ffd9a0', rimColor: '#ffd9a0' }); F.film.lights.hemi.intensity *= 0.70; F.lamp(1, see.clone().add(V(-0.22, 0.42, -0.10)), 0.32, '#ffdcaa', 1.8); F.cam(t, see.clone().add(V(0, lerp(0.40, 0.56, away), -0.13)), see.clone().add(V(0, 0, 0.004)), { fov: 38, roll: -0.05 + 0.05 * away, hand: 0.003, focus: see }); return { exposure: 1.28, bloom: 0.35, dof: 0.22, vig: 0.4, tint: '#ffefd8' };
  });

  // 3  he calls her name and looks at the chair over his glasses, like a man who has all day
  F.shot(c2, T('m1'), (t, k, age) => {
    hall.at(t, { at: V(0, 1.2, 1.4), size: 3.0 }); quiet(t); pageAt(); const up = smooth((age - 0.30) / 0.34), chair = V(CHAIR.x, 0.95, CHAIR.z); const eyes0 = V(SIR.x, 1.62, SIR.z);
    teacher(t, { look: glide(eyes0, DESK.clone().add(V(0.1, 0.05, 0.05)), chair, up), lookK: lerp(0.85, 0.80, up), nod: 0.10 * up, face: [{ calm: 0.5 }, { calm: 0.3, BRW_Surprised: 0.55 }, up], blink: pulse(age, 0.24, 0.44, 0.07), hands: { left: { to: DESK.clone().add(V(0.24, 0.075, -0.06)), f: V(-0.4, -0.05, 1), n: V(0, -1, 0), c: CURLS.rest }, right: { to: DESK.clone().add(V(-0.20, 0.080, -0.08)), f: V(0.35, -0.25, 1), n: V(0, -1, 0), c: CURLS.pen } } });
    const h = sir.head(); F.rimFor(h, { k: 0.9, key: 0.85, rim: 1.6, ...DAY, color: '#e9eeff', side: 1 }); F.cam(t, [h.x - 0.52, h.y - 0.10, h.z + lerp(1.62, 1.50, smooth(k))], [h.x + 0.02, h.y - 0.16, h.z], { fov: 34, hand: 0.004, focus: h }); return { exposure: 1.06, bloom: 0.55, dof: 0.30, sat: 0.92, tint: '#fbf6ff' };
  });

  // 4  "Present, sir." She does not lift her head. Two others had already opened their mouths
  F.shot(T('m1'), T('a1'), (t, k, age) => {
    hall.at(t, { at: V(0.8, 0.9, 5), size: 3.0 }); quiet(t, ['2,0', '1,0', '3,0']); const m = SEATED.meera, shut = smooth((age - 0.50) / 0.22), P1 = { MTH_A: 0.62 * (1 - shut), BRW_Surprised: 0.5 + 0.2 * shut, EYE_Surprised: 0.25 };
    sit(veer, t, SEATED.veer, { x: m.x - 0.44, z: SEATED.veer.z - 0.10, yaw: PI + 0.1, look: glide(V(m.x - 0.44, 1.2, 5.3), V(-0.3, 1.5, 1), V(m.x, 1.15, m.z), shut), face: P1, blink: pulse(age, 0.62, 0.80, 0.07) }); sit(friend1, t, SEATED.friend1, { x: m.x + 0.46, z: SEATED.friend1.z + 0.12, yaw: PI - 0.12, look: glide(V(m.x + 0.46, 1.2, 5.4), V(0, 1.5, 1), V(m.x, 1.15, m.z), smooth((age - 0.62) / 0.2)), face: { MTH_O: 0.7 * (1 - smooth((age - 0.62) / 0.2)), BRW_Surprised: 0.6 } }); 
    sit(meera, t, m, { pose: 'dkWrite', look: V(m.x + 0.02, 0.76, m.z - 0.46), lookK: 0.45, face: { calm: 0.3, MTH_Fun: 0.12 }, say: say('meera', t) }); things.at(); { biro.root.visible = true; const a = meera.part('index3R'), b = meera.part('index2R'), tip = a.clone().addScaledVector(a.clone().sub(b), 0.9), web = meera.part('index1R').lerp(meera.part('thumb2R'), 0.35).add(V(0, 0.016, 0)); tip.y = P.TABLE + 0.006; biro.root.position.copy(tip); biro.root.quaternion.setFromUnitVectors(UP, web.sub(tip).normalize()); }
    const h = meera.head(); F.rimFor(h, { k: 0.95, key: 0.9, rim: 1.8, ...DAY, side: -1 }); F.rimFor(veer.head(), { k: 0.7, ...DAY }); F.cam(t, [h.x - 0.03, h.y + 0.02, h.z - lerp(1.14, 1.05, smooth(k))], [h.x + 0.01, h.y - 0.13, h.z + 0.4], { fov: 44, hand: 0.004, focus: h }); return { exposure: 1.12, bloom: 0.6, dof: 0.17, tint: '#fff8ea' };
  });

  // ================================================================ the corridor =======================================================
  const FL = 0.15, c5 = Q('m2', 0.365), X0 = -5.6, SPEED = 1.05, STOP = Q('m2', 0.80), corridor = (t, x) => { yard.at(t, { hour: 11, sky: { sun: [0.45, 0.55, 0.70], clouds: 0.35 }, air: { density: 0.012, rays: 0.8 } }); F.lamp(0, V(x + 1.2, 2.7, -10.2), 1.3, '#ffe9c0', 6); F.focus(V(x, 1.2, -9.9), 3.6); };
  const walked = (t) => SPEED * (t - T('a1')), busy = (t) => pupils.at(t, (s, i) => { if (i > 6) return { hide: true }; const v = i % 2 ? 1.05 : -1.0, lane = i % 2 ? -10.85 : -9.45, p = -9.5 + i * 1.7 + v * (t - T('a1')); return { act: ['march', t * 0.80 + i * 0.37], x: i % 2 ? p - 3.2 : p + 0.6, y: FL, z: lane + 0.15 * (i % 3), yaw: v > 0 ? HALF : -HALF, mouth: clamp(sin(t * 7 + i * 2)), life: 1 }; });
  // 5  he asks it as one asks about the weather
  F.shot(T('a1'), c5, (t, k, age) => {
    const d = walked(t), x = X0 + d; corridor(t, x); busy(t); const shrug = pulse(t, T('m2') + 0.10, T('m2') + 0.95, 0.24), mz = -10.32, pz = -9.83;
    prince.at(t, { x, y: FL, z: pz, yaw: HALF, walk: SPEED, dist: d, look: V(x + 0.35, 1.58, mz), lookK: 0.8 * ss(0.05, 0.4, age), face: { soft: 0.35, BRW_Surprised: 0.35 }, say: say('prince', t), wind: 0.2 }); card.at(t, { wind: 0.8, turn: 0.12 * sin(t * 5.5) });
    meera.at(t, { x: x + 0.04, y: FL, z: mz, yaw: HALF, walk: SPEED, dist: d + 0.31, look: V(x + 2.4, 1.52, mz + 0.2).lerp(prince.head(), 0.55 * ss(0.35, 0.8, age)), lookK: 0.75, tilt: 0.12 * shrug, lean: [0, 0, 0.03 * shrug], face: [{ soft: 0.4 }, { BRW_Surprised: 0.7, MTH_Down: 0.25 }, shrug], say: say('meera', t), wind: 0.25 }); things.at();
    F.rimFor(prince.head(), { k: 0.9, key: 0.9, rim: 1.5, ...DAY }); F.rimFor(meera.head(), { k: 0.8, key: 0.9, rim: 1.3, ...DAY }); F.cam(t, [x + 2.12, 1.52, -9.98], [x, 1.37, -10.07], { fov: 38, hand: 0.012, focus: prince.head() }); return { exposure: 1.10, bloom: 0.55, dof: 0.20 };
  });
  // 6  three steps later something lies on the tip of her tongue
  F.shot(c5, T('n3'), (t, k, age) => {
    const slow = clamp((t - STOP) / 0.45), d = walked(Math.min(t, STOP)) + SPEED * 0.45 * (slow - slow * slow / 2), x = X0 + d, near = ss(STOP + 0.10, STOP + 0.45, t), gone = ss(T('n3') - 0.36, T('n3') - 0.10, t); corridor(t, x); busy(t); const mz = -10.34, dp = walked(t) + 0.10, px = X0 + dp;
    prince.at(t, { x: px, y: FL, z: -9.70, yaw: HALF, walk: SPEED, dist: dp, look: V(px + 3, 1.6, -9.7), lookK: 0.5, face: 'soft', wind: 0.2, lite: true }); card.at(t, { wind: 0.8 });
    meera.at(t, { x: x + 0.04, y: FL, z: mz, yaw: HALF, walk: SPEED * (1 - slow), dist: d + 0.31, blend: slow > 0 ? ['walk', 'stand', smooth(slow)] : undefined, look: V(x + 2.4, 1.50, mz + 0.12).lerp(V(x + 1.9, 2.05, mz + 1.05), near * (1 - gone)), lookK: 0.8, tilt: 0.10 * near * (1 - gone), face: [{ soft: 0.45, MTH_Fun: 0.15 }, { BRW_Surprised: 0.75, BRW_Sorrow: 0.35, EYE_Surprised: 0.30, MTH_O: 0.12, spark: 1.5 }, near * (1 - 0.8 * gone)], say: say('meera', t), blink: pulse(t, T('n3') - 0.34, T('n3') - 0.12, 0.08), wind: 0.15 }); things.at();
    const h = V(x + 0.04, 1.63, mz); F.rimFor(meera.head(), { k: 0.95, key: 1.0, rim: 1.7, ...DAY }); F.cam(t, [x + lerp(1.46, 1.22, smooth(k)), 1.56, mz + 0.34], [x, h.y - 0.07, mz + 0.05], { fov: 34, hand: 0.008, focus: meera.head() }); return { exposure: 1.10, bloom: 0.6, dof: 0.24 };
  });

  // ================================================================ the room ===========================================================
  const table = own(P.laidTable()), dishes = [own(dinner()), own(dinner())]; dishes.forEach((d) => { d.root.children[0].visible = false; }); const COVER = V(0, 0.026, 0);
  // 7  two plates
  F.shot(T('n3'), T('n4'), (t, k, age) => {
    home.at(t, { hour: 20.5, lamp: 0.95, fairy: 0.25, rain: 0, fan: 2.4, wind: 0.3 }); table.root.visible = true; const A = table.plate(0), B = table.plate(1), down = 1 - ss(0.55, 1.20, age), turnK = ss(1.75, 2.15, age), fix = pulse(age, 2.25, 3.05, 0.25), leave = ss(3.30, 3.95, age), off = 1 - ss(2.45, 2.80, age), lift = V(0.10 * down, 0.30 * down, -0.22 * down);
    dishes[0].at(t, { plate: A, cover: A.clone().add(COVER), steam: 0.6 }); const Bp = B.clone().add(lift), c = Bp.clone().add(COVER).add(V(0.020 * off, 0.004 * off, -0.014 * off)); dishes[1].at(t, { plate: Bp, cover: c, tilt: 0.07 * off, steam: 0.6 * (1 - down) });
    const u = V(P.LAID.x + 0.10, 0, P.LAID.z - 0.47 - 0.10 * leave), hold = 1 - ss(1.25, 1.55, age), rest = V(B.x + 0.30, P.LAID.y + 0.030, B.z - 0.10), wristOf = (s) => Bp.clone().add(V(s * 0.150, 0.022, -0.080)), grip = c.clone().add(V(0.062, 0.066, -0.105)), up2 = V(u.x + 0.24, 0.98, u.z + 0.16);
    const R = rest.clone().lerp(wristOf(-1), hold).lerp(V(u.x - 0.24, 0.95, u.z + 0.12), leave), L = rest.clone().lerp(wristOf(1), hold).lerp(grip, fix).lerp(up2, leave); uncle.at(t, { ...xyz(u), yaw: 0.0 + 0.9 * leave, blend: ['dkBend', 'stand', leave], lean: [0.0, 0.05, 0], nod: -0.42 * (1 - leave), look: glide(V(u.x, 1.4, u.z + 0.2), A, B, 0.55 + 0.45 * turnK), lookK: 0.62, face: [{ calm: 0.5 }, { soft: 0.45, sad: 0.42, BRW_Sorrow: 0.3 }, turnK], blink: pulse(age, 1.70, 1.92, 0.08), hands: { left: { to: L, f: V(-0.75, -0.25, 0.6).lerp(V(-0.45, -0.55, 0.7), fix), n: V(-0.2, -0.95, 0.1), p: V(1, -0.2, -0.4), c: hold > 0.5 ? CURLS.cup : CURLS.rest, k: 1 - leave }, right: { to: hold > 0.5 ? R : V(A.x - 0.05, P.LAID.y + 0.045, P.LAID.z - 0.20), f: V(0.75, -0.2, 0.6), n: V(0.2, -0.95, 0.1), p: V(-1, -0.2, -0.4), c: hold > 0.5 ? CURLS.cup : CURLS.rest, k: 1 - leave } } });
    const h = uncle.head(); F.rimFor(h, { k: 0.95, key: 1.0, face: 0.7, rim: 1.6, color: '#ffe0b0', rimColor: '#ffc878' }); F.lamp(1, V(P.LAID.x - 0.4, 1.5, P.LAID.z + 0.5), 0.5, '#ffd08a', 3); F.focus(V(P.LAID.x, 0.8, P.LAID.z), 1.6); F.cam(t, [P.LAID.x - 0.30 + 0.08 * k, 1.00, P.LAID.z + lerp(1.92, 1.66, smooth(k))], [P.LAID.x + 0.05, lerp(0.90, 0.85, smooth(k)), P.LAID.z - 0.15], { fov: 41, hand: 0.005, focus: V(B.x, 0.72, B.z) }); return { exposure: 1.10, bloom: 0.6, dof: 0.12, vig: 0.5, tint: '#fff2dc' };
  });

  // ================================================================ the clearing =======================================================
  const HURT = { droopL: 1, openL: 0.2, outL: 0.62, liftL: -0.5 }, TIED = { droopL: 0.18, openL: 0, outL: 0.02, liftL: 0 }, G = wood.ground, top = wood.spots.stone[1], WAY = V(-0.79, 0, 0.61), on1 = (d) => { const p = V(0.15, 0, -0.45).addScaledVector(WAY, d); p.y = G(p.x, p.z); return p; }, NEST = V(0.15, top + 0.022, -0.45), STAND = on1(1.25), NEAR = on1(0.60), A1 = yawTo(NEST, STAND), H1 = A1 + PI;
  const trunk = own(log(G, V(-1.98, 0, -0.06), V(-0.74, 0, 1.54), 0.19)), mark = own(P.presentStone(G, G(P.MARK.x, P.MARK.z))), leavesOf = (w) => { const l = new Set(); w.root.traverse((o) => { if (o.material?.isMeshLambertMaterial) l.add(o.material); }); return [...l]; }, leafy = [...new Set([...leavesOf(wood), ...leavesOf(shore)])];
  const kid = (w, i) => { const l = []; w.root.children[i].traverse((o) => { if (o.isMesh) l.push(o); }); return l; }, blades = kid(wood, 12).map((o) => [o, o.count]); [7, 11].forEach((i) => kid(wood, i).forEach((o) => { o.castShadow = false; }));
  const moonlit = (o) => { const l = F.film.lights; l.sun.intensity *= o.sun ?? 0.75; l.hemi.intensity *= o.hemi ?? 0.42; l.fill.intensity *= o.fill ?? 0.4; F.scene.environmentIntensity *= o.env ?? 0.42; leafy.forEach((m) => m.color.set(o.hue ?? '#7f9fe6')); N.nBoost.value = o.boost ?? 1.25; N.nShade.value.set(0.42, 0.66, 1.2); };
  const night = (t, o = {}, sky = {}) => { F.sky({ hour: 22, clouds: 0.3, ...sky }); F.fog({ ...wood.air, color: wood.air.color.multiply(new THREE.Color(0.42, 0.50, 0.72)), ...(o.air || {}) }); wood.at(t, { frame: 0, glow: 1.5, ...o }); moonlit(o); if (o.first) F.on(trunk); blades.forEach(([m, n]) => { m.count = Math.round(n * (o.grass ?? 0.65)); }); };
  // a year later: the same place, and behind the flat stone stands a plain one
  const later = (t, o = {}, lit = 0) => { night(t, { fireflies: 1.2, ...o }); mark.at(t, lit); };
  const SITS = V(0.03, top - 0.012, -1.22), sits = (t, o = {}) => prince.at(t, { ...xyz(SITS), yaw: 0, pose: 'sitGround', wind: 0.12, ...o }), PALM = [0.42, 0.10, 0.14, 0.22, 0.30], MOONY = { color: '#e2ecff', rimColor: '#9fd4ff' };
  // his open right hand with the small stone on it. p: where the wrist is, shut 0..1: the fingers close
  const palm = (p, shut = 0, o = {}) => ({ right: { to: p, f: V(0.62, 0.10, 0.75).lerp(V(0.70, 0.72, 0.05), shut), n: V(0.04, 1, -0.12).lerp(V(-0.10, 0.15, -1), shut), p: V(-0.7, -1, 0.1), c: PALM.map((c, i) => lerp(c, CURLS.fist[i], shut)), ...o }, left: { to: V(0.34, top + 0.045, -1.24), f: V(0.6, -0.1, 0.8), n: V(0, -1, 0), p: V(0.3, 0, -1), c: CURLS.open } });
  const stoneAt = (t, live, size = 1.05) => { prince.hold(gem, 'right', [0.0, 0.036, 0.022], [0.2, 0.5, 1.45]); gem.at(t, null, live, [0, 0, 0], size); return gem.root.position; };
  const shineOn = (g, k, up = 0.10, reach = 2.2) => F.lamp(1, g.clone().add(V(0, up, 0.06)), k, STONE, reach);

  // 8  one plain stone, one word
  const c8 = Q('n4', 0.43), c9 = T('n5');
  F.shot(T('n4'), c8, (t, k) => {
    later(t, { fireflies: 2.2, mist: 0.8, air: { density: 0.010 } }, 0.10); const p = V(P.MARK.x - 0.80, 0, P.MARK.z + 0.10); p.y = G(p.x, p.z); prince.at(t, { ...xyz(p), yaw: 0.95, pose: 'stand', lean: [0.10, 0, 0.04], look: mark.spots.word.clone().add(V(0, 0, 0.12)), lookK: 0.8, wind: 0.25, face: { soft: 0.4, sad: 0.35 }, hands: { left: { to: mark.spots.top.clone().add(V(-0.11, -0.165, 0.06)), f: V(0.95, -0.12, 0.25), n: V(0.1, -1, 0.1), p: V(0.2, -1, -0.4), c: CURLS.rest } } }); F.focus(V(0, 0.7, -0.8), 3.4); F.rimFor(prince.head(), { k: 0.8, key: 0.55, face: 0.4, rim: 2.0, ...MOONY }); F.lamp(0, V(0.62, 1.30, -0.55), 1.0, '#d8e8ff', 2.6);
    const e = smooth(k); F.cam(t, [lerp(0.40, 0.26, e), lerp(1.30, 1.16, e), lerp(3.10, 1.95, e)], [lerp(-0.20, -0.26, e), lerp(0.96, 0.88, e), -1.7], { fov: 40, hand: 0.007, focus: mark.spots.word }); return { exposure: 1.22, bloom: 0.8, dof: 0.10, vig: 0.5 };
  });
  // 9  it looks like nothing
  const HAND = V(-0.20, top + 0.34, -0.80);
  F.shot(c8, c9, (t, k) => {
    later(t, { fireflies: 1.4, grass: 0.5 }); const w = HAND.clone().add(V(0, 0.004 * sin(t * 1.4), 0)); sits(t, { look: w, lookK: 0.8, hands: palm(w) }); const g = stoneAt(t, 0.03, 0.85); F.focus(g, 0.9); F.rimFor(g, { k: 0.7, key: 1.2, rim: 1.8, face: 0.8, color: '#f4f2ff', rimColor: '#a8d8ff', reach: 1.4 });
    F.cam(t, [g.x + 0.07 - 0.04 * k, g.y + 0.155, g.z + lerp(0.50, 0.42, smooth(k))], [g.x, g.y - 0.022, g.z], { fov: 32, hand: 0.003, focus: g }); return { exposure: 1.18, bloom: 0.6, dof: 0.34, vig: 0.5 };
  });

  // 10  a gold tear. The gold goes in, the light comes on
  const c10 = Q('n5', 0.60), LIT = Q('n5', 0.415), LET = LIT - 0.42, UNDER = V(-0.065, top + 0.39, -0.85), lit = (t) => ss(LIT + 0.02, LIT + 0.30, t);
  F.shot(c9, c10, (t, k, age) => {
    later(t, { fireflies: 1.0, grass: 0.4 }); const live = lit(t); sits(t, { lean: [0.16, 0, 0], nod: 0.34, look: UNDER, lookK: 0.55, face: { sad: 0.95, BRW_Sorrow: 0.4 }, tears: 0.95, blink: 0.55, hands: palm(UNDER) }); const g = stoneAt(t, live * (0.42 + 0.04 * sin(t * 20)) + 0.5 * live * (1 - ss(0.05, 0.5, t - LIT))), chin = prince.onFace(0.0, -0.108, 0.018), fall = clamp((t - LET) / (LIT - LET)), grow = ss(c9 - 0.2, LET, t), at = chin.clone().lerp(g.clone().add(V(0, 0.012, 0)), fall * fall); at.x = lerp(chin.x, g.x, fall); at.z = lerp(chin.z, g.z, fall);
    tear.at(t, at, fall < 1 ? 0.0085 * (0.35 + 0.65 * grow) : 0, 1, fall > 0 && fall < 1 ? 0.8 : 0.15); motesOf.at(t - LIT, g, { size: 0.10, k: 1 }); shineOn(g, 0.055 * live, 0.06, 1.8); F.focus(g, 0.9); const m = chin.clone().lerp(g, 0.55); F.rimFor(m, { k: 0.6, key: 1.15, rim: 1.9, face: 0.8, color: '#ffe6c8', rimColor: '#9fd4ff', reach: 1.5 });
    const e = smooth(clamp((t - LET + 0.15) / 0.7)); F.cam(t, [m.x - 0.05, m.y + 0.03 - 0.03 * e, m.z + 0.80], [m.x, lerp(chin.y - 0.070, g.y - 0.025, e), m.z], { fov: 35, hand: 0.003, focus: at.z ? g.clone().lerp(chin, 1 - e) : g }); return { exposure: 1.18, bloom: 0.8, dof: 0.17, vig: 0.5 };
  });
  // 11  one word by accident, and it answers in the rhythm of his voice
  const word = (t) => pulse(t, c10 + 0.52, c10 + 0.80, 0.07) + 0.8 * pulse(t, c10 + 0.84, c10 + 1.12, 0.07), VOICE = V(-0.035, top + 0.500, -0.80);
  F.shot(c10, T('n6'), (t, k, age) => {
    later(t, { fireflies: 1.0, grass: 0.4 }); const w = word(t), after = ss(0.95, 1.25, age), live = 0.26 + 0.42 * w; sits(t, { lean: [0.10, 0, 0], nod: 0.10, look: VOICE.clone().add(V(0.10, 0.02, 0.08)), lookK: 0.72, face: [{ sad: 0.55, soft: 0.3 }, { awe: 0.7, sad: 0.25 }, after], tears: 0.7, spark: 1.6, blink: pulse(age, 0.18, 0.38, 0.07), hands: palm(VOICE), say: w > 0.05 }); const g = stoneAt(t, live); rings.at(t, g.clone().add(V(0, 0.02, 0)), 0.35 * w, 0.5, F.camera); shineOn(g, 0.03 + 0.09 * live, 0.03, 2.0);
    const h = prince.head(); F.focus(h, 0.9); F.rimFor(h, { k: 0.55, key: 0.55, face: 0.3, rim: 1.9, ...MOONY }); F.cam(t, [h.x + 0.05, h.y - 0.10, h.z + lerp(1.08, 0.98, smooth(k))], [h.x - 0.005, h.y - 0.115, h.z], { fov: 33, hand: 0.003, focus: h }); return { exposure: 1.18, bloom: 0.8, dof: 0.24, vig: 0.52 };
  });

  // ================================================================ the archive ========================================================
  const white = (t, o = {}) => { F.sky({ hour: 11, clouds: 0, sun: [0.25, 1, 0.45] }); F.fog({ density: o.haze ?? 0.013, height: 40, rays: 0, gaps: 0, glow: 0, color: new THREE.Color('#d3e2f5') }); white0.at(t, { through: !!o.through }); const l = F.film.lights; l.sun.intensity *= o.sun ?? 0.42; l.hemi.intensity *= o.hemi ?? 0.75; l.fill.intensity *= 0.6; F.scene.environmentIntensity *= o.env ?? 0.8; };
  const keeper = (t, o) => her.at(t, { size: 1.02, coat: 1, stars: 0, sea: 0.02, wind: 0.05, spark: 0.7, ...o }), COLD = { color: '#eaf3ff', rimColor: '#a8d4ff', k: 0.5 }, LIES = V(DARK.x - 0.045, DARK.y + 0.031, DARK.z + 0.005), TURN = [0, 0.75, 1.45];
  const speech = (t) => 0.55 + 0.45 * Math.abs(sin(t * 8.3) * sin(t * 3.1 + 1)) ;
  // 12  the same stone, under dust. The frame of episode 6
  const c12 = Q('n6', 0.45), dusk = own({ root: new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateY(HALF), new THREE.MeshBasicMaterial({ color: '#030b14', transparent: true, opacity: 0.86, depthWrite: false, fog: false })) }); dusk.root.position.set(LIES.x - 0.34, DARK.y, DARK.z); // it takes the white shelves behind the stone back into the night
  F.shot(T('n6'), c12, (t, k, age) => {
    white(t, { sun: 0.14, hemi: 0.40, env: 0.42, haze: 0.005, through: true }); const live = ss(0.10, 0.55, age) * speech(t); gem.at(t, LIES, 0.14 + 0.40 * live, TURN, 1.35); dusk.root.visible = true; F.lamp(1, LIES.clone().add(V(-0.12, 0.07, 0.02)), 0.05 + 0.09 * live, STONE, 1.1); F.focus(LIES, 0.9); F.rimFor(LIES, { ...COLD, k: 0.9, key: 2.2, rim: 4.0, reach: 1.1 });
    F.cam(t, [2.40 - 0.16 * smooth(k), DARK.y + 0.125, DARK.z + 0.03], [LIES.x - 0.30, DARK.y + 0.018, DARK.z + 0.012], { fov: 25, hand: 0.002, focus: LIES }); return { exposure: 0.92, bloom: 0.75, dof: 0.26, sat: 0.95, vig: 0.5 };
  });

  // 13  episode 1: she has found the right face at last. Then she looks away
  const she = (t, o = {}) => { bird.at(t, { ...xyz(NEST), yaw: A1, scale: 1.4, glow: 0.42, stars: 0.8, wind: 0.14, crouch: 0.75, ...(o.tied ? TIED : HURT), ...o }); sash.at(t, { on: !!o.tied, lift: 0 }); F.lamp(0, bird.eye.clone().add(V(-0.05, 0.10, 0.16)), 0.055, GREEN, 2.6); return bird; };
  F.shot(c12, T('n7'), (t, k, age) => {
    night(t, { first: 1, wind: 0.5, fireflies: 0.7, grass: 0 }); prince.at(t, { ...xyz(NEAR), yaw: H1, pose: 'kneelBoth', lean: [0.40, 0, 0], quick: true }); const away = smooth((age - 1.55) / 0.55), eyes = prince.head(); prince.root.visible = false; const aim = glide(V(NEST.x, NEST.y + 0.2, NEST.z), eyes, V(1.6, top + 0.05, 0.9), away);
    she(t, { tied: 1, yaw: A1 + 0.15, look: aim, eye: lerp(1.0, 0.72, away), low: lerp(1, 0.9, away), tilt: -0.34, pupil: 0.62, wet: 1, crest: lerp(0.3, 0.12, away), life: 0, blink: 0, ruff: 0.15, breath: 0.7, glow: 0.55, wind: 0.05 });
    F.focus(bird.eye, 0.8); F.rimFor(bird.eye, { k: 0.5, key: 0.8, rim: 1.7, color: '#ffe2ae', reach: 1.6 }); around(t, bird.eye, lerp(0.56, 0.47, smooth(k)), A1 + 0.36, 0, { fov: 27, shift: V(-0.004, -0.022, 0), hand: 0.0015 }); return { exposure: 1.2, bloom: 0.75, dof: 0.34 };
  });

  // 14  he could do it. It would be easy
  const c14 = Q('n7', 0.545), CLOSE = V(-0.11, top + 0.515, -0.79);
  F.shot(T('n7'), c14, (t, k, age) => {
    const shut = smooth((age - 0.45) / 0.55), out = 1 - ss(0.80, 1.05, age); later(t, { fireflies: 1.0 * out, grass: 0.4 }); sits(t, { lean: [0.07, 0, 0], nod: 0.06, look: glide(V(0, top + 0.75, -1.0), CLOSE.clone().add(V(0.1, 0.03, 0.08)), V(0.25, top + 0.30, 2.0), 0.35 * ss(1.35, 1.75, age)), lookK: 0.70, face: [{ sad: 0.45, soft: 0.2 }, { sad: 0.55, MTH_Down: 0.45, BRW_Angry: 0.12 }, shut], tears: 0.55, blink: pulse(age, 1.18, 1.40, 0.08), hands: palm(CLOSE, shut) }); const g = stoneAt(t, 0.42 * out, lerp(1.05, 0.9, shut)); gem.root.visible = shut < 0.90; shineOn(g, 0.09 * out, 0.05, 2.0);
    const h = prince.head(), m = h.clone().lerp(g, 0.42); F.focus(m, 1.0); F.rimFor(h, { k: 0.6, key: lerp(0.45, 0.62, 1 - out), face: 0.35, rim: 2.0, ...MOONY }); F.cam(t, [m.x - 0.16, m.y + 0.01, m.z + lerp(1.12, 1.00, smooth(k))], [m.x, m.y - 0.045, m.z], { fov: 36, hand: 0.003, focus: h.clone().lerp(g, 0.3) }); return { exposure: 1.18 - 0.10 * (1 - out), bloom: 0.7, dof: 0.18, vig: 0.55, sat: 1 - 0.14 * (1 - out) };
  });

  // 15  the life she would have: safe, straight, grey. The dark shelf is empty and she does not stop
  F.shot(c14, T('n8'), (t, k, age) => {
    white(t, { sun: 0.60, hemi: 0.55 }); const v = 0.80, z = -4.35 - age * v; keeper(t, { x: -0.12, y: 0, z, yaw: PI, walk: v, dist: age * v, face: { cold: 0.9 } }); F.focus(V(0, 1, z), 3.6); F.rimFor(her.head(), { ...COLD, key: 0.6 }); F.cam(t, [-0.86, 1.36, -1.55], [0.40, 1.22, -7.2], { fov: 44, hand: 0.0, focus: V(0, 1.3, z) }); return { exposure: 0.92, bloom: 0.45, dof: 0.08, sat: 0.72, vig: 0.28 };
  });

  // 16  episode 6, the lake at 00:04. This time the camera stays on her eyes: she knows
  const MOON = [0.16, 0.30, -1], fall = own(starfall()), onShore = (x, z) => V(x, shore.ground(x, z), z), meadow = [10, 13].map((i) => shore.root.children[i]); [6, 7, 8, 9, 12].forEach((i) => kid(shore, i).forEach((m) => { m.castShadow = false; }));
  const c16 = Q('n8', 0.575), SIT = onShore(0.27, 0.40), BESIDE = onShore(-0.29, 0.42);
  F.shot(T('n8'), c16, (t, k, age) => {
    F.sky({ hour: 22, moon: MOON, clouds: 0.22 }); F.fog({ ...shore.air, color: shore.air.color.multiply(new THREE.Color(0.42, 0.50, 0.72)) }); shore.at(t, { frame: 0, glow: 1.5, reflect: false, fireflies: 1.4 }); meadow.forEach((m) => { m.visible = false; }); moonlit({ sun: 0.8, hemi: 0.45, boost: 1.35 }); fall.at(t * 0.6 + 1.7, 0.25, V(0.22, 0.66, -1), 1.2, 0.80, 1.5);
    prince.at(t, { ...xyz(SIT), pose: 'sitGround', yaw: PI - 0.18, quick: true }); const lakeSpot = V(-0.1, 0.0, -2.2), him = prince.head(), knows = smooth((age - 0.55) / 0.7), glance = pulse(age, 1.50, 2.60, 0.35); prince.at(t, { ...xyz(SIT), pose: 'sitGround', yaw: PI - 0.18, wind: 0.2 });
    her.at(t, { ...xyz(BESIDE), pose: 'sitGround', yaw: PI + 0.22, look: lakeSpot, lookK: 0.80, gaze: [-0.16 * glance, 0.05 * glance], face: [{ calm: 0.3, soft: 0.3 }, { sad: 0.95, love: 0.25, MTH_Fun: 0.10 }, knows], blink: pulse(age, 1.22, 1.46, 0.09), spark: 1.45, wind: 0.18 }); her.shine(t, 0.45, { k: 0.45, sparks: 0.5 }); void him;
    const h = her.head(); F.focus(h, 0.8); her.lit({ rimColor: '#a8ffc8', key: 0.62, face: 0.38, rim: 1.7 }); around(t, h, lerp(0.86, 0.62, smooth(k)), PI - 0.22, 0.0, { fov: 32, shift: V(0.012, lerp(-0.060, -0.030, smooth(k)), 0), hand: 0.002 }); return { exposure: 1.2, bloom: 0.75, dof: 0.28 };
  });

  // 17  she has heard the last word. She presses it again
  F.shot(c16, T('n9'), (t, k, age) => {
    white(t, { sun: 0.22, hemi: 0.6, haze: 0.004 }); const off = ss(0.10, 0.22, age) * (1 - ss(1.50, 1.68, age)), press = pulse(age, 1.36, 1.72, 0.12), live = 1 - off, s = V(0.98, 0, DARK.z + 0.10), S2 = { ...xyz(s), yaw: -HALF + 0.75, pose: 'sitGround', nod: 0.06, tilt: 0.15, sleeve: [0.2, 0.5] }; keeper(t, { ...S2, quick: true });
    keeper(t, { ...S2, face: [{ sad: 0.8, worried: 0.2 }, { sad: 0.9, love: 0.35 }, ss(1.6, 2.1, age)], tears: 0.95, spark: 1.2, blink: pulse(age, 0.70, 1.02, 0.12), hands: { left: { to: her.onFace(0.125, -0.115 + 0.007 * press, 0.010), f: her.faceDir(-0.10, 1, -0.12), n: her.faceDir(-1, 0.05, 0.15), p: V(-0.3, -1, 0.6), c: CURLS.hold } } });
    her.hold(gem, 'left', [0, 0.012, 0.004], [0, 0, 0.2]); gem.at(t, null, live * (0.72 + 0.22 * sin(t * 17) * sin(t * 5)), [0, 0, 0], 1.25); const h = her.head(), g = gem.root.position; F.lamp(1, g.clone().add(V(-0.08, 0.03, 0.12)), 0.09 * live, STONE, 1.0); F.focus(h, 0.9); F.rimFor(h, { ...COLD, key: 0.8, k: 0.6 }); around(t, h, lerp(0.96, 0.80, smooth(k)), -HALF + 1.02, -0.02, { fov: 32, shift: V(0.02, -0.070, 0), hand: 0.002 }); return { exposure: 0.98, bloom: 0.6, dof: 0.26, sat: 0.92, vig: 0.42 };
  });

  // 18  the first night, before he comes. A broken wing, steps in the leaves; she puts her feathers straight. Then one second of silence
  F.shot(T('n9'), T('n10'), (t, k, age) => {
    night(t, { first: 1, wind: 0.35, fireflies: 0.9, grass: 0.5, mist: 0.6 }); const hear = smooth((age - 0.12) / 0.28), tidy = pulse(age, 0.40, 1.28, 0.20), ready = smooth((age - 1.18) / 0.30), dark = V(-1.5, top + 0.55, 1.6), wing = NEST.clone().add(V(0.12, 0.06, 0.10)), from = V(NEST.x, NEST.y + 0.2, NEST.z), aim = glide(from, V(-0.6, top - 0.1, 0.9), glide(from, dark, wing, tidy * 0.75), hear);
    she(t, { yaw: A1 + 0.05, look: aim, eye: lerp(0.80, 1.02, hear), low: 1, tilt: -0.30, pupil: lerp(0.50, 0.66, hear), wet: 1, crest: lerp(0.10, 0.42, ready), life: 0, blink: 0, ruff: 0.30 * tidy + 0.05 + 0.05 * tidy * sin(age * 34), breath: 0.8, glow: lerp(0.34, 0.60, ready), wind: 0.06, crouch: lerp(0.85, 0.42, ready), neck: lerp(0.1, 0.62, ready), openR: 0.13 * tidy, liftR: 0.10 * tidy, outR: 0.12 * tidy, droopL: lerp(1, 0.72, ready) });
    F.focus(bird.chest, 1.0); F.rimFor(bird.eye, { k: 0.55, key: 0.8, rim: 2.0, color: '#ffe2ae', rimColor: '#a8d8ff', reach: 1.8 }); const m = bird.chest.clone().lerp(bird.eye, 0.5); around(t, m, lerp(0.92, 0.86, smooth(k)), A1 + 0.42, 0.02, { fov: 29, shift: V(-0.010, -0.030, 0), hand: 0.0008 }); return { exposure: 1.2, bloom: 0.75, dof: 0.30, vig: 0.55 };
  });

  // 19  he begins to tell it, like to a friend, and a laugh escapes him
  const LAUGH = E('n10') - 0.10, TELL = V(-0.15, top + 0.40, -0.74);
  F.shot(T('n10'), T('n11'), (t, k, age) => {
    const open = smooth((age - 0.10) / 0.45), ha = ss(LAUGH, LAUGH + 0.16, t), live = open * (0.36 + 0.30 * speech(t)); later(t, { fireflies: 1.1 + 1.6 * open, grass: 0.55 }, 0.22 * open); const w = TELL.clone().add(V(0, 0.012 * sin(t * 3), 0));
    sits(t, { lean: [lerp(0.02, -0.06, ha), 0, 0.02 * sin(t * 2)], nod: lerp(0.10, -0.12, ha) + 0.03 * sin(t * 13) * ha, look: w.clone().add(V(0.12, 0.05, 0.10)), lookK: lerp(0.72, 0.42, ha), face: [{ soft: 0.7, sad: 0.12 }, { laugh: 0.95 }, ha], tears: 0.28, spark: 1.7, say: say('n', t) || undefined, blink: pulse(age, 0.55, 0.75, 0.07), hands: palm(w, 1 - open) }); const g = stoneAt(t, live); rings.at(t, g.clone().add(V(0, 0.03, 0)), 0.42 * live, 0.62, F.camera); shineOn(g, 0.16 * live, 0.05, 2.6);
    const h = prince.head(), m = V(h.x - 0.02, h.y - 0.20, h.z + 0.02), a = lerp(-0.66, 0.12, smooth(k)); F.focus(V(0, 0.8, -1.1), 2.0); F.rimFor(h, { k: 0.85, key: 0.95, face: 0.6, rim: 2.0, color: WARM, rimColor: '#9fd4ff' }); F.cam(t, [m.x + sin(a) * 1.52, m.y + 0.10, m.z + Math.cos(a) * 1.52], [m.x - 0.055, m.y - 0.045, m.z + 0.06], { fov: 39, hand: 0.005, focus: h }); return { exposure: 1.2, bloom: 0.85, dof: 0.14, vig: 0.48 };
  });

  // 20  on the dark shelf the stone wakes, and a pale hand takes it
  const cold = (t, o = {}) => copy.at(t, { size: 1.0, coat: 1, blink: 0, unmask: 1, stars: 0, wind: 0, spark: 0.9, wrist: false, sleeve: [0.5, 0.5], ...o }), c20 = Q('n11', 0.62);
  F.shot(T('n11'), c20, (t, k, age) => {
    white(t, { sun: 0.24, haze: 0.004, hemi: 0.55 }); const wake = ss(0.0, 0.35, age), reach = smooth((age - 0.35) / 0.55), take = smooth((age - 1.00) / 0.75), live = wake * (0.62 + 0.38 * speech(t)), s = V(1.05, 0, DARK.z + 0.43), way = V(0.55, -0.26, -0.79).normalize(), gone = V(-0.135, 0.050, 0.105).multiplyScalar(take), g = LIES.clone().add(gone), tip = g.clone().add(V(-0.012, 0.020, 0.012)).addScaledVector(way, -0.30 * (1 - reach));
    cold(t, { ...xyz(s), yaw: HALF + 0.35, look: g, lookK: 0.7, lean: [0.26, 0, 0], hands: { left: { to: tip.addScaledVector(way, -0.120), f: way, n: V(-0.10, -0.94, 0.30), p: V(0.0, -1, 0.6), c: CURLS.open.map((c, i) => lerp(c, [0.55, 0.80, 0.85, 0.9, 0.95][i], ss(0.85, 1.05, age))) } } });
    const grab = smooth((age - 0.90) / 0.16), palmAt = copy.hand('left').addScaledVector(way, 0.050).add(V(-0.004, -0.014, 0)); g.copy(LIES).lerp(palmAt, grab); // from here on it moves with her hand
    gem.at(t, g, 0.05 + 0.40 * live, [0.2 * take, 0.75, 1.45 - 0.5 * take], 1.3); F.lamp(1, g.clone().add(V(-0.09, 0.07, 0.05)), 0.035 * live, STONE, 1.2); F.focus(g, 0.8); F.rimFor(g, { ...COLD, k: 0.6, key: 1.2, rim: 2.0, reach: 1.3 }); const e = smooth(k), c = LIES.clone().lerp(g.clone().add(V(-0.013, 0, 0.016)), smooth((age - 0.40) / 0.75)); F.cam(t, [c.x - 0.52, c.y + 0.150, c.z - 0.40], [c.x, c.y + 0.030, c.z + 0.020], { fov: 30 - e, hand: 0.003, focus: g }); return { exposure: 1.16, bloom: 0.75, dof: 0.20, sat: 0.96, vig: 0.45 };
  });
  // 21  silver eyes, and a gold line that she did not order
  const FLOOR = V(0.98, 0, DARK.z + 0.10), floorSit = { ...xyz(FLOOR), yaw: -HALF + 0.75, pose: 'sitGround', sleeve: [0.2, 0.5] };
  const listens = (t, o = {}, live = 1) => { cold(t, { ...floorSit, nod: 0.04, tilt: 0.14, ...o, quick: true }); cold(t, { ...floorSit, nod: 0.04, tilt: 0.14, ...o, hands: { left: { to: copy.onFace(0.125, -0.115, 0.010), f: copy.faceDir(-0.10, 1, -0.12), n: copy.faceDir(-1, 0.05, 0.15), p: V(-0.3, -1, 0.6), c: CURLS.hold } } }); copy.hold(gem, 'left', [0, 0.012, 0.004], [0, 0, 0.2]); gem.at(t, null, live * 0.42, [0, 0, 0], 1.15); return gem.root.position; };
  F.shot(c20, T('z1'), (t, k, age) => {
    white(t, { sun: 0.22, hemi: 0.58, haze: 0.004 }); const live = 0.55 + 0.45 * speech(t), g = listens(t, { gaze: [0.05, -0.05], face: { cold: 0.55, EYE_Surprised: 0.12 }, blink: 0 }, live); goldTear.at(lerp(0.10, 0.95, smooth((age - 0.10) / 1.5)), 1); const h = copy.head(); F.lamp(1, g.clone().add(V(-0.02, 0.05, 0.10)), 0.026 * live, STONE, 0.8); F.focus(h, 0.9); F.rimFor(h, { ...COLD, key: 0.8, k: 0.62, rim: 1.4 });
    around(t, h, lerp(0.98, 0.90, smooth(k)), -HALF + lerp(0.62, 1.12, smooth(k)), 0.0, { fov: 32, shift: V(0.02, -0.070, 0), hand: 0.002 }); return { exposure: 0.98, bloom: 0.7, dof: 0.26, sat: 0.95, vig: 0.42 };
  });
  // 22  there is a second breath in the room
  const c22 = Q('z1', 0.60), BOARD = last.spots.board, breathOf = (t) => { const a = t - T('z1'); return clamp(ss(0.35, 1.25, a) - 0.75 * ss(1.55, 2.45, a) + 0.75 * ss(2.95, 4.60, a)); }, HEART = T('z1') + 3.05;
  const crystalAt = (t, o = {}) => { glass.at(t, { ...xyz(BOARD), yaw: 0.16, breath: breathOf(t), heart: ss(HEART, HEART + 0.9, t), nod: 0.10, cock: 0.05, ...o }); bow.at(t, { wind: 0, lift: 1.15 }); return glass; };
  F.shot(T('z1'), c22, (t, k, age) => {
    white(t, { sun: 0.40, hemi: 0.55, haze: 0.006 }); last.at(t, { web: 1.2 }); crystalAt(t, { shine: 1.5 }); const up = smooth((age - 0.18) / 0.55), from = V(FLOOR.x, 0.85, FLOOR.z), g = listens(t, { nod: lerp(0.10, -0.02, up), tilt: lerp(0.14, 0.02, up), look: glide(from, V(-0.6, 0.6, -5.8), BOARD.clone().add(V(0, 0.15, 0)), up), lookK: 0.85 * up + 0.05, turn: 0.25 * up, face: { cold: 0.4, EYE_Surprised: 0.35 * up }, say: say('zyn', t) }, 0.35); F.lamp(1, g.clone().add(V(-0.1, 0.03, 0.1)), 0.06, STONE, 1.0); F.lamp(2, BOARD.clone().add(V(0, 0.30, 0.35)), 0.35, '#bfe6ff', 2.2);
    F.focus(V(0.4, 0.8, -7), 3.4); F.rimFor(copy.head(), { ...COLD, key: 0.8 }); const e = smooth(clamp((age - 0.40) / 0.66)), way = V(1.30, -0.30, -1.60).normalize().lerp(V(0.30, 0.12, -5.85).normalize(), e).normalize(), eye = V(lerp(-0.35, -0.28, e), lerp(1.00, 1.18, e), lerp(-4.85, -5.05, e)); F.cam(t, eye, eye.clone().addScaledVector(way, 4), { fov: lerp(36, 19, smooth(clamp((age - 0.82) / 0.62))), hand: 0.003, focus: lerp(2.05, 5.95, e) }); return { exposure: 0.98, bloom: 0.75, dof: 0.13, sat: 0.95, vig: 0.42 };
  });
  // 23  in the crystal a small green light comes on. It does not go out
  F.shot(c22, ctx.script.duration + 1, (t, k, age) => {
    const e = smooth(clamp(age / 3.9)), green = ss(HEART, HEART + 0.9, t); white(t, { sun: 0.10, hemi: 0.34, haze: 0.003, env: 0.45 }); last.at(t, { green, web: 1.0 + 0.5 * green }); crystalAt(t, { shine: 1.15 }); const m = glass.heart.clone().add(V(0, 0.030, 0)); F.lamp(2, BOARD.clone().add(V(-0.25, 0.42, 0.30)), 0.14, '#cfeaff', 1.4); F.lamp(1, BOARD.clone().add(V(0.02, 0.05, 0.16)), 0.014 * green, '#4dff96', 0.8); F.lamp(3, BOARD.clone().add(V(0.42, 0.24, -0.02)), 0.05, '#8fc4ff', 1.0); F.focus(m, 0.7);
    F.cam(t, [m.x + lerp(-0.20, -0.09, e), m.y + lerp(0.050, 0.030, e), m.z + lerp(0.86, 0.66, e)], [m.x + 0.002, m.y + lerp(-0.012, -0.020, e), m.z - 0.04], { fov: 30, hand: 0.0015, focus: m.clone().add(V(0, 0, 0.03)) }); return { exposure: 1.08, bloom: 0.65, dof: 0.22, vig: 0.62, sat: 1.05 };
  });

  // On the small pictures the cost of each one goes to the log
  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; const looking = new URLSearchParams(location.search).get('w') !== '1080'; void noise;
  return { ...done, frame: (t) => { info.reset(); const look = done.frame(t); if (looking) setTimeout(() => console.error(`t ${t.toFixed(2)} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return look; } };
}
