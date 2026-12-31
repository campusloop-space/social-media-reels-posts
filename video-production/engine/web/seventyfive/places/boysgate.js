// The gate of the boys' hostel: the building of gate.js with its own name, its own notice and a bench. Everything of gate.js counts here too (moods, clock, gate: 0..1, spots).
//   const b = boysGate(K); b.at(t, {mood: 'night', clock: '1:00:00', gate: 0..1}); b.spots.bench: {x, y: height of the seat, z, long} runs along x in front of the gate; b.lie(p, t, {side, k, ...}) puts a person on it, k: 0 stands in front of it, 1 sleeps on his or her back
import * as THREE from 'three';
import { lerp, smooth } from '/lib.js';
import { Paint, V, INK, board, put, words, poster } from './common.js';
import { gate } from './gate.js';

export const BENCH = { x: 0.35, y: 0.44, z: 2.35, long: 2.35 };
export function boysGate(F) {
  const g = gate(F), P = new Paint(), B = BENCH;
  const sign = board(2.44, 0.46, (q, w, h) => { q.fillStyle = '#7a2b22'; q.fillRect(0, 0, w, h); q.strokeStyle = '#ffd84a'; q.lineWidth = 6; q.strokeRect(8, 8, w - 16, h - 16); words(q, w, h, [['BOYS HOSTEL', 0.66, '#fff6d8']]); }, { px: 768 }); put(sign, 0, 2.93, 0.074); g.root.add(sign);
  g.root.add(put(poster(0.78, 1.00, '#fff6dc', [['IN BY', 0.20, '#26436e'], ['10 PM', 0.30, '#b3262b'], ['OR SLEEP OUT', 0.12, '#3a3140']], { frame: '#b3262b', seed: 12 }), -1.62, 1.72, 0.243));
  for (let i = 0; i < 4; i++) P.box(B.long, 0.030, 0.098, B.x, B.y - 0.015, B.z - 0.165 + i * 0.110, ['#b9763a', '#a8672f', '#b9763a', '#a05f2b'][i], { grain: 1, r: 0.008 }); for (const s of [-1, 1]) { P.box(0.05, B.y - 0.03, 0.05, B.x + s * (B.long / 2 - 0.16), (B.y - 0.03) / 2, B.z - 0.15, INK.iron, { grain: 5 }); P.box(0.05, B.y - 0.03, 0.05, B.x + s * (B.long / 2 - 0.16), (B.y - 0.03) / 2, B.z + 0.15, INK.iron, { grain: 5 }); P.box(0.05, 0.04, 0.40, B.x + s * (B.long / 2 - 0.16), B.y - 0.05, B.z, INK.iron, { grain: 5 }); }
  // boys lived here: a bat, a ball, one lonely slipper, a bucket
  P.box(0.10, 0.62, 0.035, -1.30, 0.40, 0.42, '#d9b071', { rz: 0.16, rx: -0.18, grain: 2, r: 0.012 }); P.cyl(0.016, 0.016, 0.30, -1.375, 0.84, 0.34, '#2b2b33', { rz: 0.16, rx: -0.18 }); P.ball(0.045, -1.02, 0.045, 0.62, '#e8584a', { n: 12 }); P.box(0.11, 0.03, 0.27, 1.95, 0.02, 2.65, '#19a37b', { ry: 0.8, r: 0.012 }); P.cyl(0.12, 0.155, 0.25, 1.28, 0.125, 0.45, '#3f7fc1', { n: 18 });
  const m = P.mesh(); g.root.add(m); g.spots.bench = B; g.spots.cams.bench = { from: [-0.55, 1.15, 4.35], look: [-0.30, 1.02, 2.3], fov: 48 };
  // on the back along the bench. side 1: the head at the left end (-x), the feet to +x; -1: the other way round
  g.lie = (p, t, { side = 1, k = 1, x = B.x + side * 0.30, front = 0.45, pose = 'stand', headY = 0, add = {}, ...o } = {}) => { const q = smooth(k), down = B.y + 0.155 * p.size - 0.90 * p.size; return p.at(t, { x, z: lerp(B.z + front, B.z, smooth(k * 1.6)), y: lerp(0, down, q) + 0.10 * Math.sin(q * Math.PI), yaw: side * Math.PI / 2, pose, add: { pitch: -1.52 * q, headY: headY * q, headX: 0.10 * q, ...add }, shadow: k < 0.2, idle: 0.4, ...o }); };
  return g;
}
