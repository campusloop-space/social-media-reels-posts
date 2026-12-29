// Canvas-drawn faces. One texture per expression, cached.
import { canvasTex } from './lib.js';

const S = 512, KEEP = 220, cache = new Map();
// Talking makes many faces: the ones not used for longest are dropped.
const keep = (key, t) => { cache.set(key, t); if (cache.size > KEEP) { const [old, tex] = cache.entries().next().value; cache.delete(old); tex.dispose(); } return t; };
const recall = (key) => { const t = cache.get(key); if (t) { cache.delete(key); cache.set(key, t); } return t; };
const ell = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); };

// Mouth shapes for lip-sync, see mouth.py: [half width, opening up, opening down, teeth, tongue]. `mood` lifts (+) or drops (-) the corners.
const SHAPES = { M: [36, 0, 0, 0, 0], s: [25, 4, 8, 0, 0], a: [33, 10, 24, 1, 1], A: [40, 15, 46, 1, 1], E: [50, 9, 18, 1, 0], O: [21, 19, 25, 0, 0], S: [40, 9, 11, 2, 0] };
function speakingMouth(g, shape, mood) {
  const [w, up, down, teeth, tongue] = SHAPES[shape], x = 256, y = 386, c = y - mood * 13;
  if (!down) { g.beginPath(); g.moveTo(x - w, c); g.quadraticCurveTo(x, y + mood * 13, x + w, c); g.stroke(); return; }
  const path = () => { g.beginPath(); g.moveTo(x - w, c); g.bezierCurveTo(x - w * 0.6, y - up * 1.3, x + w * 0.6, y - up * 1.3, x + w, c); g.bezierCurveTo(x + w * 0.85, y + down * 1.3, x - w * 0.85, y + down * 1.3, x - w, c); g.closePath(); };
  g.save(); path(); g.fill(); g.clip();
  if (tongue) { g.fillStyle = '#c9545c'; ell(g, x, y + down * 0.95, w * 0.62, down * 0.42); g.fill(); }
  if (teeth) { g.fillStyle = '#fffaf2'; g.fillRect(x - w, y - up * 1.3, w * 2, up * 0.95 + 6); }
  if (teeth === 2) { g.fillRect(x - w, y + 3, w * 2, down); }
  g.restore(); g.lineWidth = 7; path(); g.stroke();
}

export function studentFace({ skin, eyes = 1, lookX = 0, lookY = 0, brow = 0, browY = 0, mouth = 'smirk', iris = '#5b3a8c', blush = 0.35, glasses = false, stubble = false, lash = false, bindi = false, tache = false }) {
  const key = 'S' + JSON.stringify([skin, eyes, lookX, lookY, brow, browY, mouth, iris, blush, glasses, stubble, lash, bindi, tache]), known = recall(key);
  if (known) return known;
  const t = canvasTex(S, S, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, S, S);
    const cheek = (x) => { const r = g.createRadialGradient(x, 338, 0, x, 338, 62); r.addColorStop(0, `rgba(235,96,86,${blush})`); r.addColorStop(1, 'rgba(235,96,86,0)'); g.fillStyle = r; g.fillRect(x - 70, 268, 140, 140); };
    cheek(104); cheek(408);
    if (stubble) { g.fillStyle = 'rgba(30,20,30,.13)'; ell(g, 256, 440, 170, 76); g.fill(); }
    for (const s of [-1, 1]) {
      const x = 256 + s * 98, y = 262, w = 46, h = 58 * eyes;
      g.save(); ell(g, x, y, w, Math.max(h, 5)); g.fillStyle = '#fffaf4'; g.fill(); g.clip();
      const ix = x + lookX * 18, iy = y + lookY * 16 + (1 - eyes) * 6;
      const r = g.createRadialGradient(ix, iy + 10, 4, ix, iy, 38); r.addColorStop(0, iris); r.addColorStop(1, '#1c1026');
      ell(g, ix, iy, 32, 42); g.fillStyle = r; g.fill();
      ell(g, ix, iy, 15, 20); g.fillStyle = '#0c0712'; g.fill();
      ell(g, ix - 11, iy - 15, 10, 12); g.fillStyle = '#fff'; g.fill(); ell(g, ix + 12, iy + 13, 5, 6); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
      g.restore();
      // upper lid
      g.lineCap = 'round'; g.strokeStyle = '#1a0f1c'; g.lineWidth = lash ? 13 : 10; g.beginPath(); g.ellipse(x, y, w + 1, Math.max(h, 5) + 1, 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
      if (lash) { g.lineWidth = 8; g.beginPath(); g.moveTo(x + s * 42, y - h * 0.45); g.lineTo(x + s * 62, y - h * 0.8); g.stroke(); }
      // brow
      g.lineWidth = 17; g.strokeStyle = '#20131c'; g.beginPath(); const by = y - 84 - browY * 24; g.moveTo(x - s * 40, by + brow * 24); g.quadraticCurveTo(x, by - 12, x + s * 46, by - brow * 8 + 8); g.stroke();
    }
    g.fillStyle = 'rgba(90,40,30,.28)'; ell(g, 256, 326, 15, 9); g.fill();
    g.strokeStyle = '#4a1c22'; g.fillStyle = '#4a1c22'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath();
    if (mouth[0] === 'v') speakingMouth(g, mouth[1], +mouth.slice(2));
    else if (mouth === 'smirk') { g.moveTo(222, 392); g.quadraticCurveTo(268, 402, 306, 376); g.stroke(); }
    else if (mouth === 'flat') { g.moveTo(224, 390); g.lineTo(290, 390); g.stroke(); }
    else if (mouth === 'sip') { ell(g, 256, 388, 15, 11); g.fill(); }
    else if (mouth === 'talk') { ell(g, 258, 390, 32, 19); g.fill(); g.fillStyle = '#c9545c'; ell(g, 258, 400, 19, 8); g.fill(); }
    else if (mouth === 'grin') { g.moveTo(196, 370); g.quadraticCurveTo(256, 452, 318, 370); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(212, 373, 90, 13); }
    else if (mouth === 'scream') { ell(g, 256, 404, 42, 50); g.fill(); g.fillStyle = '#c9545c'; ell(g, 256, 430, 26, 20); g.fill(); }
    else if (mouth === 'worry') { g.moveTo(212, 402); g.bezierCurveTo(232, 376, 250, 414, 272, 388); g.quadraticCurveTo(290, 376, 304, 400); g.stroke(); }
    if (tache) { g.fillStyle = '#4a444c'; g.beginPath(); g.moveTo(256, 346); g.bezierCurveTo(300, 336, 336, 352, 344, 374); g.bezierCurveTo(312, 368, 286, 372, 256, 364); g.bezierCurveTo(226, 372, 200, 368, 168, 374); g.bezierCurveTo(176, 352, 212, 336, 256, 346); g.fill(); }
    if (bindi) { g.fillStyle = '#b3122e'; ell(g, 256, 150, 13, 14); g.fill(); }
    if (glasses) {
      g.strokeStyle = '#15101c'; g.lineWidth = 13; for (const s of [-1, 1]) { ell(g, 256 + s * 98, 262, 74, 72); g.fillStyle = 'rgba(190,215,255,.10)'; g.fill(); g.stroke(); }
      g.beginPath(); g.moveTo(230, 254); g.quadraticCurveTo(256, 240, 282, 254); g.stroke(); g.beginPath(); g.moveTo(84, 256); g.lineTo(8, 246); g.moveTo(428, 256); g.lineTo(504, 246); g.stroke();
    }
  });
  return keep(key, t);
}

