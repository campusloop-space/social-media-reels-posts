// The stage of "Seventy-Five": the film engine of cine/film.js with our people, our counter and the right owner of every line. README.md is the contract.
//   const K = await series(ctx, {hour: 9}); const kabir = cast(K, 'kabir'); K.shot(K.T('n1'), K.T('k1'), (t, k, age) => {...}); return K.done();
import * as THREE from 'three';
import { film } from '/cine/film.js';
import { clamp, inv } from '/lib.js';
import { Counter } from './counter.js';

// Length of a text when it is spoken, in letters: a full stop inside it lasts as long as seven letters, a comma as long as four (measured on the voices of episode 1)
const spoken = (s) => s.length + 7 * (s.match(/[.?!…](?=\s)/g) || []).length + 4 * (s.match(/[,;:](?=\s)/g) || []).length;
export async function series(ctx, { hour = 9, counter = true, measure = false } = {}) {
  const K = await film(ctx, { hour }), { script } = ctx, L = script.lines, byId = Object.fromEntries(L.map((l) => [l.id, l])), need = (id) => { if (!byId[id]) throw new Error(`no line "${id}" in the script`); return byId[id]; };
  K.line = need; K.T = (id) => Math.max(0, need(id).at - 0.10); K.after = (id, plus = 0) => need(id).at + need(id).secs + plus; K.part = (id, k) => need(id).at + need(id).secs * k; K.word = (id, w) => { const l = need(id), s = l.text.replace(/\*/g, '').toLowerCase(), i = s.indexOf(String(w).toLowerCase()); if (i < 0) throw new Error(`"${w}" is not in ${id}`); return l.at + l.secs * spoken(s.slice(0, i)) / spoken(s); }; // when a word is spoken, guessed from its place in the line and from the pauses at full stops and commas
  K.saying = (who, t) => L.find((l) => (l.as || l.who) === who && t >= l.at && t < l.at + l.secs); // "as" is the person on the screen, "who" only the voice
  K.on = (...l) => l.forEach((o) => { (o.root || o.g || o).visible = true; });
  // Light for a room that does not depend on the sky: K.level({sun, hemi, fill}) are factors, after K.sky()
  K.level = ({ sun = 1, hemi = 1, fill = 1, env = 1 } = {}) => { const S = K.film.lights; S.sun.intensity *= sun; S.hemi.intensity *= hemi; S.fill.intensity *= fill; ctx.scene.environmentIntensity *= env; };
  const C = K.count = new Counter(ctx, (id) => need(id).at); C.keys = script.counter || []; Object.defineProperty(K, 'counter', { set(v) { C.keys = v; }, get() { return C.keys; } });
  const done = K.done; K.done = () => { const R = done(), film0 = R.post, frame = R.frame; let now = 0; R.frame = (t) => { now = t; return frame(t); }; const info = ctx.renderer.info; info.autoReset = !measure; // measure: true prints triangles and draw calls of every picture
    R.post = { render(t, G) { if (measure) info.reset(); film0.render(t, { exposure: 1.12, sat: 1.12, vig: 0.34, grain: 0.010, ...G }); if (measure) console.warn(`${t.toFixed(2)} s: ${Math.round(info.render.triangles / 1000)}k triangles, ${info.render.calls} calls`); if (counter) C.render(Math.min(now, t), G.counter); } }; return R; };
  return K;
}
// Turns 0..1 into in and out: up(t, from, to, fade)
export const up = (t, a, b, f = 0.25) => Math.min(inv(a, a + f, t), 1 - inv(b - f, b, t));
export const beat = (t, a, secs = 0.3) => clamp((t - a) / secs);
export { cast, student, LOOKS, classSize } from './cast.js';
export { FACES } from './face.js'; export { POSES, ARMS } from './poses.js';
export * from './acting.js';
