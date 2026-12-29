// Places for conversations: a podcast studio, a kitchen at home, and a hostel cut open like a doll's house.
// Same contract as sets.js: { g, spots, wide, lamps, tops, texts, h, sky, indoor }.
import * as THREE from 'three';
import { rng, mat, group, glow } from './lib.js';
import { Batch, tree, lamp } from './world.js';
import { model } from './models.js';
import { shell, windowPane, seat, wood, dark, steel, cloth, paint, sign, bulbsOn } from './sets.js';

const PI = Math.PI, H = PI / 2;
const books = (b, x, y, z, n, seed, ry = 0) => { const r = rng(seed), C = ['#a8443c', '#3d6fa8', '#d0983a', '#2f7f63', '#7C3AED', '#c9bfe0']; let u = 0; for (let i = 0; i < n; i++) { const w = 0.06 + r() * 0.05, h = 0.32 + r() * 0.14; b.box(mat(C[Math.floor(r() * 6)], { rough: 0.8, rimS: 0.1 }), w - 0.008, h, 0.26, x + Math.cos(ry) * (u + w / 2), y + h / 2, z - Math.sin(ry) * (u + w / 2), ry); u += w; } };
const plant = (b, x, y, z, s = 1, seed = 1) => { b.add(new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.34 * s, 14), mat('#c56a42', { rough: 0.8 }), x, y + 0.17 * s, z); const r = rng(seed); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.1 + r() * 0.22; b.add(new THREE.IcosahedronGeometry((0.15 + r() * 0.09) * s, 0), mat(i % 3 ? '#2f7f55' : '#3f9a63', { rough: 0.9 }), x + Math.cos(a) * q * s, y + (0.45 + i * 0.065) * s, z + Math.sin(a) * q * s); } };

export function podcast(scene) {
  const g = group(scene), b = new Batch(); shell(g, 9, 8, 4.2, { wall: '#3b2a63', side: '#33245a', floor: '#3a2b45', ceil: '#1f1738', skirt: '#1c1336' });
  // acoustic foam: two fields of small wedges, with the neon sign between them
  const foam = [mat('#2a1d4c', { rough: 1, rimS: 0.15 }), mat('#4a3388', { rough: 1, rimS: 0.15 })];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) b.box(foam[(i + j) % 2], 0.5, 0.5, (i + j) % 2 ? 0.16 : 0.1, s * (2.25 + i * 0.54), 0.95 + j * 0.54, -3.92);
  const neon = sign(g, 2.7, 1.35, 0, 2.85, -3.9, 0, { bg: '#1d1238', fg: '#f3ddff', accent: '#ff7ac0', size: 210, h: 512 }, 'THE/*LOOP*', 0.62); for (const [w, h, x, y] of [[2.9, 0.05, 0, 3.55], [2.9, 0.05, 0, 2.15], [0.05, 1.45, -1.45, 2.85], [0.05, 1.45, 1.45, 2.85]]) b.box(glow('#c77dff', 1.9), w, h, 0.05, x, y, -3.86);
  b.box(wood(), 2.6, 0.08, 0.36, 0, 1.45, -3.78); books(b, -1.2, 1.49, -3.78, 9, 5); books(b, 0.35, 1.49, -3.78, 5, 8); plant(b, 1.0, 1.49, -3.76, 0.62, 4);
  plant(b, -3.5, 0, -2.9, 1.5, 2); plant(b, 3.6, 0, -2.6, 1.35, 3); model('guitar', g, 2.75, 0, -3.35, -0.35, 1.45);
  b.add(new THREE.CylinderGeometry(2.1, 2.1, 0.02, 48), cloth('#6a3aa8'), 0, 0.012, 0.25); b.add(new THREE.CylinderGeometry(1.85, 1.85, 0.022, 48), cloth('#e0a63a'), 0, 0.013, 0.25); b.add(new THREE.CylinderGeometry(1.78, 1.78, 0.024, 48), cloth('#4a2a86'), 0, 0.014, 0.25);
  for (const s of [-1, 1]) model('armchair', g, s * 0.95, 0.03, -0.02, -s * 1.0, 1);
  b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 36), wood(), 0, 0.66, 0.72); b.add(new THREE.CylinderGeometry(0.05, 0.07, 0.64, 14), dark(), 0, 0.33, 0.72); b.add(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 24), dark(), 0, 0.03, 0.72);
  model('podmic', g, -0.27, 0.685, 0.7, -2.0, 0.86); model('podmic', g, 0.27, 0.685, 0.7, 2.0, 0.86);
  // floor lamp and a string of bulbs
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 2.5, 8), dark(), -2.55, 1.25, -1.9); b.add(new THREE.ConeGeometry(0.34, 0.4, 20, 1, true), mat('#f0c987', { rough: 0.7, emissive: '#ffb765', ei: 0.9 }), -2.55, 2.6, -1.9); b.add(new THREE.SphereGeometry(0.1, 12, 8), glow('#ffe0a8', 2.2), -2.55, 2.5, -1.9);
  bulbsOn(b, [[-4.4, 4.0, -3.4], [0, 4.0, -3.0], [4.4, 4.0, -3.4]], 13, 0.4, [glow('#ffce7a', 1.8), glow('#c79bff', 1.7)]); b.build(g);
  return { g, indoor: true, h: 4.2, texts: { neon }, spots: { host: [-0.9, 0.06, 1.0, 'sit'], guest: [0.9, 0.06, -1.0, 'sit'], behind: [0, -2.2, 0, 'stand'] }, wide: [[0.25, 1.9, 6.3], [0, 1.4, -1], 50], reverse: [[-1.9, 1.7, 3.4], [0.5, 1.35, -0.6], 50], lamps: [[-2.4, 2.4, -1.6], [0, 2.7, -3.0, '#c77dff'], [2.6, 2.6, -1.4, '#ff9ec4']], tops: { table: [0, 0.69, 0.72], tableF: [0.02, 0.69, 1.0] } };
}

