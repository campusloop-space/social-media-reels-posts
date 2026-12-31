// Renders a reel frame by frame in headless Chromium.
//
//   node render.mjs <reel>                     full render, then join and add build/mix.wav
//   node render.mjs <reel> --stills 1.5,8.2    single frames into build/stills
//   node render.mjs <reel> --shard 3/20        only every 20th chunk, starting at the 3rd (used by CI)
//   node render.mjs <reel> --resume            keep finished chunks from an interrupted render of the same scene
//   node render.mjs <reel> --cover              the cover frame with its title, as cover.jpg
//   node render.mjs <reel> --join              only join finished chunks and add the audio
//   node render.mjs <reel> --join --silent     join without audio into build/silent.mp4 (the cloud does this)
//   node render.mjs <reel> --sound             add build/mix.wav to build/silent.mp4
//
// Options: --w 1080 --h 1920 --scale 0.8 (size of the 3D layer; text stays sharp) --workers 3 --chunk 20 --aa 4 --crf 18 --preset slow
// The joined file is capped at 9 Mbit/s: Instagram accepts 25 at most, and GitHub warns above 50 MB.
// CHROME_BIN points at another Chromium build, for old Linux hosts. GL_FLAGS chooses the renderer: the cloud uses Mesa's
// llvmpipe, which draws the same picture about seven times as fast as the built-in SwiftShader.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(ENGINE, '..');
const args = process.argv.slice(2);
const reel = args[0];
if (!reel || !/^[\w-]+$/.test(reel)) throw new Error('usage: node render.mjs <reel folder name> [options]');
const opt = (key, fallback) => { const i = args.indexOf('--' + key); return i >= 0 ? args[i + 1] : fallback; };

const W = +opt('w', 1080), H = +opt('h', 1920), WORKERS = +opt('workers', 3), CHUNK = +opt('chunk', 20), AA = opt('aa', '4'), SCALE = opt('scale', '1');
const dir = path.join(ROOT, 'reels', reel), build = path.join(dir, 'build'), chunks = path.join(build, 'chunks');
const script = JSON.parse(fs.readFileSync(path.join(dir, 'script.json')));
const FPS = script.fps || 30, FRAMES = Math.round(script.duration * FPS);
const chunkFile = (frame) => path.join(chunks, `c${String(frame).padStart(5, '0')}.mp4`);
const chunkStarts = Array.from({ length: Math.ceil(FRAMES / CHUNK) }, (_, i) => i * CHUNK);
const started = Date.now(), elapsed = () => ((Date.now() - started) / 1000).toFixed(0) + 's';

const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary' };

function serve() {
  const baseFor = (url) => {
    if (url.startsWith('/reels/')) return ROOT;
    if (url.startsWith('/node_modules/') || url.startsWith('/assets/')) return ENGINE;
    return path.join(ENGINE, 'web');
  };
  const server = http.createServer((req, res) => {
    let url;
    try { url = path.posix.normalize(decodeURIComponent(req.url.split('?')[0])); } catch { url = ''; }
    if (!url.startsWith('/')) { res.writeHead(400).end(); return; }
    const file = path.join(baseFor(url), url === '/' ? 'index.html' : url);
    fs.readFile(file, (err, data) => {
      res.writeHead(err ? 404 : 200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(err ? '' : data);
    });
  });
  return new Promise((ready) => server.listen(0, '127.0.0.1', () => ready(server)));
}

async function openPage(port) {
  const { chromium } = await import('playwright');
  const custom = process.env.CHROME_BIN;
  const browser = await chromium.launch({
    executablePath: custom || undefined,
    ...(custom ? { env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: process.env.DBUS_SESSION_BUS_ADDRESS || 'disabled:' } } : {}),  // else every start leaves a dbus-daemon behind
    args: [...(process.env.GL_FLAGS || '--use-angle=swiftshader --enable-unsafe-swiftshader').split(' '), '--ignore-gpu-blocklist', '--disable-gpu-vsync', ...(custom ? ['--no-sandbox', '--no-zygote'] : [])],
  });
  const page = await browser.newPage({ viewport: { width: 300, height: 300 } });
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) console.error('[page]', m.text().slice(0, 600));
  });
  let fail;
  const failed = new Promise((_, reject) => { fail = reject; });
  failed.catch(() => {});
  page.on('pageerror', (e) => { console.error('[pageerror]', e.stack || e.message); fail(e); });
  await page.goto(`http://127.0.0.1:${port}/?reel=${reel}&w=${W}&h=${H}&aa=${AA}&scale=${SCALE}`);
  await Promise.race([failed, page.waitForFunction(() => window.__loaded === true, null, { timeout: 400_000 })]);
  return { browser, page };
}

