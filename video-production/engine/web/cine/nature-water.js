// Water: a mirror of half size, two moving layers of waves, depth colour, rings from a point, glints, stars; lotus and a small fall.
import * as THREE from 'three';
import { rng, lerp, clamp } from '/lib.js';
import { wave, leaves, LEAF } from './nature-textures.js';
import { Geo, V, tint, many, solid } from './nature-geo.js';
import { U, growMat } from './nature-core.js';
import { MAT } from './nature-plants.js';

export const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;
export const SUN = `
#ifndef USE_FOG
uniform vec3 fogColor;
#endif
#if NUM_DIR_LIGHTS > 0
struct DirectionalLight { vec3 direction; vec3 color; }; uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#endif
`;
export const lit = (uniforms) => THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog, uniforms]);

const VERT = `attribute float aDeep; uniform mat4 nMirror; varying vec4 vM; varying vec3 vW; varying float vD;
  #include <fog_pars_vertex>
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vD = aDeep; vM = nMirror * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  }`;
const FRAG = `uniform sampler2D nWave, nSeen; uniform float nT, nOn, nCalm, nStars, nWakeW, nFlow; uniform vec3 nFoot; uniform vec3 nShallow, nDeep; uniform vec4 nRing[4]; varying vec4 vM; varying vec3 vW; varying float vD;
  #include <common>
  #include <fog_pars_fragment>
  ${SUN}
  uniform vec3 ambientLightColor;
  ${NOISE}
  vec3 starsIn(vec2 p){ vec2 q = p * 0.42, i = floor(q), f = fract(q) - 0.5; float r = h(i), k = step(0.62, r); vec2 o = (vec2(h(i + 3.1), h(i + 7.7)) - 0.5) * 0.7; float d = length(f - o), tw = 0.6 + 0.4 * sin(nT * (1.0 + r * 2.0) + r * 40.0); return mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.86, 0.62), h(i + 9.0)) * k * tw * (exp(-d * d * 1300.0) * 2.4 + exp(-d * 24.0) * 0.16); }
  void main(){
    vec2 p = vW.xz, flow = vec2(0.0, nT * nFlow); vec2 a = texture2D(nWave, p * 0.10 + vec2(0.011, 0.017) * nT + flow).xy * 2.0 - 1.0, b = texture2D(nWave, p * 0.31 + vec2(-0.023, 0.012) * nT + flow * 2.0).xy * 2.0 - 1.0, s = (a * 0.6 + b * 0.45) * nCalm; float crest = 0.0;
    for (int i = 0; i < 4; i++) { vec4 r = nRing[i]; if (r.w <= 0.0) continue; vec2 o = p - r.xy; float d = length(o), front = r.z * 0.95, off = (d - front * 0.62) / (0.16 + front * 0.42), body = exp(-off * off) * smoothstep(front + 0.1, front - 0.12, d) * exp(-r.z * 0.42) * r.w, w = cos((d - front) * 15.0); s += o / max(d, 0.01) * w * body * 0.75; crest += max(0.0, w) * body; }
    float froth = 0.0; if (nFoot.z > 0.0) { vec2 o = p - nFoot.xy; float d = length(o); s += o / max(d, 0.05) * cos(d * 17.0 - nT * 7.0) * exp(-d * 1.7) * 0.5; froth = smoothstep(0.34, 0.75, n(p * 9.0 + vec2(nT * 0.7, -nT)) * 0.6 + n(p * 21.0 - nT) * 0.4 + 0.45 - d * 0.75); }
    vec3 N = normalize(vec3(s.x, 1.0, s.y)), E = normalize(cameraPosition - vW); float nv = clamp(dot(N, E), 0.0, 1.0), fr = 0.07 + 0.93 * pow(1.0 - nv, 2.6);
    vec4 m = vM; m.xy += s * vec2(0.05, 0.16) * m.w; vec3 R = reflect(-E, N); // without the mirror: dark trees low over the water, the sky above them
    vec3 sky = mix(fogColor * vec3(0.2, 0.3, 0.24), fogColor * vec3(0.85, 0.95, 1.1), smoothstep(0.1, 0.42, R.y + (n(p * vec2(0.8, 0.25)) - 0.5) * 0.16)), seen = mix(sky, texture2DProj(nSeen, m).rgb, nOn);
    vec3 sun = vec3(0.0), body, glint = vec3(0.0);
    #if NUM_DIR_LIGHTS > 0
      for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 L = normalize((vec4(directionalLights[i].direction, 0.0) * viewMatrix).xyz); float k = max(dot(R, L), 0.0); sun += directionalLights[i].color * max(L.y, 0.0); glint += directionalLights[i].color * (pow(k, 320.0) * 5.0 + pow(k, 36.0) * 0.09); }
    #endif
    float thick = 1.0 - exp(-max(vD, 0.0) * 1.5); body = mix(nShallow, nDeep, thick) * (sun * 0.3 + fogColor * 0.9 + ambientLightColor); vec3 c = mix(body, seen, fr) + glint;
    if (nStars > 0.0) { vec2 q = p + R.xz / max(R.y, 0.12) * 2.6 + s * 3.0; c += starsIn(q) * nStars * smoothstep(0.0, 0.5, thick); c += starsIn(q * 2.3 + 11.0) * nStars * 0.45 * thick; }
    c += (fogColor + sun * 0.25) * crest * 0.3; float edge = vD + (n(p * 3.0 + nT * 0.12) - 0.5) * 0.09, foam = smoothstep(0.075, 0.03, edge) * smoothstep(-0.02, 0.02, edge); c = mix(c, (fogColor + sun * 0.35) * 0.9, max(foam * 0.35, froth * 0.8));
    c += vec3(0.62, 1.0, 0.36) * nWakeW * (0.05 + crest * 0.8 + pow(clamp(length(s) * 2.2, 0.0, 1.0), 2.0) * 0.5);
    gl_FragColor = vec4(c, smoothstep(-0.01, 0.16, vD) * mix(0.72, 1.0, max(thick, fr)));
    #include <fog_fragment>
  }`;

