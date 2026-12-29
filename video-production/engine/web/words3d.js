// Big blocky words made of cubes. They build up on their word, hang in the scene and dissolve. Works for Devanagari too.
import * as THREE from 'three';
import { V, rng, clamp, outBack, inCubic } from './lib.js';

const cache = new Map();
function raster(text, px) {
  const key = text + px; if (cache.has(key)) return cache.get(key); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), f = `800 ${px}px "Baloo 2"`; g.font = f; const w = Math.ceil(g.measureText(text).width) + 6, h = Math.ceil(px * 1.5); c.width = w; c.height = h; g.font = f; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(text, 3, px * 1.12); const d = g.getImageData(0, 0, w, h).data, a = []; let y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) { a.push([x, y]); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const o = { a, w, y0, y1 }; cache.set(key, o); return o;
}
export class Words {
  constructor(parent, spec, px = 26) { // "white/*accent*": one row per "/"
    this.g = new THREE.Group(); parent.add(this.g); this.rows = []; let y = 0, W = 0; const box = new THREE.BoxGeometry(0.98, 0.98, 2.6), edge = new THREE.BoxGeometry(3.0, 3.0, 0.6).translate(0, -0.3, -2.4), ink = new THREE.MeshBasicMaterial({ color: '#140a2c' });
    for (const row of spec.split('/')) { const star = row.includes('*'), color = star ? (row.match(/\{(\w+)\}/) || [])[1] : null, text = row.replace(/\*|\{\w+\}/g, '').trim(), q = raster(text, star ? Math.round(px * 1.25) : px), col = star ? { red: '#ff4a3d', pink: '#ff9ec4', gold: '#ffc04a', violet: '#b98cff' }[color || 'gold'] : '#f6f3ff'; const m = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, emissive: col, emissiveIntensity: star ? 0.45 : 0.3 }), q.a.length), back = new THREE.InstancedMesh(edge, ink, q.a.length); back.frustumCulled = false; this.g.add(back); m.castShadow = false; m.frustumCulled = false; const r = rng(q.a.length + 7); this.rows.push({ m, back, y: y + q.y0, q, off: q.a.map(() => [(r() - 0.5) * 16, (r() - 0.3) * 16, (r() - 0.5) * 22, r()]) }); y -= 0; const h = q.y1 - q.y0 + 1; this.rows.at(-1).top = y; y += h + 5; W = Math.max(W, q.w); this.g.add(m); }
    this.w = W; this.h = y - 5;
  }
  at(age, left) { // seconds since it appeared, seconds until it goes
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); this.g.visible = age >= 0 && left > 0; if (!this.g.visible) return;
    for (const { m, back, q: { a, w, y0 }, off, top } of this.rows) { a.forEach(([x, y], i) => { const o = off[i], k = outBack(clamp((age - (x / w) * 0.22 - o[3] * 0.08) / 0.24)), z = inCubic(clamp(1 - (left - (1 - x / w) * 0.12) / 0.26)), s = Math.max(0.001, clamp(k) * (1 - z)), f = (1 - k) + z * 1.2; e.set(f * o[0] * 0.3, f * o[1] * 0.3, 0); q.setFromEuler(e); M.compose(V(x - w / 2 + o[0] * f, this.h / 2 - (y - y0) - top + o[1] * f, o[2] * f), q, V(s, s, s)); m.setMatrixAt(i, M); back.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = back.instanceMatrix.needsUpdate = true; }
  }
}
