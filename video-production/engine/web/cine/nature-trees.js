// Big trees: the banyan with buttress roots and aerial roots, a simple tree for the middle distance, painted tree lines far away.
import * as THREE from 'three';
import { rng, lerp, clamp, smooth } from '/lib.js';
import { CELL, sprays } from './nature-textures.js';
import { Geo, V, tint, many, solid, field } from './nature-geo.js';
import { growMat } from './nature-core.js';
import { MAT, plants, bamboo } from './nature-plants.js';

const shade = (k) => tint('#ffffff', k);
// Roots that run over the ground from the foot of a tree. `ground(x, z)` keeps them half in the earth.
export function rootsOver(g, { at, R, n = 7, reach = 3, seed = 1, ground, thick = 0.2, from = 0, to = 6.283 }) {
  const r = rng(seed); for (let i = 0; i < n; i++) {
    const a = lerp(from, to, (i + 0.5) / n) + (r() - 0.5) * 0.5, L = reach * (0.55 + r() * 0.7), w = thick * (0.6 + r() * 0.7), bend = (r() - 0.5) * 1.3, pts = [];
    for (let j = 0; j <= 9; j++) { const k = j / 9, d = R * 0.75 + L * k, q = a + bend * k * k + Math.sin(k * 9 + i) * 0.06, x = at.x + Math.sin(q) * d, z = at.z + Math.cos(q) * d; pts.push(V(x, ground(x, z) + w * (1 - k) * 0.55 - k * k * 0.1 + (j === 0 ? w * 1.6 : 0), z)); }
    g.tube(pts, (k, q) => w * (1 - k * 0.8) * (1 + Math.sin(q * 3 + k * 7) * 0.1), { sides: 7, rows: 13, tall: 0.45, around: 1, c: (k, q) => shade(0.62 + 0.4 * k) });
  }
}
// One banyan, made for its place. bark and crown are the Geo that collect it. `open` keeps aerial roots out of an angle [middle, half width].
export function banyan(barkG, crownG, { at, R = 0.9, H = 9, seed = 1, ground, lean = [0, 0], limbs = 6, spread = 4.5, cards = 130, hang = 14, open = null, roots = 7, reach = 3.2, up = 0.52, tone = 1, size = 2.1 }) {
  const r = rng(seed * 13 + 5), n = field(seed + 90), base = V(at.x, ground(at.x, at.z) - 0.25, at.z), butt = Array.from({ length: 6 }, (_, i) => [i / 6 * 6.283 + r() * 0.7, 0.5 + r() * 0.9, 0.24 + r() * 0.14]), trunk = (k) => V(base.x + lean[0] * k * k + Math.sin(k * 3 + seed) * 0.12, base.y + H * k, base.z + lean[1] * k * k);
  const round = (k, q, y) => { const h = Math.max(0, y - base.y), foot = Math.exp(-h * 1.15); let m = 1 - k * 0.42; for (const [a, b, w] of butt) { const d = Math.atan2(Math.sin(q - a), Math.cos(q - a)); m += b * foot * Math.exp(-((d / w) ** 2)) + 0.09 * Math.exp(-((d / (w * 1.4)) ** 2)) * (1 - k); } return R * m * (1 + n(Math.cos(q) * 1.6 + k * 4, Math.sin(q) * 1.6 + k * 3, 2) * 0.16); };
  barkG.tube(Array.from({ length: 6 }, (_, i) => trunk(i / 5)), round, { sides: 26, rows: 20, around: Math.max(1, Math.round(R * 2.2)), tall: 0.3, c: (k) => shade((0.6 + 0.4 * smooth(k * 5)) * tone) });
  if (roots) rootsOver(barkG, { at: V(at.x, 0, at.z), R: R * 1.25, n: roots, reach, seed: seed + 3, ground, thick: R * 0.24 });
  const heart = trunk(1).add(V(0, 0.4, 0)), tips = [];
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * 6.283 + r() * 0.7, k0 = up + r() * 0.35, p0 = trunk(k0), L = spread * (0.65 + r() * 0.5), rise = 1.1 + r() * 1.6, p = (k) => V(p0.x + Math.sin(a + k * 0.4) * L * k, p0.y + rise * Math.sin(k * 1.9) + Math.sin(k * 11 + i) * 0.1, p0.z + Math.cos(a + k * 0.4) * L * k), w = R * (0.3 + r() * 0.12);
    (barkG.high ||= new Geo()).tube(Array.from({ length: 7 }, (_, j) => p(j / 6)), (k, q) => w * (1 - k * 0.78) * (1 + 0.5 * Math.exp(-k * 14)) * (1 + Math.sin(q * 2 + k * 6) * 0.07), { sides: 8, rows: 12, tall: 0.4, c: (k) => shade(0.72 * tone) }); for (let j = 1; j <= 4; j++) tips.push([p(0.3 + j * 0.18), a]);
    for (let j = 0; j < hang / limbs; j++) { const k = 0.18 + r() * 0.72, q = p(k), dx = (r() - 0.5) * 0.3, dz = (r() - 0.5) * 0.3, gx = q.x + dx, gz = q.z + dz, angle = Math.atan2(gx - at.x, gz - at.z); if (open && Math.abs(Math.atan2(Math.sin(angle - open[0]), Math.cos(angle - open[0]))) < open[1]) continue; const down = r() > 0.45, end = down ? ground(gx, gz) - 0.1 : lerp(q.y, ground(gx, gz), 0.35 + r() * 0.45), w0 = down ? 0.025 + r() * r() * 0.13 : 0.014 + r() * 0.012, ph = r();
      for (let m = 0; m < (down ? 2 : 1); m++) barkG.tube([q.clone(), V(lerp(q.x, gx, 0.4) + (r() - 0.5) * 0.14, lerp(q.y, end, 0.35), lerp(q.z, gz, 0.4) + (r() - 0.5) * 0.14), V(gx + (r() - 0.5) * 0.12 * m, lerp(q.y, end, 0.72), gz + (r() - 0.5) * 0.12 * m), V(gx + m * 0.1, end, gz)], (s, qq, y) => w0 * (m ? 0.5 : 1) * (down ? 1 + 0.9 * smooth((s - 0.8) * 5) : 1 - s * 0.7), { sides: 5, rows: 9, tall: 0.6, c: (s) => shade(0.62 * tone), flex: (s) => (down ? Math.sin(s * Math.PI) * 0.12 : s * 0.34), phase: ph }); }
  }
  crown(crownG, { tips, heart, r, cards, size, spread, tone }); return { heart, tips };
}
function crown(g, { tips, heart, r, cards, size, spread, tone }) { // leaf clumps around the ends of the limbs, darker inside and below
  const low = V(heart.x, heart.y - spread * 0.5, heart.z); for (let i = 0; i < cards; i++) {
    const [p, a] = tips[Math.floor(r() * tips.length)], d = V(r() - 0.5, (r() - 0.3) * 0.8, r() - 0.5).multiplyScalar(size * 1.35), at = p.clone().add(d), out = clamp((at.y - heart.y) / 3 + 0.5), s = size * (0.65 + r() * 0.6), k = (0.42 + out * 0.6) * tone, warm = r();
    const far = Math.hypot(at.x - heart.x, at.z - heart.z) / (spread * 1.05); if (far > 1) { at.x = lerp(heart.x, at.x, 1 / far); at.z = lerp(heart.z, at.z, 1 / far); } // no clump may float beside the crown
    g.card({ at, w: s, h: s, rect: r() > 0.42 ? CELL.crown : CELL.peepal, yaw: r() * 6.283, pitch: (r() - 0.5) * 2.2, roll: r() * 6.283, heart: low, c: [k * (0.9 + warm * 0.25), k, k * (1 - warm * 0.2)], flex: 0.26 + r() * 0.12, phase: r() });
  }
}
// Trees of the middle distance, drawn many times: two forms with trunk and crown.
export function grove(list, { cards = 74 } = {}) {
  const G = new THREE.Group(); [0, 1].forEach((form) => { const mine = list.filter((_, i) => i % 2 === form); if (!mine.length) return; const b = new Geo(), l = new Geo(), r = rng(form + 61), H = 8.5, sway = (k) => V(Math.sin(k * 3 + form * 2) * 0.25, H * k - 0.2, Math.cos(k * 2.5) * 0.2), tips = [];
    b.tube([0, 0.25, 0.5, 0.75, 1].map(sway), (k, q, y) => 0.34 * (1 - k * 0.55) * (1 + 0.9 * Math.exp(-Math.max(0, y + 0.2) * 1.6) * (1 + 0.45 * Math.sin(q * 5))), { sides: 11, rows: 9, around: 1, tall: 0.35, c: (k) => shade(0.6 + k * 0.3) });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r(), k0 = 0.45 + i * 0.085, p0 = sway(k0), L = 1.7 + r() * 1.5, e = V(p0.x + Math.sin(a) * L, p0.y + 1 + r() * 1.2, p0.z + Math.cos(a) * L); b.tube([p0, p0.clone().lerp(e, 0.5).add(V(0, 0.35, 0)), e], (k) => 0.12 * (1 - k * 0.7), { sides: 5, rows: 4, c: () => shade(0.6) }); tips.push([p0.clone().lerp(e, 0.6), a], [e, a]); } tips.push([sway(1), 0]);
    crown(l, { tips, heart: sway(0.95), r, cards, size: 2.3, spread: 3.4, tone: 0.95 }); G.add(many(b, MAT.bark(), mine, { seed: 7 + form }), many(l, MAT.spray(), mine, { seed: 7 + form, cast: false })); }); return G;
}

