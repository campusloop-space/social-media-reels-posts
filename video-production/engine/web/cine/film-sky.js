// The sky of a film: one table of colours by hour feeds the dome, fog, hemisphere, light and grade, so they always agree.
// The dome is one shader (gradient, sun, moon, clouds, milky way, aurora) that reads a baked noise texture, because
// computed noise would cost seconds per picture on a CPU. Stars and meteors are small sprites on top of it.
import * as THREE from 'three';
import { clamp, lerp, rng, smooth } from '/lib.js';

// hour | zenith, middle, horizon, ground, glow at the light | light, power | hemi sky, hemi ground, power | cloud lit, cloud dark | fog | stars | face key, rim
const NIGHT = ['#070f30', '#10306a', '#24607f', '#0a2028', '#4f8fb8', '#b4ccff', 1.55, '#6f98f0', '#1f4a40', 0.95, '#86a6dc', '#152a58', '#164057', 1, '#ffcf98', '#7fdcf0'];
const KEYS = [
  [0, ...NIGHT], [3.8, ...NIGHT],
  [5.1, '#142a6c', '#3d5fae', '#a68fc4', '#1c2c48', '#f0a0a0', '#b9b8f4', 0.55, '#86a0f0', '#34506a', 1.15, '#e0a8c0', '#33417e', '#55659c', 0.45, '#ffd0a4', '#a9c4ff'],
  [6.2, '#2c56aa', '#8a9fdc', '#ffbf9c', '#4a4c62', '#ffcf80', '#ffb27c', 1.9, '#a4b8f4', '#6a5c58', 1.1, '#ffd0b0', '#6d6fae', '#bd879c', 0.06, '#ffdcb4', '#ffc79a'],
  [8, '#2a72d0', '#78baf2', '#f6ead6', '#7a8a80', '#ffe8b4', '#ffe4b8', 2.8, '#b2d6ff', '#7c8a5c', 1.15, '#fff6e8', '#8fa9d6', '#9cc6e4', 0, '#ffeed8', '#fff0d0'],
  [12, '#1c60c6', '#4f9eec', '#bfe6f6', '#7c9484', '#fff6dc', '#fff3dc', 3.2, '#b8dcff', '#87966a', 1.25, '#ffffff', '#93b4e0', '#8cc0e6', 0, '#fff4e4', '#fff8e8'],
  [15.5, '#2468c4', '#69aae6', '#e2e6d4', '#85896e', '#ffe6a8', '#ffe6b4', 3.1, '#b4d2fa', '#8c8658', 1.15, '#fff4dc', '#8da6d2', '#a6c4d0', 0, '#fff0d8', '#ffeec4'],
  [17.4, '#3a6cb8', '#93b2d2', '#ffcb80', '#8a6844', '#ffae48', '#ffb562', 3.0, '#bcc0ea', '#94703e', 1.0, '#ffe0a8', '#8f7fa8', '#d6965a', 0, '#ffdca8', '#ffc470'],
  [18.5, '#2a3a8c', '#8a62ac', '#ff8c5c', '#50364a', '#ffaa50', '#ff9055', 2.0, '#a08ee0', '#6c4650', 1.05, '#ffae80', '#5a4688', '#b0667c', 0.12, '#ffcf9c', '#ff9c70'],
  [19.4, '#14226a', '#3f4c9e', '#c8809c', '#1f2446', '#ff9a86', '#b0b0f4', 0.55, '#8492ee', '#354468', 1.15, '#d08cae', '#2d3270', '#5a558c', 0.55, '#ffcb9c', '#a4b4ff'],
  [20.8, ...NIGHT], [24, ...NIGHT],
].map(([h, ...v]) => [h, v.map((x) => (typeof x === 'string' ? new THREE.Color(x) : x))]);
const NAMES = ['zenith', 'middle', 'horizon', 'ground', 'glow', 'light', 'power', 'hemiSky', 'hemiGround', 'hemiPower', 'cloudLit', 'cloudDark', 'fog', 'stars', 'key', 'rim'];