// Giant invigilator: glowing eyes behind square spectacles. Returned texture is used as an emissive map.
export function giantFace(mood = 'stern') {
  const key = 'G' + mood; if (cache.has(key)) return cache.get(key);
  const t = canvasTex(S, S, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.lineCap = 'round'; g.lineJoin = 'round';
    const amber = '#ffb52e', hot = '#fff3b0', red = '#ff5a2a';
    for (const s of [-1, 1]) {
      const x = 256 + s * 112, y = 218;
      g.save(); g.shadowColor = amber; g.shadowBlur = 26; g.fillStyle = hot;
      if (mood === 'stern' || mood === 'speak') { g.beginPath(); g.moveTo(x - s * 76, y + 20); g.lineTo(x + s * 80, y - 34); g.quadraticCurveTo(x + s * 60, y + 46, x - s * 20, y + 44); g.closePath(); g.fill(); }
      else { ell(g, x, y, 66, mood === 'plead' ? 74 : 70); g.fill(); g.shadowBlur = 0; g.fillStyle = '#4a1a08'; const pr = mood === 'plead' ? 42 : 15; ell(g, x, y + (mood === 'plead' ? 8 : 0), pr, pr); g.fill(); if (mood === 'plead') { g.fillStyle = '#fff'; ell(g, x - 16, y - 12, 15, 17); g.fill(); ell(g, x + 16, y + 24, 7, 7); g.fill(); } }
      g.restore();
      g.strokeStyle = '#a86cff'; g.lineWidth = 9; g.shadowColor = '#a86cff'; g.shadowBlur = 14; g.beginPath(); g.roundRect(x - 98, y - 88, 196, 172, 30); g.stroke(); g.shadowBlur = 0;
      g.strokeStyle = red; g.lineWidth = 20; g.beginPath();
      if (mood === 'stern' || mood === 'speak') { g.moveTo(x - s * 88, y - 70); g.lineTo(x + s * 92, y - 132); } else { g.moveTo(x - s * 74, y - 144); g.lineTo(x + s * 86, y - 106); }
      g.stroke();
    }
    g.strokeStyle = '#a86cff'; g.lineWidth = 9; g.beginPath(); g.moveTo(240, 208); g.lineTo(272, 208); g.stroke();
    g.strokeStyle = red; g.fillStyle = red; g.lineWidth = 13; g.shadowColor = red; g.shadowBlur = 16; g.beginPath();
    if (mood === 'stern') { g.moveTo(166, 446); g.quadraticCurveTo(256, 402, 346, 446); g.stroke(); }
    else if (mood === 'speak') { g.moveTo(160, 440); g.quadraticCurveTo(256, 376, 352, 440); g.quadraticCurveTo(256, 486, 160, 440); g.stroke(); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; }
    else if (mood === 'shock') { ell(g, 256, 436, 60, 46); g.stroke(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; }
    else { g.moveTo(186, 452); g.bezierCurveTo(214, 408, 242, 462, 268, 430); g.quadraticCurveTo(300, 404, 326, 450); g.stroke(); }
  });
  cache.set(key, t); return t;
}

export const label = (text, color = '#ffd9a0', size = 120, w = 512, h = 192, font = '900 {s}px "Baloo 2"') => canvasTex(w, h, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); let s = size; g.font = font.replace('{s}', s); while (g.measureText(text).width > w * 0.9) { s -= 4; g.font = font.replace('{s}', s); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 6); g.shadowBlur = 0; g.fillText(text, w / 2, h / 2 + 6);
});
