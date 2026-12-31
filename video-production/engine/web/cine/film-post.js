// From scene to picture. Only two passes touch every pixel (the scene and the last one), because pixels are what a CPU pays for:
// scene + depth -> quarter size: depth, marched mist and shafts, clean-up -> half size: picture with mist and focus -> bokeh, glow -> last: all of it and the grade.
import * as THREE from 'three';
import { clamp, lerp } from '/lib.js';
import { skyNoise } from './film-sky.js';

const HEAD = 'varying vec2 vUv; uniform float uNear, uFar; float deep(float d){ return uNear*uFar/(uFar - d*(uFar - uNear)); }';
// Mist at full size: four quarter-size depths come in one read; the smooth value is right inside a surface, the nearest in depth at an edge.
const MIST = `uniform sampler2D tMist, tNear; uniform vec2 uQ; vec4 mist(vec2 uv, float z){ vec2 p = uv*uQ - 0.5, b = floor(p), f = p - b; ivec2 i = ivec2(clamp(b, vec2(0.0), uQ - 1.0)); vec4 e = abs(texelFetch(tNear, i, 0) - z)/z; if (max(max(e.x, e.y), max(e.z, e.w)) < 0.07) return texture2D(tMist, uv);
  vec4 w = vec4((1.0 - f.x)*(1.0 - f.y), f.x*(1.0 - f.y), (1.0 - f.x)*f.y, f.x*f.y) / (0.002 + e*e); float m = max(max(w.x, w.y), max(w.z, w.w)); ivec2 o = m == w.x ? ivec2(0) : m == w.y ? ivec2(1, 0) : m == w.z ? ivec2(0, 1) : ivec2(1); return texelFetch(tMist, min(i + o, ivec2(uQ) - 1), 0); }`;

const DEPTH = 'uniform sampler2D tZ; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(tZ, 0) - 1; float a = texelFetch(tZ, min(p*4 + 1, top), 0).r, b = texelFetch(tZ, min(p*4 + ivec2(3, 2), top), 0).r; gl_FragColor = vec4(deep(((p.x + p.y) & 1) == 0 ? min(a, b) : max(a, b))); }';

const MARCH = `#include <packing>
  uniform sampler2D tQz, tN, tS; uniform mat4 uCam, uS; uniform vec2 uTan; uniform vec3 uL, uDisc, cSun, cFog, cGlow, uSunAt; uniform vec4 uFog; uniform vec3 uE1, uE2; uniform float uT, uGaps; uniform vec4 uLamp[4]; uniform vec3 cLamp[4];
  float lit(vec3 p){ vec4 s = uS*vec4(p, 1.0); if (min(s.x, s.y) < 0.0 || max(s.x, s.y) > 1.0) return 0.3; vec2 e = min(s.xy, 1.0 - s.xy); return mix(0.3, step(s.z - 0.0004, unpackRGBAToDepth(texture2D(tS, s.xy))), smoothstep(0.0, 0.3, min(e.x, e.y))); }
  // Beams, as through gaps in leaves: the pattern follows the angle around the light, so a line of sight stays inside one beam and beams fan out from the disc.
  float gaps(vec2 fan, float way){ float a = texture2D(tN, vec2(fan.x*3.0 + 0.1, way*0.009 + uT*0.0016)).r*0.7 + texture2D(tN, vec2(fan.x*7.0 + 0.6, way*0.014 - uT*0.0021)).r*0.3; return mix(1.0, 2.7*smoothstep(0.44, 0.70, a), uGaps*fan.y); }
  void main(){ float z = texelFetch(tQz, ivec2(gl_FragCoord.xy), 0).r, far = min(z, 38.0), j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 v = vec3((vUv*2.0 - 1.0)*uTan, -1.0), d = mat3(uCam)*v, o = uCam[3].xyz; float len = length(v); vec3 n = d/len;
    vec2 off = vec2(dot(n, uE1), dot(n, uE2)), fan = vec2(atan(off.x, off.y)*0.15915, smoothstep(0.06, 0.55, length(off))); float T = 1.0, last = 0.15; vec3 s = vec3(0.0); float ph = dot(n, uL), beam = uFog.z*(0.15 + 0.75*pow(max(ph, 0.0), 3.0) + 0.7*pow(max(ph, 0.0), 20.0))*mix(1.0, 0.25, smoothstep(10.0, 42.0, z));
    for (int i = 0; i < 14; i++) { float a = (float(i) + j)/14.0, t = 0.15 + (far - 0.15)*pow(a, 1.5), dt = (t - last)*len; last = t; vec3 p = o + d*t;
      float h = exp(-max(p.y, 0.0)/uFog.y), m = texture2D(tN, p.xz*0.021 + vec2(uT*0.006, p.y*0.03 - uT*0.002)).r*0.65 + texture2D(tN, p.xz*0.063 - vec2(uT*0.009, p.y*0.05)).b*0.35, r = uFog.x*h*(0.15 + 1.7*smoothstep(0.25, 0.8, m)), k = exp(-r*dt);
      s += T*((1.0 - k)*cFog + (1.0 - exp(-(r*0.6 + uFog.w*(0.35 + 1.3*m))*dt))*beam*(uFog.z > 0.0 ? lit(p)*gaps(fan, t) : 0.0)*cSun); T *= k; }
    for (int i = 0; i < 4; i++) { if (uLamp[i].w <= 0.0) continue; vec3 q = o - uLamp[i].xyz; float b = dot(n, q), c = 1.0/sqrt(max(dot(q, q) - b*b, 0.004)); s += cLamp[i]*c*(atan((far*len + b)*c) - atan(b*c))*uLamp[i].w; }
    // Shafts that the shadow map cannot know (far crowns, mountains): walk over the picture to the disc and count open sky.
    float g = uFog.z*pow(max(dot(n, uDisc), 0.0), 7.0); if (uSunAt.z > 0.0 && g > 0.01) { float open = 0.0; vec2 w = (uSunAt.xy - vUv)/10.0; for (int i = 0; i < 10; i++) { vec2 u = vUv + w*(float(i) + j); open += step(uFar*0.9, texture2D(tQz, clamp(u, 0.002, 0.998)).r)*(1.0 - float(i)*0.05); } s += cGlow*g*open*0.034; }
    gl_FragColor = vec4(s, T); }`;

