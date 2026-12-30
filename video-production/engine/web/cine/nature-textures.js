// Painted jungle textures made in code: seeded, tileable where they must be, each with a normal map from its own height.
// Leaves: map = colour + alpha, normal = slope x, slope y, how much light passes through. Solids: map.a = height, normal.b = shine.
import * as THREE from 'three';
import { rng, clamp, lerp } from '/lib.js';

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// Value noise that repeats at the edge, `nx` by `ny` cells.
function lattice(seed, nx, ny) {
  const r = rng(seed), g = Float32Array.from({ length: nx * ny }, r);
  return (u, v) => {
    const x = (u - Math.floor(u)) * nx, y = (v - Math.floor(v)) * ny, i = (x | 0) % nx, j = (y | 0) % ny, i1 = (i + 1) % nx, j1 = (j + 1) % ny;
    let a = x - (x | 0), b = y - (y | 0); a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const p = g[j * nx + i], q = g[j1 * nx + i]; return (p + (g[j * nx + i1] - p) * a) * (1 - b) + (q + (g[j1 * nx + i1] - q) * a) * b;
  };
}
const sumOf = (octaves) => 2 - 2 ** (1 - octaves);
function fbm(seed, nx, ny = nx, octaves = 4) { const l = Array.from({ length: octaves }, (_, o) => lattice(seed + o * 7, nx << o, ny << o)), sum = sumOf(octaves); return (u, v) => { let s = 0, a = 1; for (const f of l) { s += f(u, v) * a; a *= 0.5; } return s / sum; }; }
// The same noise for a whole picture at once: about ten times faster than asking for every point.
function cloudOf(w, h, seed, nx, ny = nx, octaves = 4) {
  const out = new Float32Array(w * h), sum = sumOf(octaves);
  for (let o = 0; o < octaves; o++) {
    const cx = nx << o, cy = ny << o, r = rng(seed + o * 7), g = Float32Array.from({ length: cx * cy }, r), I = new Int32Array(w), A = new Float32Array(w), k = 0.5 ** o / sum; for (let x = 0; x < w; x++) { const q = x / w * cx, f = q - (q | 0); I[x] = q | 0; A[x] = f * f * (3 - 2 * f); }
    for (let y = 0, i = 0; y < h; y++) { const q = y / h * cy, j = q | 0, f = q - j, b = f * f * (3 - 2 * f), r0 = j * cx, r1 = ((j + 1) % cy) * cx; for (let x = 0; x < w; x++, i++) { const m = I[x], n = m + 1 === cx ? 0 : m + 1, a = A[x], p = g[r0 + m], t = g[r1 + m]; out[i] += k * ((p + (g[r0 + n] - p) * a) * (1 - b) + (t + (g[r1 + n] - t) * a) * b); } }
  }
  return out;
}

