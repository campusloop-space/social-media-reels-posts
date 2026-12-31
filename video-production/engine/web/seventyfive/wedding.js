// A wedding procession: two hundred dancing uncles in one draw call, uncles for the front row, turbans, brass band, dhol, petals. The horse is in horse.js.
//   const u = uncles(K, {n: 200, area: [-3.6, 3.6, -1.2, -15]}); u.at(t, {look: point, lookK: 0..1, holes: [[x, z, r], ...], face: 0..1 (turn to +z), lamp}) : everything dances on the graphics card; give a fixed t and they freeze
//   const a = uncle(K, 0..7, {lite}); a.dance(t, 'bhangra', phase, {x, z, yaw, face}) or a.at(...) : a full person for the front, voice 'x'; dances: bhangra bulb clap shimmy pump plane light
//   const h = turban(K, '#ff5f95').worn(kabir); h.at({up: metres above the head, slide: 0..1 over the eyes, tilt}) ; or free: h.root.position (origin: joint of the head)
//   trumpet(K).aim(mouth, way); dhol(K), stick(K), microphone(K), shoe(K), petals(K, n), hornCart(K); people: aunty(K), bandmaster(K)
import * as THREE from 'three';
import { lerp, rng } from '/lib.js';
import { Paint, V, board } from './places/common.js';
import { Flesh, KIND, BONES } from './flesh.js';
import { HAIR } from './hair.js';
import { skinMat } from './skin.js';
import { cast } from './cast.js';

const PI = Math.PI, TAU = PI * 2, HY = 1.57;
export const TURBANS = ['#ff5f95', '#ff8a1f', '#ff5f95', '#ffcf3a', '#ff7fae', '#e8402f', '#ff5f95', '#5fd0b8'], SUITS = ['#8c1f58', '#1f3f8c', '#0f7a5a', '#c8952a', '#efe2c0', '#6a2f9a', '#a02436', '#1f7f92', '#b9bfcc', '#3a2a5e', '#d8622a', '#24262f'];
const SKINS = ['#b87a50', '#96603d', '#c98d62', '#a86d45', '#8a5638'];

