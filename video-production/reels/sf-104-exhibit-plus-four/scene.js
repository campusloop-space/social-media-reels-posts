// Seventy-Five, episode 4: "Exhibit Plus Four". Every cut hangs on a line of script.json. Shots in the order of shots.md.
import * as THREE from 'three';
import { clamp, inv, lerp, noise, smooth } from '/lib.js';
import { series, cast, beat, nap, writeAt } from '/seventyfive/kit.js';
import { register } from '/seventyfive/register.js';
import { corridor } from '/seventyfive/places/corridor.js';
import { boysGate } from '/seventyfive/places/boysgate.js';
import { road } from '/seventyfive/places/road.js';
import { cafe, COUNTER } from '/seventyfive/places/cafe.js';
import { lampGlow } from '/seventyfive/places/common.js';
import { bluePen, phone, callScreen, gateBook, umbrella } from '/seventyfive/props.js';
import { paperCup, apron, owlCap, mop, card, evidenceBag } from '/seventyfive/things.js';
import { tweezers, torch, cardFan, geyserYears, stool, jug, milk, marker, menuCard, flyer, tillClock, coin, priceTag, rag, apronBundle, strings, watch, loose } from './props.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, UP = V(0, 1, 0);
// A hand around a thing: c the middle of the thing, r its radius, f the way of the fingers, n the way of the palm
const grab = (c, f, n, { r = 0.02, along = 0.025, ...o } = {}) => { const F = V(...f).normalize(), N = V(...n).normalize(); return { to: c.clone().addScaledVector(N, -(r + 0.036)).addScaledVector(F, along), f: F, n: N, g: 0.7, i: 0.65, t: 0.6, ...o }; };
const knock = (age, w = 18, d = 6) => Math.sin(age * w) * Math.exp(-age * d);

