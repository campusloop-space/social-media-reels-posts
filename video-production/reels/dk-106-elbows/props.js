// Things of episode 6: Daksha as a woman (girl), the falling stars, the lock in the sky, the white archive of Veloria,
// the green crystal, the rock she steps off, splashes, and the poses of this night. Everything is a pure function of time.
import * as THREE from 'three';
import { V, rng, lerp, clamp, smooth, canvasTex, group } from '/lib.js';
import { person, POSES, CURLS } from '/cine/people.js';
import { motes, sheet, halo, uni, col, glyphs, GLYPH, NOISE } from '/cine/beings-kit.js';
import { Feathers, birdUniforms } from '/cine/beings-feather.js';
import { stone, solid, MAT } from '/cine/nature.js';

// ================================================================ DAKSHA, THE WOMAN: one look for all later episodes ================
// HOW TO USE (episodes 7 to 12):
//   import { girl } from '/reels/dk-106-elbows/props.js';
//   const her = F.own(await girl(F));                      // the same object that person() gives, so twoShot, head(), hand(), hold() all work
//   her.at(t, { x, y, z, yaw, floor: ground, pose, face, look, say, ... });   // all options of people.js, with calmer defaults: she stands, cloth and hair move softly
//   her.shine(t, 1);                                       // AFTER at(): her own green-gold light on everything near her (lamp 0), the soft halo and the rising sparks. 0: out
//   her.lit({ ... });                                      // AFTER at(): the lights her face needs at night (F.rimFor with her colours). In a two-shot ask one for each face
// Extra options of at():
//   stars 0..1    galaxies under her skin: 0.25 is her rest, 1 the whole sky (only when she is happy or does not notice)
//   galaxy 0..1   the night sky spreads over her skin until (at 1) it also covers the middle of her face, where they normally leave room for her features. For one close picture
//   aura 0..1     strength of the glow of skin and dress. 1 is her rest at night, 0 when her light goes out
//   coat 0..1     1: the grey keeper's coat of Veloria, no glow, no ribbon, no feather in her hair (before she fell)
//   sleeve 1      how long her wide sleeves are, or [left, right]: 0.2 is a sleeve pushed up to the elbow
//   seams true    outlines of skirt, cape and sleeves. Say false when she lies or is carried, or black patches show
//   size 0.945    she is as tall as Prince. With the size of the engine (1.02) she is a head taller, and he, who is 19, looks like a boy beside her:
//                 keep the default in every picture that shows both of them, and put them on ground of the same height
//   ribbon true   the blue ribbon around her LEFT wrist, the same one that the parrot wore. feather true: one parrot feather behind her left ear
// Light that suits her: moon from behind, key '#ffe6c4' from the front side, exposure 1.15 to 1.3, bloom 0.6 to 0.8. Never light her only from the front.
// Her sleeves are wide: do not point an open sleeve at the lens. Seen from the side her face needs dof below 0.3, or the lashes melt.
// A mouth that is open by only a few percent shows a white strip of teeth with sharp corners. This keeps the lips closed until a vowel is
// really spoken. girl() already does it for her; for any other person call softLips(prince) once after he is made.
const VOWELS = ['MTH_A', 'MTH_E', 'MTH_I', 'MTH_O', 'MTH_U'];
export function softLips(who) {
  const express = who.express.bind(who), slots = VOWELS.map((k) => who.shape[k]).filter((i) => i !== undefined);
  who.express = (t, o) => { express(t, o); if (!o.say) return; for (const { morphTargetInfluences: m } of who.w.faceMeshes) for (const i of slots) m[i] *= smooth(clamp((m[i] - 0.10) / 0.32)); };
  return who;
}

const AS_TALL_AS_HE = 0.945;
export async function girl(F) {
  const her = softLips(await person(F, 'daksha')), base = her.at.bind(her), { w } = her, bone = her.rig.bone, rest = her.rig.at;
  dressUp(w); fineStars(w); paleNails(her); w.seams = her.lines.filter((m) => w.sheets.some((s) => s.geometry === m.geometry)); const ribbon = wristRibbon(her), plume = hairFeather(); bone.head.add(plume.root); plume.root.position.set(0.084, w.eyeC.y - rest.head[1] + 0.034, w.eyeC.z - rest.head[2] - 0.088);
  const cool = halo('#c4ffb8', 1.0), warm = halo('#ffe2a0', 1.0), dust = motes(F, 64, 'float t = uAge*(0.10 + 0.12*r.w) + r.x*7.0, k = fract(t), a = r.y*6.2832 + uAge*0.25*(r.z - 0.3) + floor(t)*2.4; float R = 0.26 + 0.34*q.x; p = vec3(spin(a).x*R, k*1.95, spin(a).y*R); s = 0.011*(0.35 + q.y*q.y*1.3); c = vec4(mix(vec3(0.55, 1.0, 0.68), vec3(1.0, 0.85, 0.5), q.z)*2.2, sin(k*3.1416)*uK*(0.6 + 0.4*sin(uAge*3.0 + r.x*40.0)));', uni({ uK: 1 }), { star: 0.7, seed: 12 });
  const light = group(null); light.add(cool, warm, dust); her.root.add(light); light.visible = false;
  her.at = (t, o = {}) => {
    her.body.size = o.size ?? AS_TALL_AS_HE;
    const cuff = [o.sleeve ?? 1].flat(); w.cuffs.forEach(({ s, len }, i) => { s.len = len.map((x) => x * (cuff[i] ?? cuff[0])); }); const coat = o.coat ?? 0, aura = (o.aura ?? 1) * (1 - coat), still = o.walk || o.blend ? {} : { pose: 'stand' };
    base(t, { ...still, float: 0, sea: 0.15, spark: 1.25, stars: 0.25 * aura, glow: { k: 0.34 * aura, color: '#dcffc0' }, ...o }); if (o.quick) return her;
    w.skies.forEach((m) => { m.uniforms.uSky.value = o.galaxy ?? 0; }); light.visible = false; wear(w, coat); if (o.seams === false) w.seams.forEach((m) => { m.visible = false; }); ribbon.root.visible = (o.ribbon ?? true) && coat < 0.5; plume.root.visible = (o.feather ?? true) && coat < 0.5 && (o.alpha ?? 1) > 0.5; plume.at(t, aura); if (ribbon.root.visible) ribbon.at(t, o.wind); return her;
  };
  her.shine = (t, k = 1, { lamp = 1, reach = 3.2, at = null, color = '#dcffc0', sparks = 1, halo: h = 1, i = 0 } = {}) => {
    const f = V(Math.sin(her.body.yaw), 0, Math.cos(her.body.yaw)), chest = her.part('upperChest'), p = at || chest.clone().addScaledVector(f, 0.42).add(V(0, 0.10, 0)); if (k * lamp > 0) F.lamp(i, p, 0.20 * k * lamp, color, reach);
    light.visible = k > 0.01; const local = her.root.worldToLocal(chest.clone()); cool.put(local.clone().add(V(0, 0.02, -0.12)), 2.3, 0.10 * k * h); warm.put(local.clone().add(V(0, -0.45, -0.12)), 2.8, 0.09 * k * h); dust.at(t); dust.u.uK.value = k * sparks; dust.visible = sparks > 0; return her;
  };
  her.lit = (o = {}) => { F.rimFor(her.head(), { k: 0.8, key: 0.85, face: 0.55, rim: 1.7, color: '#ffe6c4', rimColor: '#9fe8d8', ...o }); return her; };
  return her;
}

