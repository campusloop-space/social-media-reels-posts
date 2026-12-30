// Eyes, lids, beak and feet of the bird.
import * as THREE from 'three';
import { V, lerp, clamp, ss, smooth } from '/lib.js';
import { HEAD, NECK, normalAt, sdf } from './beings-birdshape.js';

export const EYE_R = 1.3;
const surface = (dir) => { let a = 0, b = 8; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (sdf(HEAD.clone().addScaledVector(dir, m)) > 0) b = m; else a = m; } return HEAD.clone().addScaledVector(dir, a); };
export function eyeFrame(side) { const n = V(side * 0.52, -0.03, 0.85).normalize(), s = surface(n), z = normalAt(s).multiplyScalar(0.55).add(V(0, 0.03, 0.45)).normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return { at: s.addScaledVector(z, -EYE_R * 0.66), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; }

const BALL = /* glsl */`{ vec3 d = normalize(vD), g = uGaze; float ca = dot(d, g), a = acos(clamp(ca, -1.0, 1.0)); vec3 p = d - g*ca; float up = dot(normalize(p + 1e-5), vec3(0.0, 1.0, 0.0)), side = atan(p.x, p.y);
    float fib = 0.5 + 0.5*sin(side*46.0 + sin(side*17.0)*2.0 + a*9.0), R = 0.93, pu = uPupil, k = clamp((a - pu)/(R - pu), 0.0, 1.0);
    vec3 deep = uIris[0], mid = uIris[1], lit = uIris[2]; vec3 c = mix(deep, mid, smoothstep(0.0, 0.45, k)); c = mix(c, lit, smoothstep(0.35, -0.85, up)*smoothstep(0.05, 0.4, k)*(1.0 - smoothstep(0.75, 1.0, k))*0.95); c *= 0.82 + 0.3*fib*(1.0 - k*0.4); c = mix(c, deep*0.35, smoothstep(0.72, 0.97, k)); c *= mix(1.0, 0.45, smoothstep(0.1, 0.9, up*sin(a)*1.5));
    float w = fwidth(a) + 0.012; c = mix(vec3(0.012, 0.008, 0.02), c, smoothstep(pu - w, pu + w, a)); c = mix(c, vec3(0.05, 0.022, 0.012), smoothstep(R - w, R + w, a));
    diffuseColor.rgb = c*0.75; vec3 gv = normalize(vGaze), n0 = normalize(vNormal); vec3 h1 = normalize(gv + vec3(-0.30, 0.36, 0.12)), h2 = normalize(gv + vec3(0.28, -0.34, 0.1)), h3 = normalize(gv + vec3(0.02, 0.46, 0.1));
    float s1 = acos(clamp(dot(n0, h1), -1.0, 1.0)), s2 = acos(clamp(dot(n0, h2), -1.0, 1.0)), s3 = acos(clamp(dot(n0, h3), -1.0, 1.0)); float li = smoothstep(0.235, 0.205, s1) + 0.75*smoothstep(0.105, 0.075, s2) + 0.55*smoothstep(0.07, 0.045, s3);
    vec2 q = p.xy*9.0; vec2 id = floor(q); float hs = fract(sin(dot(id, vec2(41.3, 289.1)))*45758.5), st = step(0.72, hs)*smoothstep(0.16, 0.02, length(fract(q) - 0.5))*smoothstep(pu*0.4, pu, a)*(1.0 - smoothstep(0.7, 0.9, a))*(0.5 + 0.5*sin(uTime*2.0 + hs*50.0));
    totalEmissiveRadiance += c*uLit + min(li, 1.0)*vec3(1.0, 0.99, 0.95)*uShine + st*uStars*vec3(1.0, 0.85, 0.5)*1.5 + uWet*vec3(0.5, 0.75, 1.0)*smoothstep(-0.35, -0.75, p.y)*0.35; }`;
// stereographic picture of the eye: the lids close over a round window of radius 0.6
const LID = /* glsl */`{ vec3 d = normalize(vD); vec2 q = d.xy/(1.0 + d.z); float bendy = uLid.z*q.x*q.x + uLid.w*q.x, shut = -0.14 + bendy, R0 = uRound; float top = shut + uLid.x*(R0 - shut + 0.12), low = shut - uLid.y*(R0 + shut + 0.1);
    float s = max(length(q) - R0, max(q.y - top, low - q.y)); if (d.z > -0.2 && s < 0.0) discard;
    float upper = smoothstep(-0.1, 0.25, q.y - mix(shut, 0.0, uLid.x)), lash = mix(0.045, 0.065 + 0.12*smoothstep(0.1, 0.7, q.x*uSide), upper); float closed = 1.0 - smoothstep(0.02, 0.2, max(uLid.x, uLid.y)); lash = mix(lash, 0.06, closed);
    float e = fwidth(s) + 0.01; vec3 c = mix(uInk, uSkinC, smoothstep(lash - e, lash + e, s)); c = mix(c, uShade, smoothstep(0.16, 0.42, s)*0.85); c *= 1.0 - 0.35*smoothstep(0.3, 0.5, s);
    diffuseColor.rgb = c; roughnessFactor = mix(0.35, 0.7, smoothstep(lash, lash + 0.05, s)); totalEmissiveRadiance += c*0.1; }`;

export class Eye {
  constructor(side, C) {
    const g = new THREE.SphereGeometry(EYE_R, 40, 30), f = eyeFrame(side), U = this.U = { uGaze: { value: V(0, 0, 1) }, uPupil: { value: 0.4 }, uIris: { value: C.iris.map((c) => new THREE.Color(c)) }, uShine: { value: 1.5 }, uLit: { value: 0.35 }, uWet: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 }, uLid: { value: new THREE.Vector4(1, 1, 0, 0) }, uSide: { value: side }, uRound: { value: 0.6 }, uInk: { value: new THREE.Color(C.ink) }, uSkinC: { value: new THREE.Color(C.lid) }, uShade: { value: new THREE.Color(C.lidShade) } };
    this.g = new THREE.Group(); this.g.position.copy(f.at).sub(NECK); this.g.quaternion.copy(f.q); this.side = side;
    const ball = new THREE.MeshStandardMaterial({ roughness: 0.06, envMapIntensity: 1.4 }), lid = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
    const add = (m, key, extra, head) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD, vGaze; uniform vec3 uGaze;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = position; vGaze = normalMatrix*uGaze;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD, vGaze; ' + head).replace('#include <emissivemap_fragment>', extra); }; m.customProgramCacheKey = () => key; };
    add(ball, 'birdeye', BALL, 'uniform vec3 uGaze, uIris[3]; uniform float uPupil, uShine, uLit, uWet, uStars, uTime;'); add(lid, 'birdlid', LID, 'uniform vec4 uLid; uniform float uSide, uRound; uniform vec3 uInk, uSkinC, uShade;');
    this.ball = new THREE.Mesh(g, ball); this.lid = new THREE.Mesh(new THREE.SphereGeometry(EYE_R * 1.045, 44, 34), lid); this.lid.scale.z = 1.02; this.g.add(this.ball, this.lid);
    this.lash = new THREE.Group(); this.g.add(this.lash); const ink = new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.5 }); // three lashes on the outer corner
    [[0.62, 0.5], [0.84, 0.62], [1.06, 0.5]].forEach(([a, l]) => { const o = new THREE.Mesh(new THREE.ConeGeometry(0.055, l, 6).translate(0, l / 2, 0), ink), d = V(Math.sin(a) * side, Math.cos(a), 0); o.position.copy(d).multiplyScalar(EYE_R * 0.93).add(V(0, 0, EYE_R * 0.42)); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().add(V(side * 0.25, 0.1, 0.35)).normalize()); this.lash.add(o); });
    this.g.traverse((o) => { o.frustumCulled = false; });
  }
  // open and low: how far the upper and the lower lid are away; bend + makes a smile line, tilt + is angry; gaze: right, up
  at({ open = 1, low = 1, bend = 0, tilt = 0, pupil = 0.4, gx = 0, gy = 0, stars = 0, wet = 0, shine = 1.5, lit = 0.35, t = 0 }) { const U = this.U; this.lash.rotation.x = clamp(1 - open, 0, 1) * 0.95; U.uLid.value.set(open, low, bend, tilt * this.side); U.uPupil.value = pupil; U.uGaze.value.set(clamp(gx, -0.3, 0.3), clamp(gy, -0.25, 0.25), 1).normalize(); U.uStars.value = stars; U.uWet.value = wet; U.uShine.value = shine; U.uLit.value = lit; U.uTime.value = t; }
}

