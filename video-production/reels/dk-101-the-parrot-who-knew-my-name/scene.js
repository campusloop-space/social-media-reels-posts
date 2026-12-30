// Daksha, episode 1: The Parrot Who Knew My Name. Places: clearing (night), jungle path (night), edge with the college wall (dusk).
// The line between the two runs from the stone (she) to the log (he). All cameras of the talk stay on its open side, towards +z.
import * as THREE from 'three';
import { film } from '/cine/film.js';
import { clearing, jungle as path, edge, motes, nature as N } from '/cine/nature.js';
import { person } from '/cine/people.js';
import { parrot } from '/cine/beings.js';
import { snapshot } from '/cine/places-kit.js';
import { V, inv, lerp, clamp, smooth, ss, noise, outBack, inCubic } from '/lib.js';
import * as P from './props.js';

const HURT = { droopL: 1, openL: 0.2, outL: 0.62, liftL: -0.5 }, TIED = { droopL: 0.18, openL: 0, outL: 0.02, liftL: 0 }; // it is always her left wing
const GREEN = '#8dffa6', GOLD = '#ffd98a', TORCH = '#ffe8c4', SCALE = 1.4;
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), pulse = (t, a, b, r = 0.12) => ss(a, a + r, t) * (1 - ss(b - r, b, t));