// ---- the crowd ---------------------------------------------------------------------------------------------------------------------
// slots of the rigid body: 0 hips, 1 chest, 2 head, 3 arm L, 4 fore L, 5 arm R, 6 fore R, 7 thigh L, 8 shin L, 9 thigh R, 10 shin R
const SLOT = { hips: 0, torso: 1, chest: 1, neck: 1, head: 2, armL: 3, foreL: 4, handL: 4, armR: 5, foreR: 6, handR: 6, thighL: 7, shinL: 8, footL: 8, thighR: 9, shinR: 10, footR: 10 };
// colours of the pieces: trumpet, drum and lamp are only seen on dancers of type 7, 8 and 5
const TINT = { fix: 0, suit: 1, skin: 2, face: 3, cloth: 4, horn: 5, drum: 6, fan: 7, cap: 8 };
function dancer(hi) {
  const B = new Flesh(), few = (...a) => a.filter((r) => hi || !r.hi), o = (kind, seg) => ({ kind, seg, sub: 1, color: '#ffffff', shade: 0.16 }), box = (w, h, d, bone, c, kind, at, rot = [0, 0, 0]) => B.geo(new THREE.BoxGeometry(w, h, d), bone, c, { at, rot, kind });
  B.loft(few({ y: 0.70, w: 0.262, d: 0.190, b: 'hips' }, { y: 0.93, w: 0.254, df: 0.245, db: 0.17, b: ['hips', 'chest', 0.35] }, { y: 1.10, w: 0.258, df: 0.260, db: 0.17, b: 'chest', hi: 1 }, { y: 1.30, w: 0.288, df: 0.205, db: 0.185, b: 'chest' }, { y: 1.45, w: 0.285, df: 0.160, db: 0.160, b: 'chest' }, { y: 1.57, w: 0.10, d: 0.095, b: 'chest' }), o(TINT.suit, hi ? 10 : 7));
  for (const [k, q] of [['L', 1], ['R', -1]]) {
    B.loft([{ y: 0.07, w: 0.068, d: 0.074, x: q * 0.125, b: 'shin' + k }, { y: 0.50, w: 0.078, d: 0.086, x: q * 0.125, b: ['shin' + k, 'thigh' + k, 0.5] }, { y: 0.92, w: 0.112, d: 0.125, x: q * 0.115, b: 'thigh' + k }], { ...o(TINT.suit, hi ? 6 : 4), color: '#b8b8b8' }); box(0.115, 0.085, 0.26, 'shin' + k, '#241a16', TINT.fix, [q * 0.125, 0.045, 0.045]);
    B.loft([{ y: 0.895, w: 0.058, d: 0.060, x: q * 0.33, b: 'fore' + k }, { y: 1.135, w: 0.072, d: 0.076, x: q * 0.33, b: ['fore' + k, 'arm' + k, 0.5] }, { y: 1.38, w: 0.092, d: 0.098, x: q * 0.315, b: 'arm' + k }, { y: 1.475, w: 0.058, d: 0.070, x: q * 0.285, b: ['arm' + k, 'chest', 0.5] }], o(TINT.suit, hi ? 6 : 4));
    B.loft(few({ y: 0.745, w: 0.028, d: 0.044, x: q * 0.33, b: 'fore' + k }, { y: 0.81, w: 0.040, d: 0.062, x: q * 0.33, b: 'fore' + k }, { y: 0.90, w: 0.046, d: 0.050, x: q * 0.33, b: 'fore' + k }), o(TINT.skin, hi ? 6 : 4)); if (hi) B.geo(new THREE.SphereGeometry(0.052, 5, 4), 'head', '#ffffff', { at: [q * 0.288, HY + 0.235, -0.01], scale: [0.45, 1.05, 0.75], kind: TINT.skin });
  }
  box(0.13, 0.32, 0.02, 'chest', '#fff8ea', TINT.fix, [0, 1.31, 0.196], [-0.18, 0, 0]); if (hi) box(0.05, 0.30, 0.02, 'chest', '#ffcf3a', TINT.fix, [0, 1.30, 0.212], [-0.18, 0, 0]);
  B.loft(few({ y: HY - 0.03, w: 0.10, d: 0.10, hi: 1 }, { y: HY + 0.03, w: 0.19, df: 0.195, db: 0.16 }, { y: HY + 0.12, w: 0.25, df: 0.246, db: 0.225 }, { y: HY + 0.28, w: 0.288, df: 0.258, db: 0.262 }, { y: HY + 0.45, w: 0.272, df: 0.240, db: 0.255 }, { y: HY + 0.56, w: 0.12, d: 0.11 }).map((r) => ({ p: 2.8, b: 'head', ...r })), { ...o(TINT.face, hi ? 13 : 8), shade: 0.03 }); B.geo(new THREE.ConeGeometry(0.036, 0.075, hi ? 6 : 4), 'head', '#ffffff', { at: [0, HY + 0.212, 0.268], rot: [0.35, 0, 0], kind: TINT.skin });
  // turban (without a cloth colour it shrinks to a head of hair), a fan on top and a tail at the back
  B.loft(few({ y: HY + 0.375, w: 0.292, d: 0.280 }, { y: HY + 0.41, w: 0.335, d: 0.322 }, { y: HY + 0.50, w: 0.345, d: 0.330, hi: 1 }, { y: HY + 0.585, w: 0.318, d: 0.300 }, { y: HY + 0.655, w: 0.215, d: 0.205, hi: 1 }, { y: HY + 0.69, w: 0.05, d: 0.05 }).map((r) => ({ p: 2.1, z: -0.015, b: 'head', ...r })), { ...o(TINT.cloth, hi ? 12 : 7), dir: (p) => { p.y += (p.y > HY + 0.44 && p.y < HY + 0.62 ? 0.030 : 0.012) * Math.sin(Math.atan2(p.x, p.z) * 2 + 0.6); } });
  const fan = new THREE.CircleGeometry(0.21, hi ? 6 : 3, PI * 0.12, PI * 0.76), back = fan.clone().rotateY(PI); for (const g of [fan, back]) B.geo(g, 'head', '#ffffff', { at: [-0.10, HY + 0.60, 0.10], rot: [-0.12, -0.35, 0.2], kind: TINT.fan, low: 0.75, top: 1.25 }); box(0.13, 0.42, 0.018, 'chest', '#d8d8d8', TINT.fan, [0.06, 1.62, -0.29], [0.10, 0, 0.05]);
  return B;
}
// The same body with a cap, a trumpet at the mouth and a drum at the belly
function bandsmanBody() {
  const B = dancer(true), rod = (r0, r1, h, bone, c, kind, at, rot, n = 8) => B.geo(new THREE.CylinderGeometry(r1, r0, h, n), bone, c, { at, rot, kind });
  B.loft([{ y: HY + 0.40, w: 0.302, d: 0.282 }, { y: HY + 0.47, w: 0.304, d: 0.284 }, { y: HY + 0.60, w: 0.350, d: 0.335 }, { y: HY + 0.67, w: 0.12, d: 0.12 }].map((r) => ({ b: 'head', ...r })), { kind: TINT.cap, seg: 12, sub: 1, color: '#c21f2c' }); B.geo(new THREE.BoxGeometry(0.40, 0.02, 0.17), 'head', '#171a12', { at: [0, HY + 0.40, 0.30], rot: [0.28, 0, 0], kind: TINT.cap }); B.geo(new THREE.ConeGeometry(0.05, 0.24, 6), 'head', '#fff3d0', { at: [0, HY + 0.76, 0.22], kind: TINT.cap });
  const y = HY + 0.115, h = TINT.horn; rod(0.012, 0.016, 0.46, 'head', '#f2b72c', h, [0, y, 0.50], [PI / 2, 0, 0]); rod(0.016, 0.155, 0.24, 'head', '#ffd257', h, [0, y, 0.83], [PI / 2, 0, 0], 12); rod(0.014, 0.014, 0.34, 'head', '#f2b72c', h, [0, y - 0.09, 0.52], [PI / 2, 0, 0], 6); for (let i = 0; i < 3; i++) rod(0.018, 0.018, 0.13, 'head', '#ffe08a', h, [0, y - 0.03, 0.46 + i * 0.05], [0, 0, 0], 6);
  const d = TINT.drum; rod(0.185, 0.185, 0.50, 'chest', '#c2202b', d, [0, 1.05, 0.40], [0, 0, PI / 2], 14); for (const s of [1, -1]) { rod(0.20, 0.20, 0.035, 'chest', '#ffd257', d, [s * 0.24, 1.05, 0.40], [0, 0, PI / 2], 14); rod(0.175, 0.175, 0.012, 'chest', '#f7ecd0', d, [s * 0.262, 1.05, 0.40], [0, 0, PI / 2], 14); rod(0.012, 0.010, 0.30, s > 0 ? 'foreL' : 'foreR', '#d9b071', d, [s * 0.33, 0.72, 0.12], [1.2, 0, 0], 5); }
  return B;
}
// Three tube lights upright on a pad with a gold frame, carried on the head
function lampRack() {
  const B = new Flesh(), y = HY + 0.66, gold = { kind: 0, low: 1, top: 1 }; B.geo(new THREE.BoxGeometry(0.50, 0.06, 0.20), 'head', '#c8902a', { at: [0, y, 0], ...gold }); B.geo(new THREE.BoxGeometry(0.54, 0.035, 0.05), 'head', '#c8902a', { at: [0, y + 0.82, 0], ...gold });
  for (let i = -1; i < 2; i++) { B.geo(new THREE.CylinderGeometry(0.030, 0.030, 0.74, 6), 'head', ['#ff9fd0', '#ffffff', '#a8f0ff'][i + 1], { at: [i * 0.19, y + 0.42, 0], kind: 1, low: 1, top: 1 }); B.geo(new THREE.SphereGeometry(0.045, 6, 4), 'head', '#ffd08a', { at: [i * 0.19, y + 0.88, 0], kind: 1, low: 1, top: 1 }); } return B;
}
const DANCE = `
attribute vec3 aSlot; attribute float aTint; attribute vec4 iA, iB; attribute vec3 iSuit, iCloth, iSkin;
uniform float uT, uFace; uniform vec4 uLook, uHole[4]; uniform vec2 uZ;
varying vec3 vR; varying float vTint, vSeed, vOpen;
mat3 rX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
vec4 gL, gR, gLeg; vec3 gHead, gChest; float gHip, gYaw, gUp, gLong;
void turn(inout vec3 p, inout vec3 n, vec3 c, mat3 m){ p = m*(p - c) + c; n = m*n; }
void carry(float s, inout vec3 p, inout vec3 n){
  if (s > 2.5 && s < 6.5) { float q = s < 4.5 ? 1.0 : -1.0; vec4 A = q > 0.0 ? gL : gR; p.y = min(p.y, 1.415 + (p.y - 1.415)*gLong); if (abs(s - 4.0) < 0.5 || s > 5.5) turn(p, n, vec3(q*0.33, 1.415 - 0.28*gLong, 0.0), rX(-A.w)); turn(p, n, vec3(q*0.33, 1.415, 0.0), rY(A.z*q)*rX(-A.x)*rZ(A.y*q)); }
  else if (s > 6.5) { float q = s < 8.5 ? 1.0 : -1.0; vec2 g = q > 0.0 ? gLeg.xy : gLeg.zw; if (abs(s - 8.0) < 0.5 || s > 9.5) turn(p, n, vec3(q*0.125, 0.5, 0.0), rX(g.y)); turn(p, n, vec3(q*0.125, 0.9, 0.0), rZ(0.10*q)*rX(-g.x)); }
  else if (s > 1.5) turn(p, n, vec3(0.0, 1.55, 0.0), rY(gHead.y)*rX(gHead.x)*rZ(gHead.z));
  if (s > 0.5 && s < 6.5) turn(p, n, vec3(0.0, 1.0, 0.0), rY(gChest.y)*rX(gChest.x)*rZ(gChest.z)); turn(p, n, vec3(0.0, 0.9, 0.0), rZ(gHip));
}
float wrap(float a){ return mod(a + 3.14159, 6.28318) - 3.14159; }
void pose(){
  float ph = iB.x, ty = iB.y, w = uT*6.2832*iB.z + ph, s = sin(w), s2 = sin(w*2.0 + ph), c = cos(w); vec2 leg = vec2(max(0.0, s), max(0.0, -s));
  gLeg = vec4(leg.x*0.75, leg.x*1.25 + 0.12, leg.y*0.75, leg.y*1.25 + 0.12); gHip = 0.07*s; gChest = vec3(0.0, 0.10*c, -0.11*s); gHead = vec3(-0.10 + 0.10*abs(c), 0.22*sin(w*0.5 + ph), 0.14*s); gUp = 0.07*iB.w*abs(c); gLong = 1.42;
  if (ty < 0.5) { gL = vec4(2.62 + 0.22*s, 0.42 + 0.12*s2, 0.0, 0.35 + 0.30*abs(s)); gR = vec4(2.62 - 0.22*s, 0.42 - 0.12*s2, 0.0, 0.35 + 0.30*abs(c)); }
  else if (ty < 1.5) { gL = vec4(mix(1.0, 2.8, 0.5 + 0.5*s), 0.50, 0.0, 0.40); gR = vec4(mix(1.0, 2.8, 0.5 - 0.5*s), 0.50, 0.0, 0.40); }
  else if (ty < 2.5) { float k = 0.5 + 0.5*cos(w*2.0); gL = gR = vec4(2.35, mix(-0.20, 0.42, k), -0.22, 0.78); }
  else if (ty < 3.5) { gL = vec4(0.35, 1.25, 0.0, 1.2 + 0.45*s2); gR = vec4(0.35, 1.25, 0.0, 1.2 - 0.45*s2); gChest.y = 0.24*s2; }
  else if (ty < 4.5) { gR = vec4(2.35 + 0.35*s2, 0.25, 0.0, 0.30 + 0.9*max(0.0, s2)); gL = vec4(0.45, 0.45, -0.4, 1.55); }
  else if (ty < 5.5) { gL = gR = vec4(2.72, 0.10, 0.0, 0.48); gHead = vec3(0.0); gChest *= 0.25; gLeg.xz *= 0.4; gLeg.yw *= 0.4; gUp *= 0.3; gHip *= 0.3; gLong = 1.62; }
  else if (ty < 6.5) { gL = vec4(0.2, 1.45 + 0.28*s, 0.0, 0.18); gR = vec4(0.2, 1.45 - 0.28*s, 0.0, 0.18); gChest.z = -0.24*s; }
  else if (ty < 7.5) { gL = gR = vec4(1.28, 0.02, -0.46, 1.22); gHead = vec3(-0.22 + 0.10*s, 0.0, 0.0); gChest.x = -0.10; gLong = 1.0; }
  else { gL = vec4(0.55 + 0.35*s2, 0.30, 0.10, 1.05); gR = vec4(0.55 - 0.35*s2, 0.30, 0.10, 1.05); gLong = 1.0; }
  gYaw = iA.z + uFace*wrap(iB.x*0.24 - 0.75 - iA.z); if (uLook.w > 0.0) { vec2 d = uLook.xz - iA.xy; float k = clamp(uLook.w*1.5 - 0.5*fract(ph*3.7), 0.0, 1.0), a = wrap(atan(d.x, d.y) - gYaw), h = clamp(a, -1.15, 1.15); gYaw += (a - h)*k; gHead.y = mix(gHead.y, h, k); gHead.xz *= 1.0 - k*0.7; }
  float hl = 0.4*cos(gLeg.x) + 0.38*cos(gLeg.x - gLeg.y), hr = 0.4*cos(gLeg.z) + 0.38*cos(gLeg.z - gLeg.w); gUp += max(hl, hr) - 0.78;
}
bool gone(){ for (int i = 0; i < 4; i++) if (uHole[i].z > 0.0 && distance(iA.xy, uHole[i].xy) < uHole[i].z) return true; return iA.y > uZ.x || iA.y < uZ.y; }
bool wears(float k){ float ty = iB.y; if (k > 7.5) return ty > 6.5; if (k > 6.5) return iCloth.r >= 0.0 && ty < 6.5 && abs(ty - 5.0) > 0.5; if (k > 5.5) return ty > 7.5; if (k > 4.5) return ty > 6.5 && ty < 7.5; if (k > 3.5) return ty < 6.5; return true; }
void dance(inout vec3 p, inout vec3 n){
  vR = p; vTint = aTint; vSeed = fract(iB.x*7.31); vOpen = 0.55 + 0.45*sin(uT*7.0 + iB.x*9.0); if (gone() || !wears(aTint)) { p = vec3(0.0, -90.0, 0.0); return; } pose(); if (iCloth.r < 0.0 && aTint > 3.5 && aTint < 4.5) p = vec3(p.x*0.90, p.y - 0.075 - 0.25*max(0.0, p.y - 2.07), p.z*0.92 - 0.02);
  vec3 a = p, m = n; carry(aSlot.x, a, m); if (aSlot.z > 0.01) { vec3 b = p, q = n; carry(aSlot.y, b, q); a = mix(a, b, aSlot.z); m = normalize(mix(m, q, aSlot.z)); }
  a.y += gUp; mat3 r = rY(gYaw); p = r*a*iA.w; n = r*m; p.xz += iA.xy;
}`;
// The laughing face, painted in the space of the head
const FACE = `
varying vec3 vR; varying float vTint, vSeed, vOpen; uniform float uGlow;
float soft(float d){ float w = fwidth(d) + 1e-4; return 1.0 - smoothstep(-w, w, d); }
vec3 laugh(vec3 base){ vec2 p = vec2(vR.x, vR.y - 1.57), q = vec2(abs(p.x), p.y); if (vR.z < 0.04) return base; vec3 ink = vec3(0.045, 0.020, 0.022), c = base;
  vec2 ck = (q - vec2(0.17, 0.185))*vec2(9.0, 12.0); c = mix(c, base*vec3(1.05, 0.62, 0.55), 0.55*exp(-dot(ck, ck)));
  vec2 e = q - vec2(0.112, vSeed > 0.35 ? 0.275 : 0.300); if (vSeed > 0.35) { float d = abs(length(e*vec2(1.0, 1.15)) - 0.052) - 0.011; if (e.y < 0.012) d = 1.0; c = mix(c, ink, soft(d)); } else { c = mix(c, vec3(0.93), soft(length(e*vec2(1.0, 0.92)) - 0.058)); c = mix(c, ink, soft(length(e - vec2(-0.006, 0.0)) - 0.036)); c = mix(c, vec3(1.0), soft(length(e - vec2(0.008, 0.015)) - 0.010)); }
  vec2 b = q - vec2(0.115, 0.405 + 0.012*vOpen); c = mix(c, ink*1.6, soft(max(abs(b.x) - 0.070, abs(b.y + b.x*b.x*4.0) - 0.0155)));
  vec2 m = p - vec2(0.0, 0.128); float mo = 0.030 + 0.042*vOpen, lip = max(length(vec2(m.x/0.105, min(m.y, 0.0)/mo)) - 1.0, m.y/0.05)*0.05; c = mix(c, vec3(0.20, 0.018, 0.025), soft(lip)); c = mix(c, vec3(0.95, 0.93, 0.88), soft(max(lip + 0.004, -m.y - 0.018))); c = mix(c, vec3(0.75, 0.16, 0.18), soft(max(lip + 0.006, length((m + vec2(0.0, mo))*vec2(0.7, 1.2)) - 0.030)));
  if (vSeed < 0.8) { float h = 0.026*(1.0 - q.x/0.16), y = p.y - 0.158 + 1.7*q.x*q.x - (vSeed < 0.4 ? 14.4*q.x*q.x*q.x : 0.0); vec3 hair = vSeed > 0.62 ? vec3(0.42, 0.40, 0.41) : ink*1.4; c = mix(c, hair, soft(max(abs(y) - h, q.x - 0.150))); } return c; }`;
