// Things of episode 9: the shelter of Daksha (roots like the walls of a church, a door of starlight, hundreds of leaves with writing),
// the big leaves that people hold, and the scouts of Veloria. Everything is a pure function of time.
//
// HOW TO USE (episodes 10 to 12):
//   import { shelter, bigLeaf, scout, SPOTS } from '/reels/dk-109-things-i-must-not-forget/props.js';
//   const home = F.own(shelter(F));   home.at(t, { silver, white, open, clear, ... });   home.ground(x, z)   home.air
//   const leaf = F.own(bigLeaf('shoe'));   leaf.at(t, { p, face, up, size });             names: Object.keys(PAGES)
//   const grey = F.own(await scout(F));    grey.at(t, { x, y, z, yaw, look, line });      line: the spoken line, his mouth follows half a second late
import * as THREE from 'three';
import { V, rng, lerp, clamp, smooth, ss, canvasTex, group } from '/lib.js';
import { person } from '/cine/people.js';
import { motes, sheet, halo, uni, col } from '/cine/beings-kit.js';
import { cracks } from '/cine/beings.js';
import { growMat, Geo, solid, tint, field, forestFloor, plants, flowers, rocks, grove, treeLine, scatter, place, start, motes as flies, mist, shafts, textures as TX } from '/cine/nature.js';
import '/reels/dk-105-tell-him-yourself/props.js'; // brings the look of the grey man
import { softLips } from '/reels/dk-106-elbows/props.js';

const UP = V(0, 1, 0), HALF = Math.PI / 2, INK = '#2b1206';

// ================================================================ HER HANDWRITING =====================================================
// Letters scratched with a thorn: every letter is a list of strokes in a box of 1 x 1, y down. A stroke that starts with 1 is round.
const L = {
  A: [[0, 0, 1, .46, 0, 1, 1], [0, .18, .64, .82, .62]], B: [[0, .06, 0, .06, 1], [1, .06, .02, .8, .04, .74, .44, .06, .48], [1, .06, .48, .98, .52, .92, 1, .06, 1]], C: [[1, .96, .16, .5, -.08, .02, .4, .14, .96, .6, 1.06, .98, .84]], D: [[0, .06, 0, .06, 1], [1, .06, 0, .96, .06, 1, .9, .06, 1]],
  E: [[0, .9, .02, .06, 0, .04, 1, .96, .98], [0, .06, .5, .72, .47]], F: [[0, .94, 0, .06, .02, .04, 1], [0, .06, .5, .72, .47]], G: [[1, .94, .16, .5, -.08, .02, .4, .12, .96, .7, 1.08, .92, .62], [0, .96, .60, .55, .60]], H: [[0, .05, 0, .06, 1], [0, .92, 0, .94, 1], [0, .06, .52, .92, .48]],
  I: [[0, .5, 0, .5, 1]], J: [[1, .8, 0, .8, .8, .5, 1.1, .06, .8]], K: [[0, .06, 0, .06, 1], [0, .9, 0, .08, .56, .94, 1]], L: [[0, .08, 0, .06, 1, .92, .97]], M: [[0, 0, 1, .1, 0, .5, .66, .9, 0, 1, 1]], N: [[0, .05, 1, .06, 0, .92, 1, .94, 0]],
  O: [[1, .5, 0, .0, .14, .0, .86, .5, 1.02, 1, .86, 1, .14, .5, 0, .4, .02]], P: [[0, .06, 0, .06, 1], [1, .06, .02, .92, .02, .92, .54, .06, .56]], Q: [[1, .5, 0, .0, .14, .0, .86, .5, 1.02, 1, .86, 1, .14, .5, 0], [0, .62, .7, 1, 1.08]], R: [[0, .06, 0, .06, 1], [1, .06, .02, .9, .02, .9, .5, .08, .54], [0, .34, .54, .94, 1]],
  S: [[1, .92, .12, .5, -.06, .08, .2, .3, .48, .9, .62, .86, .98, .4, 1.06, .04, .86]], T: [[0, 0, .02, 1, 0], [0, .5, .02, .48, 1]], U: [[1, .05, 0, .04, .7, .3, 1.06, .8, 1.02, .92, .6, .92, 0]], V: [[0, 0, 0, .5, 1, 1, 0]], W: [[0, 0, 0, .26, 1, .5, .4, .76, 1, 1, 0]], X: [[0, .04, 0, .96, 1], [0, .94, 0, .02, 1]], Y: [[0, 0, 0, .5, .5], [0, 1, 0, .4, 1]], Z: [[0, .04, .02, .94, 0, .02, 1, .98, .97]],
  0: [[1, .5, 0, .06, .2, .06, .8, .5, 1, .94, .8, .94, .2, .5, 0]], 1: [[0, .2, .2, .5, 0, .5, 1]], 9: [[1, .9, .3, .5, -.04, .1, .24, .4, .58, .88, .34], [0, .9, .3, .74, 1]], '.': [[0, .4, .96, .52, 1]], ':': [[0, .5, .3, .52, .36], [0, .5, .86, .52, .92]], '?': [[1, .1, .2, .5, -.1, .9, .2, .5, .5, .5, .7], [0, .5, .94, .5, 1]],
};
const WIDE = { I: 0.22, ' ': 0.42, '.': 0.2, ':': 0.22, M: 0.86, W: 0.92, 1: 0.4, J: 0.5 }, wide = (c) => WIDE[c] ?? 0.62, THIN = 'I1.:';
// a line that a hand draws: a little beside the way, thicker and thinner, and once more on top
function wob(g, pts, w, r, { round = false, ink = INK } = {}) {
  for (let turn = 0; turn < 2; turn++) {
    const j = w * (turn ? 0.40 : 0.22), q = pts.map(([x, y]) => [x + (r() - 0.5) * j * 2, y + (r() - 0.5) * j * 2]);
    const way = () => { g.beginPath(); g.moveTo(...q[0]); if (!round || q.length < 3) q.slice(1).forEach((p) => g.lineTo(...p)); else { for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q.at(-1)); } g.stroke(); };
    g.lineCap = g.lineJoin = 'round'; if (!turn) { g.save(); g.translate(w * 0.24, w * 0.34); g.strokeStyle = 'rgba(255,244,190,.55)'; g.lineWidth = w; way(); g.restore(); } // the pale edge: where the thorn has lifted the skin of the leaf
    g.strokeStyle = ink; g.lineWidth = w * (turn ? 0.62 : 1); way();
  }
}
function write(g, text, x, y, size, r, { w = size * 0.115, ink } = {}) {
  const total = [...text].reduce((s, c) => s + (wide(c) + 0.20) * size, -0.2 * size); let at = x - total / 2;
  for (const c of text) {
    const W = wide(c) * size;
    if (L[c]) { g.save(); g.translate(at + W / 2, y + (r() - 0.5) * size * 0.14); g.rotate((r() - 0.5) * 0.20); const k = size * (0.92 + r() * 0.18), kx = THIN.includes(c) ? k * 0.6 : W; for (const [round, ...p] of L[c]) { const pts = []; for (let i = 0; i < p.length; i += 2) pts.push([(p[i] - 0.5) * kx, (p[i + 1] - 0.5) * k]); wob(g, pts, w, r, { round: !!round, ink }); } g.restore(); }
    at += W + 0.2 * size;
  }
}
const lines = (...rows) => (g, r) => { const n = rows.length, size = Math.min(170, 560 / n / 1.15, ...rows.map((s) => 720 / [...s].reduce((q, c) => q + wide(c) + 0.2, 0))), y0 = 470 - (n - 1) * size * 0.66; rows.forEach((s, i) => write(g, s, 500 + (r() - 0.5) * 30, y0 + i * size * 1.32, size, r)); };
const ring = (x, y, a, b = a, n = 14, from = 0, turn = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + turn * i / n) * a, y + Math.sin(from + turn * i / n) * b]);
const hair = (g, r, x, y, R, w) => wob(g, Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.06 + 0.90 * i / 12), k = i % 2 ? 1.34 : 0.94; return [x + Math.cos(a) * R * k, y + Math.sin(a) * R * k]; }), w, r);
const dot = (g, x, y, R, c = INK) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };

