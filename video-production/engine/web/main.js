// Boots the renderer, loads the reel named in ?reel= and exposes window.renderAt(t). Frames are a pure function of t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Post } from './post.js';
import { drawCaptions, drawMark } from './captions.js';

const Q = new URLSearchParams(location.search), W = +Q.get('w') || 1080, H = +Q.get('h') || 1920, reel = Q.get('reel');
const loadImg = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
await Promise.all([document.fonts.load('900 40px "Cinzel"'), document.fonts.load('800 40px "Baloo 2"')]);
const logo = await loadImg('/assets/logo.png'), script = await (await fetch(`/reels/${reel}/script.json`)).json();
const out = document.getElementById('out'); out.width = W; out.height = H; const g = out.getContext('2d', { willReadFrequently: true });
const cv = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 400);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.22; scene.fog = new THREE.FogExp2('#1b1442', 0.0075);
const { build } = await import(`/reels/${reel}/scene.js`);
const R = await build({ scene, camera, logo, script, W, H });
const post = new Post(renderer, scene, camera, W, H, +(Q.get('aa') ?? 4));
window.renderAt = (t) => { const G = R.frame(t) || {}; camera.updateMatrixWorld(); post.render(t, G); g.drawImage(cv, 0, 0); drawMark(g, W, H, logo, script.handle || '@campusloop.space'); drawCaptions(g, W, H, t, script.captions); return R.shotAt ? R.shotAt(t) : 0; };
window.__loaded = true;
