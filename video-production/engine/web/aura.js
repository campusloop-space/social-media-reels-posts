// The kit for beat-led "aura" reels: a beat clock, a cast that walks on it, a camera, hits, and blocks that build words, burst and form the logo.
// A scene calls `const A = stage(ctx, options)`, adds shots with A.shot(from, to, fn) and returns A.reel(). Everything is hidden again before
// each frame, so a shot shows only what it places.
import * as THREE from 'three';
import { V, clamp, lerp, inv, ss, smooth, outCubic, outExpo, inCubic, outBack, noise, rng, group, mesh, rbox, mat, glow, softDot, canvasTex } from '/lib.js';
import { Giant, Chai, walkPose, mix, POSE } from '/cast.js';
import { makeActor, poseOf, FACES } from '/actors.js';
import { buildWorld, buildLights, makeSky } from '/world.js';
import { Cracks, Ring, Float, Trails, Dust, Smash } from '/fx.js';
import { textTex } from '/sets.js';
export { THREE, V, clamp, lerp, inv, ss, smooth, outCubic, outExpo, inCubic, outBack, noise, rng, group, mesh, rbox, mat, glow, softDot, canvasTex, mix, POSE, walkPose, poseOf, FACES, textTex };

const TAU = Math.PI * 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
const STRIDE = 0.857; // metres per step
const NIGHT = { top: '#050414', mid: '#1c1650', low: '#5b2f86', stars: 1, fog: '#1b1442', fogD: 0.0075, hemi: '#7c86ff', ground: '#2a1838', hemiK: 0.36, key: '#c3ccff', keyK: 1.05, rim: '#a04bff', rimK: 0.8, warm: '#ffb27a', warmK: 0.4 };
export const COOL = { eyes: 0.66, mouth: 'smirk', brow: -0.32 };
export const frac = (x) => ((x % 1) + 1) % 1;

// Boxes glow in their own colour, so that words and floors can light up block by block.
function blockMat(k) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }), u = { value: k }; m.userData.glow = u;
  m.onBeforeCompile = (s) => { s.uniforms.uGlow = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * uGlow;'); };
  m.customProgramCacheKey = () => 'block'; return m;
}