// ---- what she has drawn. Units: the leaf is 1000 wide and 1300 high, its stem is at the top, there is room from (130, 200) to (870, 760)
const DRAW = {
  shoe(g, r, w = 20) {
    wob(g, [[180, 560], [170, 470], [260, 400], [330, 330], [430, 330], [455, 420], [600, 460], [780, 500], [840, 560], [830, 620]], w, r, { round: true }); wob(g, [[165, 560], [170, 640], [500, 652], [840, 640], [850, 575], [500, 585], [165, 560]], w, r); for (const [x, y] of [[470, 440], [530, 462], [592, 482]]) wob(g, [[x - 34, y + 44], [x + 26, y - 26]], w * 0.8, r);
    wob(g, [[455, 420], [400, 270], [300, 250], [330, 340], [440, 400]], w * 0.8, r, { round: true }); wob(g, [[455, 415], [560, 270], [680, 250], [660, 350], [480, 410], [640, 440], [800, 330], [860, 420], [780, 480], [900, 560]], w * 0.8, r, { round: true });
  },
  plate(g, r, w = 20) { wob(g, ring(500, 560, 270, 250, 16, Math.PI, Math.PI), w, r, { round: true }); wob(g, [[140, 560], [860, 566]], w, r); wob(g, [[170, 568], [260, 640], [740, 642], [835, 568]], w, r, { round: true }); wob(g, ring(500, 285, 32), w, r, { round: true }); wob(g, [[360, 470], [385, 400], [440, 360]], w * 0.7, r, { round: true }); for (const x of [330, 500, 670]) wob(g, [[x, 240], [x + 28, 205], [x - 14, 170], [x + 16, 128]], w * 0.6, r, { round: true }); },
  boy(g, r, { x = 500, y = 440, R = 170, ear = 60, laugh = true, w = 20 } = {}) {
    wob(g, ring(x, y, R, R * 1.06), w, r, { round: true }); hair(g, r, x, y - R * 0.02, R * 1.02, w); for (const s of [-1, 1]) wob(g, ring(x + s * (R + ear * 0.72), y + 6, ear, ear * 1.35, 12, s > 0 ? -2.5 : -0.6, s > 0 ? 5.0 : -5.0), w, r, { round: true });
    if (laugh) { for (const s of [-1, 1]) wob(g, ring(x + s * R * 0.42, y - R * 0.05, R * 0.19, R * 0.20, 6, Math.PI, Math.PI), w, r, { round: true }); const m = ring(x, y + R * 0.22, R * 0.52, R * 0.52, 10, 0, Math.PI); g.fillStyle = INK; g.beginPath(); m.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); wob(g, [...m, m[0]], w, r); g.fillStyle = '#d9b268'; g.fillRect(x - R * 0.40, y + R * 0.25, R * 0.80, R * 0.12); return; }
    for (const s of [-1, 1]) dot(g, x + s * R * 0.40, y - R * 0.02, R * 0.10); wob(g, [[x - R * 0.34, y + R * 0.50], [x + R * 0.36, y + R * 0.47]], w, r); wob(g, [[x + 2, y + R * 0.10], [x - 14, y + R * 0.26], [x + 8, y + R * 0.27]], w * 0.7, r);
  },
  laugh(g, r) { DRAW.boy(g, r, { y: 420, R: 178, ear: 62 }); [[232, 768, 690], [262, 742, 748], [300, 708, 806]].forEach(([a, b, y]) => wob(g, [[a, y + 6], [(a + b) / 2, y - 8], [b, y - 14]], 26, r, { ink: '#3b1204' })); },
  ears(g, r) { DRAW.boy(g, r, { y: 390, R: 132, ear: 96, laugh: false }); write(g, 'PRINCE', 500, 610, 112, r); write(g, 'DO NOT BITE', 500, 748, 74, r); },
  graph(g, r, w = 20) {
    wob(g, [[250, 190], [246, 660], [850, 650]], w, r); wob(g, [[222, 226], [250, 184], [280, 226]], w * 0.8, r); wob(g, [[818, 622], [858, 650], [820, 684]], w * 0.8, r); wob(g, [[256, 642], [760, 226]], w, r); dot(g, 560, 392, 34, '#8c1408'); wob(g, ring(560, 392, 30), 12, r, { ink: '#8c1408' });
    write(g, 'DAYS WITHOUT HIM', 505, 722, 47, r); g.save(); g.translate(176, 430); g.rotate(-HALF); write(g, 'LOVE', 0, 0, 74, r); g.restore();
  },
  parrot(g, r, w = 20) { wob(g, [[430, 250], [360, 330], [350, 500], [430, 640], [520, 660], [620, 560], [610, 380], [540, 250], [430, 250]], w, r, { round: true }); wob(g, ring(440, 335, 26), w, r, { round: true }); wob(g, [[362, 350], [290, 390], [350, 430]], w, r, { round: true }); wob(g, [[520, 660], [600, 790]], w, r); wob(g, [[560, 640], [660, 760]], w, r); wob(g, [[470, 460], [560, 470], [540, 590], [470, 540]], w * 0.8, r, { round: true }); for (const x of [430, 490]) wob(g, [[x, 645], [x - 6, 720], [x - 40, 736]], w * 0.8, r); },
  feather(g, r, w = 18) { wob(g, [[330, 760], [430, 560], [620, 260]], w, r, { round: true }); for (let i = 0; i < 9; i++) { const k = i / 8, x = lerp(400, 612, k), y = lerp(610, 275, k), s = 110 * Math.sin(0.5 + k * 2.2); wob(g, [[x, y], [x - s, y - s * 0.5]], w * 0.7, r); wob(g, [[x, y], [x + s * 0.75, y + s * 0.1]], w * 0.7, r); } },
  watch(g, r, w = 20) { wob(g, ring(500, 460, 150), w, r, { round: true }); wob(g, [[500, 460], [500, 360]], w, r); wob(g, [[500, 460], [580, 490]], w, r); wob(g, [[430, 325], [440, 190], [560, 190], [570, 325]], w, r); wob(g, [[430, 595], [440, 740], [560, 740], [570, 595]], w, r); },
  two(g, r, w = 20) { for (const s of [-1, 1]) { wob(g, ring(500 + s * 92, 330, 84), w, r, { round: true }); wob(g, [[500 + s * 120, 416], [500 + s * 150, 620], [500 + s * 90, 780]], w, r); wob(g, [[500 + s * 150, 620], [500 + s * 210, 780]], w, r); wob(g, [[500 + s * 128, 480], [500 + s * 14, 560]], w, r); } },
  dal(g, r, w = 20) { wob(g, ring(500, 470, 260, 70), w, r, { round: true }); wob(g, [[240, 480], [300, 650], [500, 700], [700, 650], [760, 480]], w, r, { round: true }); for (const x of [390, 500, 610]) wob(g, [[x, 360], [x + 26, 310], [x - 18, 260], [x + 14, 206]], w * 0.7, r, { round: true }); },
  bow(g, r, w = 22) { const o = { round: true, ink: '#12308c' }; for (const s of [-1, 1]) { wob(g, [[500, 430], [500 + s * 220, 290], [500 + s * 240, 560], [500, 440]], w, r, o); wob(g, [[500, 440], [500 + s * 90, 600], [500 + s * 150, 740]], w, r, o); } wob(g, ring(500, 435, 34), w, r, o); },
  stars(g, r, w = 18) { for (const [x, y, s] of [[300, 300, 70], [640, 250, 90], [480, 480, 60], [720, 520, 74], [330, 600, 56]]) { wob(g, Array.from({ length: 6 }, (_, i) => { const a = -HALF + i * 4 * Math.PI / 5; return [x + Math.cos(a) * s, y + Math.sin(a) * s]; }), w, r); wob(g, [[x + s * 0.8, y - s * 0.9], [x + s * 1.8, y - s * 1.9]], w * 0.7, r); } },
  elbow(g, r, w = 22) { wob(g, [[270, 300], [300, 600], [380, 660], [760, 500]], w, r, { round: true }); wob(g, [[400, 280], [430, 510], [740, 390]], w, r, { round: true }); wob(g, [[760, 500], [830, 440], [800, 380], [740, 390]], w, r, { round: true }); wob(g, [[180, 720], [270, 650]], w, r); wob(g, [[180, 660], [184, 724], [250, 720]], w, r); },
};
export const PAGES = {
  prince: lines('PRINCE'), ears: DRAW.ears, shoe: DRAW.shoe, plate: DRAW.plate, laugh: DRAW.laugh, graph: DRAW.graph, parrot: DRAW.parrot, blank: () => {},
  fine: (g, r) => { write(g, 'HE SAYS', 500, 250, 108, r); write(g, 'I AM FINE', 500, 398, 104, r); write(g, 'HE IS NOT', 500, 560, 104, r); write(g, 'FINE', 500, 706, 122, r); wob(g, [[340, 792], [500, 782], [668, 776]], 20, r); },
  lie: (g, r) => { write(g, 'IF HE ASKS', 500, 262, 106, r); write(g, 'ME TO STAY', 500, 412, 102, r); write(g, 'I LIE', 500, 612, 176, r); },
};
const SMALL = [ // the leaves of the crowd: two pictures of 4 x 4
  [DRAW.shoe, DRAW.plate, DRAW.laugh, DRAW.graph, DRAW.ears, DRAW.parrot, DRAW.feather, DRAW.watch, DRAW.two, DRAW.dal, DRAW.bow, DRAW.stars, DRAW.elbow, lines('PRINCE'), DRAW.laugh, DRAW.shoe],
  [lines('HE SAID', 'PRESENT'), lines('DAL', 'AGAIN'), lines('HIS LACE', 'IS OPEN'), lines('UNCLE', 'IS KIND'), lines('ELBOWS'), lines('COLD', 'HANDS'), lines('HE ATE', 'TODAY'), lines('HE LAUGHS'), lines('NO', 'LAUGHING'), lines('HE IS 19'), lines('MITHU'), lines('BLUE', 'RIBBON'), lines('ASK HIM', 'ABOUT', 'DAL'), lines('HE WAITS'), lines('PRINCE'), lines('HE CAME', 'BACK')],
];

