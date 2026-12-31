// The surface of a person: cloth patterns by KIND, and a face that is drawn by the shader from numbers (see face.js), so it blends and stays sharp in a close-up.
import * as THREE from 'three';
import { paintMat } from '/cine/places-kit.js';

const v4 = (...a) => ({ value: new THREE.Vector4(...a) }), col = (c) => ({ value: new THREE.Color(c) });
// Centres of the face in metres from the joint of the head: eyes, mouth
export const FACE = { headY: 1.57, eyeX: 0.112, eyeY: 0.30, mouthY: 0.115, front: 0.262 };

const HEAD = /* glsl */`
varying float vKd; varying vec3 vPp, vPn; uniform sampler2D tBrush; uniform vec3 cPat, cIris, cBrow, cLip, cRim, cSkin; uniform vec4 uEL, uER, uGz, uBL, uBR, uM1, uM2, uFx, uWho, uWet; uniform float uRim, uPatK, uLit; uniform vec4 uMask;
float fGloss, fEye; vec3 fBump, fGlow;
float band(float a, float b, float x) { float w = fwidth(x)*0.8 + 1e-5; return smoothstep(a - w, a + w, x)*(1.0 - smoothstep(b - w, b + w, x)); }
float under(float edge, float x) { float w = fwidth(x)*0.8 + 1e-5; return 1.0 - smoothstep(edge - w, edge + w, x); }
vec3 bumpN(vec3 N, float h, float k) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); return normalize(abs(d)*N - k*sign(d)*(dFdx(h)*r1 + dFdy(h)*r2)); }
// E: open, lower lid, slant of the upper lid, arc of the closed eye (0 asleep, 1 happy)
void eye(vec2 f, float s, vec4 E, inout vec3 c) {
  vec2 q = vec2((f.x - s*${FACE.eyeX.toFixed(3)})*s, f.y - ${FACE.eyeY.toFixed(3)}), R = vec2(0.066, 0.080)*uWho.w; if (abs(q.x) > 0.13 || abs(q.y) > 0.17) return;
  float u = q.x/R.x, u2 = min(u*u, 1.0), top = R.y*pow(max(0.0, 1.0 - pow(abs(u), 2.4)), 1.0/2.4), mid = R.y*(mix(-0.42, -0.05, E.w) + mix(0.30, -0.50, E.w)*u2);
  float hiL = mix(mid, top*1.02, clamp(E.x, 0.0, 1.0)) + max(0.0, E.x - 1.0)*R.y*0.5*(1.0 - u2) + E.z*(q.x - 0.01)*clamp(E.x*2.0, 0.0, 1.0), loL = mix(-top, mid, clamp(E.y, 0.0, 1.0)*0.75 + 0.25*clamp(E.y - 1.0, 0.0, 1.0)); loL = mix(loL, mid, 1.0 - smoothstep(0.0, 0.28, E.x)); hiL = min(hiL, top*(1.0 + max(0.0, E.x - 1.0)*0.55)); hiL = max(hiL, loL);
  float inX = under(1.0, abs(u)), ball = inX*under(hiL, q.y)*(1.0 - under(loL, q.y)), socket = exp(-dot(q/R, q/R)*0.75);
  c *= 1.0 - 0.13*socket; c = mix(c, c*vec3(0.93, 0.78, 0.74), inX*under(top*1.12, q.y)*(1.0 - under(hiL, q.y))*0.9); c *= 1.0 - uFx.y*0.32*exp(-pow((q.y + R.y*1.12)/0.017, 2.0) - pow(q.x/0.055, 2.0));
  vec3 w = mix(vec3(0.93, 0.93, 0.95), vec3(0.55, 0.52, 0.64), 1.0 - smoothstep(0.0, 0.036, hiL - q.y)); w *= 1.0 - 0.16*smoothstep(0.6, 1.0, abs(u)); w = mix(w, vec3(0.95, 0.72, 0.70), uFx.y*0.25 + uFx.z*0.18);
  vec2 g = q - vec2(uGz.x*s*0.030, uGz.y*0.034); float r = length(g*vec2(1.0, 0.94)), ir = 0.0480*uGz.w*uWho.w, pr = ir*0.50*uGz.z, a = atan(g.y, g.x);
  vec3 ic = cIris*(0.55 + 0.9*smoothstep(0.6, -1.0, g.y/ir) + 0.16*sin(a*17.0)*sin(a*7.0 + 1.0)*smoothstep(0.35, 0.8, r/ir)); ic = mix(ic, cIris*0.18, smoothstep(0.78, 1.0, r/ir)); ic *= 1.0 - 0.55*(1.0 - smoothstep(0.0, 0.03, hiL - q.y)); w = mix(w, ic, under(ir, r)); w = mix(w, vec3(0.012, 0.008, 0.014), under(pr, r));
  vec2 h = g - vec2(-0.0150*s, 0.0185), h2 = g - vec2(0.0145*s, -0.0165); float spark = under(0.0118, length(h)) + 0.55*under(0.0058, length(h2)) + uFx.z*0.7*under(0.007, length(g - vec2(0.004*s, -0.026))); w += uFx.z*0.5*band(loL, loL + 0.007, q.y);
  c = mix(c, w, ball); fEye = max(fEye, ball); fGlow += vec3(1.0)*spark*ball*0.8; fBump = mix(fBump, vec3(q.x*s*5.5, q.y*4.5, 0.0), ball);
  float open = smoothstep(0.02, 0.3, E.x), th = mix(0.0066, 0.0112, open)*(1.0 + 0.55*uWho.x), lash = inX*band(hiL - th*0.35, hiL + th*(0.65 + 0.35*smoothstep(-0.6, 1.0, u)), q.y); // the upper lash line, thicker outside
  float wing = uWho.x*band(0.0, 0.0085*(1.0 - (q.x - R.x*0.86)/0.026), q.y - hiL - (q.x - R.x*0.86)*0.55 + 0.003)*step(R.x*0.84, q.x)*step(q.x, R.x*0.86 + 0.026)*step(0.0, 1.0 - u2 + 0.55); c = mix(c, vec3(0.045, 0.022, 0.03), max(lash, wing)*0.96);
  c = mix(c, c*0.5, inX*band(loL - 0.0032, loL + 0.0012, q.y)*0.55*open*(1.0 - smoothstep(0.7, 1.0, abs(u))*0.4)); c = mix(c, c*0.68, inX*band(top*1.10 + 0.010, top*1.10 + 0.0145, q.y)*0.5*open*(1.0 - u2)); // lower rim, fold above the lid
}
// B: height, slant (+ angry), curve, thickness
void brow(vec2 f, float s, vec4 B, inout vec3 c) {
  float x = (f.x - s*${FACE.eyeX.toFixed(3)})*s, u = clamp((x + 0.066)/0.140, 0.0, 1.0), y = ${FACE.eyeY.toFixed(3)} + 0.103*uWho.w + B.x*0.040 + B.y*(x - 0.012)*0.62 + (B.z*0.020 + 0.006)*(1.0 - pow(2.0*u - 0.85, 2.0)), th = 0.0135*B.w*mix(1.0, 0.42, u*u)*smoothstep(0.0, 0.06, u + 0.03);
  float d = abs(f.y - y), in1 = step(-0.066, x)*step(x, 0.074)*under(th, d), hair = texture2D(tBrush, vec2(x*3.0 + f.y*5.0, f.y*22.0 - x*8.0)).b; c = mix(c, cBrow*(0.75 + 0.6*hair), in1*0.94); fBump.y += in1*(f.y - y)*30.0*0.4; c *= 1.0 - 0.10*under(th + 0.012, abs(f.y - y + 0.010))*(1.0 - in1)*step(-0.066, x)*step(x, 0.074);
}
void mouth(vec2 f, inout vec3 c) {
  float W = 0.066*uM1.x*(1.0 - 0.42*uM1.w), x = f.x - uM2.x*0.03, s = x/W, s2 = min(s*s, 1.0), e = sqrt(max(0.0, 1.0 - s2)), y = f.y - ${FACE.mouthY.toFixed(3)} + uM1.z*0.012, cy = uM1.y*0.034*(s2 - 0.35) + uM2.y*0.020*s*abs(s), H = uM1.z*0.082 + uM1.w*0.020*step(0.02, uM1.z), up = mix(0.42, 0.10, clamp(uM1.y, 0.0, 1.0));
  float yu = cy + H*up*mix(e, 1.0 - s2, 0.5), yl = cy - H*(1.0 - up)*e, inX = under(1.0, abs(s)), hole = inX*under(yu, y)*(1.0 - under(yl, y))*smoothstep(0.0, 0.05, uM1.z);
  float lipT = 0.0085*(1.0 - 0.6*s2)*uWho.y, lips = under(1.06, abs(s))*(under(yu + lipT, y)*(1.0 - under(yl - lipT*1.35, y))); c = mix(c, cLip, lips*0.72); c *= 1.0 - 0.16*exp(-pow((y - yl + 0.024)/0.010, 2.0) - pow(x/0.040, 2.0));
  vec3 in3 = mix(vec3(0.20, 0.028, 0.040), vec3(0.09, 0.012, 0.022), smoothstep(yl, yu, y)); float tg = uM2.w*under(1.0, length(vec2(x/(W*0.62), (y - yl)/(H*0.46 + 1e-4)))); in3 = mix(in3, vec3(0.80, 0.27, 0.27), tg);
  float tt = max(band(yu - 0.0165, yu + 0.01, y)*uM2.z, uM2.z*step(1.2, uM2.z)*band(yl - 0.01, yl + 0.013, y)); in3 = mix(in3, vec3(0.93, 0.91, 0.87)*(1.0 - 0.10*band(-0.0009, 0.0009, x)), tt*(1.0 - 0.25*s2)); c = mix(c, in3, hole);
  float ln = under(1.04, abs(s))*under(0.0046*(1.15 - 0.55*s2), abs(y - cy))*(1.0 - smoothstep(0.03, 0.10, uM1.z)); c = mix(c, vec3(0.20, 0.055, 0.05), ln*0.92); vec2 k = vec2(abs(x) - W*1.02, y - uM1.y*0.022 - sign(x)*uM2.y*0.020); c *= 1.0 - 0.22*exp(-dot(k, k)/0.00011)*(0.4 + abs(uM1.y)); fGlow += vec3(0.10)*hole*tt;
}`;
const COLOR = /* glsl */`fGloss = 0.0; fEye = 0.0; fBump = vec3(0.0); fGlow = vec3(0.0); float K = floor(vKd + 0.5); vec3 aN = abs(vPn); vec2 q = aN.x > 0.65 ? vPp.zy : aN.y > 0.75 ? vPp.xz : vPp.xy; vec3 b1 = texture2D(tBrush, q*1.1 + 0.13).rgb, b2 = texture2D(tBrush, q*4.0 + 0.4).rgb; float tone = b1.r*0.6 + b2.r*0.4 - 0.5, fH = 0.0, fine = 1.0;
if (K < 2.5 || K > 8.5) { diffuseColor.rgb *= 1.0 + tone*0.30; float px = fwidth(q.x) + fwidth(q.y);
  if (K > 0.5 && K < 1.5) { fine = 1.0 - smoothstep(0.35, 1.0, px*95.0); float a = q.x*95.0, b = q.y*110.0 + abs(fract(a) - 0.5)*1.1; fH = (abs(sin(a*3.1416))*0.7 + sin(b*6.2832)*0.28)*fine; diffuseColor.rgb *= mix(0.95, 0.80 + 0.26*abs(sin(a*3.1416)), fine); }
  else if (K > 1.5 && K < 2.5) { fine = 1.0 - smoothstep(0.35, 1.0, px*170.0); fH = sin((q.x + q.y)*560.0)*0.35*fine; diffuseColor.rgb *= 0.92 + 0.20*b2.g + 0.10*fH; }
  else if (K > 8.5 && K < 9.5) { vec2 g = q*uPatK, w = fwidth(g) + 0.02; vec2 l = smoothstep(0.30 - w, 0.30 + w, abs(fract(g) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, cPat*(1.0 + tone*0.3), 0.5*l.x + 0.5*l.y); }
  else if (K > 9.5 && K < 10.5) { float g = q.x*uPatK, w = fwidth(g) + 0.02; diffuseColor.rgb = mix(diffuseColor.rgb, cPat, smoothstep(0.34 - w, 0.34 + w, abs(fract(g) - 0.5))); }
  else if (K > 10.5) { fine = 1.0 - smoothstep(0.35, 1.0, px*70.0); float a = q.x*70.0, v = abs(fract(a) - 0.5)*2.0, b = fract(q.y*62.0 + v*0.5); fH = (smoothstep(0.0, 0.6, b)*0.8 - 0.4*smoothstep(0.75, 1.0, v))*fine; diffuseColor.rgb *= mix(0.94, 0.78 + 0.28*b, fine); } else fH = b2.g*0.10;
} else if (K < 4.5 && K > 3.5) { float s = texture2D(tBrush, vec2(vPp.x*3.0 + vPp.z*3.0, vPp.y*0.5)).b; diffuseColor.rgb *= 0.72 + 0.62*s; fGloss = 0.42 + 0.2*s; fH = s*0.12; }
else if (K < 3.5 || K > 7.5) { diffuseColor.rgb *= 1.0 + tone*0.10; fGloss = 0.22;
  if (K > 7.5 && vPn.z > 0.05) { vec2 f = vec2(vPp.x, vPp.y - ${FACE.headY.toFixed(3)}); vec3 c = diffuseColor.rgb; vec2 ch = vec2(abs(f.x) - 0.165, f.y - 0.185); float cheek = exp(-dot(ch/vec2(0.052, 0.036), ch/vec2(0.052, 0.036))), nose = exp(-dot((f - vec2(0.0, 0.205))/0.045, (f - vec2(0.0, 0.205))/0.045));
    c = mix(c, c*vec3(1.16, 0.62, 0.56), clamp(cheek*(0.20 + uFx.x*0.85) + nose*(0.14 + uFx.x*0.35), 0.0, 0.85)); c *= 1.0 - uWho.z*0.34*smoothstep(0.20, 0.06, f.y + 0.25*abs(f.x)*0.0)*smoothstep(0.02, 0.10, 0.27 - abs(f.x))*(0.55 + 0.9*texture2D(tBrush, f*9.0).g);
    if (uMask.w > 0.5) { float e = length(vec2(abs(f.x) - ${FACE.eyeX.toFixed(3)}, f.y - ${FACE.eyeY.toFixed(3)})/vec2(0.090, 0.104)), l = length(vec2(f.x, f.y - ${FACE.mouthY.toFixed(3)})/vec2(0.082, 0.046)), o = length((f - vec2(0.0, 0.232))/vec2(0.262, 0.222)); c = mix(c, uMask.rgb*(0.90 + 0.22*texture2D(tBrush, f*3.0).g), (1.0 - smoothstep(0.96, 1.0, o))*smoothstep(0.97, 1.03, min(e, l))); fGloss = 0.42; }\n    brow(f, 1.0, uBL, c); brow(f, -1.0, uBR, c); eye(f, 1.0, uEL, c); eye(f, -1.0, uER, c); mouth(f, c); diffuseColor.rgb = c; } }
else if (K < 5.5) { diffuseColor.rgb *= 1.0 + tone*0.15; fGloss = 0.35; } else if (K < 6.5) fGloss = 0.6; else fGloss = 0.62;
float wetK = 0.0; if (uWet.x > 0.0) { float side = uWet.y == 0.0 ? 1.0 : smoothstep(-0.05, 0.12, vPp.x*uWet.y + tone*0.12), low = smoothstep(uWet.z + 0.05, uWet.z - 0.05, vPp.y + tone*0.1); wetK = uWet.x*max(side*(1.0 - uWet.w), low*uWet.w); bool skinny = K > 2.5 && K < 3.5 || K > 7.5 && K < 8.5; diffuseColor.rgb *= mix(1.0, skinny ? 0.93 : 0.52, wetK); fGloss = mix(fGloss, 0.62, wetK*(skinny ? 0.7 : 0.8)); } diffuseColor.rgb *= uLit;`;

