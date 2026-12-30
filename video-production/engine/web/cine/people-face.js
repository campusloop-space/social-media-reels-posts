// Faces: mixes of the brow, eye and mouth shapes of a character, blinking, speech, tears that run over the cheek.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from '/lib.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
// lower case words are not shapes: blush, gloom (blue shade of fright), spark (light in the eyes), wet, tears, small (iris), gaze
export const FACES = {
  neutral: {}, soft: { BRW_Fun: 0.35, MTH_Fun: 0.55, EYE_Close: 0.05 }, happy: { BRW_Joy: 0.7, MTH_Joy: 0.45, MTH_Fun: 0.35, EYE_Joy: 0.18, blush: 0.25, spark: 1.2 },
  sad: { BRW_Sorrow: 1, EYE_Sorrow: 0.75, EYE_Close: 0.14, MTH_Sorrow: 0.55, wet: 0.5 }, crying: { BRW_Sorrow: 1, EYE_Sorrow: 0.8, EYE_Close: 0.34, MTH_Sorrow: 0.9, blush: 0.55, wet: 1, spark: 1.35, tears: 1, quiver: 1 },
  shy: { BRW_Sorrow: 0.55, BRW_Fun: 0.2, MTH_Fun: 0.42, EYE_Close: 0.16, blush: 1, gaze: [0.16, -0.10] }, laugh: { BRW_Joy: 1, EYE_Joy: 1, MTH_Joy: 1, blush: 0.3 }, shock: { BRW_Surprised: 1, EYE_Surprised: 0.85, MTH_O: 0.80, gloom: 0.45, small: 0.75 },
  anger: { BRW_Angry: 1, EYE_Angry: 0.9, MTH_Angry: 0.75, spark: 0.8 }, determined: { BRW_Angry: 0.62, EYE_Angry: 0.35, MTH_Down: 0.25, spark: 1.1 }, empty: { EYE_Close: 0.24, BRW_Sorrow: 0.12, spark: 0.0, MTH_Down: 0.12 },
  love: { BRW_Joy: 0.35, BRW_Sorrow: 0.35, MTH_Fun: 0.75, EYE_Close: 0.10, blush: 0.65, wet: 0.45, spark: 1.35 }, worried: { BRW_Sorrow: 0.85, EYE_Sorrow: 0.25, MTH_Sorrow: 0.28, MTH_Down: 0.2 }, scared: { BRW_Sorrow: 0.7, BRW_Surprised: 0.5, EYE_Surprised: 0.6, MTH_E: 0.28, gloom: 0.7, small: 0.8 },
  tired: { EYE_Close: 0.36, BRW_Sorrow: 0.35, MTH_Down: 0.2 }, pain: { BRW_Sorrow: 0.6, BRW_Angry: 0.55, EYE_Close: 0.78, MTH_E: 0.5 }, smirk: { BRW_Angry: 0.38, MTH_Fun: 0.72, EYE_Close: 0.16 }, cold: { BRW_Angry: 0.25, EYE_Close: 0.16, MTH_Down: 0.10, spark: 0.45 }, sleep: { EYE_Close: 1, BRW_Fun: 0.2 }, calm: { EYE_Close: 1, BRW_Fun: 0.35, MTH_Fun: 0.5 },
  smileCry: { BRW_Sorrow: 0.9, MTH_Joy: 0.35, MTH_Fun: 0.55, EYE_Joy: 0.35, blush: 0.6, wet: 1, spark: 1.4, tears: 1 }, awe: { BRW_Surprised: 0.75, EYE_Surprised: 0.4, MTH_O: 0.16, MTH_Fun: 0.2, spark: 1.5, wet: 0.35 },
};
export function mixFace(f) {
  if (!f) return {}; if (typeof f === 'string') { if (!FACES[f]) throw new Error('no face ' + f + '; known: ' + Object.keys(FACES).join(', ')); return FACES[f]; }
  const sum = (list) => { const o = {}; let total = 0; for (const [m, w] of list) { total += w; for (const [k, v] of Object.entries(m)) if (Array.isArray(v)) o[k] = (o[k] || [0, 0]).map((x, i) => x + v[i] * w); else o[k] = (o[k] ?? 0) + (k === 'spark' || k === 'small' ? v - 1 : v) * w; } for (const k of ['spark', 'small']) if (k in o) o[k] += 1; return o; };
  if (Array.isArray(f)) return sum([[mixFace(f[0]), 1 - clamp(f[2])], [mixFace(f[1]), clamp(f[2])]]);
  return sum(Object.entries(f).map(([k, w]) => (FACES[k] ? [FACES[k], w] : [{ [k]: w }, 1]))); // {sad: 0.5, MTH_A: 0.2}
}
export function blink(t, seed) { // one every 2.4 to 5 s, sometimes two
  const slot = 3.6, i = Math.floor(t / slot), at = (i + 0.12 + rnd(i, seed) * 0.72) * slot, one = (a) => { const x = t - a; return x < 0 || x > 0.24 ? 0 : x < 0.07 ? smooth(x / 0.07) : x < 0.10 ? 1 : 1 - smooth((x - 0.10) / 0.14); };
  return Math.max(one(at), rnd(i, seed + 5) > 0.72 ? one(at + 0.30) : 0);
}
const VOWEL = ['MTH_A', 'MTH_E', 'MTH_O', 'MTH_I', 'MTH_U', 'MTH_A'];
export function speech(t, seed, line) { // seeded syllables with small rests; a line gives the time it starts and ends
  if (line && line.at !== undefined && (t < line.at || t > line.at + line.secs - 0.06)) return {}; const s = (line?.at !== undefined ? t - line.at : t) * 5.4, i = Math.floor(s), f = s - i, rest = (n) => rnd(Math.floor(n / 7), seed + 3) > 0.25 && ((n % 7) + 7) % 7 === 6 ? 0.08 : 1, size = (n) => rest(n) * (0.42 + 0.55 * rnd(n, seed)), o = {};
  const put = (n, w) => { const k = VOWEL[Math.floor(rnd(n, seed + 9) * VOWEL.length)]; o[k] = (o[k] || 0) + size(n) * w; }; put(i, smooth(clamp(f / 0.3)) * (1 - smooth(clamp((f - 0.62) / 0.38)))); put(i + 1, 0.25 * smooth(clamp((f - 0.7) / 0.3))); o.open = Math.min(1, Object.values(o).reduce((a, b) => a + b, 0)); return o;
}

