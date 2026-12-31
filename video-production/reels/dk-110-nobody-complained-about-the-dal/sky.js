// The broken sky of episode 10 and the golden face behind it. Episodes 11 and 12 use it too.
//
//   const king = F.own(await chronos(F));                     // once; it takes over the painting of the sky (F.skyDome.hook)
//   king.at(t, { crack, zip, gold, face, look, say, blink, mood, eyes });   // in EVERY shot AFTER F.cam(), also when only the plain sky is wanted: king.at(t)
//     crack 0..1   how far the net of cracks has run over the sky (1: from horizon to horizon)      silver 0..1.5  the light that comes out of it
//     zip   0..1   the cracks close from their ends to the middle, each with a spark at its head
//     gold  0..1   the highest crack opens: 0.05 a line of gold, 0.3 an eye looks through it, 1 it is as wide as the sky
//     face  0..1   the golden face behind that crack (0: only light). It speaks with say: F.saying('chronos', t)
//     look  [x, y] where the eyes go (radians, x to the right of the picture)    blink 0..1    mood: a face of people.js, curious by itself
//     net   V      another direction for the middle of the cracks, only for one picture
//     eyes  0..1   the light in the eyes; near: 1 the face, 1.4 nearer; up, side: move the face behind its crack (side 0.139 with near 1.5: one eye fills a crack of gold 0.25)
//   king.C, king.G   the directions of the middle of the net and of the golden crack, seen from the court of the campus, over its gate (+z)
//   threads(F, n)    thin threads of colour that rise from heads into the crack:  at(t, heads, { k, to, colors })
//   laughBirds(F, n) a laugh that goes up like birds:                             at(age, from, { k })
// Everything is a pure function of its arguments.
import * as THREE from 'three';
import { V, rng, lerp, clamp, ss } from '/lib.js';
import { person } from '/cine/people.js';
import { Wardrobe } from '/cine/people-wear.js';
import { LOOKS } from '/cine/people-looks.js';

const UP = V(0, 1, 0), frameOf = (dir) => { const d = dir.clone().normalize(), x = d.clone().cross(UP).normalize(), y = x.clone().cross(d).normalize(); return { d, x, y }; };
export const NET = V(0.0, 0.62, 1).normalize(), CROWN = V(0.0, 1.30, 1).normalize();

// ---------------------------------------------------------------- the golden crack: distance to its edge, below 0 inside. d: a direction
const SLIT = /* glsl */`uniform vec3 gC, gX, gY; uniform float uSlit;
float hh(float n){ return fract(sin(n*12.9898)*43758.5453); }
float lnn(float y, float q){ float i = floor(y), f = y - i; return mix(hh(i*1.37 + q*7.1), hh((i + 1.0)*1.37 + q*7.1), f) - 0.5; }
vec2 slitAt(vec3 d){ float z = max(dot(d, gC), 0.02); return vec2(dot(d, gX), dot(d, gY))/z; }
float slitEdge(vec3 d){ if (dot(d, gC) < 0.15 || uSlit <= 0.0) return 9.0; vec2 q = slitAt(d); float L = mix(0.20, 0.98, smoothstep(0.0, 0.75, uSlit)), y = q.y/L, mid = lnn(q.y*3.1, 40.0)*0.10*(1.0 - 0.6*uSlit); if (abs(y) > 1.0) { float tip = lnn(sign(y)*L*3.1, 40.0)*0.10*(1.0 - 0.6*uSlit); return length(vec2(q.x - tip, (abs(y) - 1.0)*L)); }
  float W = (0.006 + 0.62*pow(uSlit, 1.25))*pow(1.0 - y*y, 0.75), side = q.x > 0.0 ? 3.0 : 17.0, rough = lnn(q.y*9.0, side)*0.55 + lnn(q.y*23.0, side + 4.0)*0.28; return abs(q.x - mid) - W*(1.0 + 0.55*rough); }`;