const JAW = /* glsl */`{ vec2 jq = vec2(position.x, position.y - ${FACE.headY.toFixed(3)}); if (kind > 7.5 && kind < 8.5) { transformed.y -= uM1.z*0.030*smoothstep(0.13, 0.02, jq.y)*smoothstep(-0.12, 0.12, position.z); float ck = max(0.0, uM1.y)*exp(-pow((abs(jq.x) - 0.17)/0.06, 2.0) - pow((jq.y - 0.17)/0.05, 2.0))*smoothstep(0.05, 0.2, position.z); transformed.z += ck*0.012; } }`;

// who: numbers of one person: iris, brow, lip, skin colours, lash 0..1, lips 0..1, stubble 0..1, eye size
export function skinMat({ skin = '#c98a5e', iris = '#5b3a2c', brow = '#1d1420', lip = '#a4574c', lash = 0, lips = 1, stubble = 0, eye = 1, pattern = '#ffffff', patternK = 14, mask = null } = {}) {
  const u = { tBrush: { value: paintMat().userData.u.tBrush.value }, cPat: col(pattern), cIris: col(iris), cBrow: col(brow), cLip: col(lip), cSkin: col(skin), cRim: col('#ffffff'), uRim: { value: 0.10 }, uPatK: { value: patternK }, uLit: { value: 1 }, uEL: v4(1, 0, 0, 0), uER: v4(1, 0, 0, 0), uGz: v4(0, 0, 1, 1), uBL: v4(0, 0, 0, 1), uBR: v4(0, 0, 0, 1), uM1: v4(1, 0, 0, 0), uM2: v4(0, 0, 0, 0), uFx: v4(0, 0, 0, 0), uWho: v4(lash, lips, stubble, eye), uWet: v4(0, 0, 0, 0), uMask: v4(...(mask ? [...new THREE.Color(mask).toArray(), 1] : [0, 0, 0, 0])) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }); m.userData.u = u; m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vKd; varying vec3 vPp, vPn; uniform vec4 uM1;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvKd = kind; vPp = position; vPn = normal; ${JAW}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - fGloss, 0.06, 1.0); roughnessFactor = mix(roughnessFactor, 0.10, fEye);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vKd > 5.5 && vKd < 6.5) metalnessFactor = 0.75;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (fH != 0.0) normal = bumpN(normal, fH, 0.0022); if (dot(fBump, fBump) > 0.0) normal = normalize(normal + (viewMatrix*vec4(fBump, 0.0)).xyz*0.0 + vec3(fBump.x, fBump.y, 0.0)*0.55);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float nv = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), fr = pow(1.0 - nv, 3.0); bool sk = vKd > 2.5 && vKd < 3.5 || vKd > 7.5 && vKd < 8.5; totalEmissiveRadiance += fGlow + cRim*uRim*fr*(0.5 + 0.5*normal.y)*uLit; if (sk) totalEmissiveRadiance += diffuseColor.rgb*vec3(0.075, 0.022, 0.012)*(0.6 + fr)*(1.0 - fEye); }');
  };
  m.customProgramCacheKey = () => 'sf-skin'; return m;
}
