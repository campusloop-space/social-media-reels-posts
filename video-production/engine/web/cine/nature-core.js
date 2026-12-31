// The shared material of everything that grows: wind, light through leaves, moss, wet shine and the wave of light (`wake`).
// All of it is worked out in shaders from the time `nT`, so a frame needs nothing from the frame before.
import * as THREE from 'three';
import * as TX from './nature-textures.js';

const u = (value) => ({ value });
export const U = {
  nT: u(0), nWind: u(1), nWake: u(0), nWakeP: u(new THREE.Vector3()), nWakeR: u(16), nWakeCol: u(new THREE.Color('#c6ff62')),
  nGlow: u(1), nWet: u(0.4), nFrame: u(1), nTall: u(1920), nBoost: u(1), nShade: u(new THREE.Vector3(1, 1, 1)),
};

// These values are shared by every plant of the film. A new time puts them back to rest, so nothing stays from the frame before,
// whatever place that was. Set nT first, then the others.
export function rest() {
  U.nWind.value = 1; U.nWake.value = 0; U.nWakeR.value = 16; U.nWakeP.value.set(0, 0, 0); U.nGlow.value = 1; U.nWet.value = 0.4;
  U.nFrame.value = 1; U.nTall.value = 1920; U.nBoost.value = 1; U.nShade.value.set(1, 1, 1);
}
let now = 0;
Object.defineProperty(U.nT, 'value', { get: () => now, set: (t) => { if (t !== now) rest(); now = t; } });

// p: place in the world, o: root of the plant, f: how far it bends (square root of metres), its phase.
const SWAY = `
uniform float nT, nWind, nWake, nWakeR, nFrame; uniform vec3 nWakeP; attribute vec3 aFlex; varying vec3 vNP; varying vec3 vNN; varying vec2 vNG;
vec3 nSway(vec3 p, vec3 o, vec2 f) {
  float gust = 0.5 + 0.5 * sin(dot(p.xz, vec2(0.31, 0.19)) - nT * 1.1); gust = 0.3 + gust * gust * 0.9;
  float a = sin(nT * 1.35 + f.y * 6.3 + o.x * 1.7 + o.z * 0.9) * 0.6 + sin(nT * 2.3 + f.y * 17.0 + o.z * 2.1) * 0.35, k = f.x * f.x * nWind;
  vec3 d = vec3(0.92, 0.0, -0.38) * (gust * 0.55 + a * 0.45) * k; d.y -= abs(a) * k * 0.18;
  return p + d + vec3(sin(p.y * 7.0 + nT * 5.1 + f.y * 30.0), cos(p.x * 6.0 + nT * 4.3 + f.y * 21.0), sin(p.z * 8.0 + nT * 4.7)) * 0.014 * f.x * nWind * (0.4 + gust);
}`;
const PLACE = `
vec4 nP = vec4(transformed, 1.0); vec3 nO = vec3(0.0);
#ifdef USE_INSTANCING
  nP = instanceMatrix * nP; nO = instanceMatrix[3].xyz;
#endif
vec4 nW = modelMatrix * nP;
#ifdef N_WIND
  nW.xyz = nSway(nW.xyz, nO, aFlex.xy);
#endif
vNP = nW.xyz;
#ifdef N_FRAME
  vec2 nLens = vec2(projectionMatrix[0][0], projectionMatrix[1][1]); float nD = -position.z;
  vec4 mvPosition = vec4(aAnchor * (1.0 + (1.0 - nFrame) * 0.7) * nD / nLens + nW.xy * nD / nLens.y, nW.z, 1.0);
#else
  vec4 mvPosition = viewMatrix * nW;
#endif
gl_Position = projectionMatrix * mvPosition;
{ float far = distance(nW.xyz, nWakeP), front = nWake * (nWakeR + 2.0), on = smoothstep(0.0, 0.04, nWake), off = (far - front) / 0.9; vNG = vec2(on * (exp(-off * off) * 2.2 + (1.0 - smoothstep(front - 6.0, front + 0.3, far)) * 0.6), aFlex.z); }`;