// The dress: brighter emerald, feathers painted into the cloth towards the hem, sleeves cut so that the wrist can be seen.
const HERS = { tint: '#13905c', deep: '#063a34', trim: [0.92, 0.56, 0.16] }, COAT = { tint: '#a4acb6', deep: '#39424e', trim: [0.62, 0.68, 0.74] };
const FEATHERED = (reps) => `{ float rw = vU.y * 17.0, row = floor(rw), y = fract(rw), x = fract(vU.x * ${reps}.0 + 0.5 * mod(row, 2.0)) - 0.5, tip = 1.0 - 2.3 * x * x; if (y > tip) { x = fract(x + 1.0) - 0.5; y -= 1.0; tip = 1.0 - 2.3 * x * x; row += 1.0; }
    float near = tip - y, rim = smoothstep(0.16, 0.03, near), shaft = smoothstep(0.05, 0.015, abs(x)) * smoothstep(1.0, 0.3, y), barb = 0.5 + 0.5 * sin((y * 1.4 + abs(x) * 1.7) * 40.0), far = 1.0 - smoothstep(0.25, 0.8, fwidth(vU.x * ${reps}.0)), k = uPlume * smoothstep(0.10, 0.62, vU.y) * mix(0.4, 1.0, far);
    float away = 1.0 - clamp(abs(dot(N, V)), 0.0, 1.0); vec3 sheen = mix(vec3(0.02, 0.62, 0.30), vec3(0.02, 0.30, 0.55), smoothstep(0.25, 0.85, away + 0.25 * sin(row * 2.1 + vU.x * 60.0)));
    c = mix(c, c * (0.55 + 0.55 * smoothstep(0.0, 1.0, y)) * (0.92 + 0.12 * barb) + sheen * 0.20 * smoothstep(0.1, 0.9, y), k); c = mix(c, vec3(0.42, 0.95, 0.50) * 0.55, k * rim * 0.42); c += uTrim * k * shaft * 0.16; }\n `;
function dressUp(w) {
  const gold = 'vec3(0.80, 0.44, 0.10)', hem = 'float hem = max(smoothstep(0.972';
  w.dress = w.mats.filter((m) => m.uniforms.uDeep); if (!w.dress.length) throw new Error('the dress of Daksha was not found');
  for (const m of w.dress) {
    const reps = m.fragmentShader.match(/fract\(vU\.x \* (\d+)\.0\) - 0\.5/)?.[1];
    m.fragmentShader = m.fragmentShader.replaceAll(gold, 'uTrim').replaceAll('uniform vec3 uDeep;', 'uniform vec3 uDeep, uTrim; uniform float uPlume;'); if (reps) m.fragmentShader = m.fragmentShader.replaceAll(hem, FEATHERED(reps * 2) + hem);
    m.uniforms.uTrim = { value: new THREE.Vector3(...HERS.trim) }; m.uniforms.uPlume = { value: 1 }; m.needsUpdate = true;
  }
  w.sheets.filter((s) => s.sleeve).forEach((s) => { s.len = s.len.map((_, i) => lerp(0.175, 0.36, 0.5 - 0.5 * Math.cos(i / s.n * Math.PI * 2))); }); // short on the arm, long below it
  w.cuffs = [8, 6].map((seed) => w.sheets.find((s) => s.sleeve && s.seed === seed)).map((s) => ({ s, len: [...s.len] })); // left, right
  w.tipped = w.mats.filter((m) => m.uniforms.uTip); w.tips = w.tipped.map((m) => m.uniforms.uTip.value.clone());
}
// The largest stars under her skin look like spots in a close-up: they become smaller and more.
// lamp: how the light of the place mixes into the stars. The full night sky (galaxy) shines by itself.
function fineStars(w) { const big = 'dots(p + 0.71, 38.0, uTime * 0.7) * 3.4', lamp = 'min(neb, vec3(0.90)) * (0.58 + 0.50 * min(E, vec3(1.1))) + c * 0.12 * E', all = w.mats.filter((m) => m.defines?.STARS !== undefined && m.fragmentShader.includes(big) && m.fragmentShader.includes(lamp)); if (!all.length) throw new Error('the stars of Daksha were not found'); all.forEach((m) => { m.uniforms.uSky = { value: 0 }; m.fragmentShader = 'uniform float uSky;\n' + m.fragmentShader.replace(big, 'dots(p + 0.71, 112.0, uTime * 0.7) * 2.6').replace('dots(p + 0.37, 78.0, uTime) * 2.6', 'dots(p + 0.37, 134.0, uTime) * 2.6').replace(lamp, `mix(${lamp}, neb * vec3(1.0, 1.15, 1.45) * 1.7 + vec3(0.006, 0.016, 0.070), uSky)`); m.defines.MASK = `max(${m.defines.MASK}, ${m === w.faceMat ? 'step(vT, 0.5)' : '1.0'} * step(0.001, uSky) * smoothstep(-0.16, 0.16, uSky * 1.5 - 0.25 - f3(p * 11.0 + uTime * 0.05)))`; m.needsUpdate = true; }); w.skies = all; }
// Her nails: mother-of-pearl instead of dark red. The file turns them inside out, so the outline draws them, not the skin.
function paleNails(her) {
  const skin = her.w.skinMat, own = []; her.root.traverse((o) => { if (o.material === skin) own.push(o.geometry); }); const put = (m, after, code) => { if (!m.fragmentShader.includes(after)) throw new Error('the skin of Daksha was not found'); m.fragmentShader = m.fragmentShader.replace(after, `${after}\n  { float nail = smoothstep(1.38, 1.62, tx.r / max(tx.g, 0.02)) * (1.0 - smoothstep(0.62, 0.80, tx.g)); ${code} }`); m.needsUpdate = true; };
  put(skin, 'if (a < 0.4) discard; thin = 0.0;', 'c = mix(c, vec3(0.90, 0.80, 0.70), nail); gloss = max(gloss, nail * 0.7);');
  const lines = her.lines.filter((m) => own.includes(m.geometry)); if (!lines.length) throw new Error('the outline of her hands was not found'); lines.forEach((m) => put(m.material, 'gl_FragColor = vec4(mix(c * c * 0.5, uInkC, uInkK) * 0.55 * uLit, 1.0);', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.62, 0.52, 0.46), nail);'));
}
const mixC = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
function wear(w, k) { for (const m of w.dress) { const u = m.uniforms; u.uTint.value.copy(mixC(HERS.tint, COAT.tint, k)); u.uDeep.value.copy(mixC(HERS.deep, COAT.deep, k)); u.uTrim.value.set(...HERS.trim.map((x, i) => lerp(x, COAT.trim[i], k))); u.uPlume.value = 1 - k; } w.tipped.forEach((m, i) => m.uniforms.uTip.value.copy(w.tips[i]).lerp(new THREE.Color('#5a6470'), k)); }