const SKY = /* glsl */`uniform vec3 kC, kX, kY; uniform float uReach, uZip, uSilver, uFaceY, uDull; ${SLIT}
const float NR = 13.0;
float angOf(float i, float r){ float j = mod(i, NR); return (j + 0.62*(hh(j*3.7 + 1.0) - 0.5))*6.28318/NR + floor(i/NR)*6.28318 + (lnn(r*4.0, j)*0.26 + lnn(r*15.0, j + 31.0)*0.07)*smoothstep(0.0, 0.14, r)*0.55; }
float ringOf(float i, float j){ i = mod(i, NR); return 0.058*pow(1.60, j)*(0.72 + 0.56*hh(i*5.3 + j*11.7)); }
// x: the open crack, y: its light around it, z: number of the piece of glass, w: heads of the zips and the golden seam behind them
vec4 net(vec2 p){ float r = length(p), th = atan(p.y, p.x); if (th < 0.0) th += 6.28318; float i0 = floor(th/6.28318*NR), lo = -99.0, hi = 99.0, il = 0.0; vec4 o = vec4(0.0);
  for (int n = -1; n <= 2; n++) { float i = i0 + float(n), a = angOf(i, r), da = th - a, j = mod(i, NR); if (da >= 0.0 && a > lo) { lo = a; il = i; } if (da < 0.0 && a < hi) hi = a;
    float L = 0.62 + 0.95*hh(j*9.1 + 2.0), d = r*abs(da), w = (0.0034*max(1.0 - r/L, 0.0) + 0.0011)*(0.55 + 0.9*hh(floor(r*24.0) + j*3.1))*smoothstep(0.0, 0.05, r) + 0.0006, on = step(r, L)*smoothstep(uReach, uReach - 0.05, r), zz = clamp(uZip*1.55 - 0.55*hh(j*2.2), 0.0, 1.0), zr = L*(1.0 - zz), shut = smoothstep(zr - 0.006, zr + 0.006, r), run = smoothstep(0.0, 0.03, zz)*smoothstep(1.0, 0.94, zz);
    o.x = max(o.x, smoothstep(w, w*0.35, d)*on*(1.0 - shut)); o.y += exp(-d*85.0)*on*(1.0 - shut)*(0.25 + 0.45*max(1.0 - r/L, 0.0)); float g = r - zr; o.w += run*exp(-(g*g + d*d)*5200.0)*2.2 + shut*on*step(0.0001, uZip)*smoothstep(0.0040, 0.0012, d)*exp(-max(g, 0.0)*5.0)*0.75 + shut*on*step(0.0001, uZip)*smoothstep(0.011, 0.007, d)*smoothstep(0.30, 0.42, abs(fract(r*62.0) - 0.5))*exp(-max(g, 0.0)*9.0)*0.7; }
  float u = clamp((th - lo)/max(hi - lo, 0.001), 0.0, 1.0), cell = 0.0; for (int n = 0; n < 6; n++) { float j = float(n), ra = ringOf(il, j)*(0.78 + 0.5*hh(il*2.3 + j*4.1)), rb = ringOf(il + 1.0, j)*(0.78 + 0.5*hh(il*7.9 + j*1.3)), sp = clamp(hi - lo, 0.05, 2.8), rho = sin(sp)/max(sin(sp*(1.0 - u))/ra + sin(sp*u)/rb, 0.02), d = abs(r - rho), w = 0.0021*(1.0 - 0.08*j), has = step(0.36, hh(mod(il, NR)*3.3 + j*7.7)), on = has*smoothstep(uReach, uReach - 0.05, r), zz = smoothstep(0.92 - 0.14*j, 1.0 - 0.14*j, uZip); if (rho < r) cell = j + 1.0;
    o.x = max(o.x, smoothstep(w, w*0.35, d)*on*(1.0 - zz)*0.85); o.y += exp(-d*95.0)*on*(1.0 - zz)*0.30; o.w += on*zz*(1.0 - smoothstep(0.0, 0.10, uZip - (1.0 - 0.14*j)))*smoothstep(0.004, 0.001, d)*0.8; }
  o.z = mod(il, NR)*7.0 + cell; return o; }
vec3 gold(vec3 d, float t){ vec2 q = slitAt(d) - vec2(0.0, uFaceY); float r = length(q), a = atan(q.y, q.x); float ray = texture2D(tN, vec2(a*0.55 + t*0.002, 0.35)).a*0.6 + texture2D(tN, vec2(a*1.6 - t*0.003, 0.7)).a*0.4, cl = texture2D(tN, q*0.42 + vec2(t*0.004, 0.1)).r*0.65 + texture2D(tN, q*1.1 + 0.3).b*0.35;
  vec3 c = mix(vec3(0.40, 0.165, 0.030), vec3(0.150, 0.036, 0.008), smoothstep(0.20, 0.80, r)); c *= 0.55 + 1.10*ray*smoothstep(0.05, 0.4, r) + 0.60*(cl - 0.4); c += vec3(0.62, 0.30, 0.070)*exp(-pow(max(r - 0.26, 0.0)*9.0, 2.0))*0.30;
  float wide = smoothstep(0.35, 1.0, uSlit); for (int i = 0; i < 3; i++) { float f = float(i), R = 0.47 + 0.115*f, e = abs(r - R), n = f < 0.5 ? 60.0 : f < 1.5 ? 12.0 : 24.0, w = fract((a + t*(0.05 - 0.035*f))/6.28318*n); c += vec3(1.0, 0.86, 0.52)*wide*(0.55*smoothstep(0.0036, 0.0010, e) + 0.75*smoothstep(0.026 + 0.010*f, 0.020, abs(r - R - 0.022))*smoothstep(0.10 - 0.03*f, 0.05 - 0.02*f, abs(w - 0.5))); } // rings with ticks, like the face of a clock
  return c; }
vec3 skyHook(vec3 c, vec3 d, float t, float k){ float grey = dot(c, vec3(0.30, 0.55, 0.15)); c = mix(c, vec3(grey)*vec3(0.80, 0.90, 1.08), uDull);
  if (uReach > 0.001 && d.y > -0.02) { float z = dot(d, kC); vec2 p = vec2(dot(d, kX), dot(d, kY)); float s = length(p); p *= acos(clamp(z, -1.0, 1.0))/max(s, 1e-4); if (length(p) < 1.75) { vec4 n = net(p); float r = length(p), in0 = smoothstep(uReach + 0.02, uReach - 0.10, r)*(1.0 - smoothstep(0.55, 1.0, uZip)), h = hh(n.z*1.7 + 3.0) - 0.5, low = smoothstep(0.0, 0.10, d.y);
      c *= 1.0 + in0*h*0.42; c += in0*vec3(0.55, 0.75, 1.0)*0.16*smoothstep(0.12, 0.5, h); c *= 1.0 - 0.30*clamp(n.y, 0.0, 1.0)*min(uSilver, 1.0)*(1.0 - n.x); // each piece of glass has its own light, and a dark edge
      c = mix(c, vec3(0.96, 1.02, 1.16)*(0.80 + 0.42*uSilver), clamp(n.x, 0.0, 1.0)*low); c += vec3(0.70, 0.88, 1.10)*n.y*n.y*0.30*uSilver*low; c += vec3(1.25, 0.86, 0.36)*n.w*low; } }
  if (uSlit > 0.0) { float e = slitEdge(d); if (e < 0.0) c = gold(d, t)*(0.35 + 0.65*smoothstep(0.0, 0.020, -e)) + vec3(1.0, 0.86, 0.55)*exp(e*34.0)*0.5; float o = max(e, 0.0); c += (vec3(1.0, 0.66, 0.24)*exp(-o*9.0)*(0.30 + 0.45*uSlit) + vec3(1.1, 1.05, 0.92)*exp(-abs(e)*420.0)*1.1)*step(e, 8.0)*smoothstep(0.0, 0.04, uSlit); }
  return c; }`;