export async function build(ctx) {
  const F = await film(ctx, { hour: 22 }), { T, end: E, part: Q } = F;
  const wood = F.own(clearing(F)), way = F.own(path(F)), rim = F.own(edge(F));
  const prince = F.own(await person(F, 'prince')), veer = F.own(await person(F, 'veer')), bird = F.own(parrot(F)), sash = P.sash(bird), tail = ctx.script.endAt ?? ctx.script.duration;
  const G = wood.ground, top = wood.spots.stone[1], L = V(-0.79, 0, 0.61); // L: from her to him
  const on = (d, y = null) => { const p = V(0.15, 0, -0.45).addScaledVector(L, d); p.y = y ?? G(p.x, p.z); return p; }, NEST = V(0.15, top + 0.022, -0.45);
  const STAND = on(1.25), SEAT = on(1.55), CROUCH = on(0.88), KNEEL = on(0.70);
  const book = F.own(P.notebook()), phone = F.own(P.phone()), beam = F.own(P.beam()), strap = F.own(P.ribbon()), eyes = F.own(P.farEyes()), swarm = F.own(motes({ n: 170, box: [-2.3, 0.35, -4.5, 2.3, 2.7, 2.2], seed: 41, size: 0.030 })); // the swarm comes with his laugh and is what goes out
  const trunk = F.own(P.log(G, V(-1.98, 0, -0.06), V(-0.74, 0, 1.54), 0.19)), bed = F.own(P.mossBed(V(-0.13, top - 0.004, -0.40), 0.20, 0.17));
  const eyeDir = V(0.0, 0.92, -1); P.skyEye(F, eyeDir);
  // the photo on his card is taken here: the same boy, one tired morning in August
  const booth = { root: new THREE.Group(), at() {}, spots: {} }; booth.root.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: '#a9c8ea' })), {})); booth.root.children[0].position.set(0, 51.5, -0.5);
  prince.at(3, { y: 50, pose: 'stand', face: { tired: 0.7, sad: 0.55 }, blink: 0.12 }); const h0 = prince.head(), photo = snapshot({ ...F, sky: () => F.sky({ hour: 11 }) }, booth, { cam: { from: [h0.x, h0.y - 0.045, h0.z + 1.3], look: [h0.x, h0.y - 0.045, h0.z], fov: 17 }, size: 512, more: [prince.root] }); photo.repeat.set(0.81, 1); photo.offset.set(0.095, 0);
  const card = F.own(P.idCard(photo)); bird.eyes.forEach((e) => e.g.traverse((o) => { o.castShadow = false; })); bird.feet.g.traverse((o) => { o.castShadow = false; }); // shadows nobody can see
  // the shoe: where it stands is asked from the body, so the lace starts at the real shoe
  const FOOT = { x: STAND.x, y: STAND.y, z: STAND.z, yaw: yawTo(STAND, NEST) }; prince.at(0, { ...FOOT, pose: 'stand' }); const foot = prince.part('footL'), toe = prince.part('toeBaseL'), dir = toe.clone().sub(foot).setY(0).normalize(), out = V(dir.z, 0, -dir.x), knot = foot.clone().lerp(toe, 0.42); knot.y = Math.max(foot.y, toe.y) + 0.012;
  // the skin of the shoe as a cloud of points, in its own frame (f along the foot, s to the side): the lace lies on it
  const skin = []; { const v = V(); prince.root.traverse((o) => { if (!o.isMesh || !o.getVertexPosition || o.userData.ink) return; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).sub(foot); const f = v.dot(dir), s = v.dot(out); if (Math.abs(s) < 0.07 && f > -0.04 && f < 0.24 && v.y < 0.06) skin.push([f, s, v.y + foot.y]); } }); }
  const shoe = (f, s, up = 0.004) => { let y = -9; for (let R = 0.008; y < -8 && R < 0.05; R *= 1.6) for (const [a, b, h] of skin) if (Math.hypot(a - f, b - s) < R && h > y) y = h; return foot.clone().addScaledVector(dir, f).addScaledVector(out, s).setY(Math.max(y, G(foot.x, foot.z)) + up); };
  const lie = (f, s, up = 0.005) => { const p = foot.clone().addScaledVector(dir, f).addScaledVector(out, s); p.y = G(p.x, p.z) + up; return p; };
  const cross = (m) => [shoe(0.146, -0.022 * m, 0.008), shoe(0.134, 0, 0.011 + 0.002 * m), shoe(0.122, 0.026 * m, 0.009), shoe(0.110, 0, 0.012 + 0.002 * m), shoe(0.098, -0.026 * m, 0.010)]; // crossed laces; both ends have come loose
  const lace = F.own(P.laces([[...cross(1), shoe(0.104, -0.046, 0.008), lie(0.118, -0.078), lie(0.165, -0.092), lie(0.205, -0.060), lie(0.262, -0.078)], [...cross(-1), shoe(0.100, 0.047, 0.008), lie(0.112, 0.082), lie(0.150, 0.118), lie(0.196, 0.098), lie(0.222, 0.054), lie(0.270, 0.050), lie(0.300, 0.088)]]));

  // --- helpers of the clearing -------------------------------------------------------------------------------------------------
  // Night is blue and her light is green and gold: leaves lose their daylight green, the sky light goes down, the moon gives the edges.
  const leafy = [...new Set([wood, way, rim].flatMap((w) => { const l = []; w.root.traverse((o) => { if (o.material?.isMeshLambertMaterial) l.push(o.material); }); return l; }))], hue = (c) => leafy.forEach((m) => m.color.set(c));
  const roof = wood.root.children[2].children?.find((o) => { o.geometry?.computeBoundingBox(); return o.geometry?.boundingBox.max.y > 11; }) ?? null, closed = roof?.geometry, gaps = {}; if (!roof) throw new Error('the leaf roof was not found');
  const lines = wood.root.children.filter((o) => o.material?.fragmentShader?.includes('wide, seed, tall')); if (!lines.length) throw new Error('the far trees were not found');
  const kid = (i) => { const l = []; wood.root.children[i].traverse((o) => { if (o.isMesh) l.push(o); }); return l; }, blades = kid(12).map((o) => [o, o.count]); [7, 11].forEach((i) => kid(i).forEach((o) => { o.castShadow = false; })); // cost: ferns throw no shadow, the grass is thinned and left out behind faces
  const moonlit = (o) => { const l = F.film.lights; l.sun.intensity *= o.sun ?? 0.75; l.hemi.intensity *= o.hemi ?? 0.42; l.fill.intensity *= o.fill ?? 0.4; F.scene.environmentIntensity *= o.env ?? 0.42; hue(o.hue ?? '#7f9fe6'); N.nBoost.value = o.boost ?? 1.25; N.nShade.value.set(0.42, 0.66, 1.2); };
  const night = (t, o = {}, sky = {}) => { P.SKY.big.value = o.big ?? 0; F.sky({ hour: 22, clouds: 0.3, ...sky }); F.fog({ ...wood.air, color: wood.air.color.multiply(new THREE.Color(0.42, 0.50, 0.72)), ...(o.air || {}) }); wood.at(t, { frame: 0, glow: 1.5, ...o }); moonlit(o); F.on(trunk); roof.geometry = o.gap ? (gaps[o.gap[0]] ||= P.gap(closed, o.gap[1], o.gap[2], o.gap[3])) : closed; [4, 6].forEach((i) => { wood.root.children[i].visible = !o.gap; }); blades.forEach(([m, n]) => { m.visible = o.grass !== 0; m.count = Math.round(n * (o.grass ?? 0.65)); }); [wood.root.children[9], ...lines].forEach((m) => { m.visible = !o.low; }); }; // low: nothing tall stands before a low moon
  const light = (k, at, reach = 3.2, color = GREEN) => F.lamp(0, at, k, color, reach);
  // she: always on his notebook, the wing down until it is tied
  const she = (t, o = {}) => { const p = o.p || NEST; bird.at(t, { x: p.x, y: p.y, z: p.z, yaw: yawTo(NEST, STAND), scale: SCALE, glow: 0.42, stars: 0.8, wind: 0.14, crouch: 0.75, ...(o.tied ? TIED : HURT), ...o }); sash.at(t, { on: !!o.tied, lift: o.lift || 0 }); if (o.lamp !== 0) light(0.055 * (o.lamp ?? 1), bird.eye.clone().add(V(-0.05, 0.10, 0.16)), 2.6); if (o.book !== 0) book.at(t, { p: V(NEST.x, top + 0.001, NEST.z), yaw: 0.5 }); return bird; };
  const gone = () => { bird.root.visible = false; sash.root && (sash.root.visible = false); }; // behind the camera: only her light and her eyes to look at are needed
  const he = (t, p, o = {}) => { prince.at(t, { x: p.x, y: p.y, z: p.z, yaw: yawTo(p, NEST), quick: o.away, ...o }); if (o.away) prince.root.visible = false; return prince; }; // away: he is only somebody she looks at
  // a camera at the distance d from a point; a: angle around it (0 is +z), h: how much higher than the point
  const around = (t, p, d, a, h, o = {}) => { const l = p.clone().add(o.shift || V()); F.cam(t, [p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d], l, { fov: 30, hand: 0.006, focus: p, ...o }); };
  const torchAt = (t, p, f, n, k = 1, more = {}) => ({ right: { to: p, f, n, p: V(-0.2, -1, 0), c: [0.45, 0.35, 0.5, 0.6, 0.7], ...more } });
  const A = yawTo(NEST, STAND), H = A + Math.PI; // where she looks, where he looks

  // 1  her face, one amber eye opens and looks at us; the beak says his name
  const c1 = Q('n1', 0.50), c2 = T('p1'), c3 = Q('p1', 0.30);
  F.shot(0, c1, (t, k, age) => {
night(t, { fireflies: 1.8, big: 1.9, low: 1, mist: 0.35, air: { density: 0.006 }, gap: ['one', V(NEST.x, top + 0.1, NEST.z + 0.5), V(-0.02, 0.26, -1), 0.40] }, { moon: [-0.085, 0.262, -1], clouds: 0.2 }); const wide = lerp(0.62, 1.08, outBack(clamp((age - 0.05) / 0.4))), eye = V(NEST.x + 0.03, NEST.y + 0.20, NEST.z + 0.5);
    she(t, { eye: wide, low: 1, tilt: -0.12, pupil: lerp(0.44, 0.30, smooth(age / 0.5)), crest: 0.55 + 0.1 * smooth(age), neck: 0.35, cock: 0.10 - 0.05 * k, look: eye, blink: 0, life: 0.15, say: 0.85 * pulse(t, 0.42, 0.62, 0.09) + 0.45 * pulse(t, 0.66, 0.90, 0.1), glow: 0.72, lamp: 0.35, ruff: 0.3, yaw: -0.16 });
    F.focus(bird.eye, 0.8); F.rimFor(bird.eye, { k: 0.36, key: 0.9, face: 0.35, rim: 2.8, color: '#ffe2ae', rimColor: '#9fd0ff', reach: 1.6 }); around(t, bird.eye, lerp(0.58, 0.51, smooth(k)), 0.02, -0.075, { fov: 28, shift: V(-0.006, -0.030, 0), hand: 0.003 }); return { exposure: 1.1, bloom: 1.05, dof: 0.3, vig: 0.55 };
  });

  // 2  he: stopped in the middle of a step, only the eyes move
  F.shot(c1, c2, (t, k, age) => {
    night(t, { grass: 0 }); she(t, { lamp: 0 }); gone(); const p = STAND, hd = V(p.x, p.y + 1.50, p.z), f = V(Math.sin(H), 0, Math.cos(H)), palm = hd.clone().addScaledVector(f, 0.21).add(V(0, -0.27, 0)).addScaledVector(V(f.z, 0, -f.x), -0.085);
    he(t, p, { walk: 0.9, dist: 0.30, face: [{ worried: 0.5, BRW_Surprised: 0.4 }, { shock: 0.55, scared: 0.5 }, smooth((age - 0.3) / 0.3)], look: V(p.x, hd.y - 0.02, p.z).addScaledVector(f, 2), lookK: 0.6, gaze: [lerp(-0.26, 0.20, smooth((age - 0.50) / 0.14)), 0.02], blink: pulse(age, 0.18, 0.36, 0.07), hands: torchAt(t, palm, f.clone().add(V(0, 0.15, 0)), V(0, 1, 0), 1, { c: [0.3, 0.25, 0.3, 0.35, 0.4] }) });
    prince.hold(phone, 'right', [0, 0.005, 0.004], [0, Math.PI, 0]); phone.at(1); const q = phone.out(); F.lamp(1, q.clone().add(V(0, 0.05, 0)).addScaledVector(f, 0.02), 0.17, TORCH, 1.6);
    const h = prince.head(); F.focus(h, 0.9); F.rimFor(h, { k: 0.8, key: 0.45, face: 0.6, rim: 1.5, rimColor: '#8fd6ff' }); around(t, h, lerp(1.12, 1.02, k), H - 0.42, -0.07, { fov: 30, shift: V(0, -0.085, 0), hand: 0.008 }); return { exposure: 1.15, bloom: 0.6 };
  });

  // 3  past his shoulder: a small green light on a stone, and it speaks
  F.shot(c2, c3, (t, k) => {
    night(t, { frame: 0.7 }); she(t, { say: F.saying('parrot', t), neck: 0.4, look: prince.head(), glow: 0.6, lamp: 2.4 }); he(t, STAND, { lite: true, pose: 'stand', look: bird.eye, face: 'scared', hands: torchAt(t, on(0.95, STAND.y + 1.12), V(0.25, 0.8, -0.4), V(-0.7, 0.3, 0.6)) });
    prince.hold(phone, 'right'); phone.at(0.8); F.lamp(1, on(0.55, STAND.y + 0.75), 0.30, TORCH, 2.4); F.focus(on(0.5, 0.6), 2.2); F.rimFor(prince.head(), { k: 0.8, face: 0.2 });
    F.cam(t, [-1.75 + 0.05 * k, 1.95, 2.55 - 0.08 * k], [-0.25, 0.75, -0.30], { fov: 34, hand: 0.012, focus: bird.eye }); return { exposure: 1.25, bloom: 0.7 };
  });

  // 4  the shoe. The same camera comes back in episode 11.
  F.shot(c3, T('n2'), (t, k) => {
    night(t, { wet: 0.8, leaves: 0, pollen: 0, shafts: 0, fireflies: 0, grass: 0, mist: 0.5 }); he(t, STAND, { pose: 'stand', contact: 1 }); F.on(lace); const c = foot.clone().addScaledVector(dir, 0.15).setY(foot.y - 0.03), e = smooth(clamp(k * 2.2));
    F.lamp(1, c.clone().add(V(0, 0.55, 0)).addScaledVector(dir, 0.16), 1.0, TORCH, 1.7); F.focus(c, 0.7); const cam = c.clone().addScaledVector(dir, 0.52).addScaledVector(out, 0.26).add(V(0, 0.40, 0)), l = c.clone().add(V(0, lerp(0.17, -0.03, e), 0)).addScaledVector(dir, 0.02); F.cam(t, cam, l, { fov: 33, hand: 0.005, focus: shoe(0.12, 0) }); return { exposure: 1.2, bloom: 0.45, dof: 0.3 };
  });

  // 5  how he came here: the path, the torch looks for the notebook
  const c5 = Q('n2', 0.40);
  F.shot(T('n2'), c5, (t, k, age) => {
    F.sky({ hour: 22, clouds: 0.3 }); F.fog({ ...way.air, density: 0.014 }); const v = 0.85, z = 1.5 - age * v, x = lerp(-0.28, -0.05, inv(1.4, -1, z)), g = way.ground(x, z), sw = 0.34 + Math.sin(t * 1.9) * 0.30; way.at(t, { frame: 0.9 }); moonlit({ sun: 0.8 });
    const spot = V(x + sw, 0, z - 1.75); spot.y = way.ground(spot.x, spot.z); const palm = V(x - 0.20 + sw * 0.12, g + 1.06, z - 0.42); prince.at(t, { x, y: g, z, yaw: Math.PI, walk: v, dist: age * v, look: spot, hands: { right: { to: palm, f: V(0, 0.75, -0.55), n: V(sw * -0.3, 0.55, 0.8), p: V(-0.3, -1, 0.2), c: [0.45, 0.4, 0.5, 0.6, 0.7] } } });
    prince.hold(phone, 'right'); phone.at(0.7); const q = phone.out(); F.lamp(1, spot.clone().add(V(0, 0.34, 0.10)), 1.1, TORCH, 3.0); beam.at(t, q, spot, { wide: 0.42, k: 0.42 }); F.focus(V(x, 0.6, z - 0.8), 3.2); F.rimFor(prince.head(), { k: 1.1, key: 0.2, face: 0.1, rim: 1.4 });
    F.cam(t, [x + 0.55, g + 1.30, z + 2.15], [x + 0.06, g + 0.98, z - 1.2], { fov: 42, hand: 0.03, focus: V(x, g + 1.2, z) }); return { exposure: 1.3, bloom: 0.65 };
  });

  // 6  the last wall, dusk: Veer throws, Prince only watches where it lands
  const roof2 = (() => { let m = null; rim.root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position.count > 400) { o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.min.y > 2 && o.geometry.boundingBox.max.y > 10) m = o; } }); return m; })(); if (!roof2) throw new Error('the leaf roof of the edge was not found');
  roof2.geometry = P.gap(roof2.geometry, V(0.3, 1.2, -6.7), V(-0.05, 0.42, 1), 0.36);
  F.shot(c5, T('a1'), (t, k, age) => {
    P.SKY.big.value = 0; F.sky({ hour: 18.75, sun: [-0.30, 0.16, 1], clouds: 0.6 }); F.fog({ density: 0.012, height: 2.2, rays: 0.6 }); rim.at(t, { frame: 0, wind: 1.4, fireflies: 0.6 }); hue('#a99ccc'); F.on(border); const g = rim.ground, a = V(0.66, 0, -3.35), b = V(-0.26, 0, -3.05); a.y = g(a.x, a.z); b.y = g(b.x, b.z);
    const u = clamp((age - 0.30) / 2.5), fly = (q) => V(lerp(0.52, -0.16, q), a.y + 2.05 + 3.3 * q - 3.6 * q * q, lerp(-2.95, 1.0, q)), p = fly(u), go = ss(0, 0.05, u); book.at(t, { p, yaw: 2.6 + u * 2.2, pitch: (0.6 + 0.4 * Math.sin(t * 5)) * go, roll: (-0.3 + 0.5 * Math.sin(t * 3.3)) * go, open: (0.92 + 0.16 * Math.sin(t * 15)) * go, size: 1.7 });
    const thr = smooth((age - 0.12) / 0.45), hand = V(a.x - 0.13, a.y + lerp(2.0, 1.5, smooth((age - 0.35) / 0.5)), a.z + lerp(0.10, 0.52, thr)); veer.at(t, { lite: true, x: a.x, y: a.y, z: a.z, yaw: -0.55, pose: 'stand', lean: [lerp(-0.10, 0.12, thr), lerp(-0.25, 0.2, thr), 0], look: p, face: 'smirk', hands: { right: { to: hand, f: V(-0.15, 0.75 - 0.6 * thr, 0.6), n: V(-0.2, 0.2 - 0.8 * thr, 0.7), p: V(0.8, -0.5, -0.2), c: [0.05, 0.1, 0.12, 0.18, 0.25] } } });
    prince.at(t, { lite: true, x: b.x, y: b.y, z: b.z, yaw: 0.95, pose: 'stand', look: p, face: { sad: 0.8, worried: 0.3 }, lean: [0.04, 0, 0], wind: 0.5 }); F.focus(V(0.1, 1, -2.6), 3.4); F.rimFor(prince.head(), { k: 1.0, key: 0.9 }); F.rimFor(veer.head(), { k: 0.8, key: 0.8 });
    F.cam(t, [0.32, g(0.4, -6.6) + 1.22, -6.75 + 0.12 * k], [0.18, a.y + 1.86, -2.4], { fov: 43, hand: 0.004, focus: b.clone().setY(b.y + 1.4) }); return { exposure: 1.2, bloom: 0.6, sat: 1.0, vig: 0.5 };
  });

  // 7  he falls back against the log; she waits until he has finished
  F.shot(T('a1'), T('p2'), (t, k, age) => {
    night(t, { frame: 0.5 }); she(t, { look: prince.head(), neck: 0.2, crest: 0.62 - 0.3 * k, eye: 1.02 }); const d = smooth((age - 0.04) / 0.42), p = STAND.clone().lerp(SEAT, d); p.y = G(p.x, p.z); const bump = 0.05 * Math.sin(clamp((age - 0.42) / 0.22) * Math.PI);
    const wob = V(noise(t * 9, 3), noise(t * 11, 4), noise(t * 8, 5)).multiplyScalar(0.07 * (1 - 0.6 * k)), side = V(L.z, 0, -L.x), palm = p.clone().addScaledVector(L, -0.34).addScaledVector(side, 0.16).add(V(0, lerp(1.25, 0.98, d), 0)).add(wob), back = p.clone().addScaledVector(L, 0.10).addScaledVector(side, -0.42).setY(p.y + 0.06);
    prince.at(t, { lite: true, x: p.x, y: p.y + bump, z: p.z, yaw: yawTo(p, NEST), blend: ['stand', 'sitGround', d], lean: [-0.30 * d + 0.03 * noise(t * 7, 1), 0, 0], look: bird.eye, face: ['shock', 'scared', ss(0.6, 1, k) * 0.5], say: F.saying('prince', t), blink: 0, hands: { right: { to: palm, f: V(0.3, 0.8, -0.2), n: V(-0.75, 0.1, 0.6), p: V(0, -1, 0.3), c: [0.45, 0.4, 0.5, 0.6, 0.7] }, left: { to: back, f: V(-0.7, -0.2, 0.5), n: V(0, -1, 0), p: V(-0.4, 0.5, 0.6), c: [0, 0.05, 0.05, 0.05, 0.1], k: d } } });
    prince.hold(phone, 'right'); phone.at(1); const spot = on(0.35, 0.55).add(wob.clone().multiplyScalar(4)); F.lamp(1, phone.out().addScaledVector(L, -0.14), 0.16, TORCH, 2.4); beam.at(t, phone.out(), on(0.1, 0.42).add(wob.clone().multiplyScalar(3)), { wide: 0.24, k: 0.16 }); F.focus(on(0.8, 0.5), 2.2); F.rimFor(prince.head(), { k: 1, key: 0.9 }); F.rimFor(bird.eye, { k: 0.4, reach: 1.4 });
    const c7 = NEST.clone().addScaledVector(L, -1.02).addScaledVector(side, 0.30).add(V(0, 0.30, 0)); F.cam(t, c7, on(1.35, lerp(0.86, 0.66, smooth(k * 1.4))).addScaledVector(side, -0.02), { fov: 41, hand: 0.03, focus: prince.head() }); F.shake(t, T('a1') + 0.44, 0.06, 0.5); return { exposure: 1.25, bloom: 0.6, dof: 0.2 };
  });

  // 8  a bank clerk and a wrong form
  F.shot(T('p2'), T('p3'), (t, k, age) => {
    const last = ss(E('p2') + 0.12, E('p2') + 0.2, t) * (1 - ss(E('p2') + 0.30, E('p2') + 0.42, t)); night(t, {}); he(t, SEAT, { pose: 'sitGround', away: true }); she(t, { act: 'talk', say: F.saying('parrot', t), look: prince.head(), eye: lerp(0.38, 0.02, last), low: 0.80, bend: 0.02, tilt: 0.02, pupil: 0.42, crest: 0.18, neck: 0.45, cock: -0.05, blink: 0, life: 0.25, ruff: 0.2, yaw: A + 0.1 });
    F.focus(bird.eye, 0.8); F.rimFor(bird.eye, { k: 0.5, key: 0.9, rim: 1.5, color: '#ffe2ae', reach: 1.6 }); around(t, bird.eye, 0.78, A + 0.62, 0.035, { fov: 27, shift: V(-0.012, -0.032, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.65, dof: 0.3 };
  });

  // 9  the wing. She turns her back on him, and he has seen it
  F.shot(T('p3'), T('a2'), (t, k) => {
    night(t, {}); const turn = smooth((t - T('p3') - 0.15) / 0.75), side = V(L.z, 0, -L.x); he(t, on(1.30), { lite: true, pose: 'crouch', look: bird.chest, face: ['scared', 'worried', smooth(k * 2)], lean: [0.10 * smooth((k - 0.4) / 0.4), 0, 0], hands: null });
    she(t, { yaw: lerp(A + 0.4, A + Math.PI - 0.38, turn), say: F.saying('parrot', t), eye: 0.70, low: 0.9, tilt: -0.42, wet: 0.6, crest: 0.05, nod: 0.12, cock: 0.05, ruff: 0.45, look: turn > 0.5 ? NEST.clone().addScaledVector(L, -1.2).addScaledVector(side, 0.35).setY(top + 0.10) : null, droopL: 1.05 + 0.05 * Math.sin(t * 6), crouch: 0.9 });
    F.focus(on(0.3, 0.5), 1.8); F.rimFor(bird.chest, { k: 0.55, key: 1.1, rim: 1.5, color: '#ffe2ae', reach: 1.6 }); F.rimFor(prince.head(), { k: 0.9 }); const cam9 = NEST.clone().addScaledVector(L, -0.98 + 0.08 * smooth(k)).addScaledVector(side, 0.10).setY(top + 0.24); F.cam(t, cam9, NEST.clone().addScaledVector(side, 0.02).setY(top + 0.175), { fov: 38, hand: 0.008, focus: bird.chest }); return { exposure: 1.2, bloom: 0.6, dof: 0.2 };
  });

  // 10  he comes close and lowers his voice. Behind him something opens its eyes
  F.shot(T('a2'), T('p4'), (t, k, age) => {
    night(t, { fireflies: 0.6, grass: 0 }); she(t, { yaw: A + 0.5, look: prince.head(), crest: 0.35, eye: 0.9, lamp: 1.5 }); const near = CROUCH.clone().lerp(on(0.80), smooth(k)); near.y = G(near.x, near.z);
    he(t, near, { pose: 'crouch', lean: [0.12 + 0.08 * smooth(k * 1.5), 0, 0], look: age < 0.35 ? bird.eye : bird.eye, turn: -0.22 * pulse(t, Q('a2', 0.15), Q('a2', 0.62), 0.2), face: { worried: 0.8, BRW_Surprised: 0.3, MTH_Down: 0.45 }, say: F.saying('prince', t) }); const h = prince.head(), far = h.clone().addScaledVector(L, 2.7).add(V(-0.61 * 1.00, 0.06, -0.79 * 1.00)); eyes.at(t, far, 0.9 * pulse(t, Q('a2', 0.45), T('p4') + 1, 0.12) * (1 - pulse(t, Q('a2', 0.95), Q('a2', 0.95) + 0.2, 0.06)), V(-L.z, 0, L.x));
    F.focus(h, 1.2); F.rimFor(h, { k: 0.95, key: 0.8, color: '#e6ffc0' }); const c = NEST.clone().addScaledVector(L, -0.62).add(V(0.16, 0.36, 0.20)); F.cam(t, c, h.clone().add(V(0.05, -0.13, 0)), { fov: 35, hand: 0.01, focus: h }); return { exposure: 1.2, bloom: 0.6 };
  });

  // 11  the question. Her head goes over until the world is sideways
  F.shot(T('p4'), T('a3'), (t, k) => {
    night(t, {}); he(t, CROUCH, { pose: 'crouch', away: true }); she(t, { say: F.saying('parrot', t), look: prince.head(), cock: lerp(0.08, 1.22, outBack(inv(Q('p4', 0.22), Q('p4', 0.55), t)) * 0.97), eye: 1.10, low: 1.05, pupil: 0.58, tilt: -0.14, crest: 0.75, neck: 0.8, blink: 0.4, life: 0.1, yaw: A + 0.15 });
    F.focus(bird.eye, 0.8); F.rimFor(bird.eye, { k: 0.5, rim: 1.4, color: '#ffe2ae', reach: 1.6 }); around(t, bird.eye, lerp(0.80, 0.56, smooth(k)), A + 0.22, -0.02, { fov: 27, shift: V(0.0, -0.028, 0), hand: 0.004 }); return { exposure: 1.2, bloom: 0.7, dof: 0.3 };
  });

  // 12  he takes it seriously
  F.shot(T('a3'), T('n3'), (t, k, age) => {
    night(t, { grass: 0 }); she(t, { look: prince.head() }); gone(); const up = pulse(t, Q('a3', 0.28), E('a3') + 0.15, 0.22), think = 1 - smooth((t - Q('a3', 0.05)) / 0.3);
    he(t, CROUCH, { pose: 'crouch', look: think > 0.5 ? V(-1.2, 2.3, -2.4) : bird.eye, lookK: 0.8, tilt: 0.16 * up, lean: [0.06, 0, -0.10 * up], face: { tired: 0.6, sad: 0.12, BRW_Surprised: 0.55 * up, MTH_Down: 0.35 * (1 - up) }, say: F.saying('prince', t), hands: { left: { to: CROUCH.clone().addScaledVector(L, -0.26).addScaledVector(V(L.z, 0, -L.x), -0.42).setY(CROUCH.y + 0.66 + 0.10 * up), f: V(0.4, 0.2, -0.9), n: V(0, 1, 0), p: V(-0.4, -1, 0), k: up, c: [0, 0.1, 0.12, 0.16, 0.2] } } });
    const h = prince.head(); F.focus(h, 1); F.rimFor(h, { k: 0.95, key: 0.85, color: '#ffe6b8' }); around(t, h, 1.02, H - 0.62, 0.0, { fov: 34, shift: V(0.0, -0.10, 0), hand: 0.008 }); return { exposure: 1.2, bloom: 0.6 };
  });

  // 13  the ribbon leaves the card
  const c13 = Q('n3', 0.27), c14 = Q('n3', 0.63), turnTo = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  F.shot(T('n3'), c13, (t, k, age) => {
    night(t, { grass: 0 }); she(t, { look: prince.head() }); bird.root.visible = false; const p = on(0.80), f = V(Math.sin(H), 0, Math.cos(H)), s = V(f.z, 0, -f.x), c = p.clone().addScaledVector(f, 0.40).setY(p.y + 0.60), pull = smooth((k - 0.10) / 0.45), gone = ss(0.50, 0.54, k), drop = Math.max(0, k - 0.52) * (c13 - T('n3'));
    const left = c.clone().addScaledVector(s, 0.10).add(V(0, -0.02, 0)), right = c.clone().addScaledVector(s, -0.05 - 0.13 * pull).add(V(0, 0.10 + 0.06 * pull, 0));
    he(t, p, { pose: 'kneelBoth', lean: [0.22, 0, 0], look: c, face: 'determined', hands: { left: { to: left.clone().addScaledVector(f, -0.05), f: V(-s.x, 0.25, -s.z), n: V(f.x, 0.1, f.z), p: V(0, -1, 0), c: [0.35, 0.45, 0.5, 0.55, 0.6] }, right: { to: right.clone().addScaledVector(f, -0.05), f: V(s.x * 0.6, 0.5, s.z * 0.6), n: V(f.x * 0.3, -0.5, f.z * 0.3), p: V(0, -1, 0), c: [0.55, 0.85, 0.9, 0.95, 1.0] } } });
    const hl = prince.hand('left'), hr = prince.hand('right'), rest = hl.clone().addScaledVector(s, -0.03).addScaledVector(f, 0.022).add(V(0, -0.012, 0)); card.at({ p: rest.clone().add(V(0, -4.9 * drop * drop, 0)).addScaledVector(f, 0.12 * drop), q: turnTo(-0.12 - 3 * drop, H, 0.10 + 1.6 * drop) });
    const slot = card.slot(), endp = gone ? hr.clone().add(V(0.01, -0.15, 0)).addScaledVector(s, 0.05 * Math.sin(age * 9)) : slot; strap.at([hr.clone().addScaledVector(s, -0.05).add(V(0, -0.14, 0.01)), hr.clone().addScaledVector(s, -0.03).add(V(0, -0.05, 0)), hr.clone().addScaledVector(f, 0.02), hr.clone().lerp(endp, 0.5).add(V(0, gone ? -0.01 : -0.015 * (1 - pull), 0)).addScaledVector(f, 0.01), endp], (i) => V(f.x * 0.25 + s.x * 0.55, 0.65, f.z * 0.25 + s.z * 0.55).normalize());
    F.focus(c, 0.8); F.lamp(1, c.clone().addScaledVector(f, 0.45).add(V(0, 0.25, 0.1)), 0.16, '#fff0cf', 1.6); F.cam(t, c.clone().addScaledVector(f, 0.72).addScaledVector(s, 0.16).add(V(0, 0.15, 0)), c.clone().add(V(0, 0.012, 0)), { fov: 39, hand: 0.006, focus: rest }); return { exposure: 1.2, bloom: 0.55, dof: 0.24 };
  });

  // 14  he ties it, very carefully; she watches his hands
  const tie = (t, o = {}) => { // both hands at the knot on her left side
    const kn = sash.root.localToWorld(V(2.9, 5.6, 3.4)), f = V(Math.sin(H), 0, Math.cos(H)), s = V(f.z, 0, -f.x), w = o.work ?? 1, a = Math.sin(t * 3.1) * 0.012 * w, b = Math.cos(t * 3.1) * 0.012 * w; return { left: { to: kn.clone().addScaledVector(f, -0.135).addScaledVector(s, 0.060 + a).add(V(0, 0.030 + b, 0)), f: V(f.x - s.x * 0.45, -0.18, f.z - s.z * 0.45), n: V(-s.x * 0.8, -0.5, -s.z * 0.8), p: V(s.x, -0.8, s.z), c: [0.45, 0.42, 0.62, 0.85, 1.0] }, right: { to: kn.clone().addScaledVector(f, -0.135).addScaledVector(s, -0.055 - a).add(V(0, 0.020 - b, 0)), f: V(f.x + s.x * 0.45, -0.15, f.z + s.z * 0.45), n: V(s.x * 0.8, -0.5, s.z * 0.8), p: V(-s.x, -0.8, -s.z), c: [0.45, 0.42, 0.62, 0.85, 1.0] } };
  };
  const NEAR = on(0.60);
  F.shot(c13, c14, (t, k) => {
    night(t, { frame: 0.3 }); she(t, { tied: 1, yaw: A - 0.35, look: () => sash.root.localToWorld(V(5, 6, 9)), nod: 0.1, crest: 0.3, eye: 0.96, wet: 0.5, blink: 0.5, lamp: 1.4 }); he(t, NEAR, { pose: 'kneelBoth', lean: [0.42, 0, 0], look: bird.chest, face: { soft: 0.5, worried: 0.35 }, hands: tie(t) }); const m = prince.head().lerp(bird.eye, 0.55);
    F.focus(m, 1.3); F.rimFor(prince.head(), { k: 0.9, color: '#e8ffc8' }); F.rimFor(bird.eye, { k: 0.4, reach: 1.5, color: '#ffe2ae' }); const a = lerp(-0.05, 0.95, smooth(k)); F.cam(t, [m.x + Math.sin(a) * 1.80, m.y + 0.10, m.z + Math.cos(a) * 1.80], m.clone().add(V(0, -0.13, 0)), { fov: 41, hand: 0.008, focus: bird.eye.clone().lerp(prince.head(), 0.4) }); return { exposure: 1.25, bloom: 0.65, dof: 0.2 };
  });

  // 15  the card without its ribbon: first time it helped anyone
  const LIES = V(-0.52, 0, 0.36); LIES.y = G(LIES.x, LIES.z) + 0.030;
  F.shot(c14, T('a4'), (t, k) => {
    night(t, { wet: 0.7 }); card.at({ p: LIES, q: turnTo(-1.12, 0.35, 0.16) }); F.focus(LIES, 0.7); F.lamp(1, LIES.clone().add(V(-0.16, 0.40, 0.16)), 0.26, '#fff0cf', 1.6); F.lamp(0, LIES.clone().add(V(0.22, 0.22, -0.30)), 0.34, GREEN, 2.2); she(t, { lamp: 0 }); F.cam(t, LIES.clone().add(V(0.09 - 0.05 * k, 0.36 - 0.04 * smooth(k), 0.30)), LIES.clone().add(V(0.0, -0.016, 0.012)), { fov: 32, hand: 0.004, focus: LIES }); return { exposure: 1.35, bloom: 0.5, dof: 0.3 };
  });

  // 16  his hands stop on the knot; her light lies on his chin
  F.shot(T('a4'), T('p5'), (t, k) => {
    night(t, { fireflies: lerp(1, 0.6, k), grass: 0 }); const stop = 1 - smooth((t - T('a4')) / 0.35); she(t, { tied: 1, yaw: A - 0.2, look: prince.head(), eye: 0.92, crest: 0.3, life: 0.3, lamp: 0 }); he(t, NEAR, { pose: 'kneelBoth', lean: [0.40, 0, 0], look: bird.eye, face: [{ worried: 0.5, soft: 0.3 }, 'awe', smooth(k * 1.6) * 0.75], say: F.saying('prince', t), hands: tie(t * stop + (1 - stop) * T('a4'), { work: stop }), blush: 0.1 });
    const h = prince.head(); light(0.15, h.clone().addScaledVector(L, -0.30).add(V(0.02, -0.26, 0.05)), 1.8, '#7dff9a'); F.focus(h, 1.1); F.rimFor(h, { k: 0.8, key: 0.3, face: 0.55, rim: 1.4 }); const a = H - 0.34; F.cam(t, [h.x + Math.sin(a) * lerp(1.16, 1.02, smooth(k)), h.y - 0.10, h.z + Math.cos(a) * lerp(1.16, 1.02, smooth(k))], h.clone().add(V(0.02, -0.075, -0.01)), { fov: 34, hand: 0.006, focus: h }); return { exposure: 1.2, bloom: 0.65 };
  });

  // 17  the turn. She has found the right face at last. Then she looks away
  F.shot(T('p5'), T('n4'), (t, k) => {
    const away = smooth((t - E('p5') - 0.30) / 0.45); night(t, { wind: 0.5, fireflies: 0.7 }); he(t, NEAR, { pose: 'kneelBoth', lean: [0.40, 0, 0], away: true }); const aim = prince.head().lerp(V(1.6, top + 0.05, 0.9), away);
    she(t, { tied: 1, yaw: A + 0.15, say: F.saying('parrot', t), look: aim, eye: lerp(1.0, 0.72, away), low: lerp(1, 0.9, away), tilt: -0.34, pupil: 0.62, wet: 1.0, crest: lerp(0.3, 0.12, away), life: 0, blink: 0.0, ruff: 0.15, breath: 0.7, glow: 0.55, wind: 0.05 });
    F.focus(bird.eye, 0.8); F.rimFor(bird.eye, { k: 0.5, key: 0.8, rim: 1.7, color: '#ffe2ae', reach: 1.6 }); around(t, bird.eye, lerp(0.58, 0.52, smooth(k)), A + 0.36, 0.0, { fov: 27, shift: V(-0.004, -0.024, 0), hand: 0.0015 }); return { exposure: 1.2, bloom: 0.75, dof: 0.34 };
  });

  // 18  up, on his notebook: a medal, a moon, a hero
  const c18 = Q('n4', 0.52), HERO = { moon: [0.045, 0.335, -1], clouds: 0.22 }, heroGap = ['hero', V(NEST.x, top, NEST.z + 0.7), V(0.04, 0.33, -1), 0.44];
  F.shot(T('n4'), c18, (t, k, age) => {
    night(t, { frame: 0.4, big: 2.5, low: 1, mist: 0.6, gap: heroGap }, HERO); const up = outBack(clamp((age - 0.1) / 0.6)); she(t, { tied: 1, yaw: -0.45, crouch: lerp(1.1, -0.35, up), lean: lerp(0.1, -0.24, up), neck: lerp(0, 1.5, up), nod: lerp(0.2, -0.20, up), crest: lerp(0.1, 1, up), eye: 0.72, low: 0.72, bend: -0.05, tilt: 0.15, ruff: 0.55 * up, fan: 0.45 * up, tail: 0.12, blink: 0, life: 0.1, glow: 0.8, lamp: 0.9 });
    F.focus(NEST, 1.1); F.rimFor(bird.chest, { k: 0.5, key: 1.0, rim: 2.2, color: '#ffe2ae', reach: 1.6 }); F.cam(t, [0.05, top + 0.035, 0.38 - 0.06 * smooth(k)], [NEST.x + 0.004, top + 0.150, NEST.z], { fov: 37, hand: 0.004, focus: bird.chest }); return { exposure: 1.2, bloom: 0.75, dof: 0.2 };
  });

  // 19  one step. The camera does not move
  const fallen = (t, k, o = {}) => { // k 0: she stands, 1: she lies on her face, the tail at the moon
    const e = inCubic(k), x = NEST.x - 0.115, y = top + lerp(0.012, 0.052, smooth(k)); she(t, { tied: 1, p: V(x, y, NEST.z + 0.03), yaw: -1.28, pitch: lerp(-0.02, 1.92, e), crouch: -0.2, neck: lerp(1.2, 0.2, k), crest: lerp(1, 0.55, k), nod: lerp(-0.15, -0.38, e), ruff: 0.3, tail: lerp(0.1, 0.22, k), fan: 0.5, blink: 0, life: 0, ...o }); };
  F.shot(c18, T('p6'), (t, k, age) => {
    night(t, { big: 2.5, low: 1, mist: 0.6, gap: heroGap }, { moon: [0.02, 0.185, -1], clouds: 0.22 }); F.on(bed); const on1 = Q('n4', 0.62), step = smooth((t - on1) / 0.32), tip = clamp((t - on1 - 0.42) / 0.44), hit = t - on1 - 0.86;
    if (tip <= 0) she(t, { tied: 1, p: V(NEST.x - 0.115 * step, NEST.y - 0.010 * step + 0.026 * Math.sin(step * Math.PI), NEST.z + 0.03 * step), yaw: -1.28, crouch: -0.3, lean: lerp(-0.22, -0.14, step), neck: 1.4, nod: -0.18, crest: 1, eye: 0.70, low: 0.74, tilt: 0.15, ruff: 0.5, fan: 0.4, blink: 0, life: 0 });
    else fallen(t, tip, { eye: 0.9, rise: hit > 0 ? 0.9 * Math.exp(-hit * 9) * Math.abs(Math.sin(hit * 16)) : 0, tail: 0.22 + (hit > 0 ? 0.25 * Math.exp(-hit * 5) * Math.cos(hit * 22) : 0) });
    F.focus(NEST, 1.1); F.rimFor(NEST.clone().add(V(-0.1, 0.16, 0)), { k: 0.6, key: 1.0, rim: 1.6, color: '#ffe2ae', reach: 1.6 }); F.cam(t, [-0.06, top + 0.27, 0.70], [-0.02, top + 0.060, NEST.z], { fov: 38, hand: 0.0, focus: NEST.clone().add(V(-0.05, 0.1, 0)) }); if (hit > 0) F.shake(t, on1 + 0.86, 0.008, 0.3); return { exposure: 1.2, bloom: 0.6, dof: 0.2 };
  });

  // 20  full dignity at the height of the moss
  F.shot(T('p6'), T('n5'), (t, k) => {
    night(t, { big: 2.5, low: 1, mist: 0.6, gap: heroGap }, { moon: [-0.12, 0.24, -1], clouds: 0.22 }); F.on(bed); const cam = V(-0.10, top + 0.085, 0.10); fallen(t, 1, { p: V(NEST.x - 0.115, top + 0.112, NEST.z + 0.03), say: 0.6 * +!!F.saying('parrot', t) * (0.5 + 0.5 * Math.sin(t * 23)), look: cam, eye: lerp(0.80, 0.70, k), low: 0.84, tilt: 0.05, pupil: 0.46, crest: 0.45 + 0.12 * Math.sin(t * 5), blink: 0 });
    const l = bird.eye.clone(); F.focus(l, 0.7); F.rimFor(l, { k: 0.5, key: 1.1, rim: 1.5, color: '#ffe2ae', reach: 1.5 }); F.cam(t, cam, l.clone().add(V(0.02, -0.030, 0)), { fov: 33, hand: 0.003, focus: l }); return { exposure: 1.2, bloom: 0.6, dof: 0.24 };
  });

  // 21  it breaks out of him
  F.shot(T('n5'), T('n6'), (t, k, age) => {
    night(t, { fireflies: 1.5, grass: 0 }); swarm.at(1.3 * smooth((age - 0.3) / 0.9)); fallen(t, 1, {}); gone(); const out1 = smooth((age - 0.22) / 0.35), q = Math.sin(t * 13.5) * (0.6 + 0.4 * Math.sin(t * 2.1)) * out1, hold = 1 - out1; he(t, on(0.74), { pose: 'kneelBoth', lean: [lerp(0.26, 0.02, out1) + 0.035 * q, 0.05, 0.04 * out1], nod: lerp(0.10, -0.20, out1) + 0.035 * q, tilt: 0.12 * out1, look: age < 0.3 ? bird.chest : null, lookK: hold, face: age < 0.22 ? { soft: 0.5, BRW_Surprised: 0.4, MTH_Down: 0.3 } : [{ happy: 0.8, BRW_Surprised: 0.4 }, 'laugh', smooth((age - 0.2) / 0.25)], say: out1 > 0.3 ? 0 : 0, blush: 0.35 * out1 });
    const h = prince.head(); light(0.07, h.clone().addScaledVector(L, -0.35).add(V(0, -0.28, 0.08)), 2, '#b8ff9a'); F.focus(h, 1.1); F.rimFor(h, { k: 1.05, key: 1.1, color: '#ffe0a8' }); around(t, h, 1.0, H - 0.62, -0.03, { fov: 35, shift: V(0.01, -0.09, 0), hand: 0.03 }); return { exposure: 1.3, bloom: 0.75 };
  });

  // 22  every insect stops, every light goes out
  const outAt = Q('n6', 0.62);
  F.shot(T('n6'), T('p7'), (t, k) => {
    const off = ss(outAt, outAt + 0.16, t), kill = 1 - off; swarm.at(1.5 * kill); night(t, { frame: 0.9, fireflies: 2.0 * kill, glow: lerp(2.4, 0.05, off), pollen: 0.6 * kill, wind: 1 - 0.95 * off, shafts: 1 - 0.7 * off }); F.film.lights.sun.intensity *= lerp(1, 0.42, off); F.film.lights.hemi.intensity *= lerp(1, 0.5, off);
    fallen(t, 1, { lamp: 2.2, glow: 0.7 }); he(t, on(0.74), { lite: true, pose: 'kneelBoth', lean: [0.05, 0, 0], face: ['laugh', 'worried', smooth((t - outAt - 0.1) / 0.3)], look: t > outAt + 0.3 ? V(0.9, 2.6, 3.4) : bird.chest }); F.focus(on(0.4, 0.5), 2.6); F.rimFor(prince.head(), { k: 1.2, key: 0.8 });
    const e = smooth(k); F.cam(t, [lerp(0.42, 0.62, e), lerp(1.25, 1.75, e), lerp(2.6, 4.9, e)], [-0.10, lerp(0.72, 0.95, e), -0.4], { fov: 42, hand: 0.01, focus: on(0.4, 0.5) }); return { exposure: lerp(1.3, 1.12, off), bloom: 0.75, vig: lerp(0.42, 0.65, off) };
  });

  // 23  a crime. The end of the ribbon lifts, and there is no wind
  const c23 = E('p7') + 0.28;
  F.shot(T('p7'), c23, (t, k) => {
    night(t, { wind: 0, fireflies: 0, glow: 0.1, leaves: 0, shafts: 0.4, pollen: 0 }); F.film.lights.sun.intensity *= 0.6; she(t, { tied: 1, yaw: A + 0.30, say: F.saying('parrot', t), look: () => V(-0.75, top + 0.62, 0.7), eye: lerp(0.78, 0.46, smooth(k * 1.8)), low: 0.86, bend: 0.04, tilt: 0.55, pupil: 0.26, crest: 0.05, neck: 0.6, life: 0, blink: 0, wind: 0, lift: smooth((k - 0.25) / 0.6), ruff: 0.1, glow: 0.34, lamp: 0.6 });
    F.focus(bird.eye, 0.8); F.rimFor(bird.eye, { k: 0.45, key: 0.7, rim: 1.8, color: '#dff0ff', rimColor: '#cfe6ff', reach: 1.6 }); around(t, bird.chest, lerp(0.86, 0.78, smooth(k)), A + 0.80, 0.05, { fov: 31, shift: V(0.0, 0.026, 0), hand: 0.002, focus: bird.eye }); return { exposure: 1.02, bloom: 0.7, dof: 0.3, sat: 0.92, vig: 0.6 };
  });
  // 24  seen from above: somebody else looks, and silver light comes down
  F.shot(c23, T('p8'), (t, k) => {
    const e = smooth(k); night(t, { wind: 0.1, fireflies: 0, glow: 0.1, frame: 1, leaves: 0, pollen: 0, shafts: 0, mist: 0.4, sun: lerp(0.35, 2.4, e), env: 0.3 }, { light: [0.25, 1, -0.45] }); F.film.lights.sun.color.set('#dbe8ff'); she(t, { tied: 1, look: V(0.3, 5, 0.6), glow: 0.8, lamp: 2.6, crest: 0.1 }); he(t, on(0.74), { lite: true, pose: 'kneelBoth', look: V(0.3, 6, 0.6), nod: -0.35, lean: [-0.12, 0, 0], face: 'awe' }); const c = on(0.3, 0.3); F.focus(c, 2.6);
    F.cam(t, [0.45, 4.3 - 0.35 * k, 1.60], [-0.16, 0.2, 0.02], { fov: 36, roll: 0.10 + 0.05 * k, hand: 0.006, focus: c }); return { exposure: 1.15, bloom: 0.7, sat: 0.9, tint: '#e4efff', vig: 0.65 };
  });
  // 25  the night opens an eye. The green light goes out
  F.shot(T('p8'), 1e9, (t, k) => {
    const a = E('p8'), first = pulse(t, Q('p8', 0.35), a - 0.05, 0.35) * 0.30, open = Math.max(first, smooth((t - a - 0.10) / 1.1)), out2 = 1 - ss(a + 0.75, a + 1.25, t); night(t, { wind: 0.15, fireflies: 0, glow: 0.08, frame: 0.8, leaves: 0, pollen: 0, shafts: 0, gap: ['eye', V(-0.1, 0.35, 1.5), eyeDir, 0.36] }, { cracks: open, moon: 0, clouds: 0.18, light: eyeDir.toArray() }); F.film.lights.sun.intensity *= lerp(0.25, 0.9, open);
    she(t, { tied: 1, say: F.saying('parrot', t), look: V(0.1, 9, -13), glow: 0.13 + 0.62 * out2, stars: 0.8 * out2, lamp: 2.0 * out2, crest: 0.2, neck: 0.5, yaw: -2.75, life: 0, wind: 0 }); he(t, on(0.74), { pose: 'kneelBoth', lite: true, yaw: 2.9, look: V(0.1, 9, -13), face: 'awe', lean: [-0.05, 0, 0] }); F.focus(on(0.3, 0.5), 2.2); F.lamp(1, NEST.clone().add(V(0.10, 0.55, -0.12)), 0.30 * open, '#d6e8ff', 1.6); F.rimFor(prince.head(), { k: 0.9, key: 0.1, face: 0.05, rim: 1.6, rimColor: '#dcecff' }); F.rimFor(bird.chest, { k: 0.5, key: 0.12, face: 0.1, rim: 3 * open + 0.6, rimColor: '#dcecff', reach: 1.6 });
    const e = smooth(inv(T('p8'), tail, t)); F.cam(t, [-0.27, 0.40, 1.52 - 0.10 * e], [-0.25, 1.60 + 0.05 * e, -1.4], { fov: 60, hand: 0.008, focus: V(0, 6, -9) }); return { exposure: 1.2, bloom: 0.85, dof: 0.05, vig: 0.5 };
  });

  const border = F.own(P.wall({ x: 2, z: -1.75, y: rim.ground(0, -1.75) }));
  const done = F.done(), info = ctx.renderer.info; info.autoReset = false; // tells the cost of each picture
  return { ...done, frame: (t) => { info.reset(); const G2 = done.frame(t); if (new URLSearchParams(location.search).get('w') !== '1080') setTimeout(() => console.error(`t ${t.toFixed(2)} shot ${done.shotAt(t) + 1} calls ${info.render.calls} tris ${Math.round(info.render.triangles / 1000)}k`)); return G2; } };
}
