// ST22. The gate asks one question before it opens. Vikram has answered a hundred of them; on the morning that counts it asks him the easiest one it has.
// The secret is the lamp: straight in shot 3, and a little further down each time we see him, until it lights only his page. Nobody points at it before n12.
import { stage, THREE, V, clamp, lerp, inv, ss, smooth, outBack, mix, poseOf } from '/aura.js';
import * as P from './props.js';

// One invalid point would spread through the bloom and turn the whole picture black.
if (!THREE.ShaderChunk.opaque_fragment.includes('isnan')) THREE.ShaderChunk.opaque_fragment += '\nif (any(isnan(gl_FragColor.rgb)) || any(isinf(gl_FragColor.rgb))) gl_FragColor.rgb = vec3(0.0);';
const PI = Math.PI, H = PI / 2, Sn = Math.sin, Cs = Math.cos;
const DAY = { top: '#5fa8e8', mid: '#a9d4f0', low: '#ffe9c0', stars: 0, fog: '#e6dcc4', fogD: 0.009, hemi: '#e6f0ff', ground: '#b87a4e', hemiK: 0.72, key: '#fff0cc', keyK: 1.85, rim: '#ffd9a0', rimK: 0.75, warm: '#ffb070', warmK: 0.4 };
const GOLD = { ...DAY, top: '#6a8fd0', mid: '#ffc98a', low: '#ffdf9a', fog: '#f0c48c', fogD: 0.014, hemi: '#ffe6c8', hemiK: 0.66, key: '#ffc070', keyK: 1.8, rim: '#ff9a5a', rimK: 1.0 };
const DUSK = { top: '#2a2468', mid: '#8a4a94', low: '#ff9a5e', stars: 0.5, fog: '#6a4a80', fogD: 0.016, hemi: '#a08ae0', ground: '#5a3040', hemiK: 0.62, key: '#c9b0ff', keyK: 0.8, rim: '#ff9a5a', rimK: 1.1, warm: '#ff8a4a', warmK: 0.8 };
const NIGHT = { top: '#0c1140', mid: '#22286e', low: '#5a4490', stars: 1, fog: '#2a2a5e', fogD: 0.018, hemi: '#7f8ae8', ground: '#4a2c3c', hemiK: 0.55, key: '#aebcff', keyK: 0.85, rim: '#7f9aff', rimK: 0.95, warm: '#ff9a4a', warmK: 0.75 };
const SUMMER = { ...NIGHT, top: '#1a1a58', mid: '#4a3a8a', low: '#c06a80', fog: '#4a3a6e', hemi: '#a08fe8', key: '#c8c0ff', warmK: 0.95 };
const FOG = { top: '#1c2850', mid: '#34436e', low: '#56608a', stars: 0, fog: '#3f4c78', fogD: 0.075, hemi: '#8496d4', ground: '#40343f', hemiK: 0.5, key: '#a4b8ff', keyK: 0.5, rim: '#a8c0ff', rimK: 0.9, warm: '#ff9a50', warmK: 0.55 };
const WARMFOG = { ...FOG, top: '#34406e', mid: '#65608a', low: '#b08a90', fog: '#6a6488', fogD: 0.05, hemi: '#b4a4d0', hemiK: 0.52, key: '#d8c0dc', warmK: 0.8 };
const SUNUP = { top: '#7a9ad4', mid: '#ffc890', low: '#ffe2a4', stars: 0, fog: '#ffcf98', fogD: 0.03, hemi: '#ffe6c8', ground: '#8a5a4a', hemiK: 0.66, key: '#ffd08a', keyK: 1.7, rim: '#ffbe70', rimK: 1.5, warm: '#ff9a50', warmK: 0.6 };
const FIRST = { ...SUNUP, top: '#4a62b0', mid: '#f08a70', low: '#ffc47a', fog: '#f0a070', fogD: 0.026, hemi: '#e8c8e0', ground: '#7a4a4c', hemiK: 0.5, key: '#ffb870', keyK: 1.15, rim: '#ffa860', rimK: 1.3 };
const MORN = { ...SUNUP, top: '#5f9ce0', mid: '#b4d6ee', low: '#ffe8c4', fog: '#f4dcb8', fogD: 0.012, key: '#ffdca0', keyK: 1.6, hemiK: 0.7 };
const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, typeof a[n] === 'number' ? lerp(a[n], b[n], k) : '#' + new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), k).getHexString()]));