// A horn swept along an arc: rows of rounded cross-sections, wide at the face and sharp at the tip.
function horn({ n = 22, m = 18, turn, R, wide, high, keel, from, tipIn = 0, colors, belly = 0.5 }) {
  const pos = [], colr = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = k * turn, cy = from.y - R * (1 - Math.cos(a)) * 1.0, cz = from.z + R * Math.sin(a) - tipIn * k * k, ny = Math.cos(a), nz = Math.sin(a), w = wide * Math.pow(1 - k, 0.62) * (1 - 0.12 * k) + 0.03, h = high * Math.pow(1 - k, 0.55) + 0.03;
    for (let j = 0; j <= m; j++) { const b = j / m * Math.PI * 2, sx = Math.sin(b), sy = Math.cos(b), up = sy > 0 ? 1 : belly, x = w * Math.sign(sx) * Math.pow(Math.abs(sx), 0.92), y = h * up * (sy > 0 ? Math.pow(sy, keel) : sy); pos.push(x, cy + ny * y, cz + nz * y); c.copy(colors(k, sy)); colr.push(c.r, c.g, c.b); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function beak(C) {
  const g = new THREE.Group(), face = V(0, 10.85, 4.35).sub(NECK), mix = (list, k) => { const x = clamp(k) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return new THREE.Color(list[i]).lerp(new THREE.Color(list[i + 1]), x - i); };
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: '#ff6a3a', emissiveIntensity: 0.03, side: THREE.DoubleSide });
  const upper = new THREE.Group(), lower = new THREE.Group(); upper.position.copy(face); lower.position.copy(face).add(V(0, -0.62, -0.1)); g.add(upper, lower);
  const u = new THREE.Mesh(horn({ turn: 1.95, R: 1.42, wide: 1.12, high: 0.92, keel: 0.82, from: V(0, 0.18, -0.25), tipIn: 0.22, belly: 0.62, colors: (k, up) => mix(C.beak, k * 1.02).lerp(new THREE.Color(C.beakLit), Math.max(0, up) ** 3 * 0.35 * (1 - k)) }), m);
  const l = new THREE.Mesh(horn({ turn: 1.0, R: 1.25, wide: 0.82, high: 0.42, keel: 1, from: V(0, 0, -0.35), tipIn: 0.1, belly: 1.1, colors: (k) => mix(C.beakLow, k) }), m); l.scale.set(1, 1, 0.92);
  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), new THREE.MeshStandardMaterial({ color: C.cere, roughness: 0.55 })); cere.scale.set(1.5, 0.5, 0.75); cere.position.set(0, 0.86, 0.12);
  const hole = new THREE.MeshBasicMaterial({ color: '#3a1420' }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), hole); o.position.set(s * 0.33, 0.95, 0.44); o.scale.set(1.2, 0.8, 0.5); upper.add(o); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), new THREE.MeshStandardMaterial({ color: '#7a1c34', roughness: 0.5 })); mouth.scale.set(1.0, 0.5, 1.0); mouth.position.set(0, 0.08, 0.1); lower.add(l, mouth);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshStandardMaterial({ color: '#ff8a94', roughness: 0.4 })); tongue.scale.set(0.9, 0.5, 1.5); tongue.position.set(0, 0.24, 0.5); lower.add(tongue); upper.add(u, cere);
  u.castShadow = l.castShadow = true; return { g, at: (k) => { lower.rotation.x = k * 0.72; lower.position.y = face.y - 0.62 - k * 0.12; upper.rotation.x = -k * 0.2; }, tip: V(0, 9.4, 5.6) };
}