// ================================================================ THE LEAVES ==========================================================
// A leaf of the peepal tree: a heart with a long tip, thin enough to let light through.
const shapeOf = (g) => { g.beginPath(); g.moveTo(500, 118); g.bezierCurveTo(430, 40, 250, 60, 130, 170); g.bezierCurveTo(10, 285, 10, 480, 90, 640); g.bezierCurveTo(180, 815, 380, 960, 455, 1080); g.bezierCurveTo(480, 1130, 490, 1210, 500, 1290); g.bezierCurveTo(510, 1210, 520, 1130, 545, 1080); g.bezierCurveTo(620, 960, 820, 815, 910, 640); g.bezierCurveTo(990, 480, 990, 285, 870, 170); g.bezierCurveTo(750, 60, 570, 40, 500, 118); g.closePath(); };
function paintLeaf(g, W, H, draw, seed) { // into a field of W x H at the current place of g
  const r = rng(seed * 13 + 5); g.save(); g.scale(W / 1000, H / 1300); shapeOf(g); g.strokeStyle = 'rgba(150,128,48,.35)'; g.lineWidth = 60; g.stroke(); g.strokeStyle = '#8a7a34'; g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.moveTo(500, 12); g.quadraticCurveTo(488, 70, 500, 130); g.stroke();
  shapeOf(g); const q = g.createRadialGradient(500, 420, 60, 500, 480, 720); q.addColorStop(0, '#f0d08a'); q.addColorStop(0.45, '#d6a850'); q.addColorStop(0.8, '#a08a38'); q.addColorStop(1, '#6d7a2e'); g.fillStyle = q; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 26; i++) { const x = r() * 1000, y = r() * 1100, s = 40 + r() * 150, b = g.createRadialGradient(x, y, 0, x, y, s); b.addColorStop(0, i % 3 ? 'rgba(190,120,36,.20)' : 'rgba(255,240,170,.22)'); b.addColorStop(1, 'rgba(190,120,36,0)'); g.fillStyle = b; g.fillRect(x - s, y - s, s * 2, s * 2); }
  const vein = (pts, w, a) => { g.strokeStyle = `rgba(255,246,196,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke(); }; vein([[500, 120], [496, 600], [500, 1280]], 13, 0.62);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 150 + i * 92, out = 470 * Math.sin(0.72 + i * 0.235); vein([[500, y], [500 + s * out * 0.55, y - 6 - i * 2], [500 + s * out, y - 96 + i * 5]], 6.5, 0.42); for (let j = 1; j < 5; j++) { const k = j / 5, x = 500 + s * out * k; vein([[x, y - 14 * k - 50 * k * k], [x + s * 18, y + 34], [x + s * 34, y + 78]], 2.6, 0.26); } }
  g.restore(); shapeOf(g); g.strokeStyle = 'rgba(94,66,18,.70)'; g.lineWidth = 11; g.stroke(); draw(g, r); g.restore();
}
const leafShapes = {};
function leafGeo(nx = 6, ny = 8) {
  if (leafShapes[nx]) return leafShapes[nx]; const P = [], N = [], T = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(i / nx - 0.5, -1.3 * j / ny, 0); N.push(0, 0, 1); T.push(i / nx, 1 - j / ny); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return (leafShapes[nx] = g);
}
// uFront: how high the silver of Veloria has climbed (metres, -1: none); uGlow: the light that the leaves have caught
const S = uni({ uFront: -1, uGlow: 0.5, uFrost: 0 });
const BEND = (crowd) => `vec3 objN, transformed = position; { float wy = (modelMatrix*${crowd ? 'instanceMatrix*' : ''}vec4(0.0, -0.6, 0.0, 1.0)).y, sv = smoothstep(uFront + 0.35, uFront - 0.35, wy), bend = aBend.x*0.55 + sv*(1.5 + aBend.y), roll = aBend.y*0.35 - sv*0.9, q = transformed.x*bend, e = transformed.y*roll*0.75, len = transformed.y; vSv = sv;
  if (abs(bend) > 0.001) { transformed.x = sin(q)/bend; transformed.z += (1.0 - cos(q))/bend*0.9; } transformed.y = len*cos(e*0.6); transformed.z += len*sin(e*0.6); objN = vec3(-sin(q), -cos(q)*sin(e*1.2), cos(q)*cos(e*1.2)); }`;
function leafMat(map, crowd, own = {}) {
  const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.58, metalness: 0 }), u = { ...S, uLift: { value: 0 }, ...own };
  const vert = (s, lit) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uFront; varying float vSv; ${crowd ? 'attribute vec4 aCell; attribute vec2 aBend;' : 'uniform vec2 aBend;'}`).replace('#include <uv_vertex>', `#include <uv_vertex>\n${crowd ? 'vMapUv = (uv + aCell.xy)*0.25;' : ''}`)
    .replace('#include <beginnormal_vertex>', lit ? `${BEND(crowd)} vec3 objectNormal = objN;` : '').replace('#include <begin_vertex>', lit ? '' : BEND(crowd)); };
  m.onBeforeCompile = (s) => { vert(s, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow, uLift; varying float vSv;').replace('#include <color_fragment>', `#include <color_fragment>\n float grey = dot(diffuseColor.rgb, vec3(0.35, 0.5, 0.15)); vec3 warm = diffuseColor.rgb; diffuseColor.rgb = mix(warm, vec3(0.62, 0.74, 0.92)*(0.10 + grey*1.5), vSv*0.92);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += warm*(uGlow + uLift)*(1.0 - vSv) + vec3(0.45, 0.66, 1.0)*vSv*(0.05 + 0.10*grey);'); };
  m.customProgramCacheKey = () => 'dk9-leaf' + (crowd ? 'C' : 'B');
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => vert(s, false); d.customProgramCacheKey = () => 'dk9-leafD' + (crowd ? 'C' : 'B'); m.userData.depth = d; return m;
}

// One big leaf to hold or to read. face: where its front looks, up: the way to its stem (it hangs from there), size: width in metres.
//   at(t, { p: the middle of the writing, face, up, size, lift: light of its own 0..1, bend, roll })      stem(), edge(x, y): points in the world (x -0.5..0.5, y 0 stem .. -1.3 tip)
const painted = {}, TEARS = [[650, 520, 62], [300, 700, 44], [560, 800, 34]];
export function bigLeaf(name, { seed = 3, wet = false, alive = false } = {}) { // alive: the silver does not reach this one
  if (!PAGES[name]) throw new Error('no leaf ' + name + '; known: ' + Object.keys(PAGES).join(', '));
  const page = (q, r) => { PAGES[name](q, r); if (wet) for (const [x, y, s] of TEARS) { const b = q.createRadialGradient(x - s * 0.2, y - s * 0.2, 0, x, y, s); b.addColorStop(0, 'rgba(255,255,240,.30)'); b.addColorStop(0.72, 'rgba(110,90,20,.30)'); b.addColorStop(1, 'rgba(60,46,10,0)'); dot(q, x, y, s, b); } };
  const map = (painted[name + wet] ||= canvasTex(788, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); paintLeaf(g, w, h, page, seed + name.length); }, { aniso: 8 })), bend = { value: new THREE.Vector2(0.5, 0.1) }, lift = { value: 0 }, mat = leafMat(map, false, { aBend: bend, uLift: lift, ...(alive ? { uFront: { value: -1 } } : {}) });
  const m = new THREE.Mesh(leafGeo(), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = mat.userData.depth; const root = group(null); root.add(m); m.position.y = 0.47; root.visible = false;
  return { root, mesh: m, at(t, { p = V(), face = V(0, 0, 1), up = UP, size = 0.24, lift: k = 0.25, bend: b = 0.5, roll = 0.1 } = {}) { root.visible = true; const z = face.clone().normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(), x = y.clone().cross(z); root.position.copy(p); root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); root.scale.setScalar(size); lift.value = k; bend.value.set(b, roll); root.updateMatrixWorld(true); return this; }, stem: () => m.localToWorld(V(0, -0.01, 0)), edge: (x, y, z = 0) => m.localToWorld(V(x, y, z)) };
}