// His ribbon around her left wrist: two turns, a small bow on the back of the hand, two ends that hang and swing.
const BLUE = () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.42, emissive: '#1244c4', emissiveIntensity: 0.55, map: canvasTex(64, 256, (g, a, b) => { g.fillStyle = '#2f7bff'; g.fillRect(0, 0, a, b); g.fillStyle = '#9cc8ff'; g.fillRect(5, 0, 5, b); g.fillRect(a - 10, 0, 5, b); g.fillStyle = 'rgba(8,24,90,.20)'; for (let y = 0; y < b; y += 4) g.fillRect(0, y, a, 1.5); }, { repeat: [1, 1] }) });
function band(points, across, wide, mat, shared = null) { // a strip along points; across[i]: the way of its width. shared: a geometry of the same length to fill again
  const n = points.length, g = shared || new THREE.BufferGeometry(); if (!shared) { const uv = [], idx = []; for (let i = 0; i < n; i++) uv.push(0, i / (n - 1) * 3, 1, i / (n - 1) * 3); for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); }
  const P = g.attributes.position; points.forEach((p, i) => { const a = across[i], h = wide / 2; P.setXYZ(i * 2, p.x - a.x * h, p.y - a.y * h, p.z - a.z * h); P.setXYZ(i * 2 + 1, p.x + a.x * h, p.y + a.y * h, p.z + a.z * h); }); P.needsUpdate = true; g.computeVertexNormals(); if (shared) return null; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; return m;
}
function wristRibbon(her) {
  const h = her.rig.at.handL, L = 0.016, root = group(null), mat = BLUE(); her.rig.bone.handL.add(root); // on the bare skin, just before the hand; L: where the second turn ends
  let ry = 0.02, rz = 0.02; const p = V(); her.root.traverse((o) => { if (!o.isSkinnedMesh || o.userData.ink || o.material !== her.w.skinMat) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); if (Math.abs(p.x - h[0] - 0.004) > 0.012 || Math.abs(p.y - h[1]) > 0.07) continue; ry = Math.max(ry, Math.abs(p.y - h[1])); rz = Math.max(rz, Math.abs(p.z - h[2])); } }); ry += 0.0035; rz += 0.0035; // how thick the wrist is
  const turn = (x0, x1, grow) => { const pts = [], ac = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2; pts.push(V(lerp(x0, x1, i / 36) + L, Math.cos(a) * (ry + grow), Math.sin(a) * (rz + grow))); ac.push(V(1, 0, 0)); } return band(pts, ac, 0.013, mat); };
  root.add(turn(-0.020, -0.010, 0), turn(-0.010, -0.003, 0.0012)); const K = V(L - 0.010, ry + 0.004, 0.002), knot = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 10), mat); knot.position.copy(K); knot.scale.set(1.1, 0.8, 1.2); root.add(knot);
  for (const s of [-1, 1]) { const pts = [], ac = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2; pts.push(K.clone().add(V(s * 0.0036 * (1 - Math.cos(a)), 0.0080 * Math.sin(a) + 0.004 * (1 - Math.cos(a)), s * 0.0110 * (1 - Math.cos(a))))); ac.push(V(1, 0.12, -0.3 * s).normalize()); } root.add(band(pts, ac, 0.0115, mat)); }
  const N = 12, ends = [-1, 1].map((s) => { const m = band(Array.from({ length: N }, () => V()), Array.from({ length: N }, () => V(1, 0, 0)), 0.011, mat); m.s = s; root.add(m); return m; }), M = new THREE.Matrix4(), down = V(), side = V();
  return { root, at(t, wind) { // the ends know where the ground is, whatever the arm does
    root.updateWorldMatrix(true, false); M.copy(root.matrixWorld).invert(); down.set(0, -1, 0).transformDirection(M); const blow = typeof wind === 'number' ? wind : 0.3;
    for (const m of ends) { const pts = [], ac = [], q = K.clone().add(V(0, 0, m.s * 0.004)), d = V(0.15 * m.s, 0.55, m.s * 0.9).normalize(); for (let i = 0; i < N; i++) { pts.push(q.clone()); const k = i / (N - 1); d.lerp(down, 0.30).add(V(0.10 * Math.sin(t * 1.9 + k * 3 + m.s) * blow, 0, 0.13 * Math.sin(t * 1.5 + k * 4 + m.s * 2) * blow)).normalize(); q.addScaledVector(d, 0.0088 + 0.0012 * m.s); const o = Math.hypot(q.y / (ry + 0.005), q.z / (rz + 0.005)); if (o < 1 && q.x < L + 0.02) { q.y /= Math.max(o, 0.2); q.z /= Math.max(o, 0.2); } side.set(1, 0, 0).addScaledVector(d, -d.x); if (side.lengthSq() < 0.05) side.set(0, 0, 1).addScaledVector(d, -d.z); ac.push(side.clone().normalize()); } band(pts, ac, 0.011, mat, m.geometry); }
  } };
}
// One green feather stays behind her ear: the bird is not gone. Centimetres, in the frame of the head.
function hairFeather() {
  const U = birdUniforms(); U.uNeck.value.set(0, 0, 0); U.uSelf.value = 0.22; U.uStars.value = 0.5; const c = (x) => new THREE.Color(x), f = (o) => ({ p: V(...o.p), t: V(...o.t).normalize(), n: V(...o.n).normalize(), len: o.len, wide: o.wide, bend: o.bend, lift: 0, long: 1, seed: o.seed, soft: 0.05, a: c(o.a), b: c(o.b) });
  const list = [f({ p: [0, 0, 0], t: [0.10, -0.80, -0.52], n: [1, 0.10, 0.12], len: 9.5, wide: 0.95, bend: 0.045, seed: 0.62, a: '#12a566', b: '#b6f07a' }), f({ p: [0.12, 0.1, 0.2], t: [0.16, -0.95, -0.16], n: [1, 0.12, 0.2], len: 6.4, wide: 0.72, bend: 0.05, seed: 0.35, a: '#1660d0', b: '#5ff0d0' })], fl = new Feathers(list, U, { live: true, nx: 2, ny: 7 }), root = group(null); fl.mesh.scale.setScalar(0.01); root.add(fl.mesh);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 14, 12), new THREE.MeshStandardMaterial({ color: '#ffc861', emissive: '#c07a1c', emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.6 })); bead.position.set(0.002, 0.002, 0.002); root.add(bead);
  return { root, at(t, k) { U.uTime.value = t; U.uGlow.value = 0.22 * k; } };
}

