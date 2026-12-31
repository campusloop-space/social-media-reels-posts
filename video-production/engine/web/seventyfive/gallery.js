// The gallery of the kit: engine/stills.sh zz-sf-kit 0.5,1.5,... shows one page per second. Pages build only what they show.
import { series, cast, student, FACES, classSize } from './kit.js';
import { LOOKS } from './cast.js';
import { classroom } from './places/classroom.js';
import { gate } from './places/gate.js';
import { hostelRoom } from './places/hostelroom.js';
import { register } from './register.js';
import { corridor, washroom, flicker } from './places/corridor.js';
import { cafe } from './places/cafe.js';
import { road } from './places/road.js';
import { umbrella, phone, callScreen } from './props.js';
import { paperCup, apron, owlCap, mop, catOnChair, card, evidenceBag, brochure } from './things.js';
import { nap, hugRegister, underUmbrella, lookAtEachOther, almostTouch, wires, phoneAtEar } from './acting.js';

export async function build(ctx) {
  const K = await series(ctx, { hour: 10, measure: true }), kept = new Map(), get = (key, f) => { if (!kept.has(key)) kept.set(key, f()); return kept.get(key); }, who = (n) => get(n, () => cast(K, n)), kid = (i, o = {}) => get('s' + i, () => student(K, i, o)), names = Object.keys(LOOKS), faces = Object.keys(FACES); let page = 0; const add = (fn) => { K.shot(page, page + 1, fn); page++; }, off = { counter: { k: 0 } };
  const day = () => { K.sky({ hour: 10, light: [2.5, 5, 6], clouds: 0.3 }); K.fog({ density: 0.004 }); };
  const row = (list, fc) => add((t) => { day(); list.map(who).forEach((p, i) => p.at(t, { x: (i - (list.length - 1) / 2) * 0.98, yaw: 0.35 - 0.2 * i, face: fc[i % fc.length] })); K.focus([0, 1, 0], 4); K.cam(t, [0, 1.45, 11.2], [0, 1.08, 0], { fov: 34 }); return off; });
  row(names.slice(0, 4), ['happy', 'neutral', 'stern', 'smug']); row(names.slice(4), ['happy', 'deadpan', 'tender', 'angry']); // 0, 1
  for (const n of ['meher', 'kabir']) for (const s of [0, 12]) add((t) => { day(); for (let i = 0; i < 12; i++) if (faces[i + s]) get(n + i, () => cast(K, n)).at(t, { x: ((i % 3) - 1) * 0.78, y: (1.5 - Math.floor(i / 3)) * 0.92, yaw: (1 - (i % 3)) * 0.22, face: faces[i + s], shadow: false, shut: 0 }); K.focus([0, 1.8, 0], 4); K.cam(t, [0, 1.82, 9], [0, 1.80, 0], { fov: 24, hand: 0 }); return off; }); // 2..5
  for (const n of names) add((t) => { day(); const p = who(n).at(t, { yaw: 0.5, face: 'neutral', look: [0.4, 1.8, 4] }), h = p.head(); K.focus(h, 1.5); K.cam(t, [0.1, h.y + 0.04, 2.6], [0, h.y - 0.28, 0], { fov: 38, hand: 0 }); return off; }); // 6..13
  for (const s of [0, 9]) add((t) => { day(); for (let i = 0; i < 9; i++) kid(s + i, { lite: true }).at(t, { x: ((i % 3) - 1) * 0.95, z: -Math.floor(i / 3) * 0.6, y: Math.floor(i / 3) * 0.95, yaw: 0.2 * (1 - (i % 3)), face: faces[(i * 5 + s) % faces.length], shadow: false }); K.focus([0, 1.5, 0], 4); K.cam(t, [0, 2.0, 10], [0, 2.0, 0], { fov: 27, hand: 0 }); return off; }); // 14, 15
  const room = () => get('room', () => classroom(K)), seated = (t, list) => list.forEach(([i, r, x, pose, face]) => { const s = room().seat(r, x); kid(i, { lite: true }).at(t, { ...s, pose, face }); });
  const CROWD = [[0, 0, -3.0, 'desk', 'neutral'], [1, 0, -2.1, 'bored', 'sleepy'], [2, 1, -3.0, 'desk', 'think'], [3, 1, 0.4, 'desk', 'happy'], [4, 1, -0.4, 'straight', 'neutral'], [6, 0, 2.1, 'desk', 'worry'], [7, 0, 3.0, 'bored', 'deadpan'], [8, 2, 2.2, 'desk', 'neutral'], [9, 2, -2.1, 'asleep', 'asleep'], [10, 2, 0.4, 'desk', 'neutral'], [11, 3, 3.0, 'bored', 'sleepy'], [12, 3, -0.4, 'desk', 'neutral']];
  add((t) => { room().at(t, { bags: true }); seated(t, CROWD); const s = room().spots.sir; who('sir').at(t, { ...s, pose: 'desk', face: 'stern' }); K.cam(t, [1.6, 1.9, 5.6], [0.0, 1.3, -5], { fov: 52 }); return {}; }); // 16
  add((t) => { room().at(t, {}); seated(t, CROWD); who('meher').at(t, { ...room().seat(0, 0.4), pose: 'straight', face: 'neutral' }); who('kabir').at(t, { ...room().seat(2, -3.0), pose: 'desk', face: 'worry' }); K.cam(t, [-0.2, 1.75, -3.2], [-0.8, 1.0, 3], { fov: 54 }); return {}; }); // 17
  const yard = () => get('gate', () => gate(K)), den = () => get('den', () => hostelRoom(K)), reg = (m) => get('reg' + m, () => register(K, { marks: m }));
  add((t) => { const g = yard(); g.at(t, {}); const w = g.spots; who('kabir').at(t, { x: 0.6, z: 2.0, yaw: Math.PI, pose: 'stand', look: w.meherWindow }); g.cam(t, 'wide'); return {}; }); // 18
  add((t) => { const g = yard(); g.at(t, { mood: 'night', clock: '1:00:00' }); who('guard').at(t, { x: 1.2, z: 1.6, yaw: 0.1, arms: { L: 'stop' }, face: 'stern' }); g.cam(t, 'front'); return {}; }); // 19
  add((t) => { den().at(t, {}); who('meher').at(t, { x: -1.62, y: 0.40, z: 0.05, yaw: Math.PI, pose: 'prone', face: 'asleep' }); den().cam(t, 'top'); return {}; }); // 20
  add((t) => { day(); reg(1).at(t, { open: 0 }).root.position.set(-0.3, 1, 0); reg(4).at(t, { open: 1, turn: 0.4, write: { now: { 49: ['P', 0.7] } } }).root.position.set(0.3, 0.15, 0.6); K.focus([0, 1, 0], 1.5); K.cam(t, [0, 2.6, 1.5], [0, 0.6, 0.25], { fov: 46, hand: 0 }); return off; }); // 21
  // 22 .. 25 acting
  const at = (o, x, y, z, ry = 0, rx = 0) => { const r = o.root || o; r.visible = true; r.position.set(x, y, z); r.rotation.set(rx, ry, 0, 'YXZ'); return o; };
  add((t) => { day(); hugRegister(who('kabir'), reg(1), t, { x: -0.45, yaw: 0.25, face: 'tender' }); phoneAtEar(who('tanvi'), get('ph', () => phone(K, { draw: callScreen('MAA') })), t, { x: 0.50, yaw: -0.2, face: 'effort', arms: { L: 'hip' } }); K.focus([0, 1, 0], 3); K.cam(t, [0, 1.5, 4.6], [0, 1.12, 0], { fov: 32, hand: 0 }); return off; });
  add((t) => { const r = get('road', () => road(K)); r.at(t, { water: 0.42 }); underUmbrella(who('kabir'), who('meher'), get('umb', () => umbrella(K)), t, { walk: 0.5, tilt: 0.16, a: { face: 'happy' }, b: { face: 'shy' } }); at(get('cat', () => catOnChair(K)), 1.6, 0.42, -1.6, -0.5).bob(t); r.cam(t, 'walk'); return {}; });
  add((t) => { const c = room(), s0 = { x: -0.42, z: c.seat(1, 0).z, yaw: Math.PI, seat: 0.42, pose: 'desk', face: 'shy' }, s1 = { ...s0, x: 0.42, face: 'tender' }; c.at(t, { mood: 'rain' }); almostTouch(who('kabir'), who('meher'), t, { point: K.V(0, 0.80, c.seat(1, 0).z - 0.52), sideA: 'R', sideB: 'L', a: { ...s0 }, b: { ...s1 } }); get('wires', () => wires(K)).at(who('kabir'), 'R', who('meher'), 'L', K.V(0, 0.84, c.seat(1, 0).z - 0.42)); K.cam(t, [0.0, 1.45, -2.6], [0, 1.12, 0], { fov: 48 }); return {}; });
  add((t) => { const c = room(), z = c.seat(1, 0).z; c.at(t, { mood: 'rain' }); nap(who('meher'), t, { x: 0.62, z, yaw: Math.PI, seat: 0.42, side: -1, hand: 0 }); nap(who('kabir'), t, { x: -0.62, z, yaw: Math.PI, seat: 0.42, side: 1, hand: 1 }); K.cam(t, [0.1, 1.45, -2.4], [0, 1.05, 0], { fov: 48 }); return {}; });
  // 26 .. 31 the places of the episodes 2 to 4
  const hall = (kind) => get('hall' + kind, () => corridor(K, { kind })), owlCafe = () => get('cafe', () => cafe(K)), lane = () => get('road', () => road(K));
  add((t) => { hall('college').at(t, {}); who('tanvi').at(t, { z: 0.2, yaw: 0.1, face: 'grin', walk: t * 0.8 }); hall('college').cam(t, 'front'); return {}; });
  add((t) => { hall('hostel').at(t, { tube: flicker(t, 0.8), torch: { from: [0, 1.4, 1.6], to: [1.24, 1.9, -0.3] } }); who('guard').at(t, { x: 0.35, z: -0.5, yaw: -0.4, face: 'stern', arms: { L: 'read' } }); hall('hostel').cam(t, 'front'); return {}; });
  add((t) => { const w = get('wash', () => washroom(K)); w.at(t, { tube: 0.9, fog: 0.4 }); const p = { ...w.spots.person, face: 'stuck' }; who('kabir').at(t, p); get('kabir2', () => cast(K, 'kabir')).at(t, w.twin(p)); w.cam(t, 'behind'); return {}; });
  add((t) => { const c = owlCafe(); c.at(t, {}); const m = get('worker', () => { const q = cast(K, 'meher'); apron(K, q); owlCap(K, q); return q; }); m.at(t, { ...c.spots.barista, face: 'sleepy', arms: { L: 'tray', R: 'tray' } }); at(get('cup', () => paperCup(K, '49')), -0.40, 1.02, -1.02); who('kabir').at(t, { ...c.spots.guest, x: 0.95, z: -0.2, yaw: Math.PI + 0.75, face: 'shy', look: m }); c.cam(t, 'enter'); return {}; });
  add((t) => { const c = owlCafe(); c.at(t, { clock: '4:49:00', dawn: 0.6, door: 0.6 }); who('sir').at(t, { x: 0.9, z: 2.2, yaw: Math.PI + 0.35, face: 'stern' }); at(get('mop', () => mop(K)), -0.7, 0, 0.4); c.cam(t, 'behind'); return {}; });
  add((t) => { lane().at(t, { mood: 'night', neon: 1 }); who('kabir').at(t, { x: 0.35, z: -1.6, yaw: 2.4, pose: 'stand' }); lane().cam(t, 'neon'); return {}; });
  add((t) => { day(); at(get('card', () => card(K)), -0.12, 1.5, 0); at(get('bag', () => evidenceBag(K)), 0.12, 1.5, 0); at(get('bro', () => brochure(K)), 0, 1.18, 0); reg(11).at(t, {}); at(reg(11), -0.02, 0.62, 0.1, 0.05, 1.1); K.focus([0, 1.2, 0], 1.2); K.cam(t, [0, 1.25, 1.35], [0, 1.12, 0], { fov: 36, hand: 0 }); return off; }); // 32
  return K.done();
}
