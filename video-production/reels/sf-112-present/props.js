// Things that only episode 12 of "Seventy-Five" needs. Every function takes the stage K and gives back something that can be placed with put().
import * as THREE from 'three';
import { clamp, lerp, smooth } from '/lib.js';
import { Paint, V, board, hand, paper, words } from '/seventyfive/places/common.js';
import { sheet, uni, col } from '/cine/beings-kit.js';
import { pen, textWidth } from '/seventyfive/writing.js';
import { phone, callScreen } from '/seventyfive/props.js';

const PI = Math.PI;
const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const own = (K, g, more = {}) => K.own(Object.assign(g, { root: g }, more));
const laid = (m, y) => { m.rotation.x = -PI / 2; m.position.y = y; return m; };

// What stands on the blackboard on the last morning
export const lastLab = (g, w, h) => {
  const line = (text, y, size, c, most) => { hand(g, h * size); const m = g.measureText(text).width; if (m > w * most) hand(g, h * size * w * most / m); g.fillStyle = c; g.fillText(text, w * 0.42, h * y); };
  line('LAST LAB', 0.27, 0.40, 'rgba(250,252,244,.96)', 0.62); line('9:00', 0.71, 0.50, 'rgba(255,226,140,.97)', 0.40);
  g.strokeStyle = 'rgba(255,170,170,.92)'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 44; i++) { const a = -2.2 + i / 44 * 6.75; g.lineTo(w * 0.42 + Math.cos(a) * w * 0.165, h * 0.70 + Math.sin(a) * h * (0.225 + i * 0.0006)); } g.stroke();
};

// Glass, stands and tubes on the benches of the lab. list: [[x, y, z, kind, colour]]
export function labThings(K, list) {
  const P = new Paint(), glass = '#e6f4f6';
  for (const [x, y, z, kind, c] of list) {
    if (kind === 'flask') { P.lathe([[0.001, 0], [0.078, 0.004], [0.082, 0.018], [0.050, 0.085]], x, y, z, c, { grain: 4, n: 20 }); P.lathe([[0.050, 0.085], [0.027, 0.135], [0.025, 0.190], [0.033, 0.196], [0.028, 0.192]], x, y, z, glass, { grain: 5, n: 18 }); }
    else if (kind === 'beaker') { P.lathe([[0.001, 0.002], [0.060, 0.003], [0.062, 0.075], [0.001, 0.076]], x, y, z, c, { grain: 4, n: 20 }); P.lathe([[0.062, 0.075], [0.064, 0.130], [0.070, 0.136], [0.060, 0.128]], x, y, z, glass, { grain: 5, n: 20 }); }
    else { P.box(0.28, 0.018, 0.07, x, y + 0.055, z, '#b9763a', { grain: 1, r: 0.004 }); P.box(0.28, 0.018, 0.07, x, y + 0.010, z, '#b9763a', { grain: 1, r: 0.004 }); for (let i = 0; i < 4; i++) { const u = x - 0.099 + i * 0.066; P.cyl(0.017, 0.017, 0.075, u, y + 0.055, z, ['#ff8a5a', '#58c7a2', '#7bb7ff', '#ffd84a'][i], { grain: 4, n: 12 }); P.cyl(0.017, 0.017, 0.060, u, y + 0.122, z, glass, { grain: 5, n: 12 }); } }
  }
  return own(K, P.mesh());
}

// A tent of paper with one name on it: keeps a place free. Looks to +z, stands on y = 0
export function seatCard(K, name = 'MEHER', w = 0.46, h = 0.19) {
  const face = board(w, h, (g, W, H) => { paper(g, W, H, '#fffaf0', { tape: false, fold: false, seed: 6, stain: 0.4 }); const u = Math.min(H * 0.62, W * 0.86 / textWidth(name, 1)); pen(g, name, (W - u * textWidth(name, 1)) / 2, (H - u) / 2, u, 1, { color: '#1d43c8', width: H * 0.085, seed: 4 }); }, { px: 768 }), back = board(w, h, (g, W, H) => paper(g, W, H, '#f3ead2', { tape: false, fold: false, seed: 9 }), { px: 128 });
  face.position.set(0, h * 0.47, 0.045); face.rotation.x = -0.46; back.position.set(0, h * 0.47, -0.045); back.rotation.set(-0.46, PI, 0, 'YXZ'); return own(K, group(face, back));
}