// ================================================================ the sky of this night =============================================
const FAR = 'mat4 rr = mat4(mat3(viewMatrix)); vec4 qq = projectionMatrix * rr * vec4(p, 1.0); gl_Position = qq.xyww;', HASH = 'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }', GONE = 'gl_Position = vec4(2.0, 2.0, 2.0, 1.0);';
function quads(slots, seed, material) { const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), r = rng(seed); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; g.instanceCount = slots; g.setAttribute('a', new THREE.InstancedBufferAttribute(Float32Array.from({ length: slots * 3 }, () => r()), 3)); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...material })); o.frustumCulled = false; return o; }
// Hundreds of falling stars, all out of one point of the sky. at(t, k, from): k 0..1 how many, from: direction of the point they come from
// wide 0..1.25: how far around that point they are spread, in radians. big: how thick the lines are
export function starfall(slots = 760) {
  const u = uni({ uT: 0, uK: 1, uFrom: V(0, 1, -0.3), uLong: 1, uWide: 1.25, uBig: 1 }), o = quads(slots, 91, { uniforms: u, vertexShader: `attribute vec3 a; varying vec2 vU; varying vec3 vC; uniform float uT, uK, uLong, uWide, uBig; uniform vec3 uFrom; ${HASH}
    void main(){ float per = 1.3 + a.y*2.4, s = uT/per + a.z*9.0, n = floor(s), age = fract(s)*per; vec2 id = vec2(a.x*91.0, n); float life = 0.55 + 0.75*h(id + 3.1), k = age/life, on = step(h(id + 7.7), uK)*step(k, 1.0);
      vec3 R = normalize(uFrom), e1 = normalize(cross(vec3(0.0, 0.0, 1.0), R)), e2 = cross(R, e1); float az = 6.2832*h(id), th = 0.05 + uWide*sqrt(h(id + 1.3)); vec3 out0 = e1*cos(az) + e2*sin(az); float go = (0.10 + 0.42*h(id + 9.0))*k, len = (0.05 + 0.17*h(id + 2.0))*uLong*sin(3.1416*min(k*1.05, 1.0))*(0.4 + th), along = th + go - (1.0 - uv.x)*len;
      vec3 p = R*cos(along) + out0*sin(along), wide = normalize(cross(out0, R)); float bright = pow(h(id + 4.0), 3.0); p += wide*(uv.y - 0.5)*(0.0045 + 0.010*bright)*uBig; vU = uv; vC = on*sin(3.1416*k)*(0.35 + 1.5*bright)*mix(vec3(0.62, 0.92, 1.0), vec3(1.0, 0.84, 0.56), step(0.66, h(id + 6.0)))*smoothstep(-0.02, 0.10, p.y); ${FAR} if (on < 0.5) ${GONE} }`,
    fragmentShader: 'varying vec2 vU; varying vec3 vC; void main(){ float y = min(abs(vU.y - 0.5)*2.0, 1.0), x = clamp(vU.x, 0.0, 1.0)/0.94, w = exp(-y*y*(9.0 + 40.0*max(1.0 - x, 0.0))), head = exp(-pow((1.0 - x)*20.0, 2.0) - y*y*7.0); gl_FragColor = vec4(vC*(pow(min(x, 1.0), 2.2)*w*step(x, 1.0)*1.3 + head*3.4)*(1.0 - smoothstep(0.8, 1.0, y)), 1.0); }' });
  o.renderOrder = -998; return { root: o, at(t, k = 1, from = V(0, 1, -0.3), long = 1, wide = 1.25, big = 1) { o.visible = k > 0; u.uWide.value = wide; u.uBig.value = big; u.uT.value = t; u.uK.value = k; u.uFrom.value.copy(from); u.uLong.value = long; } };
}
// Stars that come down close by: a streak, a flash and a ring on the water. at(t, k, [x0, z0, x1, z1])
export function starsInWater(slots = 44) {
  const U = uni({ uT: 0, uK: 1, uLean: 0.55, uBox: new THREE.Vector4() });
  const layer = (order, code, frag) => { const o = quads(slots, 17, { uniforms: U, vertexShader: `attribute vec3 a; varying vec2 vU; varying vec3 vC; uniform float uT, uK, uLean; uniform vec4 uBox; ${HASH}
    void main(){ float per = 2.2 + a.y*2.6, s = uT/per + a.z*7.0, n = floor(s), age = fract(s)*per, fall = 0.45; vec2 id = vec2(a.x*57.0, n); float on = step(h(id + 7.7), uK); vec3 foot = vec3(mix(uBox.x, uBox.z, h(id)), 0.012, mix(uBox.y, uBox.w, h(id + 1.7))), D = normalize(vec3(-uLean*(0.8 + 0.4*h(id + 5.0)), -1.0, 0.12)), tone = mix(vec3(0.62, 0.95, 1.0), vec3(1.0, 0.86, 0.56), step(0.6, h(id + 6.0))); vec4 w; vU = uv; ${code} vC = tone*on*kk; gl_Position = projectionMatrix*viewMatrix*w; if (kk*on < 0.004) ${GONE} }`, fragmentShader: `varying vec2 vU; varying vec3 vC; void main(){ ${frag} }` }); o.renderOrder = order; return o; };
  const streak = layer(4, 'float k = age/fall, kk = step(k, 1.0)*smoothstep(0.0, 0.2, k); vec3 head = foot - D*(1.0 - k)*5.0, eye = normalize(cameraPosition - head), sd = normalize(cross(D, eye)); float far = max(1.0, length(cameraPosition - head)/4.0); w = vec4(head - D*(1.0 - uv.x)*1.5*sqrt(far) + sd*(uv.y - 0.5)*0.036*far, 1.0);', 'float y = min(abs(vU.y - 0.5)*2.0, 1.0), x = clamp(vU.x, 0.0, 1.0); gl_FragColor = vec4(vC*(pow(x, 2.4)*exp(-y*y*(10.0 + 30.0*(1.0 - x)))*1.6 + exp(-pow((1.0 - x)*22.0, 2.0) - y*y*6.0)*4.0), 1.0);');
  const ring = layer(3, 'float b = age - fall, kk = step(0.0, b)*exp(-max(b, 0.0)*1.7); w = vec4(foot + vec3(uv.x - 0.5, 0.0, uv.y - 0.5)*2.0*(0.12 + b*0.75), 1.0);', 'float r = length(vU - 0.5)*2.0, l = smoothstep(0.10, 0.0, abs(r - 0.86)) + 0.5*smoothstep(0.08, 0.0, abs(r - 0.58)) + exp(-r*r*16.0)*1.2; gl_FragColor = vec4(vC*l*0.9, 1.0);');
  const root = group(null); root.add(streak, ring); return { root, at(t, k, box, lean = 0.55) { root.visible = k > 0; U.uLean.value = lean; U.uT.value = t; U.uK.value = k; U.uBox.value.set(...box); } };
}
// White lines that cross the dark of her eye while she looks up
export function eyeStars(bird) {
  const list = bird.eyes.map((e, i) => { const m = sheet(new THREE.SphereGeometry(1.3 * 1.035, 40, 30), `vec3 d = normalize(vP); if (d.z < 0.30) discard; vec2 q = d.xy; float s = 0.0; for (int j = 0; j < 8; j++) { float f = float(j) + uS*11.0, per = 0.62 + 0.7*h21(vec2(f, 1.0)), ph = uAge/per + h21(vec2(f, 2.0))*5.0, n = floor(ph), k = fract(ph); vec2 a = vec2(h21(vec2(f, n)) - 0.75, h21(vec2(n, f + 4.0))*0.9 - 0.05), dr = normalize(vec2(0.62, -0.78)), v2 = q - a; float u = dot(v2, dr), v = dot(v2, vec2(dr.y, -dr.x)), hd = k*1.25 - 0.15; s += exp(-v*v*5200.0)*smoothstep(hd - 0.42, hd, u)*step(u, hd)*sin(k*3.1416); s += exp(-(v*v + (u - hd)*(u - hd))*2600.0)*1.8*sin(k*3.1416); }
    o = vec4(vec3(0.78, 0.94, 1.0)*s*uK*smoothstep(0.30, 0.55, d.z)*smoothstep(0.80, 0.62, length(q)), 1.0); o.a = s;`, uni({ uK: 0, uS: i }), { side: THREE.FrontSide }); m.renderOrder = 7; e.g.add(m); m.visible = false; return m; });
  return { at(t, k) { list.forEach((m) => { m.visible = k > 0.01; m.at(t); m.u.uK.value = k; }); } };
}
// A picture of the parrot as people draw star pictures: points and thin lines
const starBird = () => canvasTex(1024, 1024, (g, W) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.lineCap = 'round'; const P = [[0.02, 0.40], [0.16, 0.47], [0.27, 0.40], [0.17, 0.33], [0.13, 0.20], [0.24, 0.02], [0.17, -0.16], [0.02, -0.28], [-0.12, -0.44], [-0.27, -0.62], [-0.16, -0.30], [-0.24, -0.08], [-0.20, 0.14], [-0.10, 0.28], [-0.06, 0.52], [-0.17, 0.60], [0.03, 0.10], [-0.03, -0.14], [-0.13, -0.28]], at = ([x, y]) => [W * (0.5 + x * 0.62), W * (0.5 - y * 0.62)];
  const line = (...l) => { g.beginPath(); l.forEach((i, k) => g[k ? 'lineTo' : 'moveTo'](...at(P[i]))); g.stroke(); }; for (const [wd, c] of [[16, 'rgba(120,120,120,.10)'], [3.2, 'rgba(255,255,255,.55)']]) { g.lineWidth = wd; g.strokeStyle = c; line(13, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13); line(0, 14, 15, 13); line(4, 16, 17, 18, 10); line(16, 12); }
  const r = rng(4); P.forEach((p, i) => { const [x, y] = at(p), s = i === 1 ? 34 : 13 + r() * 12, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, '#fff'); q.addColorStop(0.22, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); });
}, { srgb: false });
// The lock: rings of light with teeth and letters around the bird made of stars. at(t, {p, size, turn: 0..1 (the rings find their places), open: 0..1})
export function skyLock() {
  const m = sheet(new THREE.PlaneGeometry(2, 2), `vec2 q = vUv*2.0 - 1.0; float r = length(q), a = atan(q.y, q.x)/6.2832 + 0.5; vec3 c = vec3(0.0); float op = uOpen, e = op*op;
    for (int i = 0; i < 3; i++) { float f = float(i), off = (1.0 - uTurn)*(i == 1 ? -0.37 : 0.29 + 0.17*f), aa = fract(a + off + 1.0), R = 0.40 + 0.155*f + e*(0.18 + 0.20*f), cell = abs(fract(aa*3.0) - 0.5)*2.0, gap = smoothstep(0.90 - 0.55*e, 0.94 - 0.50*e, cell), th = step(0.5, fract(aa*(36.0 + 18.0*f)))*0.016;
      float body = smoothstep(0.0095, 0.004, abs(r - R - th)) + 0.75*smoothstep(0.0055, 0.002, abs(r - R + 0.030)) + exp(-abs(r - R)*46.0)*0.22, key = smoothstep(0.022, 0.010, length(vec2((fract(aa*3.0) - 0.5)*6.2832*R/3.0, r - R - 0.008)))*1.8; c += (mix(cA, cB, 0.25 + 0.35*f)*body*(1.0 - gap*0.96) + cB*key)*(1.0 - 0.75*op); }
    float n = 42.0, tw = (a - uAge*0.012 + (1.0 - uTurn)*0.1)*n, R4 = 0.845 + e*0.5; vec2 g = glyph(tGlyph, vec2(fract(tw), (r - R4)/0.075 + 0.5), h21(vec2(mod(floor(tw), n), 2.0))*5.0); c += (cA*g.x*1.1 + cA*g.y*0.45)*(1.0 - op); c += cA*(smoothstep(0.004, 0.0015, abs(r - R4 + 0.052)) + smoothstep(0.004, 0.0015, abs(r - R4 - 0.052)))*(1.0 - op);
    vec2 b = q*1.9/(1.0 + e*1.6); float inside = step(max(abs(b.x), abs(b.y)), 1.0), bird = texture2D(tBird, b*0.5 + 0.5).r*inside, tk = 0.75 + 0.25*sin(uAge*3.0 + r*20.0); c += mix(vec3(0.75, 1.0, 0.86), cB, 0.2)*bird*bird*2.6*tk*(1.0 - smoothstep(0.55, 1.0, op)); c += cA*exp(-r*r*9.0)*0.10*(1.0 + 5.0*op*(1.0 - op)); float wave = abs(r - op*1.15); c += cB*exp(-wave*30.0)*op*(1.0 - op)*4.5;
    c *= uK*(1.0 - smoothstep(0.93, 1.0, r)); o = vec4(c, max(c.r, max(c.g, c.b)));`, { ...uni({ uTurn: 0, uOpen: 0, uK: 1, cA: col('#8dffd0'), cB: col('#ffe09a') }), tGlyph: { value: glyphs() }, tBird: { value: starBird() } }, { head: GLYPH }), core = halo('#e8fff0', 2.2), root = group(null); root.add(m, core);
  return { root, at(t, { p, size = 10, turn = 0, open = 0, k = 1, eye = null } = {}) { root.visible = true; root.position.copy(p); if (eye) root.lookAt(eye); m.scale.setScalar(size); m.at(t); m.u.uTurn.value = turn; m.u.uOpen.value = open; m.u.uK.value = k; core.put(V(0, 0, 0.05), size * (0.6 + 2.6 * open), 0.10 * k + 1.1 * Math.max(0, Math.sin(Math.PI * clamp(open * 1.15))) ** 1.5); } };
}