// ---------------------------------------------------------------- the king of the time that nobody has ever used
// A calm old face, bald, of gold that is as smooth as water. No outlines, no lines on it. The normals are made anew: the toon normals are too round for metal.
const METAL = /* glsl */`{ vec3 D = normalize((vec4(-vE, 0.0)*viewMatrix).xyz); if (slitEdge(D) > -0.004) discard; vec3 Q = p - uHead; float T2 = floor(vT + 0.5);
  float a1 = clamp(dot(N, normalize(vec3(-0.80, 0.46, 0.52))), 0.0, 1.0), a2 = clamp(dot(N, normalize(vec3(0.85, -0.42, 0.25))), 0.0, 1.0), nv2 = clamp(dot(N, V), 0.0, 1.0);
  vec3 g = mix(vec3(0.150, 0.046, 0.010), vec3(0.56, 0.250, 0.050), smoothstep(0.0, 0.50, a1)); g = mix(g, vec3(0.98, 0.64, 0.24), smoothstep(0.38, 0.86, a1)); g += vec3(1.0, 0.88, 0.62)*pow(a1, 22.0)*0.55; g += vec3(0.50, 0.17, 0.045)*pow(a2, 1.5)*0.75; g += vec3(1.05, 0.70, 0.30)*pow(1.0 - nv2, 3.2)*0.70;
  vec3 back = vec3(0.92, 0.55, 0.18);
  if (T2 < 0.5) { float lip = smoothstep(0.075, 0.02, abs(vU.x*2.0 - 0.5))*smoothstep(0.022, 0.006, abs(vU.y*2.0 - uLip.z)); g = mix(g, g*vec3(0.92, 0.66, 0.50), lip*0.55); float rim = max(smoothstep(0.050, 0.084, abs(Q.x)), max(smoothstep(0.070, 0.118, Q.y), smoothstep(-0.100, -0.132, Q.y))); rim = max(rim, smoothstep(0.02, -0.05, Q.z)); g = mix(g, back, rim*0.70); }
  else if (T2 < 1.5) g = vec3(0.20, 0.050, 0.012); else if (T2 < 2.5) g = mix(vec3(1.05, 0.90, 0.62), vec3(1.25, 1.18, 1.02), uEyes)*(0.70 + 0.30*smoothstep(-0.010, 0.006, Q.y*-1.0 + 0.004));
  else if (T2 < 3.5) { vec2 iq = vec2(fract(vU.x*4.0) - 0.5, vU.y*4.0 - 0.5); float r = length(iq)*2.0, an = atan(iq.y, iq.x); vec3 ir = mix(vec3(1.35, 0.92, 0.36), vec3(0.42, 0.14, 0.02), smoothstep(0.30, 0.92, r)); ir = mix(ir, vec3(1.6, 1.32, 0.80), smoothstep(0.035, 0.015, abs(r - 0.62))*0.9); ir = mix(ir, vec3(1.6, 1.32, 0.80), smoothstep(0.10, 0.06, abs(r - 0.76))*smoothstep(0.14, 0.09, abs(fract(an/6.28318*12.0) - 0.5))); ir = mix(ir, vec3(0.045, 0.012, 0.004), smoothstep(0.34, 0.28, r)); ir += vec3(1.8, 1.7, 1.45)*smoothstep(0.10, 0.05, length(iq - vec2(-0.085, -0.095))); g = ir*(0.55 + 0.65*uEyes); }
  else if (T2 < 6.5) g = vec3(0.22, 0.075, 0.016); else g = mix(vec3(0.62, 0.30, 0.07), vec3(0.95, 0.66, 0.28), smoothstep(0.2, 0.8, a1));
  gl_FragColor = vec4(g*1.12*uShine, T2 > 4.5 ? a : 1.0); }`;
