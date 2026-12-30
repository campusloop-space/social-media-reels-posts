// Feathers: one card drawn hundreds of times. Shape, barbs and shaft come from a painted texture, the sheen from the angle of view.
import * as THREE from 'three';
import { canvasTex, rng, lerp, clamp, ss } from '/lib.js';

// left half: small round body feather, right half: long flight feather. red = light, green = shaft, blue = rim, alpha = shape
let painted; const paint = () => (painted ||= canvasTex(512, 512, (g, w, h) => {
  const im = g.createImageData(w, h), r = rng(5), notch = Array.from({ length: 128 }, r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const long = i >= 256, x = ((i % 256) + 0.5) / 128 - 1, y = 1 - (j + 0.5) / h, ax = Math.abs(x);
    const barb = y * (long ? 64 : 46) - Math.pow(ax, 1.25) * (long ? 15 : 13), cell = notch[(Math.floor(barb / 3) % 128 + 128) % 128], cell2 = notch[(Math.floor(barb) * 7 % 128 + 128) % 128], line = Math.sin(barb * 6.283) * 0.5 + 0.5;
    const wide = long ? 0.9 * Math.pow(clamp(y * 9), 0.5) * Math.sqrt(clamp((1.0 - y) * 5.2)) ** 0.9 : 0.97 * Math.pow(clamp(y * 1.6 + 0.08), 0.6) * Math.sqrt(clamp(1 - ((Math.max(y, 0.5) - 0.5) / 0.49) ** 2)), cut = long ? cell2 * 0.03 + (cell > 0.86 ? 0.06 : 0) + line * 0.02 : cell2 * 0.05 + line * 0.035, a = clamp((wide - cut - ax) * (long ? 26 : 16) + 0.5);
    const rimX = clamp(1 - (wide - ax) / (long ? 0.26 : 0.36)), tip = ss(long ? 0.86 : 0.66, 1, y), rim = clamp(Math.max(rimX * ss(0.3, 0.75, y), tip)), shaft = clamp(1 - ax / (0.035 + 0.05 * (1 - y))) * ss(0, 0.1, y) * (1 - ss(0.88, 0.99, y)) * (long ? 1 : 0);
    const light = (long ? lerp(0.62, 1, ss(0, 0.5, y)) : lerp(0.16, 1, ss(0.2, 0.9, y))) * (long ? 0.76 + 0.24 * line : 0.84 + 0.16 * line) * (1 - (long ? 0.2 : 0.12) * cell) + (long ? (x > 0 ? 0.04 : -0.03) : 0), o = (j * w + i) * 4;
    im.data[o] = clamp(light) * 255; im.data[o + 1] = shaft * 255; im.data[o + 2] = rim * 255; im.data[o + 3] = a * 255;
  }
  g.putImageData(im, 0, 0);
}, { srgb: false, aniso: 8 }));

export const SKIN = /* glsl */`uniform vec4 uHeadQ; uniform vec3 uNeck, uHeadO; uniform float uBreath;
  vec3 qr(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
  void skin(inout vec3 p, inout vec3 n, float w){ vec3 c = p - vec3(0.0,5.4,0.6); p += normalize(c)*uBreath*exp(-dot(c,c)*0.05); vec4 q = normalize(mix(vec4(0.0,0.0,0.0,1.0), uHeadQ, w)); p = uNeck + qr(q, p - uNeck) + uHeadO*w; n = qr(q, n); }`;