// Two feet with two toes in front and two behind; grip 1 closes them around a branch of the given radius, 0 lays them flat.
export function feet(C) {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: C.foot, roughness: 0.65 }), nail = new THREE.MeshStandardMaterial({ color: C.nail, roughness: 0.35 }), bone = new THREE.CapsuleGeometry(0.27, 0.62, 5, 10).translate(0, 0.31, 0), claw = new THREE.ConeGeometry(0.17, 0.62, 8).translate(0, 0.31, 0), legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(), shank = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.3, 5, 10).translate(0, 0.9, 0), skin), toes = []; leg.position.set(s * 1.35, 0, 0.25); leg.add(shank); g.add(leg);
    for (const [yaw, len] of [[0.3 * s, 1], [-0.22 * s, 0.85], [Math.PI - 0.35, 0.8], [Math.PI + 0.35, 0.7]]) { const a = new THREE.Group(), j = [a]; a.rotation.order = 'YXZ'; a.rotation.y = yaw; a.position.y = 0.26; leg.add(a); let cur = a; for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(i < 2 ? bone : claw, i < 2 ? skin : nail); o.scale.set(1 - i * 0.12, len, 1 - i * 0.12); cur.add(o); if (i < 2) { const nx = new THREE.Group(); nx.position.y = 0.72 * len; cur.add(nx); j.push(nx); cur = nx; } } toes.push(j); }
    legs.push({ leg, toes });
  }
  g.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { g, at: ({ grip = 1, tuck = 0, radius = 0.7 }) => legs.forEach(({ leg, toes }) => { leg.position.y = tuck * 1.7; leg.position.z = 0.25 - tuck * 1.6; leg.rotation.x = tuck * 1.5; const bend = lerp(0.12, clamp(0.95 / Math.max(0.6, radius), 0.4, 1.15), grip); toes.forEach((j) => { j[0].rotation.x = Math.PI / 2 + lerp(0.02, 0.28, grip); j[1].rotation.x = bend; j[2].rotation.x = bend * (grip ? 1 : 2.2); }); }) };
}