LOOKS.dkChronos = async () => {
  const w = await Wardrobe.on('HairSample_Male', { head: 1.0 }); await w.face('Sakurada_Fumiriya', { skin: '#ffffff', pure: 1, ink: 0, sculpt: { long: 1.11, eye: 0.90, jaw: 1.10, cheek: 1.04, brow: 0.003 }, u: { uBrow: '#c08030', uLine: '#4a1c06' } }); return { w, rest: 'neutral', restK: 1 };
};
// smooth normals from the points themselves; points that lie on each other share one
function trueNormals(g) { const P = g.attributes.position, sum = new Map(), key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((x) => Math.round(x * 20000)).join(), a = V(), b = V(), c = V(), T = g.attributes.tone; for (let q = 0; q < g.index.count; q += 3) { const l = [0, 1, 2].map((k) => g.index.getX(q + k)); if (T.getX(l[0]) > 0.5) continue; a.fromBufferAttribute(P, l[0]); b.fromBufferAttribute(P, l[1]).sub(a); c.fromBufferAttribute(P, l[2]).sub(a); b.cross(c); for (const i of l) { const k = key(i); if (!sum.has(k)) sum.set(k, V()); sum.get(k).add(b); } } const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)); if (s && T.getX(i) < 0.5 && s.lengthSq() > 0) { a.copy(s).normalize(); N.setXYZ(i, a.x, a.y, a.z); } } N.needsUpdate = true; }