async function shoot(page, t, cover = false) {
  const b64 = await page.evaluate(([time, isCover]) => {
    window.renderAt(time, { cover: isCover });
    return document.getElementById('out').toDataURL('image/jpeg', 0.95).split(',')[1];
  }, [t, cover]);
  return Buffer.from(b64, 'base64');
}

// Runs `job(page, item)` over the queue with one browser per worker.
async function eachInBrowsers(port, items, job) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length) }, async () => {
    const { browser, page } = await openPage(port);
    while (queue.length) await job(page, queue.shift());
    await browser.close();
  }));
}

async function renderStills(port, times) {
  const out = path.join(build, 'stills');
  fs.mkdirSync(out, { recursive: true });
  await eachInBrowsers(port, times, async (page, t) => {
    fs.writeFileSync(path.join(out, `t${t.toFixed(2).padStart(5, '0')}.jpg`), await shoot(page, t));
    console.log('still', t, elapsed());
  });
}

async function renderChunk(page, first) {
  const last = Math.min(FRAMES, first + CHUNK), tmp = chunkFile(first) + '.tmp.mp4';
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-threads', '2', tmp]);
  const closed = new Promise((r) => ff.on('close', (code, signal) => r(signal || code)));
  for (let f = first; f < last; f++) {
    const jpeg = await shoot(page, (f + 0.5) / FPS);
    if (!ff.stdin.write(jpeg)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  if (await closed) throw new Error('ffmpeg failed at frame ' + first);
  fs.renameSync(tmp, chunkFile(first));
  console.log(`chunk ${first}-${last - 1} done ${elapsed()}`);
}

const SOUND = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000'], END = ['-t', String(script.duration), '-movflags', '+faststart'];

function addSound() {
  const out = path.join(dir, `${script.slug}.mp4`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(build, 'silent.mp4'), '-i', path.join(build, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...SOUND, ...END, out]);
  console.log('wrote', out);
}

function join(silent = args.includes('--silent')) {
  const missing = chunkStarts.filter((f) => !fs.existsSync(chunkFile(f)));
  if (missing.length) throw new Error('missing chunks: ' + missing.join(', '));
  const list = path.join(build, 'concat.txt'), out = silent ? path.join(build, 'silent.mp4') : path.join(dir, `${script.slug}.mp4`);
  fs.writeFileSync(list, chunkStarts.map((f) => `file '${chunkFile(f)}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(silent ? ['-map', '0:v'] : ['-i', path.join(build, 'mix.wav'), '-map', '0:v', '-map', '1:a']),
    '-c:v', 'libx264', '-preset', opt('preset', 'slow'), '-crf', opt('crf', '18'), '-maxrate', opt('maxrate', '9M'), '-bufsize', opt('bufsize', '18M'), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    ...(silent ? [] : SOUND), ...END, out]);
  console.log('wrote', out, elapsed());
}

function chunksToRender() {
  const shard = opt('shard');
  if (!shard) return chunkStarts;
  const [index, count] = shard.split('/').map(Number);
  if (!(index >= 1 && index <= count)) throw new Error('--shard must look like 3/20');
  return chunkStarts.filter((_, i) => i % count === index - 1);
}

if (args.includes('--sound')) {
  addSound();
} else if (args.includes('--join')) {
  join();
} else {
  const server = await serve(), { port } = server.address(), stills = opt('stills');
  if (args.includes('--cover')) {
    await eachInBrowsers(port, [script.coverAt || 1], async (page, t) => fs.writeFileSync(path.join(dir, 'cover.jpg'), await shoot(page, t, true)));
  } else if (stills) {
    await renderStills(port, stills.split(',').map(Number));
  } else {
    fs.mkdirSync(chunks, { recursive: true });
    if (!args.includes('--resume') && !opt('shard')) for (const f of fs.readdirSync(chunks)) fs.unlinkSync(path.join(chunks, f));
    await eachInBrowsers(port, chunksToRender().filter((f) => !fs.existsSync(chunkFile(f))), renderChunk);
    if (!opt('shard')) join();
  }
  server.close();
}
