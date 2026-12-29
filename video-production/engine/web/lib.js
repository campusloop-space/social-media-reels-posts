// Shared helpers: seeded randomness, easing, procedural textures and materials.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
export const ss = (a, b, x) => smooth(inv(a, b, x));
export const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
export const outExpo = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * clamp(x)));
export const inCubic = (x) => clamp(x) ** 3;
export const outBack = (x) => { const k = clamp(x) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Smooth 1D noise in [-1, 1], used for camera shake and drifting debris.
export function noise(x, seed = 0) {
  const h = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(x); return lerp(h(i), h(i + 1), smooth(x - i));
}

export function canvasTex(w, h, draw, { srgb = true, repeat = null, aniso = 4 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// Tileable height field -> normal map.
export function normalMap(size, heightFn, strength = 2, repeat = [1, 1]) {
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = heightFn(x / size, y / size);
  return canvasTex(size, size, (g) => {
    const im = g.createImageData(size, size), at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      im.data[i] = (dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { srgb: false, repeat });
}
function tileNoise(seed, cells) {
  const r = rng(seed), g = Array.from({ length: cells * cells }, r);
  return (u, v) => { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), q = (m, n) => g[((n % cells) + cells) % cells * cells + (((m % cells) + cells) % cells)]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
}
const n1 = tileNoise(1, 6), n2 = tileNoise(2, 16), n3 = tileNoise(3, 48);
const fbm = (u, v) => n1(u, v) * 0.55 + n2(u, v) * 0.3 + n3(u, v) * 0.15;

export const TEX = {
  stone: normalMap(256, (u, v) => fbm(u, v) * 3.4 + Math.pow(n2(v, u), 3) * 1.4, 3.2),
  knit: normalMap(256, (u, v) => { const a = u * 22, b = v * 26 + Math.abs(((a % 1) + 1) % 1 - 0.5) * 1.1; return Math.abs(Math.sin(a * Math.PI)) * 1.3 + Math.sin(b * Math.PI * 2) * 0.55 + n3(u, v) * 0.35; }, 2.1, [1.4, 1.4]),
  denim: normalMap(256, (u, v) => Math.sin((u * 60 + v * 60) * Math.PI) * 0.35 + fbm(u, v) * 1.6, 1.8),
  leather: normalMap(256, (u, v) => fbm(u, v) * 2.4 + n3(u, v) * 1.2, 2.2),
  hair: normalMap(256, (u, v) => n2(u, 0.3) * 1.6 + n3(u, v * 0.08) * 2.2, 2.2),
  rough: canvasTex(256, 256, (g, w) => { const im = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const c = 150 + fbm(x / w, y / w) * 105, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = c; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, { srgb: false, repeat: [1, 1] }),
};

// Fresnel rim added to a standard material: this is what gives characters the lit outline against the night.
export function rim(mat, color = '#8f7bff', power = 2.6, strength = 0.9) {
  const u = { rimColor: { value: new THREE.Color(color) }, rimPower: { value: power }, rimStrength: { value: strength } };
  mat.userData.rim = u;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimColor; uniform float rimPower; uniform float rimStrength;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rf = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), rimPower); totalEmissiveRadiance += rimColor * rf * rimStrength * (0.55 + 0.45 * normal.y); }');
  };
  mat.customProgramCacheKey = () => 'rim';
  return mat;
}
const cache = new Map();
export function mat(color, { rough = 0.75, metal = 0, normal = null, ns = 0.8, emissive = null, ei = 1, rimColor = '#7f6cff', rimS = 0.45, rimP = 2.8 } = {}) {
  const key = JSON.stringify([color, rough, metal, normal, ns, emissive, ei, rimColor, rimS, rimP]);
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  if (normal) { m.normalMap = TEX[normal]; m.normalScale.set(ns, ns); }
  if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; }
  if (rimS > 0) rim(m, rimColor, rimP, rimS);
  cache.set(key, m); return m;
}
export const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

const geo = new Map();
export function rbox(w, h, d, r = 0.08, seg = 3) {
  const key = [w, h, d, r, seg].map((n) => n.toFixed(3)).join();
  if (!geo.has(key)) geo.set(key, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
  return geo.get(key);
}
export function mesh(g, m, x = 0, y = 0, z = 0, parent = null) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o;
}
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
export const softDot = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
