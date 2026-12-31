// Small parts for magic: points of light whose place is a function of their age, glowing sheets, and the letters of Veloria.
import * as THREE from 'three';
import { V, rng, canvasTex } from '/lib.js';

export const NOISE = /* glsl */`float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y); }
  float fbm(vec2 p){ return vn(p)*0.55 + vn(p*2.03 + 7.1)*0.28 + vn(p*4.1 + 3.7)*0.17; }`;
export const uni = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
export const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

// n points. `code` is the body of: void mote(vec4 r, vec4 q, float i, out vec3 p, out float s, out vec4 c). r, q: random numbers, i: 0..1, s: size in metres.
export function motes(F, n, code, uniforms = {}, { seed = 1, star = 0, solid = false } = {}) {
  const r = rng(seed), a = new Float32Array(n * 4), b = new Float32Array(n * 4), id = new Float32Array(n), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 4; i++) { a[i] = r(); b[i] = r(); } for (let i = 0; i < n; i++) id[i] = i / Math.max(1, n - 1);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.BufferAttribute(b, 4)); g.setAttribute('aI', new THREE.BufferAttribute(id, 1));
  const u = { ...uni({ uAge: 0, uPx: F.h3 || 1920, uStar: star }), ...uniforms }, names = Object.entries(uniforms).map(([k, v]) => `uniform ${v.value.isColor || v.value.isVector3 ? 'vec3' : v.value.isVector4 ? 'vec4' : v.value.isMatrix4 ? 'mat4' : 'float'} ${k};`).join(' ');
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, vertexShader: `attribute vec4 aR, aQ; attribute float aI; uniform float uAge, uPx; ${names} varying vec4 vC; varying float vS; ${NOISE}
    float ease(float a, float b, float x){ return smoothstep(a, b, x); } vec2 spin(float a){ return vec2(cos(a), sin(a)); }
    void mote(vec4 r, vec4 q, float i, out vec3 p, out float s, out vec4 c){ ${code} }
    void main(){ vec3 p; float s; vec4 c; mote(aR, aQ, aI, p, s, c); vec4 e = modelViewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*e; float px = s*uPx*projectionMatrix[1][1]*0.5/max(0.02, -e.z), low = max(px, 2.0); c.a *= px*px/(low*low); gl_PointSize = c.a > 0.002 ? min(low, 400.0) : 0.0; if (c.a <= 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = c; vS = px; }`,
    fragmentShader: `uniform float uStar; varying vec4 vC; varying float vS; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float d = length(q); if (d > 1.0) discard; float k = exp(-d*d*9.0)*0.30 + smoothstep(0.30, 0.08, d)*0.75; if (uStar > 0.0 && vS > 7.0) k += uStar*(exp(-abs(q.x)*26.0 - abs(q.y)*2.6) + exp(-abs(q.y)*26.0 - abs(q.x)*2.6))*(1.0 - d); k *= smoothstep(1.0, 0.6, d); gl_FragColor = vec4(vC.rgb*${solid ? '1.0' : 'k'}, ${solid ? 'min(k, 1.0)*vC.a' : 'vC.a'}); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.at = (age) => { u.uAge.value = age; }; o.u = u; return o;
}
// A glowing sheet: fragment code writes `vec4 o` (rgb light, a strength) from vUv, uAge and its uniforms. write: it hides what is behind it, also from the mist and the blur of the lens
// Seen from its edge a sheet covers less than a pixel, and vUv there runs far outside of the picture: a power of a negative number is then a line of glowing dashes. So vUv stays inside.
export function sheet(geometry, code, uniforms = {}, { vertex = '', add = true, write = false, side = THREE.DoubleSide, head = '' } = {}) {
  const names = Object.entries(uniforms).map(([k, v]) => `uniform ${v.value?.isTexture ? 'sampler2D' : v.value?.isColor || v.value?.isVector3 ? 'vec3' : v.value?.isVector4 ? 'vec4' : v.value?.isVector2 ? 'vec2' : 'float'} ${k};`).join(' '), u = { ...uni({ uAge: 0 }), ...uniforms };
  const at = geometry.attributes.uv, ends = [Math.min, Math.max].map((end) => `vec2(${[0, 1].map((i) => { let v = at ? at.getComponent(0, i) : 0; for (let k = 1; at && k < at.count; k++) v = end(v, at.getComponent(k, i)); return v.toFixed(5); })})`);
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: write, side, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: `varying vec2 vSheet; varying vec3 vP, vN, vE; uniform float uAge; ${names} ${NOISE} void main(){ vSheet = uv; vec3 p = position; ${vertex} vP = p; vec4 e = modelViewMatrix*vec4(p, 1.0); vN = normalMatrix*normal; vE = -e.xyz; gl_Position = projectionMatrix*e; }`,
    fragmentShader: `varying vec2 vSheet; varying vec3 vP, vN, vE; uniform float uAge; vec2 vUv; ${names} ${NOISE} ${head} void main(){ vUv = clamp(vSheet, ${ends}); vec4 o = vec4(0.0); ${code} if (!(o.a > 0.002)) discard; gl_FragColor = o; }` });
  const s = new THREE.Mesh(geometry, m); s.frustumCulled = false; s.renderOrder = 5; s.u = u; s.at = (age) => { u.uAge.value = age; }; return s;
}
// light falls off fast, or a halo looks like a paper disc after the tone curve
let dim; const softLight = () => (dim ||= canvasTex(128, 128, (g) => { const im = g.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { const d = Math.hypot((i % 128) - 63.5, Math.floor(i / 128) - 63.5) / 63.5, a = Math.max(0, 1 - d) ** 3 * (0.25 + 0.75 * Math.exp(-d * d * 14)); im.data.set([255, 255, 255, a * 255], i * 4); } g.putImageData(im, 0, 0); }));
export const halo = (color, k = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softLight(), color: col(color, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.renderOrder = 4; s.put = (p, size, a) => { if (p) s.position.copy(p); s.scale.setScalar(Math.max(1e-4, size)); s.material.opacity = Math.max(0, a); s.visible = a > 0.003; return s; }; return s; };

// 64 letters of Veloria in one picture, 8 x 8: strokes, arcs and dots that no alphabet on earth has. red: line, green: glow
let letters; export const glyphs = () => (letters ||= canvasTex(512, 512, (g) => {
  const r = rng(77); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 64; i++) { const x = (i % 8) * 64 + 32, y = Math.floor(i / 8) * 64 + 32, draw = () => { const q = rng(900 + i), P = (a, b) => [x + a * 17, y + b * 19], line = (...p) => { g.beginPath(); p.forEach(([a, b], k) => g[k ? 'lineTo' : 'moveTo'](...P(a, b))); g.stroke(); }; const kind = i % 4; if (kind !== 2) line([0, -1], [0, 1]); if (kind === 0) line([-0.8, -0.4], [0, -1], [0.8, -0.4]); if (kind === 1) { g.beginPath(); g.arc(...P(0, 0.1), 11, q() * 6, q() * 3 + 7.5); g.stroke(); } if (kind === 2) { line([-0.8, 0.9], [0, -0.9], [0.8, 0.9]); line([-0.4, 0.2], [0.4, 0.2]); } if (kind === 3) { line([0, -0.2], [0.8, -0.8]); line([0, 0.3], [-0.8, -0.2]); } if (q() > 0.4) { g.beginPath(); g.arc(...P(q() > 0.5 ? 0.75 : -0.75, 0.7), 3.2, 0, 7); g.fill(); } if (q() > 0.6) line([-0.7, 1], [0.7, 1]); };
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = g.fillStyle = '#00ff00'; g.shadowColor = '#00ff00'; g.shadowBlur = 12; g.lineWidth = 5; draw(); g.shadowBlur = 0; g.strokeStyle = g.fillStyle = '#ff0000'; g.lineWidth = 3.4; draw(); }
}, { srgb: false }));
export const GLYPH = /* glsl */`vec2 glyph(sampler2D t, vec2 q, float id){ if (max(abs(q.x - 0.5), abs(q.y - 0.5)) > 0.5) return vec2(0.0); float n = floor(fract(id)*64.0); return texture2D(t, (vec2(mod(n, 8.0), floor(n/8.0)) + q)/8.0).rg; }`;
export const facing = (n) => new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.clone().normalize());
