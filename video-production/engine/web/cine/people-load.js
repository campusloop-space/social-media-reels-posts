// Reads the CC0 VRoid characters in people/ and rebuilds them for the film: own frame (front +z, left +x, up +y), parts by name,
// new proportions, and clothes or hair of one character on the body of another. No VRM runtime is needed.
import * as THREE from 'three';

const KIND = [[/FaceMouth/, 'mouth'], [/EyeWhite/, 'white'], [/Eyeline/, 'line'], [/Eyelash/, 'lash'], [/FaceBrow/, 'brow'], [/EyeIris/, 'iris'], [/EyeHighlight/, 'shine'], [/EyeExtra/, 'extra'], [/_Face_/, 'face'], [/_Body_/, 'body'], [/Tops/, 'tops'], [/Bottoms/, 'bottoms'], [/Shoes/, 'shoes'], [/AccessoryNeck/, 'tie'], [/HairBack/, 'nape'], [/HAIR_03/, 'hair3'], [/HAIR_02/, 'hair2'], [/_HAIR/, 'hair']];
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, TYPE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const FACE = ['face', 'mouth', 'white', 'iris', 'shine', 'line', 'lash', 'brow'];
// 'J_Bip_L_UpperArm' -> 'upperArmL', hair and cloth bones keep their own name
const plain = (n) => { const m = /^J_Bip_([CLR])_(\w+)$/.exec(n) || /^J_Adj_([LR])_(FaceEye)$/.exec(n); if (!m) return n; const b = m[2] === 'FaceEye' ? 'eye' : m[2][0].toLowerCase() + m[2].slice(1); return m[1] === 'C' ? b : b + m[1]; };

const cache = new Map();
export const source = (name) => { if (!cache.has(name)) cache.set(name, read(name)); return cache.get(name); };
async function read(name) {
  const res = await fetch('/cine/people/' + name + '.vrm'); if (!res.ok) throw new Error('no character file ' + name);
  const buf = await res.arrayBuffer(), jn = new DataView(buf).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jn))), base = 28 + jn;
  const acc = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return new TYPE[a.componentType](buf.slice(base + (v.byteOffset || 0) + (a.byteOffset || 0), base + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * SIZE[a.type] * TYPE[a.componentType].BYTES_PER_ELEMENT)); };
  const turn = (a) => { for (let i = 0; i < a.length; i += 3) { a[i] = -a[i]; a[i + 2] = -a[i + 2]; } return a; }; // the file looks to -z
  const up = {}; j.nodes.forEach((n, i) => (n.children || []).forEach((c) => { up[c] = i; }));
  const world = (i) => { const p = [0, 0, 0]; for (let k = i; k !== undefined; k = up[k]) (j.nodes[k].translation || [0, 0, 0]).forEach((x, q) => { p[q] += x; }); return [-p[0], p[1], -p[2]]; };
  const bones = {}; j.skins.forEach((s) => s.joints.forEach((i) => { const add = (k) => { const n = plain(j.nodes[k].name); if (bones[n] || !j.nodes[k].name) return; const u = up[k]; if (u !== undefined && u !== j.scenes[0].nodes[0] && j.nodes[u].name !== 'Root') add(u); bones[n] = { name: n, up: u !== undefined && bones[plain(j.nodes[u].name)] ? plain(j.nodes[u].name) : null, p: world(k) }; }; add(i); }));
  const pic = (mat) => { const t = mat.pbrMetallicRoughness?.baseColorTexture; return t ? j.textures[t.index].source : -1; }, pics = new Map();
  const picture = (i) => { if (!pics.has(i)) { const im = j.images[i], v = j.bufferViews[im.bufferView]; pics.set(i, createImageBitmap(new Blob([new Uint8Array(buf, base + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }))); } return pics.get(i); };
  const parts = {}, meshOf = {}; j.nodes.forEach((n) => { if (n.mesh !== undefined) meshOf[n.mesh] = n.skin; });
  for (const [mi, m] of j.meshes.entries()) {
    const joints = j.skins[meshOf[mi]].joints.map((i) => plain(j.nodes[i].name)), names = m.primitives[0].extras?.targetNames || m.extras?.targetNames || [], byKind = new Map(), vb = new Map();
    for (const q of m.primitives) { const mat = j.materials[q.material], k = KIND.find(([r]) => r.test(mat.name))?.[1]; if (!k || k === 'extra') continue; if (!byKind.has(k)) byKind.set(k, { mat, list: [] }); byKind.get(k).list.push(q); }
    for (const [k, { mat, list }] of byKind) {
      const A = list[0].attributes, key = A.POSITION; if (!vb.has(key)) vb.set(key, { pos: turn(acc(A.POSITION)), nor: turn(acc(A.NORMAL)), uv: acc(A.TEXCOORD_0), si: acc(A.JOINTS_0), sw: acc(A.WEIGHTS_0), mo: (list[0].targets || []).map((t) => turn(acc(t.POSITION))) });
      const B = vb.get(key), old = list.flatMap((q) => [...acc(q.indices)]), map = new Map(), from = []; const idx = old.map((v) => { let n = map.get(v); if (n === undefined) { n = from.length; map.set(v, n); from.push(v); } return n; });
      const take = (a, s) => { const o = new a.constructor(from.length * s); from.forEach((v, i) => { for (let c = 0; c < s; c++) o[i * s + c] = a[v * s + c]; }); return o; };
      const morph = {}; B.mo.forEach((a, i) => { const n = (names[i] || '').split('Fcl_')[1]; if (n) morph[n] = take(a, 3); });
      parts[k] = { kind: k, n: from.length, pos: take(B.pos, 3), nor: take(B.nor, 3), uv: take(B.uv, 2), si: take(B.si, 4), sw: take(B.sw, 4), idx, morph, joints, color: (mat.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1]).slice(0, 3), pic: pic(mat) };
    }
  }
  const eager = async (kinds) => { const o = {}; await Promise.all(kinds.filter((k) => parts[k]?.pic >= 0).map(async (k) => { o[k] = await picture(parts[k].pic); })); return o; };
  return { name, bones, parts, pictures: eager };
}