// N boxes that take a shape, change into another one, or burst. A shape is a list of [x, y, z, size].
export class Cubes {
  constructor(scene, n, { glow: k = 0.45, color = '#ffffff', color2 = null, seed = 3, shadow = true } = {}) {
    this.n = n; this.m = new THREE.InstancedMesh(rbox(1, 1, 1, 0.1, 1), blockMat(k), n); this.m.frustumCulled = false; this.m.castShadow = shadow; this.m.receiveShadow = true; this.root = this.m; scene.add(this.m);
    const r = rng(seed); this.r = Array.from({ length: n }, () => [r(), r(), r(), r()]); this.paint(() => color); if (color2) this.paint((i) => (this.r[i][0] > 0.5 ? color : color2));
  }
  glow(k) { this.m.material.userData.glow.value = k; return this; }
  paint(fn) { for (let i = 0; i < this.n; i++) this.m.setColorAt(i, COL.set(fn(i, this.r[i]))); this.m.instanceColor.needsUpdate = true; return this; }
  // pixels -> boxes; boxes that are left over form more layers behind the first
  shape(px, cols, rows, { h = 2, at = [0, 0, 0], yaw = 0, lay = false, layers = 9 } = {}) {
    const c = h / rows, k = px.length, s = Math.sin(yaw), q = Math.cos(yaw);
    return Array.from({ length: this.n }, (_, i) => { const [x, y] = px[i % k], L = Math.floor(i / k), X = (x - cols / 2 + 0.5) * c, Y = (rows - y - 0.5) * c, Z = -L * c, z = L < layers ? c * 0.98 : 0.0001; return lay ? [at[0] + X, at[1] + Z, at[2] - Y + h / 2, z] : [at[0] + X * q + Z * s, at[1] + Y, at[2] - X * s + Z * q, z]; });
  }
  text(str, o = {}) {
    const px = o.px || 16, g = Object.assign(document.createElement('canvas'), { width: 1200, height: 80 }).getContext('2d', { willReadFrequently: true }); g.font = `800 ${px}px "Baloo 2"`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(str, 4, 60);
    const d = g.getImageData(0, 0, 1200, 80).data, a = []; let x0 = 1e4, x1 = 0, y0 = 1e4, y1 = 0; for (let y = 0; y < 80; y++) for (let x = 0; x < 1200; x++) if (d[(y * 1200 + x) * 4 + 3] > 125) { a.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return this.shape(a.map(([x, y]) => [x - x0, y - y0]), x1 - x0 + 1, y1 - y0 + 1, o);
  }
  put(i, x, y, z, s, a = 0, b = 0, c = 0) { M.compose(P3.set(x, y, z), Q.setFromEuler(EU.set(a, b, c)), S3.set(s, s, s)); this.m.setMatrixAt(i, M); }
  done() { this.m.instanceMatrix.needsUpdate = true; this.m.visible = true; return this; }
  still(F, { off = [0, 0, 0], grow = 1, wave = null } = {}) { F.forEach(([x, y, z, s], i) => { const w = wave ? wave(x, y, i) : 0; this.put(i, x + off[0], y + off[1] + w, z + off[2], s * grow); }); return this.done(); }
  morph(A, B, k, { late = 0.45, arc = 0, spin = 1, swirl = 0 } = {}) {
    A.forEach((a, i) => { const b = B[i], r = this.r[i], q = smooth(inv(r[0] * late, r[0] * late + 1 - late, k)), e = Math.sin(q * Math.PI), w = swirl * e * (r[1] - 0.5); this.put(i, lerp(a[0], b[0], q) + e * arc * (r[1] - 0.5) + w * (b[2] - a[2]), lerp(a[1], b[1], q) + e * arc * r[2], lerp(a[2], b[2], q) + e * arc * (r[3] - 0.5) + w * 3, lerp(a[3], b[3], q), e * spin * r[1] * 5, e * spin * r[2] * 5, e * spin * r[3] * 3); });
    return this.done();
  }
  burst(F, age, { from = null, v = 6, up = 5, g = 13, floor = 0, shrink = 0 } = {}) {
    const c = from || F.reduce((s, f) => [s[0] + f[0] / this.n, s[1] + f[1] / this.n, s[2] + f[2] / this.n], [0, 0, 0]);
    F.forEach(([x, y, z, s], i) => { const r = this.r[i], dx = x - c[0] + (r[0] - 0.5) * 2, dy = y - c[1], dz = z - c[2] + (r[1] - 0.5) * 3, l = Math.hypot(dx, dy, dz) || 1, q = v * (0.4 + r[2]); const drag = (1 - Math.exp(-age * 1.1)) / 1.1; let Y = y + (dy / l * q * 0.6 + up * (0.3 + r[3])) * drag - g * age * age / 2; if (Y < floor + s / 2) Y = floor + s / 2; const w = age * 6; this.put(i, x + dx / l * q * drag, Y, z + dz / l * q * drag, s * (1 - shrink * clamp(age)), r[0] * w, r[1] * w, r[2] * w); });
    return this.done();
  }
}

// A floor of lit tiles. fn(x, z, i, j) gives [height, colour].
export class Tiles {
  constructor(scene, nx, nz, { size = 1, gap = 0.07, k = 0.9 } = {}) {
    Object.assign(this, { nx, nz, size, gap }); this.m = new THREE.InstancedMesh(rbox(1, 1, 1, 0.04, 1), blockMat(k), nx * nz); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.m.setColorAt(0, COL.set('#fff')); this.root = this.m; scene.add(this.m);
  }
  at(fn, { x = 0, z = 0, y = 0 } = {}) {
    let n = 0; const w = this.size - this.gap; Q.identity();
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, n++) { const X = x + (i - (this.nx - 1) / 2) * this.size, Z = z + (j - (this.nz - 1) / 2) * this.size, [h, c] = fn(X, Z, i, j); M.compose(P3.set(X, y + h / 2 - 0.3, Z), Q, S3.set(w, Math.max(0.02, h + 0.6), w)); this.m.setMatrixAt(n, M); this.m.setColorAt(n, c.isColor ? c : COL.set(c)); }
    this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; this.m.visible = true; return this;
  }
}

