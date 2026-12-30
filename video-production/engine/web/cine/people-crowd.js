// Students for corridors and classrooms: crowd(F, n). Four small models are made out of the same characters, thinned out to about
// 6000 triangles, and their motion is baked into a texture. One draw call per model, every student has own colours and an own beat.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '/lib.js';
import { Wardrobe } from './people-wear.js';
import { Body } from './people-body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (x) => new THREE.Color(x), rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const MAN = 'HairSample_Male', TALL = 'Sakurada_Fumiriya', DRESS = 'HairSample_Female', SHINO = 'Sendagaya_Shino', BOB = 'Sendagaya_Shibu', RED = 'Darkness_Shibu';
// what is baked: name -> [pose, frames, seconds]. Walk is one full cycle, the others go forwards and back.
const MOTION = { walk: ['walk', 16, 0], stand: ['idle', 5, 4], phone: ['phone', 4, 4], cross: ['armsCrossed', 4, 4], laugh: ['laugh', 6, 0.57], stare: ['stand', 3, 3], run: ['run', 12, 0], cheer: ['reachUp', 3, 2] };
const SKIN = ['#d9b496', '#c99f7f', '#b98a68', '#e2c1a6', '#a87a5a'], HAIR = ['#120d10', '#1b1315', '#2a1b17', '#0c0a0e', '#3a2419'], TOP = ['#5b7fa3', '#a85a50', '#cfc5b0', '#5f8267', '#7d6a92', '#bd9355', '#454c5a', '#9fb0bf', '#87505f', '#d6cfc3'], LOW = ['#2b3346', '#20222b', '#4a4238', '#5a6474', '#332c36', '#7c7361'];

async function models() {
  const long = (w) => w.wear(MAN, 'bottoms', { ink: 0 }), feet = (w, fit) => w.wear(MAN, 'shoes', { fit, ink: 0 }), done = async (shape, base, face, hair, dress, h = {}) => { const w = await Wardrobe.on(base, shape); await w.face(face, { ink: 0, sculpt: { long: 1.08, eye: 0.84, jaw: 0.97 } }); await w.skin(); await w.hair(hair, { kinds: ['hair'], ...h }); await dress(w); return w; };
  return Promise.all([
    done({ shoulders: 1.02, head: 0.96 }, MAN, MAN, MAN, async (w) => { await w.wear(MAN, 'tops', { ink: 0 }); await long(w); await feet(w); }),
    done({ legs: 1.04, girth: 1.0, head: 0.95 }, MAN, TALL, TALL, async (w) => { await w.skinMore((p) => Math.abs(p.x) > w.at.upperArmL[0] + 0.06 && p.y > w.at.hips[1]); await w.wear(TALL, 'tops', { ink: 0 }); await long(w); await feet(w); }),
    done({ legs: 1.05, head: 0.94, neck: 1.04 }, DRESS, RED, BOB, async (w) => { await w.wear(MAN, 'tops', { ink: 0, fit: 0.90 }); await w.wear(MAN, 'bottoms', { ink: 0, fit: 0.93 }); await feet(w, 0.92); }),
    done({ legs: 1.06, head: 0.93, neck: 1.06 }, DRESS, SHINO, SHINO, async (w) => { await w.wear(DRESS, 'tops', { ink: 0 }); await w.wear(MAN, 'bottoms', { ink: 0, fit: 0.93 }); await feet(w, 0.92); }, { long: { from: 1.40, k: 1.3 } }),
  ]);
}