const NEXT = { hips: 'spine', spine: 'chest', chest: 'upperChest', upperChest: 'neck', neck: 'head', shoulder: 'upperArm', upperArm: 'lowerArm', lowerArm: 'hand', hand: 'middle1', upperLeg: 'lowerLeg', lowerLeg: 'foot', foot: 'toeBase' };
const TORSO = ['hips', 'spine', 'chest', 'upperChest'], ARM = ['shoulder', 'upperArm', 'lowerArm'], LEG = ['upperLeg', 'lowerLeg'];
const split = (n) => (/^(shoulder|upperArm|lowerArm|hand|thumb\d|index\d|middle\d|ring\d|little\d|upperLeg|lowerLeg|foot|toeBase|eye)([LR])$/.exec(n) || [n, n, '']).slice(1);

// The size of one bone: how much its children move away and its flesh grows, as [x, y, z].
function sizeOf(n, s) {
  const [b] = split(n), g = s.girth ?? 1;
  if (TORSO.includes(b)) { const w = (b === 'hips' ? s.hips : b === 'upperChest' ? s.shoulders : (s.waist ?? 1)) ?? 1; return [w * g, s.torso ?? 1, (s.depth ?? 1) * g]; }
  if (ARM.includes(b)) return [b === 'shoulder' ? s.shoulders ?? 1 : s.arms ?? 1, s.limbs ?? g, s.limbs ?? g];
  if (LEG.includes(b)) return [s.limbs ?? g, s.legs ?? 1, s.limbs ?? g];
  if (b === 'neck') return [s.throat ?? g, s.neck ?? 1, s.throat ?? g];
  if (b === 'head' || b === 'eye') return [s.head ?? 1, s.head ?? 1, s.head ?? 1];
  if (b === 'foot' || b === 'toeBase') return [s.feet ?? 1, s.feet ?? 1, s.feet ?? 1];
  return [s.hands ?? 1, s.hands ?? 1, s.hands ?? 1];
}

