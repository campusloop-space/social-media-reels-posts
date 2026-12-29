// Plays a compiled story (script.json from timeline.py). Every frame is a pure function of t.
import * as THREE from 'three';
import { V, clamp, lerp, inv, ss, smooth, outCubic, outExpo, noise, rng, group, mesh, mat, softDot } from '/lib.js';
import { SETS, moonSky } from '/sets.js';
import { buildLights, makeSky } from '/world.js';
import { Cracks, Ring, Float, Trails, Dust, Smash } from '/fx.js';
import { makeActor, makeGiant, poseOf, FACES, isLying } from '/actors.js';
import { makeProp, tickProp, FACING } from '/props.js';
import { loadModels } from '/models.js';
import { mix } from '/cast.js';
import { speak, listen, Eyes, mouthAt, FREE_HANDS } from '/acting.js';
import { Words } from '/words3d.js';

// hemi: [sky, ground, k], key/rim: [colour, k], sky: [top, mid, low, stars]
const LIGHT = {
  day: { hemi: ['#e6eeff', '#a08a78', 1.05], key: ['#fff0d2', 1.9], rim: ['#ffe2b0', 0.5], env: 0.5, sky: ['#3a7fe0', '#86bff5', '#ffe9c9', 0], fog: ['#b9cdea', 0.006], pane: '#a9d4ff', tube: 0.9, lamp: 0, exp: 0.8, bloom: 0.3, vig: 0.35 },
  dusk: { hemi: ['#b79ae0', '#5a4058', 0.75], key: ['#ffb47c', 1.6], rim: ['#ff7ab0', 0.8], env: 0.32, sky: ['#241a5a', '#8a4a9e', '#ff9a62', 0.3], fog: ['#6a4078', 0.008], pane: '#ff9a62', tube: 1.0, lamp: 7, exp: 0.95, bloom: 0.55, vig: 0.5 },
  night: { hemi: ['#7c86ff', '#2a1838', 0.5], key: ['#c3ccff', 1.05], rim: ['#a04bff', 0.8], env: 0.24, sky: ['#050414', '#1c1650', '#5b2f86', 1], fog: ['#1b1442', 0.0075], pane: '#24306e', tube: 1.2, lamp: 9, exp: 1.1, bloom: 0.65, vig: 0.55 },
  tube: { hemi: ['#dfe4ff', '#5a5272', 0.95], key: ['#eef1ff', 1.15], rim: ['#a37bff', 0.5], env: 0.34, sky: ['#050414', '#1c1650', '#5b2f86', 1], fog: ['#2a2450', 0.006], pane: '#1d2756', tube: 1.6, lamp: 4, exp: 0.92, bloom: 0.45, vig: 0.5 },
  lamp: { hemi: ['#6a68c0', '#3a2438', 0.42], key: ['#8f9bff', 0.55], rim: ['#7c5cff', 0.7], env: 0.18, sky: ['#050414', '#141040', '#3a2466', 1], fog: ['#17123a', 0.008], pane: '#2b3a86', tube: 0.05, lamp: 16, exp: 1.12, bloom: 0.7, vig: 0.62 },
  eerie: { hemi: ['#6b9aa6', '#1c1838', 0.72], key: ['#b4e0da', 1.15], rim: ['#46ffc8', 0.55], env: 0.16, sky: ['#02060c', '#0c2432', '#1f4a52', 0.8], fog: ['#0b1c26', 0.02], pane: '#1c4a52', tube: 0.55, lamp: 4, exp: 1.12, bloom: 0.6, vig: 0.72, tint: '#e6fff6', sat: 0.86, flicker: true },
  red: { hemi: ['#a04060', '#1a0a18', 0.42], key: ['#ff9a8a', 0.9], rim: ['#ff3a3a', 1.1], env: 0.16, sky: ['#0c0208', '#3a0a1a', '#a02a2a', 0.5], fog: ['#2a0814', 0.012], pane: '#7a1a2a', tube: 0.3, lamp: 6, exp: 1.1, bloom: 0.7, vig: 0.66 },
  gold: { hemi: ['#6f78d8', '#4a2a34', 0.55], key: ['#ffd9a6', 1.0], rim: ['#8fa8ff', 0.75], env: 0.24, sky: ['#040a24', '#0c1c4e', '#24407e', 1], fog: ['#101c48', 0.009], pane: '#2b3a86', tube: 0.3, lamp: 15, exp: 1.14, bloom: 0.72, vig: 0.5 },
  show: { hemi: ['#a06aff', '#2a1040', 0.6], key: ['#ffd0f0', 1.0], rim: ['#38c6ff', 1.1], env: 0.24, sky: ['#050414', '#1a0f40', '#3a1a66', 0.8], fog: ['#1a0f3a', 0.012], pane: '#24306e', tube: 1, lamp: 14, exp: 1.08, bloom: 0.75, vig: 0.55 },
};
// where the camera may stand: [half width, furthest back, furthest front]
const BOUNDS = { room: [3.4, -3.5, 7], class: [4.6, -5.9, 8.4], hall: [4.6, -5.9, 8.4], library: [4.3, -5.8, 8], mess: [5.6, -6.1, 8], corridor: [1.75, -9.9, 9], office: [3.9, -4.2, 5.6], river: [40, -30, 4.55] };
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hashN = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

