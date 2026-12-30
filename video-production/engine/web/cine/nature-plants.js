// Small plants, each one shape that is drawn many times: ferns, broad leaves, grass, flowers, vines, bamboo, palms, mushrooms, rocks.
import * as THREE from 'three';
import { rng, lerp, clamp } from '/lib.js';
import { CELL, LEAF, sprays, leaves, bark, rock } from './nature-textures.js';
import { Geo, V, tint, many, field } from './nature-geo.js';
import { growMat } from './nature-core.js';

const made = new Map(), keep = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
export const MAT = {
  spray: () => keep('spray', () => growMat('leaf', sprays(), { wind: true, lit: 1.15, gloss: 0.1 })),
  broad: () => keep('broad', () => growMat('leaf', leaves(), { wind: true, lit: 1.25, gloss: 0.34, flip: true })),
  plain: () => keep('plain', () => growMat('leaf', null, { wind: true, lit: 0.9, gloss: 0.12 })), // grass, petals, stalks: colour in the corners
  bark: () => keep('bark', () => growMat('bark', bark(), { wind: true, moss: 0.24, relief: 1.1 })),
  rock: () => keep('rock', () => growMat('rock', rock(), { moss: 0.12, relief: 0.8 })),
};
const LOW = tint('#ffffff', 0.34), MID = tint('#ffffff', 0.7), TOP = tint('#fffbe0', 1.12), STALK = tint('#4f6a2c'), GREEN = [lerp(LEAF.young[0], LEAF.young[2], 0.5), lerp(LEAF.young[1], LEAF.young[3], 0.3)]; // a plain green spot of the leaf atlas, for stalks