// ================================================================ THE SHELTER =========================================================
// A nave of roots under a giant tree. +z: the door with the curtain, -z: the window of the choir. Two people stand best near (±0.42, -0.4).
export const DOOR = { z: 2.75, w: 1.12, h: 3.9 };
export const SPOTS = { left: [-0.42, -0.40], right: [0.42, -0.46], door: [0, 2.2], out: [0, 3.5], seat: [0.55, -1.75], window: [0, -3.6] };
const RIBS = [2.75, 1.55, 0.30, -0.95, -2.15], NARROW = 0.76, vault = (x) => 5.55 - 0.62 * Math.abs(x / NARROW) ** 2.1; // how high the roots are above x
function rootWork(G) {
  const B = new Geo(), H = new Geo(), r = rng(909), n = field(77), shade = (k) => tint('#ffffff', k), j = (a) => (r() - 0.5) * a;
  const root = (pts, w, o = {}) => { const ph = r() * 6; (o.into || B).tube(pts, (k, q) => w * (o.foot ? 1 + o.foot * Math.exp(-k * 9) : 1) * (1 - k * (o.thin ?? 0.35)) * (1 + 0.13 * Math.sin(q * 3 + k * 7 + ph) + 0.07 * Math.sin(q * 7 - k * 11 + ph)), { sides: o.sides ?? 13, rows: o.rows ?? 24, around: o.around ?? 2, tall: 0.42, c: (k) => shade(o.c ?? lerp(0.62, 0.95, smooth(k * 1.6))) }); };
  // the ribs: pairs of roots that rise like pillars and cross under the vault; the first pair is the door
  RIBS.forEach((z, i) => { for (const s of [-1, 1]) {
    const door = i === 0, b = door ? 1.42 : 2.42 * NARROW + j(0.16), w = door ? 0.27 : 0.34 + r() * 0.09, h = door ? 4.25 : 5.6;
    root(door ? [V(s * (b + 0.65), G(s * 2, z) - 0.25, z + 0.35), V(s * (b + 0.10), 0.75, z + 0.05), V(s * b, 1.9, z), V(s * (b - 0.42), 3.1, z + j(0.1)), V(s * 0.10, h, z), V(-s * 0.7, h + 0.75, z - 0.2)]
      : [V(s * (b + 0.60), G(s * 2.4, z) - 0.3, z + j(0.6)), V(s * (b + 0.12), 0.62, z + j(0.25)), V(s * (b - 0.12), 1.9, z + j(0.2)), V(s * (b - 0.36), 3.35, z + j(0.2)), V(s * (b - 1.05), 4.75, z + j(0.2)), V(s * 0.05, h + 0.1, z + j(0.2)), V(-s * 1.1, h + 1.0, z)], w, { foot: 0.55, sides: 15, rows: 28 });
  } });
  // the choir: a fan of roots behind; between the two in the middle stands the window
  [[-0.44, 0.24], [0.44, 0.25], [-0.86, 0.32], [0.88, 0.31], [-1.28, 0.36], [1.30, 0.36]].forEach(([a, w]) => { const R = 2.55, X = Math.sin(a) * 0.80, Z = -Math.cos(a); root([V(X * (R + 0.6), -0.3, -1.9 + Z * (R + 0.4)), V(X * R, 0.8, -1.9 + Z * R), V(X * R * 0.97 + j(0.08), 2.2, -1.9 + Z * R * 0.95), V(X * R * 0.80, 3.7, -1.9 + Z * R * 0.80), V(X * R * 0.35, 5.0, -1.9 + Z * R * 0.42), V(-X * 0.4, 5.9, -1.9)], w, { foot: 0.5, rows: 24 }); });
  // thinner roots weave between the ribs: a wall with windows
  for (const s of [-1, 1]) for (let i = 0; i < RIBS.length - 1; i++) for (let q = 0; q < 4; q++) { const z0 = lerp(RIBS[i], RIBS[i + 1], (q + 0.5) / 4) + j(0.2), z1 = z0 + j(1.5), b = 2.00 + j(0.20), t = 2.2 + r() * 2.0, near = i === 0 ? 0.15 : 0; root([V(s * (b + 0.35), -0.25, z0), V(s * (b - near), 0.9, z0 + j(0.2)), V(s * (b - 0.12 - near), t * 0.62, lerp(z0, z1, 0.5)), V(s * (b - 0.35 - near), t, z1), V(s * Math.max(0.2, b - 0.85 - near), Math.min(5.3, t + 1.5), z1 + j(0.3))], 0.075 + r() * 0.085, { thin: 0.5, sides: 8, rows: 14, around: 1, foot: 0.8 }); }
  // the low wall of old wood behind them, folded like a curtain
  for (const s of [-1, 1]) B.patch(9, 46, (k, a) => { const z = lerp(2.9, -3.3, s > 0 ? a : 1 - a), y = -0.3 + k * (2.0 + 0.7 * n(z * 0.9, s * 3)), in_ = ss(1.9, 2.8, z) * 0.3; return V(s * (2.32 - in_ - 0.20 * k + 0.16 * Math.sin(z * 6.3) + 0.09 * n(z * 3, k * 3)), y, z); }, (k, a) => ({ u: a * 7, v: k, c: shade(0.34 + 0.20 * k) }));
  // hanging hair roots, long and thin, and a bench of root along the right wall where she sits and writes
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, x = Math.sin(a) * (0.5 + r() * 1.25), z = lerp(2.3, -3.0, r()), top = vault(x) + 0.1, len = 0.5 + r() * 1.3; root([V(x, top, z), V(x + j(0.1), top - len * 0.5, z), V(x + j(0.2), top - len, z)], 0.011 + r() * 0.012, { sides: 5, rows: 5, thin: 0.8, around: 1, c: 0.7 }); }
  root([V(1.85, 0.05, 0.5), V(1.42, 0.16, -0.5), V(1.18, 0.22, -1.6), V(0.98, 0.20, -2.5), V(0.72, -0.1, -3.3)], 0.20, { thin: 0.2, rows: 26, sides: 14 }); root([V(-1.95, 0.0, 1.2), V(-1.46, 0.10, 0.3), V(-1.32, 0.12, -0.9), V(-1.4, -0.12, -2.2)], 0.15, { thin: 0.3, rows: 22 });
  // the trunk above it all, open at the sides so that dawn comes in between the ribs
  root([V(0, 5.5, -0.6), V(0.1, 6.6, -0.7), V(0, 8.5, -0.8), V(0.2, 13, -1)], 1.75, { sides: 26, rows: 12, around: 4, foot: 0.25, c: 0.5, into: H }); return { B, H };
}
let wooden = null;
function rootMat() {
  if (wooden) return wooden; const m = growMat('bark', TX.bark(), { moss: 0.16, relief: 1.35 }), old = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { old(s); Object.assign(s.uniforms, S); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFront, uFrost;').replace('#include <lights_lambert_fragment>', `{ float wave = 0.42*sin(vNP.z*2.7 + vNP.x*1.9) + 0.22*sin(vNP.z*7.1 - vNP.x*5.3), h = nA.a, hy = vNP.y + wave*0.6 - (h - 0.5)*1.1, sv = smoothstep(uFront + 0.05, uFront - 0.45, hy), off = (hy - uFront)/0.10, lip = exp(-off*off), needle = h*h*h;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.60, 0.76)*(0.22 + 1.25*h), sv*0.94); totalEmissiveRadiance += vec3(0.55, 0.80, 1.15)*(lip*0.75 + sv*needle*0.42*uFrost); }\n#include <lights_lambert_fragment>`); };
  m.customProgramCacheKey = () => 'dk9-root'; return (wooden = m);
}

// The curtain of caught starlight in the door. open 0..1: it parts in the middle, white 0..1: the light of Veloria stands behind it, k: its strength
function starCurtain(F) {
  const u = uni({ uOpen: 0, uWhite: 0, uK: 1, cA: col('#8fb6ff'), cB: col('#ffe9b0'), cW: col('#e4f1ff') }), W = 2.7, H = 4.2, f2 = (x) => x.toFixed(2), PLANE = `vec2 p = vec2((vUv.x - 0.5)*${f2(W)}, vUv.y*${f2(H)}); float ax = abs(p.x), w = ${f2(DOOR.w)}*pow(max(0.0, 1.0 - pow(max(p.y, 0.0)/${f2(DOOR.h)}, 2.1)), 0.60);`;
  const veil = sheet(new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), `${PLANE} float arch = smoothstep(w, w - 0.10, ax); if (arch <= 0.0) discard;
    float low2 = (p.y - 0.8)/1.15, shift = uOpen*0.62*exp(-low2*low2), gap = uOpen > 0.001 ? smoothstep(shift - 0.02, shift + 0.10, ax) : 1.0, x = sign(p.x)*max(0.0, ax - shift)*(1.0 + shift*0.9);
    float sway = 0.030*sin(p.y*1.4 + uAge*0.7 + x*3.0) + 0.012*sin(p.y*3.7 - uAge*1.1), sx = (x + sway)*44.0, id = floor(sx), f = fract(sx) - 0.5, a = h21(vec2(id, 3.0)), wave = 0.5 + 0.5*sin(x*13.0 + 1.3*sin(p.y*0.7 + uAge*0.35)), fold = 0.45 + 0.55*wave*wave;
    float thread = smoothstep(0.30, 0.02, abs(f))*(0.35 + 0.65*a), sy = p.y*(6.0 + 5.0*a) + a*31.0 + uAge*(0.10 + 0.30*h21(vec2(id, 8.0))), c = floor(sy), g = fract(sy) - 0.5, b = h21(vec2(id, c)), tw = 0.55 + 0.45*sin(uAge*(2.0 + 4.0*b) + b*40.0), d2 = f*f*2.2 + g*g*2.6, star = step(0.42, b)*(exp(-d2*46.0)*1.9 + exp(-d2*9.0)*0.30)*tw*(0.35 + 1.1*b*b);
    vec3 cs = mix(cA, cB, smoothstep(0.55, 0.95, b)); float low = 1.0 - 0.45*p.y/${f2(H)}; vec3 calm = cA*(thread*0.20*fold + 0.035*fold)*low + cs*star*1.15*low, cold = cW*(thread*0.26*fold + 0.035 + star*0.9)*(0.55 + 0.45*low);
    o.rgb = mix(calm, cold, uWhite)*arch*gap*uK; o.a = 1.0;`, u);
  const behind = sheet(new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), `${PLANE} float arch = smoothstep(w, w - 0.16, ax), n = 0.85 + 0.15*vn(vec2(p.x*3.0, p.y*1.2 - uAge*0.4)); o = vec4(cW*n*(0.75 - 0.10*p.y), arch*uWhite);`, u, { add: false });
  const dust = motes(F, 150, `float t = fract(uAge*(0.05 + 0.07*r.w) + r.x), y = 3.6*(1.0 - t)*(0.4 + 0.6*q.y); p = vec3((r.y - 0.5)*2.0*${f2(DOOR.w * 0.92)}*sqrt(max(0.0, 1.0 - y/3.9)) + 0.05*sin(uAge*0.8 + r.z*30.0), y, 0.10*(r.z - 0.5) - 0.35*q.x*t); s = 0.017*(0.3 + q.x*q.x*1.4); c = vec4(mix(mix(cA, cB, q.z), cW, uWhite)*2.2, uK*sin(t*3.1416)*(0.5 + 0.5*sin(uAge*3.0 + r.x*50.0)));`, u, { star: 0.8, seed: 9 }), foot = halo('#9fc0ff', 1.2), root = group(null), spill = sheet(new THREE.PlaneGeometry(4.4, 5.0).rotateX(-HALF), 'vec2 p = vec2((vUv.x - 0.5)*4.4, (0.5 - vUv.y)*5.0); float w = 1.05 + 0.32*max(0.0, -p.y), k = smoothstep(w + 0.45, w - 0.55, abs(p.x))*exp(-max(0.0, -p.y)*0.95)*exp(-max(0.0, p.y)*1.6); o = vec4(cW*k*uWhite*uK*0.55, 1.0);', u); // spill: the white light on the floor
  behind.position.z = 0.95; behind.renderOrder = 1; spill.position.y = 0.075; spill.renderOrder = 1; root.add(veil, behind, spill, dust, foot); root.position.z = DOOR.z;
  return { root, at(t, { open = 0, white = 0, k = 1 } = {}) { [veil, dust, behind, spill].forEach((o) => o.at(t)); spill.visible = white > 0.01; u.uOpen.value = open; u.uWhite.value = white; u.uK.value = k; behind.visible = white > 0.01; veil.visible = dust.visible = k > 0.01; foot.put(V(0, 0.05, 0), 3.0, 0.16 * k * (1 + white)); } };
}