// A picture in floats: colour, alpha, height and light that passes through.
class Sheet {
  constructor(w, h, back = '#16301c') { const n = w * h; Object.assign(this, { w, h, rgb: new Float32Array(n * 3), a: new Float32Array(n), z: new Float32Array(n), thin: new Float32Array(n) }); const c = hex(back); for (let i = 0; i < n * 3; i++) this.rgb[i] = c[i % 3]; }
  each(fn) { const { w, h, rgb } = this; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const q = fn(i, x / w, y / h), c = q[0], j = i * 3; rgb[j] = c[0]; rgb[j + 1] = c[1]; rgb[j + 2] = c[2]; this.a[i] = this.z[i] = q[1]; this.thin[i] = q[2]; } return this; }
  // One leaf. `shape(v)` is half of its width from stalk (0) to tip (1); `rot` 0 points up.
  stamp({ x, y, rot = 0, len, wid, shape, veins = 7, slope = 1.4, dark, light, rib = '#b9d27a', ribK = 0.45, lift = 1, base = 0, shade = 1, noise, wrap = false, bend = 0, box = null }) {
    const { w, h, rgb, a, z, thin } = this, table = shape.length < 2 && Float32Array.from({ length: 257 }, (_, i) => shape(i / 256)), c = Math.cos(rot), s = Math.sin(rot), D = hex(dark), L = hex(light), B = hex(rib), R = Math.hypot(len, wid) + 2, mw = Math.max(1, wid * 0.055), [bx0, by0, bx1, by1] = box || [0, 0, w, h];
    const x0 = Math.floor(Math.min(x, x + s * len) - wid - Math.abs(bend) * len - 2), x1 = Math.ceil(Math.max(x, x + s * len) + wid + Math.abs(bend) * len + 2), y0 = Math.floor(Math.min(y, y + c * len) - wid - Math.abs(bend) * len - 2), y1 = Math.ceil(Math.max(y, y + c * len) + wid + Math.abs(bend) * len + 2);
    for (let py = Math.max(y0, wrap ? y0 : by0); py < (wrap ? y1 : Math.min(y1, by1)); py++) for (let px = Math.max(x0, wrap ? x0 : bx0); px < (wrap ? x1 : Math.min(x1, bx1)); px++) {
      const dx = px - x, dy = py - y; if (dx * dx + dy * dy > R * R * 1.3) continue;
      const v = (dx * s + dy * c) / len; if (v < 0 || v > 1) continue;
      const u = (dx * c - dy * s) / wid - bend * v * v * len / wid, half = table ? table[v * 256 | 0] : shape(v, u), e = (half - Math.abs(u)) * wid; if (e <= -0.5) continue;
      const k = clamp(e + 0.5), i = wrap ? (((py % h) + h) % h) * w + (((px % w) + w) % w) : py * w + px;
      const q = Math.abs(u) / Math.max(half, 0.05), mid = Math.exp(-((u * wid / mw) ** 2)), p = v * veins - Math.abs(u) * slope, f = veins ? Math.abs(p - Math.round(p)) : 0.5, side = Math.exp(-((f / 0.1) ** 2)) * (1 - q * 0.55), n = noise ? noise[i] : 0.5;
      const tone = clamp(0.3 + (u < 0 ? 0.26 : 0) + (n - 0.5) * 0.9 + (1 - q) * 0.1 + v * 0.18 + f * 0.25), vein = Math.max(mid, side * 0.55) * ribK;
      for (let m = 0; m < 3; m++) { const col = lerp(lerp(D[m], L[m], tone), B[m], vein) * shade; rgb[i * 3 + m] = lerp(rgb[i * 3 + m], col, k); }
      a[i] = Math.max(a[i], k); z[i] = lerp(z[i], base + lift * (0.25 + 0.75 * Math.sqrt(f * 2)) * (1 - mid * 0.8) * (1 - q * q * 0.6), k); thin[i] = lerp(thin[i], (1 - mid * 0.85) * (1 - side * 0.5), k);
    }
    return this;
  }
  darken(x, y, r, k, box) { const { w, h, rgb } = this, [bx0, by0, bx1, by1] = box || [0, 0, w, h]; for (let py = Math.max(by0, y - r | 0); py < Math.min(by1, y + r); py++) for (let px = Math.max(bx0, x - r | 0); px < Math.min(bx1, x + r); px++) { const d = Math.hypot(px - x, py - y) / r; if (d < 1) { const m = 1 - k * (1 - d * d), i = (py * w + px) * 3; rgb[i] *= m; rgb[i + 1] *= m; rgb[i + 2] *= m; } } }
  line(x0, y0, x1, y1, r0, r1, col, box) { const { w, h } = this, C = hex(col), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), [bx0, by0, bx1, by1] = box || [0, 0, w, h]; for (let s = 0; s <= n; s++) { const k = s / n, cx = lerp(x0, x1, k), cy = lerp(y0, y1, k), r = lerp(r0, r1, k); for (let py = Math.max(by0, cy - r - 1 | 0); py < Math.min(by1, cy + r + 1); py++) for (let px = Math.max(bx0, cx - r - 1 | 0); px < Math.min(bx1, cx + r + 1); px++) { const d = Math.hypot(px - cx, py - cy), q = clamp(r - d + 0.5), i = py * w + px; if (q <= 0) continue; const lit = 0.8 + 0.4 * (cx - px) / (r + 1); for (let m = 0; m < 3; m++) this.rgb[i * 3 + m] = lerp(this.rgb[i * 3 + m], C[m] * lit, q); this.a[i] = Math.max(this.a[i], q); this.z[i] = lerp(this.z[i], 1.2 * Math.sqrt(Math.max(0, 1 - (d / (r + 0.5)) ** 2)), q); this.thin[i] = lerp(this.thin[i], 0.1, q); } } return this; }
  textures(strength = 3, { repeat = true, aniso = 1 } = {}) {
    const { w, h, rgb, a, z, thin } = this, M = new Uint8Array(w * h * 4), N = new Uint8Array(w * h * 4), at = repeat ? (x, y) => z[((y + h) % h) * w + ((x + w) % w)] : (x, y) => z[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), j = i * 4;
      for (let m = 0; m < 3; m++) M[j + m] = clamp(rgb[i * 3 + m]) * 255; M[j + 3] = clamp(a[i]) * 255; N[j] = (dx / l * 0.5 + 0.5) * 255; N[j + 1] = (dy / l * 0.5 + 0.5) * 255; N[j + 2] = clamp(thin[i]) * 255; N[j + 3] = 255;
    }
    const tex = (d, srgb) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
    return { map: tex(M, true), normal: tex(N, false) };
  }
}

