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
// Small white captions for told stories; a starred word is golden.
export function drawPlain(g, W, H, t, lines) {
  const c = lines.find((q) => t >= q.at && t < q.until); if (!c) return; const S = W / 1080, words = parse(c.text); let open = false; const gap = 15 * S;
  g.save(); g.font = `800 ${58 * S}px "Baloo 2"`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const rows = [[]]; let x = 0;
  for (const p of words) { p.width = g.measureText(p.w).width; if (x + p.width > W * 0.82 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(p); x += p.width + gap; }
  const raw = c.text.split(/\s+/); words.forEach((p, i) => { const n = (raw[i].match(/\*/g) || []).length; p.gold = open || n > 0; if (n % 2) open = !open; });
  const z = 0.94 + 0.06 * clamp((t - c.at) / 0.1); g.translate(W / 2, H * (c.y ?? 0.715)); g.scale(z, z); g.shadowColor = 'rgba(0,0,0,.65)';
  rows.forEach((row, r) => { let cx = -(row.reduce((s, p) => s + p.width, 0) + gap * (row.length - 1)) / 2; const y = r * 66 * S; for (const p of row) { g.shadowBlur = 14 * S; g.strokeStyle = 'rgba(12,6,20,.95)'; g.lineWidth = 10 * S; g.strokeText(p.w, cx, y); g.shadowBlur = 0; g.fillStyle = p.gold ? '#ffd76a' : '#ffffff'; g.fillText(p.w, cx, y); cx += p.width + gap; } });
  g.restore();
}
// The account name sits small and faint in the lower left: under the captions, above Instagram's own text, never over a face.
export function drawMark(g, W, H, logo, handle, alpha = 0.46) { const S = W / 1080, x = 46 * S, y = H * 0.792; g.save(); g.globalAlpha = alpha; g.font = `800 ${23 * S}px "Baloo 2"`; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 7 * S; g.drawImage(logo, 280, 250, 460, 470, x, y - 16 * S, 29 * S, 30 * S); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(handle, x + 38 * S, y + 1 * S); g.restore(); }

// Conversations: every speaker has a caption colour, and a name above the caption when the header gives one.
const VOICE = { me: '#d9c2ff', pal: '#ffe0a3', her: '#ffc2d6', her2: '#a9f0e4', topper: '#b9dcff', senior: '#b6f2cf', fresher: '#fff4dc', gamer: '#c3ccff', prof: '#f0e3c6', guard: '#e6d9a0', cook: '#ffd9c2', mom: '#ffc4b8', papa: '#cfe8d6', proxy: '#c9f5ea', dev: '#a9e4ff' };
const voiceColour = (who) => VOICE[who] || VOICE[who.replace(/\d+$/, '')]; // dev2 speaks in the colour of dev
function drawName(g, x, y, S, name, color) {
  g.save(); g.font = `800 ${38 * S}px "Baloo 2"`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(name).width + 40 * S, h = 52 * S; g.fillStyle = 'rgba(18,6,38,.82)'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 14 * S); g.fill(); g.fillStyle = color; g.fillText(name, x, y + 3 * S); g.restore();
}
// Lower third: "NAME/what they are".
export function drawTag(g, W, H, t, s) {
  const c = s.shots.find((q) => q.tag && t >= q.at + 0.15 && t < q.end); if (!c) return; const S = W / 1080, k = clamp((t - c.at - 0.15) / 0.28), a = clamp((c.end - t) / 0.12), [name, sub] = c.tag.split('/'), e = 1 - (1 - k) ** 3, x = 70 * S, y = H * 0.19;
  g.save(); g.globalAlpha = a; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `800 ${64 * S}px "Baloo 2"`; const w1 = g.measureText(name).width + 56 * S; g.font = `800 ${40 * S}px "Baloo 2"`; const w2 = g.measureText(sub || '').width + 48 * S;
  g.fillStyle = '#7C3AED'; g.beginPath(); g.roundRect(x, y - 44 * S, w1 * e, 88 * S, [16 * S, 16 * S, 16 * S, sub ? 0 : 16 * S]); g.fill(); if (sub) { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x, y + 44 * S, w2 * clamp(k * 1.6 - 0.6), 60 * S, [0, 0, 14 * S, 14 * S]); g.fill(); }
  g.globalAlpha = a * clamp(k * 2.4 - 1.2); g.fillStyle = '#fff'; g.font = `800 ${64 * S}px "Baloo 2"`; g.fillText(name, x + 28 * S, y + 6 * S); if (sub) { g.fillStyle = '#25143f'; g.font = `800 ${40 * S}px "Baloo 2"`; g.fillText(sub, x + 24 * S, y + 77 * S); } g.restore();
}
// A camera's viewfinder: corner marks, a red dot and the time.
export function drawRec(g, W, H, t) {
  const S = W / 1080, x0 = 54 * S, y0 = H * 0.125, x1 = W - x0, y1 = H * 0.8, q = 60 * S; g.save(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 5 * S; g.lineCap = 'round';
  for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * q, y); g.lineTo(x, y); g.lineTo(x, y + dy * q); g.stroke(); }
  g.font = `800 ${36 * S}px "Baloo 2"`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8 * S; const f = Math.floor(t * 30); g.textAlign = 'right'; g.fillText(`00:${String(Math.floor(t)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`, x1 - 24 * S, y0 + 40 * S); g.textAlign = 'left'; g.fillText('REC', x0 + 62 * S, y0 + 40 * S); if (t % 1 < 0.6) { g.fillStyle = '#ff3b4a'; g.beginPath(); g.arc(x0 + 38 * S, y0 + 37 * S, 13 * S, 0, 7); g.fill(); } g.restore();
}

