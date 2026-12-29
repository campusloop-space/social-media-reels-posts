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

// Story captions: one to three words at a time, popping in on the voice.
export function drawWords(g, W, H, t, s) {
  const c = s.words.find((q) => t >= q.at && t < q.until); if (!c) return; const S = W / 1080, k = outBack(clamp((t - c.at) / 0.11)), text = s.font === 'Cinzel' ? c.text.toUpperCase() : c.text; let px = (c.star ? 108 : 88) * S; const font = () => `${s.font === 'Cinzel' ? 900 : 800} ${px}px "${s.font}"`; g.font = font(); while (g.measureText(text).width > W * 0.86) { px *= 0.94; g.font = font(); }
  g.save(); g.translate(W / 2, H * 0.695); const z = 0.8 + 0.2 * k; g.scale(z, z); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = 'rgba(8,2,24,.75)'; g.shadowBlur = 20 * S; g.shadowOffsetY = 5 * S; g.strokeStyle = '#120626'; g.lineWidth = 17 * S; g.strokeText(text, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = c.star ? '#ffd84a' : '#ffffff'; g.fillText(text, 0, 0); g.restore();
}
const rows = (g, text, w) => text.split('/').flatMap((p) => { const out = ['']; for (const q of p.trim().split(' ')) { const n = out.at(-1) ? out.at(-1) + ' ' + q : q; if (g.measureText(n).width > w && out.at(-1)) out.push(q); else out[out.length - 1] = n; } return out; });
// The premise in a white label for the first seconds, so the reel works with the sound off.
export function drawHook(g, W, H, t, s) {
  if (!s.hook || t > s.hookFor) return; const S = W / 1080, a = clamp((s.hookFor - t) / 0.15), z = 0.9 + 0.1 * outBack(clamp(t / 0.18 + 0.4)); g.save(); g.globalAlpha = a; g.translate(W / 2, H * 0.215); g.scale(z, z); g.font = `800 ${58 * S}px "Baloo 2"`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = rows(g, s.hook.replace(/\*/g, ''), W * 0.74), lh = 80 * S;
  L.forEach((q, i) => { const w = g.measureText(q).width + 48 * S, y = (i - (L.length - 1) / 2) * lh; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-w / 2, y - lh / 2, w, lh, 18 * S); g.fill(); }); g.fillStyle = '#1a0b33'; L.forEach((q, i) => g.fillText(q, 0, (i - (L.length - 1) / 2) * lh + 5 * S)); g.restore();
}
export function drawCover(g, W, H, s) { // big title inside the 3:4 grid crop
  const S = W / 1080, f = g.createLinearGradient(0, H * 0.42, 0, H * 0.86); f.addColorStop(0, 'rgba(10,3,30,0)'); f.addColorStop(1, 'rgba(10,3,30,.86)'); g.fillStyle = f; g.fillRect(0, H * 0.42, W, H * 0.58); let px = 128 * S; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let L; const T = (s.hook || s.title).toUpperCase(); do { g.font = `800 ${px}px "Baloo 2"`; L = rows(g, T.replace(/\*/g, ''), W * 0.86); px *= 0.95; } while (L.length > 4 || Math.max(...L.map((q) => g.measureText(q).width)) > W * 0.88); const lh = px * 1.12; g.strokeStyle = '#120626'; g.lineWidth = 20 * S; L.forEach((q, i) => { const y = H * 0.69 + (i - (L.length - 1) / 2) * lh; g.shadowColor = 'rgba(124,58,237,.9)'; g.shadowBlur = 34 * S; g.strokeText(q, W / 2, y); g.shadowColor = 'transparent'; g.fillStyle = i === L.length - 1 ? '#ffd84a' : '#fff'; g.fillText(q, W / 2, y); }); g.textAlign = 'left';
}
