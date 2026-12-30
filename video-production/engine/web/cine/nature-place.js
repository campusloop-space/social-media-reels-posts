// What all ready places share: {root, at(t, options), ground(x, z), spots}, plants scattered by rule, and dark leaves at the edge of the picture.
// at(): wind 0..2, wake 0..1 with wakeFrom ([x, z], a spot [x, y, z] or a Vector3) and wakeReach in metres, wet 0..1 (damp ground), glow 0..2 (flowers, mushrooms), frame 0..1 (dark leaves at the edge of the picture),
// fireflies, pollen, leaves, mist, shafts, rain, moths: 0..1, reflect, ripple [x, z, age] or a list of them, calm, stars.
// Only edge: town 'auto' or 0..1 (its lights). Only shelter: lamps 0..1 (its plants use lamps 2 and 3 of the stage).
import * as THREE from 'three';
import { rng, lerp, clamp, group } from '/lib.js';
import { LEAF, leaves } from './nature-textures.js';
import { Geo, V, tint, solid, CAST } from './nature-geo.js';
import { U, growMat } from './nature-core.js';

// Finds places for plants: `keep(x, z)` gives 0 (nothing grows) to 1 (dense, large). gap: distance between two plants.
export function scatter(n, seed, [x0, z0, x1, z1], ground, keep = () => 1, { gap = 0, s = [0.8, 1.25], sink = 0.02, c = null } = {}) {
  const r = rng(seed), out = []; for (let i = 0; i < n * 14 && out.length < n; i++) { const x = lerp(x0, x1, r()), z = lerp(z0, z1, r()), k = keep(x, z), q = r(), a = r(), size = r(), col = r(); if (q > k || (gap && out.some((p) => Math.hypot(p.x - x, p.z - z) < gap))) continue; out.push({ x, y: ground(x, z) - sink, z, yaw: a * 6.283, s: lerp(s[0], s[1], size) * (0.75 + 0.25 * k), ...(c ? { c: c[Math.floor(col * c.length)] } : {}) }); } return out;
}

// Dark leaves that stand at the edge of every picture, whatever the camera does.
let frameMat;
export function frameLeaves({ seed = 1, corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]], amount = 5 } = {}) {
  const g = new Geo(), r = rng(seed + 400), A = [], kinds = [LEAF.fern, LEAF.palm, LEAF.young, LEAF.ear];
  for (const [cx, cy] of corners) for (let i = 0; i < amount; i++) {
    const k = i / amount, kind = cy > 0 ? (i % 3 ? 1 : 2) : i % 2 * 2, rect = kinds[kind], depth = 0.75 + r() * 0.7, wide = kind === 1 ? 0.16 : kind === 2 ? 0.13 : 0.19, ax = cx * (1.16 - k * 0.42 * r()), ay = cy * (1.16 - (1 - k) * (cy > 0 ? 0.38 : 0.2) * r()), len = (0.26 + r() * 0.2) * (cy > 0 ? 1.1 : 0.72), dark = 0.1 + r() * 0.16; let a = Math.atan2(-cx * (0.5 + r() * 0.5), cy > 0 ? -0.9 : 0.75 + r() * 0.5), x = 0, y = 0; const turn = cx * (r() * 0.9 + 0.2) * (cy > 0 ? 1 : -1), ph = r(), first = g.p.length / 3, segs = 6;
    for (let j = 0; j <= segs; j++) { const q = j / segs, s = Math.sin(a), c = Math.cos(a); for (const e of [-1, 0, 1]) { g.vert(V(x + c * e * wide * 0.5, y - s * e * wide * 0.5, -depth - Math.abs(e) * 0.03), V(-s * 0.4 + c * e * 0.4, 0.25, 1).normalize(), lerp(rect[0], rect[2], (e + 1) / 2), lerp(rect[1], rect[3], q), tint('#dfe9ff', dark * (0.5 + q * 0.8)), 0.02 + q * 0.13, ph); A.push(ax, ay); } x += s * len / segs; y += c * len / segs; a += turn / segs; }
    for (let j = 0; j < segs; j++) for (const e of [0, 1]) { const m = first + j * 3 + e; g.i.push(m, m + 1, m + 3, m + 1, m + 4, m + 3); }
  }
  g.anchor = A; const o = solid(g, (frameMat ||= growMat('leaf', leaves(), { wind: true, frame: true, lit: 0.4, gloss: 0.06 })), { cast: false, receive: false }); o.frustumCulled = false; o.renderOrder = 8; return o;
}