// Drifting particles around the camera target.
class Bits {
  constructor(scene, kind) {
    const S = { petals: ['#f4a9c4', '#fadbe4', '#e889ab'], confetti: ['#ffce3a', '#ff4f9e', '#38c6ff', '#a04bff', '#5dff9a'], snow: ['#ffffff', '#dfe6ff'], rain: ['#a9c4ff'], pages: ['#fdf9ee', '#efe8ff'], hearts: ['#ff5a8a', '#ff9ec4'], sparks: ['#ffb02a', '#ff6a3a'] }[kind]; this.kind = kind; const heart = () => { const h = new THREE.Shape(); h.moveTo(0, -0.5); h.bezierCurveTo(-0.9, 0.1, -0.45, 0.75, 0, 0.32); h.bezierCurveTo(0.45, 0.75, 0.9, 0.1, 0, -0.5); return new THREE.ShapeGeometry(h); };
    const size = { petals: 0.1, confetti: 0.1, snow: 0.05, rain: 0.02, pages: 0.42, hearts: 0.22, sparks: 0.05 }[kind], geo = kind === 'hearts' ? heart() : new THREE.PlaneGeometry(1, kind === 'rain' ? 26 : kind === 'pages' ? 1.35 : 0.8); this.n = { rain: 420, snow: 320, pages: 46, hearts: 34 }[kind] || 190; this.size = size; this.m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: kind === 'rain', opacity: kind === 'rain' ? 0.35 : 1 }), this.n); this.m.frustumCulled = false; const r = rng(hashN(kind)), c = new THREE.Color(); this.o = Array.from({ length: this.n }, (_, i) => { this.m.setColorAt(i, c.set(S[Math.floor(r() * S.length)]).multiplyScalar(kind === 'hearts' || kind === 'sparks' ? 1.4 : 0.9)); return [r() * 15 - 7.5, r() * 8, r() * 15 - 7.5, 0.5 + r(), r() * 6.28]; }); scene.add(this.m); this.m.visible = false;
  }
  at(c, t) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), up = this.kind === 'hearts' || this.kind === 'sparks', v = { petals: 0.55, confetti: 1.5, snow: 0.7, rain: 13, pages: 0.8, hearts: 0.7, sparks: 1.4 }[this.kind]; this.m.visible = true; this.o.forEach(([x, y, z, s, p], i) => { const fall = (t * v * s) % 8, Y = up ? (y + fall) % 8 : (y - fall + 8) % 8, w = this.kind === 'rain' ? 0 : 0.5; if (this.kind === 'rain') q.identity(); else { e.set(up && this.kind === 'hearts' ? 0 : t * s * 1.6 + p, up && this.kind === 'hearts' ? Math.sin(t + p) * 0.6 : t * s + p, p); q.setFromEuler(e); } M.compose(V(c.x + x + Math.sin(t * 0.8 + p) * w, Y, c.z + z + Math.cos(t * 0.6 + p) * w), q, V(this.size, this.size, this.size)); this.m.setMatrixAt(i, M); }); this.m.instanceMatrix.needsUpdate = true; }
}