const COLOR_V = '#include <color_vertex>\n{ float k = floor(aTint + 0.5); vColor.rgb *= k < 0.5 ? vec3(1.0) : k < 1.5 ? iSuit : k < 3.5 ? iSkin : k < 4.5 || (k > 6.5 && k < 7.5) ? (iCloth.r < 0.0 ? vec3(0.045, 0.033, 0.035) : iCloth) : vec3(1.0); }';
const COLOR_F = `#include <color_fragment>
float tk = floor(vTint + 0.5), spark = 0.0; if (tk > 2.5 && tk < 3.5) diffuseColor.rgb = laugh(diffuseColor.rgb);
if (tk > 0.5 && tk < 1.5 && vSeed > 0.55) { vec2 g = vec2(atan(vR.x, vR.z)*7.0, vR.y*26.0), f = fract(g) - 0.5; float h = fract(sin(dot(floor(g), vec2(12.99, 78.23)) + vSeed*40.0)*43758.5); spark = step(0.72, h)*smoothstep(0.30, 0.10, length(f)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.80, 0.42), spark*0.75); }
if (tk > 3.5 && tk < 4.5) diffuseColor.rgb *= 0.80 + 0.28*smoothstep(-0.5, 0.6, sin(vR.y*95.0 + atan(vR.x, vR.z)*2.5));`;
const EMIT = `#include <emissivemap_fragment>
{ float nv = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), fr = pow(1.0 - nv, 3.0); totalEmissiveRadiance += uGlow*(vec3(1.0, 0.72, 0.48)*fr*(0.35 + 0.65*max(0.0, normal.y))*0.30 + diffuseColor.rgb*(0.05 + 0.10*max(0.0, normal.y)) + vec3(1.0, 0.75, 0.35)*spark*0.35); if (tk > 4.5 && tk < 5.5) totalEmissiveRadiance += diffuseColor.rgb*0.22; }`;
function crowdMat(u) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }); mat.customProgramCacheKey = () => 'sf-uncles'; mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DANCE).replace('#include <color_vertex>', COLOR_V).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, dP = position; dance(dP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = dP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FACE).replace('#include <color_fragment>', COLOR_F).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = tk > 0.5 && tk < 1.5 ? 0.46 : tk > 4.5 && tk < 6.5 ? 0.25 : 0.85;').replace('#include <emissivemap_fragment>', EMIT);
  }; return mat;
}
function rackMat(u) { const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.customProgramCacheKey = () => 'sf-uncles-lamp'; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DANCE).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= aTint > 0.5 ? 2.6 + 0.5*sin(uT*9.0 + iB.x*5.0 + position.x*20.0) : 0.5;').replace('#include <begin_vertex>', 'vec3 transformed = position, nn = normal; dance(transformed, nn);'); }; return m; }
const blobMat = (u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: u, vertexShader: 'attribute vec4 iA; uniform vec4 uHole[4]; uniform vec2 uZ; varying vec2 q; void main() { q = uv*2.0 - 1.0; bool no = iA.y > uZ.x || iA.y < uZ.y; for (int i = 0; i < 4; i++) if (uHole[i].z > 0.0 && distance(iA.xy, uHole[i].xy) < uHole[i].z) no = true; gl_Position = no ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*modelViewMatrix*vec4(position*1.15 + vec3(iA.x, 0.008, iA.y), 1.0); }', fragmentShader: 'varying vec2 q; void main() { gl_FragColor = vec4(0.03, 0.01, 0.05, 0.62*pow(max(0.0, 1.0 - length(q)), 1.4)); }' });
// One geometry, many people: L is the list of dancers
function instances(g0, L) {
  const g = new THREE.InstancedBufferGeometry(), c = new THREE.Color(), f = (name, s, fn) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(fn)), s)), rgb = (h) => { if (!h) return [-1, -1, -1]; c.set(h); return [c.r, c.g, c.b]; };
  for (const k of ['position', 'normal', 'color', 'uv']) if (g0.attributes[k]) g.setAttribute(k, g0.attributes[k]); if (g0.index) g.setIndex(g0.index);
  if (g0.attributes.skinIndex) { const si = g0.attributes.skinIndex, sw = g0.attributes.skinWeight, a = new Float32Array(si.count * 3); for (let i = 0; i < si.count; i++) { a[i * 3] = SLOT[BONES[si.getX(i)]]; a[i * 3 + 1] = SLOT[BONES[si.getY(i)]]; a[i * 3 + 2] = sw.getY(i); } g.setAttribute('aSlot', new THREE.BufferAttribute(a, 3)); g.setAttribute('aTint', g0.attributes.kind); }
  f('iA', 4, (q) => [q.x, q.z, q.yaw, q.size]); f('iB', 4, (q) => [q.ph, q.type, q.tempo, q.hop]); f('iSuit', 3, (q) => rgb(q.suit)); f('iCloth', 3, (q) => rgb(q.cloth)); f('iSkin', 3, (q) => rgb(q.skin)); g.instanceCount = L.length; return g;
}
// Where everybody stands and what he dances: a grid with noise, lamp carriers along both sides, the band in between
function guests(n, [x0, x1, z0, z1], { seed, band, suits, cloths }) {
  const r = rng(seed), W = x1 - x0, H = z0 - z1, cols = Math.max(3, Math.round(Math.sqrt(n * W / H))), rows = Math.ceil(n / cols), list = [];
  for (let i = 0; i < n; i++) { const row = Math.floor(i / cols), col = i % cols, edge = col === 0 || col === cols - 1, dance = [0, 0, 1, 1, 2, 3, 4, 6][Math.floor(r() * 8)]; list.push({ x: x0 + (col + 0.5 + (row % 2 ? 0.22 : -0.22) + (edge ? 0 : (r() - 0.5) * 0.5)) * W / cols, z: z0 - (row + 0.5 + (r() - 0.5) * 0.5) * H / rows, yaw: (r() < 0.6 ? PI : 0) + (r() - 0.5) * 1.5, size: 0.93 + r() * 0.13, ph: r() * 6.28, type: edge && row % 2 ? 5 : dance, tempo: [1, 1, 1, 0.5][Math.floor(r() * 4)], hop: 0.4 + r(), suit: suits[Math.floor(r() * suits.length)], cloth: r() < 0.80 ? cloths[Math.floor(r() * cloths.length)] : null, skin: SKINS[Math.floor(r() * 5)] }); }
  const every = Math.max(3, Math.floor(n / Math.max(1, band) * 0.72)); return list.map((q, i) => { const j = (i - cols) / every; if (band < 1 || i < cols || !Number.isInteger(j) || j >= band || q.type === 5) return q; return { ...q, type: j % 3 === 2 ? 8 : 7, suit: '#c21f2c', cloth: '#c21f2c', tempo: 1, size: 1 }; }).sort((a, b) => b.z - a.z);
}
export function uncles(F, { n = 200, area = [-3.65, 3.65, -1.2, -15], near = 64, band = 16, seed = 5, suits = SUITS, cloths = TURBANS } = {}) {
  const list = guests(n, area, { seed, band, suits, cloths }), rest = list.filter((q) => q.type < 6.5), root = new THREE.Group(), u = { uT: { value: 0 }, uFace: { value: 0 }, uLook: { value: new THREE.Vector4() }, uHole: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uZ: { value: new THREE.Vector2(99, -99) }, uGlow: { value: 1 } };
  const sets = [], add = (g, m, L) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; root.add(o); sets.push([o, L]); return o; }, mat = crowdMat(u), tris = []; for (const [B, L] of [[dancer(true), rest.slice(0, near)], [dancer(false), rest.slice(near)], [bandsmanBody(), list.filter((q) => q.type > 6.5)]]) { if (!L.length) continue; add(instances(B.geometry(), L), mat, L); tris.push(`${L.length} x ${B.tris}`); }
  const R = lampRack(), carriers = list.filter((q) => q.type === 5), lamps = add(instances(R.geometry(), carriers), rackMat(u), carriers); tris.push(`${carriers.length} x ${R.tris}`); add(instances(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), list), blobMat(u), list).renderOrder = 1;
  return F.own({ root, list, tris, at(t, { look = null, lookK = 1, holes = [], face = 0, from = 99, to = -99, glow = 1, lamp = true } = {}) { root.visible = true; u.uT.value = t; u.uFace.value = face; const p = look?.head ? look.head() : look; if (p) u.uLook.value.set(p.x, p.y, p.z, lookK); else u.uLook.value.w = 0; for (let i = 0; i < 4; i++) { const h = holes[i]; u.uHole.value[i].set(h?.[0] || 0, h?.[1] || 0, h?.[2] || 0, 0); } u.uZ.value.set(from, to); u.uGlow.value = glow; for (const [o, L] of sets) { const c = L.filter((q) => q.z >= to).length; o.geometry.instanceCount = c; o.visible = c > 0; } lamps.visible &&= lamp; return this; } });
}

