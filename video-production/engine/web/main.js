// Boots the renderer, loads the reel named in ?reel= and exposes window.renderAt(t). Frames are a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Post } from './post.js';
import { drawCaptions, drawPlain, drawMark, drawWords, drawHook, drawCover, drawTag, drawRec, drawBadge, drawEnd } from './captions.js';

const Q = new URLSearchParams(location.search), W = +Q.get('w') || 1080, H = +Q.get('h') || 1920, reel = Q.get('reel');
const K = +Q.get('scale') || 1, w3 = Math.round(W * K), h3 = Math.round(H * K); // the 3D layer can be drawn smaller than the text layer
const loadImg = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
await Promise.all([document.fonts.load('900 40px "Cinzel"'), document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('800 40px "Baloo 2"', 'कसम')]);
const logo = await loadImg('/assets/logo.png'), script = await (await fetch(`/reels/${reel}/script.json`)).json();
const out = document.getElementById('out'); out.width = W; out.height = H; const g = out.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
const cv = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(w3, h3, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 400);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.22; scene.fog = new THREE.FogExp2('#1b1442', 0.0075);
const { build } = await import(script.story ? '/story.js' : `/reels/${reel}/scene.js`);
const aa = +(Q.get('aa') ?? 4), R = await build({ scene, camera, logo, script, W, H, renderer, w3, h3, aa });
const post = R.post || new Post(renderer, scene, camera, w3, h3, aa); // a film (cine/film.js) brings its own look
const SHUTTER = 0.022;
window.renderAt = (t, { cover = false } = {}) => {
  const T = script.endAt ? Math.min(t, script.endAt) : t; // an episode ends on a still picture
  let G = R.frame(T) || {}; const n = cover ? 1 : G.sub || 1;
  for (let i = 0; i < n; i++) { // whip pans average several moments inside one frame
    if (i) G = R.frame(T + SHUTTER * i / n) || {};
    camera.updateMatrixWorld(); post.render(t, G); g.globalAlpha = 1 / (i + 1); g.drawImage(cv, 0, 0, W, H);
  }
  g.globalAlpha = 1; if (cover) { drawCover(g, W, H, script); if (script.series) drawBadge(g, W, H, script, 1.9, 0.27); drawMark(g, W, H, logo, script.handle || '@campusloop.space'); return 0; }
  drawMark(g, W, H, logo, script.handle || '@campusloop.space'); if (script.captions) (script.plain ? drawPlain : drawCaptions)(g, W, H, t, script.captions); if (script.overlay === 'rec') drawRec(g, W, H, t); if (script.words) { drawTag(g, W, H, t, script); drawHook(g, W, H, t, script); drawWords(g, W, H, t, script); }
  if (script.series) { if (script.badgeFor ? t < script.badgeFor : !script.shots.some((q) => q.big && t >= q.at && t < q.end)) drawBadge(g, W, H, script); drawEnd(g, W, H, t, script); }
  return R.shotAt ? R.shotAt(t) : 0;
};
window.__loaded = true;