// Joins points that are near each other and keeps one of them: the motion of that point can then be taken from the full body.
function thin(w, most = 3600) { for (let k = 1; ; k *= 1.18) { const low = thinner(w, k); if (low.src.length <= most || k > 2.6) return low; } } // skin and cloth keep a least detail, so the aim may stay out of reach
function thinner(w, size) {
  const slotOf = (m) => (m === w.faceMat ? 0 : m === w.skinMat || (w.skins || []).includes(m) ? 0 : m === w.hairMat || m === w.napeMat ? 1 : m.userData.kind === 'bottoms' ? 3 : m.userData.kind === 'shoes' ? 4 : 2);
  const out = { src: [], uv: [], info: [], idx: [] }, a = w.at, eye = w.eyeC, seen = new Set();
  for (const { g, m, ink } of w.meshes) {
    if (ink || seen.has(g)) continue; seen.add(g); const face = m === w.faceMat, slot = slotOf(m), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, T = g.attributes.tone, used = new Map(), map = new Map(), light = face ? null : reader(m.uniforms.map.value), p = V();
    const cell = (i, tone) => (face ? [0.0105, 0.012, 0.010, 0.009, 0.009, 0.006, 0.006, 0.006][tone] : slot === 1 ? 0.016 : slot === 0 ? (Math.abs(P.getX(i)) > a.handL[0] - 0.02 ? 0.009 : 0.016) : slot === 4 ? 0.010 : slot === 3 ? 0.017 : 0.021);
    const at = (i) => { if (map.has(i)) return map.get(i); const tone = face ? T.getX(i) : 0, s = cell(i, tone) * (face ? Math.min(size, 1.3) : slot === 1 ? size : Math.min(size, 1.35)); p.fromBufferAttribute(P, i); const key = [Math.round(p.x / s), Math.round(p.y / s), Math.round(p.z / s), N.getX(i) > 0 ? 1 : 0, N.getZ(i) > 0 ? 1 : 0, tone, slot === 1 ? T.getX(i) : 0].join(); let k = used.get(key); if (k === undefined) { k = out.src.length; used.set(key, k); out.src.push([g, i]); out.uv.push(face ? U.getX(i) : 0.998, face ? U.getY(i) : 0.255); const l = light ? light(U.getX(i), U.getY(i)) : 1, head = smooth(clamp((p.y - a.neck[1] + 0.01) / 0.05)) * (p.y > eye.y - 0.20 ? 1 : 0); out.info.push(slot, l, face ? tone + 1 : 0, head); } map.set(i, k); return k; };
    for (let q = 0; q < g.index.count; q += 3) { const t = [0, 1, 2].map((d) => g.index.getX(q + d)); if (face && T.getX(t[0]) === 4) continue; const v = t.map(at); if (v[0] !== v[1] && v[1] !== v[2] && v[0] !== v[2]) out.idx.push(...v); }
  }
  return out;
}
// how light a cloth picture is at a point: this keeps the folds
function reader(map) { const im = map?.image; if (!im?.getContext) return null; const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.drawImage(im, 0, 0, s, s); const d = g.getImageData(0, 0, s, s).data; let sum = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { sum += d[i] + d[i + 1] + d[i + 2]; n++; } const mean = sum / Math.max(1, n); return (u, v) => { const x = Math.floor((((u % 1) + 1) % 1) * (s - 1)), y = Math.floor((((v % 1) + 1) % 1) * (s - 1)), i = (y * s + x) * 4; return clamp(0.55 + 0.45 * (d[i] + d[i + 1] + d[i + 2]) / mean, 0.45, 1.3); }; }