// ---- people for the front ------------------------------------------------------------------------------------------------------------
const FRONT = [['#8c1f58', 0, { mousSize: 1.35, mous: '#2a2024' }], ['#1f5fa8', 3, { mousSize: 1.0, mous: '#6d686e', glasses: '#2b2b33' }], ['#0f8a62', 1, { mous: null, under: '#fff3c8' }], ['#d8a02a', 4, { mousSize: 1.5, mous: '#2a2024', under: '#3a2a5e' }], ['#efe2c0', 5, { mousSize: 0.9, mous: '#a5a2a8', under: '#c2202b' }], ['#6a2f9a', 1, { mousSize: 1.3, mous: '#3a3036' }], ['#c23a2a', 3, { mous: '#2a2024', mousSize: 0.8, glasses: '#4a3626', round: true }], ['#1f8f9a', 0, { mousSize: 1.2, mous: '#8d8a90' }]];
const ball = (r) => new THREE.SphereGeometry(r, 14, 10), GOLD = '#ffd257', M = { kind: KIND.metal };
// More clothes for a person: a second skin on the same joints
export function dress(p, B, look) { const m = new THREE.SkinnedMesh(B.geometry(), skinMat(look)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.bind(p.mesh.skeleton, new THREE.Matrix4()); p.root.add(m); return p; }
const depth = (y, k) => 0.182 + 0.105 * k * Math.exp(-(((y - 1.03) / 0.20) ** 2)); // how far the belly comes out at this height
// A long wedding coat with a belly, gold down the front, a high collar and a rose. k: size of the belly
function coat(B, c, k = 1, { seg = 24 } = {}) {
  const row = (y, w, db, b) => ({ y, w, df: depth(y, k) + 0.014, db, p: 2.7, b }); B.loft([row(0.66, 0.290, 0.205, 'hips'), row(0.80, 0.274, 0.196, 'hips'), row(0.93, 0.270, 0.190, ['hips', 'torso', 0.6]), row(1.06, 0.272, 0.190, ['torso', 'chest', 0.2]), row(1.20, 0.282, 0.194, ['torso', 'chest', 0.6]), row(1.34, 0.294, 0.200, 'chest'), row(1.43, 0.290, 0.190, 'chest'), { y: 1.50, w: 0.20, df: 0.150, db: 0.155, b: 'chest' }, { y: 1.53, w: 0.125, d: 0.125, b: 'chest' }], { color: c, seg, sub: 2 });
  const bone = (y) => (y > 1.22 ? 'chest' : y > 0.92 ? 'torso' : 'hips'), z = (y) => depth(y, k) + 0.020 - Math.max(0, y - 1.36) * 0.55; for (const s of [1, -1]) for (const [a, b] of [[0.68, 0.92], [0.92, 1.22], [1.22, 1.49]]) B.tube([0, 0.5, 1].map((q) => { const y = lerp(a, b, q); return [s * (0.044 + (y > 1.3 ? (y - 1.3) * 0.12 : 0)), y, z(y)]; }), 0.0085, bone((a + b) / 2), GOLD, { ...M, seg: 5 });
  for (let i = 0; i < 7; i++) { const y = 0.90 + i * 0.090; B.geo(new THREE.SphereGeometry(0.0145, 8, 6), bone(y), '#ffe9a0', { at: [0, y, z(y) + 0.004], ...M }); } B.geo(new THREE.TorusGeometry(0.122, 0.020, 6, 20), 'chest', GOLD, { at: [0, 1.525, 0.004], rot: [PI / 2 + 0.12, 0, 0], ...M });
  B.geo(ball(0.034), 'chest', '#e8203f', { at: [0.150, 1.375, 0.200], scale: [1, 1, 0.7] }); B.geo(ball(0.020), 'chest', '#ff6f86', { at: [0.150, 1.380, 0.222] }); B.geo(new THREE.ConeGeometry(0.024, 0.07, 6), 'chest', '#3f8f4a', { at: [0.158, 1.325, 0.200], rot: [PI, 0, 0.1] }); return B;
}
// uncle(K, 0..7): a person for the front row, voice 'x'. change as in cast; {turban: false} without one
export function uncle(F, i = 0, { turban: tb = true, ...change } = {}) {
  const [top, cl, more] = FRONT[i % FRONT.length], look = { voice: 'x', cap: null, whistle: false, belly: 0, pocket: false, wear: 'blazer', top, pants: top, bottom: 'trousers', tie: top, sleeve: 'long', skin: SKINS[(i * 2 + 1) % 5], brow: '#2a2024', hair: '#2a2024', hairdo: tb ? 'turban' : 'buzz', cloth: TURBANS[cl], dark: 0.12, eye: 0.88, size: 0.99 + (i % 3) * 0.025, seed: i, ...more, ...change }, p = cast(F, 'guard', look); dress(p, coat(new Flesh({ lite: !!look.lite }), top, 0.8 + (i % 3) * 0.3), look); p.dance = (t, name, ph = 0, o = {}) => danceWith(p, t, name, ph, o); return p;
}
// Numbers of a dance for one full person: {pose, arms, add}; name: bhangra, bulb, clap, shimmy, pump, plane, light. k: how much the body follows
export function danceOf(t, name = 'bhangra', ph = 0, k = 1) {
  const w = t * TAU + ph, s = Math.sin(w), s2 = Math.sin(w * 2 + ph), c = Math.cos(w), a = (x, y, z, e, more = {}) => ({ a: [x, y, z], e, p: -1.2, w: 0, g: 0.15, i: 0.05, t: 0.1, ...more }), l = Math.max(0, s), r = Math.max(0, -s), up = 0.5 + 0.5 * s, fist = { i: 0, g: 0.9 }, clap = a(2.3, lerp(-0.2, 0.42, 0.5 + 0.5 * Math.cos(w * 2)), -0.22, 0.8, { p: 0, g: 0 }), bulb = { p: 2 * s2, g: 0.5, i: 0.4 };
  const A = { bhangra: [a(2.62 + 0.22 * s, 0.42, 0, 0.35 + 0.3 * Math.abs(s), fist), a(2.62 - 0.22 * s, 0.42, 0, 0.35 + 0.3 * Math.abs(c), fist)], bulb: [a(lerp(1.0, 2.7, up), 0.5, 0, 0.5, bulb), a(lerp(2.7, 1.0, up), 0.5, 0, 0.5, bulb)], clap: [clap, clap], shimmy: [a(0.35, 1.2, 0, 1.2 + 0.4 * s2), a(0.35, 1.2, 0, 1.2 - 0.4 * s2)], pump: [a(0.45, 0.45, -0.4, 1.55), a(2.35 + 0.35 * s2, 0.25, 0, 0.3 + 0.9 * Math.max(0, s2), { i: 0, g: 1 })], plane: [a(0.2, 1.45 + 0.25 * s, 0, 0.18), a(0.2, 1.45 - 0.25 * s, 0, 0.18)], light: [a(2.72, 0.1, 0, 0.48), a(2.72, 0.1, 0, 0.48)] }[name]; if (!A) throw new Error(`no dance "${name}"`); const q = name === 'light' ? 0.25 : k;
  return { pose: 'stand', arms: { L: A[0], R: A[1] }, add: { hipL: l * 0.7 * q, kneeL: l * 1.2 * q, hipR: r * 0.7 * q, kneeR: r * 1.2 * q, roll: -0.11 * s * q, twist: (name === 'shimmy' ? 0.24 * s2 : 0.10 * c) * q, headZ: 0.13 * s * q, headX: (-0.06 + 0.08 * Math.abs(c)) * q, hipRoll: 0.05 * s * q, lift: 0.045 * Math.abs(c) * q } };
}
// p.dance(t, 'bhangra', phase, {x, z, yaw, ...}): at() with a dance and with arms that reach over the turban
export function danceWith(p, t, name = 'bhangra', ph = 0, { body: k = 1, long = 1.38, add = {}, arms = {}, ...o } = {}) { const d = danceOf(t, name, ph, k), sum = { ...d.add }; for (const [n, v] of Object.entries(add)) sum[n] = (sum[n] || 0) + v; p.at(t, { face: 'laugh', ...d, ...o, arms: { ...d.arms, ...arms }, add: sum }); if (!o.hands) for (const s of ['L', 'R']) { p.bone['arm' + s].scale.set(1, long, 1); p.bone['hand' + s].scale.set(1, 1 / long, 1); } p.root.updateMatrixWorld(true); return p; }
export const aunty = (F, change = {}) => cast(F, 'maa', { voice: 'x', tape: false, top: '#d8345f', trim: '#ffcf3a', blouse: '#0f8a62', skin: '#c08a5e', hair2: '#4a3a40', eye: 0.98, ...change });
// The bandmaster: red jacket, gold cords over the chest, cap with a plume
export function bandmaster(F, { lite = false, ...change } = {}) {
  const look = { voice: 'x', lite, whistle: false, belly: 0, pocket: false, wear: 'blazer', under: '#c21f2c', tie: '#c21f2c', top: '#c21f2c', pants: '#f7ecd0', bottom: 'trousers', cap: '#c21f2c', hair: '#1c1416', hairdo: 'buzz', brow: '#1c1416', mous: '#1c1416', mousSize: 1.55, skin: '#a56b43', dark: 0.1, eye: 0.96, size: 1.0, seed: 3, ...change }, p = cast(F, 'guard', look), B = coat(new Flesh(), look.top, 0.75);
  for (let i = 0; i < 5; i++) { const y = 1.02 + i * 0.080, z = depth(y, 0.75) + 0.018 - Math.max(0, y - 1.36) * 0.5, w = 0.150 + i * 0.012; B.tube([[-w, y + 0.016, z - 0.050], [-w * 0.5, y - 0.006, z - 0.006], [0, y - 0.018, z + 0.010], [w * 0.5, y - 0.006, z - 0.006], [w, y + 0.016, z - 0.050]], 0.0135, y > 1.2 ? 'chest' : 'torso', GOLD, { ...M, seg: 12 }); for (const s of [1, -1]) B.geo(new THREE.SphereGeometry(0.020, 7, 5), y > 1.2 ? 'chest' : 'torso', '#ffe9a0', { at: [s * w, y + 0.016, z - 0.048], ...M }); }
  for (const s of [1, -1]) { B.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.030, 12), 'chest', GOLD, { at: [s * 0.265, 1.500, 0], rot: [0, 0, s * -0.22], ...M }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; B.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.085, 5), 'chest', '#ffc22e', { at: [s * 0.27 + Math.cos(a) * 0.088, 1.462 - Math.cos(a) * 0.018, Math.sin(a) * 0.088], ...M }); } }
  B.lock(V(0, HY + 0.62, 0.27), V(0, HY + 0.86, 0.33), V(0.02, HY + 0.95, 0.18), 0.052, '#fff3d0', { flat: 0.8, tip: 0.4 }); B.geo(new THREE.TorusGeometry(0.303, 0.014, 5, 20), 'head', GOLD, { at: [0, HY + 0.475, 0.0], rot: [PI / 2, 0, 0], scale: [1, 0.92, 1], ...M }); return dress(p, B, look);
}