const fnOf = (o) => [o[0], o[1], o[2], o[3] ?? 1, o[4] || 0, o[5] || 0, o[6] || 0];
// N written pages that fly, stack and fold into shapes.
export class Sheets {
  constructor(scene, n, { w = 0.42, h = 0.58, color = '#e9e2d2', lines = 13, seed = 8 } = {}) {
    const r = rng(seed), map = canvasTex(256, 354, (g) => { g.fillStyle = color; g.fillRect(0, 0, 256, 354); g.strokeStyle = '#d8576a'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 0); g.lineTo(40, 354); g.stroke(); for (let i = 0; i < lines; i++) { const y = 34 + i * (310 / lines); g.strokeStyle = '#b9c2dd'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y + 6); g.lineTo(256, y + 6); g.stroke(); g.strokeStyle = '#2a3f9a'; g.lineWidth = 3; g.beginPath(); let x = 48; g.moveTo(x, y); while (x < 205 + r() * 40) { x += 5; g.lineTo(x, y + (r() - 0.5) * 9); } g.stroke(); } });
    this.n = n; this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9, color: '#cfcbc2' }), n); this.m.frustumCulled = false; this.m.castShadow = true; this.root = this.m; this.r = Array.from({ length: n }, () => [r(), r(), r(), r()]); scene.add(this.m);
  }
  put(i, x, y, z, s = 1, a = 0, b = 0, c = 0) { M.compose(P3.set(x, y, z), Q.setFromEuler(EU.set(a, b, c)), S3.set(s, s, s)); this.m.setMatrixAt(i, M); }
  // Pages are placed when the camera stands (see A.look), so that none hangs right in front of it or of `keep`, the face in the shot.
  each(fn, keep = null) { this.fn = fn; this.keep = keep; this.m.visible = true; return this; }
  place(eye) {
    const line = this.keep ? this.keep.clone().sub(eye) : null, len = line ? line.length() : 0; if (line) line.normalize();
    for (let i = 0; i < this.n; i++) { const o = fnOf(this.fn(i, this.r[i])); P3.set(o[0], o[1], o[2]).sub(eye); const far = P3.length(), on = line ? P3.dot(line) : 0, off = line ? Math.sqrt(Math.max(0, far * far - on * on)) : 9; if (far < 2.4 || (on > 0 && on < len - 0.4 && off < 0.75)) o[3] = 0.0001; this.put(i, ...o); }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

// Rockets: { t, at: [x, y, z], R, color, mark: true to open as the logo }
export class Fireworks {
  constructor(scene, target, list, n = 260) {
    this.g = group(scene); this.root = this.g; const r = rng(77);
    this.o = list.map((f) => { const N = f.mark ? 900 : n, geo = new THREE.BufferGeometry(), d = Array.from({ length: N }, () => { if (f.mark) { const [x, y] = target[Math.floor(r() * target.length)]; return [x * 2, y * 2, (r() - 0.5) * 0.05]; } const a = r() * TAU, u = r() * 2 - 1, q = Math.sqrt(1 - u * u), l = 0.82 + r() * 0.2; return [Math.cos(a) * q * l, u * l, Math.sin(a) * q * l]; }); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: f.size || 0.95, map: softDot, color: new THREE.Color(f.color || '#ffd27a').multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); p.frustumCulled = false; this.g.add(p); return { ...f, d, p, k: Array.from({ length: N }, r) }; });
  }
  at(t) {
    this.g.visible = true; for (const f of this.o) { const age = t - f.t, a = f.p.geometry.attributes.position, up = f.rise ?? 0.45, life = f.life || 1.9; f.p.visible = age > -up && age < life; if (!f.p.visible) continue;
      if (age < 0) { const q = 1 + age / up; for (let i = 0; i < f.d.length; i++) { const w = f.k[i] * 0.16; a.setXYZ(i, f.at[0] + noise(f.k[i] * 90, 1) * 0.12, lerp(f.from ?? 0, f.at[1], outCubic(clamp(q - w))), f.at[2]); } f.p.material.opacity = 0.35; } else { const e = outExpo(age / (f.mark ? 0.9 : 1.3)), drop = f.mark ? 0 : age * age * 1.1; f.d.forEach(([x, y, z], i) => a.setXYZ(i, f.at[0] + x * f.R * e, f.at[1] + y * f.R * e - drop, f.at[2] + z * f.R * e)); f.p.material.opacity = clamp((life - age) / (life * 0.6)) * (0.75 + 0.25 * Math.sin(age * 40 + f.t * 9)); } a.needsUpdate = true; }
  }
}

