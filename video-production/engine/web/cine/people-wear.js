// The wardrobe: builds one person part by part. A look (people-looks.js) calls these; nothing here knows a role.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '/lib.js';
import { source, Rig, faceAtlas, atlasUv, texture, FACE } from './people-load.js';
import { toon } from './people-skin.js';
import { Sheet, Hair, Kit, Surface, ringRoots, strap } from './people-cloth.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), n = (x) => Number(x).toFixed(4); // a number for a shader
const HOOD = /Hood/;

export class Wardrobe {
  constructor(base, shape) { this.X = base; this.rig = new Rig(base, shape); this.at = this.rig.at; this.meshes = []; this.sheets = []; this.kit = new Kit(this.rig); this.mats = []; this.shape = shape; this.sculpts = null; }
  static async on(name, shape) { return new Wardrobe(await source(name), shape); }
  put(geo, mat, { ink = 0.0011, sheet = false, shadow = true, receive = true, inkC } = {}) {
    const list = [[geo, mat]]; if (ink) { const m = toon('ink', mat.uniforms.map.value.isDataTexture ? null : mat.uniforms.map.value, { uInk: ink, uTint: mat.uniforms.uTint.value, ...(inkC ? { uInkC: inkC, uInkK: 1 } : {}) }, { plain: sheet, side: THREE.BackSide }); if (sheet) m.side = THREE.BackSide; list.push([geo, m]); }
    list.forEach(([g, m], i) => { this.meshes.push({ g, m, sheet, ink: i === 1, shadow: shadow && !i, receive: receive && !i }); this.mats.push(m); }); return mat;
  }
  // a longer jaw, smaller eyes, a slimmer chin: this is what makes an anime face grown up
  sculpt({ long = 1, eye = 1, jaw = 1, cheek = 1, brow = 0 } = {}) {
    const E = this.eyeC, ey = E.y, chin = 0.098 * (this.shape.head ?? 1); return (v, kind) => {
      const dy = ey - v.y, stay = 1 - smooth((dy - chin - 0.004) / 0.045), hold = v.z < -0.02 ? smooth((v.z + 0.07) / 0.05) : 1; if (dy > 0) { v.x *= lerp(1, jaw, smooth((dy - 0.03) / 0.055) * stay * hold) * lerp(1, cheek, Math.exp(-(((dy - 0.045) / 0.03) ** 2)) * hold); v.y -= (long - 1) * chin * smooth(dy / chin) * stay * hold; }
      const m = v.x > 0 ? 1 : -1, cx = E.x * m, d = Math.hypot((v.x - cx) / 1.15, v.y - E.y), k = (1 - eye) * (1 - smooth((d - 0.012) / 0.028)); if (kind !== 'brow' && k > 0 && v.z > 0) { v.x = cx + (v.x - cx) * (1 - k * 0.75); v.y = E.y + (v.y - E.y) * (1 - k); } if (kind === 'brow') v.y += brow - (1 - eye) * 0.010;
    };
  }
  async face(from, { sculpt = {}, paint, skin = '#fff', pure = 0.18, u = {}, opts = {}, ink = 0.0009 } = {}) {
    this.pure = pure;
    const X = await source(from), r = this.rig, raw = X.parts.iris, bone = X.bones.head.p, H = r.V('head'), h = this.shape.head ?? 1; let sx = 0, sy = 0, sz = 0, c = 0; for (let i = 0; i < raw.n; i++) if (raw.pos[i * 3] > 0) { sx += raw.pos[i * 3]; sy += raw.pos[i * 3 + 1]; sz += raw.pos[i * 3 + 2]; c++; }
    this.eyeC = V((sx / c - bone[0]) * h + H.x, (sy / c - bone[1]) * h + H.y, (sz / c - bone[2]) * h + H.z); r.eyeC = this.eyeC;
    const warp = this.sculpt(sculpt), g = r.wear(X, FACE, { morphs: true, warp }); round(g, this.eyeC, H); this.faceGeo = g; atlasUv(g);
    this.skinC = skin; const map = await faceAtlas(X, paint), m = this.faceMat = toon('face', map, { uTint: skin, uHead: this.eyeC.clone().add(V(0, -0.02, -0.055)), uPure: pure, uLit: 1.18, uFloor: 0.54, uShadow: 0, uShade: '#dcaea4', ...u }, opts); this.put(g, m, { ink: 0, receive: false }); if (ink) this.meshes.push({ g, m: this.inked(toon('ink', map, { uInk: ink, uTint: skin }, { paint: 'if (vT > 0.5) discard;' })), ink: true, shadow: false }); return m;
  }
  inked(m) { this.mats.push(m); return m; }
  // skin that clothes leave free. keep(points, bones) says which; the default is hands and neck
  async skin({ hands = true, neck = true, low = 0.095, more, u = {}, opts = {} } = {}) {
    const a = this.at, wrist = a.handL[0] - 0.035, y0 = a.neck[1] - low, w = a.upperArmL[0] * 0.70, m = this.skinMat = toon('skin', await texture(this.X, 'body'), { uTint: this.skinC, uPure: Math.min(1, this.pure + 0.12), uLit: 1.10, uFloor: 0.40, uShade: '#d6a69c', uHead: this.faceMat.uniforms.uHead.value, ...u }, opts);
    this.put(this.rig.wear(this.X, ['body'], { keep: (t, b) => t.every((p) => (hands && Math.abs(p.x) > wrist && p.y > a.hips[1]) || (neck && p.y > y0 && Math.abs(p.x) < w && (p.y > a.neck[1] - 0.02 || Math.abs(p.x) < 0.075)) || (more && more(p, b))) }), m, { ink: 0.0008 }); return m;
  }
  async skinMore(more) { const m = await this.skin({ hands: false, neck: false, more }); (this.skins ||= []).push(m); return m; }
  async hair(from, { dark = '#0a0709', light = '#2e2226', tip, tipY, one = '#444', two = '#444', kinds = ['hair', 'hair2'], nape = true, fit = 1, lum = [0.0, 0.45], move, long, u = {}, keep, soft = 1 } = {}) {
    const X = await source(from), r = this.rig, H = r.V('head'), warp = (v) => { if (fit !== 1) v.sub(H).multiplyScalar(fit).add(H); if (long && v.y < long.from) v.y = long.from + (v.y - long.from) * long.k; if (move) move(v); };
    const put = async (list, map, ink = 0.0009) => { const g = r.wear(X, list, { warp, keep }), m = toon('hair', map, { uDark: dark, uLight: light, uTip: tip || '#000', uTipY: tip ? new THREE.Vector2(...tipY) : new THREE.Vector2(-9, -8), uTone1: one, uTone2: two, uLum: new THREE.Vector2(...lum), uHead: this.faceMat.uniforms.uHead.value, uFloor: 0.09, uShade: '#8d7fb0', ...u }); if (!tip) m.uniforms.uTipY.value.set(-9, -8); this.put(g, m, { ink, inkC: '#' + new THREE.Color(dark).lerp(new THREE.Color(light), 0.30).multiplyScalar(0.7).getHexString() }); return m; };
    this.faceMat.uniforms.uScalp.value = new THREE.Color(dark).lerp(new THREE.Color(light), 0.25); this.hairMat = await put(kinds.filter((k) => X.parts[k]), await texture(X, 'hair')); if (nape && X.parts.nape) { this.napeMat = await put(['nape'], await texture(X, 'nape'), 0); this.napeMat.uniforms.uLum.value.set(0.1, 1.1); }
    r.sec.filter((k) => k.startsWith(X.name + ':HairJoint')).forEach((k) => { const v = r.V(k); warp(v); r.at[k] = v.toArray(); }); this.hairSoft = soft; return this.hairMat;
  }
  async wear(from, kind, { paint = '', color = '#fff', fit, keep, swell, warp, hood = true, ink = 0.0011, u = {}, draw, uniforms, shade, inkC } = {}) {
    const X = await source(from), g = this.rig.wear(X, [kind], { fit, swell, warp, keep: hood && !keep ? undefined : (t, b) => (hood || !b.some((q) => HOOD.test(q))) && (!keep || keep(t, b)) });
    const map = await texture(X, kind, draw && ((c, w, h) => draw(c, w, h, new Surface(g)))), m = toon('cloth', map, { uTint: color, uFloor: 0.10, ...(shade ? { uShade: shade } : {}), ...u }, { paint, uniforms }); this.put(g, m, { ink: kind === 'shoes' ? 0 : ink, inkC }); m.userData.geo = g; m.userData.kind = kind; if (kind === 'shoes') this.shoeGeo = g; return m;
  }
  // the lower edge of a long top goes along with the thighs, so that knees do not come through it when somebody sits
  drape(geo, { deep = 0.10, k = 0.7 } = {}) {
    const P = geo.attributes.position, S = geo.attributes.skinIndex, W = geo.attributes.skinWeight, L = this.rig.order.indexOf('upperLegL'), R = this.rig.order.indexOf('upperLegR'), top = this.at.upperLegL[1] + 0.045;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i); if (Math.abs(x) > 0.26 || y > top) continue; const q = k * smooth(clamp((top - y) / deep)), l = smooth(clamp(x / 0.09 + 0.5)), sum = new Map(); for (let c = 0; c < 4; c++) { const b = S.getComponent(i, c); sum.set(b, (sum.get(b) || 0) + W.getComponent(i, c) * (1 - q)); }
      sum.set(L, (sum.get(L) || 0) + q * l); sum.set(R, (sum.get(R) || 0) + q * (1 - l)); const four = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = four.reduce((a, b) => a + b[1], 0); for (let c = 0; c < 4; c++) { S.setComponent(i, c, four[c]?.[0] ?? 0); W.setComponent(i, c, (four[c]?.[1] ?? 0) / all); }
    }
    return geo;
  }
  // a garment cut from the body itself and let out by `swell` metres: shirts, coats, trousers. part: function of a point
  async shell(part, { swell = 0.012, paint = '', color = '#888', u = {}, ink = 0.0011, uniforms, from } = {}) {
    const X = from ? await source(from) : this.X, f = typeof swell === 'function' ? swell : () => swell, g = this.rig.wear(X, ['body'], { swell: f, keep: (t) => t.every(part) }), m = toon('cloth', null, { uTint: color, uFloor: 0.10, ...u }, { paint, uniforms, side: THREE.DoubleSide }); this.put(g, m, { ink }); m.userData.geo = g; return m;
  }
  sheet(o, { paint = '', color = '#888', u = {}, ink = 0.0011, uniforms, shadow = true } = {}) { const s = new Sheet(this.rig, o), m = toon('cloth', null, { uTint: color, uFloor: 0.20, uShadow: 0.8, ...u }, { paint, uniforms, plain: true }); this.sheets.push(s); this.put(s.geometry, m, { ink, sheet: true, shadow }); s.mat = m; return s; }
  // a standing or folded collar: a ring around the neck, open at the front by `open` (part of a turn)
  collar({ y0 = -0.050, y1 = 0.012, r0 = 1.42, r1 = 1.28, open = 0.05, color = '#222', edge, front = 0.0, z = 0.006, fold = 0 } = {}) {
    const N = this.rig.V('neck'), k = 0.052 * (this.shape.throat ?? this.shape.girth ?? 1), id = (b) => this.rig.order.indexOf(b), rows = [], J = fold ? 9 : 7, F = fold ? null : [0, 0.25, 0.5, 0.75, 0.88, 0.89, 1]; for (let j = 0; j < J; j++) { const f = F ? F[j] : j / (J - 1), up = fold ? Math.sin(Math.min(1, f * 1.7) * Math.PI * 0.62) : f, over = fold ? Math.max(0, f - 0.45) / 0.55 : 0, row = []; for (let i = 0; i <= 28; i++) { const a = lerp(open, 1 - open, i / 28) * Math.PI * 2, fr = Math.max(0, Math.cos(a)), r = k * (lerp(r0, r1, Math.min(1, up)) + over * fold * (0.55 + 0.6 * fr)), y = N.y + lerp(y0, y1, Math.min(1, up)) - front * fr * fr - over * fold * 0.034 * (1 + 0.9 * fr); row.push({ p: V(Math.sin(a) * r * 1.08, y, N.z + z + Math.cos(a) * r * 1.02), n: V(Math.sin(a), 0.2, Math.cos(a)).normalize(), si: [id('upperChest'), id('neck'), 0, 0], sw: [lerp(0.9, 0.5, up), lerp(0.1, 0.5, up), 0, 0], c: edge && j >= J - 2 ? edge : color }); } rows.push(row); }
    this.kit.grid(rows, color); return this;
  }
  strapOver(geo, { from, to, color = '#2a2530', wide = 0.034, lift = 0.007, shine = 0.1 }) { const S = new Surface(geo), a = V(...from), b = V(...to), c = a.clone().add(b).multiplyScalar(0.5), u = a.clone().sub(b).normalize(); this.kit.grid(strap(S, (s) => { const q = s * Math.PI * 2; return { from: c, dir: u.clone().multiplyScalar(Math.cos(q)).add(V(0, 0, Math.sin(q))) }; }, { wide, lift, n: 56 }), color, { closed: true, shine }); return S; }
  glasses({ color = '#17141a', r = 0.0215, thin = 0.0014, shape = 1 } = {}) {
    const E = this.eyeC, z = this.front(E.x, E.y - 0.004) + 0.012, bar = (a, b, w = thin) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(w, w, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); this.kit.add(g, 'head', color, { shine: 0.6 }); };
    for (const m of [1, -1]) { const g = new THREE.TorusGeometry(r, thin, 6, 28); g.scale(1.12, shape * 0.92, 1); g.rotateY(m * 0.16); g.translate(m * E.x * 1.03, E.y - 0.004, z); this.kit.add(g, 'head', color, { shine: 0.6 }); bar(V(m * (E.x * 1.03 + r * 1.1), E.y, z - 0.004), V(m * 0.077, E.y + 0.002, -0.004 + this.at.head[2])); } bar(V(-0.0115, E.y, z + 0.002), V(0.0115, E.y, z + 0.002)); return this;
  }
  sole() { const g = this.shoeGeo; if (!g) return 0; const p = g.attributes.position; let low = 9; for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i)); return low; }
  front(x, y) { this.faceS ||= new Surface(this.faceGeo); const h = this.faceS.hit(V(x, y, 1), V(0, 0, -1)); return h ? h.p.z : this.eyeC.z; }
  finish() {
    if (!this.kit.empty) { const m = toon('kit', null, { uFloor: 0.10 }); this.put(this.kit.geometry(), m, { ink: 0.0007 }); this.kitMat = m; }
    const g = new THREE.Group(), r = this.rig, root = r.finish(); g.add(root); const I = new THREE.Matrix4(); this.meshes.forEach((q) => { const o = q.sheet ? new THREE.Mesh(q.g, q.m) : new THREE.SkinnedMesh(q.g, q.m); o.frustumCulled = false; o.castShadow = !!q.shadow; o.receiveShadow = !!q.receive; g.add(o); if (!q.sheet) o.bind(r.skeleton, I); if (q.g === this.faceGeo) { (this.faceMeshes ||= []).push(o); } if (q.ink) o.userData.ink = true; });
    this.hairs = new Hair(r, { soft: this.hairSoft ?? 1 }); this.group = g; return g;
  }
}
// face normals are drawn towards a ball: no hard shadow of the nose, a clean edge of light on the cheek
function round(g, eye, head) { const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.tone, p = V(), q = V(), c = V(0, eye.y - 0.012, head.z + 0.020); for (let i = 0; i < P.count; i++) { if (T.getX(i) > 0.5) continue; p.fromBufferAttribute(P, i).sub(c); const near = smooth((p.z + 0.01) / 0.05); p.set(p.x * 1.15, p.y * 0.62, p.z).normalize(); q.fromBufferAttribute(N, i).lerp(p, 0.72 * near).normalize(); N.setXYZ(i, q.x, q.y, q.z); } }
export { ringRoots, Surface };