// Shapes, made once.
const SHAPE = {
  fern: () => { const g = new Geo(), r = rng(3); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + r() * 0.35, in_ = i % 3 === 0; g.leaf({ at: V(Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03), yaw: a, up0: in_ ? 1.42 : 1.15, up1: in_ ? 0.1 : -0.75, len: 0.72 + r() * 0.34, wid: 0.3, rect: LEAF.fern, segs: 4, fold: 0.22, roll: (r() - 0.5) * 0.6, c0: LOW, c1: TOP, flex1: 0.34, phase: r() }); } return g; },
  ear: () => { const g = new Geo(), r = rng(5); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r() * 0.6, h = 0.5 + r() * 0.55, out = 0.2 + r() * 0.3, top = V(Math.sin(a) * out, h, Math.cos(a) * out), ph = r(); g.tube([V(0, 0, 0), V(Math.sin(a) * out * 0.35, h * 0.6, Math.cos(a) * out * 0.35), top], (k) => 0.016 - k * 0.007, { sides: 4, rows: 3, c: (k) => STALK.map((x) => x * (0.4 + k * 0.7)), flex: (k) => k * 0.22, phase: ph, spot: GREEN }); g.leaf({ at: top.clone().add(V(-Math.sin(a) * 0.1, 0.05, -Math.cos(a) * 0.1)), yaw: a, up0: -0.05, up1: -1.05, len: 0.62 + r() * 0.22, wid: 0.58, rect: LEAF.ear, segs: 4, fold: 0.2, c0: MID, c1: TOP, flex0: 0.22, flex1: 0.32, phase: ph }); } return g; },
  banana: () => { const g = new Geo(), r = rng(7); g.tube([V(0, -0.1, 0), V(0.03, 0.7, 0), V(0.05, 1.35, 0.02)], (k) => 0.1 - k * 0.045, { sides: 7, rows: 4, c: (k) => tint('#7c8a45', 0.45 + k * 0.6), flex: (k) => k * 0.12, spot: GREEN }); for (let i = 0; i < 7; i++) { const a = i * 2.4 + r() * 0.4, k = i / 7; g.leaf({ at: V(0.04, 1.15 + k * 0.28, 0), yaw: a, up0: 1.1 + k * 0.3, up1: -0.75 + k * 0.7, len: 1.75 + r() * 0.5, wid: 0.52, rect: LEAF.banana, segs: 7, fold: 0.26, roll: (r() - 0.5) * 0.5, c0: MID, c1: TOP, flex0: 0.12, flex1: 0.42, phase: r() }); } return g; },
  shrub: () => { const g = new Geo(), r = rng(9); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * 0.5; g.leaf({ at: V(0, 0, 0), yaw: a, up0: 1.45 - r() * 0.3, up1: 0.35 - r() * 0.4, len: 0.8 + r() * 0.45, wid: 0.5, rect: CELL.shrub, segs: 3, fold: 0.15, roll: r() - 0.5, c0: LOW, c1: TOP, flex1: 0.3, phase: r() }); } return g; },
  young: () => { const g = new Geo(), r = rng(11); for (let i = 0; i < 8; i++) { const a = i * 2.4; g.leaf({ yaw: a, up0: 1.35 - r() * 0.35, up1: -0.2 - r() * 0.6, len: 0.4 + r() * 0.25, wid: 0.17, rect: LEAF.young, segs: 4, fold: 0.3, c0: LOW, c1: TOP, flex1: 0.24, phase: r() }); } return g; },
  grass: () => { const g = new Geo(), r = rng(13), a0 = tint('#1c3316'), a1 = tint('#748f4a'), a2 = tint('#aeb06a'); for (let i = 0; i < 11; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.16; g.blade({ at: V(Math.sin(a) * d, -0.02, Math.cos(a) * d), yaw: r() * 6.283, h: 0.2 + r() * 0.3, w: 0.007 + r() * 0.006, lean: 0.25 + r() * 0.6, c0: a0, c1: i % 4 ? a1 : a2, flex: 0.3, phase: r() }); } return g; },
  reed: () => { const g = new Geo(), r = rng(15), a0 = tint('#223818'), a1 = tint('#8f9d45'); for (let i = 0; i < 13; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.22; g.blade({ at: V(Math.sin(a) * d, -0.2, Math.cos(a) * d), yaw: r() * 6.283, h: 0.9 + r() * 0.8, w: 0.012 + r() * 0.008, lean: 0.12 + r() * 0.35, c0: a0, c1: a1, flex: 0.4, phase: r() }); } return g; },
  bamboo: () => { const g = new Geo(), r = rng(17); for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = 0.12 + r() * 0.42, h = 6 + r() * 3.5, lean = 0.5 + r() * 1.3, p = (k) => V(Math.sin(a) * (d + lean * k * k), h * k - 0.1, Math.cos(a) * (d + lean * k * k)), R = 0.035 + r() * 0.02, tone = tint(r() > 0.5 ? '#8d9a45' : '#6f8a3c'), rows = 30; g.tube(Array.from({ length: 8 }, (_, j) => p(j / 7)), (k) => R * (1 - k * 0.55) * (Math.round(k * rows) % 3 === 0 ? 1.22 : 1), { sides: 5, rows, c: (k) => tone.map((x) => x * (0.45 + k * 0.6) * (Math.round(k * rows) % 3 === 0 ? 1.5 : 1)), flex: (k) => k * k * 0.6, phase: r() }); g.bambooTop ||= []; for (let j = 0; j < 9; j++) { const k = 0.42 + j * 0.066; g.bambooTop.push([p(k), k, a]); } } return g; },
  vineCurtain: () => { const g = new Geo(); for (const a of [0, 1.57]) g.card({ at: V(0, 0, 0), w: 0.34, h: 1, rect: CELL.vine, yaw: a, flex: 0.34, hang: true, c: tint('#ffffff', 0.92) }); return g; },
  mushroom: () => { const g = new Geo(), r = rng(19), cap = (R, H) => new THREE.LatheGeometry([[0, H], [R * 0.45, H * 0.93], [R * 0.82, H * 0.6], [R, H * 0.1], [R * 0.94, 0], [R * 0.5, H * 0.16], [0.012, H * 0.25]].map(([x, y]) => new THREE.Vector2(x, y)), 14), top = tint('#a8764a'), rim = tint('#f0d9b4'), under = tint('#ffe9b0'); for (let i = 0; i < 5; i++) { const a = i * 2.2, d = i ? 0.05 + r() * 0.09 : 0, h = 0.07 + r() * 0.13, R = 0.035 + r() * 0.045, x = Math.sin(a) * d, z = Math.cos(a) * d; g.tube([V(x * 0.7, -0.03, z * 0.7), V(x, h * 0.6, z), V(x, h, z)], 0.0085, { sides: 5, rows: 2, c: (k) => tint('#e8dcc0', 0.5 + k * 0.6), glow: 0.12 }); g.shape(cap(R, R * 0.75), new THREE.Matrix4().makeRotationZ((r() - 0.5) * 0.35).setPosition(x, h - 0.01, z), (p, n) => (n.y < 0 ? under : top.map((v, j) => lerp(rim[j], v, clamp(n.y * 1.5 - 0.4)))), { glow: (p, n) => (n.y < 0.05 ? 0.75 : 0.03 + 0.2 * (1 - n.y) ** 2) }); } return g; },
};