// ================================================================ the rock and the water ============================================
// A rock as high as a chair, with a flat top, that stands in shallow water. top: y of its top
export function boulder(x, z, floor, top) {
  const h = (top - floor + 0.12) / 2, m = solid(stone((p) => { const e = 1 + 0.10 * Math.sin(p.x * 4 + p.z * 3) + 0.07 * Math.sin(p.z * 7 - p.x * 5 + p.y * 3), y = clamp(p.y * 1.35, -1, 0.93 + 0.012 * Math.sin(p.x * 5)), slim = 1 - 0.16 * Math.max(0, y); p.set(p.x * 0.40 * e * slim, y * h, p.z * 0.36 * e * slim); }, 5), MAT.rock()); m.position.set(x, floor - 0.10 + h, z); m.rotation.y = 0.5; const root = group(null); root.add(m); return { root, top: m.position.y + 0.93 * h };
}
// Drops that jump when somebody falls into the water. at(age, p, size)
export function splash(F) {
  const drops = motes(F, 170, 'float a = r.x*6.2832, up = 1.1 + 2.5*r.y*r.y, out0 = 0.12 + 0.95*r.z, t = max(uAge - 0.03*r.w, 0.0); p = vec3(spin(a).x*(0.16 + out0*t), up*t - 4.9*t*t, spin(a).y*(0.16 + out0*t))*uS; s = 0.026*uS*(0.35 + q.x*q.x); c = vec4(mix(vec3(0.42, 0.68, 0.95), vec3(0.95, 1.0, 1.0), q.y)*0.95, step(0.001, uAge)*smoothstep(-0.02, 0.03, p.y)*0.85);', uni({ uS: 1 }), { seed: 31, solid: true });
  const crown = sheet(new THREE.CylinderGeometry(1, 0.72, 1, 48, 6, true), 'float y = vUv.y, n = vn(vec2(vUv.x*26.0, y*2.0 - uAge*3.0)), tooth = 0.45 + 0.5*vn(vec2(vUv.x*34.0, 3.0)), k = smoothstep(tooth, tooth - 0.25, y)*(0.35 + 0.65*n); o = vec4(vec3(0.62, 0.84, 1.0)*(0.5 + 0.6*y), k*uK);', uni({ uK: 1 }), { add: false }), root = group(null); root.add(drops, crown);
  return { root, at(age, p, size = 1) { root.visible = age > 0 && age < 1.4; if (!root.visible) return; root.position.copy(p).setY(0.005); drops.at(age); drops.u.uS.value = size; const k = clamp(age / 0.42), H = 0.36 * size * Math.sin(Math.PI * clamp(k * 0.92 + 0.05)), wide = 0.22 * size + age * 0.75; crown.visible = k < 1; crown.scale.set(wide, Math.max(0.001, H), wide); crown.position.y = H / 2; crown.at(age); crown.u.uK.value = 0.75 * (1 - k * k); } };
}
export function flatStone() { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: '#b8c6e4', emissive: '#7f97c8', emissiveIntensity: 0.5, roughness: 0.4 })), root = group(null); m.scale.set(0.040, 0.011, 0.031); m.castShadow = true; root.add(m); return { root, at(p, spin = 0, tilt = 0, size = 1) { root.visible = true; root.position.copy(p); root.rotation.set(tilt, spin, 0); root.scale.setScalar(size); } }; }