// Story captions: one to three words at a time, popping in on the voice.
export function drawWords(g, W, H, t, s) {
  const c = s.words.find((q) => t >= q.at && t < q.until); if (!c) return; const S = W / 1080, k = outBack(clamp((t - c.at) / 0.11)), text = s.font === 'Cinzel' ? c.text.toUpperCase() : c.text; let px = (c.star ? 108 : 88) * S; const font = () => `${s.font === 'Cinzel' ? 900 : 800} ${px}px "${s.font}"`; g.font = font(); while (g.measureText(text).width > W * 0.86) { px *= 0.94; g.font = font(); }
  g.save(); g.translate(W / 2, H * 0.695); const z = 0.8 + 0.2 * k; g.scale(z, z); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = 'rgba(8,2,24,.75)'; g.shadowBlur = 20 * S; g.shadowOffsetY = 5 * S; g.strokeStyle = '#120626'; g.lineWidth = 17 * S; g.strokeText(text, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = c.star ? '#ffd84a' : s.talk ? voiceColour(c.who) || '#ffffff' : '#ffffff'; g.fillText(text, 0, 0); g.restore();
  if (s.names?.[c.who]) drawName(g, W / 2, H * 0.695 - 92 * S, S, s.names[c.who], voiceColour(c.who) || '#ffffff');
}
const rows = (g, text, w) => text.split('/').flatMap((p) => { const out = ['']; for (const q of p.trim().split(' ')) { const n = out.at(-1) ? out.at(-1) + ' ' + q : q; if (g.measureText(n).width > w && out.at(-1)) out.push(q); else out[out.length - 1] = n; } return out; });
// The premise in a white label for the first seconds, so the reel works with the sound off.
export function drawHook(g, W, H, t, s) {
  if (!s.hook || t > s.hookFor) return; const S = W / 1080, a = clamp((s.hookFor - t) / 0.15), z = 0.9 + 0.1 * outBack(clamp(t / 0.18 + 0.4)); g.save(); g.globalAlpha = a; g.translate(W / 2, H * 0.215); g.scale(z, z); g.font = `800 ${58 * S}px "Baloo 2"`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = rows(g, s.hook.replace(/\*/g, ''), W * 0.74), lh = 80 * S;
  L.forEach((q, i) => { const w = g.measureText(q).width + 48 * S, y = (i - (L.length - 1) / 2) * lh; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-w / 2, y - lh / 2, w, lh, 18 * S); g.fill(); }); g.fillStyle = '#1a0b33'; L.forEach((q, i) => g.fillText(q, 0, (i - (L.length - 1) / 2) * lh + 5 * S)); g.restore();
}
// Web series: a small badge with the season and episode, and an end card that names the next one.
export function drawBadge(g, W, H, s, k = 1, y = 0.131) {
  const S = W / 1080 * k; g.save(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `800 ${32 * S}px "Baloo 2"`; const a = s.series, b = s.episode, wa = g.measureText(a).width + 34 * S, wb = g.measureText(b).width + 34 * S, h = 48 * S, x = W / 2 - (wa + wb) / 2, Y = H * y;
  g.fillStyle = 'rgba(18,6,38,.78)'; g.beginPath(); g.roundRect(x, Y - h / 2, wa, h, [12 * S, 0, 0, 12 * S]); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.roundRect(x + wa, Y - h / 2, wb, h, [0, 12 * S, 12 * S, 0]); g.fill(); g.fillStyle = '#fff'; g.fillText(a, x + 17 * S, Y + 3 * S); g.fillStyle = '#1a0b33'; g.fillText(b, x + wa + 17 * S, Y + 3 * S); g.restore();
}
export function drawEnd(g, W, H, t, s) {
  const lt = t - s.endAt; if (!s.endAt || lt < 0) return; const S = W / 1080, k = clamp(lt / 0.22), e = outBack(k), [head, sub] = s.next.split('/').map((q) => q.trim()); g.save();
  g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(128,128,128,${0.85 * k})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(12,4,30,${0.5 * k})`; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.globalAlpha = k; g.translate(W / 2, H * 0.46); g.scale(0.85 + 0.15 * e, 0.85 + 0.15 * e);
  g.strokeStyle = '#120626'; g.lineWidth = 20 * S; let px = 118 * S; const f = () => { g.font = `800 ${px}px "Baloo 2"`; }; f(); while (g.measureText(head).width > W * 0.86) { px *= 0.95; f(); } g.strokeText(head, 0, 0); g.fillStyle = '#ffd84a'; g.fillText(head, 0, 0);
  g.font = `800 ${54 * S}px "Baloo 2"`; const w = g.measureText(sub).width + 60 * S; g.globalAlpha = clamp((lt - 0.2) / 0.2); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2, 84 * S, w, 88 * S, 20 * S); g.fill(); g.fillStyle = '#1a0b33'; g.fillText(sub, 0, 132 * S); g.fillStyle = '#fff'; g.font = `800 ${46 * S}px "Baloo 2"`; g.fillText('Follow @campusloop.space', 0, 232 * S); g.restore();
}
export function drawCover(g, W, H, s) { // big title inside the 3:4 grid crop
  const S = W / 1080, f = g.createLinearGradient(0, H * 0.42, 0, H * 0.86); f.addColorStop(0, 'rgba(10,3,30,0)'); f.addColorStop(1, 'rgba(10,3,30,.86)'); g.fillStyle = f; g.fillRect(0, H * 0.42, W, H * 0.58); let px = 128 * S; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let L; const T = (s.hook || s.title).toUpperCase(); do { g.font = `800 ${px}px "Baloo 2"`; L = rows(g, T.replace(/\*/g, ''), W * 0.86); px *= 0.95; } while (L.length > 4 || Math.max(...L.map((q) => g.measureText(q).width)) > W * 0.88); const lh = px * 1.12; g.strokeStyle = '#120626'; g.lineWidth = 20 * S; L.forEach((q, i) => { const y = H * 0.69 + (i - (L.length - 1) / 2) * lh; g.shadowColor = 'rgba(124,58,237,.9)'; g.shadowBlur = 34 * S; g.strokeText(q, W / 2, y); g.shadowColor = 'transparent'; g.fillStyle = i === L.length - 1 ? '#ffd84a' : '#fff'; g.fillText(q, W / 2, y); }); g.textAlign = 'left';
}
