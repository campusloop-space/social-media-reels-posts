// The cast of the film.
//   const prince = F.own(await person(F, 'prince'));   prince, prince:gold, prince:dark, daksha, zyn, meera, veer, friend1, friend2, uncle, lyra, arjun
//   prince.at(t, { x, y, z, yaw, pose, face, look, say, walk, ... })   everything is a function of t, nothing is kept between frames
// place   x, y, z, yaw (0 looks to +z, turns to +x), floor (height of the ground, for robes and contact shadows, 0 by default)
// body    pose: a name of POSES; blend: [poseA, poseB, 0..1]; walk: metres per second (move x and z yourself, or give dist: metres gone, so that feet do not slide)
//         to stop: keep walk and dist and use blend: ['walk', 'stand', 0..1] over about 0.4 s; walk: 0 from one picture to the next is a jump
//         float: metres above the ground (floating, cast, fall), seat and table: heights for sit and write, fall: 0..1
//         lean [forwards, turn, side], nod, turn, tilt: small changes of trunk and head; hands and feet: { left: point or { to, f, n, p, c, k } } in the world:
//         to = wrist, f = way of the fingers, n = way of the palm, p = way of the elbow, c = CURLS of the five fingers, k = 0..1
// face    face: a name of FACES, [faceA, faceB, 0..1] or { sad: 0.6, soft: 0.4 }; tears 0..1, blush 0..1, blink 0..1 (otherwise by itself), spark (light in the eyes), gloom
//         look: a point, a person or a function; lookK 0..1; gaze [x, y]; say: true or F.saying('prince', t). A person who is looked at should be placed first.
// air     wind: metres per second-like strength or [x, y, z]; sea 0..1: as if under water (Daksha has 0.75)
// light   glow: 0..1 or { k, color }, rim: 0..1 or { k, color }, lit (brightness), alpha 0..1 (dissolves), stars 0..1 (daksha, zyn, lyra, arjun), gold 0..1 (prince:gold), contact 0..1
// cost    45 to 73 thousand triangles and 15 to 22 meshes each; lite: true leaves out the outlines (half of both) for people far away
// after at(): head(), hand('left'), cup() (between two cupped hands), part(bone), onFace(x, y, z), hold(thing, 'right', [x, y, z], [turns])
// twoShot(kind, t, A, B, { at, yaw, gap, a, b }) places two people together, crowd(F, n) gives cheap students; see people-two.js and people-crowd.js.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from '/lib.js';
import { LOOKS } from './people-looks.js';
import { Body } from './people-body.js';
import { Tears, mixFace, blink, speech, FACES } from './people-face.js';
import { POSES, CURLS } from './people-poses.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export { POSES, FACES, CURLS };
export { twoShot } from './people-two.js';
export { crowd } from './people-crowd.js';

export async function person(F, name, options = {}) {
  const [role, kind] = name.split(':'), make = LOOKS[role]; if (!make) throw new Error('no person ' + role + '; known: ' + Object.keys(LOOKS).join(', '));
  const look = await make(kind || options.look, options), w = look.w, seed = options.seed ?? [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % 17; return new Person(F, name, look, w, seed);
}

const SPOTS = ['L', 'R'].flatMap((s) => [['foot' + s, 0.085, 0.10], ['toeBase' + s, 0.080, 0.05], ['lowerLeg' + s, 0.11, 0.08], ['hand' + s, 0.07, 0.05]]).concat([['hips', 0.20, 0.10], ['upperChest', 0.20, 0.12], ['head', 0.13, 0.06]]);
function contact() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { spot: { value: SPOTS.map(() => new THREE.Vector4()) } }, vertexShader: 'varying vec2 q; void main() { vec4 p = vec4(position, 1.0); q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * p; }', fragmentShader: `varying vec2 q; uniform vec4 spot[${SPOTS.length}]; uniform vec4 frame; void main() { vec2 p = q * frame.zw + frame.xy; float s = 0.0; for (int i = 0; i < ${SPOTS.length}; i++) { vec2 d = (p - spot[i].xy) / max(spot[i].z, 0.01); s = max(s, 0.0) + spot[i].w * exp(-dot(d, d) * 1.6) * (1.0 - s); } gl_FragColor = vec4(0.03, 0.025, 0.06, s * 0.62); }` });
  m.uniforms.frame = { value: new THREE.Vector4() }; const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); o.frustumCulled = false; o.renderOrder = 1; o.onBeforeRender = () => { m.uniforms.frame.value.set(o.position.x, o.position.z, o.scale.x, o.scale.z); m.uniformsNeedUpdate = true; }; return o;
}