// Drops and wet tracks from the lower lid over the cheek to the jaw. They live in the frame of the head bone.
export class Tears {
  constructor(rig, face, colour) {
    this.path = [1, -1].map((m) => track(face, rig, m)); const n = 14, pos = [], idx = []; this.n = n;
    for (let s = 0; s < 2; s++) { const base = s * n * 2; for (let i = 0; i < n; i++) pos.push(0, 0, 0, 0, 0, 0); for (let i = 0; i < n - 1; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 16), 4)); g.setIndex(idx);
    this.gold = colour; const base = new THREE.Color(colour || '#dff2ff'); this.track = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, color: base.clone().multiplyScalar(colour ? 1.5 : 0.55), fog: false }));
    const drop = new THREE.SphereGeometry(1, 12, 10); { const p = drop.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const k = 1 - 0.75 * y * y; p.setXYZ(i, p.getX(i) * k, y * 1.7, p.getZ(i) * k); } } drop.computeVertexNormals(); }
    this.drops = new THREE.InstancedMesh(drop, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: base }, k: { value: colour ? 1 : 0 } }, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); n = normalize(normalMatrix * mat3(instanceMatrix) * normal / 0.002); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; uniform vec3 c; uniform float k; void main(){ vec3 N = normalize(n); float f = 1.0 - clamp(dot(N, v), 0.0, 1.0), s = pow(clamp(dot(N, normalize(vec3(-0.4, 0.7, 0.75))), 0.0, 1.0), 26.0), b = pow(clamp(dot(N, normalize(vec3(0.35, -0.8, 0.5))), 0.0, 1.0), 4.0); gl_FragColor = vec4(c * (0.35 + 0.55 * f + 0.5 * b + k * 1.1) + vec3(1.6) * s, 0.30 + 0.55 * f + s + 0.4 * k); }' }), 8);
    this.drops.frustumCulled = this.track.frustumCulled = false; this.root = new THREE.Group(); this.root.add(this.track, this.drops); this.root.renderOrder = 5; this.track.renderOrder = 5; this.drops.renderOrder = 6; rig.bone.head.add(this.root); this.root.position.copy(rig.V('head')).negate();
  }
  at(t, k, seed = 0) { // k: 0 none, 1 streams
    this.root.visible = k > 0.01; if (!this.root.visible) return; const P = this.track.geometry.attributes.position, C = this.track.geometry.attributes.color, M = new THREE.Matrix4(), q = new THREE.Quaternion(), n = this.n, down = smooth(clamp(k * 1.25));
    this.path.forEach((path, s) => { for (let i = 0; i < n; i++) { const f = i / (n - 1), p = path(f * 0.97), w = 0.0011 + 0.0006 * Math.sin(i * 1.7 + s), a = clamp((down * 1.15 - f) * 8) * (0.55 + 0.45 * Math.sin(f * 22 - t * 3.0 + s)) * (1 - f * 0.45) * smooth(clamp(f * 9)); P.setXYZ(s * n * 2 + i * 2, p.x - w, p.y, p.z + 0.0007); P.setXYZ(s * n * 2 + i * 2 + 1, p.x + w, p.y, p.z + 0.0007); for (const j of [0, 1]) C.setXYZW(s * n * 2 + i * 2 + j, 1, 1, 1, a); } });
    P.needsUpdate = C.needsUpdate = true;
    for (let i = 0; i < 8; i++) { const s = i % 2, slow = 2.6 + (i % 3) * 0.55, c = t / slow + i * 0.29 + seed, f = c - Math.floor(c), run = f < 0.35 ? 0.03 * smooth(f / 0.35) : 0.03 + 0.97 * Math.pow((f - 0.35) / 0.65, 1.7), p = this.path[s](run), size = 0.0021 * smooth(clamp(f / 0.3)) * (i < 2 + k * 6 ? 1 : 0) * smooth(clamp(k * 2)) * (run > 0.96 ? 1 - (run - 0.96) / 0.04 : 1); M.compose(p.add(V(0, 0, 0.0008)), q, V(size, size * (1 + 0.25 * smooth(clamp(run * 3))), size * 0.8)); this.drops.setMatrixAt(i, M); }
    this.drops.instanceMatrix.needsUpdate = true;
  }
}
// the line a tear takes: f from 0 (lid) to 1 (jaw), in rest coordinates
function track(face, rig, m) {
  const eye = rig.V('eyeL'), mesh = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), pts = []; const N = 16, x0 = eye.x * 1.0 + 0.012, end = 0.092; let last = 0.06 + eye.z;
  for (let i = 0; i < N; i++) { const f = i / (N - 1), x = m * (x0 + 0.010 * Math.sin(f * 1.9) + 0.004 * f), y = eye.y - 0.0165 - end * f; ray.set(V(x, y, 1), V(0, 0, -1)); const hit = ray.intersectObject(mesh)[0]; if (hit && Math.abs(hit.point.z - last) < 0.05) last = hit.point.z; pts.push(V(x, y, last)); }
  return (f) => { const q = clamp(f) * (N - 1), i = Math.min(N - 2, Math.floor(q)); return pts[i].clone().lerp(pts[i + 1], q - i); };
}