const CLEAN = `uniform sampler2D tQz, tRaw; layout(location = 1) out vec4 near4; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(tQz, 0) - 1; float z = texelFetch(tQz, p, 0).r, w = 0.0; vec4 s = vec4(0.0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { ivec2 q = clamp(p + ivec2(x, y), ivec2(0), top); float k = 1.0/(1.0 + 30.0*abs(texelFetch(tQz, q, 0).r - z)/z); s += texelFetch(tRaw, q, 0)*k; w += k; }
  gl_FragColor = s/w; near4 = vec4(z, texelFetch(tQz, min(p + ivec2(1, 0), top), 0).r, texelFetch(tQz, min(p + ivec2(0, 1), top), 0).r, texelFetch(tQz, min(p + 1, top), 0).r); }`;

// A thin plane seen from its edge can hand a shader numbers from outside the plane; one bad number (NaN) there would grow into a white spot with a black core.
// So every read of the scene is checked, and a bad pixel takes the colour of its good neighbours.
const SAFE = `bool bad(vec3 c){ return !(min(c.r, min(c.g, c.b)) > -1e3 && max(c.r, max(c.g, c.b)) < 6e4); }
  vec3 seen(sampler2D s, vec2 uv){ vec3 c = texture2D(s, uv).rgb; if (!bad(c)) return max(c, 0.0); vec2 e = 1.0/vec2(textureSize(s, 0)); vec3 sum = vec3(0.0); float n = 0.0; for (int r = 2; r < 7 && n < 1.0; r += 2) for (int i = 0; i < 8; i++) { float a = float(i)*0.7854; vec3 q = texture2D(s, uv + vec2(cos(a), sin(a))*e*float(r)).rgb; if (!bad(q)) { sum += max(q, 0.0); n += 1.0; } } return sum/max(n, 1.0); }`;

const HALF = `uniform sampler2D tC, tZ; uniform vec2 uFocus; ${MIST} ${SAFE} void main(){ float z = deep(texelFetch(tZ, min(ivec2(gl_FragCoord.xy)*2, textureSize(tZ, 0) - 1), 0).r); vec4 m = mist(vUv, z); gl_FragColor = vec4(min(seen(tC, vUv), 40.0)*m.a + m.rgb, clamp((z - uFocus.x)/z*uFocus.y, -1.0, 1.0)); }`;
// Bokeh: a neighbour spreads over this pixel only as far as its own blur reaches, so sharp things do not bleed into the soft ground behind them.
const BOKEH = `uniform sampler2D tH; uniform vec2 uH2; uniform float uR; void main(){ vec4 c = texture2D(tH, vUv); float turn = 6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), w = 0.35, near = 0.0; vec3 s = c.rgb*w;
  for (int i = 0; i < 16; i++) { float f = float(i) + 0.5, a = f*2.39996 + turn, r = sqrt(f/16.0)*uR; vec4 q = texture2D(tH, vUv + vec2(cos(a), sin(a))*r*uH2); float own = q.a > 0.0 ? min(q.a, abs(c.a) + 0.02) : -q.a, k = clamp(own*uR - r + 1.0, 0.0, 1.0); s += q.rgb*k; w += k; if (q.a < 0.0) near += k/16.0*-q.a; }
  gl_FragColor = vec4(s/w, clamp(max(abs(c.a), near*2.0)*uR*0.7 - 0.25, 0.0, 1.0)); }`;