// water(F, {x, z, w, d, y, ground}) : `ground(x, z)` gives the depth. hide: things the mirror leaves out. stars 'auto': as many as in the sky. foot: [x, z] where a waterfall lands.
export function water(F, { x = 0, z = 0, w = 30, d = 30, y = 0, ground, cells = 60, shallow = '#3f7a5e', deep = '#07202c', calm = 0.5, stars = 0, flow = 0, hide = [], fine = [0, 0], foot = null }) {
  const g = new THREE.PlaneGeometry(2, 2, cells, cells).rotateX(-Math.PI / 2), P = g.attributes.position, D = new Float32Array(P.count), slow = (s) => 0.22 * s + 0.78 * s * s * s, put = (s, half, f) => f + (s < 0 ? (half + f) * slow(s) : (half - f) * slow(s)); // small cells near `fine`, where the shore is looked at
  for (let i = 0; i < P.count; i++) { P.setXYZ(i, put(P.getX(i), w / 2, fine[0] - x), 0, put(P.getZ(i), d / 2, fine[1] - z)); D[i] = y - ground(P.getX(i) + x, P.getZ(i) + z); } g.computeBoundingSphere(); g.setAttribute('aDeep', new THREE.BufferAttribute(D, 1));
  const rt = new THREE.WebGLRenderTarget(Math.round(F.w3 / 2), Math.round(F.h3 / 2), { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), mirror = new THREE.Matrix4();
  const m = new THREE.ShaderMaterial({ lights: true, fog: true, transparent: true, depthWrite: false, vertexShader: VERT, fragmentShader: FRAG, uniforms: lit({ nOn: { value: 1 }, nCalm: { value: calm }, nStars: { value: 0 }, nFlow: { value: flow }, nWakeW: { value: 0 }, nFoot: { value: new THREE.Vector3(...(foot || [0, 0]), foot ? 1 : 0) }, nShallow: { value: new THREE.Color(shallow) }, nDeep: { value: new THREE.Color(deep) }, nRing: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } }) });
  Object.assign(m.uniforms, { nWave: { value: wave() }, nSeen: { value: rt.texture }, nMirror: { value: mirror }, nT: U.nT });
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 2; let busy = false, ask = stars;
  o.onBeforeRender = (renderer, scene, camera) => { m.uniforms.nStars.value = typeof ask === 'number' ? ask : (F.film?.P?.stars ?? 0.7) * 0.75; if (busy || !m.uniforms.nOn.value || camera.isOrthographicCamera) return; busy = true; try { reflectInto(renderer, scene, camera, { o, y, rt, eye, mirror, hide }); } finally { busy = false; } };
  const at = ({ reflect = true, ripple = null, calm: c = calm, stars: s = stars, wake = 0 } = {}) => { const q = m.uniforms, l = ripple ? (Array.isArray(ripple[0]) ? ripple : [ripple]) : []; q.nOn.value = reflect ? 1 : 0; q.nCalm.value = c; ask = s; q.nWakeW.value = wake; q.nRing.value.forEach((v, i) => (l[i] && l[i][2] >= 0 ? v.set(l[i][0], l[i][1], l[i][2], l[i][3] ?? 1) : v.set(0, 0, 0, 0))); };
  return { mesh: o, at, y, hide };
}
function reflectInto(renderer, scene, camera, { o, y, rt, eye, mirror, hide }) { // looks at the world from under the water
  const from = V().setFromMatrixPosition(camera.matrixWorld); if (from.y <= y) return; const look = V(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(camera.matrixWorld)).add(from), up = V(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(camera.matrixWorld)), flip = (v) => v.set(v.x, 2 * y - v.y, v.z);
  eye.position.copy(flip(from)); eye.up.set(up.x, -up.y, up.z); eye.lookAt(flip(look)); eye.near = camera.near; eye.far = camera.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(camera.projectionMatrix);
  mirror.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(V(0, 1, 0), V(0, y - 0.02, 0)).applyMatrix4(eye.matrixWorldInverse), clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), M = eye.projectionMatrix, e = M.elements, q = new THREE.Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
  const target = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, tall = U.nTall.value, off = [o, ...hide].filter((k) => k.visible); 
  off.forEach((k) => { k.visible = false; }); renderer.shadowMap.autoUpdate = false; U.nTall.value = tall / 2; // the mirror is half as tall, so are its points
  try { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, eye); }
  finally { renderer.shadowMap.autoUpdate = auto; U.nTall.value = tall; off.forEach((k) => { k.visible = true; }); renderer.setRenderTarget(target); }
}