const HEAD = `
uniform vec3 nWakeCol, nShade; uniform float nT, nGlow, nWet, nBoost; varying vec3 vNP; varying vec3 vNN; varying vec2 vNG;
float nThin = 0.0, nShine = 0.0, nPower = 24.0, nSoft = 0.0, nVein = 0.0, nKeep = 0.2; vec3 nBack = vec3(0.0);
#if defined(N_GROUND) || defined(N_BARK) || defined(N_ROCK)
  uniform sampler2D nMoss, nMossN, nRock, nRockN;
#endif
#ifdef N_GROUND
  varying vec4 vMask;
#endif
#ifdef N_ROCK
  vec4 nTri(sampler2D m, vec3 p, vec3 w) { return texture2D(m, p.zy) * w.x + texture2D(m, p.xz) * w.y + texture2D(m, p.xy) * w.z; }
#endif`;
// Light: a soft edge between lit and dark, a small shine, and for leaves the light that comes through from behind.
const LIGHT = `
void RE_Direct_Nature(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction); vec3 c = mix(directLight.color, vec3(dot(directLight.color, vec3(0.3, 0.52, 0.18))), nKeep) * RECIPROCAL_PI * nBoost; // plants keep some of their own colour under orange or blue light
  reflectedLight.directDiffuse += c * material.diffuseColor * mix(max(nl, 0.0), clamp(nl * 0.72 + 0.28, 0.0, 1.0), nSoft);
  if (nShine > 0.0) reflectedLight.directDiffuse += c * nShine * pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.0), nPower) * step(0.0, nl);
  if (nThin > 0.0) { float into = max(dot(geometryViewDir, -directLight.direction), 0.0); reflectedLight.directDiffuse += c * nBack * nThin * (clamp(0.25 - nl * 0.75, 0.0, 1.0) * 0.75 + pow(into, 4.0) * 1.5); }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Nature`;

const PAINT = { // what covers the surface: gives diffuseColor and, later, the normal
  leaf: `#include <map_fragment>`,
  bark: `vec4 nA = texture2D(map, vMapUv), nB = texture2D(nMoss, vNP.xz * 0.9 + vNP.y * 0.55); float nM = smoothstep(0.32, 0.72, vNN.y * 0.62 + nMossy + (nB.a - nA.a) * 0.45); diffuseColor.rgb *= mix(nA.rgb, nB.rgb, nM);`,
  rock: `vec3 nWt = pow(abs(vNN), vec3(4.0)); nWt /= nWt.x + nWt.y + nWt.z; vec3 nQ = vNP * 0.62; vec4 nA = nTri(map, nQ, nWt), nB = texture2D(nMoss, vNP.xz * 1.1); float nM = smoothstep(0.42, 0.74, vNN.y * 0.72 + nMossy + (nB.a - nA.a) * 0.5); diffuseColor.rgb *= mix(nA.rgb, nB.rgb, nM);`,
  ground: `vec4 nA = texture2D(map, vNP.xz * 0.34), nB = texture2D(nMoss, vNP.xz * 0.72), nC = texture2D(nRock, vNP.xz * 0.45); float nM = smoothstep(0.36, 0.64, vMask.y + (nB.a - nA.a) * 0.45), nPath = vMask.x;
    vec3 nEarth = mix(nA.rgb * 1.15, nC.rgb * vec3(0.5, 0.39, 0.28) + nA.rgb * 0.75, nPath * 0.8); float nDamp = clamp(vMask.z * nWet * 2.0 * (1.3 - nA.a), 0.0, 1.0) * (1.0 - smoothstep(7.0, 20.0, length(vViewPosition))); diffuseColor.rgb *= mix(nEarth * vMask.w, nB.rgb * (0.7 + 0.5 * vMask.w), nM) * (1.0 - nDamp * 0.45);`,
};
const RELIEF = {
  leaf: `vec3 normal = normalize(vNormal);
    #ifdef N_FLIP
      if (!gl_FrontFacing) normal = -normal;
    #endif
    #ifdef USE_NORMALMAP_TANGENTSPACE
      vec4 nTex = texture2D(normalMap, vNormalMapUv); vec3 nMap = vec3((nTex.xy * 2.0 - 1.0) * normalScale, 0.0); nMap.z = sqrt(max(0.05, 1.0 - dot(nMap.xy, nMap.xy))); normal = normalize(getTangentFrame(-vViewPosition, normal, vNormalMapUv) * nMap); nThin = nTex.b; nVein = 1.0 - nTex.b;
    #else
      nThin = 0.6; nVein = 0.35;
    #endif
    nKeep = 0.62; nSoft = 1.0; nShine = nGloss * (0.35 + 0.65 * nThin); nPower = 18.0; nBack = pow(max(diffuseColor.rgb, 0.0), vec3(0.8)) * vec3(1.05, 1.0, 0.5) * nLit;`,
  solid: (mossUv, uv) => `vec3 normal = normalize(vNormal); vec3 nBase = normal; vec4 nTex = ${uv}, nTexM = texture2D(nMossN, ${mossUv}); vec3 nMap = mix(vec3(nTex.xy * 2.0 - 1.0, nTex.b), vec3(nTexM.xy * 2.0 - 1.0, 0.03), nM);`,
};
const tangent = (uv) => ` { vec3 q = vec3(nMap.xy * normalScale, 0.0); q.z = sqrt(max(0.05, 1.0 - dot(q.xy, q.xy))); normal = normalize(getTangentFrame(-vViewPosition, normal, ${uv}) * q); } nSoft = 0.45 + nM * 0.4; nKeep = 0.3 + 0.32 * nM; nVein = pow(1.0 - nA.a, 4.0) * (1.0 - nM * 0.6);`;
RELIEF.bark = RELIEF.solid('vNP.xz * 0.9 + vNP.y * 0.55', 'texture2D(normalMap, vNormalMapUv)') + tangent('vNormalMapUv') + 'nShine = nMap.z * nWet * 0.7; nPower = 14.0;';
RELIEF.rock = RELIEF.solid('vNP.xz * 1.1', 'nTri(normalMap, nQ, nWt)') + ' { vec3 t = normalize(cross(vec3(0.0, 1.0, 0.001), vNN + vec3(0.0, 0.0, 0.0001))), b = cross(vNN, t); normal = normalize(normal + (viewMatrix * vec4(t * nMap.x + b * nMap.y, 0.0)).xyz * normalScale.x); } nSoft = 0.3 + nM * 0.5; nKeep = 0.15 + 0.35 * nM; nVein = pow(1.0 - nA.a, 4.0) * 0.8; nShine = nMap.z * nWet * 1.1; nPower = 26.0;';
RELIEF.ground = RELIEF.solid('vNP.xz * 0.72', 'mix(texture2D(normalMap, vNP.xz * 0.34), texture2D(nRockN, vNP.xz * 0.45), nPath * 0.3)') + tangent('vNP.xz * vec2(0.34, 0.34)') + ' normal = normalize(mix(normal, nBase, nDamp * 0.75)); nVein *= 0.3; nShine = (nMap.z * 0.5 + nDamp * 1.7) * nWet * (1.0 - nM * 0.8); nPower = mix(14.0, 90.0, nDamp);';

