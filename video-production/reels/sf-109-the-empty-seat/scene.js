// Seventy-Five, episode 9: "The Empty Seat". Every cut hangs on a line of script.json. The shots stand in the order of shots.md.
import * as THREE from 'three';
import { clamp, lerp, noise, outBack, smooth } from '/lib.js';
import { series, cast, beat } from '/seventyfive/kit.js';
import { register } from '/seventyfive/register.js';
import { gateBook } from '/seventyfive/props.js';
import { boysGate, BENCH } from '/seventyfive/places/boysgate.js';
import { bus, passengers, countryRoad } from '/seventyfive/places/bus.js';
import { busStop, mother, COUNTER } from '/seventyfive/places/busstop.js';
import { cvFolder } from '../sf-103-the-swimming-pool/props.js';
import { steelTiffin, carry, belt, storey, roti, envelope, scooter, smokeRing, milestone, sack, stool, ghost, sackUncle, TIFFIN } from './props.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, ease = (t, a, s) => smooth(beat(t, a, s)), SEAT = 0.44;

export async function build(ctx) {
  const K = await series(ctx, { hour: 12.6, measure: true }), { T, word: W, after: A } = K;
  const cut = { two: W('n1', 'Two') - 0.10, feet: W('n1', 'Eighty') - 0.10, sigh: A('m1', -0.02), late: W('n2', 'One absent') - 0.12, road: W('n2', "Vicky's") - 0.10, shy: W('n3', 'To give') - 0.10, chin: T('a1') - 0.05, guest: A('a1', 0.62), tiffin: W('n4', 'She packed') - 0.12, thumb: T('m3') + 1.02, take: T('n5') - 0.18, belt: W('n5', 'He took') - 0.10, guard: W('n5', 'gave') + 0.38, finger: W('n5', 'seat') + 1.08, uncle: W('n6', 'Then one') - 0.12, clock: W('n7', 'Both') + 0.30, floor: W('n7', 'could') + 0.02, gateEnd: A('n10', 0.12), tears: A('n10', 1.24) }; ctx.cuts = cut;
  K.counter = [{ line: 'n1', meher: 71.9, kabir: 70.3, at: -9 }, { line: 'n2', meher: 73.7, kabir: 72.2, plus: cut.late - K.line('n2').at + 0.12, secs: 1.2 }, { line: 'n7', meher: 73.0, kabir: 71.5, plus: cut.clock - K.line('n7').at + 0.18, secs: 0.75 }];
  const b = bus(K), folk = passengers(K), way = countryRoad(K), stop = busStop(K), yard = boysGate(K), S = b.spots, ST = stop.spots;
  const kabir = cast(K, 'kabir'), bare = cast(K, 'kabir', { ear: null }), meher = cast(K, 'meher'), owl = cast(K, 'meher', { slip: 'L', stampTurn: PI / 2 }), shade = ghost(cast(K, 'meher'), 0.55), vicky = cast(K, 'vicky'), maa = mother(K), man = sackUncle(K), guard = cast(K, 'guard');
  const tif = steelTiffin(K), strap = belt(K, tif), tiers = ['pickle', 'sabzi', 'laddoo'].map((n) => storey(K, n)), breads = storey(K, 'rotis', { n: 3 }), post = storey(K, 'envelopes'), last = roti(K, 2), bite = roti(K, 3, { fold: true }), white = envelope(K), rocket = scooter(K), ring = smokeRing(K), stone = milestone(K), bag = sack(K), folder = cvFolder(K), seat = stool(K), book = gateBook(K, { rows: [['8:10', 'BUS', 'LATE'], ['8:14', 'TWO', 'TIFFIN'], ['8:20', 'ROTI', 'SMELL']] }), reg = register(K, { marks: 9 });
  Object.entries({ kabir, bare, meher, owl, shade, vicky, maa, man, guard, tif, strap, post, last, bite, white, rocket, stone, bag, folder, book, reg, girl: folk.people.girl, sleeper: folk.people.sleeper, aunty: folk.people.aunty, boy: folk.people.boy, clerk: folk.people.uncle, bus: b, stop, yard, way }).forEach(([n, p]) => { (p.root || p).name = n; });
  const put = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { const r = o.root || o; r.visible = true; r.position.set(x, y, z); r.rotation.set(rx, ry, rz, 'YXZ'); r.updateMatrixWorld(true); return o; }, soft = (p, o = {}) => K.rimFor(p.isVector3 ? p : p.head(), { k: 0.75, rimColor: '#ffd9a0', ...o }), C = (k = 1, o = {}) => ({ counter: { k, ...o } });
  // a fist on the pole; s: -1 for somebody who stands at -x of it, 1 at +x; way: -1 the fingers close towards the aisle, 1 towards the last bench; the thumb is up. near 0.01..1: all fingers to the camera, for the close-up; more tilts the hand down
  const onPole = (y, s, o = {}) => { const d = o.way ?? -1, n = o.near ? V(-s * 0.92, -0.20 * o.near, 0.38) : V(-s * 0.30, 0, d * 0.95), f = o.near ? V(-s * 0.38, 0.06 - 0.10 * o.near, -0.92) : V(-s * 0.95, 0.05, -d * 0.30); return { to: b.pole(y).addScaledVector(n, -0.050).addScaledVector(f, 0.004), f, n, p: V(s * 0.5, -1, 0), g: 1, i: 1, t: 0.85, stretch: 1.12, ...o }; };
  const sway = (t, add = {}, k = 1) => { const q = b.sway(t, k); return { ...add, lean: (add.lean || 0) + q.lean, roll: (add.roll || 0) + q.roll }; }, tick = (t) => 0.06 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 3.7);
  // the same pose on the other side of the bus: on the screen she is always left and he is always right, like their numbers
  const M = (v) => (Array.isArray(v) ? [-v[0], v[1], v[2]] : v && V(-v.x, v.y, v.z)), LR = (o, fn = (q) => q) => o && Object.fromEntries(Object.entries(o).map(([n, q]) => [n === 'L' ? 'R' : n === 'R' ? 'L' : n, fn(q)])), hand = (h) => ({ ...h, ...Object.fromEntries(['to', 'f', 'n', 'p', 'me'].filter((q) => h[q]).map((q) => [q, M(h[q])])) });
  const flip = ({ x, yaw, look, add = {}, arms, hands, ...o }) => ({ ...o, x: -x, yaw: -yaw, look: look && M(look), add: { ...add, roll: -(add.roll || 0), headZ: -(add.headZ || 0), headY: -(add.headY || 0) }, ...(arms && { arms: LR(arms) }), ...(hands && { hands: LR(hands, hand) }) });
  // the tiffin at her outer hand
  const hang = (t, p, k = 'L', o = {}) => carry(tif, p, k, { ry: 0.5, a: tick(t), b: 0.05 * Math.sin(t * 1.9), ...o });
  const NOON = { left: { x: -0.76, z: 2.58, yaw: PI - 0.30 }, right: { x: 0.76, z: 2.58, yaw: PI + 0.30 } }, NEAR = { left: { x: -0.52, z: 2.52, yaw: PI - 0.22 }, right: { x: 0.52, z: 2.52, yaw: PI + 0.22 } };

  // one seat like a throne, two people who do not see it. Then the two faces. Then feet that have an opinion
  const proud = (t, x, o = {}) => {
    const peek = o.peek ?? 0; meher.at(t, flip({ ...NOON.left, x: -x, face: [['stern', 1 - 0.6 * peek], ['hope', 0.8 * peek]], look: V(-2.6, 1.95, 0.4), lookK: 0.55 * (1 - peek * 0.4), gaze: peek > 0.02 ? [0.55 * peek, -0.75 * peek] : undefined, add: sway(t, { lean: o.jolt ?? 0 }), hands: { R: onPole(1.24, -1) }, ...o.m })); hang(t, meher, 'R', { ry: -0.5 });
    kabir.at(t, flip({ ...NOON.right, x, face: [['neutral', 0.5], ['think', 0.6 * (1 - peek)], ['hope', 0.8 * peek]], look: V(2.2, 2.5, 0.6), lookK: 0.55 * (1 - peek * 0.4), gaze: peek > 0.02 ? [-0.55 * peek, -0.75 * peek] : undefined, add: sway(t, { lean: -(o.jolt ?? 0) }), arms: { R: 'strap' }, hands: { L: onPole(1.44, 1) }, ...o.k }));
  };
  // the seated people sit under a roof: they cast no shadow, so that the full bus stays below the limit of the picture
  for (const p of Object.values(folk.people)) (p.root || p).traverse((o) => { o.castShadow = false; });
  K.shot(0, cut.two, (t, k) => {
    b.at(t, { only: 'back', sun: 0.02 }); folk.at(t, { from: -1.2, hide: ['sleeper'] }); proud(t, 0.76, { jolt: t > 0.55 ? 0.05 * Math.sin((t - 0.55) * 13) * Math.exp(-(t - 0.55) * 4) : 0 });
    soft(meher, { k: 0.8 }); soft(kabir, { k: 0.8 }); K.shake(t, 0.55, 0.045, 0.35); K.cam(t, [0, 1.62, lerp(-1.42, -1.06, smooth(k))], [0, 1.30, 3.0], { fov: 57, focus: V(0, 1.4, 2.7), hand: 0.010 }); return C();
  });
  K.shot(cut.two, cut.feet, (t, k, age) => {
    b.at(t, { only: 'back', sun: 0.02 }); folk.at(t, { from: 0.8, hide: ['boy', 'uncle', 'aunty'] }); proud(t, 0.43, { peek: ease(t, cut.two + 0.40, 0.14) * (1 - ease(t, cut.two + 1.12, 0.12)) });
    soft(meher, { k: 0.8 }); soft(kabir, { k: 0.8 }); K.cam(t, [0, 1.84, -0.46 + 0.08 * k], [0, 1.56, 2.8], { fov: 47, focus: V(0, 1.8, 2.5), hand: 0.008 }); return C();
  });
  K.shot(cut.feet, T('k1'), (t, k, age) => {
    b.at(t, { only: 'back', sun: 0.02, focus: [0, 0.5, 2.8] }); folk.at(t, { from: 3, hide: ['boy', 'uncle', 'aunty'] }); const up = ease(t, cut.feet + 0.12, 0.25), rub = 0.18 * Math.sin(age * 15) * up, tap = Math.max(0, Math.sin(age * 11)); proud(t, 0.50, { k: { pose: ['stand', { base: 'stand', hipL: 0.30 + rub, kneeL: 1.15 + rub }, up] }, m: { pose: ['stand', { base: 'stand', hipR: 0.34, kneeR: 0.62 }, 0.65 * tap] } });
    K.lamp(3, V(0, 0.7, 1.3), 0.9, '#ffe2b0', 3); K.cam(t, [0.02, 0.34, lerp(-0.02, 0.10, k)], [0, 0.18, 3.3], { fov: 50, focus: V(0, 0.4, 2.6), hand: 0.008 }); return C();
  });
  // after you. No, after you. One centimetre lower
  K.shot(T('k1'), cut.sigh, (t, k, age) => {
    b.at(t, { only: 'back', sun: 0.03 }); const a = outBack(beat(t, T('k1') + 0.02, 0.26)), m = outBack(beat(t, T('m1') + 0.06, 0.30)), y = 1.06; folk.at(t, { from: -0.6, hide: ['boy', 'uncle'] });
    kabir.at(t, flip({ ...NOON.right, x: 0.60, face: ['happy', 'smug', 0.35], say: true, look: M(meher.head()), lookK: 0.55, add: sway(t, { lean: 0.13 * a, roll: 0.05 * a, headZ: -0.10 * a }), arms: { R: 'strap' }, hands: { L: { to: V(0.17, y, 2.93), f: V(-0.42, -0.12, 0.90), n: V(0, 1, 0.12), p: V(0.6, -1, -0.3), g: 0.10, i: 0.04, t: 0.05, k: Math.min(1.05, a), stretch: 1.25 } } }));
    meher.at(t, flip({ ...NOON.left, x: -0.60, face: [['deadpan', 1 - m], ['smug', m * 0.6], ['happy', m * 0.4]], say: true, look: m > 0.5 ? M(kabir.head()) : V(0.2, 1.1, 2.9), lookK: 0.55, add: sway(t, { lean: 0.17 * m, roll: -0.05 * m, headZ: 0.12 * m }), hands: { R: m < 0.02 ? onPole(1.24, -1) : { to: V(-0.17, y - 0.035, 2.93), f: V(0.42, -0.14, 0.90), n: V(0, 1, 0.12), p: V(-0.6, -1, -0.3), g: 0.10, i: 0.04, t: 0.05, k: Math.min(1.05, m), stretch: 1.25 } } })); hang(t, meher, 'R', { ry: -0.5 });
    soft(meher, { k: 0.9 }); soft(kabir, { k: 0.9 }); K.shake(t, T('k1') + 0.02, 0.035, 0.3); K.cam(t, [0, 1.56, -0.46 + 0.08 * k], [0, 1.40, 3.0], { fov: 55, focus: V(0, 1.4, 2.8), hand: 0.012 }); return C();
  });
  // a schoolgirl has seen everything. She turns a page, she sighs
  K.shot(cut.sigh, cut.late, (t, k) => {
    b.at(t, { only: 'back', sun: 0.05, focus: [-0.7, 1, 3.2], wide: 2.6 }); const turn = ease(t, cut.sigh + 0.12, 0.42), up = ease(t, cut.sigh + 0.40, 0.22), sigh = ease(t, cut.sigh + 0.66, 0.35); folk.at(t, { from: 3, hide: ['boy', 'uncle', 'aunty'], turn, girl: { face: [['deadpan', 1 - 0.4 * sigh], ['stuck', 0.35 * sigh], ['sleepy', 0.5 * sigh]], look: up > 0.02 ? V(0.4, 1.75, 1.6) : null, lookK: 0.55 * up * (1 - 0.6 * sigh), add: { headX: 0.30 - 0.30 * up + 0.16 * sigh, headZ: -0.14 * sigh, lean: 0.05 + 0.05 * Math.sin(sigh * PI) }, shut: sigh > 0.05 ? 0.45 * sigh : undefined } });
    soft(folk.people.girl, { k: 0.8 }); K.cam(t, [-0.42, 1.30, 1.72 + 0.06 * k], [-0.72, 1.05, 3.3], { fov: 46, focus: folk.people.girl.head() }); return C();
  });
  // the lab began forty minutes ago
  K.shot(cut.late, cut.road, (t, k) => { b.at(t, { only: 'front', sun: 0.05, focus: [0, 1.6, -5], clock: '16:40:00' }); folk.at(t, { hide: ['girl', 'sleeper', 'aunty', 'boy', 'uncle'] }); K.lamp(3, V(0.2, 2.2, -4.5), 2.2, '#ffe2b0', 3); K.cam(t, [0.10, 2.02, -3.62 - 0.10 * k], [0.03, 2.10, -5.5], { fov: 50, focus: S.clock }); return C(); });
  // kilometre forty: the last ring of smoke
  K.shot(cut.road, T('v1'), (t, k, age) => {
    way.at(t, { focus: [4.5, 0.8, -0.4], wide: 5 }); put(stone, 3.80, 0, -1.62, 0.50); const puff = clamp((age - 0.25) / 2.0), die = Math.exp(-Math.max(0, age - 0.2) * 4) * Math.sin(age * 55); rocket.at(4.62, 0.05, PI / 2 - 0.12, { shake: die }); ring.at(t, rocket.pipe(), puff, [1.62, 1.42, 3.72]);
    vicky.at(t, { x: 5.52, z: -0.10, yaw: -0.98, face: ['worry', 'shock', 0.5], look: V(4.4, 1.4 + puff * 0.9, 0.4), lookK: 0.6, arms: { L: 'brow', R: 'brow' } }); kabir.at(t, { x: 5.12, z: -1.75, yaw: -0.52, face: 'deadpan', look: rocket.seat(), lookK: 0.45, arms: { L: 'strap', R: 'strap' } }); meher.at(t, { x: 4.50, z: -1.72, yaw: -0.36, face: 'deadpan', look: rocket.seat(), lookK: 0.45 }); hang(t, meher, 'R', { a: 0.02 });
    soft(vicky); soft(kabir, { k: 0.6 }); K.cam(t, [1.62, 1.42, 3.72 - 0.12 * k], [4.48, 1.16, -0.45], { fov: 60, focus: rocket.seat() }); return C();
  });
  // not dead. Resting
  K.shot(T('v1'), T('n3'), (t, k, age) => {
    way.at(t, { focus: [4.6, 0.7, -0.1], wide: 3 }); put(stone, 3.92, 0, -1.55, 0.25); rocket.at(4.52, 0, PI / 2 - 0.62, { lean: 0.06 }); const L = rocket.lamp(), pat = 0.03 * Math.max(0, Math.sin(age * 5.2)); vicky.at(t, { x: 4.40, z: -0.62, yaw: 0.10, pose: { base: 'crouch', hipL: 2.0, hipR: 1.85, kneeL: 2.35, kneeR: 2.30, lean: 0.20, headX: -0.18 }, y: 0.16, face: [['tender', 0.6], ['sad', 0.5]], say: true, look: age < 1.0 ? V(4.3, 1.3, 4) : L.clone().add(V(0, 0.2, 0.3)), lookK: 0.5, hands: { R: { to: rocket.seat().add(V(0.04, 0.02 + pat, -0.06)), f: V(-0.45, -0.25, 0.80), n: V(0, -1, 0), g: 0.15, i: 0.1, t: 0.2, stretch: 1.35 }, L: { to: L.clone().add(V(-0.10, 0.34, -0.06)), f: V(0.80, 0.25, 0.45), n: V(-0.1, -0.9, 0.1), g: 0.8, i: 0.7, t: 0.5, stretch: 1.45 } } });
    put(folder, L.x + 0.05, L.y + 0.33, L.z + 0.06, 0.15, PI / 2 - 0.10, 0.04); soft(vicky, { k: 0.95 }); K.cam(t, [4.40, 0.98, 3.42 - 0.10 * k], [4.64, 0.92, -0.1], { fov: 52, focus: vicky.head() }); return C();
  });

  // her town, that morning. She takes the envelope and looks only at the daughter
  const town = (t, o = {}) => stop.at(t, o), maaAt = (t, o = {}) => maa.at(t, { ...ST.mother, face: 'tender', look: meher.head(), lookK: 0.7, ...o });
  K.shot(T('n3'), cut.shy, (t, k) => { town(t); meher.at(t, { ...ST.daughter, x: -0.72, face: 'happy', look: V(0.3, 1.75, 1.5), lookK: 0.6, arms: { L: 'strap', R: 'down' } }); maaAt(t, { face: 'happy', arms: { L: 'hip', R: 'down' } }); kabir.at(t, { ...ST.guest, face: ['shy', 'happy', 0.5], look: V(0.3, 1.75, 1.5), lookK: 0.4, arms: { L: 'strap', R: 'strap' } }); soft(maa); soft(meher); K.cam(t, [0.20 - 0.22 * k, 1.58, 7.7], [-0.12 - 0.08 * k, 1.86, 0.2], { fov: 51, focus: V(0, 1.6, 1.5) }); return C(); });
  K.shot(cut.shy, cut.chin, (t, k, age) => {
    town(t); const g = ease(t, cut.shy + 0.85, 0.55), P = V(lerp(-0.16, 0.02, g), 1.30, 1.72); meher.at(t, { ...ST.daughter, x: -0.66, yaw: 0.86, face: [['shy', 0.7], ['worry', 0.4]], look: P.clone().lerp(maa.head(), 0.4), lookK: 0.45, hands: { L: { to: P.clone().add(V(-0.135, 0.01, 0.05)), f: V(0.85, 0.12, 0.05), n: V(0.05, 0.2, -1), g: 0.3, i: 0.1, t: 0.3, k: 1 - 0.75 * ease(t, cut.shy + 1.5, 0.4), stretch: 1.1 }, R: { to: P.clone().add(V(-0.135, 0.0, -0.05)), f: V(0.85, 0.12, 0), n: V(0.05, 0.2, 1), g: 0.3, i: 0.1, t: 0.3, k: 1 - 0.75 * ease(t, cut.shy + 1.5, 0.4), stretch: 1.1 } } });
    maaAt(t, { x: 0.38, yaw: -0.80, face: ['tender', 'happy', 0.4], look: meher.head(), lookK: 0.55, hands: { R: { to: P.clone().add(V(0.135, -0.01, 0.05)), f: V(-0.88, 0.08, 0.02), n: V(0, 0.2, -1), g: 0.35, i: 0.15, t: 0.35, k: ease(t, cut.shy + 0.25, 0.5), stretch: 1.1 } }, arms: { L: 'hip' } }); white.root.scale.setScalar(1.45); put(white, P.x, P.y, P.z, 0.06, -0.06, 0.03 * Math.sin(age * 3) * (1 - g)); kabir.at(t, { ...ST.guest, x: 1.12, z: 0.95, face: 'worry', look: P, lookK: 0.5, arms: { L: 'strap', R: 'strap' } });
    soft(meher); soft(maa); K.cam(t, [-0.10, 1.62, 4.35 - 0.14 * k], [-0.12, 1.50, 1.6], { fov: 47, focus: V(-0.1, 1.6, 1.65) }); return C();
  });
  // eaten? She does not trust the answer, she looks at the face
  const tilt = (t, a) => 0.42 * (ease(t, a + 0.18, 0.22) - 2 * ease(t, a + 0.72, 0.26) + ease(t, a + 1.35, 0.25)), chin = (p) => p.onFace(0, -0.02, 0.215);
  K.shot(cut.chin, cut.guest, (t, k, age) => {
    town(t, { focus: [-0.1, 1.5, 1.6] }); const q = tilt(t, cut.chin); meher.at(t, { x: -0.40, z: 1.55, yaw: 0.35, face: [['shy', 0.5], ['worry', 0.3], ['tender', 0.3]], gaze: [0.5, 0.1], add: { headY: 0.15 + q, headX: -0.06 }, arms: { L: 'down', R: 'down' } }); const c = chin(meher); maa.at(t, { x: 0.42, z: 1.50, yaw: -0.92, face: [['stern', 0.35], ['tender', 0.7]], say: true, look: meher.head(), lookK: 0.8, add: { lean: 0.10 }, hands: { R: { to: c, f: V(-0.80, 0.52, 0.10), n: V(-0.35, 0.75, -0.25), g: 0.45, i: 0.30, t: 0.10, stretch: 1.2 } } });
    soft(meher, { k: 0.9 }); soft(maa); K.cam(t, [-0.12, 1.74, 3.60 - 0.06 * k], [-0.04, 1.62, 1.6], { fov: 42, focus: meher.head() }); return C();
  });
  K.shot(cut.guest, cut.tiffin, (t, k, age) => {
    town(t, { focus: [0.6, 1.5, 1.5] }); const q = tilt(t, cut.guest - 0.05); kabir.at(t, { x: 0.95, z: 1.50, yaw: -0.22, face: [['shock', 0.6], ['fear', 0.25]], gaze: [-0.6 + 1.2 * ease(t, cut.guest + 0.7, 0.2), 0], add: { headY: -0.10 + q, headX: -0.10, lean: -0.06 }, arms: { L: 'strap', R: 'strap' } }); const c = chin(kabir); maa.at(t, { x: 0.12, z: 1.48, yaw: 0.98, face: [['stern', 0.5], ['think', 0.5]], look: kabir.head(), lookK: 0.85, add: { lean: 0.12 }, hands: { L: { to: c, f: V(0.80, 0.52, 0.10), n: V(0.35, 0.75, -0.25), g: 0.45, i: 0.30, t: 0.10, stretch: 1.25 } } });
    soft(kabir, { k: 0.9 }); soft(maa); K.cam(t, [0.50, 1.76, 3.50], [0.60, 1.66, 1.55], { fov: 45 - k, focus: kabir.head() }); return C();
  });
  // clip, clip. And one second too long
  const TB = V(COUNTER.x + 0.18, COUNTER.y, COUNTER.z + 0.02);
  K.shot(cut.tiffin, T('m2'), (t, k, age) => {
    town(t, { focus: [-1.4, 1.1, 0.3] }); const c1 = cut.tiffin + 0.42, c2 = cut.tiffin + 0.80, p1 = ease(t, c1 - 0.10, 0.12), p2 = ease(t, c2 - 0.10, 0.12), rest = ease(t, c2 + 0.20, 0.35); tif.at(TB.x, TB.y, TB.z, 0, { clips: [p1, p2] }); const side = (i) => tif.clip(i, 0.05).add(V((i ? 1 : -1) * 0.012, 0.004, 0.01)), lid = tif.lid();
    maa.at(t, { x: TB.x + 0.02, z: TB.z - 0.70, yaw: 0, face: 'tender', look: lid, lookK: 0.8, add: { lean: 0.16 }, hands: { R: { to: side(0).lerp(lid.clone().add(V(-0.015, 0.035, 0.035)), rest), f: V(lerp(0.35, 0.75, rest), lerp(-0.75, -0.12, rest), 0.55), n: V(lerp(0.9, 0.1, rest), lerp(-0.1, -1, rest), 0), g: 0.35, i: 0.25, t: 0.2 }, L: { to: side(1).lerp(V(TB.x + 0.150, TB.y + 0.17, TB.z + 0.03), rest), f: V(-0.35, -0.75, 0.55), n: V(-0.9, -0.1, 0), g: 0.35, i: 0.25, t: 0.2 } } });
    soft(lid.clone().add(V(0, 0.1, 0.1)), { k: 0.6 }); K.cam(t, [TB.x + 0.08, TB.y + 0.50, TB.z + 1.50 - 0.05 * k], [TB.x, TB.y + 0.33, TB.z], { fov: 47, focus: V(TB.x, TB.y + 0.3, TB.z + 0.12), hand: 0.006 }); return C();
  });

  // she tells it to the window
  const WIN = { x: -1.48, z: 2.52, yaw: -PI + 0.52 }, alone = { hide: ['boy', 'uncle'], gone: [3, 5] };
  K.shot(T('m2'), T('k2'), (t, k) => {
    b.at(t, { sun: 0.36, hide: ['curtains'], focus: [-1.4, 1.4, 2.2] }); folk.at(t, alone); const face = [['sad', 0.65], ['tender', 0.25], ['worry', 0.2]], add = { headX: 0.10, headZ: -0.07 }; meher.at(t, { ...WIN, face, say: true, look: V(-3.2, 1.35, 0.4), lookK: 0.35, add: sway(t, add, 0.5), arms: { L: 'down', R: 'down' } }); const m = b.twin(WIN); shade.at(t, { ...m, face, say: true, look: V(-2 * 1.95 + 3.2, 1.35, 0.4), lookK: 0.35, add: { headX: 0.10, headZ: 0.07 }, shadow: false });
    soft(meher, { k: 0.85 }); K.cam(t, [-0.62, 1.74, 0.20 + 0.06 * k], [-1.92, 1.62, 2.40], { fov: 54, focus: meher.head() }); return C(0);
  });
  // he looks at the seat, so that nobody has to look at her
  K.shot(T('k2'), T('m3'), (t, k) => { b.at(t, { only: 'front', sun: 0.40 }); folk.at(t, { hide: ['girl'] }); kabir.at(t, { x: 0.66, z: 2.52, yaw: -0.55, face: [['tender', 0.6], ['worry', 0.35]], say: true, look: V(0, 0.62, 3.3), lookK: 0.55, shut: 0, add: sway(t, {}, 0.6), arms: { L: 'strap' }, hands: { R: onPole(1.34, 1, { way: 1 }) } }); soft(kabir, { k: 1.0 }); K.cam(t, [-0.16, 1.54, 3.76], [0.42, 1.60, 2.55], { fov: 58 - k, focus: kabir.head() }); return C(0); });
  // the owl on her wrist, then her face
  const RUB = { x: -1.38, z: 2.24, yaw: PI + 0.42 }, rub = (t, o = {}) => { owl.slip(1.25); const h = { L: { me: [-0.02, 1.30, 0.40], f: [-0.88, 0.40, 0.10], n: [-0.05, -0.15, -1], p: [0.8, -1, 0], g: 0.35, i: 0.3, t: 0.3 } }; owl.at(t, { ...RUB, hands: h, ...o }); const w = owl.stamp.getWorldPosition(V()), F = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), RUB.yaw), left = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), RUB.yaw), r = 0.016 * Math.sin(t * 7.5), to = w.clone().addScaledVector(F, 0.035).addScaledVector(left, -0.108 + r).add(V(0, -0.095 + r * 0.5, 0)); owl.at(t, { ...RUB, hands: { ...h, R: { to, f: left.clone().multiplyScalar(0.55).add(V(0, 0.75, 0)), n: F.clone().multiplyScalar(-1), p: V(0.6, -1, 0), g: 0.75, i: 0.6, t: 0.05 } }, ...o }); return w; };
  K.shot(T('m3'), cut.thumb, (t, k) => { b.at(t, { sun: 0.42, focus: [-1.4, 1.3, 2.0] }); folk.at(t, alone); const w = rub(t, { face: 'sad', say: true, add: { headX: 0.4 } }); soft(w, { k: 0.8 }); K.cam(t, [w.x + 0.12, w.y + 0.16, w.z - 0.80 + 0.03 * k], [w.x + 0.02, w.y - 0.035, w.z], { fov: 36, focus: w, hand: 0.005 }); return C(0); });
  K.shot(cut.thumb, T('k3'), (t, k) => { b.at(t, { sun: 0.44, focus: [-1.4, 1.3, 2.0] }); folk.at(t, alone); const up = ease(t, A('m3', -0.55), 0.5); const w = rub(t, { face: [['tender', 0.55], ['happy', 0.35 * (1 - up)], ['sad', 0.35 + 0.35 * up]], say: true, look: V(-1.5, lerp(1.15, 1.45, up), 1.5), lookK: 0.45 }); soft(owl, { k: 0.9 }); K.cam(t, V(-0.94, 1.66, 0.74).lerp(V(-1.02, 1.67, 0.90), smooth(k)), [-1.45, 1.60, 2.2], { fov: 48, focus: owl.head(), hand: 0.010 }); return C(0); });
  // what the seat sees
  const TWO = { l: { x: 0.40, z: 1.98, yaw: 0.10 }, r: { x: -0.40, z: 1.98, yaw: -0.10 } }; // seen from the last bench he is left, she is right
  const over = (t, o = {}) => { kabir.at(t, { ...TWO.l, x: 0.40, face: 'worry', say: true, look: V(-0.3, 1.75, 2.0), lookK: 0.55, add: sway(t, {}, 0.7), arms: { L: 'strap' }, hands: { R: onPole(1.42, 1, { way: 1 }) }, ...o.k }); meher.at(t, { ...TWO.r, x: -0.40, face: 'sad', say: true, look: V(0, 0.6, 3.3), lookK: 0.45, add: sway(t, {}, 0.7), arms: { R: 'strap' }, hands: { L: { me: [0.30, 0.98, 0.30], f: [-0.2, -0.95, 0.15], n: [-0.9, 0.1, 0.1], g: 1, i: 1, t: 0.7 } }, ...o.m }); hang(t, meher, 'L', { ry: 0.3, a: 0.13 * Math.sin(t * 3.1), b: 0.03 }); };
  K.shot(T('k3'), T('m4'), (t, k) => { b.at(t, { only: 'front', sun: 0.47, focus: [0, 1.2, 1.8] }); folk.at(t, { hide: ['girl', 'sleeper'] }); over(t); soft(kabir); soft(meher); K.cam(t, [-0.05, 1.16, 3.66], [-0.09, 1.50, 2.0], { fov: 67 - k, focus: 1.6 }); return C(0); });
  K.shot(T('m4'), cut.take, (t, k) => { b.at(t, { only: 'front', sun: 0.50, focus: [0, 1.2, 1.8] }); folk.at(t, { hide: ['girl', 'sleeper'] }); const d = ease(t, A('m4', -0.25), 0.5); over(t, { m: { face: [['sad', 0.6 + 0.2 * d], ['tender', 0.4]], look: V(lerp(0.1, -0.05, d), lerp(1.2, 0.9, d), 3.2), lookK: 0.5 }, k: { face: ['worry', 'tender', 0.6], look: meher.head(), lookK: 0.75 } }); soft(meher, { k: 0.95 }); K.cam(t, [-0.06, 1.60, 3.56 - 0.10 * smooth(k)], [-0.33, 1.58, 2.0], { fov: 48, focus: meher.head(), hand: 0.010 }); return C(0); });
  // he takes it out of her hand
  K.shot(cut.take, cut.belt, (t, k, age) => {
    b.at(t, { only: 'front', sun: 0.54, focus: [0, 1.1, 2.1] }); folk.at(t, { hide: ['girl', 'sleeper'] }); const near = ease(t, cut.take + 0.10, 0.42), off = ease(t, cut.take + 0.78, 0.30), H = V(-0.06 + 0.10 * off, 1.02, 2.36);
    meher.at(t, { ...TWO.r, face: 'tender', look: H, lookK: 0.5, arms: { R: 'strap' }, hands: { L: { to: H.clone().add(V(-0.040 - 0.16 * off, 0.055 - 0.03 * off, 0)), f: V(0.10, -0.55, 0.80), n: V(0, -0.8, -0.5), g: 1 - 0.75 * off, i: 1 - 0.8 * off, t: 0.5 } } }); kabir.at(t, { ...TWO.l, face: 'tender', look: meher.head(), lookK: 0.6, arms: { L: 'strap' }, hands: { R: { to: H.clone().add(V(0.050 + 0.24 * (1 - near), 0.055 - 0.10 * (1 - near), 0.0)), f: V(-0.10, -0.55, 0.80), n: V(0, -0.8, -0.5), g: near, i: near, t: 0.5 } } });
    tif.at(H.x, H.y - TIFFIN.top, H.z, 0.0, { rz: 0.05 * Math.sin(age * 4) }); soft(H.clone().add(V(0, 0.2, 0.1)), { k: 0.6 }); K.cam(t, [-0.40, 1.24, 3.50], [-0.09, 0.96, 2.3], { fov: 47, focus: H, hand: 0.006 }); return C(0);
  });
  // a seat belt for a lunch
  const ON = V(0, SEAT + 0.022, 3.36), endA = V(0.30, 0.64, 3.44), endB = V(-0.27, 0.54, 3.40), FACE = PI - 0.45;
  K.shot(cut.belt, cut.guard, (t, k, age) => {
    b.at(t, { only: 'back', sun: 0.60, focus: [0, 0.9, 3.0], wide: 2.6 }); folk.at(t, { hide: ['sleeper', 'girl', 'aunty', 'crowd'] }); const pull = ease(t, cut.belt + 0.22, 0.60), click = cut.belt + 0.86, tight = outBack(beat(t, click, 0.20)), done = ease(t, click + 0.16, 0.30); tif.at(ON.x, ON.y, ON.z, FACE); const fist = V(0.20, 0.84, 3.14).lerp(endB.clone().add(V(0.01, 0.02, -0.02)), pull); strap.at(M(endA), M(fist), 0.35 * pull + 0.65 * clamp(tight));
    bare.at(t, flip({ x: 0.50, z: 2.86, yaw: -PI / 2 + 0.38, pose: { base: 'crouch', lean: 0.24, headX: -0.36 }, face: [['think', 0.7 * (1 - done)], ['tender', 0.5], ['happy', 0.6 * done]], look: V(-0.25, 0.80, 3.1).lerp(V(-0.9, 1.25, 2.5), done), lookK: 0.35, shut: 0, hands: { R: { to: fist.clone().add(V(0.02, 0.03, -0.03)), f: V(-0.80, -0.25, 0.45), n: V(0.1, -0.9, -0.3), g: 0.6, i: 0.5, t: 0.5, stretch: 1.45, k: 1 - done }, L: { to: endA.clone().add(V(0.02, 0.05, -0.06)), f: V(-0.45, -0.2, 0.80), n: V(-0.3, -0.9, 0), g: 0.5, i: 0.4, t: 0.4, stretch: 1.2 } } }));
    soft(bare, { k: 0.95 }); K.cam(t, [1.40, 1.08, 2.36], [-0.12, 0.93, 3.20], { fov: 55 - 0.5 * k, focus: V(-0.1, 0.9, 3.05), hand: 0.005 }); return C(0);
  });
  // the tiffin travels, two people stand guard
  const onSeat = (y = 0) => { tif.at(ON.x, ON.y + y, ON.z, FACE); strap.at(M(endA), M(endB), 1); }, guards = (t, o = {}) => { const g = o.gap ?? 0, wx = o.wide ?? 0; bare.at(t, flip({ ...NEAR.right, x: NEAR.right.x + wx, face: ['tender', 'happy', 0.3], look: V(1.9, 1.5, 0.8), lookK: 0.40, add: sway(t, {}, 0.7), arms: { R: 'strap' }, hands: { L: onPole(1.285, 1, o.near && { near: 0.01, t: 1 }) } })); meher.at(t, flip({ ...NEAR.left, x: NEAR.left.x - wx, face: ['tender', 'happy', 0.2], look: V(-1.9, 1.5, 0.8), lookK: 0.40, add: sway(t, {}, 0.7), arms: { L: 'down' }, hands: { R: onPole(1.385 + g, -1, o.near && { near: 0.01 + 0.9 * o.reach, i: 1 - 0.62 * o.reach, t: 1 }) } })); };
  K.shot(cut.guard, cut.finger, (t) => { b.at(t, { only: 'back', sun: 0.93, focus: [0, 1, 2.6] }); folk.at(t, { from: 0, hide: ['boy', 'uncle'] }); onSeat(); guards(t, { gap: 0.075, wide: -0.08 }); soft(meher, { k: 0.62, color: '#ffd2a8' }); soft(bare, { k: 0.62, color: '#ffd2a8' }); K.lamp(3, V(0.0, 1.25, 2.0), 0.9, '#ffb880', 2.6); K.cam(t, [0, 1.40, -0.40], [0, 1.24, 3.0], { fov: 50, focus: V(0, 1.2, 2.7), hand: 0.003 }); return C(0); });
  // one little finger on another one
  K.shot(cut.finger, cut.uncle, (t, k) => { b.at(t, { only: 'back', sun: 0.96, focus: [0, 1.2, 2.6], wide: 2.4 }); folk.at(t, { hide: ['girl', 'sleeper', 'aunty', 'boy', 'uncle', 'crowd'] }); onSeat(); guards(t, { near: true, gap: 0.075 - 0.066 * ease(t, cut.finger + 0.25, 0.55), reach: ease(t, cut.finger + 0.85, 0.45) }); soft(b.pole(1.33).add(V(0, 0, -0.1)), { k: 0.8, color: '#ffd2a8' }); K.cam(t, [-0.10, 1.44, 1.62], [0.0, 1.32, 2.66], { fov: 29, focus: V(0, 1.32, 2.6), hand: 0.002 }); return C(0); });
  // four seconds
  const U0 = cut.uncle, steps = [[0.16, -1.62, 1.27], [0.42, -0.78, 1.55], [0.86, -0.26, 2.52], [1.12, -0.06, 2.96]], path = (a) => { let i = 0; while (i < steps.length - 2 && a > steps[i + 1][0]) i++; const [t0, x0, z0] = steps[i], [t1, x1, z1] = steps[i + 1], k = clamp((a - t0) / (t1 - t0)); return [lerp(x0, x1, k), lerp(z0, z1, k), Math.atan2(x1 - x0, z1 - z0)]; };
  const sleeps = (t, o = {}) => { const br = Math.sin(t * 3.2); man.at(t, { x: 0, z: 3.38, yaw: PI, seat: SEAT, pose: 'sit', face: [['asleep', 0.8], ['shock', 0.20 + 0.12 * br]], shut: 1, idle: 0.3, add: { headZ: 0.36, headX: -0.06 + 0.05 * br, roll: 0.10, lean: -0.08 }, hands: { L: { to: V(-0.135, 0.80, 2.93), f: V(0.55, 0.1, 0.75), n: V(0.85, 0, -0.45), g: 0.3 }, R: { to: V(0.135, 0.80, 2.93), f: V(-0.55, 0.1, 0.75), n: V(-0.85, 0, -0.45), g: 0.3 } }, ...o }); tif.at(0, 0.655, 2.93, PI + 0.1, { rz: 0.03 * br }); strap.at(tif.root.localToWorld(V(0.17, 0.10, 0.05)), tif.root.localToWorld(V(-0.17, 0.05, 0.08)), 0.4); put(bag, -0.30, 0, 2.82, PI - 0.12, 0, 0.10); };
  const walkIn = (t, a) => {
    const [x, z, yaw] = path(a), turn = smooth(clamp((a - 1.12) / 0.34)), sit = smooth(clamp((a - 1.30) / 0.30)), take = smooth(clamp((a - 0.92) / 0.22)), up = V(0.0, ON.y + 0.20, ON.z), hold = up.clone().lerp(V(lerp(0.02, 0, turn), lerp(1.05, 0.875, sit), lerp(3.25, 2.93, turn)), smooth(clamp((a - 1.10) / 0.24)));
    if (a > 1.60) { sleeps(t, a < 1.86 ? { shut: smooth((a - 1.60) / 0.2), add: { headZ: 0.36 * smooth((a - 1.62) / 0.22), headX: 0, roll: 0.1 * smooth((a - 1.62) / 0.22) } } : {}); return; }
    man.at(t, { x: lerp(x, 0, turn), z: lerp(z, 3.38, sit), y: 0, yaw: lerp(yaw, yaw > 0 ? PI : -PI, turn), walk: a * 2.6, gaitK: 1 - smooth((a - 0.98) / 0.16), pose: ['stand', 'sit', sit], seat: SEAT, face: 'deadpan', add: { lean: 0.25 * take * (1 - turn) }, arms: { L: 'umbrella' }, hands: { R: { to: hold.clone().add(V(-0.06, 0.10, 0)), f: V(0.4, -0.5, 0.7), n: V(0.6, -0.6, 0), g: 0.8, i: 0.7, t: 0.5, k: take, stretch: 1.3 } } });
    if (a < 1.10) onSeat(); else { tif.at(hold.x, hold.y - 0.22, hold.z, PI + 0.1); strap.at(tif.root.localToWorld(V(0.17, 0.10, 0.05)), tif.root.localToWorld(V(-0.17, 0.05, 0.08)), 0.4); } const s = man.bone.chest.localToWorld(V(0.34, 0.12, -0.10)), fall = clamp((a - 1.22) / 0.26), dn = fall * fall; put(bag, lerp(s.x, -0.30, fall), lerp(s.y, 0, dn), lerp(s.z, 2.82, fall), lerp(man.root.rotation.y, PI - 0.12, fall), 0, lerp(0.35, 0.10, fall));
  };
  K.shot(cut.uncle, T('n7'), (t, k, age) => {
    const open = smooth(clamp((age + 0.06) / 0.16)) * (1 - smooth(clamp((age - 0.7) / 0.25))); b.at(t, { only: 'back', sun: 0.97, door: open, focus: [0, 1, 2.4] }); folk.at(t, { from: -0.2, hide: ['boy', 'uncle'] }); walkIn(t, age); const push = smooth(clamp((age - 0.55) / 0.22)), stare = smooth(clamp((age - 1.15) / 0.3)), eye = M(man.head());
    meher.at(t, flip({ ...NEAR.left, x: lerp(-0.52, -0.88, push), z: 2.50, yaw: lerp(PI - 0.22, PI + 0.05 - 0.62 * stare, push), face: [['tender', 1 - push], ['shock', push * (1 - 0.5 * stare)], ['deadpan', stare * 0.6]], look: push > 0.05 ? eye : V(-1.9, 1.5, 0.8), lookK: 0.7 - 0.28 * stare, shut: age > 1.9 ? 0 : undefined, add: { roll: 0.12 * push * (1 - stare), lean: -0.08 * push }, hands: { R: { ...onPole(1.385, -1), k: 1 - push }, L: { me: [0.2, 1.1, 0.3], f: [0, 0.6, 0.5], n: [-0.4, 0, 0.8], k: push * (1 - stare), g: 0.1 } } }));
    bare.at(t, flip({ ...NEAR.right, x: lerp(0.52, 0.94, push), yaw: lerp(PI + 0.22, PI + 0.55, stare), face: [['tender', 1 - push], ['shock', push]], look: push > 0.05 ? eye : V(1.9, 1.5, 0.8), lookK: 0.7 - 0.28 * stare, add: { roll: -0.10 * push * (1 - stare), lean: -0.06 * push }, arms: { R: 'strap' }, hands: { L: { ...onPole(1.30, 1), k: 1 - push } } }));
    soft(meher, { k: 0.62, color: '#ffd2a8' }); soft(bare, { k: 0.62, color: '#ffd2a8' }); K.lamp(3, V(0, 1.6, 0.5), 1.1, '#ffb880', 3.6); K.cam(t, [0, 1.60, -0.42], [0, 1.26, 3.0], { fov: 55, focus: V(0, 1.4, 2.8), hand: 0.006 }); return { ...C(0), exposure: 1.0 };
  });
  // and then it is over with the manners
  const LOL = { l: { x: -0.58, z: 2.48, yaw: PI - 0.50 }, r: { x: 0.58, z: 2.48, yaw: PI + 0.50 } };
  K.shot(T('n7'), cut.clock, (t, k, age) => {
    b.at(t, { only: 'back', sun: 0.99 }); folk.at(t, { from: 0, hide: ['boy', 'uncle'] }); sleeps(t); const turn = ease(t, T('n7') + 0.50, 0.22), burst = ease(t, T('n7') + 0.98, 0.20), h = Math.sin(age * 21) * burst, see = M(man.head());
    meher.at(t, flip({ ...LOL.l, face: [['deadpan', (1 - burst) * (1 - 0.3 * turn)], ['laugh', burst * 1.1]], look: see.clone().lerp(V(0.66, 1.85, 2.45), turn), lookK: 0.75 - 0.2 * burst, add: { lean: 0.20 * burst + 0.025 * h, headX: -0.10 * burst, headZ: 0.10 * burst }, hands: { R: onPole(1.38, -1), L: { me: [0.06, 1.10, 0.32], f: [-0.8, 0.1, 0.2], n: [0, 0, -1], k: burst, g: 0.3 } } }));
    bare.at(t, flip({ ...LOL.r, face: [['deadpan', (1 - burst) * (1 - 0.3 * turn)], ['laugh', burst * 1.1]], look: see.clone().lerp(V(-0.66, 1.80, 2.45), turn), lookK: 0.75 - 0.2 * burst, add: { lean: -0.10 * burst + 0.02 * h, headX: -0.18 * burst, headZ: -0.08 * burst }, arms: { R: 'strap' }, hands: { L: onPole(1.26, 1) } }));
    soft(meher, { k: 0.65, color: '#ffd2a8' }); soft(bare, { k: 0.65, color: '#ffd2a8' }); K.lamp(3, V(0, 1.6, 1.5), 1.0, '#ffb880', 3); K.cam(t, [0.03, 1.60, -0.18 - 0.06 * k], [0, 1.60, 2.8], { fov: 51, focus: V(0, 1.7, 2.6), hand: 0.028 }); return { ...C(), exposure: 1.0 };
  });
  // six o'clock, and nobody sees it
  K.shot(cut.clock, cut.floor, (t, k) => { b.at(t, { only: 'front', sun: 0.98, focus: [0, 1.6, -5], clock: [18, 0, (t - cut.clock) * 1.0], lamp: 0.6 }); folk.at(t, { hide: ['girl', 'sleeper', 'aunty', 'boy', 'uncle'] }); K.lamp(3, V(0.4, 2.1, -4.3), 3.2, '#ff9a6a', 3); K.cam(t, [0.10, 2.03, -3.66], [0.03, 2.10, -5.5], { fov: 50, focus: S.clock, hand: 0.004 }); return C(); });
  // she slides down the pole, he needs two hands
  K.shot(cut.floor, T('n8'), (t, k, age) => {
    b.at(t, { only: 'back', sun: 1, lamp: 0.3 }); folk.at(t, { from: -0.2, hide: ['boy', 'uncle'] }); sleeps(t); const down = smooth(clamp((age + 0.15) / 0.95)), h = Math.sin(age * 20), P0 = b.strap(1), G = (s) => ({ to: P0.clone().add(V(s * 0.03, 0.03, 0)), f: V(-0.2 * s, 0.75, -0.55), n: V(-s * 0.3, -0.5, -0.8), g: 1, i: 1, t: 0.6, stretch: 1.25 });
    meher.at(t, flip({ x: -0.54, z: 2.42, yaw: PI - 0.35, pose: ['stand', { base: 'crouch', lean: 0.22, headX: -0.25 }, down], face: 'laugh', look: V(0.3, lerp(1.7, 1.3, down), 0.6), lookK: 0.35, add: { lean: 0.03 * h, headZ: 0.16 }, hands: { R: onPole(lerp(1.30, 0.98, down), -1), L: { me: [0.05, lerp(1.08, 0.66, down), 0.34], f: [-0.8, 0.1, 0.2], n: [0, 0, -1], g: 0.3 } } }));
    bare.at(t, flip({ x: 0.72, z: 2.30, yaw: PI + 0.34, face: 'laugh', look: V(-0.4, 1.3, 1.6), lookK: 0.35, add: { lean: 0.10 + 0.025 * h, roll: 0.06, headX: -0.08, headZ: -0.12 }, hands: { L: G(-1), R: G(1) } }));
    soft(meher, { k: 0.65, color: '#ffd2a8' }); soft(bare, { k: 0.65, color: '#ffd2a8' }); K.lamp(3, V(0, 1.4, 1.2), 1.0, '#ffb880', 3); K.cam(t, [-0.04, 1.48, -0.56], [-0.08, 1.46, 2.8], { fov: 56, focus: V(0, 1.4, 2.4), hand: 0.026 }); return { ...C(), exposure: 1.0 };
  });

  // the gate, one lamp, four storeys
  // the yard is one mesh of 65k triangles: without its own shadow the wide picture stays below the limit; people keep theirs
  yard.root.traverse((o) => { if (o.isMesh && o.castShadow && (o.geometry.index ?? o.geometry.attributes.position).count > 90000) o.castShadow = false; });
  const BY = BENCH.y, BZ = BENCH.z, MX = -0.34, KX = 1.04, night = (t, o = {}) => { yard.at(t, { mood: 'night', clock: '20:14:00', gate: 0, ...o }); K.focus(V(0.3, 0.9, 2.2), 3.4); K.lamp(0, V(0.35, 2.75, 3.15), 6.6, '#ffc987', 5.5); }, guardAt = (t, { gx = 0.42, ...o } = {}) => { put(seat, gx, 0, 0.95); guard.at(t, { x: gx, z: 0.95, yaw: 0.05, seat: 0.44, pose: 'sit', face: 'deadpan', look: V(gx, 0.95, 1.5), lookK: 0.55, hands: { L: { to: V(gx + 0.18, 1.03, 1.42), f: V(-0.35, 0.3, 0.6), n: V(-0.7, 0.5, -0.2), g: 0.5 }, R: { to: V(gx - 0.18, 1.03, 1.42), f: V(0.35, 0.3, 0.6), n: V(0.7, 0.5, -0.2), g: 0.5 } }, ...o }); put(book.at({}), gx, 1.02, 1.42, 0, o.bookX ?? 0.95); };
  const sitM = (t, o = {}) => meher.at(t, { x: MX, z: BZ, yaw: 0.25, seat: BY, pose: 'sit', ...o }), sitK = (t, { x = KX, ...o } = {}) => bare.at(t, { x, z: BZ, yaw: -0.25, seat: BY, pose: 'sit', ...o }), inMouth = (o = 0) => { const m = bare.onFace(0, 0.105, 0.30 + o); put(bite, m.x, m.y - 0.012, m.z); bite.root.quaternion.copy(bare.bone.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 0))); bite.root.scale.setScalar(0.72); return m; };
  const regLies = () => { reg.at(0.3, { alive: 0 }); put(reg, 1.44 + 0.02, BY, BZ + 0.02, 0.12); reg.root.scale.setScalar(0.62); };
  K.shot(T('n8'), T('n9'), (t, k, age) => {
    night(t); guardAt(t, { look: V(0.42 - 0.5 * ease(t, T('n8') + 1.5, 0.3) * (1 - ease(t, T('n8') + 2.3, 0.25)), lerp(0.95, 1.1, 0), 1.6) }); regLies(); const lift = (i) => ease(t, T('n8') + 0.15 + i * 0.62, 0.48), home = V(0.20, BY + 0.004, BZ + 0.06), park = [V(0.20, BY + 0.004, BZ + 0.30), V(0.52, BY + 0.004, BZ + 0.02), V(0.52, BY + 0.004, BZ + 0.29)], ACT = [0, 1, 2].findLast((i) => lift(i) > 0) ?? 0;
    put(breads, home.x, home.y, home.z, 0.3); breads.show(3); let h = null; tiers.forEach((q, i) => { const s = lift(i), a = home.clone().add(V(0, (3 - i) * TIFFIN.storey, 0)), p = a.clone().lerp(park[i], smooth(clamp((s - 0.25) / 0.75))); p.y += 0.16 * Math.sin(s * PI); put(q, p.x, p.y, p.z, 0.3); if (i === ACT) h = p; });
    const s = lift(ACT), hk = 1; sitM(t, { face: ['happy', 'tender', 0.5], look: h, lookK: 0.55, add: { lean: 0.20 }, hands: { L: { to: h.clone().add(V(0.13, 0.05, 0.02)), f: V(-0.15, -0.6, 0.6), n: V(-0.95, 0, 0), g: 0.35, i: 0.25, t: 0.2, k: hk, stretch: 1.4 }, R: { to: h.clone().add(V(-0.13, 0.05, 0.02)), f: V(0.15, -0.6, 0.6), n: V(0.95, 0, 0), g: 0.35, i: 0.25, t: 0.2, k: hk, stretch: 1.1 } } });
    sitK(t, { face: [['happy', 0.8], ['grin', 0.3 + 0.1 * Math.sin(age * 9)]], look: h, lookK: 0.45, add: { headX: 0.02 * Math.sin(age * 18) } }); const m = inMouth(); sitK(t, { face: [['happy', 0.8]], look: h, lookK: 0.45, add: { headX: 0.03 * Math.sin(age * 16) }, hands: { R: { to: m.clone().add(V(-0.07, -0.06, 0.06)), f: V(0.55, 0.55, -0.2), n: V(0.3, 0.2, -0.9), g: 0.5, i: 0.35, t: 0.3 } } });
    soft(meher); soft(bare); K.cam(t, [0.30, 1.52, 5.55 - 0.15 * k], [0.33, 1.14, 2.2], { fov: 50, focus: V(0.3, 1.2, 2.4) }); return C();
  });
  // under the last roti
  const E = V(0.24, BY + 0.004, BZ + 0.10), PAPER = () => { K.lamp(0, V(0.35, 2.75, 3.15), 3.5, '#ffd3a0', 5.5); K.lamp(1, V(E.x - 0.55, E.y + 0.42, E.z - 0.25), 0.55, '#ffc58a', 2.0); };
  K.shot(T('n9'), T('n10'), (t, k, age) => {
    night(t); put(post, E.x, E.y, E.z, 0); tiers.forEach((q, i) => put(q, E.x + [-0.27, 0.27, 0.285][i], E.y, E.z + [-0.16, -0.14, 0.13][i], 0.4)); const u = ease(t, T('n9') + 0.30, 1.05), P = V(E.x - 0.012 * u, E.y + 0.092 + 0.075 * smooth(clamp(u * 1.6)), E.z + 0.02 + 0.132 * u); put(last, P.x, P.y, P.z, 0.4, 0.10 * u, 0.06 * u);
    meher.at(t, { x: MX - 0.10, z: BZ - 0.02, yaw: 0.35, seat: BY, pose: 'sit', face: 'neutral', look: E, lookK: 0.7, add: { lean: 0.12 }, hands: { L: { to: P.clone().add(V(-0.080, 0.014, 0.030)), f: V(0.72, -0.22, 0.42), n: V(0.1, -1, 0), g: 0.35, i: 0.15, t: 0.55, stretch: 1.3 } }, arms: { R: 'lap' } });
    soft(E.clone().add(V(0, 0.15, 0.05)), { k: 0.55 }); PAPER(); K.cam(t, [E.x + 0.02, E.y + 0.78 - 0.10 * smooth(k), E.z + 0.34], [E.x + 0.005, E.y + 0.04, E.z + 0.002], { fov: 38, focus: V(E.x, E.y + 0.07, E.z), hand: 0.004 }); return { ...C(0), exposure: 1.06 };
  });
  // all of them still glued, and one question
  K.shot(T('n10'), cut.gateEnd, (t, k) => { night(t); put(post, E.x, E.y, E.z, 0); put(tiers[1], E.x + 0.30, E.y, E.z - 0.16, 0.4); put(tiers[0], E.x - 0.30, E.y, E.z - 0.20, 0.4); PAPER(); const q = smooth(k); K.cam(t, [E.x + lerp(-0.12, 0.03, q), E.y + 0.34, E.z + 0.31], [E.x + lerp(-0.02, 0.014, q), E.y + 0.070, E.z + 0.010], { fov: 34, focus: V(E.x, E.y + 0.072, E.z + 0.035), hand: 0.003 }); return { ...C(0), exposure: 1.06 }; });
  // the guard closes his register and asks for no reason
  K.shot(cut.gateEnd, cut.tears, (t, k, age) => {
    night(t); K.focus(V(0.42, 1.2, 1.1), 2.2); const see = ease(t, cut.gateEnd + 0.12, 0.25), shutBook = ease(t, cut.gateEnd + 0.52, 0.42); guardAt(t, { bookX: lerp(0.95, 0.20, shutBook), face: [['deadpan', 1 - see], ['tender', 0.9 * see], ['sad', 0.25 * see]], look: V(lerp(0.42, -0.35, see), lerp(0.95, 1.45, see), 2.4), lookK: 0.55 - 0.1 * shutBook });
    soft(guard, { k: 0.95 }); K.cam(t, [0.24, 1.52, 3.36 - 0.05 * k], [0.40, 1.34, 1.0], { fov: 37, focus: guard.head(), hand: 0.006 }); return C(0);
  });
  // she always knew. Behind her somebody stops chewing
  K.shot(cut.tears, ctx.script.duration + 1, (t, k, age) => {
    night(t); const q = smooth(clamp(age / 1.35)), stopChew = ease(t, cut.tears + 0.30, 0.18), yaw = -0.50, F = V(Math.sin(yaw), 0, Math.cos(yaw)), side = V(Math.cos(yaw), 0, -Math.sin(yaw)), lap = V(MX, BY + 0.20, BZ).addScaledVector(F, 0.36), grip = (s) => ({ to: lap.clone().addScaledVector(side, s * 0.135).add(V(0, 0.045, 0)), f: F.clone().multiplyScalar(0.8).add(V(0, -0.35, 0)), n: side.clone().multiplyScalar(-s), g: 0.35, i: 0.25, t: 0.3 }); put(post, lap.x, lap.y, lap.z, yaw); put(tiers[1], 0.16, BY + 0.004, BZ + 0.10, 0.4); put(tiers[2], 0.20, BY + 0.004, BZ - 0.18, 0.4); regLies();
    sitM(t, { yaw, face: [['sad', 0.8], ['tender', 0.4], ['shock', 0.30 * (1 - q)]], look: lap.clone().lerp(V(-1.0, 1.10, BZ + 1.1), q), lookK: 0.5, shut: 0, add: { lean: 0.06, headX: -0.04 }, hands: { L: grip(1), R: grip(-1) } });
    const chew = { x: 0.74, yaw: -0.55, face: [['happy', 0.5 * (1 - stopChew)], ['worry', stopChew * 0.7], ['tender', 0.3 * stopChew]], look: V(0.14, 0.75, BZ + 0.3).lerp(V(-0.6, 1.40, BZ + 0.5), stopChew), lookK: 0.5, shut: 0, add: { headX: 0.03 * Math.sin(age * 16) * (1 - stopChew) }, arms: { L: 'lap' } }; sitK(t, chew); const m = inMouth(); sitK(t, { ...chew, hands: { R: { to: m.clone().add(V(-0.07, -0.06, 0.06)), f: V(0.55, 0.55, -0.2), n: V(0.3, 0.2, -0.9), g: 0.5, i: 0.35, t: 0.3 } } }); inMouth();
    soft(meher, { k: 1 }); soft(bare, { k: 0.8 }); K.cam(t, V(-1.86, 1.52, 3.46).lerp(V(-1.76, 1.51, 3.38), q), [-0.02, 1.26, 2.30], { fov: 56, focus: meher.head(), hand: 0.006 }); return C(0);
  });
  return K.done();
}