const VERT = /* glsl */`attribute vec3 iP, iT, iN, iA, iB; attribute vec4 iS, iC; uniform float uTime, uRuff, uWind; varying vec2 vF; varying vec3 vA, vB; varying vec4 vI;
  ${SKIN}
  void feather(out vec3 p, out vec3 n){
    float s = iC.x, l = iS.x, w = iS.y, x = position.x, y = position.y, soft = iC.w;
    float a = iS.w + soft*(uRuff*(0.12 + 0.75*s*s) + uWind*0.12*(0.4 + sin(uTime*11.0 + s*43.0 + iP.y*0.8)));
    vec3 T = iT*cos(a) + iN*sin(a), N = iN*cos(a) - iT*sin(a), B = cross(T, N);
    float c = iS.z, f = c*l*y, along = abs(f) < 0.01 ? l*y : sin(f)/c, drop = abs(f) < 0.01 ? 0.5*f*l*y : (1.0 - cos(f))/c, cup = iC.y > 0.5 ? 0.16 : 0.34;
    p = iP + T*along - N*drop + B*x*w - N*cup*x*x*w;
    n = normalize(N*cos(f) + T*sin(f) + B*x*cup*1.2 + T*(y - 0.5)*(iC.y > 0.5 ? 0.1 : 0.42)); skin(p, n, iC.z);
    vF = position.xy; vA = iA; vB = iB; vI = vec4(s, iC.y > 0.5 ? 1.0 : iC.z*0.45, l, w);
  }`;
const FRAG = /* glsl */`varying vec2 vF; varying vec3 vA, vB; varying vec4 vI; uniform sampler2D tFeather; uniform float uTime, uGlow, uStars, uIri, uSelf, uCrystal; uniform vec3 uGlowC; vec4 fT;
  float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*45758.5453); }
  float starsIn(vec2 q, float seed, float grid){ vec2 c = q*grid, id = floor(c), f = fract(c) - 0.5; float h = h1(id + seed*77.0); if (h < 0.62) return 0.0;
    vec2 o = (vec2(h1(id + 3.1), h1(id + 7.7)) - 0.5)*0.6; float px = max(length(fwidth(c)), 1e-4), r0 = 0.03 + 0.07*pow(h1(id + 9.2), 4.0), r = max(r0, px*0.75), d = length(f - o);
    return smoothstep(r, r*0.15, d)*min(1.0, r0*r0/(r*r)*2.2)*(0.55 + 0.45*sin(uTime*(1.5 + 3.0*h) + h*60.0)); }`;
const LOOK = /* glsl */`{
    vec3 V0 = normalize(vViewPosition); float f = clamp(dot(normal, V0), 0.0, 1.0), h = f + (vI.x - 0.5)*0.2 + (vF.y - 0.6)*0.22, light = vI.y > 0.5 ? fT.r : mix(fT.r, 1.0, vI.y*0.75);
    vec3 col = mix(vA, vB, fT.b*(vI.y > 0.5 ? 0.75 : 0.5))*(0.22 + 1.02*light); col = mix(col, vB*1.15, fT.g*0.45);
    float gold = smoothstep(0.34, 0.58, h)*(1.0 - smoothstep(0.66, 0.92, h)), vio = 1.0 - smoothstep(0.12, 0.54, h);
    col += uIri*gold*light*(vec3(0.30, 0.20, 0.0)*0.55 + col*vec3(0.7, 0.30, 0.0)); col = mix(col, vec3(0.05, 0.42, 0.62)*(0.25 + 0.9*light), uIri*0.45*(1.0 - smoothstep(0.30, 0.62, h))); col = mix(col, vec3(0.34, 0.12, 0.80)*(0.25 + 0.9*light), uIri*vio*0.72);
    if (uCrystal > 0.5) { float facet = fract(vI.x*7.31), cut = step(0.0, vF.x + (vF.y - 0.5)*0.4)*0.5 + facet*0.6; col = mix(vA, vB, 0.35*fT.b)*(0.12 + 0.75*cut); col = mix(col, vec3(0.9, 0.62, 0.22), 0.75*pow(fT.b, 2.5)); roughnessFactor = 0.06 + 0.16*vI.x; metalnessFactor = 0.55; float spark = pow(clamp(dot(normal, normalize(V0 + vec3(0.35, 0.6, 0.2) + 0.7*(facet - 0.5))), 0.0, 1.0), 40.0); totalEmissiveRadiance += col*(0.05 + 0.35*pow(1.0 - f, 2.0)) + vec3(0.6, 1.0, 0.95)*spark*1.6*facet + vec3(1.0, 0.68, 0.24)*(fT.g*0.35 + pow(fT.b, 4.0)*0.3); }
    diffuseColor.rgb = col; float rimL = pow(1.0 - f, 2.5);
    totalEmissiveRadiance += col*uSelf + uGlow*(uGlowC*(0.03 + 0.7*rimL + 0.5*fT.g*fT.g + 0.10*fT.b*light) + col*0.55);
    if (uStars > 0.0) { vec2 q = vec2(vF.x*vI.w, vF.y*vI.z); float s = starsIn(q, vI.x, 2.1) + 0.6*starsIn(q + 5.3, vI.x + 0.37, 4.3); totalEmissiveRadiance += uStars*s*mix(vec3(1.0, 0.9, 0.62), vec3(0.65, 0.95, 1.0), h1(vec2(vI.x, 2.0)))*4.5*light; }
  }`;