// Half widths of leaves, stalk to tip.
const SHAPE = {
  oval: (v) => Math.sin(Math.PI * v ** 0.8) ** 0.8,
  lance: (v) => Math.sin(Math.PI * v ** 0.62) ** 0.9 * (1 - v * 0.25),
  peepal: (v) => (v < 0.72 ? Math.sin(Math.PI * (v / 0.78) ** 0.62) ** 0.75 : 0.215 * (1 - (v - 0.72) / 0.28) ** 1.3 + 0.012),
  fern: (v) => (1 - v) ** 0.6 * (0.72 + 0.28 * Math.abs(Math.sin(v * 30))) * Math.min(1, v * 9),
};
const once = (make) => { let made; return () => (made ||= make()); };

export const bark = once(() => { // banyan bark: grey-brown folds that run up the trunk, cross scars, pale lichen
  const W = 512, fold = fbm(11, 9, 2, 3), fine = cloudOf(W, W, 13, 40, 5, 3), scar = cloudOf(W, W, 15, 5, 24, 2), big = cloudOf(W, W, 17, 3, 3, 3), A = hex('#2b221c'), B = hex('#6b5a48'), C = hex('#a39880'), G = hex('#5b7050');
  return new Sheet(W, W).each((i, u, v) => { const b = big[i], f = fine[i], r = 1 - Math.abs(fold(u + (b - 0.5) * 0.09, v) * 2 - 1), z = clamp(r ** 1.6 * 0.75 + f * 0.32 - Math.max(0, scar[i] - 0.68) * 1.1), c = mix3(mix3(A, B, clamp(z * 1.35)), C, clamp((z - 0.58) * 1.5) * (0.35 + f * 0.65)); return [mix3(c, G, clamp((b - 0.52) * 4) * clamp(z * 1.4) * 0.55), z, 0.25 + f * 0.3]; }).textures(5);
});
export const moss = once(() => { // small cushions of several greens, with fine hair on top
  const W = 512, r = rng(21), pads = new Float32Array(W * W), tone = new Float32Array(W * W), fine = cloudOf(W, W, 23, 70, 70, 2), big = cloudOf(W, W, 25, 4, 4, 4), A = hex('#141f16'), B = hex('#40602f'), C = hex('#8c9f52'), D = hex('#6d6a38');
  for (let p = 0; p < 1700; p++) { const x = r() * W, y = r() * W, q = 5 + r() * 15, k = r(); for (let py = Math.floor(y - q); py <= y + q; py++) for (let px = Math.floor(x - q); px <= x + q; px++) { const d = 1 - ((px - x) ** 2 + (py - y) ** 2) / (q * q); if (d <= 0) continue; const i = ((py + W) % W) * W + ((px + W) % W), e = Math.sqrt(d) * (0.45 + q * 0.028); if (e > pads[i]) { pads[i] = e; tone[i] = k; } } }
  return new Sheet(W, W).each((i) => { const f = fine[i], b = big[i], z = clamp(pads[i] * 0.72 + (f - 0.5) * 0.5 + 0.08), c = mix3(mix3(A, B, clamp(z * 1.25)), C, clamp((z - 0.42) * 1.5) * (0.1 + tone[i] * 0.45 + b * 0.35)); return [mix3(c, D, clamp((b - 0.56) * 5) * 0.5), z, 0.08]; }).textures(4);
});
export const rock = once(() => { // cool grey stone with cracks and spots of lichen
  const W = 512, a = cloudOf(W, W, 31, 5, 5, 5), b = cloudOf(W, W, 33, 7, 7, 3), f = cloudOf(W, W, 35, 50, 50, 2), big = cloudOf(W, W, 37, 3, 3, 4), A = hex('#25292c'), B = hex('#716f69'), C = hex('#b5b1a0'), G = hex('#7f8c5c');
  return new Sheet(W, W).each((i) => { const crack = Math.min(1, Math.abs(b[i] * 2 - 1) * 9), z = clamp((a[i] - 0.2) * 1.1 * (0.45 + 0.55 * crack) + f[i] * 0.16), c = mix3(mix3(A, B, clamp(z * 1.4)), C, clamp((z - 0.55) * 1.8)); return [mix3(c, G, clamp((big[i] + f[i] * 0.2 - 0.66) * 6) * 0.5), z, 0.2 + z * 0.3]; }).textures(4.5);
});
export const soil = once(() => { // dark earth with small stones and a layer of old leaves
  const W = 1024, a = cloudOf(W, W, 41, 6, 6, 5), f = cloudOf(W, W, 43, 90, 90, 2), n = cloudOf(W, W, 45, 24, 24, 2), A = hex('#1f150e'), B = hex('#574029'), C = hex('#8a6d4a'), r = rng(47), T = new Sheet(W, W).each((i) => { const z = clamp((a[i] - 0.15) * 0.75 + f[i] * 0.3); return [mix3(mix3(A, B, clamp(z * 1.3)), C, clamp((z - 0.6) * 1.6)), z * 0.6, 0.35]; });
  const old = [['#3a2414', '#86603a'], ['#40320f', '#9a8042'], ['#2f2415', '#6e5a37'], ['#47260f', '#a4683a'], ['#2c3314', '#6b7238'], ['#251a12', '#54402c']];
  for (let i = 0; i < 520; i++) { const [dark, light] = old[Math.floor(r() * old.length)], len = 30 + r() * 56; T.stamp({ x: r() * W, y: r() * W, rot: r() * 6.28, len, wid: len * (0.2 + r() * 0.16), shape: r() > 0.4 ? SHAPE.oval : SHAPE.peepal, veins: 6, dark, light, rib: '#c4a468', ribK: 0.3, lift: 0.34, base: 0.42 + i / 520 * 0.3, shade: 0.5 + i / 520 * 0.55, noise: n, wrap: true, bend: (r() - 0.5) * 0.25 }); }
  T.a.set(T.z); for (let i = 0; i < T.thin.length; i++) T.thin[i] = 0.2 + T.z[i] * 0.45; return T.textures(4, { aniso: 4 });
});
export const wave = once(() => { // small water waves for the two moving layers
  const a = cloudOf(256, 256, 51, 6, 9, 3), b = cloudOf(256, 256, 53, 14, 20, 2), c = [0.5, 0.5, 0.5]; return new Sheet(256, 256).each((i) => [c, a[i] * 0.75 + b[i] * 0.25, 1]).textures(5, { aniso: 4 }).normal;
});
export const cloud = once(() => { // soft drifting vapour with an empty edge, for mist cards
  const a = cloudOf(256, 128, 61, 4, 3, 5), c = [1, 1, 1]; return new Sheet(256, 128).each((i, u, v) => [c, clamp((a[i] - 0.26) * 1.9) * Math.sin(Math.PI * u) ** 1.3 * Math.sin(Math.PI * v) ** 1.6, 1]).textures(1, { repeat: false }).map;
});