export class Person {
  constructor(F, name, look, w, seed) {
    this.name = name; this.look = look; this.w = w; this.seed = seed; this.root = this.g = w.finish(); this.rig = w.rig; this.body = new Body(w.rig, seed, w.sole()); this.body.size = look.size || 1; this.tears = new Tears(w.rig, w.faceGeo, look.tears); this.under = contact(); this.root.add(this.under); this.root.visible = false; this.F = F; this.lines = this.root.children.filter((m) => m.userData.ink);
    const names = w.faceGeo.userData.morphs; this.shape = Object.fromEntries(names.map((n, i) => [n, i])); this.base = Object.fromEntries(['uLit', 'uFloor'].map((k) => [k, w.mats.map((m) => m.uniforms[k].value)])); this.at(0, {}); this.root.visible = false;
  }
  at(t, o = {}) {
    const { root, body, w, rig, look } = this; if (look.pose && !o.pose && !o.blend && !o.walk) o = { ...o, pose: look.pose }; root.visible = true; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(1); root.updateMatrixWorld(true); body.place(o); const float = o.float ?? (['floating', 'cast'].includes(o.pose) ? look.float : 0) ?? 0;
    const sea = o.sea ?? look.sea ?? 0, wind = o.wind === undefined ? null : typeof o.wind === 'number' ? V(-o.wind, 0.02 * o.wind, -0.25 * o.wind) : (o.wind.isVector3 ? o.wind.clone() : V(...o.wind)); if (wind) wind.applyQuaternion(body.turnIn); let fly = null;
    if (o.walk) { const v = typeof o.walk === 'number' ? o.walk : 1.15; fly = V(0, 0, -0.16 * v); if (wind) wind.add(fly); }
    body.solve(t, { ...o, float }); if (o.quick) { this.stand(o); return this; } // only the bones: for helpers that look for the right place
    const air = { wind: wind || fly, sea, floor: o.floor ?? 0 }; w.hairs.solve(t, body, air); root.updateMatrixWorld(true); for (const s of w.sheets) s.solve(t, body, air);
    this.express(t, o); this.paint(t, o); this.touch(o);
    for (const m of this.lines) m.visible = !o.lite; this.stand(o); return this; // lite: no outlines, for people far away
  }
  stand(o) { const r = this.root; r.position.set(o.x || 0, o.y || 0, o.z || 0); r.rotation.y = o.yaw || 0; r.scale.setScalar(this.body.size); r.updateMatrixWorld(true); }
  // soft dark places where feet, knees, seat or hands are near the ground
  touch(o) {
    const at = this.under.material.uniforms, k = o.contact ?? 1, floor = o.floor ?? 0, u = this.body.b.u; this.under.visible = k > 0 && (o.alpha ?? 1) > 0.05; if (!this.under.visible) return; const box = [9, 9, -9, -9];
    SPOTS.forEach(([bone, r, low], i) => { const p = this.body.at(bone), h = Math.max(0, p.y - floor - low * u), s = k * (o.alpha ?? 1) * clamp(1 - h / (0.34 * u)) ** 2; at.spot.value[i].set(p.x, p.z, r * u * (1 + h * 2.5), s); if (s > 0.01) { box[0] = Math.min(box[0], p.x); box[1] = Math.min(box[1], p.z); box[2] = Math.max(box[2], p.x); box[3] = Math.max(box[3], p.z); } });
    if (box[0] > box[2]) { this.under.visible = false; return; } const g = 0.42; this.under.position.set((box[0] + box[2]) / 2, floor + 0.004, (box[1] + box[3]) / 2); this.under.scale.set(box[2] - box[0] + g * 2, 1, box[3] - box[1] + g * 2);
  }
  express(t, o) {
    const look = this.look, m = { ...mixFace(o.face ?? { [look.rest || 'neutral']: look.restK ?? 1 }) }, say = o.say === true ? speech(t, this.seed) : o.say ? speech(t, this.seed, o.say) : {}, open = say.open || 0; const inf = {}; for (const [k, v] of Object.entries(m)) { const [to, f] = look.swap?.[k] || [k, 1]; if (to in this.shape) inf[to] = (inf[to] || 0) + v * f; }
    for (const k of Object.keys(inf)) if (k.startsWith('MTH')) inf[k] *= 1 - 0.55 * open; for (const [k, v] of Object.entries(say)) if (k in this.shape) inf[k] = (inf[k] || 0) + v * 0.85;
    if (m.quiver) { const q = 0.5 + 0.5 * noise(t * 6, 31); if (inf.MTH_Sorrow) inf.MTH_Sorrow *= 0.8 + 0.3 * q; inf.MTH_Down = (inf.MTH_Down || 0) + 0.25 * q * m.quiver; }
    const shut = clamp(1 - (inf.EYE_Joy || 0)), close = o.blink ?? blink(t + this.seed, this.seed); inf.EYE_Close = clamp(Math.max((inf.EYE_Close || 0) + (1 - (inf.EYE_Close || 0)) * clamp((this.body.eyes?.[1] || 0) * 2.6, 0, 0.36), close) * (inf.EYE_Joy > 0.6 ? shut : 1)); const c = 1 - inf.EYE_Close; for (const k of ['EYE_Angry', 'EYE_Sorrow', 'EYE_Surprised']) if (inf[k]) inf[k] *= c; // shapes that open an eye give way to a closed lid
    for (const mesh of this.w.faceMeshes) { mesh.morphTargetInfluences.fill(0); for (const [k, v] of Object.entries(inf)) mesh.morphTargetInfluences[this.shape[k]] = v; }
    if (m.gaze && !o.gaze) { for (const s of ['L', 'R']) this.rig.bone['eye' + s].quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-m.gaze[1], m.gaze[0], 0))); }
    this.rig.bone.eyeL.scale.setScalar(1); const f = this.w.faceMat.uniforms; f.uBlush.value = clamp(o.blush ?? m.blush ?? 0); f.uGloom.value = o.gloom ?? m.gloom ?? 0; f.uWet.value = m.wet ?? 0; f.uSpark.value = (o.spark ?? m.spark ?? 1) * (0.92 + 0.08 * Math.sin(t * 2.3 + this.seed)); this.tears.at(t, o.tears ?? m.tears ?? 0, this.seed * 0.13);
  }
  paint(t, o) {
    const { w, look } = this, stars = o.stars ?? look.stars, gold = o.gold ?? look.gold ?? 0, glow = o.glow ?? 0, alpha = o.alpha ?? 1; const time = t % 600;
    w.mats.forEach((m, i) => { const u = m.uniforms; u.uTime.value = time; u.uAlpha.value = alpha; u.uGlow.value = typeof glow === 'object' ? glow.k ?? 1 : glow; if (glow.color) u.uGlowC.value.set(glow.color); u.uLit.value = this.base.uLit[i] * (o.lit ?? 1); u.uRim.value = typeof o.rim === 'object' ? o.rim.k ?? 0.6 : o.rim ?? 0; if (o.rim?.color) u.uRimC.value.set(o.rim.color); if (u.uStars) u.uStars.value = clamp(stars ?? 0); if (u.uGold) u.uGold.value = gold; if (u.uGround) u.uGround.value = o.floor ?? 0; });
  }
  head() { const r = this.rig, p = this.w.eyeC.clone().setX(0).sub(r.V('head')); return p.applyMatrix4(r.bone.head.matrixWorld); }
  hand(side = 'right') { const s = side[0].toUpperCase(), r = this.rig, d = r.V('middle1' + s).sub(r.V('hand' + s)).multiplyScalar(0.8); return d.applyMatrix4(r.bone['hand' + s].matrixWorld); }
  // a frame for something held: y along the fingers, z out of the palm. at() of a prop: p.hold(thing, 'right', [x, y, z], [turns])
  hold(thing, side = 'right', at = [0, 0, 0], turn = [0, 0, 0]) { const s = side[0].toUpperCase(), m = s === 'L' ? 1 : -1, B = this.rig.bone['hand' + s].matrixWorld, p = this.hand(side), M = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(m, 0, 0), V(0, -1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(B).multiply(M)), r = thing.root || thing.g || thing; r.position.copy(p.add(V(at[0] * -m, at[1], 0.018 + at[2]).applyQuaternion(q))); r.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn))); r.visible = true; return thing; }
  cup() { return this.hand('left').add(this.hand('right')).multiplyScalar(0.5).add(V(0, 0.03, 0)); }
  // a point given in the frame of the face (x to the left of the person, y up, z forward, from between the eyes), and a direction
  onFace(x, y, z) { const b = this.rig.bone.head; return V(x, y, z).add(this.w.eyeC).setX(x).sub(this.rig.V('head')).applyMatrix4(b.matrixWorld); }
  faceDir(x, y, z) { return V(x, y, z).transformDirection(this.rig.bone.head.matrixWorld); }
  part(bone) { return V().setFromMatrixPosition(this.rig.bone[bone].matrixWorld); }
}