// all motions of one model: two textures, a row for every frame, a column for every point
function bake(w, low) {
  const g = w.finish(), body = new Body(w.rig, 3, w.sole()), n = low.src.length, rows = Object.values(MOTION).reduce((s, m) => s + m[1], 0), A = new Float32Array(n * rows * 4), B = new Float32Array(n * rows * 4), at = {}, meshes = new Map(); g.traverse((o) => { if (o.isSkinnedMesh) meshes.set(o.geometry, o); });
  const p = V(), q = V(), M = new THREE.Matrix4(), S = new THREE.Matrix4(), si = new THREE.Vector4(), sw = new THREE.Vector4(); let row = 0; g.updateMatrixWorld(true); const cyc = 2 * body.b.leg * lerp(0.62, 0.80, clamp((1.15 - 0.6) / 1.2)), stride = 2 * body.b.leg * 1.35;
  for (const [name, [pose, frames, secs]] of Object.entries(MOTION)) {
    at[name] = [row, frames, secs, pose === 'run' ? stride : cyc];
    for (let f = 0; f < frames; f++, row++) {
      const o = pose === 'walk' ? { pose, walk: 1.15, dist: f / frames * cyc } : pose === 'run' ? { pose, walk: 3.8, dist: f / frames * stride } : { pose }, t = secs ? f / Math.max(1, frames - 1) * secs : 0; body.place({}); body.solve(t, o); w.hairs.solve(t, body, { sea: 0, wind: null, floor: 0 }); g.updateMatrixWorld(true); w.rig.skeleton.update(); const K = w.rig.skeleton.boneMatrices;
      low.src.forEach(([geo, i], c) => { si.fromBufferAttribute(geo.attributes.skinIndex, i); sw.fromBufferAttribute(geo.attributes.skinWeight, i); M.elements.fill(0); for (let e = 0; e < 4; e++) { const wt = sw.getComponent(e); if (!wt) continue; S.fromArray(K, si.getComponent(e) * 16); for (let x = 0; x < 16; x++) M.elements[x] += S.elements[x] * wt; } p.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(M); q.fromBufferAttribute(geo.attributes.normal, i).transformDirection(M); const k = (row * n + c) * 4; A[k] = p.x; A[k + 1] = p.y; A[k + 2] = p.z; B[k] = q.x; B[k + 1] = q.y; B[k + 2] = q.z; });
    }
  }
  const tex = (a) => { const t = new THREE.DataTexture(a, n, rows, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }; const map = w.faceMat.uniforms.map.value, c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.drawImage(map.image, 0, 0, 1024, 1024); x.fillStyle = '#fff'; x.fillRect(1014, 256, 10, 10); const small = new THREE.CanvasTexture(c); small.colorSpace = THREE.SRGBColorSpace; small.flipY = false;
  w.meshes.forEach((m) => { m.g.dispose(); m.m.dispose(); }); return { n, at, pos: tex(A), nor: tex(B), map: small, neck: w.at.neck };
}

const VERT = `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
uniform sampler2D uPos, uNor; uniform vec3 uNeck; attribute vec4 info, beat; attribute vec3 cSkin, cHair, cTop, cLow; varying vec2 vU; varying vec3 vN, vE, vK; varying float vTone;
vec3 turned(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
void main() {
  int id = gl_VertexID; vec3 a = texelFetch(uPos, ivec2(id, int(beat.x)), 0).xyz, b = texelFetch(uPos, ivec2(id, int(beat.y)), 0).xyz, objectNormal = normalize(mix(texelFetch(uNor, ivec2(id, int(beat.x)), 0).xyz, texelFetch(uNor, ivec2(id, int(beat.y)), 0).xyz, beat.z)); vec3 transformed = mix(a, b, beat.z);
  vec3 pivot = vec3(0.0, uNeck.y, uNeck.z); transformed = turned(transformed - pivot, beat.w * info.w) + pivot; objectNormal = turned(objectNormal, beat.w * info.w);
  int slot = int(info.x + 0.5); vK = (slot == 0 ? cSkin : slot == 1 ? cHair : slot == 2 ? cTop : slot == 3 ? cLow : vec3(0.10, 0.10, 0.12) + 0.55 * step(0.5, fract(cTop.r * 7.0 + cLow.g * 11.0))) * info.y; vTone = info.z; vU = uv;
  #include <defaultnormal_vertex>
  vN = normalize(transformedNormal);
  #include <project_vertex>
  vE = -mvPosition.xyz;
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;
const FRAG = `
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
uniform sampler2D map; uniform float uAlpha, uLit; uniform vec3 uShade; varying vec2 vU; varying vec3 vN, vE, vK; varying float vTone;
vec3 key; void add(vec3 L, vec3 k, vec3 N) { float d = dot(N, L); key += k * (0.24 + 0.86 * (smoothstep(-0.08, 0.14, d) * 0.74 + smoothstep(0.42, 0.68, d) * 0.26)); }
void main() {
  if (uAlpha < 0.995 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uAlpha) discard;
  vec4 tx = texture2D(map, vU); vec3 c = tx.rgb * vK; float low = 0.16; if (vTone > 0.5) { low = 0.44; if (vTone > 1.5) { c = tx.rgb; if (tx.a < 0.45) discard; if (vTone > 5.5) c *= 0.35; if (vTone > 2.5 && vTone < 3.5) c = vec3(0.86); if (vTone > 3.5 && vTone < 4.5) c = mix(vec3(0.03, 0.015, 0.01), vec3(0.24, 0.12, 0.06), smoothstep(0.1, 0.8, max(tx.r, max(tx.g, tx.b)))); } }
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(vE); if (vTone > 0.5) N = normalize(mix(N, V, 0.35)); vec3 geo = -vE; vec3 amb = ambientLightColor; key = vec3(0.0);
  #if NUM_HEMI_LIGHTS > 0
  amb += getHemisphereLightIrradiance(hemisphereLights[0], N);
  #endif
  #if NUM_DIR_LIGHTS > 0
  #pragma unroll_loop_start
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { add(directionalLights[i].direction, directionalLights[i].color, N); }
  #pragma unroll_loop_end
  #endif
  IncidentLight il;
  #if NUM_POINT_LIGHTS > 0
  #pragma unroll_loop_start
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { getPointLightInfo(pointLights[i], geo, il); if (il.visible) add(il.direction, il.color, N); }
  #pragma unroll_loop_end
  #endif
  #if NUM_SPOT_LIGHTS > 0
  #pragma unroll_loop_start
  for (int i = 0; i < NUM_SPOT_LIGHTS; i++) { getSpotLightInfo(spotLights[i], geo, il); if (il.visible) add(il.direction, il.color, N); }
  #pragma unroll_loop_end
  #endif
  vec3 E = (amb + key) * RECIPROCAL_PI; float L = dot(E, vec3(0.3, 0.55, 0.15)); E *= min(9.0, max(1.0, low / max(L, 1e-3))) * uLit; float le = dot(E, vec3(0.333)); E = mix(vec3(le), E, 0.55); E /= 1.0 + max(0.0, le - 1.05) * 0.55;
  float shade = clamp(dot(key, vec3(0.333)) / max(dot(amb + key, vec3(0.333)), 1e-3) * 1.6, 0.0, 1.0); gl_FragColor = vec4(c * E * mix(uShade, vec3(1.0), shade), 1.0);
  #include <fog_fragment>
}`;

let ready; // the baked models are shared by all crowds of a page
export async function crowd(F, n = 16, o = {}) { ready ||= models().then((list) => list.map((w) => { const low = thin(w); return { low, ...bake(w, low) }; })); return new Crowd(await ready, n, o); }

// Default places: a corridor along z, `width` wide and `length` long. Some walk, some stand in pairs near the walls. spots replaces it all:
// [{x, z, yaw, do: 'stand'|'phone'|'cross'|'laugh'|'stare'|'walk'|'run'|'cheer', speed, model, top, low, hair, skin, tall}]
export class Crowd {
  constructor(parts, n, { seed = 1, width = 3.0, length = 14, walkers = 0.45, spots, shadow = false } = {}) {
    this.root = this.g = new THREE.Group(); this.root.visible = false; this.length = length; this.parts = parts; this.list = spots ? spots.map((s, i) => this.one(i, seed, s)) : this.corridor(n, seed, width, length, walkers);
    this.sets = parts.map((p, k) => {
      const mine = this.list.filter((s) => s.model % parts.length === k), g = new THREE.InstancedBufferGeometry(); if (!mine.length) return null; const Fa = (a, s) => new THREE.InstancedBufferAttribute(new Float32Array(a), s), hex = (key) => mine.flatMap((s) => C(s[key]).toArray());
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(p.n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.low.uv, 2)); g.setAttribute('info', new THREE.Float32BufferAttribute(p.low.info, 4)); g.setIndex(p.low.idx); g.setAttribute('cSkin', Fa(hex('skin'), 3)); g.setAttribute('cHair', Fa(hex('hair'), 3)); g.setAttribute('cTop', Fa(hex('top'), 3)); g.setAttribute('cLow', Fa(hex('low'), 3)); const beat = Fa(new Array(mine.length * 4).fill(0), 4); g.setAttribute('beat', beat);
      const u = { uPos: { value: p.pos }, uNor: { value: p.nor }, uNeck: { value: V(...p.neck) } }, m = new THREE.ShaderMaterial({ lights: true, fog: true, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: p.map }, uAlpha: { value: 1 }, uLit: { value: 1.08 }, uShade: { value: C('#a596b4') }, ...u } });
      const mesh = new THREE.InstancedMesh(g, m, mine.length); mesh.frustumCulled = false; if (shadow) { mesh.castShadow = true; mesh.customDepthMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'uniform sampler2D uPos, uNor; uniform vec3 uNeck; attribute vec4 info, beat; void main() { int id = gl_VertexID; vec3 p = mix(texelFetch(uPos, ivec2(id, int(beat.x)), 0).xyz, texelFetch(uPos, ivec2(id, int(beat.y)), 0).xyz, beat.z); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: '#include <packing>\nvoid main() { gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' }); }
      this.root.add(mesh); return { mesh, mine, beat, p, u: m.uniforms };
    }).filter(Boolean);
    const spot = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 q; void main() { q = position.xz * 2.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; uniform float k; void main() { gl_FragColor = vec4(0.03, 0.025, 0.06, 0.55 * k * exp(-dot(q, q) * 3.2) * smoothstep(1.0, 0.7, length(q))); }' }); this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), spot, this.list.length); this.blobs.frustumCulled = false; this.root.add(this.blobs);
  }
  one(i, seed, s = {}) { const pick = (l, q) => l[Math.floor(rnd(i, seed + q) * l.length)], model = s.model ?? Math.floor(rnd(i, seed + 1) * 4); return { x: 0, z: 0, yaw: 0, do: 'stand', speed: 1.05 + 0.3 * rnd(i, seed + 2), skin: pick(SKIN, 3), hair: pick(HAIR, 4), top: pick(TOP, 5), low: pick(LOW, 6), tall: (model > 1 ? 0.96 : 1.02) + 0.07 * (rnd(i, seed + 7) - 0.5), beat: rnd(i, seed + 8) * 8, id: i, ...s, model }; }
  corridor(n, seed, width, length, walkers) {
    const go = Math.round(n * walkers), out = []; for (let i = 0; i < go; i++) { const dir = rnd(i, seed + 20) > 0.5 ? 1 : -1; out.push(this.one(i, seed, { do: 'walk', x: dir * -width * (0.10 + 0.17 * rnd(i, seed + 21)), z: (((i + 0.7 * rnd(i, seed + 22)) / go) - 0.5) * length, yaw: dir > 0 ? 0 : Math.PI, dir })); }
    for (let i = go, k = 0; i < n; i += 2, k++) { const side = k % 2 ? 1 : -1, z = ((k + 0.5) / Math.ceil((n - go) / 2) - 0.5) * length + (rnd(i, seed + 23) - 0.5) * 0.8, two = i + 1 < n, acts = ['stand', 'phone', 'cross', 'laugh', 'stand']; out.push(this.one(i, seed, { x: side * width * 0.40, z, yaw: two ? 0.25 * side : -side * Math.PI / 2, do: acts[Math.floor(rnd(i, seed + 24) * 5)] })); if (two) out.push(this.one(i + 1, seed, { x: side * width * 0.42, z: z + 0.78, yaw: Math.PI - 0.25 * side, do: acts[Math.floor(rnd(i + 1, seed + 24) * 5)] })); } return out;
  }
  // {x, y, z, yaw} moves the whole crowd. look: a point all heads turn to; lookK 0..1; freeze: nobody walks; act: one motion for all who stand
  at(t, { x = 0, y = 0, z = 0, yaw = 0, look, lookK = 1, alpha = 1, lit = 1.08, act, freeze = false, walkers = true } = {}) {
    this.root.visible = true; this.root.position.set(x, y, z); this.root.rotation.y = yaw; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = V(0, 1, 0), here = look && (look.isVector3 ? look.clone() : V(...look)).sub(this.root.position).applyAxisAngle(UP, -yaw); let b = 0; this.blobs.material.uniforms.k.value = alpha;
    for (const { mesh, mine, beat, p, u } of this.sets) {
      mine.forEach((s, i) => {
        const go = s.do === 'walk' || s.do === 'run', still = go && freeze, name = still ? 'stare' : !go && act ? act : s.do, [row, frames, secs, step] = p.at[name]; let pz = s.z, px = s.x, f; const way = still ? 0 : t * s.speed * (s.do === 'run' ? 3 : 1);
        if (go) { const L = this.length, dz = Math.cos(s.yaw), dx = Math.sin(s.yaw); if (s.dir) pz = ((((s.z + way * s.dir) / L + 0.5) % 1) + 1) % 1 * L - L / 2; else { pz += dz * way; px += dx * way; } }
        if (go && !still) { f = (((way + s.beat) / (step * s.tall)) % 1 + 1) % 1 * frames; beat.setXYZ(i, row + Math.floor(f), row + (Math.floor(f) + 1) % frames, f - Math.floor(f)); } else { const k = ((t / Math.max(0.1, secs) + s.beat) % 2 + 2) % 2, e = (k < 1 ? k : 2 - k) * (frames - 1); f = Math.min(frames - 2, Math.floor(e)); beat.setXYZ(i, row + f, row + f + 1, e - f); }
        let turn = 0.25 * Math.sin(t * 0.5 + s.beat * 3); if (here) { const a = Math.atan2(here.x - px, here.z - pz) - s.yaw, w = Math.atan2(Math.sin(a), Math.cos(a)); turn = lerp(turn, clamp(w, -1.25, 1.25) * (Math.abs(w) > 2.5 ? 0.3 : 1), lookK); } beat.setW(i, turn);
        const k = s.do === 'walk' && !walkers ? 0.0001 : s.tall; M.compose(V(px, 0, pz), q.setFromAxisAngle(UP, s.yaw), V(k, k, k)); mesh.setMatrixAt(i, M); M.compose(V(px, 0.005, pz), q, V(0.62 * k, 1, 0.62 * k)); this.blobs.setMatrixAt(b++, M);
      });
      mesh.instanceMatrix.needsUpdate = beat.needsUpdate = true; u.uAlpha.value = alpha; u.uLit.value = lit;
    }
    this.blobs.instanceMatrix.needsUpdate = true; return this;
  }
}