// Hundreds of leaves on threads. clear: [[from, to, radius], ...] leaves near these lines are left out (the way of the lens, a head)
const THREADS = 215;
function hangLeaves() { // where every thread is, and what hangs on it
  const r = rng(4242), hang = [], strings = [];
  for (let i = 0; i < THREADS * 6 && strings.length < THREADS; i++) {
    const x = (r() - 0.5) * 3.3, z = lerp(2.35, -3.25, r()), top = vault(x) - 0.1, talk = Math.abs(x) < 1.0 && z > -1.5 && z < 2.3, low = talk ? 1.98 : 1.0 + r() * 1.2, y1 = Math.min(top - 0.35, lerp(low, top - 0.6, r() ** 1.5));
    if ((z < -2.2 && Math.abs(x) > 1.35) || strings.some((s) => Math.hypot(s.x - x, s.z - z) < 0.16)) continue;
    const s = { x, z, top, y: y1, p: r() * 6.28, w: 0.25 + r() * 0.4, i: strings.length }; strings.push(s); let y = y1;
    for (let q = 0; q < 4 && y < top - 0.3; q++) { hang.push({ s, y, size: 0.115 + r() * 0.075, yaw: (r() - 0.5) * 2.4, spin: 0.35 + r() * 0.8, sp: 0.16 + r() * 0.30, p: r() * 6.28, tilt: (r() - 0.5) * 0.3, off: (r() - 0.5) * 0.02, kind: r() < 0.52 ? 0 : 1, cell: Math.floor(r() * 16), c: r(), k: 0.72 + 0.5 * r(), b: [0.3 + r() * 1.0, (r() - 0.5) * 1.2] }); if (r() < 0.25) break; y += 0.26 + r() * 0.42; }
  }
  return { hang, strings };
}
const TONES = [[0.55, 1.10, 0.96, 0.72], [0.78, 0.84, 1.06, 0.62], [2, 1.16, 0.74, 0.44]]; // gold, green, brown
function leafCrowd() {
  const { hang, strings } = hangLeaves(), geo = leafGeo(3, 5);
  const meshes = [0, 1].map((kind) => {
    const mine = hang.filter((h) => h.kind === kind), g = geo.clone(), map = canvasTex(1024, 1024, (c) => { c.clearRect(0, 0, 1024, 1024); SMALL[kind].forEach((d, i) => { c.save(); c.translate((i % 4) * 256, Math.floor(i / 4) * 256); c.beginPath(); c.rect(0, 0, 256, 256); c.clip(); c.translate(3, 3); paintLeaf(c, 250, 250, d, i + kind * 20); c.restore(); }); }), mat = leafMat(map, true);
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(mine.flatMap((h) => [h.cell % 4, 3 - Math.floor(h.cell / 4), 0, 0])), 4)); g.setAttribute('aBend', new THREE.InstancedBufferAttribute(new Float32Array(mine.flatMap((h) => h.b)), 2));
    const m = new THREE.InstancedMesh(g, mat, mine.length), c = new THREE.Color(); mine.forEach((h, i) => { const [, a, b, d] = TONES.find((q) => h.c < q[0]); m.setColorAt(i, c.setRGB(a * h.k, b * h.k, d * h.k)); }); m.customDepthMaterial = mat.userData.depth; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.mine = mine; return m;
  });
  const TP = new Float32Array(strings.length * 6), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(TP, 3)); const threads = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#d8d2a0', transparent: true, opacity: 0.34, depthWrite: false })); threads.frustumCulled = false; threads.renderOrder = 3;
  const root = group(null); root.add(...meshes, threads); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), a = V(), b = V(), P = V(), size = V();
  const away = (x, y, z, list) => list.every(([from, to, R]) => { a.subVectors(to, from); const k = clamp(b.set(x, y, z).sub(from).dot(a) / Math.max(1e-6, a.lengthSq())); b.copy(from).addScaledVector(a, k); return Math.hypot(b.x - x, b.y - y, b.z - z) > R; });
  return { root, strings, hang, at(t, { clear = [], amount = 1, air = 1 } = {}) {
    const side = (s) => 0.035 * air * (Math.sin(t * s.w + s.p) + 0.4 * Math.sin(t * s.w * 2.3 + s.p * 3)), dead = new Set(strings.filter((s) => s.i / THREADS > amount));
    for (const m of meshes) {
      m.mine.forEach((h, i) => {
        const s = h.s, d = side(s) * (s.top - h.y) / (s.top - s.y + 0.01); P.set(s.x + d, h.y, s.z + d * 0.6 + h.off); const seen = !dead.has(s) && (!clear.length || away(P.x, P.y - 0.09, P.z, clear)); if (!seen && h.y === s.y) dead.add(s);
        e.set(h.tilt * 0.5 + 0.05 * Math.sin(t * 0.9 + h.p), h.yaw + h.spin * Math.sin(t * h.sp * (0.4 + 0.6 * air) + h.p), h.tilt + 0.06 * air * Math.sin(t * 0.7 + h.p * 2), 'YXZ'); m.setMatrixAt(i, M.compose(P, q.setFromEuler(e), size.setScalar(seen ? h.size : 1e-5)));
      }); m.instanceMatrix.needsUpdate = true;
    }
    strings.forEach((s, i) => { const d = side(s), gone = dead.has(s); TP.set([s.x, s.top + 0.3, s.z, gone ? s.x : s.x + d, gone ? s.top + 0.3 : s.y, gone ? s.z : s.z + d * 0.6], i * 6); }); tg.attributes.position.needsUpdate = true;
  } };
}