// Flowers: petals from corners' colours only. The glow comes from inside.
const PETALS = {
  star: { n: 5, len: 0.055, wid: 0.034, up: 0.55, heads: 5, h: 0.3, spread: 0.13 }, bell: { n: 6, len: 0.085, wid: 0.042, up: 1.1, heads: 3, h: 0.42, spread: 0.12, droop: true },
  lily: { n: 6, len: 0.15, wid: 0.055, up: 0.85, heads: 1, h: 0.5, spread: 0.02 }, tuft: { n: 9, len: 0.03, wid: 0.012, up: 0.9, heads: 8, h: 0.24, spread: 0.15 },
};
function flower(kind, color, inner, glow) {
  const g = new Geo(), r = rng(23), q = PETALS[kind], outer = tint(color), core = tint(inner), stem = tint('#3f6326');
  for (let i = 0; i < q.heads; i++) {
    const a = i / q.heads * 6.283 + r(), d = q.spread * (0.4 + r() * 0.8), h = q.h * (0.65 + r() * 0.5), top = V(Math.sin(a) * d, h, Math.cos(a) * d), ph = r(); g.tube([V(0, -0.02, 0), V(Math.sin(a) * d * 0.3, h * 0.6, Math.cos(a) * d * 0.3), top], 0.004, { sides: 3, rows: 3, c: (k) => stem.map((x) => x * (0.5 + k * 0.7)), flex: (k) => k * 0.24, phase: ph });
    for (let p = 0; p < q.n; p++) { const b = p / q.n * 6.283 + a, open = q.droop ? -q.up : q.up; g.leaf({ at: top, yaw: b, up0: open, up1: open - (q.droop ? -0.75 : 0.95), len: q.len * (0.9 + r() * 0.2), wid: q.wid, segs: 2, fold: 0.3, c0: core, c1: outer, flex0: 0.24, flex1: 0.26, phase: ph, glow, glowTip: glow * 0.3, narrow: (k) => [0.35, 1, 0.12][Math.round(k * 2)], soft: 0.3 }); }
    if (i < 3) for (const s of [0, 2.4]) g.leaf({ at: V(0, 0, 0), yaw: a + s, up0: 0.95, up1: -0.1, len: 0.17 + r() * 0.08, wid: 0.045, segs: 2, fold: 0.3, c0: stem.map((x) => x * 0.4), c1: stem.map((x) => x * 1.5), flex1: 0.15, phase: ph, narrow: (k) => [0.4, 1, 0.05][Math.round(k * 2)] });
  }
  return g;
}