export function stage({ scene, camera, logo, script }, { place = 'quad', set = null, palette = {}, crowd = 0, seed = 71, aisle = 1.75, floor = null, floorRough = 0.4 } = {}) {
  const beat = script.beat.interval, [D1, D2] = script.beat.drops, STEP = beat * (beat < 0.45 ? 2 : 1), SPEED = STRIDE / STEP * (beat < 0.45 ? 1 : 0.8), owned = [], shots = [], L = buildLights(scene), base = { ...NIGHT, ...palette };
  const A = { scene, camera, L, D1, D2, beat, STEP, SPEED, logo };
  A.D = (n) => D1 + n * beat; A.E = (n) => D2 + n * beat; A.pulse = (t, k = 4) => Math.exp(-frac((t - D1) / beat + 1e-4) * k); A.phase = (t) => 0.25 + (t - D1) / (2 * STEP);
  A.logoTex = canvasTex(256, 256, (g) => g.drawImage(logo, 262, 232, 496, 506, 0, 0, 256, 256));
  const dots = (n) => { const g = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }); g.drawImage(logo, 262, 232, 496, 506, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, a = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 128) a.push([x, y]); return a; };
  const fine = dots(128).map(([x, y]) => [x / 128 - 0.5, 0.5 - y / 128]);
  A.mark = (cubes, o = {}) => { const n = o.px || 26; return cubes.shape(dots(n), n, n, { h: 6, ...o }); };
  const inside = new Set(dots(64).map(([x, y]) => y * 64 + x)); A.inLogo = (u, v) => u >= 0 && u < 1 && v >= 0 && v < 1 && inside.has(Math.floor(v * 64) * 64 + Math.floor(u * 64)); // u to the right, v down
  A.fireworks = (list, n) => A.own(new Fireworks(scene, fine, list, n));

  // ---- the place ----
  const W = place === 'quad' ? buildWorld(scene) : { sky: makeSky(scene) }; A.world = W;
  if (place === 'void') { const m = mesh(new THREE.CircleGeometry(160, 48), mat(floor || '#1b1636', { rough: floorRough, metal: 0.25, rimS: 0 }), 0, -0.01, 0, scene); m.rotation.x = -Math.PI / 2; m.castShadow = false; A.ground = m; }
  if (set) A.set = set(scene);
  A.paint = (o) => { const p = { ...base, ...o }, u = W.sky.material.uniforms; u.top.value.set(p.top); u.mid.value.set(p.mid); u.low.value.set(p.low); u.stars.value = p.stars; scene.fog.color.set(p.fog); scene.fog.density = p.fogD; L.hemi.color.set(p.hemi); L.hemi.groundColor.set(p.ground); L.hemi.intensity = p.hemiK; L.key.color.set(p.key); L.key.intensity = p.keyK; L.rim.color.set(p.rim); L.rim.intensity = p.rimK; L.warm.color.set(p.warm); L.warm.intensity = p.warmK; };

  // ---- everything a shot can show ----
  const rootOf = (o) => o.root || o.g || o;
  A.own = (o) => { const r = rootOf(o); if (!r.parent) scene.add(r); owned.push(r); return o; };
  A.on = (...list) => list.forEach((o) => { rootOf(o).visible = true; });
  A.actor = (name, id = name, scale = 0) => { const w = makeActor(name, A.logoTex); w.id = id; if (scale) w.root.scale.setScalar(scale); return A.own(w); };
  A.giant = (spec) => { const g = new Giant(spec); g.id = 'giant'; return A.own(g); };
  A.chai = () => A.own(new Chai(scene));
  A.cubes = (n, o) => A.own(new Cubes(scene, n, o)); A.tiles = (x, z, o) => A.own(new Tiles(scene, x, z, o));
  const papers = []; A.sheets = (n, o) => { papers.push(A.own(new Sheets(scene, n, o))); return papers.at(-1); };
  A.prop = (fn) => { const g = new THREE.Group(); fn(g); return A.own(g); };
  A.tag = (text, { h = 0.34, bg = '#ffffff', fg = '#25143f', wide = 512 } = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(text, { w: wide, h: 160, bg, fg, size: 120 }), toneMapped: false, depthTest: true, fog: false })); s.scale.set(h * wide / 160, h, 1); return A.own(s); };
  A.tagAt = (s, p, k = 1) => { if (k <= 0) return; s.visible = true; s.userData.s ||= s.scale.clone(); s.position.copy(p); s.scale.copy(s.userData.s).multiplyScalar(outBack(k)); };

  // Turns somebody to stone for this frame; the face stays.
  const stones = [], rock = mat('#8d8fa3', { rough: 0.95, normal: 'stone', ns: 0.8, rimS: 0.25 });
  A.stone = (w) => { w.rock ||= (() => { const l = [], g = (m) => (m === w.faceMat ? m : rock); w.root.traverse((o) => { if (o.isMesh) l.push([o, o.material, Array.isArray(o.material) ? o.material.map(g) : g(o.material)]); }); return l; })(); w.rock.forEach(([o, , m]) => { o.material = m; }); stones.push(w); };

  // ---- acting ----
  A.saying = (id, t) => script.lines.some((l) => (l.as || l.who) === id && t >= l.at && t < l.at + (l.secs || l.max * 0.8)) && Math.sin(t * 30) > -0.35;
  const faceOf = (w, t, f) => { const o = { ...(typeof f === 'string' ? FACES[f] : f) }; if (!o) return COOL; if ((o.eyes ?? 1) > 0.4 && Math.abs(((t + (w.id || '').length * 0.7) % 2.9) - 1.4) < 0.055) o.eyes = 0.08; if (A.saying(w.id, t)) o.mouth = 'talk'; return o; };
  A.put = (w, t, { x = 0, y = 0, z = 0, yaw = 0, tilt = 0, pose = 'stand', face = COOL, seat = false } = {}) => { const r = w.root; r.visible = true; r.position.set(x, y, z); r.rotation.set(tilt, yaw, 0); w.pose(typeof pose === 'string' ? poseOf(pose, t, seat) : pose); if (w.mood) w.mood(typeof face === 'string' ? (A.saying('giant', t) ? 'speak' : face) : 'stern'); else w.face(faceOf(w, t, face)); (w.extra || []).forEach((f) => f(t)); if (w.tick) w.tick(t); return V(x, y, z); };
  // Walks on the beat. `hands`: pocket, pockets, cup, free, or arm angles.
  A.walkPose = (t, { hands = 'pocket', sip = 0, look = [0, 0], lead = 0, wide = 0.5, knee = 0.95 } = {}) => {
    const p = walkPose(A.phase(t) + lead, { A: wide, K: knee }); if (hands === 'pocket' || hands === 'pockets' || hands === 'cup') Object.assign(p, { armL: [-0.05, 0.36, 0.1], elbowL: 0.72 }); if (hands === 'pockets') Object.assign(p, { armR: [-0.05, 0.36, 0.1], elbowR: 0.72 }); if (hands === 'cup') Object.assign(p, { armR: [lerp(0.55, 1.12, sip), lerp(0.02, 0.05, sip), lerp(-0.3, -0.62, sip)], elbowR: lerp(1.42, 2.12, sip) });
    if (typeof hands === 'object') Object.assign(p, hands); return Object.assign(p, { headX: -0.06 - sip * 0.16 - look[1], headY: look[0], headZ: 0.05 });
  };
  A.walk = (w, t, { x = 0, y = 0, z = 0, t0 = 0, yaw = 0, sp = SPEED, face = COOL, ...o } = {}) => { const d = (t - t0) * sp; return A.put(w, t, { x: x + Math.sin(yaw) * d, y, z: z + Math.cos(yaw) * d, yaw, pose: A.walkPose(t, o), face }); };
  A.crowd = Array.from({ length: crowd }, (_, i) => { const r = (n) => frac(Math.sin((i + 1) * n + seed) * 4375.85), side = i % 2 ? 1 : -1, w = A.actor('x' + (i * 3 + (i >> 1)) % 40); w.id = 'x' + i; w.side = side; w.k = r(12.99); w.home = V(side * (aisle + r(78.2) * 2.7), 0, -13.5 + (i >> 1) * 2.05 + r(37.7) * 0.8); w.turn = -side * (0.25 + r(5.1) * 0.5); return w; });
  A.people = (t, fn) => A.crowd.forEach((w, i) => { const o = fn(w, i); if (o) A.put(w, t + w.k * 3, { x: w.home.x, z: w.home.z, yaw: w.turn, face: 'calm', ...o }); });

  // ---- camera, light, hits ----
  A.cam = (t, p, l, { fov = 45, roll = 0, hits = [], amp = 0.2, d = 0.5, loose = 0.018, punch = 0 } = {}) => {
    const q = V(...p); q.add(V(noise(t * 0.9, 5) * loose, noise(t * 1.1, 6) * loose, noise(t * 0.7, 7) * loose)); let f = fov;
    for (const h of hits) { const a = t - h; if (a < 0 || a > d) continue; const k = (1 - a / d) ** 2 * amp; q.add(V(noise(a * 34, 1) * k, noise(a * 38, 2) * k, 0)); f -= punch * Math.exp(-a * 9); }
    camera.position.copy(q); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.fov = f; camera.updateProjectionMatrix(); camera.lookAt(...(l.isVector3 ? l.toArray() : l));
  };
  const glint = [0, 1].map(() => A.own(new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), color: new THREE.Color(2.2, 2.2, 3), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))));
  A.glint = (w, t, t0, d = 0.5, k = 1) => { const q = inv(t0, t0 + d, t), a = q <= 0 || q >= 1 ? 0 : Math.sin(q * Math.PI); if (!a) return; w.root.updateMatrixWorld(true); glint.forEach((s, i) => { s.visible = true; s.position.copy(w.head.localToWorld(V((i ? 1 : -1) * 0.105, 0.31, 0.32))); s.scale.setScalar(0.42 * a * k); s.material.rotation = q * 0.7; }); };
  A.lit = (p, size = 9, { face = [0.7, 1.9, 1.7], k = 7, color = '#ffe2cf', key, rimDir, dust = 1 } = {}, t = 0) => { L.focus(p, size, { ...(key && { key }), ...(rimDir && { rimDir }) }); L.face.position.set(p.x + face[0], p.y + face[1], p.z + face[2]); L.face.intensity = k; L.face.color.set(color); if (dust) motes.at(V(p.x, 0, p.z), t, dust); };
  A.lamp = (p, k, color = '#a9b6ff', reach = 26) => { L.pulse.position.set(...(p.isVector3 ? p.toArray() : p)); L.pulse.intensity = k; L.pulse.color.set(color); L.pulse.distance = reach; };
  const cracks = [new Cracks(scene, '#9fb2ff', 7, 5.5), new Cracks(scene, '#c7a8ff', 19, 7)], rings = Array.from({ length: 7 }, () => new Ring(scene)), smashes = [0, 1, 2].map((i) => new Smash(scene, 60, 33 + i)), float = new Float(scene), trails = new Trails(scene), motes = new Dust(scene); let nc = 0, nr = 0, ns = 0, floating = null;
  A.ring = (p, age, { life = 0.9, R = 9, color = '#c9d2ff', y = 0 } = {}) => { const r = rings[nr++ % 7]; r.m.material.color.set(color).multiplyScalar(1.3); r.at(p, age, life, R); r.m.position.y = 0.06 + y; };
  A.crack = (p, age, { life = 2, k = 1, color = '#9fb2ff' } = {}) => { const c = cracks[nc++ % 2]; c.parts.forEach((m) => m.material.color.set(color).multiplyScalar(1.35)); c.at(p, age, life, k); };
  A.smash = (p, age, { k = 0.7, r = 1.5, color = '#a7a4cf' } = {}) => { const s = smashes[ns++ % 3]; s.m.material.color.set(color); s.at(p, age, k, r); };
  A.boom = (p, age, { k = 1, color = '#9fb2ff', smash = 0 } = {}) => { A.crack(p, age, { color, k }); A.ring(p, age, { R: 11 * k, color }); if (smash) A.smash(p, age, { k: smash }); };
  A.float = (p, t, lift, o = {}) => { floating = [p, t, lift, o]; }; A.trails = (p, t, k = 1, slow = 1) => trails.at(p, t, k, slow);
  // Look of the frame: a flash and a colour split on every hit that has happened.
  A.look = (t, o = {}, hits = [], k = 1) => papers.forEach((s) => { if (s.m.visible) s.place(camera.position); }) || hits.reduce((g, h) => { const a = t - h; return a < 0 || a > 1 ? g : { ...g, flash: Math.max(g.flash || 0, 0.42 * k * Math.exp(-a * 20)), ab: (g.ab || 0) + 0.012 * k * Math.exp(-a * 5) }; }, { exposure: 1.2, bloom: 0.62, ...o });
  // In front of a giant's face, which may look down.
  A.faceCam = (t, w, { from = 12, to = 9, drop = -0.9, side = 0, fov = 45, roll = -0.04, hits = [], amp = 0.35, k = 0, color = '#ff6a2a', light = 95 } = {}) => { w.root.updateMatrixWorld(true); const p = w.head.localToWorld(V(0, 0.27, 0.25)), n = w.head.localToWorld(V(0, 0.27, 1.25)).sub(p).normalize(); L.focus(p, 14); A.lamp(p.clone().addScaledVector(n, 7).add(V(0, -6, 0)), light, color); const q = p.clone().addScaledVector(n, lerp(from, to, k)).add(V(side, 0, 0)); A.cam(t, q.toArray(), p.clone().add(V(0, drop, 0)), { fov, roll, hits, amp }); return p; };

  A.shot = (a, b, fn) => shots.push({ a, b, fn });
  A.reel = () => ({
    shotAt: (t) => shots.findIndex((s) => t >= s.a && t < s.b),
    frame: (t) => {
      owned.forEach((r) => { r.visible = false; }); stones.splice(0).forEach((w) => w.rock.forEach(([o, m]) => { o.material = m; })); A.paint({}); nc = nr = ns = 0; floating = null; cracks.forEach((c) => c.at(V(), -1)); rings.forEach((r) => r.at(V(), -1)); smashes.forEach((s) => s.at(V(), -1)); trails.at(V(), 0, 0); motes.at(V(), 0, 0); L.face.intensity = L.pulse.intensity = 0; W.sky.material.uniforms.mono.value = 0; if (W.setAerial) { W.setAerial(false); W.far.visible = true; } if (A.each) A.each(t);
      const s = shots.find((q) => t >= q.a && t < q.b) || shots.at(-1), G = s.fn(t, inv(s.a, s.b, t)) || {}, [c, ft, lift, o] = floating || [V(), 0, 0, {}]; float.at(c, ft, lift, { ...o, eye: camera.position }); return G;
    },
  });
  return A;
}
let starTex = null;
const star = () => (starTex ||= canvasTex(128, 128, (g) => { g.translate(64, 64); for (const [a, w, l] of [[0, 5, 62], [Math.PI / 2, 5, 62], [Math.PI / 4, 3, 26], [-Math.PI / 4, 3, 26]]) { g.save(); g.rotate(a); const q = g.createLinearGradient(-l, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.restore(); } }));