// The glass door of the lab with its wall. It fills a corridor; the lab is at +z. hands(k): a class that raises its hands is seen in the glass
export function glassDoor(K) {
  const g = new THREE.Group(), P = new Paint(), wood = '#8a5a30', W = 0.55, H = 2.50;
  for (const s of [-1, 1]) { P.box(1.05, 3.2, 0.14, s * (W + 0.09 + 0.525), 1.6, 0, '#f7e3bf', { r: 0 }); P.box(1.06, 1.05, 0.15, s * (W + 0.09 + 0.525), 0.525, 0, '#3f8f88', { r: 0 }); P.box(0.09, H, 0.18, s * (W + 0.045), H / 2, 0, '#fff1d9', { r: 0.01 }); P.box(0.085, H - 0.08, 0.06, s * (W - 0.0425), H / 2, 0, wood, { grain: 1, r: 0.008 }); }
  P.box(2 * W, 0.10, 0.06, 0, H - 0.08, 0, wood, { grain: 1, r: 0.008 }); P.box(2 * W, 0.62, 0.06, 0, 0.34, 0, wood, { grain: 1, r: 0.008 }); P.box(2 * W + 0.36, 0.7, 0.16, 0, H + 0.36, 0, '#f7e3bf', { r: 0 }); P.cyl(0.013, 0.013, 0.34, W - 0.045, 1.22, 0.075, '#e8c25a', { grain: 5, n: 12 }); for (const y of [1.07, 1.37]) P.cyl(0.010, 0.010, 0.05, W - 0.045, y, 0.050, '#e8c25a', { rx: PI / 2, grain: 5, n: 10 });
  g.add(P.mesh());
  const note = board(0.30, 0.235, (q, w, h) => { paper(q, w, h, '#ffe28a', { seed: 12, tape: true, fold: false }); words(q, w, h, [['NO', 0.40, '#b3262b'], ['PHONES', 0.36, '#2b2430']], { pad: 0.08 }); }, { px: 384 }); note.position.set(-0.300, 1.245, 0.036); note.scale.setScalar(0.88); note.rotation.z = 0.05; g.add(note);
  const pane = sheet(new THREE.PlaneGeometry(2 * W - 0.17, H - 0.78), 'float d = vUv.x*0.55 + vUv.y*1.1; float s = smoothstep(0.62, 0.66, d)*(1.0 - smoothstep(0.74, 0.78, d)) + 0.5*smoothstep(0.83, 0.85, d)*(1.0 - smoothstep(0.88, 0.90, d)); o = vec4(cA*uK*(0.10 + s), 1.0); o.a = max(o.r, max(o.g, o.b));', uni({ cA: col('#dff2ff'), uK: 0.34 })); pane.position.set(0, (H - 0.78) / 2 + 0.65, 0.012); g.add(pane);
  // the reflection of the class: warm arms that grow from below
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const q = c.getContext('2d'); q.clearRect(0, 0, 512, 512); q.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = 34 + i * 56, y = 110 + ((i * 97) % 5) * 26 + (i > 2 && i < 6 ? 190 : 0), a = ((i * 37) % 7 - 3) * 5; q.strokeStyle = q.fillStyle = `rgba(255,236,205,${0.50 + (i % 3) * 0.16})`; q.lineWidth = 27; q.beginPath(); q.moveTo(x - a, 512); q.lineTo(x, y + 30); q.stroke(); q.beginPath(); q.arc(x, y + 12, 20, 0, 7); q.fill(); q.lineWidth = 9; for (let f = -2; f <= 2; f++) { q.beginPath(); q.moveTo(x + f * 7, y); q.lineTo(x + f * 11, y - 26 + Math.abs(f) * 4); q.stroke(); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const arms = new THREE.Mesh(new THREE.PlaneGeometry(2 * W - 0.18, 0.80), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); arms.renderOrder = 6; g.add(arms);
  return own(K, g, { hands(k) { const e = smooth(clamp(k)); arms.visible = e > 0.01; arms.material.opacity = 0.34 * e; arms.position.set(0, 0.98 + 0.34 * e, 0.020); return g; } });
}

// Three phones that all show the same name. at(t, on, i): on 1 rings, 0 is dark
export function threeCalls(K, name = 'MEHER') { return ['#e8584a', '#ffcf4a', '#3f7fc1'].map((color) => { const f = phone(K, { color, w: 0.128, h: 0.235, draw: callScreen(name, 'CALLING') }); return f; }); }

// Arms of the simple people in the back rows. list: [{x, z, c}]; at(k): 0 down, 1 up, or a function of the place in the list
export function raisedArms(K, list) {
  const A = new Paint(); A.cyl(0.050, 0.064, 0.52, 0, 0.26, 0, '#ffffff', { n: 7 }); const S = new Paint(); S.cyl(0.040, 0.044, 0.20, 0, 0.60, 0, '#ffffff', { n: 7 }); S.ball(0.066, 0, 0.74, 0, '#ffffff', { n: 8, sz: 0.6 }); for (let i = -1; i <= 1; i++) S.cyl(0.014, 0.016, 0.10, i * 0.036, 0.83, 0, '#ffffff', { n: 5, rz: -i * 0.16 });
  const make = (P) => { const m = new THREE.InstancedMesh(P.geometry(), P.mesh().material, list.length); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; return m; }, sleeve = make(A), skin = make(S), c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1);
  list.forEach((p, i) => { sleeve.setColorAt(i, c.set(p.c || '#fff')); skin.setColorAt(i, c.set(p.skin || '#b9805a')); }); const g = group(sleeve, skin);
  return own(K, g, { at(t, k) { g.visible = true; list.forEach((p, i) => { const u = smooth(clamp(typeof k === 'function' ? k(i) : k)), s = i % 2 ? 1 : -1; Q.setFromEuler(E.set(lerp(-1.2, -0.10, u), 0, s * (0.16 + 0.05 * Math.sin(t * 7 + i * 1.7)), 'YXZ')); M.compose(V(p.x + s * 0.20, lerp(0.55, 0.86, u), p.z - 0.02), Q, one.setScalar(u < 0.02 ? 0.0001 : 0.96)); sleeve.setMatrixAt(i, M); skin.setMatrixAt(i, M); }); sleeve.instanceMatrix.needsUpdate = skin.instanceMatrix.needsUpdate = true; return g; } });
}