const BRIGHT = 'uniform sampler2D tH; uniform vec2 uH2; uniform float uCut; vec3 b(vec2 o){ vec3 c = min(texture2D(tH, vUv + o*uH2).rgb, 14.0); float m = max(c.r, max(c.g, c.b)), k = max(m - uCut, 0.0); return c*(k*k/(k + 0.35))/max(m, 1e-3)/(1.0 + 0.10*m); } void main(){ gl_FragColor = vec4((b(vec2(-1.0)) + b(vec2(1.0, -1.0)) + b(vec2(-1.0, 1.0)) + b(vec2(1.0)))*0.25, 1.0); }';
const DOWN = 'uniform sampler2D tI; uniform vec2 uI; void main(){ vec3 c = texture2D(tI, vUv).rgb*4.0; for (int i = 0; i < 4; i++) c += texture2D(tI, vUv + (vec2(i & 1, i >> 1)*2.0 - 1.0)*uI).rgb; gl_FragColor = vec4(c/8.0, 1.0); }';
const UP = 'uniform sampler2D tI; uniform vec2 uI; uniform float uK; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1)*2.0 - 1.0; c += texture2D(tI, vUv + o*uI*0.75).rgb*2.0 + texture2D(tI, vUv + vec2(o.x + o.y, o.y - o.x)*uI).rgb; } gl_FragColor = vec4(c/12.0*uK, 1.0); }';
const LONG = 'uniform sampler2D tI; uniform vec2 uI; uniform float uK; void main(){ vec3 c = vec3(0.0); for (int i = -6; i < 7; i++) c += texture2D(tI, vUv + vec2(float(i)*uK, float((i & 1)*2 - 1)*1.4)*uI).rgb*exp(-float(i*i)*0.07); gl_FragColor = vec4(c*c/(c + 1.2)/6.6, 1.0); }';

const LAST = `uniform sampler2D tC, tZ, tB, tD, tL; uniform float exposure, sat, mono, flash, dark, vig, ab, grain, time, uBloom, uDof, uStreak; uniform vec3 tint, cLow, cHigh; ${MIST} ${SAFE}
  vec3 film(vec3 x){ vec3 toe = 0.22*pow(x/0.22, vec3(1.16)), top = 1.0 - 0.585*exp(-1.709*(x - 0.415)), w = smoothstep(0.0, 0.22, x); return mix(mix(toe, x, w), top, step(0.415, x)); } // straight middle, soft shoulder: painted colours stay clean
  void main(){ vec2 d = vUv - 0.5; vec3 c = seen(tC, vUv); if (ab > 0.0) { c.r = seen(tC, vUv - d*ab).r; c.b = seen(tC, vUv + d*ab).b; }
    vec4 m = mist(vUv, deep(texelFetch(tZ, ivec2(gl_FragCoord.xy), 0).r)); c = c*m.a + m.rgb; if (uDof > 0.0) { vec2 e = 0.75/uQ/2.0; vec4 f = (texture2D(tD, vUv + e) + texture2D(tD, vUv - e) + texture2D(tD, vUv + vec2(e.x, -e.y)) + texture2D(tD, vUv + vec2(-e.x, e.y)))*0.25; c = mix(c, f.rgb, f.a); }
    c += texture2D(tB, vUv).rgb*uBloom; if (uStreak > 0.0) c += texture2D(tL, vUv).rgb*vec3(0.55, 0.85, 1.25)*uStreak;
    c = film(c*exposure*tint*1.2); c = pow(c, vec3(0.4545)); float l = dot(c, vec3(0.299, 0.587, 0.114)), hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b));
    c = mix(vec3(l), c, sat*(1.0 + 0.22*(1.0 - (hi - lo)))); c = mix(c, vec3(l)*vec3(0.88, 0.94, 1.10), mono);
    c += cLow*(1.0 - l)*(1.0 - l)*(1.0 - l) + cHigh*l*l*(1.0 - l); c = mix(c, c*c*(3.0 - 2.0*c), 0.34);
    float v = smoothstep(0.08, 0.62, dot(d*vec2(1.15, 0.92), d*vec2(1.15, 0.92))*1.5); c = mix(c, c*c*0.55 + cLow*0.5, vig*v);
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + time*37.7)*43758.5453) - 0.5)*grain; c = mix(c, vec3(0.96, 0.98, 1.0), flash); gl_FragColor = vec4(c*(1.0 - dark), 1.0); }`;