// Lotus: round floating leaves with a cut, and flowers in three rings of petals. pads, blooms: [{x, z, s}].
export function lotus(pads, blooms, { y = 0, color = '#f2a7c6', glow = 0.15 } = {}) {
  const G = new THREE.Group(), pad = new Geo(), fl = new Geo(), [u0, v0, u1, v1] = LEAF.ear, lift = (a) => 0.03 + 0.035 * Math.sin(a * 3 + 1) ** 2;
  pad.patch(3, 26, (k, a) => { const q = 0.16 + a * 5.96; return V(Math.sin(q) * k * 0.42, 0.012 + k * k * lift(q), Math.cos(q) * k * 0.42); }, (k, a) => { const q = 0.16 + a * 5.96, R = 0.36 * k; return { u: lerp(u0, u1, 0.5 + Math.sin(q) * R * 0.86), v: lerp(v0, v1, 0.5 + Math.cos(q) * R * 0.86), c: tint(k > 0.9 ? '#e8d28c' : '#cfe6b0', 0.6 + k * 0.45), flex: 0.09, phase: a * 0.1 }; });
  const pale = tint('#fff1f4'), rose = tint(color); [[8, 0.17, 0.62], [8, 0.15, 1.0], [6, 0.11, 1.3]].forEach(([n, len, up], ring) => { for (let i = 0; i < n; i++) fl.leaf({ at: V(0, 0.05, 0), yaw: (i + ring * 0.5) / n * 6.283, up0: up - 0.35, up1: up + 0.45, len, wid: 0.082 - ring * 0.012, segs: 4, fold: 0.42, c0: pale, c1: rose, glow: glow * 4, flex0: 0.08, flex1: 0.1, narrow: (k) => Math.sin(Math.PI * (0.16 + k * 0.82)) ** 0.7 }); }); fl.shape(new THREE.CylinderGeometry(0.035, 0.022, 0.05, 9), new THREE.Matrix4().setPosition(0, 0.09, 0), () => tint('#e7c34a'), { glow: () => glow * 5 });
  if (pads.length) G.add(many(pad, (lotus.mat ||= growMat('leaf', leaves(), { wind: true, lit: 0.6, gloss: 0.1, relief: 0.5 })), pads.map((p) => ({ y, ...p })), { cast: false, seed: 51, vary: 0.3 })); if (blooms.length) G.add(many(fl, MAT.plain(), blooms.map((p) => ({ y, ...p })), { cast: false, seed: 53, vary: 0.12 })); return G;
}