const wrap = (h) => ((h % 24) + 24) % 24, dirOf = (d, dflt) => new THREE.Vector3(...(d || dflt)).normalize();

// Everything the picture needs to know about an hour. `sun`, `moon` and `light` may be directions [x, y, z]: the first two
// move the disc (and the light with it), `light` moves only the light, as a gaffer would.
export function palette({ hour = 22, tint = null, sun = null, moon = 1, light = null } = {}) {
  const h = wrap(hour), i = Math.max(1, KEYS.findIndex((k) => k[0] >= h)), [a, A] = KEYS[i - 1], [b, B] = KEYS[i], k = (h - a) / (b - a), P = { hour: h };
  NAMES.forEach((n, j) => { P[n] = A[j].isColor ? A[j].clone().lerp(B[j], k) : lerp(A[j], B[j], k); });
  const s = (h - 6) / 12 * Math.PI, m = wrap(h - 18) / 12 * Math.PI, isDay = h > 5.2 && h < 19.2, moonDir = Array.isArray(moon) || moon.isVector3 ? moon : null;
  P.day = smooth((h - 5.2) / 1.6) * smooth((19.2 - h) / 1.4);
  for (const turn of [5.2, 19.2]) P.power *= 1 - 0.8 * Math.exp(-(((h - turn) / 0.12) ** 2)); // the light dips while sun and moon change places, so a time-lapse shows no jump
  P.sunDir = dirOf(sun, [Math.cos(s), Math.sin(s), -0.62]); P.moonDir = dirOf(moonDir, [Math.cos(m), Math.max(0.1, Math.sin(m) * 0.62), -0.62]);
  P.moonK = (moonDir ? 1 : clamp(moon)) * (1 - P.day); P.sunK = clamp((P.sunDir.y + 0.06) * 12) * (isDay ? 1 : 0);
  const L = (isDay ? P.sunDir : P.moonDir).clone(); L.y = Math.max(L.y, 0.2); P.lightDir = light ? dirOf(light) : L.normalize(); P.discDir = isDay ? P.sunDir : P.moonDir;
  if (tint) { const c = new THREE.Color(tint), l = Math.max(c.r, c.g, c.b, 1e-3); c.multiplyScalar(1 / l); ['zenith', 'middle', 'horizon', 'glow', 'fog', 'hemiSky', 'cloudLit', 'cloudDark'].forEach((n) => P[n].multiply(c)); }
  return P;
}