// Atlas of crowns and sprays. Places in it, as [u0, v0, u1, v1]: see CELL.
export const CELL = { crown: [0, 0, 0.5, 0.5], peepal: [0.5, 0, 1, 0.5], bamboo: [0, 0.5, 0.5, 1], vine: [0.5, 0.5, 0.75, 1], shrub: [0.75, 0.5, 1, 1] };
export const LEAF = { banana: [0, 0, 0.25, 1], palm: [0.25, 0, 0.5, 1], ear: [0.5, 0, 1, 0.5], fern: [0.5, 0.5, 0.75, 1], young: [0.75, 0.5, 1, 1] };
const inset = ([a, b, c, d], e = 0.004) => [a + e, b + e, c - e, d - e];
for (const m of [CELL, LEAF]) for (const k of Object.keys(m)) m[k] = inset(m[k]);

export const sprays = once(() => {
  const T = new Sheet(1024, 1024), r = rng(71), n = cloudOf(1024, 1024, 73, 20, 20, 3), greens = [['#0d2320', '#24483a'], ['#13302a', '#35603e'], ['#1f4028', '#54803f'], ['#324f26', '#83a050']];
  // two round clumps of leaves: dark ones behind, light ones in front
  for (const [cx, shape, count, L] of [[256, 'oval', 250, 62], [768, 'peepal', 120, 96]]) { const box = [cx - 256, 0, cx + 256, 512]; for (let i = 0; i < 9; i++) { const a = r() * 6.28, R = 90 + r() * 90; T.line(cx, 250, cx + Math.cos(a) * R, 250 + Math.sin(a) * R, 5, 2, '#3b2c1e', box); }
    for (let i = 0; i < count; i++) { const k = i / count, a = r() * 6.283, R = Math.sqrt(r()) * (198 - k * 26) - (i % 3 ? 0 : 40), x = cx + Math.cos(a) * R, y = 262 + Math.sin(a) * R * 0.92, g = greens[Math.min(3, Math.floor(k * 3.3 + r() * 0.9))], len = L * (0.6 + r() * 0.45), rot = Math.atan2(Math.cos(a), Math.sin(a)) + (r() - 0.5) * 1.8; T.darken(x + Math.sin(rot) * len * 0.45 + 5, y + Math.cos(rot) * len * 0.45 - 7, len * 0.55, 0.42, box); T.stamp({ x, y, rot, len, wid: len * (shape === 'oval' ? 0.27 : 0.36), shape: SHAPE[shape], veins: 7, dark: g[0], light: g[1], rib: '#b4c98c', ribK: 0.32, lift: 1.4, base: k * 1.5, shade: 0.66 + k * 0.45, noise: n, box, bend: (r() - 0.5) * 0.2 }); } }
  // bamboo: fans of narrow leaves on thin twigs
  { const box = [0, 512, 512, 1024]; for (let b = 0; b < 11; b++) { const x0 = 256 + (r() - 0.5) * 60, y0 = 1010 - r() * 60, x1 = 60 + r() * 392, y1 = 600 + r() * 260; T.line(x0, y0, x1, y1, 2.6, 1.2, '#6f7a34', box); for (let k = 0; k < 9; k++) { const q = 0.35 + k * 0.075, g = greens[1 + Math.floor(r() * 3)], len = 88 + r() * 62; T.stamp({ x: lerp(x0, x1, q), y: lerp(y0, y1, q), rot: Math.PI + (r() - 0.5) * 2.3, len, wid: 9 + r() * 4, shape: SHAPE.lance, veins: 0, dark: g[0], light: g[1], rib: '#cfe08c', ribK: 0.5, lift: 1, base: b * 0.1, shade: 0.7 + b * 0.035, noise: n, box, bend: (r() - 0.5) * 0.3 }); } } }
  // hanging vine with heart leaves on both sides
  { const box = [512, 512, 768, 1024]; let x = 640; for (let i = 0; i < 40; i++) { const y = 1020 - i * 12.6, nx = 640 + Math.sin(i * 0.42) * 14; T.line(x, y, nx, y - 13, 3.4, 3.4, '#54452a', box); x = nx; if (i % 1.5 < 1) { const s = i % 2 ? 1 : -1, g = greens[1 + Math.floor(r() * 3)], len = 58 + r() * 38; T.stamp({ x, y, rot: Math.PI - s * (0.75 + r() * 0.6), len, wid: len * 0.36, shape: SHAPE.peepal, veins: 6, dark: g[0], light: g[1], ribK: 0.4, lift: 1.3, base: r(), shade: 0.75 + r() * 0.35, noise: n, box }); } } }
  // upright shrub twig with paired leaves
  { const box = [768, 512, 1024, 1024]; T.line(896, 512, 896, 960, 4, 2, '#4c4a26', box); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const y = 548 + i * 32, g = greens[1 + Math.floor(r() * 3)], len = (118 - i * 5) * (0.85 + r() * 0.25); T.stamp({ x: 896, y, rot: s * (1.12 - i * 0.045 + (r() - 0.5) * 0.2), len, wid: len * 0.24, shape: SHAPE.oval, veins: 8, dark: g[0], light: g[1], ribK: 0.45, lift: 1.3, base: i * 0.05, shade: 0.72 + i * 0.028, noise: n, box, bend: s * 0.12 }); } T.stamp({ x: 896, y: 940, rot: 0, len: 80, wid: 20, shape: SHAPE.oval, dark: greens[3][0], light: greens[3][1], noise: n, box }); }
  return T.textures(2.2, { repeat: false });
});

