// The look of people: one small toon shader for skin, eyes, hair and cloth. It reads all lights and the fog of the scene.
// Shading in two soft steps, warm light at the edge of a shadow, light through ears, rim light, faces that are never dark.
import * as THREE from 'three';

const VERT = `
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute float tone; varying float vT; varying vec2 vU; varying vec3 vP, vN, vE;
#ifdef INK
uniform float uInk;
#endif
#ifdef PLAIN
attribute vec3 rest;
#endif
#ifdef KIT
attribute vec3 paintc; varying vec3 vC;
#endif
void main() {
  vU = uv; vT = tone;
  #ifdef KIT
  vC = paintc;
  #endif
  #ifdef PLAIN
  vP = rest;
  #else
  vP = position;
  #endif
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vN = normalize(transformedNormal);
  #include <project_vertex>
  #ifdef INK
  mvPosition.xyz += vN * uInk * clamp(-mvPosition.z * projectionMatrix[1][1] / 1.0, 0.15, 6.0) * vec3(1.0, 1.0, 0.0) * step(tone, 90.0); mvPosition.z -= INKZ; gl_Position = projectionMatrix * mvPosition;
  #endif
  #if defined(INK) && defined(PLAIN)
  vT = position.y;
  #endif
  vE = -mvPosition.xyz;
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

export const NOISE = `
float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float f3(vec3 p) { return n3(p) * 0.55 + n3(p * 2.03 + 7.1) * 0.3 + n3(p * 4.1 + 3.7) * 0.15; }
float band(float x, float a, float w) { return smoothstep(w, w * 0.6, abs(x - a)); }
vec3 dots(vec3 p, float n, float t) { vec3 q = p * n, i = floor(q), f = fract(q) - 0.5; float h = h3(i + 0.5), s = step(0.86, h); vec3 o = (vec3(h3(i + 3.1), h3(i + 5.3), h3(i + 8.7)) - 0.5) * 0.55; float d = length(f - o), k = s * smoothstep(0.20, 0.02, d) * (0.65 + 0.35 * sin(t * (1.0 + h * 3.0) + h * 90.0)); return k * mix(vec3(0.7, 0.95, 1.0), vec3(1.0, 0.86, 0.6), h3(i + 1.7)); }`;

const FRAG = `
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
varying float vT; varying vec2 vU; varying vec3 vP, vN, vE;
uniform sampler2D map; uniform vec3 uTint, uShade, uRimC, uGlowC, uHead; uniform float uPure, uFloor, uAlpha, uTime, uRim, uGlow, uLit, uShadow;
${NOISE}
#ifdef KIT
varying vec3 vC;
#endif
#ifdef FACE
uniform vec3 uEye, uEyeDark, uLine, uBrow, uLip, uScalp; uniform float uSpark, uBlush, uGloom, uWet;
#endif
#ifdef STARS
uniform float uStars; uniform vec3 uStarA, uStarB;
#endif
#ifdef GOLD
uniform float uGold;
#endif
#ifdef HAIR
uniform vec3 uDark, uLight, uTip, uTone1, uTone2; uniform vec2 uTipY;
#endif
#ifdef INK
uniform vec3 uInkC; uniform float uInkK, uGround;
#endif
UNIFORMS
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
// smooth edges without grain: flat colours show every dot of a scattered filter
float calm(sampler2D m, vec2 size, float strength, float bias, vec4 at) {
  vec3 c = at.xyz / at.w; if (c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0) return 1.0; vec2 q = c.xy * size - 0.5, i = floor(q), f = q - i; float s = 0.0;
  for (int y = 0; y < 4; y++) { float wy = y == 0 ? 1.0 - f.y : y == 3 ? f.y : 1.0; for (int x = 0; x < 4; x++) { float wx = x == 0 ? 1.0 - f.x : x == 3 ? f.x : 1.0; s += wx * wy * texture2DCompare(m, (i + vec2(float(x) - 0.5, float(y) - 0.5)) / size, c.z + bias); } }
  return mix(1.0, s / 9.0, strength);
}
#endif
vec3 amb, key, edge, back, spec; float lit;
void add(vec3 L, vec3 k, float sh, vec3 N, vec3 V) {
  float d = dot(N, L), a = smoothstep(SOFT0, SOFT1, d), b = smoothstep(0.42, 0.68, d), nv = 1.0 - clamp(dot(N, V), 0.0, 1.0), on = (a * 0.74 + b * 0.26) * sh, w = max(k.r, max(k.g, k.b));
  key += k * on * 0.86; amb += k * 0.24; lit += on * w; edge += k * smoothstep(-0.38, 0.0, d) * (1.0 - smoothstep(0.02, 0.42, d));
  spec += k * pow(max(dot(N, normalize(L + V)), 0.0), 34.0) * sh;
  back += k * smoothstep(0.30, -0.45, dot(L, V)) * smoothstep(0.52, 0.80, nv) * smoothstep(-0.15, 0.35, d) * (0.35 + 0.65 * sh);
}
void main() {
  if (uAlpha < 0.995 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uAlpha) discard;
  vec4 tx = texture2D(map, vU); vec3 p = vP, e = vec3(0.0), c = tx.rgb * uTint; float a = tx.a, gloss = 0.0, self = 0.0, thin = 0.0; vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(vE); float lum = dot(tx.rgb, vec3(0.3, 0.6, 0.1));
  #ifdef INK
  #ifdef PLAIN
  if (vT < uGround + 0.07) discard; // cloth in layers on the ground has no outline: it would show between the layers
  #endif
  PAINT
  gl_FragColor = vec4(mix(c * c * 0.5, uInkC, uInkK) * 0.55 * uLit, 1.0);
  #include <fog_fragment>
  #else
  #ifdef SKINNY
  c = mix(c, uTint * (0.34 + 0.72 * lum), uPure); // strange skins: the pink of the picture is taken out
  #endif
  #ifdef FACE
  float T = floor(vT + 0.5); if (!gl_FrontFacing) { if (T < 4.5) discard; N = -N; }
  if (T < 0.5) { // skin
    vec2 q = vU * 2.0; float lip = smoothstep(0.072, 0.02, abs(q.x - 0.5)) * smoothstep(0.024, 0.006, abs(q.y - uLip.z)); c = mix(c, c * vec3(1.0, 0.70, 0.68), lip * uLip.x); gloss = lip * uLip.y * smoothstep(0.004, 0.012, q.y - uLip.z);
    vec2 bl = vec2(abs(q.x - 0.5) - 0.185, q.y - 0.655); c = mix(c, c * vec3(1.05, 0.62, 0.60), clamp(uBlush, 0.0, 1.0) * 0.75 * exp(-dot(bl * vec2(8.0, 14.0), bl * vec2(8.0, 14.0)))); c = mix(c, c * vec3(0.55, 0.66, 0.95), uGloom * smoothstep(0.62, 0.30, q.y) * 0.8);
    float hair = smoothstep(0.045, 0.105, p.y - uHead.y); c *= mix(vec3(1.0), vec3(0.86, 0.76, 0.76), hair * 0.55); // soft shade under the fringe
    c = mix(c, uScalp, smoothstep(0.090, 0.096, p.y - uHead.y - abs(p.x) * 0.10 + 0.0035 * sin(p.x * 1300.0) + 0.002 * sin(p.x * 3100.0)));
    thin = smoothstep(0.060, 0.076, abs(p.x)) * smoothstep(-0.03, 0.0, p.y - uHead.y + 0.02);
  } else if (T < 1.5) c = mix(tx.rgb, vec3(dot(tx.rgb, vec3(0.333))), 0.12) * mix(vec3(0.62, 0.42, 0.44), vec3(0.94), smoothstep(0.45, 0.75, min(tx.g, tx.b))) * (vU.x > 0.125 && vU.y < 0.625 ? vec3(0.17, 0.20, 0.24) : vec3(1.0)); // mouth: deep red, a dark tongue, teeth stay white
  else if (T < 2.5) { c = mix(tx.rgb, vec3(1.0, 0.985, 0.97), 0.55) * 0.93; self = 0.55; gloss = uWet * 0.6; }
  else if (T < 3.5) { if (a < 0.4) discard; float r = max(tx.r, max(tx.g, tx.b)); c = mix(uEyeDark, uEye, smoothstep(0.06, 0.62, r)); c += uEye * smoothstep(0.55, 1.0, r) * 0.6; self = 0.85; a = 1.0;
    vec2 iq = vec2(fract(vU.x * 4.0) - 0.5, vU.y * 4.0 - 0.5); float g1 = smoothstep(1.0, 0.55, length((iq - vec2(-0.042, -0.050)) / vec2(0.034, 0.060))), g2 = smoothstep(1.0, 0.4, length((iq - vec2(0.050, 0.105)) / vec2(0.018, 0.034))); c += vec3(1.9) * (g1 + 0.8 * g2) * uSpark; } // lights in the eyes
  else if (T < 4.5) discard; // the painted light of the file; the iris draws its own
  else if (T < 6.5) c = mix(vec3(0.0), uLine, 0.35 + 0.65 * lum);
  else { c = uBrow * (0.7 + 0.5 * lum); a *= 0.95; }
  if (a < 0.02) discard;
  #endif
  #ifdef HAIR
  if (a < 0.35) discard;
  { float s = smoothstep(uLum.x, uLum.y, lum); vec3 d = uDark, l = uLight; if (vT > 1.5) { d = uTone2 * 0.35; l = uTone2; } else if (vT > 0.5) { d = uTone1 * 0.35; l = uTone1; } c = mix(d, l, s * 0.8 + 0.1); float tip = smoothstep(uTipY.x, uTipY.y, p.y + (s - 0.5) * 0.10); c = mix(c, uTip * (0.35 + 0.9 * s), tip * step(uTipY.y, uTipY.x));
    vec3 q = normalize(p - uHead - vec3(0.0, 0.05, 0.0)); float ring = band(q.y + (s - 0.5) * 0.16 + sin(atan(q.x, q.z) * 9.0) * 0.012, 0.60, 0.085) * step(uHead.y + 0.02, p.y); gloss = ring * 1.1 + 0.10 * s; }
  #endif
  #ifdef SKIN
  if (a < 0.4) discard; thin = 0.0;
  #endif
  #ifdef CLOTH
  if (a < 0.4) discard;
  #endif
  #ifdef KIT
  c = vC * uTint; if (vT > 9.0) e = c * (vT - 10.0); else gloss = vT;
  #endif
  PAINT
  amb = ambientLightColor; key = edge = back = spec = vec3(0.0); lit = 0.0; float sh = 1.0; vec3 geo = -vE;
  #if NUM_HEMI_LIGHTS > 0
  amb += getHemisphereLightIrradiance(hemisphereLights[0], normalize(mix(N, V, 0.35)));
  #endif
  #if NUM_DIR_LIGHTS > 0
  #pragma unroll_loop_start
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
    sh = 1.0;
    #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
    if (receiveShadow && uShadow > 0.0) sh = mix(1.0, calm(directionalShadowMap[i], directionalLightShadows[i].shadowMapSize, directionalLightShadows[i].shadowIntensity, directionalLightShadows[i].shadowBias - 0.0004, vDirectionalShadowCoord[i]), uShadow);
    #endif
    add(directionalLights[i].direction, directionalLights[i].color, sh, N, V);
  }
  #pragma unroll_loop_end
  #endif
  IncidentLight il;
  #if NUM_POINT_LIGHTS > 0
  #pragma unroll_loop_start
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { getPointLightInfo(pointLights[i], geo, il); if (il.visible) add(il.direction, il.color, 1.0, N, V); }
  #pragma unroll_loop_end
  #endif
  #if NUM_SPOT_LIGHTS > 0
  #pragma unroll_loop_start
  for (int i = 0; i < NUM_SPOT_LIGHTS; i++) { getSpotLightInfo(spotLights[i], geo, il); if (il.visible) add(il.direction, il.color, 1.0, N, V); }
  #pragma unroll_loop_end
  #endif
  amb *= RECIPROCAL_PI; key *= RECIPROCAL_PI; edge *= RECIPROCAL_PI; back = min(back * RECIPROCAL_PI, vec3(0.65)); spec *= RECIPROCAL_PI;
  vec3 full = amb + key; float L = dot(full, vec3(0.3, 0.55, 0.15)), low = max(uFloor * (0.72 + 0.28 * smoothstep(0.0, 0.5, lit)), self * 0.62), up = max(1.0, low / max(L, 1e-3)); up = min(up, 9.0);
  float shade = clamp(dot(key, vec3(0.333)) / max(dot(full, vec3(0.333)), 1e-3) * 1.6, 0.0, 1.0); vec3 E = full * up * uLit; float le = dot(E, vec3(0.333)); E = mix(vec3(le), E, HUE); E /= 1.0 + max(0.0, le - 1.05) * 0.55; // the hue of a night light is softened, a face keeps its colour
  vec3 col = c * E * mix(uShade, vec3(1.0), shade);
  #ifdef SKINNY
  float is = (thin > 0.0 || vT < 0.5) ? 1.0 : 0.0; vec3 bleed = vec3(1.0, 0.42, 0.26); col += c * bleed * min(edge * up, vec3(1.2)) * 0.15 * is * uLit; col += bleed * c * thin * back * 1.2; col += vec3(1.0, 0.36, 0.20) * c * thin * 0.10 * E;
  #endif
  float nv = 1.0 - clamp(dot(N, V), 0.0, 1.0); col += back * RIMK * RIMC; col += uRimC * uRim * smoothstep(0.45, 0.95, nv) * (0.4 + 0.6 * smoothstep(-0.3, 0.8, N.y));
  GLOSS
  #ifdef STARS
  { float m = uStars * MASK; if (m > 0.004) { vec3 q = p * 7.0 + vec3(0.0, -uTime * 0.02, uTime * 0.03); float w = f3(q + f3(q * 1.7 + uTime * 0.05) * 1.3), v2 = f3(q * 2.3 + 11.0); float dk = mix(1.0 - shade * 0.85, 1.0, smoothstep(0.55, 1.0, uStars)), k = clamp(m * dk * 1.25, 0.0, 1.0);
    vec3 neb = mix(vec3(0.010, 0.016, 0.046), uStarA * 0.50, smoothstep(0.44, 0.74, w)); neb += uStarB * 0.62 * pow(smoothstep(0.46, 0.82, v2), 1.5); neb += vec3(1.0, 0.45, 0.62) * 0.55 * pow(smoothstep(0.50, 0.85, f3(q * 1.3 + 23.0)), 2.0); neb += vec3(0.9, 0.62, 0.25) * 0.4 * pow(smoothstep(0.55, 0.9, w * v2 * 2.0), 2.0);
    vec3 st = dots(p, 150.0, uTime * 1.4) * 1.3 + dots(p + 0.37, 78.0, uTime) * 2.6 + dots(p + 0.71, 38.0, uTime * 0.7) * 3.4; col = mix(col, min(neb, vec3(0.90)) * (0.58 + 0.50 * min(E, vec3(1.1))) + c * 0.12 * E, k * 0.94) + st * k * smoothstep(0.30, 0.5, w + 0.3 * v2); col += uStarA * k * 0.45 * smoothstep(0.50, 0.95, nv); } }
  #endif
  #ifdef GOLD
  { float r = abs(f3(p * vec3(26.0, 17.0, 22.0)) - 0.5) * 2.0, r2 = abs(n3(p * 46.0 + 9.0) - 0.5) * 2.0, v = (smoothstep(0.030, 0.0, r) + 0.35 * smoothstep(0.028, 0.0, r2)) * smoothstep(0.46, 0.62, n3(p * 13.0 + 4.0)); col += vec3(1.0, 0.62, 0.16) * v * uGold * GMASK * (0.75 + 0.3 * sin(uTime * 1.6 + p.y * 20.0)); }
  #endif
  col += e + uGlowC * uGlow * (0.10 + 0.9 * smoothstep(0.3, 1.0, nv)) * (0.25 + c);
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
  #endif
}`;

const C = (x) => new THREE.Color(x);
// kind: face, skin, hair, cloth or ink. Every value in u is a uniform that at() may change.
export function toon(kind, map, u = {}, { paint = '', uniforms = '', stars = false, gold = false, plain = false, mask = '1.0', gmask = '1.0', side } = {}) {
  const base = { map: { value: null }, uTint: { value: C('#fff') }, uShade: { value: C('#9a8db0') }, uRimC: { value: C('#8fb4ff') }, uGlowC: { value: C('#8fffe0') }, uHead: { value: new THREE.Vector3(0, 1.5, 0) }, uPure: { value: 0 }, uFloor: { value: 0.16 }, uAlpha: { value: 1 }, uTime: { value: 0 }, uRim: { value: 0 }, uGlow: { value: 0 }, uLit: { value: 1 }, uShadow: { value: 1 } };
  const own = { face: { uEye: C('#7a4a22'), uEyeDark: C('#120806'), uLine: C('#1c0d0a'), uBrow: C('#1a0f0d'), uLip: new THREE.Vector3(0.5, 0.4, 0.757), uScalp: C('#0a0709'), uSpark: 1, uBlush: 0, uGloom: 0, uWet: 0 }, hair: { uDark: C('#07060a'), uLight: C('#2b2430'), uTip: C('#0b7a4e'), uTone1: C('#333'), uTone2: C('#333'), uTipY: new THREE.Vector2(-1, 0), uLum: new THREE.Vector2(0, 0.6) }, ink: { uInk: 0.0011, uInkC: C('#1a0d12'), uInkK: 0.45, uGround: 0 } }[kind] || {};
  if (stars) Object.assign(own, { uStars: 0, uStarA: C('#1fd6a0'), uStarB: C('#8a5cff') }); if (gold) own.uGold = 0;
  for (const [k, v] of Object.entries({ ...own, ...u })) base[k] = { value: (typeof v === 'string') ? C(v) : v };
  const soft = { face: [-0.12, 0.16], skin: [-0.10, 0.14], hair: [-0.10, 0.16], cloth: [-0.06, 0.12], kit: [-0.06, 0.12], ink: [0, 1] }[kind], rim = { face: 0.9, skin: 0.9, hair: 1.1, cloth: 0.8, kit: 0.8, ink: 0 }[kind];
  const m = new THREE.ShaderMaterial({ lights: true, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...base }, defines: { SOFT0: soft[0].toFixed(3), SOFT1: soft[1].toFixed(3), RIMK: rim.toFixed(2), RIMC: kind === 'hair' ? '(0.05 + 1.5 * c)' : kind === 'cloth' || kind === 'kit' ? '(0.10 + 0.95 * c)' : '(0.22 + 0.8 * c)', HUE: kind === 'face' || kind === 'skin' ? '0.60' : '0.52', GLOSS: kind === 'hair' ? 'col += gloss * (uLight * 1.6 + 0.04) * E * pow(1.0 - nv, 1.5);' : 'col += gloss * (min(spec, vec3(1.4)) * 0.9 + 0.10 * E * c);', MASK: mask, GMASK: gmask }, vertexShader: VERT, fragmentShader: FRAG.replaceAll('PAINT', paint).replace('UNIFORMS', (kind === 'hair' ? 'uniform vec2 uLum;\n' : '') + uniforms) });
  const D = { face: ['FACE', 'SKINNY'], skin: ['SKIN', 'SKINNY'], hair: ['HAIR'], cloth: ['CLOTH'], kit: ['KIT'], ink: ['INK'] }[kind]; D.forEach((d) => { m.defines[d] = ''; }); if (stars) m.defines.STARS = ''; if (gold) m.defines.GOLD = ''; if (plain) m.defines.PLAIN = '';
  m.defines.INKZ = plain ? '0.0120' : '0.0012'; // loose cloth is seen from both sides: its outline stays well behind it
  m.uniforms.map.value = map || white(); m.map = map || null; m.side = side ?? (kind === 'ink' ? THREE.BackSide : kind === 'skin' ? THREE.FrontSide : THREE.DoubleSide); m.shadowSide = kind === 'cloth' || kind === 'kit' || kind === 'hair' ? THREE.DoubleSide : THREE.FrontSide; if (kind === 'face') { m.transparent = true; m.forceSinglePass = true; m.depthWrite = true; } if (kind === 'cloth' || kind === 'hair') m.alphaTest = 0.4;
  return m;
}
let W; const white = () => { if (!W) { W = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); W.needsUpdate = true; } return W; };
export { white };