// Far tree lines: three painted rings of crowns that take the colour of the mist, so they fit every hour.
const LINE = {
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
  fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform vec3 fogColor, hue; uniform float dark, wide, seed, tall, soft;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ float x = vUv.x * wide, y = vUv.y * tall, top = 0.0;
      for (int i = -1; i <= 1; i++) { float c = floor(x / 2.6) + float(i), r = h(vec2(c, 1.0)), w = 1.5 + r * 1.9, m = (c + 0.5 + (h(vec2(c, 2.0)) - 0.5) * 0.9) * 2.6, d = abs(x - m) / w; top = max(top, tall * (0.42 + r * 0.42) * sqrt(max(0.0, 1.0 - d * d)) + tall * 0.16); }
      top += (n(vec2(x, y) * 2.3) - 0.5) * 1.3 + (n(vec2(x, y) * 7.0) - 0.5) * 0.55; float a = smoothstep(0.0, 0.12 + soft, top - y); if (a < 0.02) discard;
      float leaf = n(vec2(x, y) * 3.1) * 0.6 + n(vec2(x, y) * 9.0) * 0.4, lit = smoothstep(1.6, 0.0, top - y) * leaf; vec3 c = mix(fogColor, hue * (0.35 + fogColor * 1.2), min(dark, 1.0)) * (0.82 + 0.3 * leaf * dark + lit * 0.35); c = mix(c, fogColor, smoothstep(tall * 0.5, 0.0, y) * 0.55 * (1.0 - dark * 0.5));
      gl_FragColor = vec4(c, a); }`,
};
export function treeLine(F, { r = 42, tall = 13, dark = 0.5, y = -1, from = 0, turn = Math.PI * 2, hue = '#0d2a20', seed = 1, soft = 0, x = 0, z = 0 } = {}) {
  const g = new THREE.CylinderGeometry(r, r, tall, 48, 1, true, from, turn), m = new THREE.ShaderMaterial({ ...LINE, uniforms: { fogColor: { value: F.scene.fog?.color || new THREE.Color('#223') }, hue: { value: new THREE.Color(hue) }, dark: { value: dark }, wide: { value: r * turn }, seed: { value: seed * 3.7 }, tall: { value: tall }, soft: { value: soft } }, side: THREE.BackSide, transparent: true, depthWrite: false });
  const o = new THREE.Mesh(g, m); o.position.set(x, y + tall / 2, z); o.renderOrder = -5 - r / 100; o.onBeforeRender = (_, scene) => { if (!scene.fog) return; m.uniforms.fogColor.value = scene.fog.color; m.uniforms.dark.value = dark * 1.6 * Math.exp(-(((scene.fog.density || 0) * r) ** 2)); }; return o; // never darker than the trees in front of it
}
// Trees at the back of the camera, so that a turned camera still stands in a jungle. The middle stays free.
export function behind(F, ground, { ring = true, z = 9.5, seed = 1 } = {}) {
  const r = rng(seed + 500), G = new THREE.Group(), put = (n, x0, x1, z0, z1, s0, s1) => Array.from({ length: n }, () => { const x = lerp(x0, x1, r()), q = z + lerp(z0, z1, r()); return { x, z: q, y: ground(x, q) - 0.1, s: lerp(s0, s1, r()), yaw: r() * 6.28 }; });
  G.add(grove([[-3.1, 0, 1], [4.0, 0.8, 1.15], [-6.4, -1.8, 1.1], [7.0, -1.2, 1.15], [-1.2, 5.6, 1.25], [2.0, 3.6, 0.9], [-4.6, 4.2, 1.3], [5.6, 6.2, 1.35], [0.7, 9.5, 1.4]].map(([x, dz, s], i) => ({ x, z: z + dz, y: ground(x, z + dz) - 0.2, s, yaw: i * 1.7 }))), bamboo([[-2.2, 3.2, 0.9], [6.0, 2.6, 0.95]].map(([x, dz, s]) => ({ x, z: z + dz, y: ground(x, z + dz) - 0.1, s }))));
  G.add(plants('shrub', [...put(10, -6, -1.3, -2, 2.5, 0.9, 1.6), ...put(10, 1.4, 6, -2, 2.5, 0.9, 1.6), ...put(12, -4, 4, 2.5, 6, 1.1, 1.9)]), plants('banana', [...put(3, -5, -1.8, -1.5, 3, 0.9, 1.3), ...put(3, 1.8, 5, -1.5, 3, 0.9, 1.3)]), plants('ear', [...put(5, -4, -1.3, -2.5, 1, 0.9, 1.3), ...put(5, 1.3, 4, -2.5, 1, 0.9, 1.3)]));
  if (ring) G.add(treeLine(F, { r: 25, tall: 15, dark: 0.5, seed: 21, y: -0.5, from: -1.7, turn: 3.4 })); return G;
}
// A vine that swings between two points, with leaves hanging from it.
export function garland(barkG, leafG, a, b, { sag = 1, seed = 1, w = 0.022, leaves = 9 } = {}) {
  const r = rng(seed + 200), p = (k) => a.clone().lerp(b, k).add(V(Math.sin(k * 9 + seed) * 0.08, -sag * 4 * k * (1 - k), Math.cos(k * 7) * 0.08)); barkG.tube(Array.from({ length: 9 }, (_, i) => p(i / 8)), (k) => w * (1 + Math.sin(k * 40) * 0.12), { sides: 5, rows: 18, tall: 0.8, c: () => shade(0.6), flex: (k) => Math.sin(k * Math.PI) * 0.22, phase: seed * 0.37 });
  for (let i = 0; i < leaves; i++) { const k = (i + 0.5 + (r() - 0.5) * 0.8) / leaves, len = 0.45 + r() * 0.9; leafG.card({ at: p(k), w: 0.24 + r() * 0.12, h: len, rect: CELL.vine, yaw: r() * 6.283, hang: true, flex: 0.22 + len * 0.16, phase: r(), c: shade(0.6 + r() * 0.45) }); }
}
// Crowns and high limbs cast no shadow: a full roof would swallow the light. These unseen clumps above throw the play of light and leaf shade instead.
let unseen;
export function dapple({ n = 120, size = 30, y = 6, seed = 1, x = 0, z = -2 } = {}) {
  const g = new Geo(), r = rng(seed + 300); for (let i = 0; i < n; i++) { const w = 0.8 + r() * 1.5; g.card({ at: V(x + (r() - 0.5) * size, y + r() * 2.5, z + (r() - 0.5) * size), w, h: w, rect: r() > 0.4 ? CELL.crown : CELL.peepal, yaw: r() * 6.28, pitch: -0.9 + r() * 0.5, roll: r() * 6.28, flex: 0.3, phase: r() }); }
  if (!unseen) { unseen = growMat('leaf', sprays(), { wind: true }); unseen.colorWrite = unseen.depthWrite = false; } const o = solid(g, unseen, { receive: false }); o.renderOrder = -9; return o;
}
export const trees = (barkG, crownG) => { const G = new THREE.Group(); if (barkG.tris) G.add(solid(barkG, MAT.bark())); if (barkG.high) G.add(solid(barkG.high, MAT.bark(), { cast: false })); if (crownG.tris) G.add(solid(crownG, MAT.spray(), { cast: false })); return G; };