export const leaves = once(() => { // big single leaves for plants near the camera
  const T = new Sheet(1024, 1024), r = rng(81), n = cloudOf(1024, 1024, 83, 14, 14, 5);
  { const tears = Array.from({ length: 9 }, () => [0.16 + r() * 0.74, r() > 0.5 ? 1 : -1, 0.35 + r() * 0.5]), box = [0, 0, 256, 1024]; // banana: many fine side veins, torn edges
    const half = (v, u) => { let w = Math.min(1, v * 7 + 0.1) * (1 - Math.max(0, v - 0.72) ** 1.7 * 8.2); for (const [y, s, d] of tears) if (Math.sign(u) === s && Math.abs(v - y - Math.abs(u) * 0.05) < 0.0045) w = Math.min(w, d); return w * 0.97; };
    T.stamp({ x: 128, y: 6, len: 1012, wid: 118, shape: half, veins: 46, slope: 2.4, dark: '#1c4530', light: '#6f9a45', rib: '#d9e79a', ribK: 0.5, lift: 0.7, noise: n, box }); T.line(128, 2, 128, 980, 6, 1.5, '#b6c878', box); }
  { const box = [256, 0, 512, 1024]; for (let i = 0; i < 46; i++) for (const s of [-1, 1]) { const k = i / 46, y = 40 + k * 900, len = (150 * Math.sin(Math.PI * (0.16 + k * 0.76)) ** 0.7) * (0.92 + r() * 0.12); T.stamp({ x: 384, y, rot: s * (1.25 - k * 0.75), len, wid: 9, shape: SHAPE.lance, veins: 0, dark: k > 0.4 ? '#1f4a22' : '#163a20', light: k > 0.4 ? '#6f9145' : '#4a7340', rib: '#d2dc90', ribK: 0.5, lift: 1, shade: 0.8 + r() * 0.3, noise: n, box, bend: s * 0.18 }); } T.line(384, 0, 384, 960, 5, 1.6, '#8f9a4c', box); }
  { const box = [512, 0, 1024, 512], half = (v) => (v < 0.3 ? 0.5 + 0.5 * Math.sin(v / 0.3 * Math.PI / 2) : Math.cos((v - 0.3) / 0.7 * Math.PI / 2) ** 0.82), lobes = (v, u) => (v < 0.2 && Math.abs(u) < (0.2 - v) * 0.95 ? 0 : half(v)); // elephant ear: heart with a cut at the stalk
    T.stamp({ x: 768, y: 6, len: 498, wid: 214, shape: lobes, veins: 7, slope: 1.7, dark: '#12342a', light: '#457d4a', rib: '#c9e39a', ribK: 0.6, lift: 2.4, noise: n, box }); }
  { const box = [512, 512, 768, 1024]; for (let i = 0; i < 30; i++) for (const s of [-1, 1]) { const k = i / 30, len = 118 * Math.sin(Math.PI * (0.2 + k * 0.78)) ** 0.8 * (0.95 + r() * 0.1) + 5; T.stamp({ x: 640, y: 520 + k * 478, rot: s * (1.42 - k * 0.55), len, wid: 11.5 * (1 - k * 0.45), shape: SHAPE.fern, veins: 0, dark: '#1c4420', light: k > 0.5 ? '#80a052' : '#578044', rib: '#d5e59a', ribK: 0.35, lift: 1, shade: 0.75 + k * 0.35, noise: n, box, bend: s * 0.16 }); } T.line(640, 512, 640, 1010, 3.4, 1, '#7d7a3c', box); }
  { const box = [768, 512, 1024, 1024]; T.stamp({ x: 896, y: 516, len: 500, wid: 112, shape: SHAPE.oval, veins: 11, slope: 1.6, dark: '#1a4230', light: '#61924f', rib: '#d7ec9e', ribK: 0.5, lift: 1.8, noise: n, box }); }
  return T.textures(1.8, { repeat: false });
});