const grid = (nx, ny) => { const g = new THREE.PlaneGeometry(2, 1, nx, ny); g.translate(0, 0.5, 0); return g; };
const SIZES = { iP: 3, iT: 3, iN: 3, iA: 3, iB: 3, iS: 4, iC: 4 };

export const birdUniforms = () => ({ uHeadQ: { value: new THREE.Vector4(0, 0, 0, 1) }, uNeck: { value: new THREE.Vector3() }, uHeadO: { value: new THREE.Vector3() }, uBreath: { value: 0 }, uTime: { value: 0 }, uRuff: { value: 0 }, uWind: { value: 0 }, uGlow: { value: 0 }, uStars: { value: 0 }, uIri: { value: 1 }, uSelf: { value: 0.07 }, uCrystal: { value: 0 }, uGlowC: { value: new THREE.Color('#7dffb0') }, tFeather: { value: paint() } });

// feathers: [{p, t, n, len, wide, bend, lift, seed, long, head, soft, a, b}]; put(i, feather) moves one of them.
export class Feathers {
  constructor(list, U, { live = false, nx = 2, ny = 4, shadow = false } = {}) {
    const g = new THREE.InstancedBufferGeometry(), base = grid(nx, ny); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.instanceCount = list.length; this.at = {};
    for (const [k, n] of Object.entries(SIZES)) { this.at[k] = new THREE.InstancedBufferAttribute(new Float32Array(list.length * n), n); if (live) this.at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, this.at[k]); }
    list.forEach((f, i) => { if (f.p) this.put(i, f); this.at.iA.setXYZ(i, f.a.r, f.a.g, f.a.b); this.at.iB.setXYZ(i, f.b.r, f.b.g, f.b.b); });
    const m = new THREE.MeshStandardMaterial({ roughness: 0.62, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', 'vec3 fP, objectNormal; feather(fP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = fP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', 'fT = texture2D(tFeather, vec2(clamp(vF.x*0.5 + 0.5, 0.01, 0.99)*0.5 + (vI.y > 0.5 ? 0.5 : 0.0), vF.y)); diffuseColor.a *= fT.a;').replace('#include <emissivemap_fragment>', LOOK);
    };
    m.customProgramCacheKey = () => 'feather'; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    if (shadow) {
      const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 fP, fN; feather(fP, fN); vec3 transformed = fP;'); };
      d.customProgramCacheKey = () => 'featherdepth'; this.mesh.customDepthMaterial = d; this.mesh.castShadow = true;
    }
  }
  put(i, f) { const A = this.at; A.iP.setXYZ(i, f.p.x, f.p.y, f.p.z); A.iT.setXYZ(i, f.t.x, f.t.y, f.t.z); A.iN.setXYZ(i, f.n.x, f.n.y, f.n.z); A.iS.setXYZW(i, f.len, f.wide, f.bend || 0, f.lift ?? 0.12); A.iC.setXYZW(i, f.seed ?? 0.5, f.long ? 1 : 0, f.head || 0, f.soft ?? 1); }
  moved() { for (const k of ['iP', 'iT', 'iN', 'iS', 'iC']) this.at[k].needsUpdate = true; }
}