export async function build({ scene, camera, logo, script }) {
  await loadModels();
  const spoken = script.shots.flatMap((s) => s.speaks).sort((a, b) => a.at - b.at), eyes = new Eyes(spoken), CORNERS = { smirk: 0.6, grin: 1, worry: -0.8 };
  const lastLine = (who, t) => spoken.findLast((l) => l.who === who && l.at <= t);
  const L = buildLights(scene), sky = makeSky(scene), S = script.shots, sets = {}, actors = {}, props = {}, words = [], bits = {}; L.hemi.intensity = 0;
  const logoTex = new THREE.Texture((() => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(logo, 262, 232, 496, 506, 0, 0, 256, 256); return c; })()); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.needsUpdate = true;
  const pool = [0, 1, 2].map(() => { const p = new THREE.PointLight('#ffb765', 0, 13, 1.7); scene.add(p); return p; }); scene.fog = new THREE.FogExp2('#1b1442', 0.0075);
  const cracks = new Cracks(scene, '#9fb2ff', 7, 4), ring = new Ring(scene), dust = new Dust(scene), smash = new Smash(scene, 40), lazy = {}; const float = () => (lazy.float ||= new Float(scene, 60, 40)), trails = () => (lazy.trails ||= new Trails(scene));
  const propKey = (p) => p.kind + '=' + (p.arg || '') + (p.n || '');
  for (const s of S) {
    if (!sets[s.set]) { sets[s.set] = SETS[s.set](scene); const m = sets[s.set]; m.g.visible = false; if (m.moon) moonSky(m.g, ...m.moon); m.panes = m.panes || (m.pane ? [m.pane] : []); m.tubes = m.tubes || (m.tube ? [m.tube] : []); m.tubeBase = m.tubes.map((x) => x.color.clone()); m.fans = m.g.children.filter((o) => o.userData.spin); }
    for (const c of s.cast) if (!actors[c.who]) { actors[c.who] = c.giant ? makeGiant(c.giant, c.scale || 1.5) : makeActor(c.who, logoTex, c.hat); scene.add(actors[c.who].root); }
    for (const p of s.props) if (!props[propKey(p)]) { props[propKey(p)] = makeProp(p.kind, p.arg, logo); scene.add(props[propKey(p)]); }
    for (const f of s.fx) if (['petals', 'confetti', 'snow', 'rain', 'pages', 'hearts', 'sparks'].includes(f) && !bits[f]) bits[f] = new Bits(scene, f);
    if (s.fx.includes('float')) float(); if (s.fx.includes('trails')) trails(); words.push(s.big ? new Words(scene, s.big, /[\u0900-\u097f]/.test(s.big) ? 34 : 26) : null);
  }
  if (script.talk) S.forEach((s) => { s.faces = Object.fromEntries(s.cast.map((c) => [c.who, eyes.main(c.who, s)])); });
  const wire = new THREE.Mesh(new THREE.BufferGeometry(), mat('#f4f0ff', { rough: 0.4, rimS: 0.3 })); scene.add(wire);

  // ---- staging ----
  const spotOf = (set, n) => { const m = String(n).match(/^(-?[\d.]+),(-?[\d.]+)(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?$/); if (m) return [+m[1], +m[2], m[3] ? +m[3] * Math.PI / 180 : 0, 'stand', +(m[4] || 0)]; const q = set.spots[n]; if (!q) throw new Error(`no spot ${n} in this set`); return q; };
  const headOf = (a) => { a.root.updateMatrixWorld(true); return a.head.localToWorld(V(0, 0.3, 0)); };
  const facing = (a) => { const d = V(0, 0, 1).transformDirection(a.head.matrixWorld); d.y = 0; return d.lengthSq() < 0.12 ? V(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y)) : d.normalize(); };
  const bodyDir = (a) => V(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y));
  // In one long take nobody may jump into the next pose: this is how the same person stood at the end of the shot before.
  const BLEND = 0.4;
  function earlier(s, set, c, t) {
    const b = S[s.i - 1], o = s.cam.type === 'go' && b?.cam.type === 'go' && b.cast.find((q) => q.who === c.who); if (!o || (o.to || o.from) !== c.from) return null;
    const A = spotOf(set, o.from), Z = o.to && spotOf(set, o.to), pose = o.pose || (Z ? 'walk' : A[3]); return { p: poseOf(pose, t + hashN(c.who) * 0.013, ['sit', 'desk'].includes(A[3]) && !Z), yaw: Z ? Math.atan2(Z[0] - A[0], Z[1] - A[1]) : A[2] };
  }
  function place(s, set, t, lt, k) {
    const posed = [];
    for (const c of s.cast) {
      const a = actors[c.who], A = spotOf(set, c.from), Z = c.to ? spotOf(set, c.to) : A, q = c.to ? smooth(lerp(0.06, 0.96, k)) * 0.35 + lerp(0.02, 0.98, k) * 0.65 : 0, pose = c.pose || (c.to ? 'walk' : A[3]), seated = ['sit', 'desk'].includes(A[3]) && !c.to; a.root.visible = true;
      const x = lerp(A[0], Z[0], q), z = lerp(A[1], Z[1], q), y = lerp(A[4] || 0, Z[4] || 0, q); let yaw = c.to ? Math.atan2(Z[0] - A[0], Z[1] - A[1]) : A[2]; if (c.yaw !== undefined) yaw = c.yaw * Math.PI / 180; const gs = c.giant ? c.scale || 1.5 : 0; if (gs) a.root.scale.setScalar(gs);
      let p = { ...poseOf(pose, t + hashN(c.who) * 0.013, seated) }; const old = lt < BLEND && earlier(s, set, c, t); if (old) { const e = smooth(lt / BLEND); p = mix(old.p, p, e); yaw = old.yaw + wrapPi(yaw - old.yaw) * e; } a.root.position.set(x, y, z); a.root.rotation.set(0, yaw, 0); if (isLying(pose)) { a.root.rotation.set(-Math.PI / 2, 0, 0); a.root.position.set(x, y + 0.16, z); }
      a.pose(p); if (seated && !['sit', 'desk'].includes(pose)) a.pose({ ...p, lift: 0 }); posed.push([c, a, yaw, p, pose]);
    }
    const gaze = (a, yaw, T) => { const h = headOf(a), d = T.clone().sub(h); return [clamp(wrapPi(Math.atan2(d.x, d.z) - yaw), -1.15, 1.15) * (s.cam.type === 'two' ? 0.55 : 0.9), clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.7, 0.6)]; };
    const seen = (n) => n && s.cast.some((c) => c.who === n) && actors[n];
    for (const row of script.talk ? posed : []) { // conversations: the speaker acts, everybody else follows with their eyes
      const [c, a, yaw, p0, pose] = row, sd = hashN(c.who) % 50, line = lastLine(c.who, t); let p = line && t < line.until + 0.5 ? speak(p0, line, t, sd, FREE_HANDS.has(pose)) : listen(p0, t, sd);
      const e = !c.look && eyes.at(c.who, pose, t, s.cast.map((q) => q.who)); if (e) { const [y0, x0] = seen(e.from) ? gaze(a, yaw, headOf(actors[e.from])) : [0, 0], [y1, x1] = seen(e.to) ? gaze(a, yaw, headOf(actors[e.to])) : [0, 0]; p = { ...p, headY: (p.headY || 0) + lerp(y0, y1, e.k), headX: (p.headX || 0) + lerp(x0, x1, e.k) }; }
      row[3] = p;
    }
    if (script.talk) for (const [c, a, , p, pose] of posed) { a.pose(p); if (['sit', 'desk'].includes(spotOf(set, c.from)[3]) && !c.to && !['sit', 'desk'].includes(pose)) a.pose({ ...p, lift: 0 }); }
    for (const [c, a, yaw, p, pose] of posed) { // everybody stands in place before anybody looks at somebody
      if (c.look) { const T = c.look === 'cam' ? camera.position : actors[c.look] ? headOf(actors[c.look]) : V(...String(c.look).split(',').map(Number)), h = headOf(a), d = T.clone().sub(h), rel = wrapPi(Math.atan2(d.x, d.z) - yaw); p.headY = clamp(rel, -1.15, 1.15) * (s.cam.type === 'two' ? 0.55 : 0.9); p.headX = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.7, 0.6); a.pose(p); }
      const f = { ...(FACES[c.face] || FACES.calm) }; if (c.face && !FACES[c.face] && !c.giant) throw new Error('unknown face ' + c.face); const sd = hashN(c.who) * 0.37, blink = Math.abs(((t + sd) % 3.1) - 1.5) < 0.06; if (blink && (f.eyes ?? 0.95) > 0.2) f.eyes = 0.08; else f.eyes = f.eyes ?? 0.95;
      const line = lastLine(c.who, t), talking = line && t < line.until, shape = talking ? mouthAt(line, t) : 'M'; if (talking) { f.mouth = `v${shape}${CORNERS[f.mouth] || 0}`; if (line.stress.some((q) => t > q - 0.05 && t < q + 0.3)) f.browY = (f.browY || 0) + 0.4; }
      if (c.giant) { a.mood(shape !== 'M' ? 'speak' : c.face === 'shock' ? 'shock' : c.face === 'sad' || c.face === 'worry' ? 'plead' : 'stern'); a.tick(t); } else a.face(f); for (const e of a.extra || []) e(t, pose === 'run' ? 2 : 1);
    }
  }
  function propsAt(s, set, t, cam) {
    for (const p of s.props) {
      const o = props[propKey(p)], k = o.userData.kind; o.visible = true; o.rotation.set(0, 0, 0); o.scale.setScalar(p.scale || 1); const w = String(p.at || ''), who = w.split('.')[0], a = actors[who];
      if (a) { a.root.updateMatrixWorld(true); const h = a.hand[w.split('.')[1] === 'L' ? 'L' : 'R'].localToWorld(V(0, -0.1, 0.07)), two = ['sheet', 'open', 'laptop', 'letter', 'box', 'bag', 'thali', 'capsule', 'trophy', 'maggi', 'samosa', 'bucket', 'clock', 'kettle'].includes(k) || (k === 'book' && w.split('.')[1] !== 'L'); if (two) h.lerp(a.hand.L.localToWorld(V(0, -0.1, 0.07)), 0.5); const f = facing(a); if (FACING.has(k)) { h.y += o.userData.size * (k === 'phone' ? 0.24 : 0.2); h.addScaledVector(f, 0.05); if (script.talk && k === 'phone' && s.cam.type !== 'insert') h.y -= o.userData.size * 0.42; if (!p.show && s.cam.type !== 'insert' && ['sheet', 'open', 'book', 'letter'].includes(k)) { h.y -= 0.34; o.scale.setScalar((p.scale || 1) * 0.8); } o.position.copy(h); o.lookAt(p.show && s.cam.type !== 'insert' ? camera.position : headOf(a)); } else { o.position.copy(h); o.rotation.y = Math.atan2(f.x, f.z); if (k === 'mic' && ['cu', 'ecu'].includes(s.cam.type)) { o.position.y -= 0.24; o.scale.setScalar((p.scale || 1) * 0.8); } else if (k === 'umbrella') { o.position.y += 1.08; } else if (['box', 'bag', 'capsule', 'bucket', 'clock', 'kettle'].includes(k)) { const near = s.cam.type === 'insert'; o.position.y -= near ? 0.14 : k === 'bag' ? 0.76 : 0.5; if (!near) o.scale.setScalar((p.scale || 1) * 0.8); } } if (p.show && k === 'clock') o.lookAt(camera.position.x, o.position.y, camera.position.z); }
      else { const T = set.tops[w]; let q; if (T) q = T; else if (/^-?[\d.]+,/.test(w)) q = w.split(',').map(Number); else if (set.spots[w]) q = [set.spots[w][0], set.spots[w][4] || 0, set.spots[w][1]]; else throw new Error(`no place ${w} for ${k}`); o.position.set(q[0], q[1], q[2]); o.rotation.y = (q[3] || 0) * Math.PI / 180; if (FACING.has(k)) { o.position.y += o.userData.size * 0.5; const eye = s.cam.type === 'insert' ? V(...set.wide[0]) : camera.position; o.lookAt(eye.x, k === 'phone' ? eye.y : o.position.y, eye.z); } else if (p.face) o.lookAt(camera.position.x, o.position.y, camera.position.z); }
      tickProp(o, t);
    }
  }

  // ---- camera grammar ----
  // Where somebody faces during a whole shot. The camera uses this instead of the moving head.
  const steady = (a, s) => { const who = Object.keys(actors).find((n) => actors[n] === a), b = actors[s.faces?.[who]]; if (!b || !s.cast.some((c) => c.who === s.faces[who])) return bodyDir(a); const d = b.root.position.clone().sub(a.root.position), yaw = a.root.rotation.y, q = yaw + clamp(wrapPi(Math.atan2(d.x, d.z) - yaw), -1.15, 1.15) * 0.9; return V(Math.sin(q), 0, Math.cos(q)); };
  // One continuous take: each `go` shot starts where the one before it ended.
  const GO = 1.5, goal = (s) => { const [a, b] = s.cam.a.split('>'), l = V(...b.split(',').map(Number)); return { l, p: V(...a.split(',').map(Number)), fov: s.cam.fov }; };
  const drift = (q, k) => q.p.clone().sub(q.l).multiplyScalar(1 - 0.05 * k).add(q.l);
  function goCam(s, lt, k) {
    const now = goal(s), before = S[s.i - 1]?.cam.type === 'go' ? goal(S[s.i - 1]) : null, e = before ? smooth(smooth(lt / Math.min(GO, s.end - s.at))) : 1;
    if (!before) return { p: drift(now, k), l: now.l, fov: now.fov };
    return { p: drift(before, 1).lerp(drift(now, k), e), l: before.l.clone().lerp(now.l, e), fov: lerp(before.fov, now.fov, e) };
  }
  function shotCam(s, set, t, lt, k) {
    const c = s.cam, mv = new Set(c.moves), A = c.a && actors[c.a], hero = A || (s.cast[0] && actors[s.cast[0].who]), toLens = s.cast.some((q) => actors[q.who] === hero && q.look === 'cam'), ang = (c.ang ?? (s.i % 2 ? 16 : -16)) * Math.PI / 180 + (mv.has('orbit') ? lerp(-0.3, 0.3, smooth(k)) : mv.has('orbitL') ? lerp(0.3, -0.3, smooth(k)) : lerp(-0.03, 0.03, k)); let push = mv.has('in') ? lerp(1.14, 0.88, smooth(k)) : mv.has('out') ? lerp(0.84, 1.2, smooth(k)) : lerp(1.02, 0.98, k); if (mv.has('snap')) push *= lerp(1.5, 1, outExpo(lt / 0.32)); push *= c.dist || 1;
    let p, l, fov = 34; const H = hero && headOf(hero), F = hero && (toLens ? bodyDir(hero) : script.talk ? steady(hero, s) : facing(hero)), turn = (d, a) => V(d.x * Math.cos(a) + d.z * Math.sin(a), 0, -d.x * Math.sin(a) + d.z * Math.cos(a)), g = hero && (hero.scale || hero.root.scale.x);
    const titled = s.big && !s.fx.includes('low') && !s.fx.includes('mid'), cast = s.cast.find((q) => actors[q.who] === hero), lying = cast && isLying(cast.pose || spotOf(set, cast.from)[3]), partner = cast && (cast.look ? actors[cast.look] : script.talk && s.cast.some((q) => q.who === s.faces?.[cast.who]) && actors[s.faces[cast.who]]);
    // The side the audience sits on: square to the line between two people, on the side their bodies face.
    const audience = (a, b) => { const q = b.root.position.clone().sub(a.root.position), n = V(-q.z, 0, q.x).normalize(), f = bodyDir(a).add(bodyDir(b)); if (n.dot(f) < -0.02 || (Math.abs(n.dot(f)) <= 0.02 && n.z < 0)) n.negate(); return n; };
    const front = (dist, dy, ly, f) => { fov = f; if (titled && c.type === 'low') { ly = 0.05 + (g > 1.2 ? 0.5 : 0.2); dist *= g > 1.2 ? 1.22 : 1.08; } else if (titled) { const tan = Math.tan(f * Math.PI / 360), half = Math.max(dist * tan, 1.45); dist = half / tan; ly = Math.max(ly, 0.6 - 0.36 * half); dy = Math.max(dy, ly); } if (lying) { const d = turn(V(0, 0, 1), ang * 0.5), r = dist * push; l = H.clone().add(V(0, 0, titled ? -0.1 : 0.35)); p = l.clone().addScaledVector(d, r * 0.5).add(V(0, r * 0.86, 0)); return; }
      const d = partner && partner !== hero ? F.clone().multiplyScalar(script.talk ? 1.5 : 0.55).add(audience(hero, partner).multiplyScalar(script.talk ? 0.8 : 1)).normalize() : F, e = turn(d, partner && partner !== hero ? ang * 0.4 : ang); l = H.clone().add(V(0, ly * g, 0)); p = H.clone().addScaledVector(e, dist * push * g).add(V(0, dy, 0)); }; // room above the hair for big words
    switch (c.type) {
      case 'cu': front(2.7, 0.08, -0.12, 33); break; case 'ecu': front(script.talk ? 2.1 : 1.75, 0.02, script.talk ? -0.05 : -0.02, 30); break; case 'ms': front(4.1, 0.1, -0.42, 36); break; case 'fs': front(6.4, 0.15, -0.85, 38); break;
      case 'low': front(3.3, -1.45 * g, 0.05, 46); break; case 'hi': front(3.3, 2.3, -0.4, 42); break; case 'top': fov = 46; l = H.clone(); p = H.clone().add(V(0.02, 5.4 * push, 0.5)); break;
      case 'back': { fov = 48; const d = turn(F, ang * 0.7); l = H.clone().addScaledVector(F, 6).add(V(0, 0.25, 0)); p = H.clone().addScaledVector(d, -2.9 * push).add(V(0, 0.55, 0)); break; }
      case 'pov': { fov = 50; l = H.clone().addScaledVector(F, 4); p = H.clone().addScaledVector(F, 0.45); break; }
      case 'two': { const q = headOf(actors[c.b]), m = H.clone().lerp(q, 0.5), sep = q.clone().sub(H); const n = audience(A, actors[c.b]); fov = 38; const dist = Math.max(4.4, (Math.hypot(sep.x, sep.z) / 2 + 0.42) / 0.1937) * push; l = m.clone().add(V(0, titled ? -0.06 : -0.32, 0)); p = m.clone().addScaledVector(turn(n, ang), dist).add(V(0, 0.15, 0)); break; }
      case 'ots': { const q = headOf(actors[c.b]), d = q.clone().sub(H); d.y = 0; d.normalize(); const side = V(-d.z, 0, d.x).multiplyScalar((c.ang ?? 1) < 0 ? -0.62 : 0.62); fov = 38; l = q.clone().add(V(0, -0.1, 0)); p = H.clone().addScaledVector(d, -1.55 * push).add(side).add(V(0, 0.34, 0)); break; }
      case 'duel': { const q = headOf(actors[c.b]), d = q.clone().sub(H); d.y = 0; d.normalize(); const side = V(-d.z, 0, d.x).multiplyScalar((c.ang ?? 1) < 0 ? -0.9 : 0.9); fov = 52; l = H.clone().lerp(q, 0.62).add(V(0, 0.1, 0)); p = H.clone().addScaledVector(d, -3.1 * push).add(side).add(V(0, -0.75, 0)); break; }
      // A book is framed on its right page, the written one; a kite from below, against the sky.
      case 'insert': { const P = props[Object.keys(props).find((x) => props[x].userData.kind === c.a && s.props.some((y) => propKey(y) === x))]; if (!P) throw new Error('insert without prop ' + c.a); P.updateMatrixWorld(true); const z = P.userData.size * (P.scale.x || 1), n = V(0, 0, 1).transformDirection(P.matrixWorld), flat = !FACING.has(c.a), ctr = P.position.clone().add(V(0, c.a === 'kite' ? -0.3 : flat ? z * 0.4 : 0, 0)); if (c.a === 'open') ctr.addScaledVector(V(1, 0, 0).transformDirection(P.matrixWorld), z * 0.2); if (flat) { const dir = s.props.find((y) => y.kind === c.a), base = set.wide[0], w = V(base[0], 0, base[2]).sub(V(ctr.x, 0, ctr.z)).normalize(); if (c.a === 'laptop') n.copy(V(0, 0, 1).transformDirection(P.matrixWorld)).add(V(0, 0.22, 0)).normalize(); else n.copy(turn(dir && actors[String(dir.at).split('.')[0]] ? facing(actors[String(dir.at).split('.')[0]]) : w, ang)).add(V(0, c.a === 'kite' ? -0.3 : 0.42, 0)).normalize(); } fov = 36; l = ctr; p = ctr.clone().addScaledVector(n, z * (c.a === 'laptop' ? 2.9 : flat ? 2.8 : 2.2) * push); if (c.a === 'kite') for (const q of Object.values(actors)) q.root.visible = false; if (c.a === 'laptop') for (const q of Object.values(actors)) if (q.root.position.distanceTo(V(ctr.x, 0, ctr.z)) < 1.8) q.root.visible = false; if (!flat) for (const y of s.props) if (y.kind === c.a && actors[String(y.at).split('.')[0]]) actors[String(y.at).split('.')[0]].torso.children.forEach((o) => { if (o.isMesh || o === actors[String(y.at).split('.')[0]].head) o.visible = false; }); break; }
      case 'go': { ({ p, l, fov } = goCam(s, lt, k)); break; }
      case 'at': { const [a, b] = c.a.split('>'); p = V(...a.split(',').map(Number)); l = V(...b.split(',').map(Number)); fov = c.fov || 44; const d = p.clone().sub(l); p = l.clone().addScaledVector(d, push); if (mv.has('orbit') || mv.has('orbitL')) { const q = p.clone().sub(l), r = turn(q, ang * 0.7); p = V(l.x + r.x, p.y, l.z + r.z); } break; }
      default: { const w = c.type === 'rev' && set.reverse ? set.reverse : set.wide; fov = w[2] || 46; l = V(...w[1]); const tall = Math.max(0, ...s.cast.filter((q) => q.giant).map((q) => q.scale || 1.5)); if (tall > 3) { fov = 64; l.y = Math.max(l.y, tall * 1.1); } p = l.clone().addScaledVector(V(...w[0]).sub(l), push); if (mv.has('orbit') || mv.has('orbitL')) { const q = p.clone().sub(l), r = turn(q, ang * 0.5); p = V(l.x + r.x, p.y, l.z + r.z); } }
    }
    if (mv.has('rise')) { p.y += lerp(-0.7, 0.9, smooth(k)); } if (mv.has('fall')) { p.y += lerp(1.5, 0, smooth(k)); l.y += lerp(0.9, 0, smooth(k)); } if (mv.has('tilt')) l.y += lerp(-1.6, 0, outCubic(k * 1.4)); if (mv.has('up')) l.y += lerp(0, 2.2, smooth(k));
    const h = mv.has('hand') ? 0.055 : 0.014; p.add(V(noise(t * 0.9, 5) * h, noise(t * 1.1, 6) * h, noise(t * 0.7, 7) * h)); p.y = Math.max(0.22 + (c.type === 'low' ? 0 : 0.02), p.y); if (set.indoor) p.y = Math.min(p.y, set.h - 0.75);
    const B = BOUNDS[s.set]; if (B) { const far = p.distanceTo(l), q = V(clamp(p.x, -B[0], B[0]), p.y, clamp(p.z, B[1], B[2])); if (q.distanceTo(p) > 0.02) { const r = clamp(far / Math.max(0.6, q.distanceTo(l)), 1, 1.7); p = q; fov = Math.min(66, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * r) * 180 / Math.PI); } }
    let sub = 0; if (mv.has('whip') && lt < 0.26) { const q = 1 - outCubic(lt / 0.26), d = l.clone().sub(p), a = q * 1.5 * (s.i % 2 ? 1 : -1), r = turn(d, a); l = p.clone().add(V(r.x, d.y, r.z)); sub = 6; }
    return { p, l, fov, sub, roll: mv.has('dutch') ? 0.16 : 0, H };
  }
  // People who stand between the camera and a single subject step out of the shot.
  function clearView(s, C) {
    if (!['cu', 'ecu', 'ms', 'fs', 'low', 'hi'].includes(s.cam.type)) return; const A = subj(s); if (!A) return; const h = headOf(A), d = h.clone().sub(C.p), len = d.length(); d.normalize();
    for (const c of s.cast) { const a = actors[c.who]; if (a === A) continue; const q = headOf(a).sub(C.p), z = q.dot(d); if (z > -0.6 && z < len - 0.35 && q.addScaledVector(d, -z).length() < 0.62 * (a.root.scale.x || 1) + 0.12 * Math.max(0, z)) a.root.visible = false; }
  }
  const applyCam = ({ p, l, fov, roll }) => { camera.position.copy(p); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(l); camera.updateMatrixWorld(); };

  // Conversations stay close to faces for a long time: lamps are softer and whiter there, so skin and white signs keep their colour.
  const TALK_LAMP = 0.36, CREAM = new THREE.Color('#fff1de');
  function lights(s, set, t, focus) {
    const P = LIGHT[s.light], fl = P.flicker && noise(t * 13, 3) > 0.55 ? 0.72 : 1; L.hemi.color.set(P.hemi[0]); L.hemi.groundColor.set(P.hemi[1]); L.hemi.intensity = P.hemi[2] * fl; L.key.color.set(P.key[0]); L.key.intensity = P.key[1] * fl; L.rim.color.set(P.rim[0]); L.rim.intensity = P.rim[1]; L.warm.intensity = P.lamp ? 0.35 : 0.15; scene.environmentIntensity = P.env;
    const u = sky.material.uniforms; sky.visible = !set.indoor; u.top.value.set(P.sky[0]); u.mid.value.set(P.sky[1]); u.low.value.set(P.sky[2]); u.stars.value = P.sky[3]; if (set.world) { set.world.sky.visible = false; sky.visible = true; } scene.fog.color.set(P.fog[0]); scene.fog.density = P.fog[1] * (set.indoor ? 0.6 : 1); for (const m of set.panes) m.color.set(P.pane).multiplyScalar(s.light === 'day' ? 1.2 : 1); set.tubes.forEach((m, i) => m.color.copy(set.tubeBase[i]).multiplyScalar(P.tube * (P.flicker && noise(t * 17 + i * 9, 4) > 0.5 ? 0.3 : 1)));
    const cp = camera.position, f = focus || V(0, 1, 0), near = set.lampsNear ? set.lampsNear(f) : set.lamps; pool.forEach((q, i) => { const l = near[i]; q.color.set(l?.[3] || '#ffb765'); if (script.talk) q.color.lerp(CREAM, 0.45); q.intensity = l ? P.lamp * (script.talk ? TALK_LAMP : 1) * (0.97 + 0.03 * Math.sin(t * 7 + i)) : 0; if (l) { q.position.set(l[0], l[1], l[2] + 0.25); q.intensity *= clamp((q.position.distanceTo(f) / 1.9) ** 2, 0.08, 1); } }); const back = V(cp.x - f.x, 0, cp.z - f.z).normalize();
    L.focus(V(f.x, 0, f.z), set.indoor ? 7 : 11, { key: [back.x * 6 + 4, 12, back.z * 6 + 3], rimDir: [-back.x * 7 - 4, 7, -back.z * 7] }); L.face.position.copy(f).addScaledVector(back, 2.1).add(V(0.5, 0.5, 0)); L.face.intensity = s.light === 'day' ? 1.2 : (s.cam.type === 'insert' ? 1.8 : 4.2) * fl; L.face.color.set(s.light === 'eerie' ? '#d8fff2' : s.light === 'red' ? '#ffb0a0' : '#ffe2cf'); return P;
  }

  const anchor = S.map(() => null), subj = (s) => { const n = s.cam.b && ['two', 'duel', 'ots'].includes(s.cam.type) ? s.cam.b : s.cam.a; return actors[n] || (s.cast[0] && actors[s.cast[0].who]); };
  // How far out words of the same visible size can hang before a wall, ceiling or headboard covers them (1 = where they were planned).
  const ray = new THREE.Raycaster(); ray.camera = camera; // sprites cannot be tested without a camera
  function clearDepth(set, eye, f, D, corners) { set.g.updateMatrixWorld(true); let k = 1; for (const o of corners) { const d = f.clone().multiplyScalar(D).add(o), len = d.length(); ray.set(eye, d.normalize()); ray.far = len * 1.04; const hit = ray.intersectObject(set.g, true).find((h) => h.distance > 0.7 && h.object.isMesh && !h.object.material.transparent); if (hit) k = Math.min(k, hit.distance / len * 0.93); } return k; }
  // Where a shot's big words hang: worked out once from the shot itself, so every browser agrees. The set, its fans and the camera start from fixed positions.
  function hangWords(i, s, set, W, fx) {
    set.update?.(s.at); for (const f of set.fans) f.rotation.y = 0; set.leaf?.forEach((m, q) => { m.position.x = (q ? 1 : -1) * 0.525; m.scale.x = 1; });
    camera.position.set(...set.wide[0]); const at = (s.end - s.at) * 0.4; let c; for (let pass = 0; pass < 2; pass++) { place(s, set, s.at, at, 0.4); c = shotCam(s, set, s.at, at, 0.4); applyCam(c); } if (s.cam.type === 'insert') { applyCam(c); propsAt(s, set, s.at, c); c = shotCam(s, set, s.at, at, 0.4); } const d = Math.max(1.6, c.p.distanceTo(c.l)), low = fx.has('low'), near = ['duel', 'ots', 'back'].includes(s.cam.type) && s.cam.a ? c.p.distanceTo(headOf(actors[s.cam.a])) * 0.8 : 0, D = near || (low || s.cam.type === 'insert' ? d * 0.72 : s.cam.type === 'two' ? d * 0.78 : d * 1.12), hF = 2 * D * Math.tan(c.fov * Math.PI / 360), f = c.l.clone().sub(c.p).normalize(), r = f.clone().cross(V(0, 1, 0)).normalize(), u = r.clone().cross(f), sc = Math.min(hF * 0.5625 * (s.bigk || 0.84) / W.w, hF * 0.21 / W.h), up = low ? -0.27 : fx.has('mid') ? 0 : 0.27, free = clearDepth(set, c.p, f, D, [-1, 0, 1].flatMap((x) => [-1, 1].map((y) => r.clone().multiplyScalar(x * W.w * sc / 2).addScaledVector(u, hF * up + y * W.h * sc / 2)))); anchor[i] = { pos: c.p.clone().addScaledVector(f, D * free).addScaledVector(u, hF * up * free), sc: sc * free, m: new THREE.Matrix4().lookAt(c.p, c.l, V(0, 1, 0)) };
  }
  function frame(t) {
    let i = S.findIndex((s) => t < s.end); if (i < 0) i = S.length - 1; const s = S[i], set = sets[s.set], frozen = s.fx.includes('freeze') ? Math.min(t, s.at + (s.end - s.at) * 0.45) : t, lt = Math.max(0, frozen - s.at), k = clamp(lt / (s.end - s.at)), fx = new Set(s.fx); s.i = i;
    for (const q of Object.values(sets)) q.g.visible = q === set; for (const a of Object.values(actors)) { a.root.visible = false; for (const o of a.torso.children) o.visible = true; } for (const p of Object.values(props)) p.visible = false; for (const b of Object.values(bits)) b.m.visible = false; words.forEach((w) => w && (w.g.visible = false)); wire.visible = false;
    if (words[i] && !anchor[i]) { hangWords(i, s, set, words[i], fx); for (const a of Object.values(actors)) { a.root.visible = false; for (const o of a.torso.children) o.visible = true; } }
    // Big words need an empty board behind them.
    for (const [n, x] of Object.entries(set.texts || {})) x.set(s.texts?.[n] ?? (s.big && !['ws', 'rev', 'at'].includes(s.cam.type) ? '' : x.initial)); if (set.leaf) { const o = s.fx.includes('open') ? outCubic(lt / 0.7) : s.fx.includes('opened') ? 1 : s.fx.includes('close') ? 1 - outCubic(lt / 0.7) : 0; set.leaf.forEach((m, q) => { m.position.x = (q ? 1 : -1) * (0.525 + o * 0.98); m.scale.x = 1 - o * 0.72; }); } set.update?.(t); for (const f of set.fans) f.rotation.y = t * 7; if (set.beams) set.beams.forEach((b, q) => { b.rotation.x = (['ws', 'rev', 'at'].includes(s.cam.type) ? -0.35 : 0.22) + Math.sin(t * 1.3 + q) * (s.cam.type === 'ws' ? 0.25 : 0.12); b.rotation.z = Math.sin(t * 0.9 + q * 1.7) * 0.4; }); if (set.hands) set.hands.rotation.z = fx.has('fastclock') ? -t * 9 : -t * 0.1;
    place(s, set, frozen, lt, k); let C = shotCam(s, set, frozen, lt, k); applyCam(C); if (s.cast.some((c) => c.look === 'cam')) { place(s, set, frozen, lt, k); C = shotCam(s, set, frozen, lt, k); applyCam(C); } clearView(s, C); propsAt(s, set, frozen, C); if (s.cam.type === 'insert') { C = shotCam(s, set, frozen, lt, k); applyCam(C); propsAt(s, set, frozen, C); }
    const A = subj(s), H = A ? headOf(A) : C.l.clone(), foot = A ? A.root.position.clone() : V(C.l.x, 0, C.l.z), P = lights(s, set, t, ['insert', 'go'].includes(s.cam.type) ? C.l : H);
    const W = words[i]; if (W) { const a = anchor[i]; W.g.position.copy(a.pos); W.g.quaternion.setFromRotationMatrix(a.m); W.g.scale.setScalar(a.sc); W.at(t - s.at - (s.bigAt || 0.05), s.end - t); }
    if (s.wire) { const [a, b] = s.wire.map((n) => actors[n]), e = (q, sd) => q.head.localToWorld(V(sd * 0.3, 0.22, 0.05)); [a, b].forEach((q) => q.root.updateMatrixWorld(true)); const pa = e(a, a.root.position.x < b.root.position.x ? 1 : -1), pb = e(b, a.root.position.x < b.root.position.x ? -1 : 1), m = pa.clone().lerp(pb, 0.5); m.y -= 0.62 + Math.sin(t * 2) * 0.03; wire.geometry.dispose(); wire.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pa, m, pb), 24, 0.014, 5); wire.visible = true; }
    const hit = fx.has('boom') || fx.has('crack') || fx.has('drop'); cracks.at(foot, fx.has('crack') ? lt : -1, 2.4, 1); ring.at(foot, fx.has('ring') || fx.has('crack') ? lt : -1, 1.1, 8); smash.at(foot, fx.has('smash') ? lt : -1, 0.5, 1.2); dust.at(foot, t, fx.has('dust') || ['lamp', 'gold', 'night'].includes(s.light) ? 0.6 : 0); if (lazy.float) lazy.float.at(foot, t, fx.has('float') ? 1 : 0, { eye: camera.position }); if (lazy.trails) lazy.trails.at(foot, t, fx.has('trails') ? 1 : 0); for (const f of s.fx) if (bits[f]) bits[f].at(V(H.x, 0, H.z), t);
    if (hit || fx.has('shake')) { const d = fx.has('shake') ? 1 : (1 - clamp(lt / 0.5)) ** 2 * 1.6; camera.position.add(V(noise(t * 31, 1), noise(t * 35, 2), 0).multiplyScalar(0.05 * d)); }
    const G = { exposure: P.exp, bloom: P.bloom * (script.talk ? 0.6 : 1), vig: P.vig, tint: P.tint, sat: P.sat ?? 1.1, sub: C.sub, flash: fx.has('drop') ? 0.55 * (1 - clamp(lt / 0.16)) : 0, ab: fx.has('glitch') ? 0.012 + 0.02 * Math.max(0, noise(t * 15, 8)) : hit ? 0.02 * (1 - clamp(lt / 0.35)) : 0, dark: 0 }; if (fx.has('mono')) G.mono = 1; if (fx.has('fadein')) G.dark = 1 - ss(0, 0.5, lt); if (fx.has('fadeout')) G.dark = ss(s.end - 0.6, s.end - 0.05, t); if (fx.has('blackout')) G.dark = clamp((lt - 0.12) / 0.06) * (s.dark ?? 0.93); if (fx.has('freeze')) { G.sat = lerp(1.1, 0.35, clamp((t - s.at) / (s.end - s.at) * 2 - 0.9)); } return G;
  }
  return { frame, shotAt: (t) => S.findIndex((s) => t < s.end) };
}