const AFTER = `
  totalEmissiveRadiance += nWakeCol * vNG.x * (0.02 + nVein * 0.8) + diffuseColor.rgb * vNG.y * nGlow;
  #if defined(N_GROUND) && defined(USE_FOG)
    { float nF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0); totalEmissiveRadiance += fogColor * nF * nDamp * 0.8; }
  #endif`;

function patch(m, kind, extra = {}, vert = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, extra);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SWAY}\n${kind === 'ground' ? 'attribute vec4 aMask; varying vec4 vMask;' : ''}\n#ifdef N_FRAME\nattribute vec2 aAnchor;\n#endif`).replace('#include <project_vertex>', PLACE + vert).replace('#include <worldpos_vertex>', 'vec4 worldPosition = nW;');
    if (!kind) return;
    s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>\n{ vec3 q = objectNormal;\n#ifdef USE_INSTANCING\nq = mat3(instanceMatrix) * q;\n#endif\nvNN = normalize(mat3(modelMatrix) * q); }\n#ifdef N_FRAME\ntransformedNormal = objectNormal;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}\nuniform float nMossy, nLit, nGloss;`).replace('#include <map_fragment>', PAINT[kind]).replace('#include <normal_fragment_begin>', RELIEF[kind]).replace('#include <normal_fragment_maps>', '')
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + LIGHT).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + AFTER).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= nShade;');
  };
  m.customProgramCacheKey = () => 'nature-' + kind + JSON.stringify(m.defines || {}); return m;
}

const KIND = { leaf: {}, bark: { N_BARK: 1 }, rock: { N_ROCK: 1 }, ground: { N_GROUND: 1 } };
// kind: leaf | bark | rock | ground. tex: {map, normal}. moss 0..1, lit: light through the leaf, gloss: waxy shine, flip: both sides shade as their own side.
export function growMat(kind, tex, { wind = false, moss = 0, lit = 1, gloss = 0.25, flip = false, relief = 1, cut = kind === 'leaf' && !!tex, frame = false, color = '#fff' } = {}) {
  const m = new THREE.MeshLambertMaterial({ color, vertexColors: true, side: kind === 'leaf' ? THREE.DoubleSide : THREE.FrontSide }), solid = kind !== 'leaf';
  if (tex) { m.map = tex.map; m.normalMap = tex.normal; m.normalScale.setScalar(relief); }
  if (cut) { m.alphaTest = 0.42; m.alphaToCoverage = true; }
  m.defines = { ...KIND[kind], ...(wind ? { N_WIND: 1 } : {}), ...(flip ? { N_FLIP: 1 } : {}), ...(frame ? { N_FRAME: 1 } : {}) };
  const ex = { nMossy: u(moss), nLit: u(lit), nGloss: u(gloss) }; if (solid) { const s = TX.moss(), r = TX.rock(); Object.assign(ex, { nMoss: u(s.map), nMossN: u(s.normal), nRock: u(r.map), nRockN: u(r.normal) }); }
  patch(m, kind, ex, kind === 'ground' ? '\nvMask = aMask;' : ''); m.userData.set = ex;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: cut ? tex.map : null, alphaTest: cut ? 0.42 : 0 }); d.defines = wind ? { N_WIND: 1 } : {}; m.userData.depth = patch(d, '');
  return m;
}