// ================================================================ the archive of Veloria ============================================
const TIER = 0.42, BAY = 1.2, HALF = 1.45, BACK = 1.70, HIGH = 26, LONG = 70, MID = -22, DZ = -6.6, f3 = (x) => x.toFixed(3);
export const DARK = { x: HALF + 0.10, y: TIER * 3, z: DZ }; // where the crystal lies: right side, the board in the middle of the dark shelf
const WALL = `${NOISE} uniform float uT;
  vec3 wall(float y, float z, float side, float far){ float ty = y/${f3(TIER)}, tier = floor(ty), v = fract(ty), bz = z/${f3(BAY)}, bay = floor(bz), u = fract(bz), n = 15.0 + floor(7.0*h21(vec2(bay*1.7 + side*31.0, tier))), sx = u*n, id = floor(sx), f = fract(sx), hs = h21(vec2(id + bay*17.0 + side*5.0, tier*3.1 + 7.0)), h2 = h21(vec2(id*1.3 + tier, bay*2.7 + side)), near = 1.0 - smoothstep(0.25, 0.9, far*n/${f3(BAY)});
    float tall = 0.60 + 0.30*hs, body = smoothstep(tall + 0.012, tall - 0.012, v)*smoothstep(0.02, 0.10, f)*smoothstep(0.98, 0.90, f), round = 0.72 + 0.28*sin(3.1416*f), label = step(abs(v - 0.30), 0.045)*step(abs(f - 0.5), 0.26)*step(0.35, h2);
    vec3 shade = vec3(0.40, 0.49, 0.63), slab = mix(vec3(0.70, 0.80, 0.92), vec3(0.97, 0.99, 1.0), hs)*round; slab = mix(slab, vec3(0.42, 0.55, 0.70), label*0.7); slab += vec3(0.25, 0.62, 0.95)*step(0.90, h2)*(0.45 + 0.25*sin(uT*1.3 + hs*40.0)); vec3 c = mix(shade, slab, body); c = mix(mix(shade, vec3(0.84, 0.90, 0.97), 0.62), c, near); c *= mix(0.66, 1.0, smoothstep(1.0, 0.70, v))*mix(0.72, 1.0, smoothstep(0.0, 0.06, u)*smoothstep(1.0, 0.94, u));
    float dk = step(0.5, side)*step(abs(z - (${f3(DZ)})), 0.60)*step(1.5, tier)*step(tier, 4.5); return mix(c, vec3(0.020, 0.032, 0.045) + vec3(0.03, 0.045, 0.055)*body*round, dk); }`;