const MATE = { fern: 'broad', ear: 'broad', banana: 'broad', young: 'broad', shrub: 'spray', grass: 'plain', reed: 'plain', vineCurtain: 'spray', mushroom: 'plain' };
// plants('fern', [{x, y, z, s, yaw, c}]) : one draw call for all of them.
export function plants(kind, list, o = {}) { return many(keep('geo-' + kind, () => SHAPE[kind]().build()), MAT[MATE[kind]](), list, { cast: !['grass', 'mushroom'].includes(kind), seed: kind.length * 7, ...o }); }
// flowers([{x, y, z, s}], { kind: star | bell | lily | tuft, color, inner, glow: 0..1 })
export function flowers(list, { kind = 'star', color = '#dfe6ff', inner = '#fff2b0', glow = 0.5, ...o } = {}) { return many(flower(kind, color, inner, glow * 1.5).build(), MAT.plain(), list, { cast: false, seed: 29, vary: 0.12, ...o }); }
export function bamboo(list) {
  const g = keep('bamboo', () => { const b = SHAPE.bamboo(), l = new Geo(), r = rng(31); for (const [p, k, a] of b.bambooTop) l.card({ at: p.clone().add(V((r() - 0.5) * 0.5, -0.2, (r() - 0.5) * 0.5)), w: 1.05 + r() * 0.5, h: 1.15 + r() * 0.4, rect: CELL.bamboo, yaw: a + (r() - 0.5) * 2.6, pitch: (r() - 0.5) * 0.7, heart: V(0, 5, 0), c: tint('#ffffff', 0.6 + k * 0.6), flex: k * k * 0.6 + 0.05, phase: r() }); return [b.build(), l.build()]; }), G = new THREE.Group();
  G.add(many(g[0], MAT.plain(), list, { seed: 5 }), many(g[1], MAT.spray(), list, { seed: 5 })); return G;
}
// Coconut palms: ringed trunk, fronds that hang.
export function palms(list, { tall = 6.5 } = {}) {
  const [a, b] = keep('palm' + tall, () => { const t = new Geo(), f = new Geo(), r = rng(37), top = V(0.75, tall, 0.2); t.tube([V(0, -0.2, 0), V(0.08, tall * 0.3, 0), V(0.4, tall * 0.7, 0.12), top], (k, q, y) => (0.17 - k * 0.075) * (1 + 0.5 * Math.exp(-Math.max(0, y) * 3)) * (1 + 0.05 * (Math.round(k * 26) % 2)), { sides: 8, rows: 26, tall: 1.2, around: 2, c: (k) => tint('#d6cbb4', 0.5 + k * 0.5), flex: (k) => k * k * 0.3 });
    for (let i = 0; i < 17; i++) { const y = i * 2.4, k = i / 17; f.leaf({ at: top.clone(), yaw: y, up0: 0.15 + k * 1.15, up1: -1.25 + k * 0.75, len: 2.5 + r() * 0.6, wid: 0.95, rect: LEAF.palm, segs: 8, fold: -0.42, roll: (r() - 0.5) * 0.5, c0: MID, c1: TOP, flex0: 0.3, flex1: 0.6, phase: r() }); } return [t.build(), f.build()]; }), G = new THREE.Group();
  G.add(many(a, MAT.bark(), list, { seed: 6 }), many(b, MAT.broad(), list, { seed: 6 })); return G;
}
export function rocks(list, { seed = 41, detail = 3 } = {}) {
  const G = new THREE.Group(), kinds = 3; for (let k = 0; k < kinds; k++) { const mine = list.filter((_, i) => i % kinds === k); if (!mine.length) continue; G.add(many(keep('rock' + k + detail + '/' + seed, () => { const n = field(seed + k), g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, p = V(), key = new Map(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).normalize(); const cut = Math.max(Math.abs(p.x * 0.9 + p.z * 0.35), Math.abs(p.y), Math.abs(p.z * 0.95 - p.x * 0.3)), m = (0.78 / (0.35 + 0.65 * cut)) * (1 + n(p.x * 1.6 + p.y, p.z * 1.6 - p.y * 0.7, 3) * 0.34); p.multiplyScalar(m); p.y *= 0.72; P.setXYZ(i, p.x, p.y, p.z); } g.deleteAttribute('normal'); g.deleteAttribute('uv'); return smoothed(g, key); }), MAT.rock(), mine, { seed: 43 + k, vary: 0.16 })); }
  return G;
}
// One smooth stone or slab: `f(p)` moves the points of a ball.
export function stone(f, detail = 4, c = null) { const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, p = V(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).normalize(); f(p); P.setXYZ(i, p.x, p.y, p.z); } g.deleteAttribute('normal'); g.deleteAttribute('uv'); return smoothed(g, new Map(), c); }
function smoothed(g, key, c = null) { // joins equal points so that the light runs smoothly over the stone, darker at the foot
  const P = g.attributes.position, N = [], id = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((x) => x.toFixed(3)).join(); if (!key.has(k)) { key.set(k, N.length); N.push(V()); } id.push(key.get(k)); } const a = V(), b = V(), q = V(), e = V();
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); q.fromBufferAttribute(P, i + 2); e.crossVectors(b.sub(a), q.sub(a)); for (let j = 0; j < 3; j++) N[id[i + j]].add(e); } const geo = new Geo(); for (const n of N) n.normalize(); g.computeBoundingBox(); const { min, max } = g.boundingBox, seen = new Map();
  for (let i = 0; i < P.count; i++) { if (!seen.has(id[i])) { const p = V().fromBufferAttribute(P, i), k = clamp((p.y - min.y) / (max.y - min.y)); seen.set(id[i], geo.vert(p, N[id[i]], 0, 0, c || tint('#ffffff', 0.45 + 0.6 * k))); } geo.i.push(seen.get(id[i])); } return geo.build();
}