// The page of roll number 49: two years of red A's, and beside every A a small P in sir's pencil. The last cell is today: empty.
const COLS = 9, ROWS = 17, TOP = 0.130;
export const PAGE = { w: 0.50, h: 0.74 };
const cell = (i, j) => [(0.045 + (i + 0.5) * 0.91 / COLS), TOP + (j + 0.5) * (0.985 - TOP) / ROWS];
export function pageOf49(K) {
  const px = 1536, draw = (g, w, h) => {
    paper(g, w, h, '#f8edd2', { tape: false, fold: false, seed: 21, stain: 0.9 }); const cw = w * 0.91 / COLS, rh = h * (0.985 - TOP) / ROWS;
    g.fillStyle = '#8c1f28'; g.textBaseline = 'middle'; hand(g, h * 0.066); g.textAlign = 'left'; g.fillText('49  KABIR', w * 0.05, h * 0.066); hand(g, h * 0.040); g.textAlign = 'right'; g.fillStyle = '#26436e'; g.fillText('2 YEARS', w * 0.95, h * 0.070);
    g.strokeStyle = 'rgba(70,110,170,.42)'; g.lineWidth = 3; for (let j = 0; j <= ROWS; j++) { g.beginPath(); g.moveTo(w * 0.045, h * TOP + j * rh); g.lineTo(w * 0.955, h * TOP + j * rh); g.stroke(); } g.strokeStyle = 'rgba(200,60,60,.35)'; for (let i = 0; i <= COLS; i++) { g.beginPath(); g.moveTo(w * 0.045 + i * cw, h * TOP); g.lineTo(w * 0.045 + i * cw, h * 0.985); g.stroke(); }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { if (j === ROWS - 1 && i === 5) break; const x = w * 0.045 + i * cw, y = h * TOP + j * rh, s = i * 7 + j * 13; pen(g, 'A', x + cw * 0.10, y + rh * 0.17, rh * 0.66, 1, { color: '#cf2630', width: rh * 0.085, seed: s }); pen(g, 'P', x + cw * 0.60, y + rh * 0.36, rh * 0.47, 1, { color: 'rgba(66,66,78,.92)', width: rh * 0.062, seed: s + 3 }); }
    g.strokeStyle = 'rgba(29,67,200,.75)'; g.lineWidth = 7; const [u, v] = cell(5, ROWS - 1); g.strokeRect(u * w - cw * 0.46, v * h - rh * 0.44, cw * 0.92, rh * 0.88);
    seasonStains(g, w, h);
  }, sheetOf = (d, W, seg = 14) => { const m = board(W, PAGE.h, d, { px, rough: 0.94 }), geo = new THREE.PlaneGeometry(W, PAGE.h, seg, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / W + 0.5; p.setZ(i, 0.016 * Math.sin(Math.min(1, x * 1.15) * PI) + 0.004 * Math.sin(p.getY(i) * 26)); } geo.computeVertexNormals(); m.geometry = geo; return laid(m, 0); };
  const P = new Paint(); P.box(PAGE.w * 2 + 0.05, 0.014, PAGE.h + 0.035, -PAGE.w / 2, -0.062, 0, '#c2202b', { grain: 4, r: 0.006 }); for (const s of [0, 1]) P.box(PAGE.w, 0.052, PAGE.h, -s * PAGE.w, -0.029, 0, (p) => (Math.sin(p.y * 2400) > 0 ? '#efe0bd' : '#cfb98c'), { r: 0.003 });
  const right = sheetOf(draw, PAGE.w), left = sheetOf((g, w, h) => { paper(g, w, h, '#f3e4c2', { tape: false, fold: false, seed: 5, stain: 1 }); g.strokeStyle = 'rgba(70,110,170,.35)'; g.lineWidth = 3; for (let j = 0; j < 20; j++) { g.beginPath(); g.moveTo(0, h * (0.05 + j * 0.05)); g.lineTo(w, h * (0.05 + j * 0.05)); g.stroke(); } }, PAGE.w); left.position.x = -PAGE.w; left.scale.x = -1; const g = group(P.mesh(), right, left);
  return own(K, g, { onPage(u, v, up = 0.004) { g.updateMatrixWorld(true); const x = clamp(u); return g.localToWorld(V((u - 0.5) * PAGE.w, 0.016 * Math.sin(Math.min(1, x * 1.15) * PI) + up, (v - 0.5) * PAGE.h)); }, cell: (i, j) => cell(i, j), today: cell(5, ROWS - 1), last: ROWS - 1 });
}