// ---- things ----------------------------------------------------------------------------------------------------------------------------
const make = (F, P, more = {}) => { const g = new THREE.Group(); g.add(P.mesh()); return F.own(Object.assign(g, { root: g, g }, more)); };
// A turban for anybody. worn(person) puts it on for good; at({up, slide, tilt, x, sway}) in the space of the head
export function turban(F, cloth = '#ff5f95', { size = 1.06, fan = true } = {}) {
  const B = new Flesh(), S = new Flesh(); HAIR.turban(B, { cloth }); if (fan) { for (let i = 0; i < 7; i++) { const a = lerp(-0.75, 0.75, i / 6) - 0.25; B.lock(V(-0.09 + i * 0.006, HY + 0.62, 0.12), V(-0.09 + Math.sin(a) * 0.11, HY + 0.72, 0.13), V(-0.10 + Math.sin(a) * 0.20, HY + 0.68 + Math.cos(a) * 0.13, 0.09), 0.040, i % 2 ? '#ffd257' : cloth, { kind: 0, flat: 0.25, tip: 1.3 }); } B.ball(0.036, 'head', '#ffd257', { at: [-0.075, HY + 0.545, 0.285], kind: KIND.metal }); B.ball(0.020, 'head', '#e8402f', { at: [-0.075, HY + 0.545, 0.318], kind: KIND.gloss }); }
  S.lock(V(0.05, HY + 0.42, -0.27), V(0.08, HY + 0.10, -0.36), V(0.10, HY - 0.30, -0.27), 0.062, cloth, { kind: 0, flat: 0.3, tip: 1.0 }); const root = new THREE.Group(), g = new THREE.Group(), tail = new THREE.Group(), mat = skinMat({}); for (const [f, parent] of [[B, g], [S, tail]]) { const m = new THREE.Mesh(f.geometry(), mat); m.castShadow = m.receiveShadow = true; m.position.y = -HY; parent.add(m); } g.add(tail); root.add(g); g.scale.setScalar(size);
  const o = { root, g: root, at({ up = 0, slide = 0, tilt = 0, x = 0, sway = 0 } = {}) { root.visible = true; g.position.set(x, -0.155 * slide - (size - 1) * 0.42 + up, slide * 0.035); g.rotation.set(slide * 0.16, 0, tilt, 'YXZ'); tail.rotation.set(sway * 0.3, 0, sway, 'YXZ'); return o; }, worn(p) { p.bone.head.add(root); root.position.set(0, 0, 0); return o; } }; o.at(); return F.own(o);
}
// Mouthpiece at the origin, bell along the way, 0.62 long
export function trumpet(F) {
  const P = new Paint(), c = '#f2b72c', o = { grain: 5, n: 10 }; P.lathe([[0.016, 0], [0.020, 0.012], [0.010, 0.030], [0.008, 0.055]], 0, 0, 0, '#e8edf2', { rx: PI / 2, grain: 5, n: 14 }); P.cyl(0.010, 0.012, 0.34, 0, 0, 0.21, c, { ...o, rx: PI / 2 }); P.lathe([[0.012, 0], [0.015, 0.10], [0.024, 0.17], [0.045, 0.215], [0.085, 0.245], [0.125, 0.258], [0.128, 0.262], [0.120, 0.262], [0.080, 0.250], [0.040, 0.220], [0.018, 0.17]], 0, 0, 0.36, '#ffcf4a', { rx: PI / 2, grain: 5, n: 34 });
  P.tube([V(0, 0, 0.40), V(0, -0.02, 0.45), V(0, -0.085, 0.45), V(0, -0.105, 0.40), V(0, -0.105, 0.14), V(0, -0.085, 0.10), V(0, -0.02, 0.10), V(0, 0, 0.14)], 0.011, c, { ...o, seg: 40 }); for (let i = 0; i < 3; i++) { const z = 0.20 + i * 0.045; P.cyl(0.018, 0.018, 0.115, 0, -0.045, z, '#ffdf80', o); P.cyl(0.006, 0.006, 0.04, 0, 0.03, z, '#e8edf2', o); P.cyl(0.015, 0.015, 0.008, 0, 0.052, z, '#fff', o); }
  const t = make(F, P); t.aim = (p, way, roll = 0) => { t.visible = true; t.position.copy(p); t.lookAt(p.clone().add(way)); t.rotateZ(roll); t.updateMatrixWorld(true); return t; }; return t;
}
// Drum along x, 0.55 long
export function dhol(F) { const P = new Paint(), o = { rz: PI / 2, n: 28 }; P.lathe([[0.150, -0.26], [0.190, -0.12], [0.205, 0], [0.190, 0.12], [0.150, 0.26]], 0, 0, 0, '#c2202b', o); for (const s of [1, -1]) { P.cyl(0.166, 0.166, 0.034, s * 0.255, 0, 0, '#ffd257', { ...o, grain: 5 }); P.cyl(0.150, 0.150, 0.010, s * 0.276, 0, 0, '#f7ecd0', o); P.cyl(0.060, 0.060, 0.012, s * 0.277, 0, 0, '#2b2226', o); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = a + TAU / 24, q = (x, w, r) => V(x, Math.sin(w) * r, Math.cos(w) * r); P.tube([q(-0.25, a, 0.160), q(0, (a + b) / 2, 0.212), q(0.25, b, 0.160)], 0.006, '#fff3d0', { seg: 6, n: 4 }); } return make(F, P); }
// Along y; the drum end is up
export function stick(F) { const P = new Paint(); P.cyl(0.013, 0.009, 0.40, 0, 0, 0, '#d9b071', { grain: 2, n: 10 }); P.ball(0.024, 0, 0.21, 0, '#fff3d0', { n: 12 }); P.cyl(0.015, 0.015, 0.09, 0, -0.15, 0, '#c2202b', { n: 10 }); return make(F, P); }
// Along y, the head is up: head() is its middle in the world
export function microphone(F) { const P = new Paint(); P.cyl(0.017, 0.024, 0.17, 0, 0, 0, '#23242e', { grain: 5, n: 20 }); P.cyl(0.026, 0.030, 0.03, 0, 0.098, 0, '#23242e', { grain: 5, n: 20 }); P.cyl(0.031, 0.031, 0.012, 0, 0.115, 0, '#ffd257', { grain: 5, n: 22 }); P.ball(0.040, 0, 0.146, 0, (p) => (Math.sin(p.x * 420) * Math.sin(p.y * 420) * Math.sin(p.z * 420) > 0 ? '#b9bfcc' : '#7d838f'), { grain: 5, n: 26 }); P.cyl(0.018, 0.018, 0.03, 0, -0.10, 0, '#c2202b', { n: 14 }); P.box(0.012, 0.03, 0.01, 0, 0.03, 0.024, '#e8584a', { r: 0.003 }); const m = make(F, P); m.head = () => m.localToWorld(V(0, 0.146, 0)); return m; }
export function shoe(F, c = '#241a16') { const P = new Paint(); P.box(0.105, 0.030, 0.29, 0, 0.018, 0.01, '#5b3a24', { r: 0.012 }); P.ball(0.062, 0, 0.055, 0.075, c, { sx: 0.88, sy: 0.72, sz: 1.35, grain: 4, n: 18 }); P.box(0.092, 0.080, 0.14, 0, 0.066, -0.055, c, { r: 0.030, grain: 4 }); P.cyl(0.034, 0.036, 0.012, 0, 0.108, -0.055, '#c98a5e', { sz: 1.5, n: 16 }); return make(F, P); }
// Petals: at(t, {from: point, way, age, spread, fall}) thrown from a point, or at(t, {box: [x, y, z, w, h, d]}) they fall for ever. k: how many
export function petals(F, n = 60, { seed = 4, colors = ['#ff9a1f', '#ffc52e', '#ff5f95', '#ffae2b'], size = 0.045 } = {}) {
  const r = rng(seed), g = new THREE.PlaneGeometry(1, 1.35, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * (p.getX(i) ** 2 + 0.4 * p.getY(i) ** 2)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide, emissive: '#ff8a20', emissiveIntensity: 0.12 }), n), Q = Array.from({ length: n }, () => Array.from({ length: 8 }, r)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(); Q.forEach((a, i) => m.setColorAt(i, c.set(colors[Math.floor(a[7] * colors.length)]))); m.frustumCulled = false;
  const falling = (a, t, [x, y, z, w, h, d]) => { const f = (a[1] + t * (0.32 + 0.22 * a[3]) / h) % 1; return V(x + a[0] * w + 0.18 * Math.sin(t * 1.3 + a[4] * 20), y + h * (1 - f), z + a[2] * d + 0.14 * Math.cos(t * 1.1 + a[5] * 20)); };
  const thrown = (a, s, from, way, spread, fall, floor) => { const v = V((a[0] - 0.5) * 1.7, 0.9 + a[1] * 1.3, (a[2] - 0.5) * 1.7).multiplyScalar(spread).add(way), drag = (1 - Math.exp(-s * 2.2)) / 2.2, P = from.clone().addScaledVector(v, drag); P.y = Math.max(floor, P.y - fall * 0.42 * (s - drag) + 0.03 * Math.sin(s * 6 + a[3] * 9)); P.x += 0.05 * Math.sin(s * 4 + a[4] * 20) * s; return P; };
  return F.own(Object.assign(m, { root: m, g: m, at(t, { from = null, way = V(0, 0.6, 1), age = 0, spread = 1, fall = 1.5, floor = 0.01, box = null, k = 1 } = {}) { m.visible = true; Q.forEach((a, i) => { const s = age - a[6] * 0.12, live = i / n < k && (box || s > 0), S = live ? size * (0.7 + a[5] * 0.6) : 0, P = box ? falling(a, t, box) : thrown(a, Math.max(0, s), from, way, spread, fall, floor); m.setMatrixAt(i, M.compose(P, q.setFromEuler(E.set(a[3] * 6 + t * (2 + a[4] * 3), a[4] * 6 + t * 1.5, a[5] * 6 + t * 2)), V(S, S, S))); }); m.instanceMatrix.needsUpdate = true; return m; } }));
}
// Four wheels, an amplifier and six horns. at(t, {x, z, yaw, k: how loud 0..1}); horn(i): a point in front of bell i in the world
export function hornCart(F, { text = 'TESTING 1 2 3' } = {}) {
  const g = new THREE.Group(), P = new Paint(), H = new Paint(), steel = '#9aa3ab', horns = []; P.box(1.70, 0.10, 0.90, 0, 0.62, 0, '#b9763a', { grain: 1 }); for (const s of [-1, 1]) { P.box(1.70, 0.24, 0.05, 0, 0.78, s * 0.43, '#1f7a74', { r: 0.01 }); for (const x of [-0.55, 0.55]) { P.add(new THREE.TorusGeometry(0.28, 0.032, 8, 26), '#26262c', { x, y: 0.31, z: s * 0.50 }); for (let i = 0; i < 4; i++) P.box(0.52, 0.018, 0.018, x, 0.31, s * 0.50, '#cfd5da', { rz: i * PI / 4, grain: 5 }); P.cyl(0.05, 0.05, 0.08, x, 0.31, s * 0.50, '#ffd257', { rx: PI / 2, grain: 5 }); } }
  P.tube([V(-0.85, 0.66, -0.34), V(-1.25, 0.95, -0.34), V(-1.32, 0.98, 0), V(-1.25, 0.95, 0.34), V(-0.85, 0.66, 0.34)], 0.022, steel, { grain: 5 }); P.box(0.62, 0.42, 0.44, -0.40, 0.90, 0, '#2b2b33', { r: 0.02 }); for (let i = 0; i < 4; i++) P.cyl(0.030, 0.030, 0.02, -0.62 + i * 0.145, 0.98, 0.225, i % 2 ? '#ffd257' : '#e8584a', { rx: PI / 2 }); P.box(0.40, 0.30, 0.34, 0.22, 0.84, 0, '#c2202b', { r: 0.03 }); P.cyl(0.032, 0.032, 2.0, 0, 1.62, 0, steel, { grain: 5 }); for (const y of [1.72, 2.36]) P.box(1.30, 0.045, 0.045, 0, y, 0.04, steel, { grain: 5 });
  for (const y of [1.72, 2.36]) for (const x of [-0.58, 0, 0.58]) { const ry = x * 0.45, s = Math.sin(ry), c = Math.cos(ry), o = { rx: PI / 2, ry, grain: 5, n: 26 }; H.lathe([[0.045, -0.10], [0.050, 0.02], [0.085, 0.16], [0.160, 0.27], [0.265, 0.335], [0.275, 0.345], [0.262, 0.345], [0.150, 0.275], [0.060, 0.16]], x, y, 0.08, '#d5dbe0', o); H.cyl(0.075, 0.075, 0.14, x - s * 0.10, y, 0.08 - c * 0.10, '#3c4754', o); H.ball(0.045, x + s * 0.24, y, 0.08 + c * 0.24, '#e8584a', { n: 12 }); horns.push(V(x + s * 0.36, y, 0.08 + c * 0.36)); }
  const sign = board(1.30, 0.26, (q, w, h) => { q.fillStyle = '#c2202b'; q.fillRect(0, 0, w, h); q.strokeStyle = '#ffd257'; q.lineWidth = 8; q.strokeRect(6, 6, w - 12, h - 12); q.font = `800 ${h * 0.6}px "Baloo 2"`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff3d0'; q.fillText(text, w / 2, h * 0.55, w * 0.9); }, { px: 768, glow: 0.35 }), hm = H.mesh(); sign.position.set(0, 1.27, 0.24); g.add(P.mesh(), sign, hm);
  return F.own({ root: g, g, horns, at(t, { x = 0, z = 0, yaw = 0, k = 0 } = {}) { g.visible = true; g.position.set(x, 0, z); g.rotation.y = yaw; hm.position.z = k * 0.012 * Math.sin(t * 90); g.updateMatrixWorld(true); return this; }, horn: (i) => g.localToWorld(horns[i].clone()) });
}