const CURIOUS = { BRW_Surprised: 0.30, BRW_Fun: 0.25, EYE_Close: 0.10, MTH_Fun: 0.10, spark: 1 };
export async function chronos(F, { far = 60 } = {}) {
  const N = frameOf(NET), G = frameOf(CROWN), num = (v) => ({ value: v }), slit = { gC: num(G.d), gX: num(G.x), gY: num(G.y), uSlit: num(0) }, U = { kC: num(N.d), kX: num(N.x), kY: num(N.y), uReach: num(0), uZip: num(0), uSilver: num(1), uFaceY: num(0.0), uDull: num(0), ...slit }; F.skyDome.hook(SKY, U);
  const it = await person(F, 'dkChronos'), m = it.w.faceMat, own = { ...slit, uEyes: num(1), uShine: num(1) }; trueNormals(it.w.faceGeo); Object.assign(m.uniforms, own);
  m.fragmentShader = m.fragmentShader.replace('void main() {', `${SLIT}\nuniform float uEyes, uShine;\nvoid main() {`).replace('gl_FragColor = vec4(col, a);\n  #include <fog_fragment>', `gl_FragColor = vec4(col, a);\n  ${METAL}`); if (!m.fragmentShader.includes('uShine; }') && !m.fragmentShader.includes('g*1.12*uShine')) throw new Error('the shader of the people has changed'); m.needsUpdate = true; it.root.traverse((o) => { o.castShadow = o.receiveShadow = false; }); it.under.visible = false;
  const M = new THREE.Matrix4(), root = it.root;
  return { root, person: it, C: N.d, G: G.d, U,
    at(t, { crack = 0, zip = 0, gold = 0, silver = 1, dull = 0, face = 0, look = [0, 0], say = 0, blink = 0, mood = CURIOUS, eyes = 1, shine = 1, near = 1, nod = 0, tilt = 0, turn = 0, up = 0.0, side = 0, net = null } = {}) {
      const Q = net ? frameOf(net) : N; U.kC.value = Q.d; U.kX.value = Q.x; U.kY.value = Q.y;
      U.uReach.value = crack * 1.7; U.uZip.value = zip; U.uSilver.value = silver; U.uDull.value = dull; slit.uSlit.value = gold; own.uEyes.value = eyes; own.uShine.value = shine; root.visible = face > 0.01 && gold > 0.01; if (!root.visible) return this;
      it.at(t, { pose: 'stand', wind: 0, contact: 0, blink, face: mood, say, gaze: look, nod, tilt, turn }); it.under.visible = false;
      // the head goes behind the crack: its face looks back to the court along the line of sight
      const s = far * 2.35 * near, h = it.head(), y = G.y; M.makeBasis(G.x, y, G.d.clone().negate());
      root.quaternion.setFromRotationMatrix(M); root.scale.setScalar(s); const o = h.clone().add(V(0, -0.022, 0)).multiplyScalar(s).applyQuaternion(root.quaternion), eye = F.camera ? F.camera.position : V(); root.position.copy(eye).addScaledVector(G.d, far).addScaledVector(y, up * far).addScaledVector(G.x, side * far).sub(o); root.updateMatrixWorld(true); return this;
    } };
}

