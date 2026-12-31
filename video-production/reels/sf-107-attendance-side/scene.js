// Seventy-Five, episode 7: "Attendance Side". Every cut hangs on a line of script.json. Shots in the order of shots.md.
import * as THREE from 'three';
import { clamp, lerp, noise, outBack, smooth } from '/lib.js';
import { series, cast, beat, writeAt, hugRegister } from '/seventyfive/kit.js';
import { register } from '/seventyfive/register.js';
import { bluePen, gateBook } from '/seventyfive/props.js';
import { weddingRoad, GATE_Z } from '/seventyfive/places/weddingroad.js';
import { uncles, uncle, aunty, bandmaster, turban, trumpet, stick, microphone, shoe, petals, hornCart } from '/seventyfive/wedding.js';
import { whiteHorse } from '/seventyfive/horse.js';
import { fringe, strands, hairUp, goalkeeper, petal, cable } from './props.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, UP = V(0, 1, 0), HORSE = { x: -4.15, z: -2.5, yaw: 0.50 }, LATER = { x: -1.95, z: -6.9, yaw: 0.62 }, STALL = [-3.7, -1.7, 1.55], WARM = '#ffeedd';

export async function build(ctx) {
  const K = await series(ctx, { hour: 19.5, measure: true }), { T, word: W, after: A } = K; K.counter = [{ line: 'n1', meher: 68.5, kabir: 66.7, at: -9 }, { line: 'n2', meher: 70.3, kabir: 68.6, plus: 0.35, secs: 1.6 }, { line: 'n10', meher: 69.9, kabir: 68.2, plus: 0.35, secs: 0.9 }];
  const lane = weddingRoad(K), S = lane.spots, mob = uncles(K, { near: 50 }), horse = whiteHorse(K), full = [uncle(K, 0)], lite = [1, 2, 5, 7].map((i) => uncle(K, i, { lite: true })), keeper = uncle(K, 6, { turban: false, glasses: null, mousSize: 1.2 }), gear = goalkeeper(keeper), aunt = aunty(K), boss = bandmaster(K), band = [0, 1].map((i) => bandmaster(K, { lite: true, skin: ['#96603d', '#c98d62'][i], mousSize: [0.9, 1.3][i], seed: 5 + i }));
  const kabir = cast(K, 'kabir'), meher = cast(K, 'meher'), kap = cast(K, 'kabir', { hairdo: 'buzz' }), map = cast(K, 'meher', { hairdo: 'buzz' }), guard = cast(K, 'guard'), wild = hairUp(kabir); fringe(kap); strands(map); const tk = turban(K, '#ff5f95', { size: 1.12 }).worn(kap), tm = turban(K, '#ff5f95', { size: 1.12 }).worn(map), free = [0, 1].map(() => turban(K, '#ff5f95', { size: 1.12 }));
  const reg = register(K, { marks: 6 }), book = gateBook(K, { rows: [['5:20', 'BAND', 'LOUD'], ['5:31', 'HORSE', 'HUNGRY'], ['5:44', 'A CAT', 'INVITED']] }), pen = bluePen(K), mic = microphone(K), wire = cable(K), horn = trumpet(K), horn2 = [trumpet(K), trumpet(K)], drumstick = stick(K), lost = shoe(K), cart = hornCart(K), air = petals(K, 90), thrown = petals(K, 70, { seed: 9, size: 0.055, colors: ['#ff9a1f', '#ffc52e', '#c8203f', '#ffae2b'] }), one = petal(K);
  Object.entries({ kabir, meher, kap, map, guard, keeper, aunt, boss, uncle0: full[0], lite1: lite[0], lite2: lite[1], lite5: lite[2], lite7: lite[3], band0: band[0], band1: band[1], horse, reg, book, mic, horn, drumstick, lost, cart, one, turbanK: free[1], turbanM: free[0], keeperTie: gear.tie, keeperCloth: gear.cloth }).forEach(([n, p]) => { (p.root || p).name = n; });
  const soft = (p, o = {}) => K.rimFor(p.isVector3 ? p : p.head(), { k: 0.85, color: WARM, rimColor: '#ffd9a0', ...o }), put = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { const r = o.root || o; r.visible = true; r.position.set(x, y, z); r.rotation.set(rx, ry, rz, 'YXZ'); r.updateMatrixWorld(true); return o; }, C = (k = 1, o = {}) => ({ counter: { k, ...o } });
  // the register upright: its cover looks along `fwd`
  const show = (p, fwd, o = {}, size = 0.88, roll = 0) => { reg.at(0.3, o); const r = reg.root, ey = fwd.clone().normalize(), ez = UP.clone().negate().addScaledVector(ey, UP.dot(ey)).normalize().applyAxisAngle(ey, roll), x = V().crossVectors(ey, ez).normalize(); r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, ey, ez)); r.scale.setScalar(size); r.position.copy(p); r.visible = true; r.updateMatrixWorld(true); return (a, b, c) => r.localToWorld(V(a, b, c)); };
  const onCover = () => { put(one, 0, 0, 0); one.root.position.copy(reg.onCover(0.30, 0.80)); one.root.quaternion.copy(reg.root.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0.7, 0.05))); one.root.updateMatrixWorld(true); };
  // both of them with their turbans on
  const kc = (t, o = {}, tb = {}) => { kap.at(t, o); tk.at({ sway: 0.12 * Math.sin(t * 3), ...tb }); return kap; }, mc = (t, o = {}, tb = {}) => { map.at(t, o); tm.at({ sway: 0.12 * Math.sin(t * 3 + 1), ...tb }); return map; };
  const micAt = (p, way) => { mic.visible = true; const y = way.clone().normalize(); mic.quaternion.setFromUnitVectors(UP, y); mic.position.copy(p).addScaledVector(y, -0.146); mic.updateMatrixWorld(true); return mic; }, drift = (t, box = [-3.4, 0, -6, 6.8, 5, 10], k = 1) => air.at(t, { box, k });
  const KX = -0.37, MX = 0.37, PZ = 1.90; // they look to -z, the camera to +z: she is left, he is right, like their percentages

  // 1  two hundred uncles, one road, a very small gate
  const wide = (t, k, more = {}) => K.cam(t, [0.10, 2.98 + 0.50 * k, 2.25 + 1.05 * k], [0.02, 1.95 - 0.15 * k, -6], { fov: 57, focus: V(0, 1.9, -2.2), ...more });
  K.shot(0, T('n2'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, -0.6], wide: 6 }); mob.at(t); drift(t);
    full[0].dance(t, 'bhangra', 0.4, { x: 0.50, z: -0.55, yaw: 0.10 }); lite[0].dance(t, 'bhangra', 2.2, { x: -0.72, z: -0.75, yaw: 2.85 }); soft(full[0], { rim: 0.2 }); wide(t, smooth(k)); return C();
  });

  // 2  they stop dead; the clock over the arms; the sum in two faces
  const tClass = W('n2', 'Class') - 0.06, tSix = Math.max(tClass + 1.02, W('n2', 'At six-oh') - 0.04), run = (age, d) => { const q = clamp((age - d) / 0.55), m = 2.1 * (1 - (1 - q) ** 2); return { z: PZ + 2.1 - m, run: m + 0.6, gaitK: 1 - smooth((q - 0.72) / 0.28), q }; };
  K.shot(T('n2'), tClass, (t, k, age) => {
    lane.at(t, { focus: [0, 1, 1.4] }); drift(t, [-3, 0, -0.5, 6, 5, 8], 0.6); lite[2].dance(t, 'bhangra', 0.2, { x: -1.25, z: 0.55, yaw: 2.6 }); lite[0].dance(t, 'clap', 1.4, { x: 1.30, z: 0.70, yaw: 3.7 });
    const a = run(age, 0), b = run(age, 0.10), stop = (q) => outBack(clamp((q - 0.8) / 0.2)) * (1 - 0.5 * smooth((age - 0.8) / 0.6)), look = V(0, 1.75, -4);
    kabir.at(t, { x: KX, z: a.z, yaw: PI, run: a.run, gaitK: a.gaitK, face: a.q < 0.8 ? 'effort' : 'shock', look, lookK: 0.6, arms: { L: [null, 'wide', 0.55 * stop(a.q)], R: [null, 'wide', 0.5 * stop(a.q)] }, add: { lean: -0.16 * stop(a.q) } });
    hugRegister(meher, reg, t, { x: MX, z: b.z, yaw: PI, run: b.run, gaitK: b.gaitK, face: b.q < 0.8 ? 'effort' : ['shock', 'worry', smooth((age - 1.5) / 0.5)], look, lookK: 0.6, add: { lean: -0.12 * stop(b.q) } });
    soft(kabir); soft(meher); K.cam(t, [0.03, 1.72, -1.42 + 0.10 * k], [0, 1.50, PZ], { fov: 46, focus: V(0, 1.8, PZ) }); return C();
  });
  K.shot(tClass, tSix, (t, k) => { lane.at(t, { focus: [0, 1.4, -14.5], wide: 5, clock: '5:51:00' }); mob.at(t, { from: -12.9 }); drift(t, [-3, 1, -16, 6, 5, 6]); K.cam(t, [0.18, 2.72, -10.85], [0.0, 4.36 + 0.06 * k, -17], { fov: 60 - k, focus: V(0, 5.4, -17) }); return C(); });
  K.shot(tSix, T('m1'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, 1.4] }); drift(t, [-3, 0, -0.5, 6, 5, 8], 0.6); const abs = W('n2', 'both') - 0.1, q = smooth(beat(t, abs, 0.35)), plan = smooth(beat(t, abs + 0.75, 0.3)), far = V(0, 2.6, -12);
    kabir.at(t, { x: KX + 0.06, z: PZ, yaw: PI - 0.10, face: ['fear', 'worry', q], look: q > 0.02 ? far.clone().lerp(V(MX, 1.80, PZ), q) : far, lookK: 0.35 + 0.4 * q, arms: { L: 'strap', R: 'strap' } }); hugRegister(meher, reg, t, { x: MX - 0.04, z: PZ, yaw: PI + 0.10, face: [['worry', (1 - q)], ['deadpan', q * (1 - plan)], ['sly', plan]], look: far.clone().lerp(V(KX, 1.88, PZ), q * (1 - plan)).lerp(V(3.0, 1.6, -0.5).setX(-3), plan * 0.8), lookK: 0.35 + 0.35 * q });
    soft(kabir); soft(meher); K.cam(t, [0.05, 1.76, -0.96 + 0.08 * k], [0.04, 1.64, PZ], { fov: 43 - k, focus: meher.head() }); return C();
  });

  // 3  "side": she points, the camera believes her
  const point = (t, k) => ({ to: V(MX, 1.52, PZ).add(V(-0.62, 0.02, -0.52).multiplyScalar(k)), f: V(-0.78, 0.02, -0.62), n: V(0, -1, 0), g: 1, i: 0, t: 0.6, k, stretch: 1.12 });
  K.shot(T('m1'), T('n3'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, 1.4] }); drift(t, [-3, 0, -0.5, 6, 5, 8], 0.6); const q = outBack(clamp((age - 0.12) / 0.26)), go = smooth(beat(t, A('m1', -0.02), T('n3') - A('m1', -0.02))), at = V(-4, 1.7, -1.6);
    const F = V(0, 0, -1).applyAxisAngle(UP, 0.42), R = show(V(MX + 0.10, 1.16, PZ - 0.24), F, {}, 0.80, 0.12); meher.at(t, { x: MX - 0.05, z: PZ, yaw: PI + 0.42, face: ['proud', 'smug', 0.4], say: true, look: at, lookK: 0.55, hands: { L: point(t, Math.min(1.02, q)), R: { to: R(-0.12, 0.02, 0.10), f: V(-0.8, 0.1, -0.5), n: V(0, 0, -1), g: 0.4, i: 0.3, t: 0.3 } } });
    kabir.at(t, { x: KX - 0.12, z: PZ + 0.18, yaw: PI + 0.25, face: ['worry', 'hope', smooth(age / 0.5)], look: at, lookK: 0.5 * smooth(age / 0.4) + 0.2, arms: { L: 'strap', R: 'strap' } }); soft(meher); soft(kabir);
    K.cam(t, [0.06, 1.70, -1.05], V(0.04, 1.58, PZ).lerp(V(-2.2, 1.6, 0.9), go * go), { fov: 45, focus: 2.4 }); return { ...C(), sub: go > 0.35 ? 6 : 1 };
  });

  // 4  the only gap is a horse
  K.shot(T('n3'), T('x1'), (t, k, age) => {
    lane.at(t, { focus: [-3.4, 1.4, -1.4] }); mob.at(t, { holes: [STALL, [-2.4, 0.1, 1.1]], to: -9 }); drift(t); const w = 1 - (1 - clamp(age / 0.30)) ** 3, see = smooth(beat(t, W('n3', 'There is a') + 0.05, 0.55)); horse.at(t, { ...HORSE, turn: lerp(-0.45, 0.42, see), nod: lerp(0.24, 0.02, see), lid: 0.56 - 0.10 * see, tilt: 0.04 * see });
    lite[2].dance(t, 'shimmy', 0.2, { x: -2.05, z: -1.35, yaw: 0.6 }); soft(horse.eye(), { k: 1.0, reach: 4.4 }); K.cam(t, [-1.62, 1.86, 1.55 - 0.12 * k], V(0.6, 1.6, 2.6).lerp(V(-3.30, 1.98, -1.35), w), { fov: 45, focus: w < 0.95 ? 3 : horse.eye(), hand: 0.010 }); return { ...C(), sub: age < 0.24 ? 6 : 1 };
  });

  // 5  bride's side or groom's side? a goalkeeper
  K.shot(T('x1'), T('m2'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, -0.6] }); mob.at(t, { from: -2.3, to: -10 }); drift(t); gear.tie.visible = gear.cloth.visible = true; const q = outBack(clamp(age / 0.24)), x = 0.20 * Math.sin(age * 6.2); keeper.at(t, { x, z: -1.05, yaw: 0.02, pose: { base: 'stand', hipL: 0.42, hipR: 0.42, kneeL: 0.70, kneeR: 0.70, splay: 0.30, lean: 0.16 }, arms: { L: ['down', { a: [0.42, 1.28, 0], e: 0.30, p: -1.45, w: -0.2, g: 0, i: 0, t: -0.2 }, q], R: ['down', { a: [0.42, 1.28, 0], e: 0.30, p: -1.45, w: -0.2, g: 0, i: 0, t: -0.2 }, q] }, face: 'grin', say: true, talkK: 0.7, look: V(0, 1.75, 1.9), add: { roll: 0.10 * Math.sin(age * 6.2 + 0.6), headZ: 0.08 * Math.sin(age * 9) } });
    gear.cloth.rotation.x = 0.10 * Math.sin(age * 11); soft(keeper); K.cam(t, [0.02, 1.46, 1.62 - 0.10 * k], [0, 1.36, -1.05], { fov: 53, focus: keeper.head() }); return C();
  });

  // 6  attendance side: the badge and the bodyguard
  K.shot(T('m2'), T('n4'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, 1.4] }); drift(t, [-3, 0, -0.5, 6, 5, 8], 0.6); const q = outBack(clamp((age - 0.02) / 0.22)), R = show(V(0.24, lerp(0.95, 1.37, q), PZ - 0.70), V(0.02, 0.05, -1), {}, 0.86, -0.05 + 0.10 * (1 - q)), nod = Math.sin(clamp((age - 0.30) / 0.75) * PI * 2) * 0.14;
    meher.at(t, { x: 0.02, z: PZ - 0.35, yaw: PI, face: 'deadpan', say: true, look: V(0, 1.8, -2), lookK: 0.5, arms: { L: 'hip' }, hands: { R: { to: R(0.13, 0.05, 0.22), f: V(-0.25, 0.95, -0.1), n: V(-0.2, 0, -1), g: 0.3, i: 0.2, t: 0.2, stretch: 1.25, p: V(0.7, -0.8, 0.2) } } }); kabir.at(t, { x: -0.50, z: PZ + 0.36, yaw: PI - 0.10, pose: 'tall', face: 'stern', look: V(0, 1.85, -2), lookK: 0.4, arms: { L: 'down', R: 'down' }, add: { headX: 0.02 + nod } });
    soft(meher); soft(kabir); K.cam(t, [-0.08, 1.70, -0.96 + 0.05 * k], [-0.09, 1.56, PZ - 0.35], { fov: 46, focus: meher.head() }); return C();
  });

  // 7  two turbans fall from both sides, and the crowd takes what is its own
  const land = W('n4', 'turbans') - 0.05, land2 = land + 0.20, tPull = Math.max(land2 + 0.55, W('n4', 'In this') - 0.10);
  K.shot(T('n4'), tPull, (t, k, age) => {
    lane.at(t, { focus: [0, 1, 1.4] }); drift(t, [-3, 0, -0.5, 6, 5, 8], 0.6); const fly = (at, s) => smooth(clamp((t - at + 0.42) / 0.42)), a = fly(land), b = fly(land2), hit = (at) => (t < at ? 0 : Math.exp(-(t - at) * 7) * Math.cos((t - at) * 22)), blind = smooth(beat(t, land2 + 0.16, 0.22));
    const base = (x, q, at) => ({ x, z: PZ, yaw: PI, face: q < 0.9 ? ['worry', 'shock', smooth((q - 0.1) / 0.4)] : 'shock', look: q < 0.9 ? V(x * 2.4, 2.5, PZ - 0.5) : V(0, 1.8, -2), lookK: 0.5, add: { headX: 0.12 * hit(at), lift: -0.035 * Math.abs(hit(at)) } });
    const mo = base(MX - 0.06, a, land), ko = base(KX + 0.06, b, land2); if (a < 0.98) hugRegister(meher, reg, t, mo); else { hugRegister(map, reg, t, { ...mo, face: ['shock', 'happy', smooth(beat(t, land + 0.3, 0.3))] }); tm.at({ up: 0.03 * hit(land), sway: 0.3 * hit(land) }); } if (b < 0.98) kabir.at(t, { ...ko, arms: { L: 'half', R: 'half' } }); else kc(t, { ...ko, shut: 0, arms: { L: 'half', R: 'half' }, face: [['shock', 1 - blind], ['stuck', 0], ['worry', blind]] }, { slide: blind, up: 0.02 * hit(land2) });
    [[a, 1, meher, map, 0, lite[0]], [b, -1, kabir, kap, 1, lite[3]]].forEach(([q, s, p, c, i, w]) => { const head = (q < 0.98 ? p : c).bone.head.getWorldPosition(V()), from = head.clone().add(V(s * 0.85, 0.55, -0.35)), at = from.clone().lerp(head, q); at.y += 0.26 * Math.sin(q * PI); if (q < 0.98) { put(free[i], at.x, at.y, at.z, PI, 0, s * -0.5 * (1 - q)); free[i].at({ sway: 0.5 * s * (1 - q) }); } const away = q >= 0.98 ? smooth(beat(t, (i ? land2 : land) + 0.06, 0.3)) : 0, grip = at.clone().add(V(s * 0.27, 0.50, -0.05)).lerp(from.clone().add(V(s * 0.5, 0.4, 0)), away); w.at(t, { x: s * 1.22, z: PZ + 0.12, yaw: PI + s * 0.9, face: 'laugh', look: head, hands: { [s > 0 ? 'L' : 'R']: { to: grip, f: V(-s, -0.35, 0), n: V(0, -1, 0), g: 0.4, i: 0.3, t: 0.3, stretch: 1.6 } } }); });
    soft(MX > 0 && a < 0.98 ? meher : map); soft(b < 0.98 ? kabir : kap); K.cam(t, [0.02, 1.80, -1.05 + 0.06 * k], [0, 1.72, PZ], { fov: 46, focus: V(0, 1.85, PZ - 0.2) }); K.shake(t, land, 0.03, 0.2); K.shake(t, land2, 0.03, 0.2); return C();
  });
  K.shot(tPull, T('n5'), (t, k, age) => {
    const z = lerp(1.2, -2.0, smooth(clamp(age / (T('n5') - tPull) * 1.05))), m = t * 4.4; lane.at(t, { focus: [0, 1, z], wide: 6 }); mob.at(t, { holes: [[0, z - 0.1, 1.02]], face: 0.6, to: -5.6 }); drift(t);
    const reach = (s, d) => ({ me: [s * 0.24, 1.62 + 0.05 * Math.sin(m * 2 + d), 0.56], f: V(0, 0.45, 0.9), n: V(0, 0.2, 1), g: 0.05, i: 0, t: -0.1, stretch: 1.15 });
    mc(t, { x: -0.40, z, yaw: 0.05, run: m, gaitK: 0.95, face: 'laugh', look: V(0, 1.7, 4), hands: { L: reach(1, 1) }, arms: { R: 'hug' }, add: { lean: -0.30 } }, { slide: 0.12 }); const r = show(map.bone.chest.localToWorld(V(-0.10, -0.06, 0.24)), V(0, 0.1, 1), {}, 0.80, 0.25); kc(t, { x: 0.40, z, yaw: -0.05, run: m + 0.9, gaitK: 0.95, face: 'fear', shut: 0, look: V(0, 1.7, 4), hands: { L: reach(1, 0), R: reach(-1, 2) }, add: { lean: -0.30 } }, { slide: 1 });
    map.at(t, { x: -0.40, z, yaw: 0.05, run: m, gaitK: 0.95, face: 'laugh', look: V(0, 1.7, 4), add: { lean: -0.30 }, hands: { L: reach(1, 1), R: { to: r(0.05, 0.13, 0.05), f: V(0.9, 0.2, 0.1), n: V(0, 0, -1), g: 0.2, i: 0.2, t: 0.2 } } });
    lite[0].at(t, { x: -0.95, z: z - 0.46, yaw: 0.35, face: 'laugh', walk: -age * 1.8, hands: { L: { to: map.part('armR').add(V(0.02, 0.10, 0.04)), f: V(0.5, -0.2, 0.8), n: V(0, -1, 0), g: 0.5, i: 0.4, t: 0.3, stretch: 1.2 } } }); lite[3].at(t, { x: 0.98, z: z - 0.46, yaw: -0.35, face: 'laugh', walk: -age * 1.8, hands: { R: { to: kap.part('armL').add(V(-0.02, 0.10, 0.04)), f: V(-0.5, -0.2, 0.8), n: V(0, -1, 0), g: 0.5, i: 0.4, t: 0.3, stretch: 1.2 } } });
    soft(map); soft(kap); K.cam(t, [0.05, 1.78, 4.15], [0, 1.60, 0], { fov: 46, focus: V(0, 1.8, z) }); return C();
  });

  // 8  she laughs, and nobody had ever heard it
  const heard = W('n5', 'and I') - 0.06, CZ = -4.2, glow = (t, z) => { const h = ['#ff9ac0', '#ffd27a', '#9fd8ff'][Math.floor(t * 2) % 3]; K.lamp(3, V(1.5, 2.9, z + 1.4), 5, h, 4.5); };
  K.shot(T('n5'), heard, (t, k, age) => {
    lane.at(t, { focus: [-0.4, 1, CZ] }); mob.at(t, { holes: [[-0.4, CZ, 1.05], [-0.2, CZ + 1.4, 1.35], [1.0, CZ + 0.2, 0.75]], to: -11 }); drift(t); glow(t, CZ); const laugh = smooth(beat(t, W('n5', 'laughed') - 0.12, 0.18)), hush = smooth(beat(t, T('n5') + 1.40, 0.22)), w = t * PI * 4, s = Math.sin(w), sh = (1 - hush) * (1 - 0.4 * laugh);
    lite[1].dance(t, 'shimmy', 0, { x: 0.52, z: CZ - 0.30, yaw: -0.35, look: V(-0.4, 1.7, CZ) }); const arm = (q) => ({ a: [0.35, 1.05, 0], e: 1.25 - 0.4 * q * s, p: -1.2, w: 0, g: 0.2, i: 0.1, t: 0.1 });
    mc(t, { x: -0.40, z: CZ, yaw: 0.22 + 0.25 * k, face: [['happy', 1 - laugh], ['laugh', laugh * (1 - 0.85 * hush)], ['shock', 0.60 * hush], ['shy', 0.25 * hush]], look: V(0.1, 1.75, CZ + 3), lookK: 0.4, arms: { L: [arm(1), 'down', 0], R: arm(-1) }, add: { twist: 0.20 * Math.sin(w * 0.5 + 1.9) * sh, roll: 0.12 * Math.sin(w * 0.5) * sh, headX: -0.16 * laugh * (1 - hush) + 0.10 * hush, lift: 0.03 * Math.abs(s) * sh }, hands: hush > 0 ? { R: { face: [-0.02, 0.105, 0.325], f: V(0.75, 0.55, 0.1), n: V(-0.1, 0.1, -1), g: 0.12, i: 0.06, t: 0.1, k: hush, p: V(-0.7, -0.8, 0.2) } } : {} });
    reg.at(t, {}); const r = reg.root, h = map.bone.head; r.scale.setScalar(0.74); r.position.copy(h.localToWorld(V(0.02, 0.695 + 0.015 * Math.abs(s) * sh, -0.02))); r.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0.35 + 0.10 * s * sh, 0.06 * s * sh))); r.visible = true;
    soft(map); K.cam(t, [-0.62 + 0.62 * k, 1.78, CZ + 1.86], [-0.30, 1.80, CZ], { fov: 45, focus: map.head() }); return C(1);
  });
  // 9  he forgets to dance; two uncles dance him
  K.shot(heard, T('x2'), (t, k, age) => {
    lane.at(t, { focus: [0.6, 1, CZ] }); mob.at(t, { holes: [[0.6, CZ, 1.3], [0.5, CZ + 1.4, 1.35]], to: -11 }); drift(t); glow(t + 0.4, CZ); const lift = smooth(beat(t, heard + 0.08, 0.38)), s = Math.sin(t * PI * 2), up = (q, d) => V(0.6 + q * 0.62, 1.72 + 0.26 * Math.sin(t * PI * 2 + d), CZ + 0.12), hold = (1 - smooth(beat(t, heard + 0.55, 0.25)));
    kc(t, { x: 0.6, z: CZ, yaw: 0.02, face: [['worry', 1 - lift], ['hope', lift * 0.55], ['tender', lift * 0.45]], shut: 0, look: V(-0.9, 1.75, CZ + 1.4), lookK: 0.45, add: { roll: 0.05 * s, lift: 0.03 * Math.abs(s), headZ: 0.04 * s }, hands: { L: { to: up(1, 0.2), f: V(0.3, 1, 0), n: V(0, 0, 1), g: 0.3, i: 0.2, t: 0.2, stretch: 1.2 }, R: hold > 0.02 ? { face: [-0.12, 0.47 + 0.05 * lift, 0.31], f: V(0.5, 0.85, 0.1), n: V(0, 0, -1), g: 0.3, i: 0.2, t: 0.3, k: 1 } : { to: up(-1, 0.2), f: V(-0.3, 1, 0), n: V(0, 0, 1), g: 0.3, i: 0.2, t: 0.2, stretch: 1.2 } } }, { slide: 1 - lift, tilt: 0.02 * lift, up: 0.015 * lift });
    [[1, lite[0], 'L'], [-1, lite[3], 'R']].forEach(([q, p, side]) => { if (q < 0 && hold > 0.02) { p.dance(t, 'bhangra', 0.5, { x: 0.6 + q * 1.12, z: CZ - 0.20, yaw: -q * 0.3 }); return; } p.at(t, { x: 0.6 + q * 1.12, z: CZ - 0.12, yaw: -q * 0.45, face: 'laugh', look: kap, add: { roll: 0.12 * s, lift: 0.04 * Math.abs(s), hipL: Math.max(0, s) * 0.6, kneeL: Math.max(0, s), hipR: Math.max(0, -s) * 0.6, kneeR: Math.max(0, -s) }, arms: { [q > 0 ? 'L' : 'R']: { a: [2.6, 0.4, 0], e: 0.4, p: -1.2, w: 0, g: 0.8, i: 0, t: 0.3 } }, hands: { [q > 0 ? 'R' : 'L']: { to: up(q, 0.2).add(V(0, -0.13, 0.03)), f: V(-q, 0.5, 0.2), n: V(0, 0, -1), g: 0.8, i: 0.8, t: 0.6, stretch: 1.2 } } }); });
    soft(kap); K.cam(t, [0.50, 1.76, CZ + 2.30 - 0.22 * smooth(k)], [0.50, 1.68, CZ], { fov: 44, focus: kap.head(), hand: 0.008 }); return C(1);
  });

  // 10  a very satisfied aunty; one petal stays
  const PX = -0.55, LX = 0.55, tMouth = Math.max(T('n6') + 1.02, W('n6', 'It was') - 0.34); // they look to +z now: she is left
  K.shot(T('x2'), T('n6'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, CZ + 1.4] }); mob.at(t, { holes: [[0, CZ + 1.6, 0.9]], face: 0.2, to: CZ + 2.0 }); const q = smooth(clamp((age - 0.04) / 0.20)), cl = smooth(beat(t, T('x2') + 0.62, 0.28)), AZ = CZ + 1.75, side = (s) => ({ me: [s * lerp(0.26, 0.42, q), lerp(1.30, 1.82, q), lerp(0.36, 0.50, q)], f: V(s * 0.2, 0.8, 0.5), n: V(0, 0.5, 1), g: 0.1, i: 0, t: 0 }), clasp = (s) => ({ stretch: 1.3, face: [s * 0.035, 0.005, 0.27], f: V(-s * 0.5, 0.8, 0.1), n: V(-s, 0, 0.1), g: 0.55, i: 0.5, t: 0.4, p: V(s * 0.6, -1, 0) });
    drift(t, [-3, 0, CZ, 6, 5, 6], 0.7); aunt.at(t, { x: 0, z: AZ, yaw: PI, face: [['grin', 1 - cl], ['tender', cl * 0.6], ['happy', cl * 0.5]], say: true, look: V(0, 1.8, CZ), lookK: 0.5, add: { headZ: 0.22 * cl, headX: -0.05 }, hands: cl > 0.5 ? { L: { ...clasp(1), k: cl }, R: { ...clasp(-1), k: cl } } : { L: side(1), R: side(-1) } });
    mc(t, { x: PX, z: CZ + 0.05, yaw: 0.35, face: 'shock', look: aunt, lookK: 0.5 }); kc(t, { x: LX, z: CZ + 0.05, yaw: -0.35, face: 'shock', look: aunt, lookK: 0.5 }, { tilt: 0.08 }); if (age > 0.16) thrown.at(t, { from: V(0, 1.75, AZ - 0.55), way: V(0, 0.8, -1.7), age: age - 0.16, spread: 1.0 });
    soft(aunt); K.cam(t, [0.02, 1.95, CZ - 1.75 + 0.10 * k], [0, 1.62, AZ], { fov: 41, focus: aunt.head() }); return C();
  });
  K.shot(T('n6'), tMouth, (t, k, age) => {
    lane.at(t, { focus: [PX, 1.2, CZ] }); const q = clamp(age / 0.62), stuck = q >= 1; hugRegister(map, reg, t, { x: PX, z: CZ, yaw: 0, face: 'shy', out: 0.05, tilt: 0.42, reg: { keep: { petal: stuck } }, hands: { R: { me: [-0.36, 0.98, 0.20], f: V(0.5, 0.2, 0.8), n: V(0.6, 0, -0.6), g: 0.3, i: 0.2, t: 0.2 } } }); tm.at(); const p = reg.onCover(0.30, 0.80), rot = reg.root.getWorldQuaternion(new THREE.Quaternion());
    { const e = 1 - (1 - q) ** 2; put(one, p.x + 0.16 * (1 - e) * Math.cos(q * 7), p.y + 0.30 * (1 - e), p.z + 0.10 * (1 - e)); one.root.quaternion.copy(rot).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.4 * (1 - q) * Math.sin(q * 8), 0.7 + 3 * (1 - q), 0.9 * (1 - q)))); } thrown.at(t, { from: V(-0.3, 2.3, CZ + 0.5), way: V(0, 0.1, -0.1), age: age + 0.5, spread: 0.8, k: 0.5 });
    soft(p.clone().add(V(0, 0.1, 0.15)), { k: 0.55 }); const m = reg.onCover(0.34, 0.735); K.cam(t, m.clone().add(V(0.06, 0.30, 0.44 - 0.04 * k)), m.clone().add(V(0.01, 0.01, 0)), { fov: 43, focus: p, hand: 0.006 }); return C();
  });

  // 11  both want to say no; a trumpet says it louder
  const blast = W('n6', 'loud') - 0.10, over = blast + 0.55;
  K.shot(tMouth, T('k1'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, CZ] }); mob.at(t, { holes: [[0, CZ, 1.35], [0, CZ + 1.5, 1.3]], to: -7.6 }); drift(t); const open = smooth(beat(t, tMouth + 0.20, 0.22)) * (1 - smooth(beat(t, over - 0.12, 0.16))), q = outBack(clamp((t - blast + 0.16) / 0.16)), b = t > blast && t < over + 0.1 ? 1 : 0, hit = smooth(beat(t, blast, 0.08)), jit = b * 0.008 * Math.sin(t * 95), mouth = (p, m) => { p.u.uM1.value.z = Math.max(p.u.uM1.value.z, m); };
    const face = (a) => [[a, 1 - hit], ['shock', hit * (1 - smooth(beat(t, over, 0.2)))], ['deadpan', smooth(beat(t, over, 0.2))]], talk = V(0.1, 1.7, CZ + 3); hugRegister(map, reg, t, { x: PX + 0.13, z: CZ + 0.05, yaw: 0.10, face: face('worry'), look: t < over ? talk : V(LX, 1.8, CZ), lookK: 0.5, reg: { keep: { petal: true } }, add: { headZ: 0.12 * hit, headY: 0 } }); onCover(); tm.at({ tilt: 0.06 * hit }); mouth(map, open * 0.42);
    kc(t, { x: LX - 0.13, z: CZ + 0.05, yaw: -0.10, face: face('worry'), look: t < over ? talk : V(PX, 1.8, CZ), lookK: 0.5, arms: { L: 'down' }, hands: { R: { me: [-0.24, 1.42, 0.42], f: V(0, 1, 0.1), n: V(0, 0, 1), g: 0.9, i: 0, t: 0.4, k: open } }, add: { headZ: -0.12 * hit } }, { tilt: 0.05 - 0.06 * hit }); mouth(kap, open * 0.48);
    const P = V(0.0, lerp(1.10, 1.70, q), CZ - 0.42), way = V(0.02, 0.10 + 0.05 * b, 1); band[1].at(t, { x: 0, z: CZ - 0.78, y: lerp(-0.55, 0.02, q), yaw: 0, face: b ? { base: 1, open: 0, arc: 1, browY: 1.0, browC: 0.6, w: 0.5, mouth: 0.10, round: 1, blush: 0.9 } : 'happy', hands: { L: { to: P.clone().addScaledVector(way, 0.26).add(V(0.03, -0.09, 0)), f: V(-0.8, 0.3, 0.3), n: V(0, 0.3, -1), g: 0.8, i: 0.7, t: 0.5 }, R: { to: P.clone().addScaledVector(way, 0.34).add(V(-0.03, -0.05, 0)), f: V(0.8, 0.3, 0.3), n: V(0, 0.3, -1), g: 0.6, i: 0.5, t: 0.5 } } }); horn.aim(P.clone().add(V(jit, jit, 0)), way); horn.scale.setScalar(1.45 + 0.10 * b);
    soft(map); soft(kap); K.cam(t, [0.02, 1.82, CZ + 2.95], [0, 1.70, CZ], { fov: 44, focus: V(0, 1.8, CZ + 0.2) }); if (b) K.shake(t, blast, 0.05, 0.4); return { ...C(), ab: b * 0.012 };
  });

  // 12  the uncle who paid for all this
  K.shot(T('k1'), T('n7'), (t, k, age) => {
    lane.at(t, { focus: [0, 1, 1.2] }); mob.at(t, { from: -0.6, to: -11, face: 0.5 }); drift(t); const q = outBack(clamp(age / 0.22)); kc(t, { x: 0, z: 1.2, yaw: -0.10, face: 'proud', say: true, look: V(0.4, 2.3, 5), lookK: 0.45, pose: { base: 'stand', hipL: 0.05, hipR: -0.05, splay: 0.14, lean: -0.22 * q, curve: -0.10 }, add: { headX: 0.05 }, hands: { R: { face: [-0.055, 0.000, 0.400], f: V(0.75, 0.35, 0.25), n: V(0.2, 0.2, -1), g: 1, i: 0.9, t: 0.8, p: V(-0.9, -0.5, 0.1) }, L: { me: [0.04, 1.06, 0.30], f: V(-0.9, -0.1, 0.1), n: V(0, 0, -1), g: 0.1, i: 0.05, t: 0.1 } } }, { tilt: -0.10 });
    micAt(kap.onFace(0, 0.085, 0.360), V(0.05, 0.50, -0.75).applyQuaternion(kap.root.quaternion)); wire.at(mic.localToWorld(V(0, -0.11, 0)), V(1.1, 0.02, 2.2), 0.35); soft(kap); K.cam(t, [0.36 - 0.05 * k, 0.98, 2.92 - 0.20 * smooth(k)], [0.03, 1.56, 1.2], { fov: 47, focus: kap.head() }); return C();
  });

  // 13  two hundred faces, and then none
  const goneAt = W('n7', 'Gone') - 0.04;
  K.shot(T('n7'), goneAt, (t, k, age) => {
    const f = T('k1') + 0.9; lane.at(t, { focus: [0, 1, 0.6], wide: 6 }); const turn = smooth(beat(t, T('n7') + 0.66, 0.16)), at = V(0.1, 2.4, 6).lerp(V(14, 1.8, 4), turn); mob.at(f, { look: at, lookK: 1 }); drift(t);
    const still = (p, d, ph, o) => p.dance(f, d, ph, { ...o, yaw: 0, look: at.clone().setX(at.x * 0.6), lookK: 0.9, shut: 0, face: ['grin', 'shock', 0.55], idle: 0 }); still(full[0], 'bhangra', 0.4, { x: 0.50, z: -0.55 }); still(lite[0], 'bhangra', 2.2, { x: -0.72, z: -0.75 }); soft(full[0], { rim: 0.2 }); wide(t, 1, { hand: 0.004 }); return C();
  });
  const leftovers = (t, t0) => { const a = t - t0, roll = 1.25 * (1 - Math.exp(-a * 0.75)); put(lost, -0.62, 0, -2.9, 2.5); lost.scale.setScalar(1.6); put(drumstick, -0.05 + roll, 0.026, -3.3 + 0.25 * roll, 0.25, PI / 2, 0); drumstick.scale.setScalar(1.6); drumstick.rotateY(-roll / 0.026 * 0.25); };
  K.shot(goneAt, T('x3'), (t, k, age) => { lane.at(t, { focus: [0, 0.4, -4.0], wide: 7, gate: 1, clock: '5:56:00' }); horse.at(t, { ...LATER, turn: lerp(-0.3, 0.35, smooth((age - 0.7) / 0.5)) }); leftovers(t, goneAt); drift(t, [-3.4, 0, -8, 6.8, 5, 12], 1); thrown.at(t, { from: V(0, 1.2, -3.2), way: V(1.2, 0.3, 0), age: 0.35 + age * 0.8, spread: 1.7, k: 0.8 }); wide(t, 1, { hand: 0.004, focus: V(0, 1, -3) }); return C(); });

  // 14  the bandmaster has found a star, and gives the microphone back
  const NX = 0.45, BX = -0.62, tName = Math.min(W('x3', 'naam') - 0.04, T('n8') - 1.05), KY = -0.42, mouthK = () => kap.onFace(-0.01, 0.10, 0.315), bossAt = (t, o = {}, m = mouthK(), reachK = 1) => { const hd = m.clone().add(V(-0.13, -0.145, 0.03)); boss.at(t, { x: BX, z: 0.08, yaw: 1.02, face: 'grin', look: kap, lookK: 0.6, ...o, hands: { L: { to: hd, f: V(0.75, 0.35, -0.35), n: V(0.1, 0.3, 1), g: 1, i: 0.9, t: 0.8, k: reachK, stretch: 1.25, p: V(-0.2, -1, 0.3) }, ...(o.hands || {}) } }); micAt(m.clone().lerp(hd, 0.12), m.clone().sub(hd)); };
  K.shot(T('x3'), tName, (t, k, age) => {
    lane.at(t, { focus: [0, 1, 0], gate: 1, clock: '5:56:30' }); horse.at(t, { ...LATER, turn: 0.35 }); leftovers(t, goneAt); drift(t); const q = 1 - (1 - clamp(age / 0.42)) ** 3, give = smooth(beat(t, W('x3', 'Beta') - 0.05, 0.32)), fall = smooth(beat(t, W('x3', 'Beta') + 0.12, 0.4));
    kc(t, { x: NX, z: 0, yaw: KY, face: [['proud', 1 - fall], ['worry', fall]], look: boss, lookK: 0.5, shut: 0, add: { lean: -0.10 * (1 - give) }, arms: { R: 'down', L: ['hip', 'down', give] } }, { tilt: -0.06 }); boss.root.visible = true; const x = lerp(-2.7, BX, q), free1 = V(x + 0.36, 1.36, 0.42), m = free1.lerp(mouthK(), give); bossAt(t, { x, walk: q * 2.1, gaitK: 1 - smooth((q - 0.9) / 0.1), say: true, add: { lean: 0.10 * (1 - q) + 0.08, headZ: 0.08 * Math.sin(age * 7) }, hands: { R: { me: [-0.42, 1.55 + 0.05 * Math.sin(age * 9), 0.36], f: V(0.1, 1, 0.1), n: V(0, 0.1, 1), g: 0.05, i: 0, t: -0.2 } } }, m);
    wire.at(mic.localToWorld(V(0, -0.11, 0)), V(-2.2, 0.02, -1.2), 0.5); soft(boss); soft(kap); K.cam(t, [lerp(-1.25, -0.08, q), 1.72, 2.70], [lerp(-0.9, -0.08, q), 1.60, 0], { fov: 44, focus: V(0, 1.8, 0.1) }); return { ...C(), sub: age < 0.22 ? 4 : 1 };
  });
  const stage = (t, z = -3.6) => { cart.at(t, { x: -0.30, z, yaw: 0.05, k: 0.4 }); band.forEach((p, i) => { const s = i ? 1 : -1; p.at(t, { x: i ? 0.98 : -0.94, z: z + 0.66, yaw: -s * 0.12, face: ['hope', 'happy', 0.4], shut: 0, look: V(0.3, 1.8, 1), lookK: 0.6, hands: { [i ? 'L' : 'R']: { me: [s * 0.30, 1.22, 0.36], f: V(-s * 0.6, 0.5, 0.4), n: V(0, 0.2, -1), g: 0.9, i: 0.8, t: 0.5 } } }); horn2[i].aim(V((i ? 0.98 : -0.94) + s * 0.22, 1.30, z + 0.99), V(-s * 0.25, 0.80, 0.55)); horn2[i].scale.setScalar(1.25); }); };
  K.shot(tName, T('n8'), (t, k, age) => { lane.at(t, { focus: [0, 1, -3], gate: 1, clock: '5:57:00' }); stage(t); horse.at(t, { x: 0.62, z: -4.35, yaw: -0.06, turn: 0.05, lid: 0.42, chew: 0.25 }); drift(t); soft(V(0.1, 1.8, -3.0), { k: 0.8, reach: 5 }); K.cam(t, [0.10, 1.66, 2.05 - 0.16 * k], [0.03, 1.66, -3.4], { fov: 48, focus: V(0, 1.8, -3.1), hand: 0.008 }); return C(); });

  // 15  four minutes, an open gate, and she notices that she runs alone
  const tMove = W('n8', 'And he') - 0.06;
  K.shot(T('n8'), tMove, (t, k, age) => {
    lane.at(t, { focus: [0, 1, -1], wide: 7, gate: 1, clock: '5:57:00' }); drift(t, [-3.4, 0, -8, 6.8, 5, 10], 0.7); kc(t, { x: NX + 0.12, z: 0, yaw: KY, face: 'stuck', shut: 0, look: boss, lookK: 0.4, idle: 0.5 }, { tilt: -0.06 }); bossAt(t, { x: BX - 0.02, face: 'grin', shut: 0 }); wire.at(mic.localToWorld(V(0, -0.11, 0)), V(-2.2, 0.02, -1.2), 0.5);
    const s = W('n8', 'The gate') - 0.10, q = clamp((t - T('n8')) / (s + 0.75 - T('n8'))), m = 5.0 * (1 - (1 - q) ** 1.5), turn = smooth(beat(t, s + 0.62, 0.5)); mc(t, { x: 0.02, z: -3.4 - m, yaw: PI * (1 - turn), run: m, gaitK: 1 - smooth((q - 0.85) / 0.15), face: ['effort', 'worry', turn], arms: turn < 0.5 ? undefined : { L: 'down', R: 'down' }, look: turn > 0.6 ? V(NX, 1.8, 0) : undefined, lookK: 0.5 });
    soft(boss, { k: 0.7 }); soft(kap, { k: 0.8 }); K.cam(t, [0.0, 1.66, 2.85], [0.0, 2.15, -8], { fov: 45, focus: V(0, 1.8, 0) }); return { ...C(), dof: 0.12 };
  });

  // 16  he knows this word better than any other word
  K.shot(tMove, T('m3'), (t, k, age) => {
    lane.at(t, { focus: [NX, 1.4, 0], gate: 1, clock: '5:57:30' }); drift(t, [-3.4, 0, -8, 6.8, 5, 7], 0.5); const tryIt = smooth(beat(t, tMove + 0.70, 0.25)) * (1 - smooth(beat(t, A('n8', 0.35), 0.30))), breath = Math.sin(clamp((t - A('n8', 0.45)) / 0.9) * PI), tr = tryIt * 0.012 + 0.004;
    kc(t, { x: NX, z: 0, yaw: KY, face: [['stuck', 1], ['sad', 0.25 * smooth(beat(t, A('n8', 0.5), 0.6))]], shut: t > A('n8', 0.9) && t < A('n8', 1.02) ? 1 : 0, look: V(-0.25, 1.62, 0.62), lookK: 0.45, idle: 0.25, add: { curve: -0.03 * breath, headX: 0.02 * tryIt + 0.05 * smooth(beat(t, A('n8', 0.8), 0.6)) } }, { tilt: -0.06 + tr * noise(t * 13, 3), sway: tr * 3 * noise(t * 9, 5) }); kap.u.uM1.value.z = Math.max(0, kap.u.uM1.value.z * (1 - tryIt)); micAt(kap.onFace(0.0, 0.085, 0.395), V(0.30, 0.50, -0.55).applyAxisAngle(UP, KY));
    soft(kap, { k: 0.9 }); const m = kap.onFace(0, 0.20, 0.26); K.cam(t, m.clone().add(V(-0.62, -0.04, 0.98 - 0.12 * smooth(k))), m.clone().add(V(-0.02, 0.015, 0)), { fov: 34 - 2 * smooth(k), focus: kap.onFace(0, 0.12, 0.28), hand: 0.005 }); return { ...C(0.5 * (1 - smooth(age / 0.8))), dof: 0.6 };
  });

  // 17  she says it to him, not to the band
  const say1 = K.line('m3').at;
  const pair = (t, o = {}, p = {}) => { const m = V(-0.03, 1.60, 0.34); micAt(m, V(0.12, 0.55, -0.25)); kc(t, { x: 0.44, z: 0, yaw: -0.62, face: 'stuck', idle: 0.6, look: V(-0.42, 1.70, 0.10), lookK: 0.5, ...o }, { tilt: -0.06, ...(o.tb || {}) }); mc(t, { x: -0.62, z: 0.02, yaw: 0.85, face: 'tender', look: V(0.40, 1.88, 0.05), lookK: 0.45, ...p }); return m; };
  K.shot(T('m3'), T('n9'), (t, k, age) => {
    lane.at(t, { focus: [0, 1.4, 0], gate: 1, clock: '5:58:20' }); drift(t, [-3.4, 0, -8, 6.8, 5, 7], 0.8); const come = smooth(clamp((age + 0.10) / 0.45)), hears = smooth(beat(t, say1 + 0.45, 0.6)), warm = smooth(beat(t, say1 + 1.5, 0.8));
    pair(t, { face: [['stuck', 1 - hears], ['hope', hears * (1 - 0.6 * warm)], ['tender', hears * 0.6 * warm]], look: V(lerp(-0.05, -0.42, hears), lerp(1.60, 1.72, hears), 0.10), lookK: 0.35 + 0.2 * hears, shut: age < 0.3 ? 0 : undefined }, { x: lerp(-1.25, -0.60, come), face: 'tender', say: true, add: { lean: 0.24 * come, headZ: 0.06 } });
    const arm = V(-0.10, 1.44, 0.40); boss.at(t, { x: -0.10, z: -0.95, yaw: 0.10, face: 'neutral', look: V(0, 1.7, 0.2), hands: { L: { to: arm, f: V(0.2, 0.3, 0.9), n: V(1, 0, 0), g: 1, i: 0.9, t: 0.8, stretch: 1.5 } } }); soft(map); soft(kap); K.cam(t, [-0.06, 1.70, 2.42 - 0.16 * smooth(k)], [-0.06, 1.66, 0], { fov: 42, focus: V(0, 1.8, 0.1), hand: 0.010 }); return { ...C(0), dof: 0.5, sat: 1.12 };
  });

  // 18  the name runs down the street
  const knows = Math.min(W('n9', 'knows') - 0.06, T('n10') - 1.3);
  K.shot(T('n9'), knows, (t, k, age) => {
    const front = lerp(1, -17, clamp((age - 0.15) / 2.6)); lane.at(t, { focus: [0, 1, -3], wide: 8, gate: 1, clock: '5:59:00', windows: (z, s) => (s < 0.12 ? 1 : outBack(clamp((z - front) / 1.6 - s * 0.6))) }); drift(t, [-4, 0, -9, 8, 7, 14], 1); pair(t, {}, { add: { lean: 0.14 } }); band[0].at(t, { x: -0.10, z: -1.05, yaw: 0.2, face: 'happy' }); horse.at(t, { ...LATER, turn: lerp(-0.9, 0.7, smooth((age - 0.5) / 0.8)), nod: 0.05 });
    cart.at(t, { x: 3.54, z: 3.6, yaw: PI + 0.77, k: 1 }); cart.root.position.y = 2.1; cart.root.updateMatrixWorld(true); K.cam(t, [3.6 - 0.15 * k, 6.4 + 0.30 * k, 7.4], [-1.5, 1.15, -4], { fov: 60, focus: V(0, 2, -2) }); return { ...C(0), dof: 0.15 };
  });
  K.shot(knows, T('n10'), (t, k, age) => {
    lane.at(t, { focus: [0, 1.4, 0], gate: 1, clock: '5:59:30', windows: 1 }); drift(t, [-3.4, 0, -8, 6.8, 5, 8], 1); const q = smooth(clamp((age - 0.35) / 0.5)); kc(t, { x: 0.36, z: 0, yaw: -0.48, face: ['hope', 'tender', smooth(age / 0.8)], look: map, lookK: 0.5, idle: 0.6 }, { tilt: -0.06 }); hugRegister(map, reg, t, { x: -0.36, z: 0.02, yaw: 0.48, face: ['tender', 'shy', q], look: V(lerp(0.36, 0.05, q), lerp(1.88, 1.45, q), lerp(0.05, 0.5, q)), lookK: 0.45, reg: { keep: { petal: true } } }); onCover(); tm.at();
    soft(map); soft(kap); K.cam(t, [0, 1.74, 2.12 - 0.06 * k], [0, 1.66, 0], { fov: 42, focus: V(0, 1.8, 0.1), hand: 0.008 }); return { ...C(0), dof: 0.55 };
  });

  // 19  6:01, and a petal beside the A
  const nobody = Math.max(W('n10', 'Neither') - 0.10, T('n10') + 1.1), jump = T('n10') + 0.36;
  K.shot(T('n10'), nobody, (t, k, age) => { const s = outBack(clamp((t - jump) / 0.12)); lane.at(t, { focus: [0, 1.4, -14.5], wide: 5, gate: 1, windows: 1, clock: [6, s, t < jump ? 58 : 0] }); drift(t, [-3, 1, -16, 6, 5, 6], 0.7); K.cam(t, [0.18, 2.72, -10.85], [0.0, 4.40, -17], { fov: 58 - k, focus: S.clock }); K.shake(t, jump, 0.03, 0.2); return C(); });
  K.shot(nobody, T('g1'), (t, k, age) => {
    lane.at(t, { focus: [S.table.x, 1, S.table.z], windows: 1, gate: 1, lamps: false }); K.lamp(0, V(S.table.x - 0.9, 2.3, S.table.z - 0.5), 2.6, '#ffd3a0', 5); const w = clamp((age - 0.05) / 0.42), w2 = clamp((age - 0.45) / 0.42), hi = 0.55 * smooth(age / 0.4); reg.at(t, { open: 1, staple: 0, slips: false, keep: { petal: false }, write: { now: { 49: ['A', w], 52: ['A', w2] }, light: { 49: hi, 52: hi } } }); reg.root.scale.setScalar(1); put(reg, S.table.x + 0.05, S.table.y, S.table.z, 0); const at = reg.onPage(0.955, 0.505), f = clamp((age - 0.62) / 0.55), e = 1 - (1 - f) ** 2;
    if (age > 0.56) { put(one, at.x + 0.10 * (1 - e) * Math.cos(f * 6), at.y + 0.004 + 0.26 * (1 - e), at.z + 0.05 * (1 - e), 0.9 + 2 * (1 - e), 1.2 * (1 - e) * Math.sin(f * 7), 0.08); } const m = reg.onPage(0.59, 0.55); K.cam(t, m.clone().add(V(0.0, 0.92 - 0.05 * k, 0.24)), m, { fov: 42, focus: at, hand: 0.006 }); return C();
  });

  // 20  the guard has seen many reasons
  const why = Math.min(W('g1', 'Reason') - 0.08, T('m4') - 1.02), G = S.guard, QX = 3.62, QZ = GATE_Z + 2.75, couple = (t, a = {}, b = {}) => { hugRegister(map, reg, t, { x: QX + 0.38, z: QZ, yaw: PI, face: 'deadpan', look: guard, lookK: 0.4, reg: { keep: { petal: true } }, ...a }); onCover(); tm.at(); kc(t, { x: QX - 0.38, z: QZ, yaw: PI, face: 'worry', look: guard, lookK: 0.4, ...b }, { tilt: 0.05 }); };
  K.shot(T('g1'), why, (t, k, age) => {
    const X = 0.62, Z = GATE_Z + 3.75, w = { x: 1.70, z: GATE_Z + 1.80 }; lane.at(t, { focus: [X, 1, Z - 0.6], windows: 1, gate: 1 }); drift(t, [-1, 0, -14, 6, 5, 9], 0.8); const q = smooth(clamp((age + 0.10) / 0.35)), sal = smooth(clamp((age - 0.20) / 0.22)); guard.at(t, { ...w, yaw: -0.34, pose: ['slouch', 'tall', q], arms: { L: 'down', R: ['down', 'salute', sal] }, face: 'deadpan', say: true, look: V(X, 1.85, Z), lookK: 0.4 });
    couple(t, { x: X + 0.34, z: Z, yaw: PI - 0.25, look: guard, face: ['shock', 'deadpan', smooth(age / 0.5)] }, { x: X - 0.34, z: Z, yaw: PI - 0.25, look: guard, face: ['shock', 'worry', 0.6] });
    soft(kap); soft(map); K.cam(t, [1.16, 2.06, GATE_Z - 0.55], [X + 0.36, 1.58, Z], { fov: 47, focus: V(X, 1.8, Z) }); return C();
  });
  const BK = V(G.x - 0.30, S.table.y, G.z + 0.80), entry = (k) => { put(book, BK.x, BK.y, BK.z, PI); book.at({ text: [[0, 3, '6:02', 1], [1, 3, 'TWO', 1], [2, 3, 'MARRIAGE ?', k]] }); };
  K.shot(why, T('m4'), (t, k, age) => {
    lane.at(t, { focus: [BK.x, 1, BK.z], windows: 1, gate: 1, lamps: false }); K.lamp(0, V(BK.x + 0.9, 2.4, BK.z + 0.5), 3.0, '#ffd3a0', 5); entry(age < 0.42 ? lerp(0.42, 0.88, age / 0.42) : age < 0.60 ? 0.88 : lerp(0.88, 1, clamp((age - 0.60) / 0.22))); const c = book.onPage(0.72, book.row(3)), tip = age > 0.42 && age < 0.60 ? book.onPage(0.93, book.row(3), 0.03) : (age < 0.80 && book.tip()) || book.onPage(1.0, book.row(3) + 0.02, 0.03); writeAt(guard, pen, t, tip, { ...G, pose: 'desk', face: 'stern', look: c, arms: { L: 'desk' }, f: [0.40, -0.30, 0.85], n: [0.75, -0.6, 0.1], p: [-1, -0.4, -0.3], stretch: 1.3 });
    const m = book.onPage(0.70, book.row(3)); soft(m.clone().add(V(0, 0.2, 0)), { k: 0.2 }); K.cam(t, m.clone().add(V(0.02, 0.62 - 0.04 * k, -0.19)), m.clone().add(V(-0.01, 0, -0.02)), { fov: 47, focus: c, hand: 0.008 }); return C();
  });

  // 21  why did you not say it yourself?
  K.shot(T('m4'), 999, (t, k, age) => {
    lane.at(t, { focus: [QX, 1.3, QZ], windows: 1, gate: 1, lamp: 0.22 }); drift(t, [0.5, 0, -14.5, 6, 5, 8], 0.8); const off = clamp((age - 0.10) / 0.50), e = smooth(off), down = smooth(beat(t, A('m4', 0.15), 0.6)), HX = QX - 0.31, MM = QX + 0.33, bare = off > 0.12; wild.visible = true;
    const ko = { x: HX, z: QZ, yaw: PI + 0.62, shut: 0, idle: 0.6, face: [['worry', 1 - e], ['shy', e * (1 - down)], ['sad', down * 0.35], ['shy', down * 0.65]], look: V(MM, 1.82, QZ - 0.05).lerp(V(MM - 0.06, 1.12, QZ - 0.40), down), lookK: 0.5 }; if (bare) kabir.at(t, ko); else kc(t, ko, { tilt: 0.05 }); const head = (bare ? kabir : kap).bone.head.getWorldPosition(V()), P = head.clone().lerp(V(QX - 0.12, 0.52, QZ - 0.46), smooth((off - 0.22) / 0.78)); P.y += 0.50 * smooth(off / 0.45) * (1 - smooth((off - 0.45) / 0.55));
    let rim = head.clone().add(V(0.27, 0.50, -0.08)); if (bare) { put(free[0], P.x, P.y, P.z, PI + 0.25, 0.20 * e, 0.10 * e); free[0].at({ sway: 0.1 * Math.sin(t * 2) }); rim = free[0].root.localToWorld(V(-0.27, 0.50, 0.04)); } const F = V(-0.30, 0.12, -1).normalize(), R = show(V(MM - 0.08, 1.28, QZ - 0.32), F, { keep: { petal: true } }, 0.84, -0.06);
    onCover(); mc(t, { x: MM, z: QZ, yaw: PI - 0.62, shut: 0, idle: 0.6, face: ['deadpan', 'tender', smooth(beat(t, T('m4') + 0.5, 0.6))], say: true, look: V(HX, 1.90, QZ), lookK: 0.5, hands: { L: { to: rim, f: V(-0.8, 0.1, -0.3), n: V(-0.4, -0.7, 0), g: 0.5, i: 0.4, t: 0.4, stretch: 1.35 }, R: { to: R(0.0, -0.02, 0.27), f: V(-0.8, 0.35, -0.2), n: V(0, 0.8, -0.5), g: 0.3, i: 0.2, t: 0.2 } } });
    soft(map); soft(bare ? kabir : kap); const pu = smooth(clamp(age / 3.8)); K.cam(t, [QX + 0.02, 1.70, QZ - 2.92 + 0.28 * pu], [QX + 0.01, 1.60 - 0.02 * pu, QZ], { fov: 42, focus: V(QX, 1.8, QZ - 0.1), hand: 0.008 }); return { ...C(1 - 0.0 * pu), dof: 0.5 };
  });
  return K.done();
}