export function archive(F) {
  const root = group(null), u = { uT: { value: 0 } }, paint = (code, side = THREE.FrontSide) => new THREE.ShaderMaterial({ fog: true, side, uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), ...u }, vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}', fragmentShader: `varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n${WALL}\nvoid main(){ ${code}\n#include <fog_fragment>\n}` });
  const wallMat = paint('gl_FragColor = vec4(wall(vW.y, vW.z, step(0.0, vW.x), length(fwidth(vW.yz)))*(0.86 + 0.14*smoothstep(0.0, 3.0, vW.y)), 1.0);', THREE.DoubleSide), walls = []; for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(LONG, HIGH * TIER), wallMat); w.position.set(s * BACK, HIGH * TIER / 2, MID); w.rotation.y = -s * Math.PI / 2; root.add(w); walls.push(w); }
  // the floor is polished: it asks the walls what it mirrors
  const floorMat = paint('vec3 E = normalize(cameraPosition - vW); vec2 wob = (vec2(vn(vW.xz*3.0), vn(vW.xz*3.0 + 9.0)) - 0.5)*0.012; vec3 R = reflect(-E, normalize(vec3(wob.x, 1.0, wob.y))); float sd = step(0.0, R.x), t = ((sd*2.0 - 1.0)*1.70 - vW.x)/(abs(R.x) < 0.001 ? 0.001 : R.x); vec3 h = vW + R*t; float fr = 0.30 + 0.60*pow(1.0 - max(E.y, 0.0), 3.0); vec3 w = mix(wall(max(h.y, 0.0), h.z, sd, 0.02 + t*0.004), vec3(0.86, 0.92, 1.0), smoothstep(6.0, 10.5, h.y)); float line = smoothstep(0.010, 0.0, abs(abs(vW.x) - 0.62))*0.35 + smoothstep(0.010, 0.0, abs(fract(vW.z/2.4 + 0.5) - 0.5)*2.4)*0.25*step(abs(vW.x), 0.62); gl_FragColor = vec4(mix(vec3(0.60, 0.68, 0.80), w, fr) - line*0.35, 1.0);'), fl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, LONG).rotateX(-Math.PI / 2), floorMat); fl.position.z = MID; root.add(fl);
  const white = new THREE.MeshStandardMaterial({ color: '#dfe7f2', roughness: 0.5, emissive: '#8fa4c0', emissiveIntensity: 0.22 }), I = new THREE.Matrix4(), POSTS = 48, x = (HALF + BACK) / 2, deep = BACK - HALF, boards = new THREE.InstancedMesh(new THREE.BoxGeometry(deep, 0.024, LONG), white, (HIGH + 1) * 2), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(deep, HIGH * TIER, 0.030), white, POSTS * 2);
  [-1, 1].forEach((s, j) => { for (let i = 0; i <= HIGH; i++) boards.setMatrixAt(j * (HIGH + 1) + i, I.makeTranslation(s * x, i * TIER, MID)); for (let i = 0; i < POSTS; i++) posts.setMatrixAt(j * POSTS + i, I.makeTranslation(s * x, HIGH * TIER / 2, 6 - i * BAY)); }); for (const m of [boards, posts]) { m.receiveShadow = true; m.frustumCulled = false; root.add(m); }
  const back = sheet(new THREE.SphereGeometry(60, 24, 16), 'float y = normalize(vP).y; o = vec4(mix(vec3(0.74, 0.83, 0.95), vec3(0.97, 0.99, 1.0), smoothstep(-0.05, 0.55, y)), 1.0);', {}, { add: false, side: THREE.BackSide, write: true }); back.renderOrder = -5; root.add(back);
  const letters = motes(F, 90, 'float t = uAge*(0.03 + 0.03*r.w) + r.x*3.0, k = fract(t); p = vec3((r.y - 0.5)*2.4, 0.2 + k*7.0, -r.z*17.0 + 1.5); s = 0.016*(0.4 + q.x*q.x); c = vec4(mix(vec3(0.35, 0.62, 1.0), vec3(0.8, 0.95, 1.0), q.y)*1.4, sin(k*3.1416)*0.9);', {}, { star: 0.6, seed: 8 }); root.add(letters);
  // the dark shelf: its inside, and years of dust on the boards
  const inside = new THREE.Mesh(new THREE.BoxGeometry(deep - 0.004, TIER * 3 - 0.03, BAY - 0.04), new THREE.MeshStandardMaterial({ color: '#141c26', roughness: 0.95, side: THREE.BackSide })); inside.position.set(x, TIER * 3.5, DZ); root.add(inside);
  const dust = canvasTex(512, 256, (g, a, b) => { const r = rng(6); g.fillStyle = '#8b97a6'; g.fillRect(0, 0, a, b); for (let i = 0; i < 2600; i++) { const s = 0.5 + r() * 1.8; g.fillStyle = `rgba(${r() > 0.5 ? '235,240,246' : '70,82,96'},${0.10 + r() * 0.30})`; g.fillRect(r() * a, r() * b, s, s); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(225,232,240,${0.05 + r() * 0.10})`; g.beginPath(); g.ellipse(r() * a, r() * b, 20 + r() * 60, 8 + r() * 24, r() * 3, 0, 7); g.fill(); } }), old = new THREE.MeshStandardMaterial({ color: '#4c5868', roughness: 0.9, map: dust });
  for (const i of [2, 3, 4]) { const s = new THREE.Mesh(new THREE.BoxGeometry(deep + 0.006, 0.027, BAY - 0.034), old); s.position.set(x - 0.003, i * TIER, DZ); s.receiveShadow = true; root.add(s); }
  return { root, at(t, { through = false } = {}) { root.visible = true; walls[1].visible = inside.visible = !through; u.uT.value = t; letters.at(t); } }; // through: the wall behind the right shelves is gone, a camera can look out of the dark shelf
}
// The green crystal: a voice lives in it. at(t, p, k, turns, size): k 0..1 how strongly it speaks. p null: its place was set by hold()
export function crystal() {
  const parts = [new THREE.CylinderGeometry(0.0105, 0.0125, 0.046, 6, 1), new THREE.ConeGeometry(0.0105, 0.017, 6).translate(0, 0.0315, 0), new THREE.ConeGeometry(0.0125, 0.013, 6).rotateX(Math.PI).translate(0, -0.0295, 0)], mat = new THREE.MeshStandardMaterial({ color: '#17c983', emissive: '#12e087', emissiveIntensity: 0.6, roughness: 0.12, metalness: 0.15, flatShading: true }), root = group(null), body = group(root), glow = halo('#7dffb8', 1.6), core = sheet(new THREE.CylinderGeometry(0.0055, 0.0055, 0.050, 8, 1, true), 'float y = vUv.y, l = 0.5 + 0.5*sin(y*46.0 - uAge*13.0)*sin(y*17.0 + uAge*7.0); o = vec4(vec3(0.75, 1.0, 0.82)*l*uK*1.6, l);', uni({ uK: 1 }));
  for (const g of parts) { const m = new THREE.Mesh(g, mat); m.castShadow = true; body.add(m); } body.add(core); core.renderOrder = 6; root.add(glow);
  return { root, at(t, p, k = 0.4, turns = [0, 0, 0], size = 1) { root.visible = true; if (p) { root.position.copy(p); root.quaternion.identity(); } body.rotation.set(...turns); body.scale.setScalar(size); mat.emissiveIntensity = 0.10 + 1.15 * k; mat.color.set('#17c983').multiplyScalar(0.55 + 0.45 * clamp(k * 2)); core.at(t); core.visible = k > 0.02; core.u.uK.value = k; glow.put(V(), 0.34 * size, 0.62 * k); return this; } };
}

// ================================================================ poses of this night (see people-poses.js for the language) ========
const on = (P, o) => ({ ...P, ...o }), ft = (b, x = 1, z = 0, yaw = 0.14, up = 0) => ({ p: [b.hw * x + 0.012, 0, z], r: [0, yaw, 0], k: [0.10, 0, 1], up });
const { stand } = POSES, arm = (h, p, f, n, c = CURLS.rest) => ({ h, p, f, n, c });
Object.assign(POSES, {
  // she lands: arms a little open and low, palms forward, chest up
  arrive: (t, b) => { const a = arm([b.sh + 0.17 + 0.012 * Math.sin(t * 0.9), -b.arm * 0.83, 0.12], [0.7, 0.1, -1], [0.35, -1, 0.42], [-0.35, -0.25, 1], [0.05, 0.08, 0.16, 0.24, 0.3]); return on(stand(t, b), { sp: [-0.045, 0, 0], hd: [0.02, 0, 0], L: a, R: a }); },
  // arms folded like wings: hands at the shoulders, elbows out. Look at these
  elbows: (t, b) => { const a = arm([b.sh + 0.085, 0.060, 0.120], [1, -0.30, 0.30], [-0.80, 0.10, -0.62], [-0.25, -0.75, -0.6], [0.1, 0.30, 0.35, 0.40, 0.46]); return on(stand(t, b), { sp: [0.03, 0, 0], hd: [0.10, 0, 0], shr: [0.07, 0.07], L: a, R: a }); },
  // the left one opens like a hinge: the elbow stays, the hand goes up
  hinge: (t, b) => on(POSES.elbows(t, b), { L: arm([b.sh + b.arm * 0.50, b.arm * 0.40, 0.13], [0.8, -1, 0.05], [0.16, 1, 0.05], [-0.1, 0, 1], [0.05, 0.08, 0.10, 0.14, 0.20]) }),
  // he looks at his own elbow
  ownElbow: (t, b) => on(stand(t, b), { sp: [0.04, 0.06, 0], hd: [0.16, 0.2, 0], shr: [0.10, 0], L: arm([b.sh * 0.35, -b.arm * 0.12, b.arm * 0.44], [1, 0.12, 0.35], [-0.75, 0.66, 0.05], [0.1, 0, -1], [0.3, 0.5, 0.55, 0.6, 0.65]) }),
  wings: (t, b) => { const a = arm([b.sh + b.arm * 0.86, b.arm * 0.12 + 0.02 * Math.sin(t * 2.2), -0.02], [0, -0.7, -1], [1, 0.10, -0.05], [0, -1, 0.1], [0, 0.03, 0.05, 0.09, 0.14]); return on(stand(t, b), { sp: [-0.05, 0, 0], hd: [-0.08, 0, 0], shr: [0.04, 0.04], L: a, R: a }); },
  // the step into the air, and the short way down
  step: (t, b) => on(POSES.wings(t, b), { hip: [0, -0.03, 0.10], sp: [0.02, 0, 0], a: ft(b, 0.8, 0.30, 0.05, 0.10), b: ft(b, 0.8, -0.04, 0.05) }),
  drop: (t, b) => { const a = arm([b.sh + b.arm * 0.62, b.arm * 0.62, -0.02], [0.3, -1, -0.6], [0.65, 1, -0.05], [0.4, -0.6, 0.2], CURLS.open), leg = (len, z, pitch) => ({ air: 1, p: [b.hw * 0.8, -b.leg * len, z], r: [pitch, 0.05, 0], k: [0.05, 0, 1], up: 0 }); return on(stand(t, b), { sp: [0.02, 0, 0], hd: [0.02, 0, 0], shr: [0.10, 0.10], L: a, R: a, a: leg(0.92, 0.10, -0.4), b: leg(0.95, -0.04, -0.5) }); },
  // she lies in his arms: back against one arm, knees over the other
  carried: (t, b) => { const leg = (len, z, pitch) => ({ air: 1, p: [b.hw * 0.75, -b.leg * len, z], r: [pitch, 0, 0], k: [0.05, 1, 0.55], up: 0 }); return { hip: [0, 0, 0], hipR: [-0.92, 0, 0], sp: [0.38, 0.10, 0.04], hd: [0.34, 0, 0], shr: [0.02, 0.02], L: arm([b.sh * 0.6, b.arm * 0.10, b.arm * 0.42], [1, -0.4, 0], [-0.3, 0.7, 0.2], [0, 0.2, -1]), R: arm([-0.02, -b.arm * 0.58, b.arm * 0.36], [1, -0.5, 0], [-0.9, -0.3, 0.2], [0, -0.3, -1], [0.2, 0.3, 0.34, 0.4, 0.44]), a: leg(0.66, 0.16, -0.55), b: leg(0.62, 0.06, -0.65) }; },
  // he waits with open arms; then he holds
  ready: (t, b) => { const a = arm([b.sh + 0.10, -b.arm * 0.42, b.arm * 0.66], [0.9, -1, -0.2], [0.05, 0.15, 1], [-0.35, 0.95, 0], CURLS.cup); return on(stand(t, b), { hip: [0, -0.07, -0.03], hipR: [0.03, 0, 0], sp: [0.06, 0, 0], hd: [-0.06, 0, 0], shr: [0.03, 0.03], L: a, R: a, a: ft(b, 1.5, 0.05, 0.3), b: ft(b, 1.5, -0.06, 0.3) }); },
  holding: (t, b) => { const a = arm([b.sh + 0.02, -b.arm * 0.52 + Math.sin(t * 1.4) * 0.004, b.arm * 0.56], [0.9, -1, -0.3], [-0.4, 0.15, 1], [-0.2, 1, 0], CURLS.cup); return on(stand(t, b), { hip: [0, -0.03, 0.02], sp: [-0.10, 0, 0], hd: [0.05, 0, 0], shr: [0.04, 0.04], L: a, R: a, a: ft(b, 1.35, 0.06, 0.25), b: ft(b, 1.35, -0.04, 0.25) }); },
  // the flat stone: drawn back low, then the arm whips across
  windUp: (t, b) => on(stand(t, b), { hip: [0.02, -0.10, -0.06], hipR: [0.06, -0.45, 0], sp: [0.16, -0.62, -0.12], hd: [0.0, 0.75, 0.06], shr: [0, 0.03], L: arm([b.sh + 0.10, -b.arm * 0.45, b.arm * 0.55], [0.8, -1, 0], [0.2, 0.1, 1], [0, -1, 0]), R: arm([b.sh + b.arm * 0.62, -b.arm * 0.40, -b.arm * 0.36], [0.4, -0.8, -0.5], [0.8, -0.1, -0.5], [0, -1, 0.2], CURLS.hold), a: ft(b, 1.0, 0.28, 0.05), b: ft(b, 1.2, -0.20, 0.5) }),
  thrown: (t, b) => on(stand(t, b), { hip: [0, -0.09, 0.10], hipR: [0.10, 0.35, 0], sp: [0.22, 0.52, 0.10], hd: [-0.16, -0.55, 0], shr: [0, 0.03], L: arm([b.sh + 0.05, -b.arm * 0.86, -b.arm * 0.20], [0.3, 0, -1], [0.05, -1, -0.2], [-1, 0, 0]), R: arm([b.sh * 0.1, -b.arm * 0.26, b.arm * 0.86], [0.9, -0.7, 0], [-0.55, 0, 1], [0, -1, 0], CURLS.open), a: ft(b, 1.0, 0.30, 0.05), b: { p: [b.hw * 1.1, 0, -0.24], r: [-0.55, 0.3, 0], k: [0.1, 0, 1], up: 0 } }),
});