export async function build(ctx) {
  const K = await series(ctx, { hour: 1 }), { T, word: W, after: A } = K;
  K.counter = [{ line: 'n1', meher: 60.8, kabir: 58.4, at: -9 }, { line: 'n2', meher: 64.0, kabir: 61.8, plus: 1.5, secs: 1.5 }];
  const hall = corridor(K, { kind: 'hostel' }), yard = boysGate(K), street = road(K), shop = cafe(K);
  const NIGHT = { bottom: 'shorts', shoe: 'slipper', ear: null }, kabir = cast(K, 'kabir', { ...NIGHT, bag: null }), out = cast(K, 'kabir', NIGHT), helper = cast(K, 'kabir', { ...NIGHT, bag: null }), vicky = cast(K, 'vicky'), guard = cast(K, 'guard'), meher = cast(K, 'meher'), sir = cast(K, 'sir');
  const hers = apron(K, meher), cap = owlCap(K, meher), his = apron(K, helper); watch(K, sir);
  const plus4 = card(K), bag = evidenceBag(K), twz = tweezers(K), lamp = torch(K), fans = [cardFan(K), cardFan(K, [['#4fa06a', '4'], ['#e8584a', '1'], ['#3f7fc1', '8']])], years = geyserYears(K, V(1.25, 1.92, -0.30)), book = gateBook(K, { rows: [['12:31', 'UNO', 'NOISE'], ['12:44', 'UNO', 'AGAIN'], ['12:50', 'VICKY', 'UNO'], ['12:50', 'KABIR', 'UNO']] }), pen = bluePen(K, { cap: false }), seat = stool(K);
  const umb = umbrella(K, { long: 0.1 }), can = jug(K), pour = milk(K), ink = marker(K), blank = paperCup(K, ' '), cup = paperCup(K, '49'), film = flyer(K), till = tillClock(K), price = priceTag(K), coins = [coin(K, '10'), coin(K, '10')], cloth = rag(K), bundle = apronBundle(K), cords = strings(K), broom = mop(K), menu = menuCard(K), maa = phone(K, { color: '#e8584a', draw: callScreen('MAA', '1:40 AM') });
  const capG = K.own(new THREE.Group()); capG.add(owlCap(K, loose)); const ringed = [register(K, { marks: 3 }), register(K, { marks: 4 })];
  const spot = K.own(lampGlow(1.35, 2.0, '#fff2c8', 1.0));
  const soft = (p, o = {}) => K.rimFor(p.isVector3 ? p : p.head(), { k: 0.75, rimColor: '#ffd9a0', ...o }), put = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { const r = o.root || o; r.visible = true; r.position.set(x, y, z); r.rotation.set(rx, ry, rz, 'YXZ'); r.updateMatrixWorld(true); return o; };
  const along = (o, from, to) => { const r = o.root || o; r.visible = true; r.position.copy(from); r.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize()); r.updateMatrixWorld(true); return o; };

  Object.entries({ plus4, bag, twz, lamp, book, umb, can, pour, ink, blank, cup, film, till, price, coin1: coins[0], cloth, bundle, broom, menu, maa, capG, ring0: ringed[0], ring1: ringed[1] }).forEach(([n, o]) => { (o.root || o).name = n; });

  // --- the corridor ---
  const FINE = W('g1', 'Fine') - 0.06, ROHAN = W('v1', 'Aur') + 0.02, THIS = W('n1b', 'This') - 0.06, IF = W('n2', 'If one') - 0.05, G0 = { x: 0.42, z: 2.62 }, tube = (t) => 0.42 + 0.10 * (noise(t * 7, 3) > 0.35 ? 1 : 0);
  const scene1 = (t, o = {}) => { guard.mesh.castShadow = true; hall.at(t, { clock: '12:52:00', tube: tube(t), ...o }); };
  const caught = (t, o = {}) => { [[kabir, -0.80, 1.72, fans[0], o.k], [vicky, -0.72, 0.42, fans[1], o.v]].forEach(([p, x, z, f, more = {}], i) => { p.at(t, { x, z, yaw: -PI / 2, pose: 'stand', arms: { L: 'up', R: 'up' }, face: 'worry', add: { lean: 0.04, headX: -0.05 }, hands: { L: { me: [0.42, 2.08, 0.16], f: [0.1, 1, 0], n: [0, 0, 1], g: 0.1, i: 0, t: 0 }, R: { me: [-0.42, 2.05, 0.16], f: [-0.1, 1, 0.1], n: [0, 0, 1], g: 0.65, i: 0.55, t: 0.5 } }, ...more }); const h = p.palm('R'); put(f, h.x - 0.02, h.y + 0.055, h.z, p.root.rotation.y + PI + (i ? 0.5 : 0.35)); }); };

  // 1  the evidence: tweezers, a card, a bag; two criminals behind it
  K.shot(0, T('g1'), (t, k, age) => {
    const B = V(0.33, 0.93, 4.06), down = smooth(clamp((age - 0.25) / 1.5)), c = B.clone().add(V(0.0, lerp(0.150, 0.035, down), 0.0)); scene1(t, { torch: { from: [0.95, 1.3, 4.4], to: [-1.22, 1.25, 1.15], k: 0.30 } }); caught(t);
    put(bag, B.x, B.y, B.z, 0.40, 0, 0.02 * knock(Math.max(0, age - 1.7))); put(plus4, c.x, c.y, c.z, 0.40, 0, 0.05 * Math.sin(age * 5) * (1 - down)); const top = c.clone().add(V(0.004, 0.038, 0)); put(twz.pinch(1), top.x, top.y, top.z, 0.35, 0, -0.42);
    guard.at(t, { x: 1.02, z: 4.18, yaw: -PI / 2, pose: 'stand', add: { lean: 0.42 }, hands: { R: { ...grab(twz.localToWorld(V(0, 0.155, 0)), [-0.75, -0.35, 0.35], [-0.25, -0.75, -0.6]), g: 0.75, i: 0.5, t: 0.6, stretch: 1.2 }, L: { ...grab(B.clone().add(V(0.095, -0.030, 0.0)), [-1, 0.05, 0.1], [0, -0.2, -1], { r: 0.0, along: -0.045 }), g: 0.5, i: 0.35, t: 0.5, stretch: 1.2 } } });
    K.lamp(3, V(0.80, 1.25, 4.80), 0.42, '#ffeec0', 2.0); K.cam(t, [0.56 - 0.02 * k, 0.99, 4.72 - 0.06 * k], [-0.02, 1.075, 3.2], { fov: 52, focus: c, hand: 0.006 }); return { counter: { k: 1 } };
  });
  // 2  the detective and his evidence, then what it costs
  K.shot(T('g1'), FINE, (t, k, age) => {
    scene1(t, { torch: { from: [0.1, 1.6, 3.9], to: [-1.2, 1.4, 1.2], k: 0.5 } }); caught(t); const lift = smooth(clamp((age - 0.1) / 0.8)), L = V(lerp(0.16, 0.02, lift), lerp(1.14, 1.60, lift), 3.06); put(seat, 0.82, 0, 3.05); put(book.at({}), 0.80, 0.838, 3.05, PI);
    guard.at(t, { ...G0, yaw: 0, pose: 'stand', face: ['deadpan', 'proud', 0.4], say: true, look: L.clone().lerp(V(0.2, 1.7, 5), smooth(clamp((t - FINE + 0.5) / 0.3))), lookK: 0.55, hands: { R: { ...grab(L.clone().add(V(-0.02, 0.098, -0.01)), [0.95, 0.2, 0.2], [-0.1, -0.3, 1], { r: 0, along: 0.03 }), g: 0.6, i: 0.5, t: 0.5 }, L: { to: V(0.74, 1.01, 3.02), f: V(-0.15, -0.25, 0.95), n: V(0, -1, 0), g: 0.15, i: 0.1, t: 0.1, stretch: 1.12 } } });
    put(bag, L.x, L.y - 0.02, L.z + 0.03, 0.15, 0, 0.05 * knock(age, 7, 2)); put(plus4, L.x, L.y - 0.055, L.z + 0.028, 0.15, 0, 0.05 * knock(age, 7, 2)); soft(guard); K.move(smooth(clamp(age / 1.1)), { from: [0.10, 1.40, 4.45], look: [0.20, 0.95, 2.9], fov: 40, focus: L }, { from: [0.02, 1.62, 4.42 - 0.05 * k], look: [0.27, 1.66, 2.7], fov: 48, focus: guard.head() }); return { counter: { k: 1 } };
  });
  K.shot(FINE, T('g2'), (t, k, age) => {
    scene1(t); const hit = smooth(clamp((age - 0.45) / 0.18)), h = kabir.head(), at = V(0.35, 1.75, 3.4); const wide = (s) => ({ L: { me: [0.62, 1.93, 0.02], f: [0.25, 1, 0], n: [0, 0, 1], g: 0.1, i: 0, t: 0 }, R: { me: [-0.60, 1.93 + s, 0.02], f: [-0.2, 1, 0.1], n: [0, 0, 1], g: 0.65, i: 0.55, t: 0.5 } }); caught(t, { k: { x: -0.84, hands: wide(0), yaw: -PI / 2 + 0.75, face: ['worry', 'shock', hit], look: at, lookK: 0.85 }, v: { hands: wide(0.03), yaw: -PI / 2 + 0.75, x: -0.34, z: 0.86, face: ['think', 'effort', hit], look: at.clone().lerp(V(-0.7, 1.8, 1.8), smooth(clamp((age - 0.9) / 0.3))), lookK: 0.85 } });
    soft(kabir, { k: 0.9 }); K.cam(t, [0.16, 1.36, 3.98 - 0.06 * k], [-0.66, 1.74, 1.50], { fov: 48, focus: kabir.head() }); return { counter: { k: 1 } };
  });
  // 3  the torch looks at us
  K.shot(T('g2'), T('v1'), (t, k, age) => {
    scene1(t); const on = smooth(clamp((age - 0.05) / 0.06)), L = V(0.27, 1.50, 3.10), eye = V(0.38, 1.66, 3.92); put(seat, 0.80, 0, 3.0); put(book.at({}), 0.80, 0.838, 3.0, PI); lamp.lit(on).aim(L, eye.clone().add(V(-0.05, -0.05, 0)));
    guard.at(t, { ...G0, yaw: 0, pose: 'stand', face: 'stern', say: true, look: eye, lookK: 0.5, add: { headX: 0.22, lean: 0.12 }, arms: { L: 'hip' }, hands: { R: { ...grab(lamp.localToWorld(V(0, 0, -0.08)), [0.55, 0.25, 0.6], [0.7, 0.3, -0.1], { r: 0.026 }), g: 0.8, i: 0.7 } } });
    soft(guard, { k: 1 }); lamp.flare(lamp.lens(), eye, 0.62 * (1 + 0.04 * noise(t * 9, 2)), 0.9 * on); K.lamp(3, V(0.2, 1.4, 3.5), 1.6 * on, '#fff0c0', 2); K.cam(t, eye, [0.40, 1.80, 2.6], { fov: 47, focus: guard.head() }); return { counter: { k: 1 }, bloom: 1.1 };
  });
  // 4  three players, one of them is not here
  const lineUp = (t, o = {}) => { kabir.at(t, { x: -0.72, z: 1.18, yaw: 0.72, pose: 'stand', face: 'worry', arms: { L: 'half', R: 'half' }, ...o.k }); vicky.at(t, { x: -0.60, z: 2.05, yaw: 0.72, pose: 'stand', face: ['grin', 'worry', 0.3], say: true, ...o.v }); };
  K.shot(T('v1'), ROHAN, (t, k, age) => {
    scene1(t, { torch: { from: [0.9, 1.3, 4.2], to: [-1.22, 0.7, 2.7], k: 0.30 } }); const two = smooth(beat(t, W('v1', 'Kabir') - 0.10, 0.18)); lineUp(t, { k: { face: ['worry', 'shock', two], look: V(0.9, 1.7, 4).lerp(V(-0.6, 1.8, 2.05), two), lookK: 0.6 }, v: { look: V(0.8, 1.7, 4.2), lookK: 0.55, arms: { L: 'half' }, hands: { R: { me: [lerp(-0.08, -0.60, two), lerp(1.27, 1.50, two), lerp(0.26, 0.30, two)], f: [lerp(0.8, -1, two), 0.15, lerp(-0.1, 0.2, two)], n: [0, lerp(0.1, -0.6, two), lerp(-1, 0.6, two)], g: 1, i: 0.05, t: 0.5 } } } });
    soft(vicky); K.cam(t, [0.74, 1.42, 3.92 - 0.06 * k], [-0.62, 1.60, 1.75], { fov: 47, focus: vicky.head() }); return { counter: { k: 1 } };
  });
  K.shot(ROHAN, T('n1b'), (t, k, age) => {
    const E = V(-0.86, 1.55, 0.55), sweep = smooth(clamp((age - 0.35) / 0.35)), to = V(-1.2, 1.7, 1.4).lerp(V(-1.2, 1.55, 0.55), sweep), L = V(-0.04, 1.34, 2.30), nod = smooth(clamp((age - 0.95) / 0.16)) - smooth(clamp((age - 1.15) / 0.2)); scene1(t); lamp.lit(1).aim(L, to); put(spot, -1.215, 1.42, to.z, PI / 2); spot.at(t);
    lineUp(t, { k: { z: 1.36, yaw: PI - 0.7, face: 'deadpan', look: E, lookK: 0.75, arms: { L: 'down', R: 'half' } }, v: { yaw: PI - 0.7, z: 1.95, x: -0.26, look: E, lookK: 0.75, arms: { L: 'point', R: 'half' } } });
    guard.at(t, { x: 0.32, z: 2.62, yaw: PI + 0.28, pose: 'stand', face: ['stern', 'proud', sweep * 0.5], look: E, lookK: 0.75, add: { headX: 0.30 * nod }, arms: { L: 'hip' }, hands: { R: { ...grab(lamp.localToWorld(V(0, 0, -0.08)), [-0.3, 0.2, -0.9], [-0.9, 0.2, 0.1], { r: 0.026 }), g: 0.8, i: 0.7 } } });
    const eye = V(0.44, 1.30, -3.0 + 0.06 * k); lamp.beam(lamp.lens(), to, eye, 0.55, 0.05, 0.45); soft(kabir); K.lamp(3, V(-0.7, 1.3, 0.35), 0.7 * sweep, '#ffeec0', 1.5); K.cam(t, eye, [-0.53, 1.52, 1.2], { fov: 54, focus: kabir.head() }); return { counter: { k: 1 } };
  });
  // 5  what they do not investigate, and what they do
  K.shot(T('n1b'), THIS, (t, k, age) => {
    const z = lerp(1.15, -0.55, smooth(clamp(age / 2.2))); scene1(t, { torch: { from: [-0.6, 1.4, 1.2], to: [1.22, 1.75, z], k: 0.22 } }); years.at(t); K.lamp(3, V(0.15, 1.95, -0.15), 0.35, '#cfe0ff', 2.4); K.cam(t, [-1.02, 1.60, lerp(0.45, -0.10, smooth(k))], [1.25, 1.62, lerp(0.16, -0.10, smooth(k))], { fov: 46, focus: 2 }); return { counter: { k: 1 } };
  });
  K.shot(THIS, T('n2'), (t, k, age) => {
    const Z = 3.10, w = clamp((age - 0.12) / 1.45); scene1(t, { torch: { from: [0.5, 1.7, 3.6], to: [-1.0, 0.95, Z - 1.5], k: 0.3 } }); put(seat, 0.30, 0, Z); put(book.at({ text: [[0, 4, '12:50', 1], [1, 4, 'ROHAN', Math.max(0.001, w)]] }), 0.30, 0.838, Z, PI); const p = book.tip() || book.onPage(0.40, book.row(4)), c = book.onPage(0.36, book.row(4) - 0.12), b = book.onPage(0.67, 0.42, 0.010);
    writeAt(guard, pen, t, p, { x: 0.30, z: Z - 0.70, yaw: 0, pose: 'stand', add: { lean: 0.45 }, face: 'stern', look: c, arms: { L: 'hip' }, f: [0.40, -0.45, 0.80], n: [0.75, -0.6, 0.1], p: [-1, -0.4, -0.3], stretch: 1.3 }); put(bag, b.x, b.y, b.z, PI + 0.25, -PI / 2); put(plus4, b.x, b.y - 0.004, b.z, PI + 0.35, -PI / 2);
    K.lamp(3, V(0.1, 1.55, Z + 0.3), 0.6, '#ffeec0', 2); K.cam(t, c.clone().add(V(0.13, 0.60 - 0.05 * k, -0.20)), c.clone().add(V(0.03, 0, -0.01)), { fov: 48, focus: c, hand: 0.006 }); return { counter: { k: 1 } };
  });

  // --- thrown out ---
  const shut = T('n2') + 1.15, bench = yard.spots.bench;
  const holdUmb = (p, side = 'L') => { const h = p.palm(side); put(umb.at(K.now ?? 0, { open: 0, tagOn: true }), h.x, h.y + 0.10, h.z, p.root.rotation.y, 0.10, 0.05); };
  K.shot(T('n2'), IF, (t, k, age) => {
    const g = 1 - smooth(clamp((t - T('n2') - 0.15) / 1.0)); yard.at(t, { mood: 'night', clock: '1:00:00', gate: g * 0.75 }); K.shake(t, shut, 0.03, 0.3); const lie = clamp((t - T('n2') - 0.35) / 0.95), sad = smooth(clamp((t - shut) / 0.4));
    guard.mesh.castShadow = false; guard.at(t, { x: 0.05, z: -0.62, yaw: 0, pose: 'stand', face: 'stern', arms: { L: ['half', 'down', 1 - g], R: ['half', 'down', 1 - g] }, look: V(0, 1.6, 5) }); yard.lie(vicky, t, { side: 1, k: lie, face: ['sleepy', 'asleep', lie], shut: lie > 0.6 ? 1 : 0.4, headY: -0.75, arms: { L: 'down', R: 'down' } });
    out.at(t, { x: -0.62, z: 1.72, yaw: lerp(0.35, 0.05, sad), pose: 'slouch', face: ['shock', 'sad', sad], look: V(0, 1.6, 0).lerp(V(0.2, 0.9, 2.6), sad), lookK: 0.5, arms: { L: 'half' }, hands: { L: { me: [0.36, 1.02, 0.30], f: [-0.5, 0.1, 0.8], n: [-0.8, 0, -0.5], g: 1, i: 1, t: 0.9 } } }); holdUmb(out); soft(out, { k: 0.9 });
    K.cam(t, [0.12, 0.95, 7.25 - 0.22 * k], [0.12, 1.32, 0.5], { fov: 47, focus: 5.2 }); return { counter: { k: 1 } };
  });
  K.shot(IF, T('n3'), (t, k, age) => {
    yard.at(t, { mood: 'night', clock: '1:01:00', gate: 0 }); const br = 0.5 + 0.5 * Math.sin(age * 3.4), eyes = smooth(clamp((age - 0.9) / 0.3)); yard.lie(vicky, t, { side: 1, k: 1, face: ['asleep', 'happy', 0.25], shut: 1, headY: -0.80, add: { curve: 0.04 * br }, arms: { L: 'down', R: 'down' } });
    out.at(t, { x: -0.24, z: 1.78, yaw: 0.04, pose: { base: 'offerBack', lean: 0.52, headX: -0.10 }, face: ['worry', 'fear', eyes * 0.6], look: vicky.head().lerp(V(-0.3, 1.35, 4.2), eyes), lookK: 0.6, arms: { R: 'knee' }, hands: { L: { me: [0.42, 0.98, 0.46], f: [-0.5, 0.1, 0.8], n: [-0.8, 0, -0.5], g: 1, i: 1, t: 0.9 } } }); holdUmb(out); soft(out, { k: 1 }); K.cam(t, [-0.40, 1.15, 4.95 - 0.12 * k], [-0.20, 0.95, 2.1], { fov: 46, focus: out.head() }); return { counter: { k: 1 } };
  });
  // 7  the owl in his hand, the owl in the sky
  K.shot(T('n3'), T('n4'), (t, k, age) => {
    street.at(t, { mood: 'night', neon: 1, clock: '1:18:00' }); const C = V(-0.40, 1.50, 1.10), N = V(4.05, 3.62, -3.0), dir = N.clone().sub(C).normalize(), yaw = Math.atan2(dir.x, dir.z), fit = smooth(clamp(age / 0.5)), side = V(-dir.z, 0, dir.x).normalize(), low = smooth(clamp((age - 0.92) / 0.5)), h = C.clone().addScaledVector(dir, 0.70).addScaledVector(side, lerp(-0.12, 0, fit) - 0.108 * low).add(V(0, lerp(-0.12, 0, fit) - 0.035 * low, 0)), root = h.clone().add(V(0, 0.118, 0)).addScaledVector(dir, -0.02);
    const px = C.x - side.x * 0.52 + dir.x * 0.26, pz = C.z - side.z * 0.52 + dir.z * 0.26; out.at(t, { x: px, z: pz, yaw, pose: 'stand', look: N, lookK: 0.8, face: 'think', hands: { R: { ...grab(root.clone().add(V(0, 0.055, 0)), [side.x * 0.9 + dir.x * 0.4, 0.1, side.z * 0.9 + dir.z * 0.4], [dir.x * 0.7 - side.x * 0.3, 0, dir.z * 0.7 - side.z * 0.3], { r: 0.012 }), g: 1, i: 1, t: 0.8, stretch: 1.2, p: V(-side.x, -0.7, -side.z) } } }); put(umb.at(t, { open: 0, tagOn: false }), root.x, root.y, root.z, yaw + PI);
    soft(h, { k: 0.8 }); K.lamp(3, C.clone().add(V(-0.3, 0.3, 0.2)), 0.8, '#ffd9a0', 1.6); const turn = smooth(clamp((age - 0.95) / 0.4)); K.cam(t, C, C.clone().addScaledVector(dir, 3).addScaledVector(side, -0.14 * low), { fov: 46 - 2 * k, focus: lerp(0.70, N.distanceTo(C), turn), hand: 0.010 }); return { counter: { k: 1 }, bloom: 1.1 };
  });

  // --- the cafe ---
  const TOP = W('n4', 'The topper') - 0.06, AP = W('n4', 'In an') - 0.18, M = { x: -0.50, z: -1.76 }, G = { x: -0.46, z: -0.58 }, topY = COUNTER;
  const night = (t, o = {}) => { shop.at(t, { clock: '1:38:00', ...o }); cap.show(!o.nocap); hers.show(!o.noapron); };
  // the perfect line: the can in her left hand high up, the cup in her right hand, both eyes shut
  const brew = (t, o = {}) => {
    const cx = -0.20, cz = -1.46, lip = V(cx, 1.64 + 0.012 * Math.sin(t * 2.2), cz), s = put(can, 0, 0, 0, PI, 0, -1.12), d = lip.clone().sub(can.lip()); put(can, d.x, d.y, d.z, PI, 0, -1.12); put(blank, cx, topY, cz, 0.2); pour.fall(t, can.lip(), V(cx, topY + 0.100, cz));
    meher.at(t, { ...M, yaw: 0, pose: 'tall', face: ['asleep', 'happy', 0.2], shut: 1, add: { headZ: -0.13 + 0.03 * Math.sin(t * 1.4), headX: 0.10 }, hands: { L: { ...grab(can.handle(), [-0.75, 0.15, 0.6], [-0.5, -0.4, -0.7], { r: 0.012 }), g: 0.95, i: 0.9, stretch: 1.12 }, R: { to: V(-0.74, topY + 0.035, -1.40), f: V(0.25, -0.05, 0.95), n: V(0, -1, 0), g: 0.15, i: 0.1, t: 0.1 } }, ...o });
  };
  // 8  through the door, to the counter, to the face behind it
  K.shot(T('n4'), TOP, (t, k, age) => {
    const o = smooth(clamp(age / 0.45)), go = age * 1.05; night(t, { door: o, clock: '1:37:40' }); brew(t); out.at(t, { x: lerp(1.76, 1.66, k), z: 3.90 - go, yaw: PI + 0.16, walk: go, pose: 'stand', look: V(-0.5, 1.8, -1.8), lookK: 0.7, arms: { R: 'half' } }); put(film, -1.05, topY, -1.12, 0.5);
    soft(out, { k: 0.9 }); K.cam(t, [1.70, 1.66, 5.45 - 0.75 * smooth(k)], [0.82, 1.50, 0], { fov: 52, focus: lerp(1.6, 5.5, smooth(clamp((age - 0.3) / 0.7))) }); return { counter: { k: 1 } };
  });
  K.shot(TOP, AP, (t, k) => { night(t); brew(t); put(film, -1.05, topY, -1.12, 0.45); soft(meher, { k: 0.9 }); K.move(k, { from: [-0.30, 1.52, 0.55], look: [-0.31, 1.50, -1.7], fov: 47, focus: meher.head() }, { from: [-0.34, 1.52, 0.28], look: [-0.31, 1.51, -1.7], fov: 46, focus: meher.head() }); return { counter: { only: 'meher', k: 1 } }; });
  K.shot(AP, T('m1'), (t, k, age) => {
    night(t); const q = smooth(clamp((age - 0.35) / 0.8)); kabir.at(t, { x: -0.36, z: 0.02, yaw: PI, pose: 'stand', face: [['shock', 0.9 - q * 0.6], ['tender', q * 0.55], ['hope', q * 0.3]], look: V(-0.52, 1.80, -1.84), lookK: 0.55, shut: 0, arms: { L: 'down', R: 'down' } }); soft(kabir, { k: 1 }); K.cam(t, [-0.66, 1.70, -1.58 + 0.06 * k], [-0.34, 1.62, 0], { fov: 44, focus: kabir.head() }); return { counter: { only: 'kabir', k: 1 } };
  });
  // 9, 10  a name for the order
  const pause = A('m1', 0.02), eyesOpen = W('k1', 'Batman') + 0.42, order = (t, wake = 0, o = {}) => {
    const c = V(-0.38, 1.33, -1.45); put(blank, c.x, c.y - 0.055, c.z, 0.10, 0.12); ink.scale.setScalar(1.3); writeAt(meher, ink, t, c.clone().add(V(-0.045, 0.040, 0.020)), { ...M, yaw: 0, pose: 'tall', face: [['asleep', 1 - wake], ['happy', 0.2 * (1 - wake)], ['shock', wake * 0.65], ['tender', wake * 0.3]], shut: wake > 0.3 ? 0 : 1, say: true, add: { headZ: 0.10 * (1 - wake), headX: 0.08 * (1 - wake), lean: 0.06 }, f: [0.80, -0.10, 0.35], n: [0.35, -0.3, -0.8], tip: 0.112, rot: [-0.30, 0, 0.20], stretch: 1.18, hands: { L: { ...grab(c.clone().add(V(0.012, -0.055, -0.012)), [-0.85, 0.05, 0.35], [-0.35, 0.55, 0.45], { r: 0.012 }), g: 0.40, i: 0.35, t: 0.5 } }, ...o });
  };
  K.shot(T('m1'), pause, (t, k) => { night(t); order(t); put(film, -1.05, topY, -1.12, 0.45); soft(meher, { k: 1 }); K.cam(t, [-0.20, 1.52, 0.02 - 0.06 * k], [-0.48, 1.44, -1.7], { fov: 50, focus: meher.head() }); return { counter: { k: 1 } }; });
  K.shot(pause, T('a1'), (t, k, age) => {
    night(t); const F = V(-1.02, 1.55, -1.10), find = smooth(clamp((age - 0.18) / 0.22)), back = smooth(clamp((t - W('k1', 'Batman') - 0.30) / 0.22)), w = smooth(clamp((t - eyesOpen) / 0.10)); order(t, w, { yaw: 0.34, z: -1.70, look: w > 0 ? V(-0.42, 1.86, -0.60) : undefined, lookK: 0.6 }); put(film, F.x, topY, F.z, PI / 2 - 0.06);
    kabir.at(t, { ...G, z: -0.62, yaw: PI - 0.62, pose: 'stand', add: { lean: 0.12 }, say: true, face: [['stuck', (1 - find) * 0.9], ['think', find * (1 - back) * 0.8], ['shy', back * 0.6], ['hope', back * 0.3]], look: V(1.4, 1.8, -1.6).lerp(F, find).lerp(meher.head(), back), lookK: lerp(0.35, 0.62, Math.max(find, back)), arms: { L: 'down', R: 'down' }, hands: { R: { to: V(-0.20, topY + 0.035, -1.00), f: V(-0.1, 0, -1), n: V(0, -1, 0), g: 0.2, i: 0.1, t: 0.1 } } }); kabir.u.uM1.value.y = Math.max(kabir.u.uM1.value.y, 0.30 * Math.sin(clamp((age - 0.04) / 0.40) * PI));
    soft(kabir, { k: 0.8 }); K.cam(t, [1.78 - 0.05 * k, 1.62, -1.12], [-0.5, 1.60, -1.17], { fov: 60, focus: meher.head() }); return { counter: { k: 1 } };
  });
  // 11  a mother never sleeps before you do
  K.shot(T('a1'), T('m2'), (t, k, age) => {
    night(t); const b = Math.sin(t * 95) * (Math.sin(age * 6 + 0.6) > -0.2 ? 1 : 0), P = V(-0.10, topY, -1.36); put(cup, P.x - 0.105, topY, P.z - 0.05, 0.35); put(maa.at(t), P.x + b * 0.0014, topY + 0.088, P.z + 0.02, 0.10 + b * 0.008, -0.22); put(film, -1.05, topY, -1.12, 0.45); put(price, P.x + 0.20, topY, P.z - 0.05, -0.2);
    meher.at(t, { ...M, x: 0.12, z: -1.72, yaw: 0, pose: 'tall', add: { lean: 0.18 }, face: 'shock', look: maa.root.position, lookK: 0.7, arms: { L: 'down', R: 'down' } }); K.cam(t, [P.x + 0.05, topY + 0.27 - 0.02 * k, P.z + 0.66 - 0.04 * k], [P.x - 0.005, topY + 0.115, P.z], { fov: 40, focus: maa.root.position, hand: 0.006 }); return { counter: { k: 1 } };
  });
  // 12  one cafe becomes a library
  K.shot(T('m2'), T('m3'), (t, k, age) => {
    night(t); const P = V(-0.02, topY, -1.12), turns = [0.25, 1.0].map((a) => clamp((age - a) / 0.38)), leaf = turns[1] > 0 ? turns[1] : turns[0], C = V(0.03, 1.30, -1.36), sh = smooth(clamp((age - 0.45) / 0.25)); put(maa.at(t), P.x, topY + 0.088, P.z, 0.0, -0.22); put(menu.at(t, { open: 0.30, leaf }), C.x, C.y, C.z, 0.05, 0.12); put(film, -1.75, topY, -1.0, 0.45).visible = false; const e = Math.sin(leaf * PI);
    meher.at(t, { ...M, x: 0.02, yaw: 0, face: [['happy', 0.5], ['proud', 0.45]], say: true, look: V(0.2, 1.5, 0.4), lookK: 0.35, pose: 'tall', hands: { L: { ...grab(C.clone().add(V(0.205, -0.04, 0)), [-0.35, 0.55, 0.6], [-0.7, 0, -0.6], { r: 0.004 }), g: 0.5, i: 0.4 }, R: { to: C.clone().add(V(lerp(-0.20, 0.16, e), 0.02 + 0.06 * e, 0.02 + 0.13 * e)), f: V(0.5, 0.35, 0.5), n: V(0.5, -0.2, -0.7), g: 0.6, i: 0.25, t: 0.5 } } });
    kabir.at(t, { x: -0.60, z: -0.42, yaw: lerp(2.0, 0.42, sh), pose: 'stand', face: ['shock', 'stern', sh], look: V(0.5, 1.7, 2.2), lookK: 0.6 * sh, add: { lean: 0.08 }, hands: { R: { face: [0.0, 0.135 - 0.01 * Math.sin(age * 8), 0.335], f: V(0.05, 1, 0), n: V(-0.75, 0, -0.7), g: 0.95, i: 0.0, t: 0.7, k: sh } } }); soft(kabir, { k: 0.8 }); soft(meher, { k: 0.8 }); K.cam(t, [lerp(0.20, 0.28, k), 1.60, 2.36 - 0.10 * k], [-0.34, 1.50, -1.2], { fov: 45, focus: meher.head() }); return { counter: { k: 1 } };
  });
  // 13  the cap comes off
  K.shot(T('m3'), T('k2'), (t, k, age) => {
    const off = smooth(clamp((age - 0.10) / 0.42)), held = age > 0.10; night(t, { nocap: held }); const chin = smooth(clamp((age - 0.45) / 0.3)); const H = (q) => ({ R: { ...grab(q, [0.3, 0.2, 0.9], [0.95, -0.1, -0.1], { r: 0.0, along: 0.0 }), g: 0.75, i: 0.6, stretch: 1.15 } }), base = { ...M, yaw: 0.10, pose: 'tall', add: { headX: -0.12 * chin, headZ: 0.05 * chin }, face: [['worry', (1 - chin) * 0.7], ['stern', chin * 0.35], ['proud', chin * 0.6]], say: true, look: V(-0.30, 1.86, -0.3), lookK: 0.4, arms: { L: 'down', R: 'down' } };
    meher.at(t, base); const a = meher.onFace(-0.30, 0.44, 0.18), b = V(-0.80, 1.13, -1.44), q = a.clone().lerp(b, off).add(V(-0.10 * Math.sin(off * PI), 0.05 * Math.sin(off * PI), 0.06 * Math.sin(off * PI))); meher.at(t, { ...base, hands: H(q) }); if (held) { put(capG, 0, 0, 0, 0.1 + off * 0.35, lerp(0, 0.25, off), lerp(0, 0.35, off)); const e = capG.localToWorld(V(-0.33, 0.42, 0.10)); capG.position.add(q).sub(e); }
    put(film, -1.10, topY, -1.12, 0.45); soft(meher, { k: 1 }); K.cam(t, [-0.12, 1.66, -0.12 - 0.12 * smooth(k)], [-0.52, 1.56, -1.75], { fov: 41, focus: meher.head() }); return { counter: { k: 1 } };
  });
  // 14  he does not ask, he shows
  const BAT = W('k2', 'Batman') - 0.05, seen = A('k2', 0.03), CUP = V(-0.26, COUNTER, -0.98), atCounter = (t, o = {}) => kabir.at(t, { ...G, yaw: PI, pose: 'stand', add: { lean: 0.16 }, look: V(-0.52, 1.80, -1.84), lookK: 0.5, arms: { L: 'down', R: 'down' }, ...o });
  K.shot(T('k2'), BAT, (t, k, age) => { night(t, { nocap: true }); const sm = smooth(clamp((age - 0.2) / 0.5)); meher.at(t, { ...M, x: -0.95, z: -1.80, yaw: 0.40, pose: 'tall', look: V(-0.42, 1.85, -0.42), lookK: 0.6, face: 'stern' }); put(cup, CUP.x, topY, CUP.z, 0); atCounter(t, { x: -0.46, z: -0.46, add: { lean: 0.10 }, say: true, face: [['shy', 0.35], ['smug', 0.45 * sm], ['tender', 0.35 * sm]], hands: { R: { ...grab(CUP.clone().add(V(0, 0.06, 0)), [-0.6, 0, -0.75], [-0.75, 0, 0.6], { r: 0.036 }), g: 0.4, i: 0.35, t: 0.4 } } }); soft(kabir, { k: 1 }); K.cam(t, [-0.52, 1.31, -2.44], [-0.45, 1.53, -0.3], { fov: 41, focus: kabir.head() }); return { counter: { k: 1 } }; });
  K.shot(BAT, seen, (t, k, age) => { night(t, { nocap: true }); const r = smooth(clamp((age - 0.04) / 0.38)), free = smooth(clamp((age - 0.46) / 0.26)); put(cup, CUP.x, topY, CUP.z, lerp(0.9, PI - 0.10, r)); atCounter(t, { say: true, face: [['smug', 0.45], ['tender', 0.4]], look: V(-0.5, 1.7, -1.84), hands: { R: { ...grab(CUP.clone().add(V(0.10 * free, 0.105 + 0.10 * free, 0.13 * free)), [lerp(0.4, -0.55, r), -0.55, -0.5], [-0.3, -0.75, -0.1], { r: 0.012 }), g: 0.35, i: 0.30, t: 0.35 } } }); soft(kabir, { k: 0.7 }); K.cam(t, [-0.24, topY + 0.32 - 0.02 * k, -1.62 + 0.03 * k], [-0.26, topY + 0.045, -0.95], { fov: 40, focus: CUP.clone().add(V(0, 0.06, -0.04)), hand: 0.006 }); return { counter: { k: 1 } }; });
  // 15  "Nahi.", and something round on the register
  const LOVE = T('n5') + 0.04, MOP = W('n5', 'He took') - 0.24, SLEPT = W('n5', 'She slept') + 0.75;
  K.shot(seen, LOVE, (t, k, age) => { night(t, { nocap: true }); const s = smooth(clamp((age - 0.22) / 0.45)); put(film, -1.10, topY, -1.12, 0.45); meher.at(t, { ...M, yaw: 0.06, pose: 'tall', say: true, face: [['proud', 0.35 * (1 - s)], ['shy', 0.25 * s], ['smug', 0.55 * s], ['tender', 0.35 * s]], look: V(-0.42, lerp(1.10, 1.84, s), lerp(-1.1, -0.4, s)), lookK: 0.45, arms: { L: 'desk', R: 'desk' } }); soft(meher, { k: 1.1 }); K.cam(t, [-0.36, 1.68, -0.16 - 0.12 * smooth(k)], [-0.51, 1.66, -1.75], { fov: 36, focus: meher.head() }); return { counter: { k: 1 - smooth(clamp((age - 0.7) / 0.4)) } }; });
  const onTop = (t, i, x, z, ry, o = {}) => put(ringed[i].at(t, { open: 0, alive: 0.25, ...o }), x, topY, z, ry);
  K.shot(LOVE, MOP, (t, k, age) => {
    night(t, { nocap: true }); const X = -0.46, Z = -1.22, lift = smooth(clamp((age - 0.80) / 0.55)), done = lift > 0.02; onTop(t, done ? 1 : 0, X, Z, PI / 2); const c = ringed[done ? 1 : 0].onCover(0.40, 0.80, 0.012), p = c.clone().add(V(0.03 * lift, 0.11 * lift, 0.13 * lift)), go = smooth(clamp((age - 0.62) / 0.4)); put(cup, p.x, p.y, p.z, PI / 2 - 0.25);
    meher.at(t, { ...M, x: 0.02, yaw: 0, z: -1.70, pose: 'tall', add: { lean: 0.22 }, face: 'tender', look: c, hands: { R: { to: c.clone().add(V(-0.052 - go * 0.05, 0.050, -0.012 - go * 0.05)), f: V(0.75, -0.25, 0.60), n: V(0.55, -0.35, -0.7), g: 0.45, i: 0.12, t: 0.3, stretch: 1.2 } } });
    atCounter(t, { x: -0.42, z: -0.66, add: { lean: 0.34 }, face: 'tender', look: c, hands: { L: { ...grab(p.clone().add(V(0, 0.062, 0)), [0.45, 0, -0.9], [0.9, 0, 0.45], { r: 0.036 }), g: 0.42, i: 0.36, t: 0.4 } } }); K.lamp(2, V(-0.9, 1.75, -0.5), 1.2, '#ffc27a', 2.5); K.cam(t, [c.x + 0.62, topY + 0.52 - 0.03 * k, c.z + 0.16], [c.x - 0.02, topY + 0.13, c.z + 0.02], { fov: 42, focus: c, hand: 0.005 }); return { counter: { k: 0 }, bloom: 1.12 };
  });
  // 16  nine whole minutes: she does not move, he does
  const sleep = (t, o = {}) => { onTop(t, 1, -0.62, -1.22, 0.04, { alive: 0.5 }); nap(meher, t, { ...M, x: -0.50, z: -1.76, yaw: 0, seat: 0.79, desk: topY + 0.145, side: 1, face: ['asleep', 'happy', 0.22], shut: 1, shadow: false, ...o }); };
  const scrub = (p, t, { x, z, yaw, s, ...o }) => { const f = V(Math.sin(yaw), 0, Math.cos(yaw)), l = V(Math.cos(yaw), 0, -Math.sin(yaw)), foot = V(x, 0, z).addScaledVector(f, 0.62 + 0.10 * Math.cos(s)).addScaledVector(l, 0.24 * Math.sin(s)), top = V(x, 1.40, z).addScaledVector(f, 0.24).addScaledVector(l, -0.10); along(broom, foot, top); const at = (y) => broom.localToWorld(V(0, y, 0)); p.at(t, { x, z, yaw, pose: { base: 'slouch', lean: 0.12 }, add: { twist: 0.14 * Math.sin(s) }, hands: { R: { ...grab(at(1.24), [f.x * 0.4 + l.x * 0.8, 0, f.z * 0.4 + l.z * 0.8], [f.x, -0.1, f.z], { r: 0.014 }), g: 1, i: 1, t: 0.8 }, L: { ...grab(at(0.99), [f.x * 0.4 - l.x * 0.8, 0.1, f.z * 0.4 - l.z * 0.8], [f.x, 0.1, f.z], { r: 0.014 }), g: 1, i: 1, t: 0.8, stretch: 1.22 } }, ...o }); };
  K.shot(MOP, SLEPT, (t, k, age) => {
    const u = clamp(age / (SLEPT - MOP)), m = Math.min(9, Math.floor(u * 10.2)); night(t, { nocap: true, clock: `4:${31 + m}:00` }); sleep(t); put(till.show(`4:${31 + m}`), -0.06, topY, -1.12, 0.05); const S = [[0.24, -0.05, 0.6], [0.52, 0.05, 0.1], [0.72, 0.30, -0.5], [0.52, 0.62, -0.1], [0.30, 0.50, -0.6]], q = u * (S.length - 1), i = Math.min(S.length - 2, Math.floor(q)), f = smooth(clamp((q - i) * 1.6)), a = S[i], b = S[i + 1];
    scrub(kabir, t, { x: lerp(a[0], b[0], f), z: lerp(a[1], b[1], f), yaw: lerp(a[2], b[2], f), s: age * 11, look: V(0.2, 1.1, 2.4).lerp(V(-0.62, 1.5, -1.4), smooth(clamp((u - 0.55) / 0.2))), lookK: 0.55, face: 'tender', walk: q * 0.7, gaitK: 0.35 }); soft(meher, { k: 0.7 }); K.lamp(3, V(0.40, 0.95, 1.55), 1.7, '#ffd0a0', 2.4); K.cam(t, [0.50, 1.70, 3.30], [-0.08, 1.16, -0.9], { fov: 50, focus: 3.7, hand: 0.0 }); return { counter: { k: 0 } };
  });
  // 17  two fingers, one elbow
  K.shot(SLEPT, T('n6'), (t, k, age) => {
    night(t, { nocap: true, clock: '4:40:00' }); const up = smooth(clamp((age - 0.95) / 0.32)) - smooth(clamp((age - 2.00) / 0.35)), wipe = clamp((age - 1.22) / 0.75); const sy = (topY + 0.145) / meher.size; sleep(t, { hands: { R: { me: [-0.10, sy + 0.04, 0.50], f: [0.8, 0, 0.6], n: [0, -1, 0], p: [-1, lerp(-0.3, 0.9, up), 0], g: 0.3 } } }); const e = meher.part('foreR'), el = V(e.x, e.y - 0.045, e.z), look = meher.head();
    const wipeAt = V(el.x - 0.09 + 0.07 * Math.sin(wipe * PI * 3), topY + 0.012, el.z + 0.14 + 0.03 * Math.cos(wipe * PI * 3)); put(cloth, wipeAt.x, wipeAt.y, wipeAt.z, wipe * 0.6);
    kabir.at(t, { x: -1.55, z: -1.60, yaw: PI / 2 - 0.90, pose: 'stand', add: { lean: 0.32, curve: 0.14 }, face: [['tender', 0.95], ['shy', 0.15]], look, lookK: 0.42, idle: 0.4, hands: { L: { stretch: 1.15, to: el.clone().add(V(-0.03, -0.025, -0.01)), f: V(0.92, 0.10, 0.25), n: V(0, 1, 0.1), g: 0.95, i: 0.15, t: 0.2, p: V(-0.2, -1, -0.6) }, R: { ...grab(wipeAt.clone().add(V(-0.02, 0.02, 0)), [0.95, -0.1, -0.1], [0, -1, 0], { r: 0.0 }), g: 0.3, i: 0.25, t: 0.2, stretch: 1.32 } } });
    K.lamp(0, V(-1.15, 1.95, -0.85), 1.2, '#ffb765', 4.5); soft(meher, { k: 0.4, rimColor: '#ffc27a' }); soft(kabir, { k: 0.4, rimColor: '#ffc27a' }); K.cam(t, [-1.05, 1.48, 0.80 - 0.14 * smooth(k)], [-1.05, 1.42, -1.5], { fov: 42, focus: meher.head(), hand: 0.006 }); return { counter: { k: 0 }, vig: 0.42 };
  });
  // 18  4:49
  const OPEN = W('n6', 'the door') - 0.05, dawn = (t, o = {}) => night(t, { nocap: true, dawn: 0.75, clock: '4:49:00', ...o });
  K.shot(T('n6'), OPEN, (t, k, age) => { night(t, { nocap: true, dawn: 0.6, clock: '4:49:00' }); sleep(t); const s = age < 0.32 ? '4:48:59' : '4:49:00'; put(till.show(s), -0.34, topY, -1.02, -0.05); soft(meher, { k: 0.7 }); K.cam(t, [-0.51, 1.52, 0.80 - 0.06 * k], [-0.51, 1.42, -1.3], { fov: 45, focus: till.root.position.clone().add(V(0, 0.44, 0)), hand: 0.004 }); return { counter: { k: 0 } }; });
  const zero = (age) => (Math.floor(age * 7) % 5 ? { meher: 0, kabir: 0 } : {}); // what this night can cost both of them
  const hugBundle = (t, b = 0) => { const h = meher.head(); put(bundle, h.x + 0.20 + b, h.y - 0.33, h.z, PI / 2); };
  const HIDE = { x: -0.72, y: -0.17, z: -1.80 }, below = (t, o = {}) => meher.at(t, { ...HIDE, yaw: PI / 2, pose: { base: 'sit', hipL: 2.05, hipR: 2.0, kneeL: 2.35, kneeR: 2.3, lean: 0.30, curve: 0.20, splay: 0.06 }, seat: 0.0, face: 'fear', shut: 0, shadow: false, arms: { L: 'hug', R: 'hug' }, ...o });
  K.shot(OPEN, T('p1'), (t, k, age) => {
    const o = smooth(clamp(age / 0.40)), s = smooth(clamp((age - 0.42) / 0.40)), go = Math.max(0, age - 0.25) * 0.75; dawn(t, { door: o }); onTop(t, 1, -0.62, -1.22, 0.04); put(till.show('4:49:0' + Math.min(9, Math.floor(age + 1))), 0.42, topY, -1.12, 0.05); sir.at(t, { x: 1.40 - go * 0.25, z: 4.15 - go, yaw: PI + 0.25, walk: go, pose: 'stand', face: 'stern', look: V(-0.2, 1.6, -1.8), lookK: 0.4 });
    if (s < 0.02) sleep(t); else meher.at(t, { x: lerp(-0.50, HIDE.x, s), y: lerp(0, HIDE.y, s), z: lerp(-1.76, HIDE.z, s), yaw: lerp(0, PI / 2, s), pose: [{ base: 'desk', lean: 0.50, curve: 0.26, headX: -0.40, headZ: 1.0 }, { base: 'sit', hipL: 2.05, hipR: 2.0, kneeL: 2.35, kneeR: 2.3, lean: 0.30, curve: 0.20 }, s], seat: lerp(0.79, 0, s), face: 'asleep', shut: 1, shadow: false });
    soft(sir, { k: 0.9 }); K.lamp(3, V(1.5, 1.9, 4.9), 2.2 * o, '#bcd2ff', 4.5); K.cam(t, [-0.66, 2.22, -2.86], [-0.24, 1.22, 0.10], { fov: 58, focus: sir.head() }); return { counter: { k: 0 } };
  });
  // 19  his watch is right, the cafe is wrong
  const S0 = { x: -0.72, z: -0.62, yaw: PI }, COINS = Math.min(A('p1', -0.55), W('p1', 'chammach')), stand = (t, o = {}) => helper.at(t, { x: 0.02, z: -1.86, yaw: 0, pose: 'stand', look: sir, lookK: 0.5, face: 'fear', ...o });
  K.shot(T('p1'), COINS, (t, k, age) => {
    dawn(t); const press = beat(t, T('p1') + 1.10, 0.10) - beat(t, T('p1') + 1.30, 0.12), fix = t > T('p1') + 1.18, turn = smooth(clamp((age - 0.62) / 0.25)); put(till.show(fix ? '4:49:07' : '4:49:03'), -0.80, topY, -1.10, 0.12); const B = till.button(), w = V(-1.10, 1.42, -1.00);
    sir.at(t, { ...S0, x: -1.02, pose: 'stand', say: true, face: ['stern', 'proud', fix ? 0.4 : 0], look: w.clone().lerp(till.root.position.clone().add(V(0, 0.44, 0)), turn), lookK: 0.55, hands: { L: { to: V(-1.02, 1.40, -1.02), f: V(0.85, 0.15, -0.2), n: V(0, -0.9, 0.35), g: 0.8, i: 0.7, t: 0.5, k: 1 - turn * 0.5 }, R: { to: B.clone().add(V(0.01, lerp(0.07, 0.012, press) + (1 - turn) * 0.1, 0.0)), f: V(-0.35, -0.55, -0.75), n: V(0, -0.8, 0.5), g: 0.95, i: 0.05, t: 0.6, k: turn } } });
    soft(sir, { k: 1 }); K.cam(t, [-0.98, 1.66, -2.36 + 0.05 * k], [-0.96, 1.56, -0.6], { fov: 54, focus: sir.head() }); return { counter: { k: 0 } };
  });
  // 20  ten rupees too many, and who is under them
  const TILT = W('n7', 'work at') - 0.25, LOSE = W('n7', 'lose your') - 0.10, CO = V(-0.42, COUNTER, -1.16);
  const paid = (t) => coins.forEach((c, i) => { const a = COINS + 0.38 + i * 0.52, d = clamp((t - a) / 0.16), s = clamp((t - a - 0.16) / 0.35); if (d <= 0) return; put(c, CO.x + 0.065 * i, topY + (1 - d) * 0.10 + 0.012 * Math.abs(Math.sin(s * PI * 3)) * (1 - s), CO.z + 0.02 * i, PI + 0.3 * i, 0.5 * (1 - s) * Math.sin(s * 22)); });
  K.shot(COINS, LOSE, (t, k, age) => {
    dawn(t); paid(t); put(price, CO.x - 0.16, topY, CO.z - 0.02, PI - 0.5); onTop(t, 1, -1.10, -1.18, 0.1); const q = smooth(clamp((t - TILT) / 0.75)), cur = age < 0.9 ? 0 : 1, ha = COINS + 0.38 + cur * 0.52, away = smooth(clamp((t - ha - 0.18) / 0.3)); const target = CO.clone().add(V(0.065 * cur, 0.045 + 0.09 * away + 0.10 * (1 - smooth(clamp((t - ha + 0.30) / 0.28))), 0.03 + 0.10 * away + 0.02 * cur));
    sir.at(t, { ...S0, pose: 'stand', add: { lean: 0.22 }, say: true, face: 'stern', look: CO, lookK: 0.4, hands: { R: { to: target, f: V(-0.15, -0.55, -0.8), n: V(-0.1, -0.75, 0.6), g: 0.6, i: 0.45, t: 0.55, stretch: 1.2 } } }); below(t, { face: ['asleep', 'shock', smooth(clamp((t - TILT - 0.25) / 0.15))], shut: t < TILT + 0.25 ? 1 : 0, look: V(-0.2, 1.4, -1.6), lookK: 0.45 }); hugBundle(t);
    soft(meher, { k: 0.9 * q }); K.move(q, { from: [0.34, 1.62, -1.98], look: [CO.x - 0.02, topY + 0.035, CO.z], fov: 28, focus: CO }, { from: [1.02, 0.96, -1.98], look: [HIDE.x, 0.70, -1.74], fov: 42, focus: meher.head() }); return { counter: { k: q, ...zero(age) } };
  });
  K.shot(LOSE, T('p2'), (t, k, age) => {
    dawn(t); const b = Math.max(0, Math.sin(age * 8.5)) * 0.004; below(t, { face: ['shock', 'fear', smooth(clamp(age / 0.6))], look: V(-0.15, 1.75 - 0.5 * smooth(clamp((age - 0.8) / 0.4)), -1.3), lookK: 0.35, shut: 0, add: { curve: b * 3 } }); hugBundle(t, b); const HB = { L: { to: bundle.localToWorld(V(-0.13, -0.02, 0.08)), f: V(0.75, 0.15, 0.45), n: V(-0.4, 0, 0.9), g: 0.3, i: 0.25, t: 0.2 }, R: { to: bundle.localToWorld(V(0.13, 0.03, 0.08)), f: V(0.75, 0.15, -0.45), n: V(-0.4, 0, -0.9), g: 0.3, i: 0.25, t: 0.2 } }; below(t, { face: ['shock', 'fear', smooth(clamp(age / 0.6))], look: V(-0.15, 1.75 - 0.5 * smooth(clamp((age - 0.8) / 0.4)), -1.3), lookK: 0.35, shut: 0, add: { curve: b * 3 }, hands: HB });
    soft(meher, { k: 1 }); K.lamp(3, V(0.1, 1.0, -2.1), 0.8, '#ffd0a0', 1.8); K.cam(t, [0.74 - 0.06 * k, 0.88, -1.98], [HIDE.x + 0.12, 0.60, -1.80], { fov: 48, focus: meher.head() }); return { counter: { k: 1, ...zero(age) } };
  });
  // 21  the mop, the cup, the boy
  const NEED = T('p2') + 1.52; const mopIn = (t, o = {}) => { const top = V(0.24, 1.44, -1.70), foot = V(0.34, 0, -1.92); along(broom, foot, top); stand(t, { x: -0.06, hands: { L: { ...grab(broom.localToWorld(V(0, 1.18, 0)), [-0.7, 0, 0.6], [-0.6, 0, -0.75], { r: 0.014 }), g: 1, i: 1, t: 0.8 } }, ...o }); };
  K.shot(T('p2'), NEED, (t, k, age) => { dawn(t); his.show(false); const A0 = V(-0.02, topY + 0.06, -1.34), l = age < 0.62 ? V(0.24, 1.35, -1.7) : age < 1.12 ? A0 : V(-0.06, 1.85, -1.86); sir.at(t, { ...S0, z: -0.44, yaw: PI - 0.25, pose: 'stand', say: true, face: 'stern', look: l, lookK: 0.6 }); paid(t); put(cup, A0.x, topY, A0.z, 0.1); mopIn(t, { face: ['fear', 'shock', 0.35], shut: 0, look: V(-0.5, 1.9, -0.4), lookK: 0.5 }); soft(helper, { k: 1 }); K.cam(t, [-0.27, 1.76, 0.50 - 0.18 * smooth(k)], [-0.11, 1.26, -1.7], { fov: 52, focus: helper.head() }); return { counter: { k: 1 } }; });
  K.shot(NEED, T('k3'), (t, k, age) => {
    dawn(t); his.show(false); const r = smooth(clamp((age - 0.08) / 0.30)), pull = smooth(clamp((age - 0.55) / 0.45)); below(t, { face: ['fear', 'hope', pull], look: V(-0.30, 1.6, -1.8), lookK: 0.5 }); const h = meher.head(), at = V(h.x + 0.22 + pull * 0.13, h.y - 0.34 + pull * 0.09, h.z + 0.05 * pull); put(bundle, at.x, at.y, at.z, PI / 2 + pull * 0.2);
    stand(t, { x: 0.36, y: -0.24, z: -1.64, add: { lean: 0.62, curve: 0.2 }, look: sir, arms: { L: 'down' }, hands: { R: { ...grab(at.clone().add(V(0.12, 0.10, 0)), [-0.75, -0.65, 0], [-0.4, -0.3, 0.6], { r: 0.02 }), g: lerp(0.15, 0.8, clamp((age - 0.36) / 0.14)), i: lerp(0.1, 0.7, clamp((age - 0.36) / 0.14)), t: 0.4, k: r, stretch: 1.35 } } }); below(t, { face: ['fear', 'hope', pull], look: V(-0.10, 1.5, -1.8), lookK: 0.5, hands: { L: { to: at.clone().add(V(-0.02, -0.03, -0.12)), f: V(0.6, 0.1, 0.5), n: V(0.4, 0, 1), g: 0.2, i: 0.15, t: 0.2, k: 1 - pull * 0.4 }, R: { to: at.clone().add(V(-0.02, -0.03, 0.12)), f: V(0.6, 0.1, -0.5), n: V(0.4, 0, -1), g: 0.2, i: 0.15, t: 0.2, k: 1 - pull * 0.4 } } });
    soft(meher, { k: 1 }); K.lamp(3, V(0.1, 1.0, -2.1), 0.8, '#ffd0a0', 1.8); K.cam(t, [0.66, 0.94, -2.36], [-0.50, 0.70, -1.66], { fov: 50, focus: meher.head() }); return { counter: { k: 1 } };
  });
  // 22  above the counter, below the counter
  K.shot(T('k3'), 999, (t, _k, age) => {
    dawn(t); his.show(true); hers.show(false); const e = A('k3'), k = smooth(clamp(age / 4.2)), tie = smooth(clamp(age / 0.22)) - smooth(clamp((age - 0.55) / 0.35)), give = smooth(clamp((t - e - 0.25) / 0.8)), hope = smooth(clamp((t - e - 0.75) / 0.9)), H = { x: -0.26, z: -1.60, yaw: 1.05 }, at = (x, y, z) => V(H.x + x * Math.cos(H.yaw) + z * Math.sin(H.yaw), y, H.z - x * Math.sin(H.yaw) + z * Math.cos(H.yaw)), still = t > e + 0.4 ? 0 : undefined; paid(t); put(cup, -0.16, topY, -1.10, PI / 2 + 0.5);
    sir.at(t, { x: -0.14, z: -0.63, yaw: PI + 0.12, pose: 'stand', add: { lean: 0.30 }, face: ['stern', 'think', smooth(clamp((t - e) / 0.6)) * 0.6], look: V(-0.2, 1.80, -1.6), lookK: 0.7, shut: 0 });
    helper.at(t, { ...H, pose: 'stand', say: true, face: [['fear', 0.30 * (1 - give)], ['proud', 0.55], ['tender', 0.25 * give]], look: V(-0.10, 1.90, -0.9), lookK: 0.30, shut: still, idle: 0.5, hands: { R: { me: [-0.12, 1.02, -0.30], f: [0.8, 0, -0.2], n: [0, 0, 1], g: 0.9, i: 0.8, t: 0.6, k: tie }, L: { to: at(0.10, 1.02, -0.30).lerp(V(-0.14, 0.71, -1.82), give), f: V(lerp(-0.6, -0.25, give), lerp(0, -0.90, give), lerp(-0.15, -0.35, give)), n: V(lerp(0.3, -0.55, give), lerp(0, -0.05, give), lerp(0.8, -0.80, give)), g: lerp(0.9, 0.08, give), i: lerp(0.8, 0.02, give), t: lerp(0.6, 0.05, give), k: Math.max(tie, give), stretch: 1.1 } } });
    const b = at(0, 1.04, -0.25); if (tie > 0.05) cords.at([[b, helper.palm('L')], [b, helper.palm('R')]]); below(t, { x: -0.74, y: -0.21, z: -2.15, yaw: PI / 2 - 0.16, face: [['shock', 0.35 * (1 - give)], ['hope', 0.45], ['tender', 0.55 * give]], look: helper.head().add(V(0.25, 0, -0.1)), lookK: 0.66, shut: still, idle: 0.5, hands: { R: { to: V(-0.25, lerp(0.36, 0.545, hope), -1.90), f: V(0.50, 0.70, 0.40), n: V(0.40, -0.35, 0.85), g: 0.25, i: 0.05, t: 0.2, k: hope, stretch: 1.15 } } });
    soft(helper, { k: 0.9 }); soft(meher, { k: 0.9, rimColor: '#ffc27a' }); K.lamp(3, V(0.4, 0.9, -2.2), 0.8, '#ffc88a', 2.4); K.cam(t, [2.32 - 0.10 * k, 1.16, -2.24], [-0.20, 1.17, -1.60], { fov: 61 - 2 * k, focus: helper.head(), hand: 0.006 }); return { counter: { k: 1 - smooth(clamp((t - e) / 0.5)) } };
  });
  return K.done();
}