// Tileable noise: R soft billows, G cauliflower (for heaped clouds), B fine mist, A streaks for aurora and the moon.
let noiseTex = null;
export function skyNoise(n = 512) {
  if (noiseTex) return noiseTex;
  const layer = (seed, c) => { const r = rng(seed), g = Float32Array.from({ length: c * c }, r); return (u, v) => { const x = u * c, y = v * c, i = Math.floor(x), j = Math.floor(y), s = (k) => k * k * k * (k * (k * 6 - 15) + 10), a = s(x - i), b = s(y - j), q = (p, o) => g[(o % c) * c + (p % c)]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
  const oct = [4, 8, 16, 32, 64, 128].map((c, i) => layer(i + 11, c)), puff = [6, 12, 24, 48, 96].map((c, i) => layer(i + 31, c)), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; let r = 0, g = 0, b = 0, w = 0.5;
    for (let o = 0; o < 6; o++) r += oct[o](u, v) * 0.5 ** (o + 1); for (let o = 0; o < 5; o++) { g += (1 - Math.abs(puff[o](u, v) * 2 - 1)) * w; w *= 0.52; } for (let o = 2; o < 6; o++) b += oct[o](v, u) * 0.5 ** (o - 1);
    const i = (y * n + x) * 4; d[i] = clamp((r - 0.25) * 2) * 255; d[i + 1] = clamp(g * 0.98) * 255; d[i + 2] = clamp((b - 0.2) * 1.75) * 255; d[i + 3] = (oct[4](u, 0.3) * 0.6 + oct[5](u, 0.7) * 0.4) * 255;
  }
  noiseTex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter; noiseTex.needsUpdate = true; return noiseTex;
}

const CLOUDS = `
uniform sampler2D tN; uniform float uT, uClouds; uniform vec3 uLight;
vec2 polar(vec3 d){ return vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 0.15915; }
// Turned by whole numbers: hides the grid of the noise and still closes the circle around the horizon.
float bank(vec2 q, float alt){ float top = 0.03 + (0.05 + 0.13*texture2D(tN, vec2(q.x*0.2 + 0.13, 0.37)).r) * (0.4 + 1.1*uClouds);
  float n = texture2D(tN, q).g*0.62 + texture2D(tN, vec2(q.x*3.0 + q.y*2.0, q.y*3.0 - q.x*2.0) + 0.31).g*0.27 + texture2D(tN, vec2(q.x*7.0 - q.y*4.0, q.y*7.0 + q.x*4.0) + 0.7).g*0.11; return n - mix(0.42, 1.02, clamp(alt/top, 0.0, 1.6)) - 0.22*(1.0 - smoothstep(0.0, 0.35, uClouds)); }
float veil(vec2 p){ return texture2D(tN, p).r*0.66 + texture2D(tN, p*3.1 + 0.4).b*0.34 - (0.86 - 0.42*uClouds); }
vec2 veilAt(vec3 d){ return d.xz/(max(d.y, 0.0) + 0.16)*0.16 + vec2(uT*0.0011, uT*0.0005); }
float cover(vec3 d){ vec2 q = polar(d)*5.0 + vec2(uT*0.0012, 0.0); return max(smoothstep(0.0, 0.1, bank(q, q.y/5.0)), smoothstep(0.0, 0.3, veil(veilAt(d)))*0.8*smoothstep(0.02, 0.2, d.y)); }`;
const TO_FAR = 'mat4 r = mat4(mat3(viewMatrix)); vec4 q = projectionMatrix * r * vec4(p, 1.0); gl_Position = q.xyww;'; // always behind everything, for every camera

const DOME = `
varying vec3 vDir; uniform vec3 cFog, cZen, cMid, cHor, cGnd, cGlow, cSun, cLit, cDark, uSun, uMoon; uniform float uSunK, uMoonK, uMilky, uAurora, uCracks, uDisc;
${CLOUDS}
//HOOK
vec3 milky(vec3 d){ vec3 ax = normalize(vec3(0.55, 0.42, 0.72)); float b = dot(d, ax), a = atan(dot(d, vec3(0.79, 0.0, -0.61)), d.y*1.1)*0.6; vec4 n = texture2D(tN, vec2(a, b*0.9)), m = texture2D(tN, vec2(a*2.3 + 0.2, b*2.2)); float w = exp(-b*b*(9.0 + 14.0*n.r));
  float dust = smoothstep(0.35, 0.8, m.r)*exp(-b*b*60.0); return w*(mix(vec3(0.05, 0.12, 0.24), vec3(0.26, 0.12, 0.34), n.r) + vec3(0.30, 0.20, 0.26)*pow(m.b, 3.0) + vec3(0.02, 0.18, 0.18)*n.b*n.b)*(1.0 - 0.75*dust); }
vec3 aurora(vec3 d){ vec3 s = vec3(0.0); vec2 q = polar(d); for (int i = 0; i < 3; i++) { float f = float(i), x = q.x*2.0 + f*0.37; float base = 0.030 + 0.022*f + 0.030*(texture2D(tN, vec2(x + uT*0.004, 0.2 + f*0.3)).r - 0.3), h = q.y - base;
    float ray = 0.35 + 0.9*texture2D(tN, vec2(x*3.0 + uT*0.006*(f + 1.0), 0.5)).a, k = smoothstep(0.0, 0.010, h)*exp(-max(h, 0.0)*(26.0 - 5.0*f)); s += k*ray*mix(vec3(0.10, 0.95, 0.55), vec3(0.42, 0.22, 0.95), smoothstep(0.0, 0.085, h)); } return s*0.75; }
void main(){ vec3 d = normalize(vDir); float y = max(d.y, 0.0), k = dot(d, uLight), near = max(k, 0.0);
  vec3 c = mix(mix(cHor, cMid, smoothstep(0.0, 0.26, y)), cZen, smoothstep(0.16, 0.85, y));
  c += cGlow*(pow(near, 5.0)*0.28*exp(-y*3.2) + pow(near, 26.0)*0.14);
  if (uMilky > 0.0) c += milky(d)*uMilky*smoothstep(0.0, 0.3, d.y);
  if (uAurora > 0.0) c += aurora(d)*uAurora;
  if (uDisc > 0.0 && uSunK > 0.0) { float a = dot(d, uSun); c += cSun*uSunK*(smoothstep(0.99925, 0.99955, a)*7.0 + pow(max(a, 0.0), 420.0)*0.9); }
  if (uDisc > 0.0 && uMoonK > 0.0) { float a = dot(d, uMoon); c += vec3(0.55, 0.72, 1.0)*uMoonK*(pow(max(a, 0.0), 900.0)*0.34 + pow(max(a, 0.0), 60.0)*0.07);
    if (a > 0.9988) { vec3 r = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), u = cross(r, uMoon); vec2 m = vec2(dot(d, r), dot(d, u))/0.0436; float e = 1.0 - smoothstep(0.95, 1.0, length(m)), sea = texture2D(tN, m*0.085 + 0.2).r, spot = texture2D(tN, m*0.2 + 0.6).b;
      vec3 face = mix(vec3(1.0, 0.98, 0.90), vec3(0.62, 0.72, 0.88), smoothstep(0.42, 0.72, sea))*(0.82 + 0.3*spot)*(1.0 - 0.22*dot(m, m)); c = mix(c, face*1.9, e*uMoonK); } }
  if (uClouds > 0.0 && d.y > -0.02) { vec3 edge = cGlow*0.4 + cLit*0.8;
    if (d.y > 0.015) { vec2 p = veilAt(d), l = normalize(uLight.xz + 1e-4)*0.03; float v = veil(p), t = smoothstep(0.0, 0.34, v)*smoothstep(0.015, 0.20, d.y), s = clamp(0.55 + (v - veil(p + l))*3.4, 0.0, 1.0); c = mix(c, mix(cDark, cLit, s) + edge*pow(near, 9.0)*(1.0 - t)*1.1, t*0.72); }
    vec2 q = polar(d), l = polar(uLight) - q; l.x -= floor(l.x + 0.5); vec2 w = q*5.0 + vec2(uT*0.0012, 0.0); float b = bank(w, q.y);
    if (b > 0.0) { l = normalize(l + vec2(0.0, 0.02)); float s = clamp(0.42 + (b - bank(w + l*0.045, q.y + l.y*0.009))*2.6 + (b - bank(w + l*0.013, q.y + l.y*0.0026))*1.6, 0.0, 1.0), t = smoothstep(0.0, 0.075, b), rim = (1.0 - smoothstep(0.02, 0.17, b))*(0.18 + 1.5*pow(near, 6.0));
      vec3 cl = mix(cDark, cLit, s) + edge*rim; cl = mix(cl, cHor, 0.62*exp(-max(q.y, 0.0)*46.0)); c = mix(c, cl, t*0.96); } }
  c = mix(c, mix(cFog + cGlow*0.42*pow(near, 5.0), cGnd, smoothstep(-0.05, -0.4, d.y)), smoothstep(0.05, -0.012, d.y)); c = skyHook(c, d, uT, uCracks); gl_FragColor = vec4(c, 1.0); }`;
const NO_HOOK = 'vec3 skyHook(vec3 c, vec3 d, float t, float k){ return c; }';

const STARS_V = `attribute vec4 a; varying vec4 vC; uniform float uH, uStars; ${CLOUDS}
void main(){ vec3 p = position; ${TO_FAR} float tw = 0.72 + 0.28*sin(uT*(1.3 + a.y*3.1) + a.y*40.0)*sin(uT*0.7 + a.z*30.0), m = a.x; float vis = uStars*smoothstep(0.0, 0.22, p.y)*(1.0 - cover(p));
  vC = vec4(mix(vec3(0.72, 0.85, 1.0), vec3(1.0, 0.82, 0.62), step(0.8, a.z))*(0.35 + 2.4*m*m)*tw*vis, m); gl_PointSize = max(1.6, uH*(0.0019 + 0.0105*m*m*m)); if (vis < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const STARS_F = 'varying vec4 vC; void main(){ vec2 p = gl_PointCoord*2.0 - 1.0; float r = dot(p, p), g = exp(-r*5.5) + step(0.62, vC.w)*(exp(-abs(p.x)*26.0 - abs(p.y)*3.0) + exp(-abs(p.y)*26.0 - abs(p.x)*3.0))*0.5; gl_FragColor = vec4(vC.rgb*g*(1.0 - smoothstep(0.7, 1.0, r)), 1.0); }';
// One slot shows a new meteor every few seconds; its place is a hash of the slot and of the round, so any moment can be drawn alone.
const METEOR_V = `attribute vec3 a; varying vec2 vU; varying vec3 vC; uniform float uT, uMeteors; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
void main(){ float per = 2.2 + a.y*3.6, s = uT/per + a.z, n = floor(s), age = fract(s)*per; vec2 id = vec2(a.x, n); float life = 0.55 + 0.6*h(id + 3.1), k = age/life, on = step(h(id + 7.7), uMeteors)*step(k, 1.0);
  float az = 6.2832*h(id), al = 0.16 + 0.95*h(id + 1.3); vec3 o = vec3(sin(az)*cos(al), sin(al), -cos(az)*cos(al)), side = normalize(cross(vec3(0.0, 1.0, 0.0), o)), up = cross(o, side); vec3 dir = normalize(side*(0.72 + 0.3*h(id + 5.0)) - up*0.75);
  float go = 0.10 + 0.34*k*(0.6 + 0.8*h(id + 9.0)), len = 0.16*sin(3.1416*min(k*1.1, 1.0))*(0.5 + h(id + 2.0)); vec3 p = normalize(o + dir*(go - (1.0 - uv.x)*len) + cross(o, dir)*(uv.y - 0.5)*0.014*(0.5 + h(id + 4.0)));
  vU = uv; vC = on*sin(3.1416*k)*mix(vec3(0.55, 0.95, 1.0), vec3(1.0, 0.80, 0.55), step(0.6, h(id + 6.0))); ${TO_FAR} if (on < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const METEOR_F = 'varying vec2 vU; varying vec3 vC; void main(){ float y = min(abs(vU.y - 0.5)*2.0, 1.0), x = clamp(vU.x, 0.0, 1.0)/0.9, w = exp(-y*y*(16.0 + 60.0*max(1.0 - x, 0.0))); float head = exp(-pow((1.0 - x)*22.0, 2.0) - y*y*9.0); gl_FragColor = vec4(vC*(pow(min(x, 1.0), 2.6)*w*step(x, 1.0)*1.4 + head*3.2)*(1.0 - smoothstep(0.8, 1.0, y)), 1.0); }';

const flat = (o) => Object.assign(o, { frustumCulled: false, castShadow: false, receiveShadow: false });
const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };

export class Sky {
  constructor(scene, renderer, height) {
    this.renderer = renderer; const col = () => ({ value: new THREE.Color() }), vec = () => ({ value: new THREE.Vector3(0, 1, 0) }), num = (v = 0) => ({ value: v });
    this.u = { tN: { value: skyNoise() }, uT: num(), uClouds: num(0.45), uLight: vec(), uSun: vec(), uMoon: vec(), uSunK: num(), uMoonK: num(), uMilky: num(), uAurora: num(), uCracks: num(), uDisc: num(1), uStars: num(), uMeteors: num(), uH: num(height), cZen: col(), cMid: col(), cHor: col(), cFog: col(), cGnd: col(), cGlow: col(), cSun: col(), cLit: col(), cDark: col() };
    const vertexShader = `varying vec3 vDir; void main(){ vec3 p = position; vDir = p; ${TO_FAR} }`, fragmentShader = DOME.replace('//HOOK', NO_HOOK);
    this.dome = flat(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader, fragmentShader, side: THREE.DoubleSide, depthWrite: false, fog: false }))); this.dome.renderOrder = 999; // last of the solid things: hidden sky costs nothing
    // F.skyDome.hook(glsl, uniforms): glsl defines vec3 skyHook(vec3 colour, vec3 direction, float t, float k); k is F.sky({cracks: k})
    this.dome.hook = (glsl, uniforms = {}) => { const m = this.dome.material; Object.assign(m.uniforms, uniforms); m.fragmentShader = DOME.replace('//HOOK', glsl); m.needsUpdate = true; };
    const r = rng(77), N = 2600, pos = new Float32Array(N * 3), a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const y = 0.02 + r() * 0.98, f = r() * 6.2832, s = Math.sqrt(1 - y * y); pos.set([Math.sin(f) * s, y, Math.cos(f) * s], i * 3); a.set([r() ** 5, r(), r(), 0], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4));
    this.stars = flat(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: STARS_V, fragmentShader: STARS_F, ...additive })));
    const mg = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), slots = 240; mg.index = q.index; mg.attributes.position = q.attributes.position; mg.attributes.uv = q.attributes.uv; mg.instanceCount = slots; mg.setAttribute('a', new THREE.InstancedBufferAttribute(Float32Array.from({ length: slots * 3 }, (_, i) => (i % 3 ? r() : i / 3)), 3));
    this.meteors = flat(new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: METEOR_V, fragmentShader: METEOR_F, side: THREE.DoubleSide, ...additive })));
    this.stars.renderOrder = this.meteors.renderOrder = -999; this.root = new THREE.Group(); this.root.add(this.dome, this.stars, this.meteors); scene.add(this.root); this.envs = new Map();
  }
  paint(P, { clouds = 0.45, stars = 1, milky = 0.7, aurora = 0, meteors = 0, cracks = 0, disc = 1 }, t) {
    const u = this.u, dark = P.stars; u.uT.value = t; u.uClouds.value = clouds; u.uDisc.value = disc; u.uLight.value.copy(P.discDir); u.uSun.value.copy(P.sunDir); u.uMoon.value.copy(P.moonDir); u.uSunK.value = P.sunK; u.uMoonK.value = P.moonK;
    u.uStars.value = stars * dark; u.uMilky.value = stars * milky * dark ** 2; u.uAurora.value = aurora * Math.max(0.25, dark); u.uMeteors.value = meteors; u.uCracks.value = cracks; this.stars.visible = u.uStars.value > 0.01; this.meteors.visible = meteors > 0;
    [['cZen', 'zenith'], ['cMid', 'middle'], ['cHor', 'horizon'], ['cGnd', 'ground'], ['cFog', 'fog'], ['cGlow', 'glow'], ['cSun', 'light'], ['cLit', 'cloudLit'], ['cDark', 'cloudDark']].forEach(([a, b]) => u[a].value.copy(P[b]));
  }
  // Reflections and ambient light come from the painted sky itself. One small light map per half hour, made when first needed.
  environment(hour) {
    const key = Math.round(wrap(hour) * 2) / 2; if (this.envs.has(key)) return this.envs.get(key);
    const dome = this.dome.clone(), s = new THREE.Scene(), gen = new THREE.PMREMGenerator(this.renderer); dome.scale.setScalar(5); s.add(dome); this.paint(palette({ hour: key }), { disc: 0, stars: 0 }, 0);
    const old = this.renderer.getRenderTarget(), tex = gen.fromScene(s, 0.02, 0.1, 20).texture; this.renderer.setRenderTarget(old); this.envs.set(key, tex); return tex;
  }
}
