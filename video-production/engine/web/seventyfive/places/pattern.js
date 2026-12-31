// The pattern of a place: a small waiting room with one bench, one window, one lamp. Copy it, rename it, keep the order. See "A new place" in ../README.md.
//   const p = pattern(K); p.at(t, {mood: 'day' | 'night', clock: '9:00:00'}); people sit at p.spots.bench and look to +z, the camera stands at +z
import * as THREE from 'three';
import { placeOf, shaft } from '/cine/places-kit.js';
import { Paint, V, INK, put, poster, clock, dust, tree, clutter } from './common.js';

export function pattern(F) {
  const root = new THREE.Group(), P = new Paint(), G = new Paint(), floor = new Paint(), W = 2.0, D = 2.0, H = 2.8;
  // 1  the shell: floor (own mesh, because it has tiles), walls with a dark lower part, ceiling; the front stays open for the camera
  floor.box(W * 2, 0.1, D * 2, 0, -0.05, 0, '#c9a084', { grain: 4, r: 0 }); for (const s of [-1, 1]) { P.box(0.1, H, D * 2, s * (W + 0.05), H / 2, 0, INK.cream, { r: 0 }); P.box(0.11, 0.95, D * 2, s * (W + 0.05), 0.475, 0, INK.dado, { r: 0 }); } P.box(W * 2, 0.1, D * 2, 0, H + 0.05, 0, '#fff6e2', { r: 0 });
  P.box(2.6, H, 0.1, -0.7, H / 2, -D, INK.cream, { r: 0 }); P.box(1.4, 1.0, 0.1, 1.3, 0.5, -D, INK.cream, { r: 0 }); P.box(1.4, 0.5, 0.1, 1.3, H - 0.25, -D, INK.cream, { r: 0 }); P.box(2.6, 0.95, 0.11, -0.7, 0.475, -D, INK.dado, { r: 0 }); for (const x of [0.62, 1.3, 1.98]) P.box(0.05, 1.3, 0.08, x, 1.65, -D, '#fff6e2', { r: 0 });
  // 2  what stands in it, what lies on it, what hangs on the wall
  P.box(1.8, 0.05, 0.42, -0.7, 0.42, -1.55, INK.wood, { grain: 1 }); for (const x of [-1.45, 0.05]) P.box(0.05, 0.40, 0.36, x, 0.20, -1.55, INK.iron, { grain: 5 }); clutter(P, -1.35, 0.445, -1.55, 'books', 3); root.add(put(poster(0.6, 0.8, '#ffe28a', [['PLEASE', 0.18, '#2b2430'], ['WAIT', 0.26, '#b3262b'], ['SINCE 1996', 0.11, '#2b2430']], { seed: 2 }), -1.1, 1.75, -D + 0.055, 0, 0, 0.03)); const q = clock(0.2); put(q, 0.1, 2.2, -D + 0.08); root.add(q); G.ball(0.10, 0, H - 0.18, 0, '#ffdca0', { n: 14 });
  // 3  the world outside, light in the air
  const O = new Paint(); O.box(20, 0.1, 14, 2, -0.6, -D - 7, '#8fae5c', { r: 0 }); tree(O, 1.0, -D - 4, 4.5, { y: -0.6 }); O.box(12, 6, 0.3, 2, 2, -D - 12, '#e8bf8c', { r: 0 }); const beam = shaft([V(0.65, 2.3, -D), V(1.95, 2.3, -D), V(1.95, 1.05, -D), V(0.65, 1.05, -D)], V(-0.45, -0.55, 0.70).normalize(), 2.8, { color: '#ffe2a0', k: 0.12 }), air = dust(F, 80, [-W, 0.2, -D], [W * 2, 2.3, D * 2]), glow = G.glow(); root.add(P.mesh(), floor.mesh({ tile: [0.5, 0.5], cast: false }), O.mesh({ cast: false }), glow, beam, air);
  // 4  where people stand and where the camera stands
  const spots = { bench: { x: -0.55, z: -1.50, yaw: 0, seat: 0.445 }, door: V(W, 0, 1), cams: { front: { from: [0.3, 1.5, 2.6], look: [-0.4, 1.1, -1.5], fov: 48 } } };
  // 5  the light
  const light = (t, o) => { const night = o.mood === 'night'; F.sky({ hour: night ? 1 : 10, light: [0.45, 0.55, -0.70] }); F.fog({ density: 0.005, height: 4, rays: night ? 0.1 : 0.4, color: night ? '#141d3c' : '#e8d2b0' }); F.focus(V(-0.4, 0.8, -0.8), 3.5); F.level?.({ sun: night ? 0.4 : 1.8, hemi: night ? 0.45 : 0.85, fill: 0.8, env: 0.9 }); F.lamp(0, V(0, H - 0.3, 0.2), night ? 2.6 : 1.2, '#ffcf90', 6); };
  return F.own(Object.assign(placeOf(F, { root, spots, light, defaults: { mood: 'day', clock: '9:00:00' }, live(t, o) { const night = o.mood === 'night'; q.show(o.clock); glow.k(night ? 2 : 0.6); beam.visible = air.visible = !night; beam.at(t); air.at(t); } }), { clock: q }));
}