export function shelter(F, { seed = 31 } = {}) {
  const { root, add } = start([0, 0, 3, 4]), floor = forestFloor({ seed, rough: 0.22, moss: 0.62, wet: 0.5, path: [[0, 12], [0.1, 6], [0, 2.8], [0.05, 0.4], [0, -1.2]], width: 0.72, size: 36, cells: 84, shape: (x, z, y) => y * 0.42 + Math.max(0, Math.abs(x) - 1.2) * (z < 3 ? 0.18 : 0.30) + ss(-2.6, -4.6, z) * 0.35 }), G = floor.ground; add(floor.mesh);
  const { B, H } = rootWork(G), wood = solid(B, rootMat()), high = solid(H, rootMat(), { cast: false }); add(wood, high);
  const wall = (x) => ss(0.95, 1.35, Math.abs(x)) * (Math.abs(x) < 2.0 ? 1 : 0), inBox = [-2.0, -3.6, 2.0, 2.5], out = (x, z) => (z > 3.4 ? ss(0.8, 1.5, Math.abs(x)) : Math.abs(x) > 3.2 || z < -5 ? 1 : 0), front = [-6, 3, 6, 9.5];
  add(plants('fern', scatter(20, 61, inBox, G, (x) => wall(x) * (Math.abs(x) > 1.3 ? 1 : 0), { gap: 0.4, s: [0.35, 0.6] })));
  const garden = group(null); garden.add(plants('fern', [...scatter(34, 62, front, G, out, { gap: 0.5, s: [0.8, 1.4] }), ...scatter(16, 63, [-4, -9, 4, -5], G, () => 1, { gap: 0.6, s: [0.8, 1.3] })]), plants('shrub', [...scatter(26, 64, front, G, (x, z) => out(x, z) * (Math.abs(x) > 1.7 ? 1 : 0), { gap: 0.7, s: [0.9, 1.5] }), ...scatter(16, 65, [-6, -10, 6, -5.5], G, () => 1, { gap: 0.8, s: [0.8, 1.3] })])); add(garden);
  add(plants('mushroom', scatter(22, 66, inBox, G, wall, { gap: 0.3, s: [0.55, 1.25], sink: 0.01, c: ['#a6efe6', '#bcd2ff', '#ffe4bd', '#e2c4ff'] })), flowers(scatter(34, 67, inBox, G, (x) => ss(0.75, 1.3, Math.abs(x)), { gap: 0.17, s: [0.45, 0.85] }), { kind: 'star', color: '#c6d4ff', inner: '#fff6d8', glow: 0.55 }), flowers(scatter(26, 68, inBox, G, wall, { gap: 0.3, s: [0.6, 1.0] }), { kind: 'bell', color: '#7fd8ff', inner: '#e6ffff', glow: 0.75 }), plants('young', scatter(26, 69, inBox, G, wall, { gap: 0.3, s: [0.35, 0.65] })), rocks(scatter(16, 70, inBox, G, wall, { gap: 0.5, s: [0.06, 0.16], sink: 0.04 })));
  add(grove([[-3.6, 6.4, 1.1], [3.8, 7.0, 1.2], [-6, 10, 1.3], [6.4, 11, 1.3], [-1.6, 13, 1.2], [2.2, 15, 1.3], [-5.0, -7.5, 1.1], [4.8, -8.2, 1.2], [-2.4, -12, 1.2], [3.0, -13, 1.2], [-7.5, 0, 1.2], [7.5, -1, 1.2]].map(([x, z, s]) => ({ x, z, y: G(x, z) - 0.2, s })), { cards: 56 }), treeLine(F, { r: 24, tall: 11, dark: 0.42, seed: 6, y: -1.5 }), treeLine(F, { r: 34, tall: 18, dark: 0.22, seed: 8, y: -1, soft: 0.2 }));
  const crowd = leafCrowd(), door = starCurtain(F), sky = cracks(F); add(crowd.root, door.root, sky.root);
  const live = { fireflies: flies({ n: 26, box: [-1.6, 0.2, -3, 1.6, 3.2, 2.2], seed: 51, color: '#fff0a0', size: 0.017 }), pollen: flies({ n: 130, box: [-2, 0.1, -3.2, 2, 4.4, 2.6], seed: 52, kind: 'pollen', color: '#fff0cc', size: 0.010, power: 1.5 }), mist: mist([[0, 0.3, 3.6, 4, 0.9], [-1, 0.8, -6, 8, 2.2], [1, 1.2, 8, 9, 2.6], [0, 0.18, -0.8, 4, 0.5]], { k: 0.42, seed: 53 }), shafts: shafts([[0.1, 0, -1.4, 6.5, 0.8], [-0.9, 0, -0.4, 6.5, 0.6], [0.8, 0, 0.4, 6, 0.7], [0.1, 0, 1.2, 6, 0.6]], { k: 0.42, seed: 54 }) };
  const base = place(F, { root, ground: G, live, spots: SPOTS, defaults: { frame: 0, fireflies: 0.8, moths: 0, pollen: 0.8, leaves: 0, wind: 0.6, glow: 1.2 } }), at = base.at;
  // silver 0..1: the silver of Veloria climbs the roots; the leaves lose their light and curl. white, open: the curtain. veil: its strength. glow: light in the leaves. crack 0..1 the silver crack in the sky, seen through the window
  // leafT: the time of the leaves (hold it and they stop). clear, amount, air: see leafCrowd. near: a close picture, without the plants outside
  base.at = (t, { silver = 0, white = 0, open = 0, veil = 1, glow = 0.5, crack = 0.3, crackDir = V(0.02, 0.44, -1), crackWide = 0.32, leafT = t, clear = [], amount = 1, air = 1, near = false, ...o } = {}) => {
    at(t, o); garden.visible = !near; S.uFront.value = lerp(-1, 7.2, silver); S.uGlow.value = glow; S.uFrost.value = silver > 0 ? 0.75 + 0.25 * Math.sin(t * 2.2) : 0; crowd.at(leafT, { clear, amount, air }); door.at(t, { open, white, k: veil }); sky.at(3 + t, { dir: crackDir, spread: crack, width: crackWide, light: 0.9, color: '#a8dcff', roll: 0.35 }); sky.root.visible = crack > 0.01; return base;
  };
  return Object.assign(base, { crowd, door, wood, air: { density: 0.020, height: 3.4, rays: 0.7 } });
}