// One skeleton for a person made of parts of several characters.
export class Rig {
  constructor(src, shape = {}) {
    this.src = src; this.shape = shape; this.at = {}; this.up = {}; this.sec = []; this.order = [];
    const put = (n) => { if (this.at[n]) return; const b = src.bones[n], u = b.up; if (u) put(u); const s = u ? sizeOf(u, shape) : [1, 1, 1], q = u ? src.bones[u].p : [0, 0, 0], p = u ? this.at[u] : [0, 0, 0]; this.at[n] = b.p.map((x, i) => p[i] + s[i] * (x - q[i])); this.up[n] = u; this.order.push(n); };
    Object.keys(src.bones).filter((n) => !/^J_Sec|^HairJoint/.test(n)).forEach(put);
    const f = shape.feet ?? 1, lift = src.bones.footL.p[1] * f - this.at.footL[1]; this.order.forEach((n) => { this.at[n][1] += lift; });
  }
  // scale of the flesh around bone n when a part of character X is worn: lengths follow this skeleton
  worn(X, n, fit) {
    const [b, side] = split(n), next = NEXT[b], s = sizeOf(n, this.shape), g = fit ?? 1, out = X === this.src ? [...s] : TORSO.includes(b) ? [s[0] * g, 1, s[2] * g] : ARM.includes(b) ? [1, s[1] * g, s[2] * g] : LEG.includes(b) ? [s[0] * g, 1, s[2] * g] : [...s];
    if (X !== this.src && next && !/hand|foot/.test(b)) { const c = next + side in X.bones ? next + side : next, ax = ARM.includes(b) ? 0 : 1, len = X.bones[c].p[ax] - X.bones[n].p[ax]; if (Math.abs(len) > 1e-4) out[ax] = (this.at[c][ax] - this.at[n][ax]) / len; }
    return X === this.src && fit ? out.map((x, i) => (TORSO.includes(b) || LEG.includes(b) ? (i === 1 ? x : x * g) : ARM.includes(b) ? (i === 0 ? x : x * g) : x)) : out;
  }
  // geometry of parts of X on this skeleton. warp(v, bone weights) may move a point after it is placed.
  wear(X, kinds, { fit, warp, keep, swell, morphs = false, tone } = {}) {
    if (kinds.includes('body') && !keep) throw new Error('the bare body needs keep(): only skin that clothes leave free is ever drawn');
    const list = kinds.map((k) => X.parts[k]).filter(Boolean), slot = new Map(), scale = new Map(), pos = [], nor = [], uv = [], si = [], sw = [], idx = [], ton = [], names = morphs ? Object.keys(list[0].morph) : [], mo = names.map(() => []), v = new THREE.Vector3(), w = new THREE.Vector3(), use = (n) => { if (!slot.has(n)) { this.adopt(X, n); slot.set(n, this.order.indexOf(this.key(X, n))); scale.set(n, /^J_Sec|^HairJoint/.test(n) ? this.worn(X, this.host(X, n), fit) : this.worn(X, n, fit)); } return slot.get(n); };
    const main = (p, i) => { let b = 0; for (let c = 1; c < 4; c++) if (p.sw[i * 4 + c] > p.sw[i * 4 + b]) b = c; return p.joints[p.si[i * 4 + b]]; }; // the bone that moves a point most
    list.forEach((p, li) => {
      const start = pos.length / 3, shift = (x, y, z, i, out) => { out.set(0, 0, 0); let ws = 0; for (let c = 0; c < 4; c++) { const wt = p.sw[i * 4 + c]; if (!wt) continue; const n = p.joints[p.si[i * 4 + c]]; use(n); const s = scale.get(n), a = X.bones[n].p, b = this.at[this.key(X, n)]; out.x += wt * (b[0] + s[0] * (x - a[0])); out.y += wt * (b[1] + s[1] * (y - a[1])); out.z += wt * (b[2] + s[2] * (z - a[2])); ws += wt; } return out.multiplyScalar(1 / (ws || 1)); };
      for (let i = 0; i < p.n; i++) {
        const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2]; shift(x, y, z, i, v); if (swell) { const h = swell(v); v.x += p.nor[i * 3] * h; v.y += p.nor[i * 3 + 1] * h; v.z += p.nor[i * 3 + 2] * h; } if (warp) warp(v, p.kind); pos.push(v.x, v.y, v.z); nor.push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]); uv.push(p.uv[i * 2], p.uv[i * 2 + 1]); ton.push(tone ? tone(p.kind, li) : li);
        for (let c = 0; c < 4; c++) { const wt = p.sw[i * 4 + c]; si.push(wt ? use(p.joints[p.si[i * 4 + c]]) : 0); sw.push(wt); }
        names.forEach((n, m) => { const d = p.morph[n]; if (d[i * 3] || d[i * 3 + 1] || d[i * 3 + 2]) { shift(x + d[i * 3], y + d[i * 3 + 1], z + d[i * 3 + 2], i, w); if (warp) warp(w, p.kind); mo[m].push(w.x - v.x, w.y - v.y, w.z - v.z); } else mo[m].push(0, 0, 0); });
      }
      for (let i = 0; i < p.idx.length; i += 3) { const t = [p.idx[i] + start, p.idx[i + 1] + start, p.idx[i + 2] + start]; if (!keep || keep(t.map((q) => v.clone().fromArray(pos, q * 3)), t.map((q) => main(p, q - start)))) idx.push(...t); }
    });
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('tone', F(ton, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', F(sw, 4)); g.setIndex(idx);
    if (names.length) { g.morphAttributes.position = mo.map((a) => F(a, 3)); g.morphTargetsRelative = true; g.userData.morphs = names; }
    return g;
  }
  key(X, n) { return /^J_Sec|^HairJoint/.test(n) ? X.name + ':' + n : n; }
  host(X, n) { let k = n; while (/^J_Sec|^HairJoint/.test(k)) k = X.bones[k].up; return k; }
  adopt(X, n) { // hair and cloth bones of another character join the skeleton
    const k = this.key(X, n); if (this.at[k]) return; const u = X.bones[n].up; if (!u) throw new Error('bone without parent: ' + n); this.adopt(X, u); const uk = this.key(X, u), s = this.worn(X, this.host(X, u)), a = X.bones[n].p, q = X.bones[u].p, p = this.at[uk];
    this.at[k] = a.map((x, i) => p[i] + s[i] * (x - q[i])); this.up[k] = uk; this.order.push(k); this.sec.push(k);
  }
  // call this when all parts are made
  finish() {
    this.bone = {}; const root = new THREE.Group(); this.order.forEach((n) => { const b = new THREE.Bone(), u = this.up[n], p = this.at[n], q = u ? this.at[u] : [0, 0, 0]; b.name = n; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.rest = b.position.clone(); (u ? this.bone[u] : root).add(b); this.bone[n] = b; });
    this.skeleton = new THREE.Skeleton(this.order.map((n) => this.bone[n]), this.order.map((n) => new THREE.Matrix4().makeTranslation(-this.at[n][0], -this.at[n][1], -this.at[n][2]))); this.root = root; return root;
  }
  V(n) { return new THREE.Vector3(...this.at[n]); }
}

// All pictures of a face on one 2048 canvas, so that a face is one draw call. paint(g, box) may draw on it.
const BOX = { face: [0, 0, 1024, 1024], iris: [1024, 0, 1024, 512], shine: [1024, 512, 1024, 512], line: [1024, 1024, 1024, 256], lash: [1024, 1280, 1024, 256], brow: [1024, 1536, 1024, 256], white: [0, 1536, 1024, 512], mouth: [0, 1024, 512, 512] };
export async function faceAtlas(X, paint) {
  const im = await X.pictures(FACE), c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d');
  for (const k of FACE) if (im[k]) g.drawImage(im[k], ...BOX[k]);
  if (paint) paint(g, BOX, im); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}
export function atlasUv(g) { const uv = g.attributes.uv, tone = g.attributes.tone; for (let i = 0; i < uv.count; i++) { const b = BOX[FACE[tone.getX(i)]], u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (b[0] + (u - Math.floor(u === 1 ? 0 : u)) * b[2]) / 2048, (b[1] + (v - Math.floor(v === 1 ? 0 : v)) * b[3]) / 2048); } return g; }
export { FACE };
export async function texture(X, kind, paint) {
  const im = (await X.pictures([kind]))[kind]; if (!im) return null; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); if (paint) paint(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
