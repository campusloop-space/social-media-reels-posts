// The film stage of the Daksha saga: one call sets up sky, light, camera and look. See README.md in this folder for the contract.
// Order inside one picture: reset everything, let the shot speak, then finish what needs the camera (faces, shadows, shake).
import * as THREE from 'three';
import { inv, noise, smooth, lerp } from '/lib.js';
import { Sky, palette } from './film-sky.js';
import { Lights } from './film-light.js';
import { FilmPost } from './film-post.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), vec = (a) => (a.isVector3 ? a.clone() : V(...a));
const sway = (t, s) => noise(t * 0.55, s) * 0.6 + noise(t * 1.3, s + 9) * 0.3 + noise(t * 3.1, s + 17) * 0.1; // the slow breath of a held camera

export async function film(ctx, { hour = 22 } = {}) {
  const { scene, camera, script, renderer, w3, h3, aa } = ctx, owned = [], shots = [], F = { ...ctx, V };
  const lines = Object.fromEntries((script.lines || []).map((l) => [l.id, l]));
  F.T = (id) => Math.max(0, lines[id].at - 0.12); F.end = (id) => lines[id].at + lines[id].secs; F.part = (id, k) => lines[id].at + lines[id].secs * k;
  F.saying = (who, t) => script.lines.find((l) => l.who === who && t >= l.at && t < l.at + l.secs);
  const root = (o) => o.root || o.g || o; F.own = (o) => { const r = root(o); if (!r.parent) scene.add(r); owned.push(r); return o; }; F.on = (...l) => l.forEach((o) => { root(o).visible = true; });

  const lights = new Lights(scene), sky = new Sky(scene, renderer, h3), state = { lights, P: null, fog: null, focusAt: () => far }; let now = 0, far = 5, sharp = null, jolt = V(), twist = 0, air = {};
  F.skyDome = sky.dome; F.film = state; // skyDome.hook(glsl, uniforms) lets others paint into the sky, for example cracks

  F.sky = (o = {}) => { const s = { hour, ...o }, P = state.P = palette(s); sky.paint(P, s, now); lights.sky(P); lights.aim(); scene.background = null; scene.environment = sky.environment(P.hour); sky.paint(P, s, now); scene.environmentIntensity = lerp(0.9, 0.55, P.day); F.fog(air); };
  F.fog = (o = {}) => { air = o; const g = state.fog = { density: 0.02, height: 2.2, rays: 0.6, gaps: 0.85, glow: 1, color: null, ...o }; if (!scene.fog?.isFogExp2) scene.fog = new THREE.FogExp2('#000', 0.02); scene.fog.density = g.density; if (g.color) scene.fog.color.set(g.color); else scene.fog.color.copy(state.P.fog); sky.u.cFog.value.copy(scene.fog.color); lights.glow(g); };
  F.lamp = (i, p, k, color, reach) => lights.lamp(i, p, k, color, reach);
  F.focus = (p, size = 6, soft = 1) => { lights.at.copy(vec(p)); lights.size = size; lights.soft = soft; lights.aim(); };
  F.rimFor = (p, o = {}) => lights.ask(p, o); // {k, key, rim, face, color, rimColor, side, reach}: strengths are factors of 1

  F.cam = (t, from, look, { fov = 40, roll = 0, hand = 0.02, focus = null } = {}) => {
    const p = vec(from), l = vec(look), d = p.distanceTo(l); p.add(V(sway(t, 5), sway(t, 6) * 0.8, sway(t, 7) * 0.5).multiplyScalar(hand)); l.add(V(sway(t, 25), sway(t, 26), 0).multiplyScalar(hand * 0.35 * Math.min(d, 6) / 3));
    camera.position.copy(p); camera.up.set(0, 1, 0); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(l); camera.rotateZ(-roll - sway(t, 8) * hand * 0.12); sharp = focus === null ? l : typeof focus === 'number' ? focus : vec(focus);
  };
  F.orbit = (t, centre, radius, angle, height, look = centre, o = {}) => { const c = vec(centre); F.cam(t, [c.x + Math.sin(angle) * radius, c.y + height, c.z + Math.cos(angle) * radius], look, o); };
  // Blends two set-ups {from, look, fov, roll, hand, focus}. The way is walked, not cut: distances ease in and out.
  F.move = (k, A, B, ease = smooth) => { const e = ease(k), mix = (n, d) => lerp(A[n] ?? d, B[n] ?? d, e), a = vec(A.look), b = vec(B.look), fa = A.focus ?? a, fb = B.focus ?? b, dist = (f, S) => (typeof f === 'number' ? f : vec(f).distanceTo(vec(S.from))); F.cam(now, vec(A.from).lerp(vec(B.from), e), a.lerp(b, e), { fov: mix('fov', 40), roll: mix('roll', 0), hand: mix('hand', 0.02), focus: lerp(dist(fa, A), dist(fb, B), e) }); };
  F.shake = (t, t0, amp = 0.1, secs = 0.7) => { const age = t - t0; if (age < 0 || age > secs * 4) return; const k = amp * Math.exp(-age / secs * 3); jolt.add(V(noise(t * 17, 61), noise(t * 19, 62), noise(t * 15, 63) * 0.4).multiplyScalar(k)); twist += noise(t * 14, 64) * k * 0.35; };

  const at = (t) => shots.find((s) => t >= s.a && t < s.b) || shots.at(-1); F.shot = (a, b, fn) => shots.push({ a, b, fn });
  const reset = (t) => { now = t; far = 5; sharp = null; jolt = V(); twist = 0; air = {}; owned.forEach((r) => { r.visible = false; }); lights.reset(); F.sky(); F.focus(V(), 6); };
  const finish = () => {
    const turn = V(jolt.y, jolt.x, 0).multiplyScalar(0.35); camera.translateX(jolt.x); camera.translateY(jolt.y); camera.translateZ(jolt.z); camera.rotateX(turn.x); camera.rotateY(turn.y); camera.rotateZ(twist); camera.updateMatrixWorld();
    far = typeof sharp === 'number' ? sharp : sharp ? Math.max(0.2, -sharp.clone().applyMatrix4(camera.matrixWorldInverse).z) : 5; lights.faces(camera); lights.settle(); lights.aim();
  };
  F.done = () => ({ post: new FilmPost(renderer, scene, camera, w3, h3, aa, state), shotAt: (t) => shots.indexOf(at(t)), frame: (t) => { reset(t); const s = at(t), G = s.fn(t, inv(s.a, s.b, t), t - s.a) || {}; finish(); return G; } });
  return F;
}