// Drops that jump where a fall meets the water.
function spray(p, w, n = 220) {
  const r = rng(57), g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), S = new Float32Array(n * 4); for (let i = 0; i < n; i++) { P.set([p.x + (r() - 0.5) * w * 1.2, p.y, p.z + (r() - 0.3) * 0.3], i * 3); S.set([r(), r(), r(), r()], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, lights: true, uniforms: { ...lit({}), nT: U.nT, nTall: U.nTall }, vertexShader: 'attribute vec4 aS; uniform float nT, nTall; varying float vK; void main(){ float k = fract(nT * (0.9 + aS.x * 0.7) + aS.y * 9.0), a = k * 0.75; vec3 p = position + vec3((aS.z - 0.5) * 1.1, 1.0 + aS.w * 1.5, 0.15 + aS.x * 0.7) * a - vec3(0.0, 3.6, 0.0) * a * a; vK = (1.0 - k) * step(position.y - 0.02, p.y); vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = max(1.2, (0.005 + aS.w * aS.w * 0.012 + k * 0.012) * projectionMatrix[1][1] * nTall * 0.5 / -q.z); }', fragmentShader: `varying float vK;\n${SUN}\nvoid main(){ float d = length(gl_PointCoord - 0.5) * 2.0; vec3 c = fogColor;\n#if NUM_DIR_LIGHTS > 0\nc += directionalLights[0].color * 0.25;\n#endif\ngl_FragColor = vec4(c, smoothstep(1.0, 0.2, d) * vK * 0.4); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
// A small waterfall: a sheet that follows `line` (points from the lip to the pool), with foam at its foot.
export function fall(line, { w = 0.8 } = {}) {
  const G = new THREE.Group(), geo = new Geo(), curve = new THREE.CatmullRomCurve3(line), len = curve.getLength(), last = line.at(-1), dir = V().subVectors(last, line[0]).setY(0).normalize(), side = V(dir.z, 0, -dir.x);
  geo.patch(22, 8, (k, j) => curve.getPoint(k).addScaledVector(side, (j - 0.5) * w * (1 + k * 0.35)).addScaledVector(dir, Math.sin(j * 9) * 0.035 * k), (k, j) => ({ u: j, v: k * len }));
  const m = new THREE.ShaderMaterial({ lights: true, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: lit({ nWakeW: { value: 0 } }), vertexShader: 'varying vec2 vUv; varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform float nT, nWakeW; varying vec2 vUv; varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n${SUN}${NOISE}\nvoid main(){ float y = vUv.y * 0.9 - nT * 1.7, wob = (n(vec2(vUv.x * 4.0, y * 1.4)) - 0.5) * 0.1, x = vUv.x + wob, s = n(vec2(x * 17.0, y * 1.3)) * 0.4 + n(vec2(x * 43.0, y * 2.6)) * 0.35 + n(vec2(x * 7.0, y * 4.0)) * 0.25, rag = n(vec2(vUv.y * 3.0 - nT * 1.5, floor(vUv.x + 0.5) * 9.0)) * 0.16, e = smoothstep(0.0, 0.1, vUv.x - rag) * smoothstep(0.0, 0.1, 1.0 - vUv.x - rag), k = smoothstep(0.34, 0.8, s) * 0.8 + smoothstep(0.35, 0.0, vUv.y) * 0.25; vec3 sun = vec3(0.0);
    #if NUM_DIR_LIGHTS > 0
      for (int i = 0; i < NUM_DIR_LIGHTS; i++) sun += directionalLights[i].color;
    #endif
    vec3 c = mix(fogColor * vec3(0.42, 0.72, 0.78) + sun * 0.04, fogColor * 0.8 + sun * 0.2, k) + vec3(0.6, 1.0, 0.4) * nWakeW * k * 0.5; gl_FragColor = vec4(c, e * (0.42 + 0.5 * k));\n#include <fog_fragment>\n}` });
  m.uniforms.nT = U.nT; const o = new THREE.Mesh(geo.build(), m); o.renderOrder = 3; G.add(o, spray(last, w)); G.at = ({ wake = 0 } = {}) => { m.uniforms.nWakeW.value = wake; }; return G;
}
