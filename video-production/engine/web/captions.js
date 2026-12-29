// Word-timed captions and the small brand mark, drawn over the 3D frame.
import { clamp, outBack } from './lib.js';
const parse = (s) => s.split(/\s+/).map((w) => { const m = w.match(/^\*(.+?)\*?$/) || w.match(/^(.+?)\*$/); return { w: w.replace(/\*/g, ''), star: w.includes('*'), m }; });
export function drawCaptions(g, W, H, t, lines) {
  for (const c of lines) {
    if (t < c.at || t >= c.until) continue; const k = clamp((t - c.at) / 0.16), S = W / 1080 * (c.size || 1), words = parse(c.text); let inStar = false; for (const p of words) p.star = p.star;
    const px = (p) => (p.star ? 104 : 66) * S, font = (p) => `900 ${px(p)}px "Cinzel"`; const gap = 20 * S; const rows = [[]]; let x = 0;
    for (const p of words) { g.font = font(p); p.width = g.measureText(p.w).width; if (x + p.width > W * 0.84 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(p); x += p.width + gap; }
    g.save(); g.translate(W / 2, H * (c.y ?? 0.7)); const z = 0.86 + 0.14 * outBack(k); g.scale(z, z); g.globalAlpha = clamp(k * 2.2) * clamp((c.until - t) / 0.08); g.textBaseline = 'alphabetic'; let y = 0;
    for (const row of rows) { const w = row.reduce((s, p) => s + p.width, 0) + gap * (row.length - 1), h = Math.max(...row.map(px)); y += h * 0.98; let cx = -w / 2;
      for (const p of row) { g.font = font(p); const s = px(p); g.lineJoin = 'round'; g.shadowColor = p.star ? 'rgba(125,60,255,.95)' : 'rgba(10,4,30,.9)'; g.shadowBlur = 26 * S; g.strokeStyle = 'rgba(14,5,38,.92)'; g.lineWidth = 11 * S; g.strokeText(p.w, cx, y); g.shadowBlur = 0; const f = g.createLinearGradient(0, y - s * 0.75, 0, y); if (p.star) { f.addColorStop(0, '#ffffff'); f.addColorStop(0.45, '#e3ccff'); f.addColorStop(1, '#a873ff'); } else { f.addColorStop(0, '#ffffff'); f.addColorStop(1, '#d5d3f2'); } g.fillStyle = f; g.fillText(p.w, cx, y); cx += p.width + gap; } }
    g.restore();
  }
}
export function drawMark(g, W, H, logo, handle, alpha = 0.62) { const S = W / 1080; g.save(); g.globalAlpha = alpha; g.font = `800 ${27 * S}px "Baloo 2"`; const w = g.measureText(handle).width, x = W / 2 - (w + 44 * S) / 2, y = H * 0.093; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 8 * S; g.drawImage(logo, 280, 250, 460, 470, x, y - 19 * S, 34 * S, 35 * S); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(handle, x + 44 * S, y + 1 * S); g.restore(); }