export function home(scene) {
  const g = group(scene), b = new Batch(); shell(g, 7.6, 7, 4, { wall: '#d9a870', side: '#cf9a66', floor: '#8a5a48', ceil: '#9a7a5e', skirt: '#a5623f' });
  const tile = [mat('#efe2c8', { rough: 0.35, rimS: 0 }), mat('#dcc6a0', { rough: 0.35, rimS: 0 })]; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) b.box(tile[(i + j) % 2], 0.4, 0.4, 0.03, -2.75 + i * 0.42, 1.38 + j * 0.42, -3.47);
  b.box(mat('#6b3f2e', { rough: 0.6 }), 6.4, 1.0, 0.9, 0.2, 0.5, -3.05); b.box(mat('#3a3440', { rough: 0.2, metal: 0.3 }), 6.5, 0.08, 1.0, 0.2, 1.04, -3.02); for (let i = 0; i < 5; i++) b.box(mat('#8a5540', { rough: 0.6 }), 1.1, 0.78, 0.04, -2.25 + i * 1.22, 0.52, -2.58);
  model('cooker', g, -0.9, 1.08, -2.95, 0, 1.25); b.box(wood(), 3.6, 0.07, 0.4, 0.6, 3.15, -3.28); // steel tins on a shelf
  for (let i = 0; i < 6; i++) { const s = 0.9 - (i % 3) * 0.16; b.add(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.42 * s, 20), steel(), -0.9 + i * 0.58, 3.19 + 0.21 * s, -3.27); b.add(new THREE.SphereGeometry(0.03, 8, 6), dark(), -0.9 + i * 0.58, 3.2 + 0.43 * s, -3.27); }
  for (let i = 0; i < 4; i++) { b.add(new THREE.CylinderGeometry(0.15, 0.13, 0.03, 20).rotateX(H), steel(), 1.35 + i * 0.36, 2.35, -3.42); b.box(steel(), 0.02, 0.36, 0.02, 1.35 + i * 0.36, 2.6, -3.42); } b.box(dark(), 1.6, 0.03, 0.03, 1.9, 2.8, -3.42);
  const pane = windowPane(g, 1.5, 1.4, -2.75, 2.75, -3.44, 0, '#7a4a2b'), clock = sign(g, 0.95, 0.5, 3.76, 2.95, -0.9, -H, { bg: '#1a1020', fg: '#ff8a5a', size: 210, h: 270 }, '11:47', 1.1), cal = sign(g, 0.75, 1.0, -3.76, 2.5, -0.8, H, { bg: '#fff6e2', fg: '#b3122e', accent: '#25143f', w: 380, h: 512, size: 110 }, 'DEC/*30*', 0.15);
  b.box(wood(), 2.1, 0.09, 1.15, 0, 1.0, 0.1); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(wood(), 0.09, 0.96, 0.09, i * 0.92, 0.48, 0.1 + j * 0.45); b.box(cloth('#c93a66'), 2.12, 0.02, 0.5, 0, 1.05, 0.1); seat(b, 0, -0.85, 0, wood()); seat(b, 1.55, 0.1, -H, wood());
  plant(b, 3.1, 0, -1.9, 1.2, 6); b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), dark(), 0, 3.55, 0); b.add(new THREE.ConeGeometry(0.4, 0.3, 24, 1, true), mat('#d8622a', { rough: 0.5, emissive: '#ff9a4a', ei: 0.35 }), 0, 3.0, 0); b.add(new THREE.SphereGeometry(0.11, 12, 8), glow('#ffe0a8', 2.2), 0, 2.92, 0); b.build(g);
  return { g, indoor: true, h: 4, pane, texts: { clock, cal }, spots: { table: [0, -0.82, 0, 'desk'], side: [1.5, 0.1, -H, 'desk'], stove: [-0.9, -2.0, PI, 'stand'], behind: [0.85, -1.35, -0.35, 'stand'], door: [-2.6, 0.4, H, 'stand'] }, wide: [[0.5, 2.2, 5.0], [0, 1.45, -1.2], 54], reverse: [[2.6, 2.0, 3.2], [-0.3, 1.3, -1], 54], lamps: [[0, 2.8, 0.1], [-0.9, 2.5, -2.4]], tops: { table: [0.5, 1.07, 0.2], tableL: [-0.5, 1.07, 0.2], mid: [0, 1.07, 0.3] } };
}