// ---------------------------------------------------------------- threads of colour from every head
export function threads(F, n = 200, { seed = 5 } = {}) {
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 1, 26).translate(0, 0.5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const O = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), S = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 2 }, () => r()), 2), C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), hues = ['#ff5a4a', '#ffb02e', '#ffe45a', '#5fe07a', '#3fc8ff', '#8a6cff', '#ff6ad0']; for (let i = 0; i < n; i++) C.setXYZ(i, ...new THREE.Color(hues[Math.floor(r() * hues.length)]).toArray()); g.setAttribute('aO', O); g.setAttribute('aS', S); g.setAttribute('aC', C); g.instanceCount = n;
  const u = { uT: { value: 0 }, uK: { value: 1 }, uTo: { value: V(0, 40, 40) }, uGrow: { value: 1 }, uW: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 aO, aC; attribute vec2 aS; uniform float uT, uGrow, uW; uniform vec3 uTo; varying vec2 vQ; varying vec3 vC; varying float vS;
    vec3 way(float s){ float e = pow(s, 1.5), far = length(uTo - aO); vec3 p = mix(aO, uTo + (aS.xyy - 0.5)*vec3(5.0, 3.0, 5.0), e); p.y += far*0.16*sin(3.1416*pow(s, 0.8)); float w = s*(1.0 - s)*4.0; p.x += w*(0.5*sin(uT*0.9 + s*9.0 + aS.x*40.0) + 0.9*sin(uT*0.4 + s*4.0 + aS.y*20.0))*0.55; p.z += w*0.6*cos(uT*0.7 + s*7.0 + aS.y*33.0); return p; }
    void main(){ float s = uv.y*uGrow; vec3 a = way(s), b = way(min(s + 0.01, 1.01)); vec4 e = viewMatrix*vec4(a, 1.0), f = viewMatrix*vec4(b, 1.0); vec2 d = f.xy/max(-f.z, 0.05) - e.xy/max(-e.z, 0.05); d = normalize(d + vec2(1e-6, 1e-5)); float w = uW*(0.0075 + 0.0009*max(-e.z, 0.0)); e.xy += vec2(-d.y, d.x)*(uv.x - 0.5)*2.0*w; vQ = vec2(uv.x, s); vC = aC; vS = aS.x*17.0 + aS.y*5.0; gl_Position = projectionMatrix*e; }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vS; uniform float uT, uK; void main(){ float x = clamp(abs(vQ.x - 0.5)*2.0, 0.0, 1.0), s = clamp(vQ.y, 0.0, 1.0), core = exp(-x*x*9.0), run = fract(s*5.0 - uT*0.62 + vS), bead = pow(clamp(1.0 - run, 0.0, 1.0), 6.0); vec3 c = mix(vC, vec3(0.80, 0.90, 1.05), smoothstep(0.55, 1.0, s)*0.75); float l = core*(0.42 + 1.5*bead)*smoothstep(0.0, 0.03, s)*(1.0 - 0.45*s)*uK; gl_FragColor = vec4(c*l, l); }` }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7; const root = new THREE.Group(); root.add(mesh); root.visible = false;
  return { root, at(t, heads, { k = 1, to = V(0, 40, 40), grow = 1, wide = 1 } = {}) { root.visible = k > 0.003; u.uT.value = t; u.uK.value = k; u.uGrow.value = grow; u.uTo.value.copy(to); u.uW.value = wide; const l = Math.min(n, heads.length); for (let i = 0; i < l; i++) O.setXYZ(i, heads[i].x, heads[i].y, heads[i].z); O.needsUpdate = true; g.instanceCount = l; return this; } };
}

// ---------------------------------------------------------------- the laugh as birds: wings of light that leave the heads, turn once and fly into the cracks
export function laughBirds(F, n = 150, { seed = 9 } = {}) {
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.20, 0, 0, -0.16, 1, 0, -0.10, 0, 0, 0.20, 0, 0, -0.16, -1, 0, -0.10, 0, 0, 0.26, 0.045, 0, -0.05, -0.045, 0, -0.05, 0, 0, -0.10, 0.07, 0, -0.34, -0.07, 0, -0.34], 3));
  const O = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), S = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => r()), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), hues = ['#ffd257', '#fff1b8', '#ff9d5c', '#ffe08a', '#9be8ff', '#ffb3d9']; for (let i = 0; i < n; i++) C.setXYZ(i, ...new THREE.Color(hues[Math.floor(r() * hues.length)]).toArray()); g.setAttribute('aO', O); g.setAttribute('aS', S); g.setAttribute('aC', C); g.instanceCount = n;
  const u = { uAge: { value: 0 }, uK: { value: 1 }, uTo: { value: V(0, 60, 60) }, uSize: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 aO, aC; attribute vec4 aS; uniform float uAge, uSize; uniform vec3 uTo; varying vec3 vC; varying float vA; varying float vX;
    vec3 way(float a){ float v = max(a, 0.0), e = 1.0 - exp(-v*0.10*(0.8 + 0.6*aS.y)); vec3 p = mix(aO, uTo + (aS.zyx - 0.5)*vec3(46.0, 26.0, 20.0), e); p.y += 2.6*v*exp(-v*0.35); float w = 1.6*(1.0 - exp(-v*0.9)); p.x += w*sin(v*(1.1 + aS.x) + aS.z*6.28); p.z += w*cos(v*(1.0 + aS.y) + aS.w*6.28); return p; }
    void main(){ float a = uAge - aS.w*1.1; vec3 p = way(a), n = way(a + 0.05), f = normalize(n - p + vec3(0.0, 1e-4, 0.0)), s = normalize(cross(vec3(0.0, 1.0, 0.001), f)), h = cross(f, s); float beat = sin(uAge*(15.0 + 6.0*aS.x) + aS.z*20.0), x = position.x, lift = abs(x)*(0.15 + 0.75*beat); vec3 q = s*x*(1.0 - 0.25*abs(beat)) + h*lift + f*position.z; float size = uSize*(0.16 + 0.14*aS.y)*smoothstep(0.0, 0.5, a); vC = aC; vX = abs(x); vA = smoothstep(0.0, 0.25, a); gl_Position = projectionMatrix*viewMatrix*vec4(p + q*size, 1.0); }`,
    fragmentShader: 'varying vec3 vC; varying float vA, vX; uniform float uK; void main(){ if (vA < 0.01) discard; vec3 c = mix(vC*1.35, vec3(1.35, 1.25, 1.05), clamp(1.0 - vX*1.6, 0.0, 1.0)*0.6); gl_FragColor = vec4(c, vA*uK); }' }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7; const root = new THREE.Group(); root.add(mesh); root.visible = false;
  return { root, at(age, from, { k = 1, to = V(0, 60, 60), size = 1 } = {}) { root.visible = k > 0.003 && age > 0; u.uAge.value = age; u.uK.value = k; u.uTo.value.copy(to); u.uSize.value = size; for (let i = 0; i < n; i++) { const p = from[i % from.length]; O.setXYZ(i, p.x, p.y, p.z); } O.needsUpdate = true; return this; } };
}
export { lerp, clamp, ss };
