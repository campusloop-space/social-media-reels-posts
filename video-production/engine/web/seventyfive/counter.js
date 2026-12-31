// The two percentages on the screen: MEHER left, KABIR right, in the upper corners (free of captions, watermark and the buttons of the apps).
// Digits roll like the wheels of a taxi meter. Under 75 they are red, from 75 on green with the red line of the register under the name.
//   K.counter = [{line: 'n1', meher: 52, kabir: 49}, {line: 'n9', meher: 52.5, kabir: 49.5, plus: 0.6, secs: 1.4}]   from script.counter or from the scene
//   one picture can change it: return {counter: {k: 0..1 shown, only: 'kabir', blink: 'kabir', flicker: 0..1, y: 0.16, big: 1, meher: 61.0, extra: {name: 'ROHAN', value: 100, color: '#7dffa0', k: 1}}}
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from '/lib.js';

const RED = '#ff5a4d', GREEN = '#7dffa0', mod = (a, n) => ((a % n) + n) % n;
// A plate with a name and rolling digits. (x, y): the middle; s: scale; v: the value
function plate(g, x, y, s, name, v, { alpha = 1, color = v < 74.95 ? RED : GREEN, dim = 0, line = v >= 74.95 } = {}) {
  if (alpha <= 0.01) return; const w = 236, h = 118, dw = 38, val = clamp(v, 0, 100), tenths = val * 10, deep = val >= 99.95; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(s, s);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.fillStyle = 'rgba(24,8,20,.80)'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 20); g.fill(); g.shadowBlur = 0; g.fillStyle = color; g.globalAlpha = alpha * (1 - dim * 0.75); g.beginPath(); g.roundRect(-w / 2, -h / 2 + 16, 7, h - 32, 4); g.fill();
  g.font = '800 27px "Baloo 2"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,244,230,.92)'; g.fillText(name, -w / 2 + 24, -h / 2 + 28); if (line) { g.strokeStyle = '#ff3b3b'; g.lineWidth = 5; g.lineCap = 'round'; const n = g.measureText(name).width; g.beginPath(); g.moveTo(-w / 2 + 22, -h / 2 + 45); g.quadraticCurveTo(-w / 2 + 22 + n * 0.5, -h / 2 + 41, -w / 2 + 28 + n, -h / 2 + 44); g.stroke(); }
  const y0 = 24, H = 62; g.beginPath(); g.rect(-w / 2 + 12, y0 - H / 2, w - 20, H); g.clip(); g.font = '800 66px "Baloo 2"'; g.textAlign = 'center'; g.fillStyle = color; if (dim < 0.5) { g.shadowColor = color; g.shadowBlur = 16; }
  // a wheel turns when the one to its right goes over from 9 to 0
  const wheel = (i) => { const p = tenths / 10 ** i, f = Math.floor(p + 1e-6), carry = i === 0 ? p - f : clamp((mod(tenths, 10 ** i) - (10 ** i - 1)), 0, 1); return f + (i === 0 ? carry : carry); }, cx = [-w / 2 + 46, -w / 2 + 46 + dw, -w / 2 + 46 + dw * 2 + 13], put = (i, x) => { const q = wheel(i), f = Math.floor(q + 1e-6), k = smooth(q - f); g.fillText(String(mod(f, 10)), x, y0 + 5 - k * H); if (k > 0.002) g.fillText(String(mod(f + 1, 10)), x, y0 + 5 + (1 - k) * H); };
  if (deep) { g.fillText('100', -w / 2 + 76, y0 + 5); g.font = '800 40px "Baloo 2"'; g.fillText('%', w / 2 - 34, y0 + 11); } else { put(2, cx[0]); put(1, cx[1]); g.fillText('.', cx[1] + dw * 0.5 + 6, y0 + 4); put(0, cx[2]); g.font = '800 40px "Baloo 2"'; g.fillText('%', w / 2 - 34, y0 + 11); } g.restore();
}

export class Counter {
  constructor(ctx, lineAt) {
    const { W, H, renderer } = ctx; this.renderer = renderer; this.lineAt = lineAt; this.W = W; this.H = H; const c = this.canvas = document.createElement('canvas'); c.width = W; c.height = Math.round(H * 0.5); this.g = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; this.tex.premultiplyAlpha = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); q.frustumCulled = false; this.scene.add(q); this.keys = [];
  }
  // The value of one person at the time t: rolls after its line has begun
  value(who, t) { let v = null; for (const k of this.keys) { if (k[who] === undefined) continue; const a = k.at ?? this.lineAt(k.line) + (k.plus ?? 0.35), n = smooth((t - a) / (k.secs ?? 1.1)); v = v === null ? k[who] : lerp(v, k[who], n); } return v; }
  draw(t, o = {}) {
    const { g, W } = this, S = W / 1080 * (o.big || 1), y = this.H * (o.y ?? 0.186), k = o.k ?? 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, this.canvas.height); if (k <= 0.01) return false;
    for (const [who, x] of [['meher', 172], ['kabir', 908]]) { if (o.only && o.only !== who) continue; let v = o[who] ?? this.value(who, t); if (v === null) continue; const bl = o.blink === who ? 0.5 + 0.5 * Math.cos(t * 13) : 0, fl = o.flicker ? noise(t * 26, who.length) : 0; if (o.flicker && fl < o.flicker * 1.6 - 0.8) v = 0; const pop = o.blink === who ? 1 + 0.06 * Math.sin(t * 13) ** 2 : 1, X = o.at?.[who]?.[0] ?? x; plate(g, X * W / 1080, o.at?.[who] ? o.at[who][1] * this.H : y, S * pop, who.toUpperCase(), v, { alpha: k * (1 - bl * 0.55), dim: bl, ...(o.line?.[who] !== undefined ? { line: o.line[who] } : {}) }); }
    const e = o.extra; if (e && e.k !== 0) plate(g, (e.x ?? 540) * W / 1080, (e.y ?? 0.255) * this.H, S * (0.8 + 0.2 * smooth(e.k ?? 1)), e.name, e.value, { alpha: k * clamp((e.k ?? 1) * 2), color: e.color || GREEN, line: e.line ?? true }); return true;
  }
  render(t, o) { if (o === false || !this.draw(t, o || {})) return; this.tex.needsUpdate = true; const r = this.renderer, auto = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.render(this.scene, this.cam); r.autoClear = auto; }
}