export class FilmPost {
  constructor(renderer, scene, camera, w, h, samples, film) {
    Object.assign(this, { renderer, scene, camera, film }); const F16 = THREE.HalfFloatType, rt = (x, y, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.ceil(x)), Math.max(1, Math.ceil(y)), { type: F16, depthBuffer: false, ...o }), exact = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.FloatType };
    this.main = rt(w, h, { samples, depthBuffer: true }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.qz = rt(w / 4, h / 4, { ...exact, format: THREE.RedFormat }); this.raw = rt(w / 4, h / 4); this.mist = rt(w / 4, h / 4, { count: 2 }); Object.assign(this.mist.textures[1], exact); this.half = rt(w / 2, h / 2); this.bokeh = rt(w / 2, h / 2);
    this.glow = [4, 8, 16, 32, 64, 128].map((k) => rt(w / k, h / k)); this.long = [rt(w / 8, h / 8), rt(w / 8, h / 8)];
    const N = (v = 0) => ({ value: v }), v2 = (t) => N(new THREE.Vector2(1 / t.width, 1 / t.height)), v3 = () => N(new THREE.Vector3()), tex = (t) => N(t.texture), z = { uNear: N(camera.near), uFar: N(camera.far) }, depth = N(this.main.depthTexture), q = { tMist: N(this.mist.textures[0]), tNear: N(this.mist.textures[1]), uQ: N(new THREE.Vector2(this.qz.width, this.qz.height)) }; this.z = z;
    const pass = (fragment, uniforms, extra = {}) => new THREE.ShaderMaterial({ uniforms: { ...z, ...uniforms }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: HEAD + '\n' + fragment, depthTest: false, depthWrite: false, fog: false, ...extra });
    this.p = {
      depth: pass(DEPTH, { tZ: depth }), march: pass(MARCH, { tQz: tex(this.qz), tN: N(skyNoise()), tS: N(null), uCam: N(new THREE.Matrix4()), uS: N(new THREE.Matrix4()), uTan: N(new THREE.Vector2()), uL: v3(), uDisc: v3(), cSun: v3(), cFog: v3(), cGlow: v3(), uSunAt: v3(), uFog: N(new THREE.Vector4()), uT: N(), uGaps: N(), uE1: v3(), uE2: v3(), uLamp: N([0, 1, 2, 3].map(() => new THREE.Vector4())), cLamp: N([0, 1, 2, 3].map(() => new THREE.Color())) }),
      clean: pass(CLEAN, { tQz: tex(this.qz), tRaw: tex(this.raw) }), half: pass(HALF, { tC: tex(this.main), tZ: depth, uFocus: N(new THREE.Vector2()), ...q }), bokeh: pass(BOKEH, { tH: tex(this.half), uH2: v2(this.half), uR: N(h / 1920 * 9) }), bright: pass(BRIGHT, { tH: tex(this.half), uH2: v2(this.half), uCut: N(0.85) }),
      down: pass(DOWN, { tI: N(null), uI: v2(this.half) }), up: pass(UP, { tI: N(null), uI: v2(this.half), uK: N(1) }, { blending: THREE.AdditiveBlending, transparent: true }), long: pass(LONG, { tI: N(null), uI: v2(this.long[0]), uK: N(1) }),
      last: pass(LAST, { tC: tex(this.main), tZ: depth, tB: tex(this.glow[0]), tD: tex(this.bokeh), tL: tex(this.long[1]), ...q, ...Object.fromEntries(['exposure', 'sat', 'mono', 'flash', 'dark', 'vig', 'ab', 'grain', 'time', 'uBloom', 'uDof', 'uStreak'].map((n) => [n, N()])), tint: N(new THREE.Color()), cLow: v3(), cHigh: v3() }),
    };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.sheet = new THREE.Mesh(g, this.p.depth); this.sheet.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.sheet); this.eye = new THREE.Camera();
  }
  run(material, target, clear = true) { const r = this.renderer; this.sheet.material = material; r.setRenderTarget(target); const old = r.autoClear; r.autoClear = false; if (clear && target === null) r.clear(); r.render(this.stage, this.eye); r.autoClear = old; }
  air(t) {
    const { P, fog, lights } = this.film, u = this.p.march.uniforms, c = this.camera, s = lights.sun, tan = Math.tan(c.fov * Math.PI / 360), a = new THREE.Vector3().copy(P.discDir).multiplyScalar(100).add(c.position), ahead = P.discDir.dot(c.getWorldDirection(new THREE.Vector3())) > 0.15; a.project(c);
    u.tS.value = s.shadow.map?.texture ?? null; u.uS.value.copy(s.shadow.matrix); u.uCam.value.copy(c.matrixWorld); u.uTan.value.set(tan * c.aspect, tan); u.uL.value.copy(P.lightDir); u.uDisc.value.copy(P.discDir); u.uT.value = t; u.uGaps.value = fog.gaps; u.uE1.value.set(0, 1, 0).cross(P.lightDir).normalize(); u.uE2.value.crossVectors(P.lightDir, u.uE1.value); u.uSunAt.value.set(a.x * 0.5 + 0.5, a.y * 0.5 + 0.5, ahead ? 1 : 0);
    const set = (n, col, k) => u[n].value.set(col.r * k, col.g * k, col.b * k); set('cSun', P.light, Math.min(P.power, 1.7) * (P.power > 2 ? 0.85 : 1)); set('cFog', this.scene.fog?.color ?? P.fog, 1.25); set('cGlow', P.glow, lerp(1, 0.4, clamp(P.discDir.y * 1.6) * P.day)); u.uFog.value.set(fog.density * 1.7, Math.max(0.05, fog.height), fog.rays, 0.003 + fog.density * 0.2);
    lights.lamps.forEach((l, i) => { u.uLamp.value[i].set(...l.position, l.intensity > 0 ? 0.0032 + fog.density * 0.09 : 0); u.cLamp.value[i].copy(l.color).multiplyScalar(l.intensity); });
    this.run(this.p.depth, this.qz); this.run(this.p.march, this.raw); this.run(this.p.clean, this.mist);
  }
  bloom(G) {
    const { bright, down, up, long, last } = this.p, g = this.glow, from = (m, t) => { m.uniforms.tI.value = t.texture; m.uniforms.uI.value.set(1 / t.width, 1 / t.height); }; bright.uniforms.uCut.value = 0.85 / (G.exposure ?? 1); this.run(bright, g[0]); for (let i = 1; i < g.length; i++) { from(down, g[i - 1]); this.run(down, g[i]); }
    last.uniforms.uStreak.value = G.streak ?? 0; if (G.streak > 0) { from(long, g[1]); long.uniforms.uK.value = 1.6; this.run(long, this.long[0]); from(long, this.long[0]); long.uniforms.uK.value = 6; this.run(long, this.long[1]); }
    for (let i = g.length - 1; i > 0; i--) { from(up, g[i]); up.uniforms.uK.value = 1.15; this.run(up, g[i - 1], false); }
  }
  render(t, G = {}) {
    const { P, focusAt } = this.film, u = this.p.last.uniforms, r = this.renderer, dof = G.dof ?? 0.35, bloom = G.bloom ?? 0.6; this.z.uNear.value = this.camera.near; this.z.uFar.value = this.camera.far;
    r.setRenderTarget(this.main); r.render(this.scene, this.camera); this.air(t); this.p.half.uniforms.uFocus.value.set(focusAt(), dof * 1.7 / Math.max(0.6, focusAt()) * 0.364 / Math.tan(this.camera.fov * Math.PI / 360) * 1.6); this.run(this.p.half, this.half); if (dof > 0) this.run(this.p.bokeh, this.bokeh); if (bloom > 0 || G.streak > 0) this.bloom(G);
    const low = P.fog, high = P.light; u.cLow.value.set(0.004 + low.r * 0.06, 0.008 + low.g * 0.06, 0.018 + low.b * 0.06); u.cHigh.value.set(0.10, 0.045, -0.03).multiplyScalar(0.5 + 0.7 * high.r); // shadows take the colour of the air, lights turn warm
    
    Object.entries({ exposure: G.exposure ?? 1, sat: G.sat ?? 1.05, mono: G.mono ?? 0, flash: G.flash ?? 0, dark: G.dark ?? 0, vig: G.vig ?? 0.42, ab: G.ab ?? 0, grain: G.grain ?? 0.016, time: t % 7, uBloom: bloom * 0.16, uDof: dof }).forEach(([k, v]) => { u[k].value = v; }); u.tint.value.set(G.tint ?? '#ffffff'); this.run(this.p.last, null);
  }
}