// The hostel, cut open: two rooms wide, three floors high. Room (column, floor) has its back wall at z = -3.4.
const COL = [-2.35, 2.35], FLOOR = 3.55, W = 4.5, D = 3.4, TOP = 3.3;
export function cutaway(scene) {
  const g = group(scene), b = new Batch(), lamps = [], spots = {}, tops = {};
  const LOOK = [['#7a6ab8', '#ffb765'], ['#3a3f86', '#7a6bff'], ['#a8785c', '#ffd08a'], ['#5f8a86', '#fff0c8'], ['#a05a6a', '#ff9a4a'], ['#5a6a9a', '#9fb4ff']];
  const brick = mat('#8d4a44', { rough: 0.95, normal: 'stone', ns: 0.5, rimS: 0.1 }), slab = mat('#d8c9b8', { rough: 0.8, rimS: 0.1 });
  for (let f = 0; f < 3; f++) for (let c = 0; c < 2; c++) {
    const n = f * 2 + c, x = COL[c], y = f * FLOOR, [wall, light] = LOOK[n], q = (px, pz, w, h, m, py, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(px, py, pz); o.rotation.y = ry; o.receiveShadow = true; g.add(o); };
    q(x, -D, W, TOP, paint(wall), y + TOP / 2, 0); q(x - W / 2, -D / 2, D, TOP, paint(wall), y + TOP / 2, H); q(x + W / 2, -D / 2, D, TOP, paint(wall), y + TOP / 2, -H);
    b.box(mat('#6b5560', { rough: 0.6, rimS: 0 }), W, 0.04, D, x, y + 0.01, -D / 2); b.box(mat('#3a2f55', { rimS: 0 }), W, 0.2, 0.03, x, y + 0.12, -D + 0.03);
    b.box(mat(n % 2 ? '#5b3f8e' : '#4a5a8e', { rough: 0.7, rimS: 0.2 }), 1.15, 2.5, 0.07, x + (c ? 1.45 : -1.45), y + 1.25, -D + 0.05); b.box(steel(), 0.08, 0.08, 0.08, x + (c ? 1.05 : -1.05), y + 1.25, -D + 0.12); lamps.push([x + (c ? -0.7 : 0.7), y + 2.55, -1.3, light]);
    b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), dark(), x, y + TOP - 0.3, -1.6); b.add(new THREE.SphereGeometry(0.09, 12, 8), glow(light, 2.1), x, y + TOP - 0.62, -1.6); // a bulb on a wire
    Object.assign(spots, { [`r${n}`]: [x, -1.7, 0, 'stand', y], [`r${n}L`]: [x - 0.62, -1.75, 0.35, 'stand', y], [`r${n}R`]: [x + 0.62, -1.75, -0.35, 'stand', y], [`r${n}door`]: [x + (c ? 1.45 : -1.45), -2.9, 0, 'stand', y], [`r${n}in`]: [x + (c ? 0.95 : -0.95), -2.0, c ? -0.5 : 0.5, 'stand', y] });
  }
  for (let f = 0; f <= 3; f++) { b.box(slab, W * 2 + 0.9, 0.25, D + 0.3, 0, f * FLOOR - 0.125, -D / 2 + 0.05); if (f < 3) { b.box(slab, 0.2, TOP, 0.12, 0, f * FLOOR + TOP / 2, 0.02); for (const s of [-1, 1]) b.box(brick, 0.35, TOP + 0.02, D + 0.2, s * (W + 0.27), f * FLOOR + TOP / 2, -D / 2); } }
  desks(b, g, spots, tops); roofAndYard(b, g); b.build(g);
  return { g, sky: true, spots, tops, lamps: lamps.slice(0, 3), lampsNear: (p) => [...lamps].sort((a, c) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(c[0] - p.x, c[1] - p.y)).slice(0, 3), wide: [[0, 5.6, 17], [0, 5.4, -2], 52], moon: [-11, 21, -40, 5] };
}
const table = (b, x, y, z, w, d = 0.7, top = 1.0) => { b.box(wood(), w, 0.07, d, x, y + top, z); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(dark(), 0.06, top, 0.06, x + i * (w / 2 - 0.08), y + top / 2, z + j * (d / 2 - 0.08)); };
const cot = (b, x, y, z, c) => { b.box(wood(), 2.3, 0.28, 1.05, x, y + 0.24, z); b.box(cloth(c), 2.24, 0.18, 1.0, x, y + 0.45, z); b.box(cloth('#efe8ff'), 0.45, 0.16, 0.8, x - 0.85, y + 0.6, z); };
function desks(b, g, spots, tops) {
  const at = (n) => [COL[n % 2], Math.floor(n / 2) * FLOOR];
  { const [x, y] = at(0); table(b, x, y, -1.05, 2.5); for (const s of [-1, 1]) { chair(b, x + s * 0.6, y, -1.85); spots[s < 0 ? 'studyL' : 'studyR'] = [x + s * 0.6, -1.82, -s * 0.2, 'desk', y]; } books(b, x - 1.2, y + 1.035, -1.0, 5, 3); books(b, x + 0.85, y + 1.035, -1.0, 4, 9); post(g, 'END SEM/*6 HRS*', x + 0.9, y + 2.2, '#ffd0c8'); post(g, 'SLEEP/IS A/*MYTH*', x - 0.1, y + 2.25, '#ffe27a'); tops.study = [x, y + 1.04, -0.95]; }
  { const [x, y] = at(1); table(b, x, y, -1.05, 1.9); chair(b, x, y, -1.85); spots.game = [x, -1.82, 0, 'type', y]; for (const [u, v, w, h] of [[0, 2.9, 4.2, 0.06], [-2.1, 1.6, 0.06, 2.6]]) b.box(glow('#a04bff', 1.7), w, h, 0.05, x + u, y + v, -D + 0.08); post(g, 'RANK/*BRONZE*', x - 0.75, y + 2.1, '#c8f0ff'); tops.game = [x, y + 1.04, -0.9]; tops.gameL = [x - 0.62, y + 1.04, -0.95, 22]; b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 14), mat('#38c6ff', { emissive: '#38c6ff', ei: 0.5 }), x + 0.75, y + 1.19, -1.0); }
  { const [x, y] = at(3); table(b, x, y, -1.05, 1.9); chair(b, x, y, -1.85); spots.cram = [x, -1.82, 0, 'desk', y]; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(mat(['#a8443c', '#3d6fa8', '#d0983a', '#2f7f63'][(i + (s > 0 ? 2 : 0)) % 4], { rough: 0.8 }), 0.42, 0.09, 0.3, x + s * 0.68, y + 1.08 + i * 0.092, -1.0, i * 0.12); post(g, 'RANK/*1*', x - 0.7, y + 2.15, '#fff2b8'); post(g, '9.8/*OR NOTHING*', x + 0.25, y + 2.2, '#d9c2ff'); tops.cram = [x, y + 1.04, -0.95]; }
  { const [x, y] = at(2); b.box(steel(), 2.1, 1.1, 0.05, x + 0.1, y + 2.38, -D + 0.07); sign(g, 1.98, 0.98, x + 0.1, y + 2.38, -D + 0.1, 0, { bg: '#dcdcea', fg: '#25143f', accent: '#d3232f', size: 130 }, 'UBER BUT/*LAUNDRY*', 0.02); b.box(cloth('#4a5a8e'), 0.9, 0.35, 0.8, x - 1.2, y + 0.2, -1.2, 0.4); b.box(cloth('#c2473d'), 0.5, 0.22, 0.5, x - 1.1, y + 0.46, -1.15, 0.9); b.box(cloth('#e0a63a'), 0.4, 0.16, 0.4, x - 1.3, y + 0.62, -1.2, 0.2); }
  { const [x, y] = at(4); table(b, x + 0.35, y, -1.15, 1.5, 0.7, 0.72); model('cooker', g, x + 0.35, y + 0.75, -1.15, 0, 1.0); spots.stirL = [x - 0.62, -1.3, 0.62, 'stand', y]; spots.stirR = [x + 1.32, -1.3, -0.62, 'stand', y]; spots.stirB = [x + 0.35, -2.25, 0, 'stand', y]; post(g, 'NO/COOKING/*IN ROOMS*', x + 0.55, y + 2.3, '#ffd0c8', 1.0, 1.0); tops.stove = [x + 0.55, y + 1.0, -1.15]; }
  { const [x, y] = at(5); cot(b, x - 0.55, y, -1.75, '#5b45a8'); spots.bed = [x - 0.4, -1.45, 0.12, 'sit', y]; post(g, 'WELCOME/*FRESHERS*', x - 0.9, y + 2.2, '#c8f0ff'); b.box(mat('#2f6d74'), 0.6, 0.75, 0.35, x - 1.75, y + 0.4, -0.75); tops.bed = [x + 0.4, y + 0.55, -1.4]; }
}
const chair = (b, x, y, z) => { b.box(wood(), 0.6, 0.07, 0.56, x, y + 0.42, z); b.box(wood(), 0.6, 0.6, 0.06, x, y + 0.85, z - 0.3); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(dark(), 0.05, 0.4, 0.05, x + i * 0.25, y + 0.2, z + j * 0.23); };
const post = (g, t, x, y, bg, w = 0.85, h = 0.8) => sign(g, w, h, x, y, -D + 0.06, 0, { bg, w: 400, h: 400, size: 96 }, t, 0.18);
function roofAndYard(b, g) {
  const y = 3 * FLOOR; b.box(mat('#d8c9b8', { rimS: 0.1 }), W * 2 + 1.2, 0.5, 0.25, 0, y + 0.25, 0.1); b.add(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 24), mat('#23203a', { rough: 0.5, rimS: 0.3 }), 3.3, y + 1.15, -1.7); b.add(new THREE.CylinderGeometry(0.3, 0.75, 0.25, 24), mat('#23203a', { rough: 0.5, rimS: 0.3 }), 3.3, y + 1.92, -1.7);
  sign(g, 4.6, 1.15, -0.9, y + 1.25, -0.2, 0, { bg: '#1d1238', fg: '#f3ddff', accent: '#ffce3a', size: 260 }, 'HOSTEL *LOOP*', 1.4); for (const s of [-1, 1]) b.box(dark(), 0.07, 0.9, 0.07, -0.9 + s * 2.1, y + 0.6, -0.25);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), mat('#2c4a3e', { rough: 1, normal: 'stone', ns: 0.4, rimS: 0 })); lawn.rotation.x = -H; lawn.position.set(0, -0.26, 0); lawn.receiveShadow = true; g.add(lawn); b.box(mat('#8a7f96', { rough: 0.9, rimS: 0 }), 11.5, 0.06, 2.2, 0, -0.22, 1.7);
  const glows = { bulb: glow('#ffcf8a', 1.9), sprites: [] }; lamp(b, g, -6.4, 0.8, glows); lamp(b, g, 6.4, 0.8, glows); [[-8.2, -3, 1.4], [8.4, -3.4, 1.5], [-12, -8, 1.6], [12.5, -9, 1.7]].forEach(([x, z, s], i) => tree(b, x, z, s, 80 + i));
}