export async function build(ctx) {
  const A = stage(ctx, { place: 'sky', palette: DAY }), { scene } = A, lines = Object.fromEntries(ctx.script.lines.map((l) => [l.id, l])), T = (id) => Math.max(0, lines[id].at - 0.12), W = (id, k) => lines[id].at + lines[id].secs * k, LAST = ctx.script.duration;
  const own = (o) => { A.own(o.root || o.g || o); return o; }, at = (o, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; }, go = (k, a, b) => smooth(inv(a, b, k)), bump = (k, a, b) => Sn(clamp((k - a) / (b - a)) * PI), wob = (t, f, a) => a * Sn(t * f), pop = (k, a, d = 0.28) => (k <= a ? 0 : outBack(clamp((k - a) / d)));
  const grab = (w, k, p, o) => P.reach(w, k, p.isVector3 ? p : V(...p), o), light = (t, x, y, z, { k = 3.4, color = '#ffe6c8', face = [0.5, 1.9, 2.6], size = 5, ...o } = {}) => A.lit(V(x, y, z), size, { face, k, color, ...o }, t);
  const look = (t, o = {}) => A.look(t, { exposure: 1.05, bloom: 0.5, vig: 0.4, dark: ss(LAST - 0.45, LAST - 0.02, t), ...o });
  const gaze = (w, x, y, z, k = 1) => { w.root.updateMatrixWorld(true); const p = w.torso.worldToLocal(V(x, y, z)).sub(V(0, 0.95, 0)); w.head.rotation.set(clamp(-Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.75, 0.75) * k, clamp(Math.atan2(p.x, p.z), -1.15, 1.15) * k, w.head.rotation.z); };
  const onTorso = (o, w, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { w.root.updateMatrixWorld(true); o.visible = true; o.position.copy(w.torso.localToWorld(V(x, y, z))); o.quaternion.copy(w.torso.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); o.scale.setScalar(s); o.updateMatrixWorld(true); return o; };
  const palmOf = (w, k) => { w.root.updateMatrixWorld(true); return w.hand[k].localToWorld(V(0, -0.07, 0.05)); }, inHand = (o, w, k, rx = 0, ry = 0, rz = 0, s = 1, off = V(0, -0.07, 0.05)) => { w.root.updateMatrixWorld(true); o.visible = true; o.position.copy(w.hand[k].localToWorld(off)); o.quaternion.copy(w.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); o.scale.setScalar(s); return o; };

  // ---- places, people, things ----
  const Y = P.yard(scene), G = new P.AskGate(scene), lamp = new P.BentLamp(scene), fame = own(P.fameWall(scene)); [Y, G, lamp].forEach(own);
  const boy = P.person(A, 'boy', { skin: '#d9a27a', top: '#ff7a5c', pants: '#2b3a6a', shoes: '#fff6e6', hair: 'curly', bag: '#2f7fe0', seed: 12, scale: 0.94 }), dev = P.milkDev(A), vik = P.vikramActor(A), pizza = P.pizzaActor(A), girl = A.actor('her', 'girl'), kabir = A.actor('me', 'kabir'), nisha = A.actor('her2', 'nisha'), aarav = A.actor('gamer', 'aarav'), seller = P.milkSeller(A);
  const can = own(P.milkCan()), cloud = own(P.smallCloud()), coin = own(P.coin()), leaves = own(new P.Leaves(40)), cal = own(P.calendar()), diyas = Array.from({ length: 7 }, () => own(P.diya())), tent = own(P.tent()), stove = own(P.stove()), shelf = own(P.bookShelf()), post = own(P.letterBox()), stool = own(P.stool()), shout = own(P.burst(['B!'], 0.8, 0.66)), tort = own(P.tortoise()), minus = own(P.minusOne()), count = own(P.counter()), slips = own(new P.Slips(46)), bill = own(P.pizzaBill()), letters = [0, 1, 2].map(() => own(P.jobLetter())), trunk = own(P.trunk('#a8443c', 0.9)), roll = own(P.trolley('#ffb52e')), duffel = own(P.duffel('#2f9f8f'));
  const oil = own(P.oilCan()), moths = own(new P.Moths(7)), book = own(P.openBook()), pencil = own(P.pencilOf()), heaps = own(new P.Chapters(5)), bag = own(P.clearBag()), pens = ['#2f6fe0', '#1a1a2a'].map((c) => own(P.biro(c))), calc = own(P.calculator()), rag = own(P.duster()), sun = own(new P.Sun()), birds = own(P.birds(7)), four = own(P.countingHand('#a06a42')), fog = own(new P.Puffs(16)), cold = own(new P.Puffs(12)), specks = own(new P.Puffs(14, { add: true }));
  // Small stones of the engine float into a picture that is not drawn by the reel; they stay away here.
  scene.children.forEach((o) => { if (o.isInstancedMesh && o !== slips.m && o !== leaves.m) o.visible = false; });
  A.each = () => { lamp.off(); P.weather(0, '#ffd9a8', 0.3); vik.wear(); pizza.wear(); dev.wear(); can.full(false); can.h.rotation.set(0, 0, 0); cloud.rain(() => null); post.bill.forEach((o) => { o.visible = false; }); };
  const S = (a, b, fn) => A.shot(a, b, (t, k) => fn(t, k, t - a));

  // ---- light and weather of the yard, and acting that returns ----
  const yard = (t, p, { night = 0, wet = 0, edge = '#ffd9a8', ek = 0.3, ...o } = {}) => { A.paint(p); Y.at({ night, wet, ...o }); P.weather(wet, edge, ek); };
  const haze = (t, k = 1, c = '#c4d0f0', z0 = -1.5, spread = 7) => fog.each((i) => { const x = -6 + ((i * 2.7 + t * 0.22) % 12), z = z0 + ((i * 1.7) % spread); return [x, 0.5 + 0.55 * (i % 4), z, 2.8 + (i % 3) * 0.7, 0.09 * k, c]; });
  const breath = (t, p, k = 1, s = 1, d = [0.1, -0.5]) => cold.each((i) => { const q = P.frac(t * 0.55 + i / 12), a = i * 2.4; return [p.x + d[0] * q * s + 0.06 * Cs(a) * (0.3 + q), p.y - 0.03 + 0.1 * q * s, p.z + d[1] * q * s + 0.06 * Sn(a), (0.06 + 0.34 * q) * s, 0.3 * (1 - q) * Math.min(1, q * 7) * k, '#e8f0ff']; });
  const mouthOf = (w) => { w.root.updateMatrixWorld(true); return w.head.localToWorld(V(0, 0.17, 0.3)); };
  const seat = (t, o = {}) => ({ ...poseOf('stand', t), hipL: 1.52, hipR: 1.52, kneeL: 1.56, kneeR: 1.56, splay: 0.12, toeL: 0, toeR: 0, armL: [0.7, 0.12, -0.25], armR: [0.7, 0.12, -0.25], elbowL: 0.9, elbowR: 0.9, lean: 0.12 + 0.012 * Sn(t * 2), ...o }), shake = (t, a = 1) => a * (0.6 * Sn(t * 41) + 0.4 * Sn(t * 53 + 1)), slack = { armL: [0.06, 0.12, 0], armR: [0.06, 0.12, 0], elbowL: 0.2, elbowR: 0.2 };
  const hangCan = (w, k, ry = 0, sw = 0) => { const p = palmOf(w, k); return at(can, p.x + 0.56 * Sn(sw), p.y - 0.56, p.z, ry, 1, 0, sw); };
  const speck = (t, x, y, z, r, k = 1, c = '#ffd9a0') => specks.each((i) => { const a = i * 2.39, q = P.frac(t * 0.07 + i * 0.37); return [x + r * (P.frac(i * 0.618) - 0.5) * 2 + 0.12 * Sn(t * 0.7 + a), y - 1 + 2.2 * q, z + r * (P.frac(i * 0.414) - 0.5), 0.035 + 0.02 * (i % 3), 0.6 * k * Sn(q * PI), c]; });
  // Vikram on his stone: book on his knees, a pencil, finished papers in heaps that he never sorted.
  const study = (t, { bend, k = 1, tip = 0, wear = {}, n = 5, face = 'down', head = 0.42, scribble = 1, papers = 0, beam = 0.2 } = {}) => {
    vik.wear({ pencil: false, ...wear }); A.put(vik, t, { x: 0.98, z: 1.5, yaw: -0.06, pose: seat(t, { headX: head, lean: 0.2 }), face }); at(book, 0.92, 0.80, 2.02, -0.06, 1, 0.42); const tipAt = V(1.02 + 0.09 * Sn(t * 9) * scribble, 0.86, 2.04 + 0.02 * Sn(t * 13) * scribble); grab(vik, 'R', tipAt.clone().add(V(-0.05, 0.14, 0.02)), { out: 0.5 }); grab(vik, 'L', [1.26, 0.84, 1.98], { out: 0.6 }); at(pencil, tipAt.x, tipAt.y, tipAt.z, 0, 1, -0.35, 0.35);
    lamp.at(t, { bend, tip, k, beam }); heaps.at((i) => (i < n ? [[0.36, 0, 1.62, 0.2], [0.42, 0, 2.3, -0.1], [1.66, 0, 2.42, 0.1], [1.7, 0, 1.72, -0.15], [0.98, 0, 2.86, 0.05]][i] : null)); if (papers) slips.each((i) => { if (i >= papers) return null; const a = i * 2.39, r = 0.7 + 0.085 * i ** 0.72 * 1.4; return [0.98 + r * Cs(a) * 0.95, 0.02 + 0.004 * i, 1.9 + r * Sn(a) * 0.8, 0.8, a * 3, -H + 0.12 * Sn(i), 0.2 * Cs(i * 2)]; });
  };

  // 1a  A student looks up at an iron gate that has eyes, and a question on paper hangs out of its lock.
  const c1 = W('n1', 0.52); S(0, c1, (t, k, q) => {
    yard(t, DAY); const back = go(q, 0.5, 1.0); A.put(boy, t, { x: -0.6 - 0.06 * back, z: 2.1 + 0.2 * back, yaw: 0.8, pose: { ...poseOf('stand', t), ...slack, armL: [0.5 + 0.5 * back, 0.3, 0], elbowL: 1.0, lean: -0.1 - 0.05 * back, kneeL: 0.12, kneeR: 0.12, headX: -0.2, headY: 0.02 }, face: { mouth: 'sip', eyes: 1.2, browY: 0.9, lookX: 0.7, lookY: -0.5 } });
    G.at(t, { lids: lerp(0.7, 1, go(q, 0, 0.45)), low: 0.35, brow: 0.35 - 0.5 * go(q, 0.9, 1.4), browY: go(q, 0.1, 0.5), look: V(-0.95, 1.4, 2.4), lean: 0.05 + 0.05 * go(q, 0, 1.4), jaw: 0.55 + 0.35 * Math.abs(Sn(t * 9)) * (1 - go(q, 0.7, 1.1)), paper: 'x', L: 1, sway: 2.2, blink: false }); lamp.at(t, { bend: 0, k: 0.15, beam: 0 });
    light(t, 0, 1.6, 0.8, { size: 7, k: 5, face: [-0.6, 1.4, 4.2], key: [-3, 9, 9] }); A.cam(t, [lerp(0.5, 0.34, k), lerp(1.12, 1.2, k), lerp(7.0, 6.35, k)], [0.02, lerp(1.72, 1.78, k), 0.4], { fov: 56 }); return look(t);
  });
  // 1b  Closer: he offers an answer with one finger, the gate enjoys option D.
  S(c1, T('n2'), (t, k, q) => {
    yard(t, DAY); const no = go(q, 0.75, 1.1); A.put(boy, t, { x: -0.56, z: 1.9, yaw: 0.42, pose: { ...poseOf('stand', t), ...slack, armL: [0.2, 0.2, 0], lean: -0.03 }, face: no > 0.5 ? { mouth: 'worry', eyes: 1.1, brow: -0.8, browY: 0.4, lookX: 0.4 } : { mouth: 'flat', eyes: 1.0, browY: 0.5, lookX: 0.6, lookY: -0.3 } }); turnTo(boy, 0.5 * (1 - no)); grab(boy, 'L', [-0.16, 1.2 + 0.03 * Sn(t * 12) * (1 - no) - 0.2 * no, 2.2], { out: 0.6 });
    G.at(t, { lids: 0.62, low: 0.8, brow: [-0.3, 0.5], browY: 0.5 + 0.5 * bump(q, 0.7, 1.3), look: V(-0.5, 1.4, 2.4), lean: 0.1, jaw: 0.28 + 0.4 * Math.abs(Sn(t * 13)) * go(q, 0.7, 0.9), paper: 'x', L: 1, shake: go(q, 0.7, 0.9), blink: false }); lamp.at(t, { bend: 0, k: 0.15, beam: 0 });
    light(t, 0, 1.5, 1, { size: 6, k: 4.6, face: [0.6, 1.6, 4], key: [-3, 9, 9] }); A.cam(t, [lerp(0.14, 0.02, k), 1.5, lerp(5.95, 5.6, k)], [0.0, 1.56, 0.4], { fov: 46 }); return look(t);
  });

  // 2a  Dev with slippers, a milk can and five rupees; the gate bends down to him.
  const c2 = W('n2', 0.5); S(T('n2'), c2, (t, k, q) => {
    yard(t, DAY); const ask = go(q, 0.25, 0.95), low = go(q, 0.7, 1.2); A.put(dev, t, { x: 0.06, z: 1.85, yaw: -1.0, pose: { ...poseOf('stand', t), ...slack, lean: -0.05 * low }, face: low > 0.5 ? { mouth: 'sip', eyes: 1.15, browY: 0.9, lookX: -0.7 } : { mouth: 'grin', eyes: 0.95, browY: 0.4, lookX: -0.7 } }); gaze(dev, -2.4, 1.75 - 0.5 * low, 1.7 + 0.5 * low, 0.8); grab(dev, 'R', [-0.3, 1.36 - 0.12 * low, 1.72], { out: 0.5 }); inHand(coin, dev, 'R', 0, 0.75, 0, 1, V(0, -0.14, 0.04)); hangCan(dev, 'L', -0.6, 0.05 * Sn(t * 4));
    G.at(t, { lids: 0.8 - 0.1 * low, low: 0.4, brow: 0.35, look: V(0.1, 1.4, 2), lean: 0.05 + 0.1 * ask, jaw: 0.3 + 0.6 * bump(q, 0.15, 1.1), paper: 'heat', L: ask, blink: false }); lamp.at(t, { bend: 0, k: 0.15, beam: 0 });
    light(t, 0.4, 1.4, 1, { size: 6, k: 4.8, face: [-0.6, 1.4, 3.8], key: [-3, 9, 9] }); A.cam(t, [lerp(-2.5, -2.2, k), 1.3, lerp(5.6, 5.3, k)], [0.16, 1.62, 0.6], { fov: 46 }); return look(t);
  });
  // 2b  He reads the question to the can. A small cloud comes for the can alone.
  S(c2, T('n3'), (t, k, q) => {
    yard(t, DAY); const up = pop(q, 0.45, 0.4), sad = go(q, 0.9, 1.2); A.put(dev, t, { x: 0.6, z: 2.0, yaw: -0.85, pose: { ...poseOf('stand', t), ...slack, lean: 0.1, headX: 0.22, headY: 0.38, headZ: 0.1 * sad }, face: q < 0.9 ? { mouth: 'talk', eyes: 0.9, brow: -0.4, browY: 0.5, lookY: 0.6 } : { mouth: 'worry', eyes: 0.95, brow: -0.9, browY: 0.4, lookY: 0.2 } }); const c = V(0.26, 1.12 + 0.01 * Sn(t * 3), 2.24); at(can, c.x, c.y - 0.12, c.z, 0.1, 1.05, 0.22); can.h.rotation.x = 1.5; grab(dev, 'L', [c.x + 0.15, c.y + 0.04, c.z + 0.06], { out: 0.9 }); grab(dev, 'R', [c.x - 0.1, c.y + 0.04, c.z - 0.13], { out: 0.9 });
    at(cloud, lerp(-0.6, 0.0, up) + 0.02 * Sn(t * 1.3), 1.84, 2.3, 0.1, 0.85 * up + 0.001); cloud.rain((i) => (i === 1 ? (q - 1.05) / 0.45 : null));
    G.at(t, { lids: 0.55, low: 0.7, brow: 0.2, look: V(0.45, 1.2, 2.3), lean: 0.14, jaw: 0.3, paper: 'heat', L: 1, blink: false }); lamp.at(t, { bend: 0, k: 0.15, beam: 0 });
    light(t, 0.4, 1.4, 1.8, { size: 5, k: 4, face: [-0.5, 0.9, 3.2], key: [-3, 9, 9] }); A.cam(t, [lerp(0.18, 0.26, k), 1.42, lerp(5.75, 5.35, k)], [0.3, 1.26, 1.6], { fov: 42 }); return look(t);
  });

  // 3   The same place, four months: leaves, lamps, a muffler, and then a household with a letter box. The gate lamp hangs straight.
  S(T('n3'), T('n4'), (t, k, q) => {
    const len = T('n4') - T('n3'), b = Math.min(3, Math.floor(q / len * 4)), s = q - b * len / 4, p = [GOLD, DUSK, { ...FOG, fogD: 0.035 }, NIGHT][b], inn = (n, d = 0.26) => (b > n ? 1 : b === n ? pop(s, 0.03, d) : 0); yard(t, p, { night: [0.25, 1, 0.9, 1][b], wet: b === 2 ? 0.7 : 0, marks: false });
    dev.wear({ beard: [0, 0, 0.12, 1][b], scarf: b > 1 }); const sit = b === 3; if (b === 0) leaves.at(t * 2.6, 7); if (b === 2) haze(t, 1.1); cal.month(...[['OCT', '#e2703c'], ['NOV', '#8a3ae0'], ['DEC', '#2f7fc8'], ['JAN', '#d8304a']][b]); at(cal, -0.72, 1.0 - 0.0, 0.14, 0, 0.92 + 0.12 * bump(s, 0, 0.2), 0, 0.03);
    A.put(dev, t, { x: 0.3, z: 2.9, yaw: 0.08, pose: sit ? seat(t, { lean: -0.04, armR: [0.9, 0.2, -0.3], elbowR: 1.5 }) : { ...poseOf('stand', t), ...slack, ...(b === 2 && { armL: [0.7, 0.06, -0.7], armR: [0.62, 0.06, -0.74], elbowL: 1.4, elbowR: 1.42, twist: 0.02 * Sn(t * 36) }), headX: -0.02 }, face: ['calm', { mouth: 'grin', eyes: 0.95, browY: 0.3 }, { mouth: 'worry', eyes: 0.8, brow: -0.6 }, { mouth: 'smirk', eyes: 0.6, browY: 0.2 }][b] });
    if (sit) { at(trunk, 0.3, 0, 2.78, 0, 0.94); at(stool, 0.98, 0, 3.05, 0, pop(s, 0.0, 0.2)); at(can, 0.98, 0.46, 3.05, -0.3, 1); at(stove, -0.42, 0, 2.95, 0.3, inn(3)); at(shelf, 1.72, 0, 0.82, -0.12, inn(3, 0.32)); at(post, -0.36, 0, 1.5, 0.1, inn(3)); post.bill.forEach((o, i) => { const f = go(s, 0.28 + i * 0.12, 0.5 + i * 0.12); at(o, lerp(0.6, 0, f), lerp(1.9, 1.12 + 0.05 * i, f), lerp(0.5, 0.2, f), 0, 1, 0, 0.3 - 0.25 * i); }); } else hangCan(dev, 'L', -0.4, 0.04 * Sn(t * 4)); if (b >= 2) at(tent, P.TENT.x, 0, P.TENT.z, 0.35, inn(2)); if (b === 1) diyas.forEach((o, i) => at(o, -1.5 + i * 0.5, 0, 1.75 + 0.25 * Sn(i * 2), 0, 1.25 * pop(s, i * 0.03, 0.2)));
    G.at(t, { lids: [0.5, 0.45, 0.3, 0.4][b], low: 0.3, brow: 0.2, look: V(0.3, 1.4, 2.9), blink: false }); lamp.at(t, { bend: 0, k: 1, beam: 0.16 }); light(t, 0.2, 1.3, 1.8, { size: 7, k: [4, 5.5, 5, 6][b], color: b === 2 ? '#e8e4ff' : '#ffdcb0', face: [-0.6, 1.4, 3.2], key: [-3, 9, 9] }); A.cam(t, [0.34, 1.55, 10.3], [0.3, 1.95, 1.0], { fov: 50, loose: 0.006 }); return look(t, { bloom: 0.55 });
  });

  // 4a  She shouts "B". The gate rolls its eyes.
  const c4 = T('n4') + 1.1; S(T('n4'), c4, (t, k, q) => {
    yard(t, DAY); const b = pop(q, 0.1, 0.25), sigh = go(q, 0.45, 0.7); A.put(girl, t, { x: -0.54, z: 2.17, yaw: 0.38, pose: { ...poseOf('stand', t), ...slack, armR: [2.6 - 0.6 * sigh, 0.25, 0], elbowR: 0.2, lean: 0.03 }, face: sigh < 0.5 ? { mouth: 'grin', eyes: 1.1, browY: 0.8 } : { mouth: 'sip', eyes: 1.2, browY: 0.8, lookX: 0.5 } }); at(shout, 0.2, 1.36, 2.6, 0, 0.72 * b + 0.001, 0, -0.1);
    G.at(t, { lids: lerp(0.95, 0.72, sigh), brow: -0.2, browY: 0.8 * sigh, look: [lerp(-0.12, 0.3, sigh), lerp(-0.25, 0.62, sigh)], jaw: 0.25 + 0.4 * bump(q, 0.5, 1), paper: 'ampX', L: 1, blink: false, lean: 0.06 - 0.06 * sigh }); lamp.at(t, { bend: 0, k: 0.15, beam: 0 });
    light(t, 0, 1.5, 1.4, { size: 6, k: 5, face: [0.3, 1.0, 3.8], key: [-3, 9, 9] }); A.cam(t, [lerp(0.5, 0.36, k), 0.62, lerp(5.1, 4.85, k)], [-0.06, 1.78, 0.6], { fov: 60, roll: -0.07 }); return look(t);
  });
  // 4b  The road takes her back to the first white line, and a tortoise walks past her.
  S(c4, T('n5'), (t, k, q) => {
    const len = T('n5') - c4, r = 1 - (1 - clamp(q / (len * 0.72))) ** 2, z = lerp(2.75, P.MARKS[0], r), stop = go(q, len * 0.7, len * 0.78), fl = 1 - stop; yard(t, DAY, { belt: true, run: z - 2.75, outside: false }); A.put(girl, t, { x: 0.0, y: 0.06, z, yaw: PI + 0.12 * Sn(t * 7) * fl, pose: { ...poseOf('stand', t), armL: [1.3 + 0.5 * Sn(t * 15) * fl - 0.9 * stop, 0.7 * fl + 0.12, 0], armR: [1.3 - 0.5 * Sn(t * 15) * fl - 0.9 * stop, 0.7 * fl + 0.12, 0], elbowL: 0.3, elbowR: 0.3, lean: 0.24 * fl, kneeL: 0.3 * fl + 0.05, hipL: 0.2 * fl, kneeR: 0.3 * fl + 0.05, hipR: 0.2 * fl, headY: -0.75 * stop, headX: 0.35 * stop }, face: stop < 0.5 ? { mouth: 'scream', eyes: 1.2, brow: -0.5, browY: 0.8 } : { mouth: 'flat', eyes: 0.9, brow: -0.3, lookX: 0.6, lookY: 0.5 } });
    at(tort, 1.16, 0, lerp(6.9, 5.3, clamp(q / len)), PI - 0.1, 1.4).go(t); at(minus, 0.0, 2.1, P.MARKS[0], 0, 1); minus.scale.set(0.9 * pop(q, len * 0.72, 0.25) + 0.001, 0.47 * pop(q, len * 0.72, 0.25) + 0.001, 1);
    light(t, 0, 1.2, z - 0.5, { size: 7, k: 4.4, face: [0.8, 1.6, -2.4], key: [-4, 10, -7], rimDir: [4, 6, 9] }); A.cam(t, [lerp(0.95, 0.75, k), lerp(1.62, 1.5, k), lerp(0.75, 1.75, smooth(k))], [lerp(0.1, 0.56, k), lerp(1.2, 0.62, k), lerp(4, 6.4, k)], { fov: 48 }); return look(t);
  });

  // 5a  Eleven answers without looking up from the bill.
  const c5 = W('n5', 0.56), a5 = Array.from({ length: 11 }, (_, i) => T('n5') + 0.12 + (c5 - T('n5') - 0.32) * ((i + 1) / 11) ** 0.7); S(T('n5'), c5, (t, k, q) => {
    yard(t, NIGHT, { night: 1 }); const n = a5.filter((a) => t >= a).length, last = n ? a5[n - 1] : t - 1, s = t - last, hit = Math.exp(-s * 12); A.put(pizza, t, { x: -0.3, z: 2.35, yaw: 0.3, pose: { ...poseOf('stand', t), ...slack, headX: 0.26 - 0.06 * hit, headY: -0.05, armR: [0.9, 0.1, -0.3], elbowR: 1.2 }, face: { mouth: s < 0.09 ? 'talk' : 'flat', eyes: 0.72, lookY: 0.7 } }); grab(pizza, 'R', [-0.42, 1.16, 2.78], { out: 0.6 }); inHand(bill, pizza, 'R', -0.75, 0.1, 0.05, 0.9, V(0.03, -0.17, 0.03)); grab(pizza, 'L', [0.02, 1.12 + 0.04 * hit, 2.72], { out: 0.7 });
    slips.each((i) => { if (i >= n * 4) return null; const j = i >> 2, a = i * 2.39 + 0.4, u = clamp((t - a5[j]) / 0.5), r = 0.55 + 0.055 * i * 0.42 + 0.3 * P.frac(i * 0.37), x = -0.1 + r * Cs(a) * 1.15, z = 2.3 + r * Sn(a) * 0.85; return [lerp(0.05, x, u), lerp(1.4, 0.03 + 0.012 * (i % 5), u * u) + 0.75 * Sn(u * PI), lerp(0.5, z, u), 0.9, a * 2 + 5 * (1 - u), -H * u + 0.2 * Sn(i), (1 - u) * 6]; });
    G.at(t, { lids: 0.85 + 0.15 * (n / 11), brow: -0.5 * (n / 11), browY: n / 11, look: V(-0.3, 1.5, 2.3), jaw: 0.35 + 0.6 * hit, paper: 'slip', L: n < 11 ? clamp(s / 0.12) * 0.8 : 0, glow: 0.5, shake: 0.6 * n / 11, blink: false, tear: 0 }); lamp.at(t, { bend: 0.02, k: 1, beam: 0.14 });
    at(count, 0.34, 1.98, 2.5); count.n(Math.max(1, n)); const c = 1 + 0.35 * hit; count.scale.set(0.5 * c, 0.262 * c, 1); if (!n) count.visible = false; light(t, 0, 1.4, 1.8, { size: 6, k: 7, color: '#ffd2a0', face: [0.6, 1.0, 3.2], key: [-4, 9, 8] }); A.cam(t, [lerp(0.24, 0.12, k), 1.4, 6.55 - 0.07 * n - 0.1 * hit], [-0.02, 1.6, 1.2], { fov: 46 }); return look(t, { bloom: 0.55 });
  });
  // 5b  His framed photo: medal, cap, square bag. A hand comes out of the frame with the bill.
  S(c5, T('n6'), (t, k, q) => {
    A.paint({ ...GOLD, fogD: 0 }); A.on(fame); const X = P.FAME.x, out = go(q, 0.55, 0.95); pizza.wear({ medal: true }); A.put(pizza, t, { x: X, y: 0.06, z: -0.36, yaw: -0.05, pose: { ...poseOf('stand', q < 0.5 ? 0 : t), ...slack, headX: -0.04, headZ: 0.04 + 0.05 * out }, face: out < 0.3 ? { mouth: 'smirk', eyes: 0.85, browY: 0.2 } : { mouth: 'grin', eyes: 1.0, browY: 0.7 } });
    grab(pizza, 'L', [X + lerp(0.36, 0.27, out), lerp(0.86, 1.3 + 0.03 * Sn(t * 11), out), lerp(-0.2, 0.18, out)], { out: 0.5 }); inHand(bill, pizza, 'L', -0.05, 0, 0.06 * Sn(t * 11), 1.05, V(0.02, -0.28, 0.02)); if (out < 0.12) bill.visible = false;
    light(t, X, 1.6, 0, { size: 5, k: 4.6, color: '#ffe2b4', face: [-0.7, 0.9, 2.6], key: [-3, 8, 8], dust: 0.5 }); A.cam(t, [X + lerp(-0.35, 0.05, go(q, 0, 0.5)), 1.66, lerp(5.0, 4.15, go(q, 0, 0.45)) - 0.12 * k], [X + 0.03, 1.6, 0], { fov: 46, roll: lerp(0.05, 0, go(q, 0, 0.4)) }); return look(t);
  });

  // 6a  Summer morning. They walk into the light, the wings clap slowly.
  const c6 = W('n6', 0.44), c6b = W('n6', 0.76), clap = (t) => 1.2 + 0.24 * Sn(t * 5.2), stride = (t, o = 0) => poseOf('walk', t + o), wave = (t) => ({ armR: [2.6, 0.45 + 0.24 * Sn(t * 10), 0], elbowR: 0.4 });
  S(T('n6'), c6, (t, k, q) => {
    yard(t, { ...SUNUP, fogD: 0.016, top: '#62a4e8', mid: '#ffdca4', keyK: 1.5 }); const z = 2.4 - 1.35 * q, op = clap(t); [[kabir, -0.82, 0.1, 0], [nisha, -0.14, 0.55, 0.35], [aarav, 0.42, -0.35, 0.7]].forEach(([w, x, dz, o], i) => { const back = i === 1 ? 1 : 0.0; A.put(w, t, { x, z: z + dz, yaw: PI + (back ? 1.3 * go(q, 0.3, 0.8) : i ? 0.1 : -0.1), pose: { ...stride(t, o), ...(i === 1 ? { ...wave(t), headY: 1.1 * go(q, 0.25, 0.7) } : i === 0 ? { armL: [2.7, 0.3 + 0.2 * Sn(t * 9), 0], elbowL: 0.3 } : {}) }, face: { mouth: 'grin', eyes: 0.95, browY: 0.4 } }); });
    const h = palmOf(aarav, 'L'); at(roll, 0.5, 0, z + 0.32, PI, 0.72, 0.22); const d = palmOf(kabir, 'R'); at(duffel, d.x, d.y - 0.44, d.z, H, 0.85); void h; sun.at(V(0.4, 11, -62), 3.6, V(0, 1.6, 7.6), t, 0.9); G.at(t, { open: op, turn: -op * 0.8, lids: 0.75, low: 0.5, brow: -0.5, look: V(0, 1.4, z), blink: false }); lamp.at(t, { bend: 0, k: 0.12, beam: 0 }); speck(t, 0, 1.6, 2, 2.6, 0.9);
    light(t, 0, 1.4, 1.6, { size: 7, k: 3.6, face: [0.4, 1.5, 4], key: [2, 7, -10], rimDir: [-3, 6, -9] }); A.cam(t, [lerp(-0.3, -0.12, k), 1.5, lerp(7.7, 6.9, k)], [-0.04, 1.4, 0], { fov: 50 }); return look(t, { exposure: 1.02 });
  });
  // 6b  From the road: jobs, bags, and a gate behind them that claps.
  S(c6, c6b, (t, k, q) => {
    yard(t, DAY); const z = -4.2 - 1.5 * q, op = clap(t); [[kabir, 0.78, 0.1, 0, '#a'], [nisha, 0.0, -0.35, 0.35], [aarav, -0.8, 0.12, 0.7]].forEach(([w, x, dz, o], i) => { A.put(w, t, { x, z: z + dz, yaw: PI + (i - 1) * -0.12, pose: { ...stride(t, o), headX: -0.04 }, face: { mouth: 'grin', eyes: 0.95, browY: 0.6, blush: 0.5 } }); const up = 0.05 * Sn(t * 9 + i); grab(w, 'L', [x - 0.22, 1.95 + up, z + dz - 0.06], { out: 0.6 }); const hp = palmOf(w, 'L'); at(letters[i], hp.x + 0.02, hp.y + 0.22, hp.z - 0.05, PI, 0.86, 0, 0.1 * Sn(t * 7 + i)); });
    const a = palmOf(aarav, 'R'), d = palmOf(kabir, 'R'); at(roll, a.x + 0.14, 0, a.z + 0.32, 0, 0.78, -0.18); at(duffel, d.x, d.y - 0.42, d.z, H, 0.8); G.at(t, { open: op, side: -1, turn: -op * 0.8, lids: 0.85, low: 0.5, brow: -0.6, browY: 0.5, look: V(0, 1.4, z), blink: false }); lamp.at(t, { bend: 0, k: 0.12, beam: 0 });
    light(t, 0, 1.4, z, { size: 6, k: 4.4, face: [0.5, 1.2, -3.2], key: [4, 9, -8], rimDir: [-4, 6, 9] }); A.cam(t, [lerp(0.35, 0.15, k), 1.35, z - 5.6], [-0.06, 1.62, z], { fov: 48 }); return look(t);
  });
  // 6c  Only rust, it says.
  S(c6b, T('n7'), (t, k, q) => {
    yard(t, DAY); const s = go(q, 0.35, 0.75), side = go(q, 0.5, 0.75); G.at(t, { lids: [0.62, 0.7], low: 0.5, brow: -0.95, browY: 0.4, look: [lerp(0, -0.55, side), lerp(-0.15, 0.25, side)], tear: [go(q, 0, 0.75), 0.5 * go(q, 0.35, 0.95)], jaw: 0.3 * s + 0.12 * Sn(t * 25) * (1 - s), paper: 'rust', L: s, shake: 0.7 * (1 - s), blink: false, glow: 0.4 }); lamp.at(t, { bend: 0, k: 0.12, beam: 0 }); speck(t, 0, 2, 1.5, 1.6, 0.7);
    light(t, 0, 1.9, 0.6, { size: 5, k: 5.4, face: [-0.8, 0.7, 3.2], key: [-4, 8, 9] }); A.cam(t, [lerp(-0.55, -0.4, k), 1.95, lerp(5.6, 5.2, k)], [0.0, 1.62, 0], { fov: 44, roll: 0.02 }); return look(t);
  });

  // 7a  One pair of steps comes back. He brings the gate a drop of oil, and one eye peeks.
  const c7 = W('n7', 0.5); S(T('n7'), c7, (t, k, q) => {
    yard(t, NIGHT, { night: 1, rooms: 0.7 }); vik.wear({ bag: true }); const arr = go(q, 0, 0.45), sq = 0.06 * bump(P.frac(q * 1.6), 0, 0.6) * (q > 0.5 ? 1 : 0); A.put(vik, t, { x: 0.84 - 0.35 * (1 - arr), z: 0.78 + 0.3 * (1 - arr), yaw: lerp(1.0, -0.2, arr), pose: { ...(arr < 0.96 ? mix(stride(t), poseOf('stand', t), arr) : poseOf('stand', t)), ...slack, lean: 0.03 }, face: { mouth: 'smirk', eyes: 0.85, browY: 0.2, lookX: -0.1 } }); gaze(vik, 1.62, 1.7, 1.2, 0.42); grab(vik, 'L', [1.46, 1.46 + sq, 0.7], { out: 0.9 }); const p = palmOf(vik, 'L'); at(oil, p.x + 0.01, p.y - 0.06, p.z - 0.04, 2.75, 0.95, 0.12 + sq * 3);
    const peek = go(q, 0.7, 1.0) * (1 - 0.0); G.at(t, { lids: [0.0, 0.42 * peek], brow: [0, -0.4 * peek], look: V(1.0, 1.4, 1.0), glow: 0.5, blink: false, jaw: 0 }); lamp.at(t, { bend: 0.14, k: 1, beam: 0.12 }); light(t, 1.0, 1.4, 0.8, { size: 5, k: 3.8, color: '#ffcf98', face: [-0.7, 0.8, 2.6], key: [-5, 9, 7] }); A.cam(t, [lerp(0.1, 0.24, k), 1.6, lerp(5.2, 4.85, k)], [0.9, 1.72, 0.3], { fov: 46 }); return look(t, { bloom: 0.55 });
  });
  // 7b  Very wide: he is the only one. Winter, summer, winter jacket; the lamp has bent a little.
  S(c7, T('n8'), (t, k, q) => {
    const n = k < 0.36 ? 0 : k < 0.68 ? 1 : 2, s = [0, 0.36, 0.68][n], d = go(k, s, s + 0.06); yard(t, n === 1 ? SUMMER : NIGHT, { night: 1, rooms: [0.6, 0.35, 0.45][n], marks: false }); if (n !== 1) haze(t, 0.55, '#9aa8e8'); else speck(t * 2, 0.6, 1.2, 3, 4, 1.4, '#d8ff8a');
    study(t, { bend: [0.2, 0.3, 0.42][n] - 0.06 * (1 - d), wear: { jacket: n !== 1, scarf: n === 2 }, papers: [12, 26, 42][n], n: [1, 3, 5][n], beam: 0.24 }); G.at(t, { lids: 0.0, look: V(1, 1.2, 1.6), glow: 0.4, jaw: 0.04, paper: 'slip', L: 0.5 * go(k, s + 0.04, s + 0.14), blink: false }); at(tent, P.TENT.x, 0, P.TENT.z, 0.35, 1);
    light(t, 0.9, 1.0, 1.9, { size: 8, k: 2.8, color: '#ffc88a', face: [0.0, 1.3, 1.9], key: [-5, 10, 7], dust: 0.4 }); A.cam(t, [lerp(-0.3, 0.1, k), lerp(2.5, 2.2, k), lerp(12.6, 11.2, k)], [0.36, lerp(2.3, 2.1, k), 1.0], { fov: 46 }); return look(t, { bloom: 0.6 });
  });

  // 8   From above: a hundred questions, moths that read with him, papers that somebody has put in order.
  S(T('n8'), T('n9'), (t, k, q) => {
    yard(t, NIGHT, { night: 1, rooms: 0.4, outside: false }); study(t, { bend: 0.55, scribble: 1, head: 0.5, beam: 0.1 }); G.at(t, { lids: 0, glow: 0.4, paper: 'slip', L: P.frac(q * 1.1), jaw: 0.3, blink: false }); moths.each(t, (i) => { if (i < 3) return [[0.66, 0.92, 2.0, 1.9, -0.3, 1.0, 1], [1.2, 0.87, 2.2, -2.3, -0.3, 1.0, 1], [0.9, 1.93, 1.66, 0.3, 0.2, 1.05, 1]][i]; const a = t * (1.3 + 0.2 * i) + i * 1.7, r = 0.3 + 0.07 * i; return [1.45 + r * Cs(a), 1.75 + 0.18 * Sn(t * 2 + i), 2.35 + r * Sn(a), -a, 0, 1.15]; });
    slips.each((i) => { if (i > 8) return null; const u = P.frac(q * 0.75 + i / 9), a = i * 2.4; return [lerp(0.1, [0.36, 0.42, 1.66, 1.7, 0.98][i % 5], u), lerp(1.3, 0.25, u * u) + 0.4 * Sn(u * PI), lerp(0.5, [1.62, 2.3, 2.42, 1.72, 2.86][i % 5], u), 0.72, a + 4 * (1 - u), -H * smooth(u) + 0.3 * Sn(t * 3 + i) * (1 - u), 0]; });
    light(t, 0.95, 0.8, 2.0, { size: 4, k: 2.6, color: '#ffcf94', face: [0.3, 1.7, 0.9], key: [-5, 10, 5], dust: 0.4 }); A.cam(t, [lerp(0.4, 0.62, k), lerp(3.5, 3.3, k), lerp(5.0, 4.75, k)], [0.98, 0.66, lerp(2.02, 1.98, k)], { fov: 42, roll: lerp(-0.06, 0.02, k) }); return look(t, { bloom: 0.5 });
  });

  // 9   He looks at the closed gate, a little hurt, and goes back to his page. Behind him an eye opens. Above him the lamp stands on its toes.
  S(T('n9'), T('n10'), (t, k, q) => {
    yard(t, NIGHT, { night: 1, rooms: 0.3 }); haze(t, 0.5, '#8f9ce0', -1.5, 2.2); const dn = go(q, 1.0, 1.4), up = go(q, 1.25, 2.3); study(t, { bend: 0.8, tip: go(q, 0.9, 1.7), scribble: dn, head: 0.3, face: dn > 0.6 ? { mouth: 'flat', eyes: 0.6, brow: -0.5, lookY: 0.7 } : { mouth: 'worry', eyes: 0.72, brow: -0.95, browY: 0.2, lookX: -0.6 }, wear: { scarf: true }, beam: 0.22 }); if (dn < 1) { const hx = vik.head.rotation.clone(); vik.head.rotation.set(lerp(-0.02, hx.x, dn), lerp(-0.62, hx.y, dn), lerp(-0.08, 0, dn)); }
    G.at(t, { lids: [0, 0.4 * go(q, 1.35, 1.75)], brow: -0.7, look: V(0.98, 1.3, 1.6), glow: 0.55, blink: false }); light(t, 0.95, 1.2, 1.9, { size: 5, k: 2.1, color: '#ffc88c', face: [-0.5, 0.7, 1.7], key: [-5, 9, 7], dust: 0.4 }); A.cam(t, [lerp(0.5, 0.62, k), lerp(1.4, 1.62, up), lerp(5.6, 5.3, k)], [lerp(0.9, 1.12, up), lerp(1.2, 1.6, up), 1.0], { fov: 42 }); return look(t, { bloom: 0.55 });
  });

  // 10a Fog before sunrise. The gate is a big dark shape; the lamp lights an empty stone. In the tent somebody holds a can like a flower.
  const c10 = W('n10', 0.58), wet = { night: 0.9, rooms: 0.12, wet: 1, edge: '#b8ccff', ek: 0.55 }, stone5 = [[0.36, 0, 1.62, 0.2], [0.42, 0, 2.3, -0.1], [1.66, 0, 2.42, 0.1], [1.7, 0, 1.72, -0.15], [0.98, 0, 2.86, 0.05]];
  S(T('n10'), c10, (t, k, q) => {
    yard(t, FOG, wet); haze(t, 1.3); vik.wear({ scarf: true }); const z = 5.7 - 0.42 * q; A.put(vik, t, { x: -0.3, z, yaw: PI - 0.12, pose: { ...stride(t * 0.62), armL: [0.75, 0.08, -0.3], armR: [0.75, 0.08, -0.3], elbowL: 1.1, elbowR: 1.1, headX: 0.02, headY: -0.42 }, face: 'worry' }); breath(t, mouthOf(vik), 0.9, 1, [0.35, -0.3]); lamp.at(t, { bend: 1, k: 1.1, beam: 0.34 }); heaps.at((i) => stone5[i]); at(tent, P.TENT.x, 0, P.TENT.z, 0.5, 1);
    dev.wear({ beard: 1, scarf: true }); A.put(dev, t, { x: P.TENT.x + 0.32, z: P.TENT.z + 0.78, yaw: 0.9, pose: seat(t, { lift: -0.32, hipL: 1.9, hipR: 1.9, kneeL: 2.1, kneeR: 2.1, headX: 0.05 }), face: { mouth: 'sip', eyes: 1.05, browY: 0.5 } }); const c = V(P.TENT.x + 0.7, 0.5, P.TENT.z + 1.14); at(can, c.x, c.y, c.z, 0.9, 0.85); grab(dev, 'L', [c.x + 0.02, c.y + 0.12, c.z - 0.13]); grab(dev, 'R', [c.x - 0.1, c.y + 0.12, c.z + 0.08]);
    G.at(t, { lids: 0.0, glow: 0.2, blink: false }); light(t, 0, 1.4, z - 0.6, { size: 7, k: 1.7, color: '#c8d4ff', face: [-1.6, 1.3, 1.6], key: [-4, 9, -6], rimDir: [3, 5, -9], dust: 0 }); A.cam(t, [lerp(-0.6, -0.4, k), 1.62, lerp(10.2, 9.6, k)], [0.24, 1.85, 1.5], { fov: 46 }); return look(t, { bloom: 0.62, vig: 0.5 });
  });
  // 10b His hands: a clear bag, the card, two pens that knock against each other.
  S(c10, T('v1'), (t, k, q) => {
    yard(t, FOG, { ...wet, outside: false }); haze(t, 1.0, '#c4d0f0', 4.6, 5); vik.wear({ scarf: true }); const j = 0.011; A.put(vik, t, { x: 0, z: 4.2, yaw: PI, pose: { ...poseOf('stand', t), ...slack, headX: 0.34 - 0.24 * go(q, 1.1, 1.7), lean: 0.05 }, face: { mouth: 'worry', eyes: 0.9, brow: -0.8, browY: 0.3, lookY: 0.7 - 0.7 * go(q, 1.1, 1.7) } }); const c = V(shake(t, j), 1.17 + shake(t + 3, j), 3.7); at(bag, c.x + 0.06, c.y - 0.04, c.z, PI, 0.94, 0.12, 0.05 * Sn(t * 23)); grab(vik, 'R', [c.x + 0.31, c.y - 0.04, c.z + 0.03], { out: 0.8 }); grab(vik, 'L', [c.x - 0.25, c.y + 0.1, c.z + 0.02], { out: 0.8 });
    const p = palmOf(vik, 'L'); pens.forEach((o, i) => at(o, p.x - 0.045 + 0.05 * i + shake(t * 1.3 + i * 2, 0.008), p.y + 0.08, p.z - 0.09, PI, 1.05, 0.1, (i ? -1 : 1) * (0.05 + 0.1 * Math.abs(Sn(t * 26))))); breath(t, mouthOf(vik), 1, 0.9, [-0.75, -0.12]);
    light(t, 0, 1.3, 3.7, { size: 4, k: 2.9, color: '#ffe0c0', face: [-0.7, 0.7, -1.7], key: [-4, 8, -7], rimDir: [4, 5, 9], dust: 0 }); A.cam(t, [lerp(-0.66, -0.54, k), lerp(0.98, 1.02, k), lerp(2.02, 2.14, k)], [0.0, 1.4, 4.0], { fov: 52, loose: 0.01, roll: 0.03 }); return look(t, { vig: 0.5 });
  });

  // v1  "Go on. Ask." Seen from the gate's eyes: a small person looks up, holds the bag like a cushion and shuts his eyes.
  const brave = (t, { x = 0, z = 2.1, yaw = PI, face, hx = 0, bagK = 1, pose = {} } = {}) => { vik.wear({ scarf: true }); A.put(vik, t, { x, z, yaw, pose: { ...poseOf('stand', t), ...slack, headX: hx, ...pose }, face }); if (!bagK) return; onTorso(bag, vik, 0, 0.37 + shake(t, 0.004), 0.34, -0.06, 0, 0, 0.94); for (const [k, s] of [['L', 1], ['R', -1]]) grab(vik, k, bag.localToWorld(V(s * 0.15, 0.02 - 0.08 * s, 0.07)), { out: 1.1 }); };
  S(T('v1'), T('n11'), (t, k, q) => {
    yard(t, FOG, { ...wet, outside: false }); haze(t, 1.0, '#c4d0f0', 4.2, 5); heaps.at((i) => stone5[i]); const shut = go(q, 0.95, 1.12); brave(t, { hx: -0.42 + 0.1 * shut, face: shut > 0.5 ? { mouth: 'flat', eyes: 0.06, brow: -0.7, browY: 0.3 } : { mouth: 'worry', eyes: 1.0, brow: -0.6, browY: 0.4, lookY: -0.35 } }); breath(t, mouthOf(vik), 1, 1, [0.85, -0.1]);
    light(t, 0, 1.4, 2.0, { size: 4, k: 2.9, color: '#ffe0c0', face: [0.7, 1.6, -1.5], key: [-4, 8, -7], rimDir: [4, 5, 9], dust: 0 }); A.cam(t, [lerp(0.5, 0.4, k), lerp(2.95, 2.85, k), lerp(-0.1, 0.04, k)], [0, 1.33, 2.02], { fov: 50, loose: 0.008, roll: 0.04 }); return look(t, { vig: 0.5 });
  });

  // 11  The eyes open and look: his hands, his elbow, the pencil. A hard question starts to come, and is swallowed.
  const c11 = T('g1'); S(T('n11'), c11, (t, k, q) => {
    const warm = go(q, 1.6, 2.8); yard(t, blend(FOG, WARMFOG, 0.5 * warm), wet); haze(t, 0.6, '#c4d0f0', 0.4, 1.4); lamp.at(t, { bend: 1, k: 1.1, beam: 0.26 }); heaps.at((i) => stone5[i]); const op = go(q, 0.0, 0.6), a = go(q, 0.62, 0.78), b = go(q, 0.98, 1.12), c = go(q, 1.7, 1.95), eye = [lerp(lerp(lerp(-0.1, 0.24, a), -0.2, b), 0.0, c), lerp(lerp(lerp(-0.42, -0.2, a), 0.0, b), -0.22, c)], hard = 0.34 * go(q, 0.85, 1.2) * (1 - go(q, 1.55, 1.95));
    G.at(t, { lids: lerp(0.0, 0.74, op) + 0.12 * go(q, 1.2, 1.4) - 0.16 * c, low: 0.55 * c, brow: lerp(0.35, -0.85, go(q, 1.2, 2.0)), browY: 0.35 * c, look: eye, lean: 0.03, jaw: 0.5 * go(q, 0.8, 1.0) * (1 - go(q, 1.8, 2.05)) + 0.1 * bump(q, 2.05, 2.35), paper: 'hard', L: hard, glow: 0.62, blink: false, sway: 0.4 });
    light(t, 0, 1.9, 0.8, { size: 5, k: 2.2 + 2.2 * warm, color: '#ffcf9a', face: [1.5, 0.5, 2.4], key: [-5, 9, 6], rimDir: [-4, 6, -9], dust: 0 }); A.cam(t, [0.0, 1.72, lerp(6.9, 6.05, smooth(k))], [0, 1.72, 0], { fov: 42, loose: 0.006 }); return look(t, { vig: 0.5, bloom: 0.55 });
  });
  // g1  "What is two plus two?" There are no options.
  S(c11, T('n12'), (t, k, q) => {
    yard(t, blend(FOG, WARMFOG, lerp(0.5, 1, k)), { ...wet, edge: '#ffcfa0' }); haze(t, 0.5, '#e0d0e0', 0.4, 1.2); lamp.at(t, { bend: 1, k: 1.15, beam: 0.2 }); heaps.at((i) => stone5[i]); const say = A.saying('gate', t) ? 1 : 0; G.at(t, { lids: 0.6, low: 0.6, brow: -0.95, browY: 0.4, look: V(0, 1.45, 2.6), lean: 0.05, jaw: 0.16 + (say ? 0.32 + 0.22 * Sn(t * 17) : 0) + 0.12 * go(q, 0.9, 1.2), paper: 'easy', L: go(q, 0.35, 1.25), glow: 0.68, blink: false, sway: 0.4, lit: 0.26 });
    light(t, 0, 1.6, 0.6, { size: 4.5, k: lerp(4.2, 6, k), color: '#ffc88e', face: [1.2, 0.3, 2.0], key: [-5, 9, 6], dust: 0 }); A.cam(t, [lerp(-0.95, -0.82, k), 1.4, lerp(5.3, 5.0, k)], [-0.08, 1.66, 0.1], { fov: 44, loose: 0.006 }); return look(t, { vig: 0.48, bloom: 0.55 });
  });

  // 12a He opens his eyes. The lamp is beside his face; it has come all the way down.
  const c12 = W('n12', 0.52), warmFog = (t, k = 1) => yard(t, blend(WARMFOG, FIRST, 0.3 * k), { ...wet, edge: '#ffcfa0' });
  S(T('n12'), c12, (t, k, q) => {
    yard(t, { ...blend(WARMFOG, FIRST, 0.4), fogD: 0.018, hemiK: 0.44 }, { ...wet, edge: '#ffcfa0' }); haze(t, 0.35, '#e8d8e0', 0.6, 4); const op = go(q, 0.12, 0.3), tn = go(q, 0.35, 0.95); lamp.at(t, { bend: 1, k: 1, beam: 0.05, aim: V(0.9, 0.9, 2.0) }); brave(t, { x: 0.05, z: 2.1, yaw: PI - 0.55 - 0.35 * tn, hx: -0.02, face: { mouth: tn > 0.7 ? 'sip' : 'flat', eyes: lerp(0.08, 1.12, op), brow: -0.45, browY: 0.7 * tn, lookX: 0.0, lookY: -0.2 * tn } }); vik.head.rotation.set(-0.08 - 0.1 * tn, lerp(0, -0.6, tn), 0.05 * tn); at(tent, P.TENT.x, 0, P.TENT.z, 0.5, 1); G.at(t, { lids: 0.5, brow: -0.8, look: V(0, 1.4, 2.2), glow: 0.6, blink: false });
    light(t, 0.1, 1.5, 2.1, { size: 4, k: 2.6, color: '#ffc68a', face: [1.5, -0.15, 1.0], key: [6, 9, 3], rimDir: [-8, 5, 2], dust: 0.3 }); A.cam(t, [lerp(4.05, 3.85, k), 1.6, lerp(3.25, 3.1, k)], [0.3, 1.6, 2.06], { fov: 40, loose: 0.008 }); return look(t, { vig: 0.45, bloom: 0.6 });
  });
  // 12b Lamp, stone, papers in order, and a gate that looks away.
  S(c12, T('v2'), (t, k, q) => {
    warmFog(t, 1); haze(t, 0.5, '#e8d8e0', -1, 2.4); lamp.at(t, { bend: 1, k: 1.25, beam: 0.36 }); heaps.at((i) => stone5[i]); at(book, P.STONE.x, 0.5, P.STONE.z, -0.2, 0.9, 0.0); const shy = go(q, 0.5, 0.8); G.at(t, { lids: [0.5, 0.46], low: 0.6, brow: -0.9, browY: 0.3, look: [lerp(0.1, -0.6, shy), lerp(-0.2, 0.3, shy)], glow: 0.65, blink: false });
    light(t, 0.6, 1.2, 1.8, { size: 6, k: 3.6, color: '#ffc68a', face: [0.6, 0.9, 1.0], key: [-5, 9, 6], rimDir: [4, 6, -8], dust: 0.4 }); A.cam(t, [lerp(-0.3, -0.1, k), 1.7, lerp(8.3, 7.8, k)], [0.34, 1.7, 1.2], { fov: 44, loose: 0.008 }); return look(t, { vig: 0.45, bloom: 0.6 });
  });

  // v2  "Four." Four fingers as well, to be safe.
  S(T('v2'), T('g2'), (t, k, q) => {
    yard(t, blend(WARMFOG, FIRST, 0.4), { ...wet, outside: false, edge: '#ffcfa0' }); haze(t, 0.9, '#f0dcd8', 4.4, 5); const up = pop(q, 0.02, 0.22), laugh = go(q, 0.5, 0.7); brave(t, { bagK: 0, hx: -0.04 - 0.1 * laugh, pose: { headZ: 0.07 * laugh, lift: 0.012 * Math.abs(Sn(t * 16)) * laugh }, face: laugh > 0.4 ? { mouth: 'grin', eyes: 0.5, brow: -0.5, browY: 0.7, blush: 0.8 } : { mouth: 'grin', eyes: 1.05, brow: -0.5, browY: 0.7, blush: 0.5 } }); onTorso(bag, vik, 0.12, 0.24, 0.33, -0.06, 0, 0.1, 0.9); grab(vik, 'L', bag.localToWorld(V(0.13, 0.0, 0.07)), { out: 1.0 });
    const h = V(0.43, lerp(1.15, 1.42, up), 1.72); grab(vik, 'R', h.clone().add(V(0, -0.06, 0.02)), { out: 0.9 }); at(four, h.x, h.y + 0.03, h.z - 0.02, PI + 0.15, 1.12, -0.05, 0.06 * Sn(t * 9)).up(4); at(pens[0], h.x + 0.01, h.y + 0.16, h.z - 0.07, PI, 0.9, 0, 0.9); breath(t, mouthOf(vik), 1.5, 1.2, [-0.75, -0.12]);
    light(t, 0.1, 1.4, 1.9, { size: 4, k: 3.6, color: '#ffcf9a', face: [0.8, 0.5, -1.5], key: [4, 8, -7], rimDir: [-4, 5, 9], dust: 0.3 }); A.cam(t, [lerp(0.02, 0.05, k), 1.46, lerp(-0.62, -0.45, k)], [0.1, 1.42, 2.0], { fov: 42, loose: 0.01 }); return look(t, { vig: 0.42, bloom: 0.55 });
  });

  // g2  Both wings open until they touch the walls. First sun through the fog, and Vikram small in the middle.
  S(T('g2'), T('n13'), (t, k, q) => {
    const op = go(q, 0.1, 1.75), p = blend(blend(WARMFOG, FIRST, 0.3), FIRST, op); yard(t, p, { night: lerp(0.5, 0.15, op), rooms: 0, wet: 0.55, edge: '#ffb070', ek: 0.6 }); haze(t, 0.5, '#ffc49a', -5, 6); const eye = [0.0, lerp(1.62, 1.7, k), lerp(10.3, 9.7, k)]; sun.at(V(0.1, 10.4, -70), 4.6 * (0.75 + 0.25 * op), V(...eye), t, 0.1 + 0.36 * op); vik.wear({ scarf: true, bag: true }); const z = 2.7 - 0.85 * go(q, 1.1, 2.75); A.put(vik, t, { x: 0, z, yaw: PI, pose: { ...(q > 1.1 ? mix(poseOf('stand', t), stride(t * 0.8), go(q, 1.1, 1.4)) : poseOf('stand', t)), armL: [0.05, 0.16, 0], armR: [0.05, 0.16, 0], headX: -0.1 }, face: 'calm' }); inHand(bag, vik, 'L', 0, 0, 0, 0.9, V(0, -0.36, 0.05));
    const ang = 1.46 * op; G.at(t, { open: ang, turn: -ang * 0.55, lids: 0.62, low: 0.7, brow: -0.8, browY: 0.5, look: V(0, 1.5, z), jaw: A.saying('gate', t) ? 0.4 + 0.25 * Sn(t * 17) : 0.1, glow: 0.6, blink: false }); lamp.at(t, { bend: lerp(1, 0.86, op), k: 0.7, beam: 0.16 }); heaps.at((i) => stone5[i]); at(tent, P.TENT.x - 0.1, 0, P.TENT.z, 0.5, 1);
    dev.wear({ beard: 1, scarf: true }); const u = go(q, 1.2, 2.7), tip = Math.abs(Sn(t * 6)); A.put(dev, t, { x: lerp(-1.65, -0.98, u), z: lerp(3.7, 3.3, u), yaw: lerp(2.2, PI - 0.25, u), pose: { ...poseOf('sneak', t * 0.8), headY: 0.35 }, face: { mouth: 'sip', eyes: 1.1, browY: 0.6 } }); grab(dev, 'L', [dev.root.position.x - 0.42, 1.02 + 0.03 * tip, dev.root.position.z - 0.18]); hangCan(dev, 'L', 0.4); if (q < 0.9) dev.root.visible = can.visible = false; birds.at(t - T('g2'), V(-9, 11, -40), V(4.2, 0.5, 0), 1.0); speck(t, 0, 1.8, 3, 3, op, '#ffd890');
    light(t, 0, 1.4, 2.4, { size: 8, k: 1.5, color: '#ffd8b0', face: [0.4, 1.4, 4], key: [0.8, 5.5, -11], rimDir: [0, 5, -12], dust: 0.6 }); A.cam(t, eye, [0.08, lerp(1.9, 2.04, k), 0], { fov: 47, loose: 0.006 }); return look(t, { exposure: 0.98, bloom: 0.42, vig: 0.42 });
  });

  // 13a On the road he takes something out of his pocket and taps.
  const e13 = W('n13', 0.55), f13 = Math.max(T('n13') + 3.0, W('n13', 1) + 0.45), taps = [0.12, 0.34, 0.56, 0.82].map((d) => e13 + d); const morning = (t, o = {}) => yard(t, MORN, { night: 0.1, rooms: 0, wet: 0.4, edge: '#ffd9a0', ek: 0.5, ...o });
  S(T('n13'), e13, (t, k, q) => {
    morning(t); haze(t, 0.45, '#ffe6c0', -9, 6); const z = -3.4 - 1.25 * q; vik.wear({ scarf: true, bag: true }); A.put(vik, t, { x: 0.1, z, yaw: PI, pose: { ...stride(t * 1.05), headX: 0.2 }, face: { mouth: 'flat', eyes: 0.85, browY: 0.4, lookY: 0.6 } }); const out = go(q, 0.1, 0.55), c = V(0.06, lerp(0.75, 1.14, out), z - lerp(0.22, 0.42, out)); at(calc, c.x, c.y, c.z, 0, 0.72, -0.75); grab(vik, 'L', [c.x - 0.15, c.y - 0.04, c.z + 0.04], { out: 0.7 }); grab(vik, 'R', [c.x + 0.12, c.y + 0.02 + 0.03 * Sn(t * 14), c.z + 0.1], { out: 0.8 });
    G.at(t, { open: 1.3, side: -1, turn: -0.9, lids: 0.6, low: 0.5, brow: -0.7, look: V(0.1, 1.4, z), glow: 0.4, blink: false }); lamp.at(t, { bend: 0.86, k: 0.3, beam: 0 }); light(t, 0.1, 1.4, z, { size: 6, k: 3.4, color: '#ffe0b4', face: [0.7, 0.9, -2.6], key: [3, 7, -10], rimDir: [-4, 6, 9] }); A.cam(t, [lerp(0.95, 0.75, k), 1.38, z - lerp(3.9, 3.6, k)], [0.14, 1.42, z], { fov: 44 }); return look(t);
  });
  // 13b Two plus two. Four. He nods.
  S(e13, f13, (t, k, q) => {
    morning(t, { inside: false }); haze(t, 0.45, '#ffe6c0', -14, 6); const z = -6.4, n = taps.filter((a) => t >= a).length, hit = n ? Math.exp(-(t - taps[n - 1]) * 14) : 0, nod = bump(q, 1.12, 1.4) + 0.6 * bump(q, 1.4, 1.65); vik.wear({ scarf: true }); A.put(vik, t, { x: -0.2, z, yaw: PI - 0.25, pose: { ...poseOf('stand', t), ...slack, headX: 0.3 + 0.26 * nod, headY: -0.2 }, face: 'calm' }); const c = V(0.2, 1.2, z - 0.6); at(calc, c.x, c.y, c.z, 0.16, 1.0, -0.6).show(['', '2', '2+', '2+2', '2+2=4'][n]); calc.eq.position.z = 0.035 - (n === 4 ? 0.02 * hit : 0); calc.two.position.z = 0.035 - (n === 1 || n === 3 ? 0.02 * hit : 0); calc.updateMatrixWorld(true);
    grab(vik, 'L', calc.localToWorld(V(-0.23, -0.08, 0)), { out: 0.8 }); const key = calc.localToWorld(n < 3 ? V(0.09, -0.06, 0.1 - 0.05 * hit) : V(0.16, -0.27, 0.09 - 0.05 * hit)); grab(vik, 'R', key, { out: 0.9 }); sun.at(V(-5, 13, -78), 5, V(0.6, 1.7, z + 1), t, 0.8); G.g.visible = false;
    light(t, 0.2, 1.3, z - 0.3, { size: 4, k: 2.6, color: '#ffe0b4', face: [0.6, 1.0, 1.0], key: [3, 7, -8], rimDir: [-3, 5, -9] }); A.cam(t, [lerp(0.68, 0.62, k), lerp(2.12, 2.06, k), z + lerp(0.62, 0.54, k)], [0.13, 1.3, z - 0.61], { fov: 46 }); return look(t);
  });
  // 13c He goes on into the sun. Dev lifts a full can like a cup; the gate shuts its eyes and looks for a cloth.
  S(f13, LAST + 1, (t, k0, q) => {
    const k = clamp(q / (LAST - f13)); morning(t); haze(t, 0.5, '#ffe6c0', -8, 7); const z = -8.3 - 0.72 * q; vik.wear({ scarf: true, bag: true }); A.put(vik, t, { x: 0.82, z, yaw: PI, pose: { ...stride(t * 0.72), headX: -0.04 + 0.16 * bump(q, 0.15, 0.6) }, face: { mouth: 'grin', eyes: 0.9, brow: -0.3, browY: 0.5, blush: 0.6 } }); inHand(calc, vik, 'L', -0.2, 0, 0, 0.6, V(0, -0.14, 0.05)).show('2+2=4'); breath(t, mouthOf(vik), 0.6, 0.8, [0.2, 0.3]);
    dev.wear({ beard: 1, scarf: true }); const up = pop(q, 0.25, 0.4), hop = 0.06 * Math.abs(Sn(t * 7)) * up; can.full(true); A.put(dev, t, { x: -0.72, y: hop, z: -7.6, yaw: PI - 0.12, pose: { ...poseOf('stand', t), ...slack, headX: -0.1 }, face: { mouth: 'grin', eyes: 0.8, browY: 0.9, blush: 0.8 } }); const c = V(-0.72, lerp(1.0, 1.95, up) + hop, -7.74); at(can, c.x, c.y, c.z, PI, 1.05); can.h.rotation.x = -1.3; grab(dev, 'L', [c.x - 0.17, c.y + 0.03, c.z], { out: 0.9 }); grab(dev, 'R', [c.x + 0.17, c.y + 0.03, c.z], { out: 0.9 });
    A.put(seller, t, { x: -1.62, z: -7.0, yaw: PI + 0.5, pose: { ...poseOf('stand', t), ...slack, armR: [1.5 + 0.5 * Sn(t * 12), 0.2, -0.5], armL: [1.5 + 0.5 * Sn(t * 12), 0.2, -0.5], elbowL: 0.9, elbowR: 0.9 }, face: { mouth: 'grin', eyes: 0.9 } }); const cl = go(q, 0.7, 1.4), seek = go(q, 1.3, 1.7); G.at(t, { open: 0.9 - 0.5 * go(q, 0.2, 1.3), side: -1, turn: [-0.6, 0.6], lids: [0.62 * (1 - cl), 0.62 * (1 - cl) + 0.3 * seek], low: 0.6, brow: -0.95, browY: 0.4, look: V(1.3, 1.2, -1.5), tear: go(q, 0.5, 1.8), glow: 0.45, blink: false });
    at(rag, 1.05 + 0.1 * Sn(t * 5), 2.35 + 0.08 * Sn(t * 7), -1.25, PI + 0.3, 1.0 * go(q, 1.5, 1.9) + 0.001, 0, 0.2 * Sn(t * 6)).wave(t); lamp.at(t, { bend: 0.86, k: 0.3, beam: 0 }); birds.at(q, V(-6, 9, 10), V(3, 0.4, -1), 0.8); light(t, 0, 1.4, -8.4, { size: 8, k: 3.4, color: '#ffe0b4', face: [0.8, 1.0, -3.2], key: [3, 7, -10], rimDir: [-4, 6, 9] }); A.cam(t, [lerp(0.3, 0.2, k), 2.35, z - 5.1], [0.02, 1.86, -7], { fov: 46 }); return look(t);
  });
  return A.reel();
}
// A look over the shoulder that never breaks the neck.
const turnTo = (w, k) => { w.head.rotation.y = 0.3 * k; w.head.rotation.x = -0.08; };