// ================================================================ THE SCOUTS ==========================================================
// The man in the grey suit of episode 5, as Veloria sends them: taller and thinner than a man, all with the same face. They do not blink, no wind moves
// them, their eyes are silver lamps and the mouth comes half a second after the voice.
//   at(t, { x, y, z, yaw, look, line, eyes: 0..1 light in the eyes, tall, ... every option of people.js })
const COLD_FACE = { cold: 1, MTH_Close: 0.2, wet: 0.4, spark: 1.8 };
export async function scout(F, { tall = 1.10, thin = 0.90, late = 0.5, seed = 0 } = {}) {
  const one = softLips(await person(F, 'dkGrey')), base = one.at.bind(one), glints = [0, 1].map(() => halo('#dcecff', 1.6)), root = one.root; F.scene.add(...glints);
  let seen = root.visible; const dark = () => glints.forEach((g) => { g.visible = false; }); dark(); Object.defineProperty(root, 'visible', { configurable: true, get: () => seen, set: (v) => { seen = v; if (!v) dark(); } }); // the lights in his eyes hide together with him
  one.at = (t, { line = null, eyes = 0.6, tall: h = tall, ...o } = {}) => {
    one.body.size = h; base(t + seed * 0.37, { pose: 'stand', blink: 0, wind: 0, contact: 0.5, face: COLD_FACE, ...o }); if (o.quick) return one; if (line) one.express(t, { blink: 0, face: o.face ?? COLD_FACE, say: { at: line.at + late, secs: line.secs } });
    root.scale.set(h * thin, h, h * thin); root.updateMatrixWorld(true); glints.forEach((g, i) => { const x = i ? 0.0335 : -0.0335; g.put(one.onFace(x, -0.003, one.w.front(x, one.w.eyeC.y) - one.w.eyeC.z + 0.004), 0.030, eyes * 0.55 * (o.alpha ?? 1)); }); return one;
  };
  return one;
}

