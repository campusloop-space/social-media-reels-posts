import { h, toast } from './dom.js';
import { comments } from './pages/comments.js';
import { controls } from './pages/controls.js';
import { music } from './pages/music.js';
import { numbers } from './pages/numbers.js';
import { playbook } from './pages/playbook.js';
import { closeReel, openReel } from './pages/reel.js';
import { series } from './pages/series.js';
import { timetable } from './pages/timetable.js';
import { today } from './pages/today.js';
import { uploads } from './pages/uploads.js';
import { watch } from './pages/watch.js';

const PAGES = { today, timetable, watch, series, uploads, numbers, comments, music, playbook, controls, more };
const UNDER_MORE = ['Numbers', 'Comments', 'Music', 'Playbook', 'Controls']; // on a phone
const page = document.querySelector('#page');
const EVERY = 30000, BUSY = 3000; // how often the board is read, and while the poster or the sync works
let board, shown, timer;

function more() {
  return [h('h1', {}, 'More'), h('div.more', {}, UNDER_MORE.map((name) => h('a', { href: `#${name.toLowerCase()}` }, name)))];
}

const place = () => location.hash.slice(1).split('/');

/** What the pages may use: the data, a way to read it again, and a way to open a reel. */
const studio = {
  get board() { return board; },
  find: (reel) => board.reels.find((r) => r.reel === reel),
  open: (reel) => openReel(studio, reel),
  redraw: () => draw(),
  async load() {
    const reply = await fetch('/api/board');
    if (reply.status === 401) return location.reload();
    if (!reply.ok) throw new Error((await reply.json()).error);
    board = await reply.json();
  },
  async changed(text) {
    if (text) toast(text);
    await refresh(true);
  },
};

/** A redraw would stop a video, and lose what is being typed or selected. */
const inUse = () => [...document.querySelectorAll('video, audio')].some((v) => !v.paused)
  || document.querySelector('dialog[open]') || page.querySelector('input:focus, select:focus, textarea:focus, details[open], .plot:focus');

function draw() {
  const [name, ...rest] = place();
  const [make, current] = PAGES[name] ? [PAGES[name], name] : [today, 'today'];
  page.replaceChildren(h(`div.page-${current}`, {}, make(studio, ...rest)));
  document.querySelectorAll('.rail a').forEach((a) => {
    const here = a.hash === `#${current}` || (a.hash === '#more' && UNDER_MORE.some((name) => name.toLowerCase() === current));
    if (here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  shown = fingerprint();
}

const fingerprint = () => JSON.stringify({ ...board, now: null });

async function refresh(force = false) {
  clearTimeout(timer);
  try {
    await studio.load();
    if (force || (shown !== fingerprint() && !inUse())) draw();
  } catch (problem) {
    if (board) toast(`The studio did not answer: ${problem.message}`, true);
    else page.replaceChildren(h('p.wait', {}, 'The studio did not answer. It tries again in a moment.'));
  }
  timer = setTimeout(refresh, board?.job?.running || board?.account.syncing ? BUSY : EVERY);
}

addEventListener('hashchange', () => { closeReel(); if (board) { draw(); page.focus({ preventScroll: true }); scrollTo(0, 0); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
refresh(true);