// What the season left on the open pages: coffee ring, oil, water, a thumb full of turmeric. For the draw option of the register
export function seasonStains(g, w, h, { left = false } = {}) {
  const ring = (x, y, r, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0.3, 6.2); g.stroke(); g.lineWidth = lw * 0.4; g.beginPath(); g.arc(x + 3, y + 2, r * 0.90, 1.2, 5.6); g.stroke(); }, blot = (x, y, r, c) => { const q = g.createRadialGradient(x, y, r * 0.1, x, y, r); q.addColorStop(0, c); q.addColorStop(0.8, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (left) { ring(w * 0.44, h * 0.42, w * 0.20, 'rgba(120,70,30,.50)', w * 0.020); blot(w * 0.78, h * 0.80, w * 0.15, 'rgba(214,150,30,.34)'); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(90,130,150,${0.28 - i * 0.06})`; g.lineWidth = 9; g.beginPath(); for (let j = 0; j <= 24; j++) g.lineTo(w * j / 24, h * (0.93 - i * 0.028) + Math.sin(j * 0.9 + i) * 14); g.stroke(); } return; }
  blot(w * 0.90, h * 0.085, w * 0.085, 'rgba(214,150,30,.30)'); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(90,130,150,${0.20 - i * 0.05})`; g.lineWidth = 7; g.beginPath(); for (let j = 0; j <= 24; j++) g.lineTo(w * j / 24, h * (0.985 - i * 0.012) + Math.sin(j * 0.9 + i) * 9); g.stroke(); }
}
// The thumb of the kitchen, on the register
export function turmericThumb(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-0.5); g.fillStyle = 'rgba(240,170,20,.42)'; g.beginPath(); g.ellipse(0, 0, s * 0.62, s, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(214,140,8,.95)'; g.lineWidth = s * 0.075; for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(0, s * 0.10, s * 0.10 * i, s * 0.155 * i, 0, 0.4 + i * 0.3, 5.9 + i * 0.2); g.stroke(); } g.restore(); }

// Small things that lie in the open register: a petal and a bus ticket as a bookmark
export function petalAndTicket(K) {
  const P = new Paint(); P.ball(0.026, 0, 0, 0, '#c8203f', { sy: 0.12, sz: 1.3, n: 14 }); P.ball(0.019, 0.006, 0.002, 0.005, '#e0526a', { sy: 0.10, sz: 1.2, n: 12 }); const petal = own(K, group(P.mesh())), t = board(0.085, 0.19, (g, w, h) => { paper(g, w, h, '#ffd9e4', { tape: false, fold: false, seed: 3 }); g.save(); g.translate(w / 2, h / 2); g.rotate(PI / 2); hand(g, w * 0.50); g.fillStyle = '#8c1f50'; g.fillText('BUS 2', 0, -w * 0.02); g.restore(); g.strokeStyle = '#8c1f50'; g.lineWidth = 6; g.setLineDash([12, 9]); g.strokeRect(9, 9, w - 18, h - 18); g.setLineDash([]); }, { px: 192 }); return { petal, ticket: own(K, group(laid(t, 0))) };
}

// The rope of the gate register and the piece of table that came with it
export function tablePiece(K) { const P = new Paint(), w = '#a5693a'; P.box(0.62, 0.05, 0.40, 0, 0.42, 0, w, { grain: 1, r: 0.006 }); P.box(0.055, 0.42, 0.055, -0.22, 0.20, 0.10, '#8a5a30', { grain: 2, r: 0.006 }); P.box(0.05, 0.10, 0.09, 0.26, 0.40, -0.16, '#c98d56', { rz: 0.5, r: 0 }); for (let i = 0; i < 5; i++) P.box(0.10, 0.014, 0.03, 0.34, 0.415 + (i % 2) * 0.012, -0.14 + i * 0.07, '#d8a26a', { rz: 0.25 * (i - 2), r: 0 }); P.tube([V(-0.10, 0.45, 0.20), V(0.0, 0.48, 0.0), V(-0.10, 0.45, -0.20), V(-0.16, 0.38, 0.0), V(-0.10, 0.45, 0.20)], 0.012, '#f3ead2', { n: 6 }); return own(K, group(P.mesh())); }

// A folder with her papers; origin in the middle, its face looks to +y
export function folder(K, title = 'SCHOLARSHIP') { const P = new Paint(); P.box(0.36, 0.022, 0.27, 0, 0, 0, '#ffcf3a', { r: 0.005 }); P.box(0.345, 0.012, 0.262, 0.010, 0.003, 0.004, '#fffaf0', { r: 0.002 }); const f = board(0.33, 0.24, (g, w, h) => { g.fillStyle = '#ffcf3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fffaf0'; g.fillRect(w * 0.07, h * 0.24, w * 0.86, h * 0.46); words(g, w, h * 0.94, [[title, 0.26, '#26436e'], ['MEHER', 0.22, '#b3262b']], { pad: 0.11 }); }, { px: 512 }); laid(f, 0.0120); return own(K, group(P.mesh(), f)); }

// A glucose biscuit with one bite gone; origin at its middle, its face looks to +z
export function biscuit(K) { const P = new Paint(), c = '#dfa75a'; P.box(0.082, 0.120, 0.016, 0, 0, 0, c, { r: 0.006 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P.box(0.007, 0.007, 0.018, s * 0.027, -0.048 + i * 0.019, 0, '#b97f38', { r: 0 }); for (const s of [-1, 0, 1]) P.ball(0.017, s * 0.022, 0.060 - Math.abs(s) * 0.004, 0, '#f2cf93', { n: 8, sz: 0.55 }); return own(K, group(P.mesh())); }

// The sign of the office beside the road. It looks to +z; y = 0 is the ground
export function officeSign(K) {
  const g = new THREE.Group(), P = new Paint(), w = 2.7, h = 1.72, y = 3.05; for (const s of [-1, 1]) P.cyl(0.06, 0.06, y + h / 2, s * w * 0.36, (y + h / 2) / 2, -0.07, '#8d979f', { grain: 5, n: 10 }); P.box(w + 0.10, h + 0.10, 0.06, 0, y, -0.02, '#f4f6f8', { r: 0.03 });
  const face = board(w, h, (q, W, H) => { q.fillStyle = '#1f7a4a'; q.fillRect(0, 0, W, H); q.strokeStyle = '#fff'; q.lineWidth = H * 0.026; q.strokeRect(H * 0.05, H * 0.05, W - H * 0.10, H * 0.90); const fit = (s, cy, size, c) => { hand(q, H * size); const m = q.measureText(s).width; if (m > W * 0.86) hand(q, H * size * W * 0.86 / m); q.fillStyle = c; q.fillText(s, W / 2, H * cy); }; fit('SCHOLARSHIP', 0.25, 0.30, '#fff'); fit('OFFICE', 0.50, 0.29, '#fff'); fit('500 METRES', 0.78, 0.27, '#ffe27a'); }, { px: 1024, glow: 0.22 }); face.position.set(0, y, 0.016); g.add(P.mesh(), face); return own(K, g);
}