// ================================================================ SMALL THINGS ========================================================
// the thorn she writes with: tip and the way to its thick end
export function thorn() { const root = group(null), m = new THREE.Mesh(new THREE.ConeGeometry(0.0042, 0.085, 9).translate(0, 0.0425, 0), new THREE.MeshStandardMaterial({ color: '#5a3216', roughness: 0.45 })); m.rotation.x = Math.PI; m.position.y = 0.085; m.castShadow = true; root.add(m); root.visible = false; return { root, at(tip, dir) { root.visible = true; root.position.copy(tip); root.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); return this; } }; }
// one thread from a to b
export function thread() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#e6dfae' })), root = group(null); root.add(m); root.visible = false; return { root, at(a, b) { root.visible = true; const d = b.clone().sub(a), l = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / l)); m.scale.set(1, l, 1); return this; } }; }
// a drop that lies on a leaf
export function dewdrop() { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, 0, HALF), new THREE.MeshStandardMaterial({ color: '#eaf6ff', roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.55, emissive: '#bfe0ff', emissiveIntensity: 0.25 })), s = halo('#ffffff', 1.4), root = group(null); root.add(m, s); root.visible = false; return { root, at(p, n = UP, size = 0.008) { root.visible = true; root.position.copy(p); root.quaternion.setFromUnitVectors(UP, n.clone().normalize()); m.scale.set(size, size * 0.6, size); s.put(V(-size * 0.3, size * 0.55, size * 0.2), size * 1.6, 0.8); return this; } }; }
