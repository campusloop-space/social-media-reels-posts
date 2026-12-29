// Lakeside ghat at night: promenade, steps, lit pavilion, arched bridge, blossom trees, floating lamps and a rippled mirror lake.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { V, rng, lerp, mat, group, glow, softDot } from './lib.js';
import { Batch } from './world.js';

const WATER = {
  name: 'lake', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float time; varying vec4 vUv; varying vec3 vW;
    float w(vec2 p){ return sin(p.x*1.7 + time*1.1 + sin(p.y*0.9 + time*0.6)) * 0.5 + sin(p.y*3.1 - time*1.4 + p.x*0.6) * 0.35 + sin((p.x + p.y)*6.3 + time*2.2) * 0.15; }
    void main(){ vec2 p = vW.xz; float e = 0.06; vec2 d = vec2(w(p + vec2(e, 0.0)) - w(p - vec2(e, 0.0)), w(p + vec2(0.0, e)) - w(p - vec2(0.0, e))); vec4 u = vUv; u.xy += d * vec2(0.02, 0.055) * u.w; vec3 r = texture2DProj(tDiffuse, u).rgb;
    float far = clamp(length(vW - cameraPosition) / 60.0, 0.0, 1.0); float sp = pow(max(0.0, w(p * 1.6)), 6.0) * 0.05; gl_FragColor = vec4(mix(color, r, mix(0.62, 0.9, far)) + sp * vec3(0.5, 0.6, 1.0), 1.0); }`,
};
const cube = (s) => new THREE.BoxGeometry(s, s, s);

// A tree whose crown is a cloud of cubes.
function cubeTree(g, b, x, z, s, seed, cols) {
  const r = rng(seed), bark = mat('#4a2d35', { rough: 1, normal: 'leather', rimS: 0.1 }); for (let i = 0; i < 7; i++) b.add(cube(0.5 * s * (1 - i * 0.06)), bark, x + Math.sin(i * 0.7 + seed) * 0.12 * s, (0.25 + i * 0.44) * s, z + Math.cos(i * 0.9) * 0.08 * s); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; for (let i = 0; i < 4; i++) b.add(cube(0.26 * s), bark, x + Math.cos(a) * i * 0.3 * s, (2.7 + i * 0.26) * s, z + Math.sin(a) * i * 0.3 * s); }
  const N = 460, m = new THREE.InstancedMesh(cube(1), new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: cols[0], emissiveIntensity: 0.16 }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const a = r() * 6.283, e = Math.acos(2 * r() - 1), R = (1.1 + r() ** 0.5 * 1.35) * s, w = (0.2 + r() * 0.24) * s; q.setFromEuler(new THREE.Euler(r() * 0.4, r() * 6, r() * 0.4)); M.compose(V(x + Math.sin(e) * Math.cos(a) * R * 1.35, 4.0 * s + Math.cos(e) * R * 0.72, z + Math.sin(e) * Math.sin(a) * R * 1.25), q, V(w, w, w)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)])); }
  m.castShadow = m.receiveShadow = true; g.add(m);
}

export function buildRiver(scene) {
  const g = group(scene), b = new Batch(), r = rng(5), slab = ['#6f6880', '#7b738a', '#655f78'].map((c) => mat(c, { rough: 0.85, normal: 'stone', ns: 0.5, rimS: 0 })), WY = -0.95;
  for (let x = -26; x < 30; x += 1.5) for (let k = 0; k < 4; k++) b.box(slab[Math.floor(r() * 3)], 1.44, 0.3, 1.44, x + (k % 2) * 0.6, -0.15 - r() * 0.02, 4.0 - k * 1.5); for (let k = 0; k < 4; k++) for (let x = -26; x < 30; x += 2.4) b.box(slab[(k + Math.floor(x)) % 3 < 0 ? 0 : Math.abs(k + Math.floor(x)) % 3], 2.36, 0.3, 0.62, x, -0.15 - k * 0.25, -1.55 - k * 0.6);
  b.box(slab[2], 60, 0.1, 6.6, 2, -0.36, 2.1); const brick = mat('#7a5a5e', { rough: 0.95, normal: 'stone', ns: 0.4, rimS: 0 }); b.box(brick, 56, 1.5, 0.5, 2, 0.75, 5.2); b.box(mat('#c9b7a4', { rimS: 0 }), 56, 0.14, 0.7, 2, 1.55, 5.2); b.box(mat('#2c4636', { rough: 1, rimS: 0.05 }), 60, 0.1, 16, 2, -0.1, 13);
  const warm = glow('#ffc874', 1.7), hot = glow('#ffdf9e', 2.0), post = mat('#4a2a22', { rough: 0.8, rimS: 0.2 });
  // lamp posts and string lights along the promenade
  for (let x = -20; x <= 24; x += 5.5) { b.box(post, 0.14, 3.7, 0.14, x, 1.85, 4.7); b.box(hot, 0.3, 0.42, 0.3, x, 3.8, 4.7); for (let i = 0; i <= 12; i++) { const k = i / 12; b.add(new THREE.SphereGeometry(0.07, 6, 5), warm, x + k * 5.5, 3.7 - Math.sin(k * Math.PI) * 0.7, 4.7); } }
  // pavilion on the water, right of centre
  const px = 6.5, pz = -13, sand = mat('#c98a4a', { rough: 0.8, normal: 'stone', ns: 0.3, emissive: '#7a3a10', ei: 0.35, rimS: 0.1 }), roof = mat('#d9782e', { rough: 0.7, emissive: '#8a3208', ei: 0.4, rimS: 0.2 }); b.box(slab[0], 5.4, 1.2, 5.4, px, -0.7, pz); for (const i of [-1, 1]) for (const j of [-1, 1]) { b.box(sand, 0.36, 2.9, 0.36, px + i * 1.9, 1.35, pz + j * 1.9); b.box(hot, 0.2, 0.26, 0.2, px + i * 1.9, 2.2, pz + j * 1.62); } for (let i = 0; i < 7; i++) b.box(roof, 5 - i * 0.68, 0.36, 5 - i * 0.68, px, 2.95 + i * 0.36, pz); b.box(hot, 0.22, 0.5, 0.22, px, 5.7, pz); for (let i = 0; i < 9; i++) b.box(warm, 0.12, 0.12, 0.12, px - 2.4 + i * 0.6, 2.72, pz + 2.45);
  // arched bridge from the promenade out over the lake
  const bx = -8.5, plank = mat('#7a4630', { rough: 0.85, normal: 'leather', rimS: 0.15 }), rail = mat('#a83a2e', { rough: 0.6, rimS: 0.3 }), arch = (z) => 0.1 + 1.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (-1 - z) / 16))); for (let z = -1; z > -17; z -= 0.42) { b.box(plank, 2.6, 0.12, 0.4, bx, arch(z), z); } for (const s of [-1, 1]) for (let z = -1; z > -17; z -= 1.6) { b.box(rail, 0.16, 1.0, 0.16, bx + s * 1.25, arch(z) + 0.55, z); b.box(warm, 0.14, 0.14, 0.14, bx + s * 1.25, arch(z) + 1.12, z); } for (const s of [-1, 1]) for (let z = -1; z > -17; z -= 0.4) b.box(rail, 0.08, 0.08, 0.42, bx + s * 1.25, arch(z) + 0.86, z);
  // far bank: low skyline with windows, dark tree line
  const back = mat('#1a1a3c', { rough: 1, rimS: 0 }), win = glow('#ffcf8a', 1.2); for (let x = -46; x < 48; x += 2.2) { const h = 1.8 + r() * 2.4; b.add(cube(3.2), mat('#16203a', { rough: 1, rimS: 0 }), x, h * 0.4 - 0.6, -46 - r() * 3); } [[-18, 5, 6], [-11, 7, 5], [16, 6, 7], [25, 8, 5], [-28, 6, 6]].forEach(([x, h, w]) => { b.box(back, w, h, 3, x, h / 2 - 0.8, -44); for (let i = 0; i < w * 1.3; i++) for (let j = 0; j < h * 0.9; j++) if (r() > 0.45) b.box(win, 0.26, 0.36, 0.05, x - w / 2 + 0.5 + i * 0.72, 0.2 + j * 0.95, -42.4); });
  for (let i = 0; i < 4; i++) { const x = -20 + i * 3.4; for (let k = 0; k < 6; k++) b.box(mat('#8a7fb5', { rough: 0.9, emissive: '#4a3f80', ei: 0.3, rimS: 0 }), 2.4 - k * 0.38, 0.8, 2.4 - k * 0.38, x, 0.2 + k * 0.78, -38); b.box(hot, 0.3, 0.5, 0.1, x, 1.2, -36.6); }
  const pink = ['#f0a3bd', '#e889ab', '#f7c4d4', '#d9709a', '#fadbe4'], green = ['#2f6247', '#3c7a55', '#27523f']; [[11, 6.4, 1.25, 1], [15.5, 5.8, 1.35, 2], [20, 6.6, 1.2, 3]].forEach(([x, z, s, k]) => cubeTree(g, b, x, z, s, k, pink)); [[-14, 8, 1.4, 4], [-4, 9, 1.5, 5], [4, 8.6, 1.35, 6], [-22, 8, 1.3, 7]].forEach(([x, z, s, k]) => cubeTree(g, b, x, z, s, k, green)); b.build(g);
  const water = new Reflector(new THREE.PlaneGeometry(160, 90), { textureWidth: 540, textureHeight: 960, color: '#0a1430', shader: WATER, multisample: 0 }); water.rotation.x = -Math.PI / 2; water.position.set(0, WY, -46.5); g.add(water);
  // floating lamps
  const N = 90, bowl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.12, 0.1, 8), mat('#c2452e', { rough: 0.6, emissive: '#ff7a2a', ei: 0.5 }), N), flame = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.2, 6), glow('#ffdf8a', 2.6), N), D = Array.from({ length: N }, () => [lerp(-20, 22, r()), -4.5 - r() ** 1.4 * 24, r() * 6]).filter(([x, z]) => Math.abs(x - px) > 3.4 || z > pz + 3.4 || z < pz - 3.4); g.add(bowl, flame);
  const halo = D.slice(0, 40).map(([x, z]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#ff9a3c', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.9); g.add(s); return s; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const update = (t) => { water.material.uniforms.time.value = t; D.forEach(([x, z, k], i) => { const y = WY + 0.06 + Math.sin(t * 1.3 + k) * 0.025, X = x + Math.sin(t * 0.25 + k) * 0.3; M.compose(V(X, y, z), q, V(1, 1, 1)); bowl.setMatrixAt(i, M); M.compose(V(X, y + 0.16, z), q, V(1, 0.85 + 0.3 * Math.sin(t * 9 + k * 5) ** 2, 1)); flame.setMatrixAt(i, M); if (halo[i]) halo[i].position.set(X, y + 0.18, z); }); bowl.instanceMatrix.needsUpdate = flame.instanceMatrix.needsUpdate = true; }; bowl.count = flame.count = D.length;
  const ring = (k) => arch(k) + 0.06;
  return { g, sky: true, moon: [-9, 17, -60, 7], update, spots: { mid: [0, 1.2, 0, 'stand'], midL: [-0.75, 1.2, 0.4, 'stand'], midR: [0.75, 1.2, -0.4, 'stand'], edge: [0, -0.6, Math.PI, 'stand'], edgeL: [-0.62, -0.6, Math.PI, 'stand'], edgeR: [0.62, -0.6, Math.PI, 'stand'], stepsL: [-0.6, -1.3, Math.PI - 0.25, 'sit', -0.28], stepsR: [0.6, -1.3, Math.PI + 0.25, 'sit', -0.28], walkL: [-6, 1.4, Math.PI / 2, 'walk'], walkR: [-7.2, 1.4, Math.PI / 2, 'walk'], bridgeL: [bx - 0.6, -9, 0.45, 'stand', ring(-9)], bridgeR: [bx + 0.6, -9, -0.45, 'stand', ring(-9)], treeL: [14.0, 2.2, 0.4, 'stand'], treeR: [15.4, 2.2, -0.4, 'stand'], treeFar: [19, 2.2, -Math.PI / 2, 'stand'], left: [-3.2, 1.4, Math.PI / 2, 'stand'], right: [3.2, 1.4, -Math.PI / 2, 'stand'] },
    wide: [[-1.2, 2.2, 4.7], [1.0, 2.0, -12], 60], reverse: [[0, 0.7, -7.5], [0, 2.2, 3], 54], lamps: [[-3.5, 3.4, 3.6], [7.5, 3.4, 3.6], [6.5, 2, -13]], tops: { floor: [0, 0, 2.2], edge: [0, 0, 0.1] } };
}