// Things that shine are strong at night and rest by day; `day` runs from 0 to 1 and comes from the stage, so call F.sky before at().
const BY_DAY = { fireflies: 0.12, moths: 0.2, shafts: 1.5, pollen: 2, glow: 0.4, mist: 0.55 };
const DEFAULTS = { wind: 1, wake: 0, wakeFrom: [0, 0], wakeReach: 16, glow: 1, wet: 0.45, frame: 0.8, fireflies: 1, pollen: 0.6, leaves: 1, mist: 1, shafts: 1, rain: 0, moths: 1, reflect: true, ripple: null };
// The air between trees: by day it takes light from the sky and green from the leaves, so it is less pink or orange than open air.
function hazeOf(P) {
  if (!P) return null;
  const leafy = P.horizon.clone().lerp(P.hemiSky, 0.42).multiply(new THREE.Color(0.62, 0.74, 0.52));
  return P.fog.clone().lerp(leafy, 0.72 * Math.min(1, P.day * 1.6));
}
// Puts the parts together. live: {name: thing with at(k)}; the options of the same name drive them.
export function place(F, { root, ground, spots, live = {}, defaults = {}, air = {}, pool = null, falls = null, more = null }) {
  const own = { ...DEFAULTS, ...defaults }; for (const o of Object.values(live)) if (!o.parent) root.add(o); root.visible = false; CAST.core = null; if (pool) for (const k of ['mist', 'shafts', 'frame', 'rain']) if (live[k]) pool.hide.push(live[k]);
  const at = (t, options = {}) => {
    const day = F.film?.P?.day ?? 0, o = { ...own, ...Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined)) }, wake = clamp(o.wake);
    for (const [k, v] of Object.entries(BY_DAY)) o[k] *= lerp(1, v, day);
    root.visible = true;
    U.nT.value = t; U.nWind.value = o.wind; U.nFrame.value = o.frame; U.nTall.value = F.h3;
    U.nGlow.value = o.glow; U.nWet.value = clamp(o.wet + o.rain * 0.5);
    const from = o.wakeFrom, [fx, fz] = Array.isArray(from) ? [from[0], from[from.length - 1]] : [from.x, from.z];
    U.nWake.value = wake; U.nWakeR.value = o.wakeReach; U.nWakeP.value.set(fx, ground(fx, fz), fz);
    // By day the shade is cool, so the sun looks warm. Dawn and dusk have little direct sun, so the plants get more of all light.
    const low = 4 * day * (1 - day), up = 1 + 0.45 * low;
    U.nBoost.value = lerp(1.9, 1.6, day) + 0.5 * low; U.nShade.value.set(lerp(1, 0.55, day) * up, lerp(1, 0.78, day) * up, lerp(1, 0.95, day) * up);
    for (const [k, v] of Object.entries(live)) { if (v.at) v.at(o[k]); else v.visible = o[k] > 0; } const swell = wake * (1 - wake * 0.5); pool?.at({ ...o, wake: swell }); falls?.at({ wake: swell }); more?.(t, o);
  };
  // `color` is worked out when F.fog reads it, so it follows the hour of the last F.sky.
  return { root, at, ground, spots, water: pool, air: { density: 0.011, height: 1.7, rays: 0.75, get color() { return hazeOf(F.film?.P); }, ...air } };
}
export const start = (core) => { CAST.core = core; const root = group(null); return { root, add: (...l) => { l.flat().forEach((o) => o && root.add(o)); } }; };
