// Small helpers. Text always goes in as text, never as HTML: captions and comments come from other people.

export function h(tag, attributes = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const element = document.createElement(name || 'div');
  if (classes.length) element.className = classes.join(' ');
  for (const [key, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key in element && typeof value !== 'string') element[key] = value;
    else element.setAttribute(key, value === true ? '' : value);
  }
  element.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return element;
}

export const number = (n) => (n === null || n === undefined ? '–' : n >= 10000 ? new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : n.toLocaleString('en-IN'));

const inIndia = (options) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options });
const dayName = inIndia({ weekday: 'short', day: 'numeric', month: 'short' });
const clock = inIndia({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

export const time = (at) => clock.format(new Date(at));
export const dayKey = (at) => isoDay.format(new Date(at));
export function day(at) {
  const gap = (Date.parse(dayKey(at)) - Date.parse(dayKey(Date.now()))) / 86400000;
  return { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[gap] ?? dayName.format(new Date(at));
}
export const when = (at) => `${day(at)}, ${time(at)}`;
export const whenInText = (at) => when(at).replace(/^(Today|Tomorrow|Yesterday)/, (word) => word.toLowerCase());

export function until(at) {
  const minutes = Math.round((new Date(at) - Date.now()) / 60000);
  if (minutes < 1) return 'any minute now';
  const [d, hours, m] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60), minutes % 60];
  return `in ${[d && `${d} d`, hours && `${hours} h`, !d && m && `${m} min`].filter(Boolean).join(' ')}`;
}

export async function send(action, data = {}) {
  const reply = await fetch(`/api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (reply.status === 401) location.reload();
  const answer = await reply.json();
  if (!reply.ok) throw new Error(answer.error);
  return answer;
}

let hide;
export function toast(text, bad = false) {
  const box = document.querySelector('#toast');
  box.textContent = text;
  box.className = bad ? 'bad' : '';
  // A popover that opens last lies above an open dialog.
  if (box.matches(':popover-open')) box.hidePopover();
  box.showPopover();
  clearTimeout(hide);
  hide = setTimeout(() => box.hidePopover(), bad ? 9000 : 4000);
}

/** Asks before something that cannot be taken back. */
export function confirm(title, text, action) {
  const dialog = document.querySelector('#ask');
  return new Promise((resolve) => {
    dialog.replaceChildren(h('form', { method: 'dialog' }, h('h2', {}, title), h('p', {}, text),
      h('div.row', {}, h('button.main', { value: 'yes' }, action), h('button', { value: 'no' }, 'Cancel'))));
    dialog.returnValue = 'no';
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
    dialog.showModal();
  });
}

/** How far a reel is. The server works it out from the files. */
const STEPS = { script: 'Script', voices: 'Voices', picture: 'Picture', video: 'Video' };
const STAGES = { script: { done: 'Script written' }, voices: { done: 'Voices ready', part: 'Voices begun' }, picture: { done: 'Picture ready', part: 'Picture begun' }, video: { done: 'Video finished' } };
/** The last step that was reached, in two words. */
export const stage = (made) => STAGES[made.step]?.[made.steps[made.step]] ?? 'An idea';

const about = (made) => ({
  script: made.lines ? `${made.lines} lines` : 'not written yet',
  voices: made.steps.voices === 'done' ? 'all lines spoken' : made.spoken ? `${made.spoken} of ${made.lines} lines` : 'not spoken yet',
  picture: made.steps.picture === 'done' ? 'storyboard drawn' : made.steps.picture ? 'being built' : 'not drawn yet',
  video: made.draft ? 'finished, not uploaded yet' : 'not finished yet' });

export const bar = (made) => h('span.steps', { role: 'img', 'aria-label': stage(made) }, Object.keys(STEPS).map((step) => h(`i.${made.steps[step] || 'open'}`)));

export const steps = (made) => h('ol.made', {}, Object.entries(STEPS).map(([step, name]) => h(`li.${made.steps[step] || 'open'}`, {}, h('b', {}, name), ` ${about(made)[step]}`)));

const still = (reel) => reel.made?.still && h('img', { src: `/media/still/${reel.reel}.jpg?v=${reel.made.still}`, alt: '', loading: 'lazy' });

const smallCard = (reel) => h('span.cover.unfinished', {}, still(reel), h('span.far', {}, bar(reel.made), h('span.word', {}, stage(reel.made))));

const card = (reel) => h('div.player.unfinished', {}, still(reel), h('div.far', {}, h('p.head', {}, reel.made.draft ? 'Finished' : 'In the making'), steps(reel.made)));

/** All shots of a reel in one picture, if it was drawn. A press opens it large. */
export function storyboard(reel) {
  if (!reel.made?.sheet) return null;
  const src = `/media/sheet/${reel.reel}.jpg?v=${reel.made.sheet}`;
  return h('section', {}, h('h2', {}, 'Storyboard'), h('a', { href: src, target: '_blank' }, h('img.sheet', { src, alt: `The shots of “${reel.title}” in one picture. Opens large`, loading: 'lazy' })));
}

export const cover = (reel) => (reel.making ? smallCard(reel) : reel.version
  ? h('img.cover', { src: `/media/reel/${reel.reel}.jpg?v=${reel.version}`, alt: '', loading: 'lazy', width: '360', height: '640' })
  : h('span.cover.empty', {}, 'Preview is being made'));

const film = (reel, src, poster, more) => h('video.player', { src, poster, controls: true, playsInline: true, preload: 'metadata', 'aria-label': reel.title, ...more });

export const player = (reel, more = {}) => (reel.making
  ? (reel.made.draft ? film(reel, `/media/draft/${reel.reel}.mp4?v=${reel.made.draft}`, reel.made.still && `/media/still/${reel.reel}.jpg?v=${reel.made.still}`, more) : card(reel))
  : reel.version ? film(reel, `/media/reel/${reel.reel}.mp4?v=${reel.version}`, `/media/reel/${reel.reel}.jpg?v=${reel.version}`, more)
  : h('div.player.empty', {}, 'The preview is being made. ', reel.file && h('a', { href: reel.file }, 'Open the full file')));

export const STATUS = { posted: 'Posted', planned: 'Planned', held: 'On hold', missed: 'Missed', checking: 'Checking', making: 'In the making', finished: 'Finished, not in the plan' };

const kept = new Map();
/** A part of a page that is read when it is needed. What was read once shows at once, so a redraw of the page does not jump. */
export function later(path, version, fill) {
  const key = `${path}@${version}`, box = h('div.later');
  const show = (data) => box.replaceChildren(...[fill(data)].flat().filter(Boolean));
  const get = async () => {
    box.replaceChildren(h('p.note', {}, 'Reading…'));
    try {
      const reply = await fetch(path);
      if (reply.status === 401) return location.reload();
      const data = await reply.json();
      if (!reply.ok) throw new Error(data.error);
      kept.set(key, data);
      show(data);
    } catch (problem) {
      box.replaceChildren(h('p.note', {}, problem.message), h('button', { onclick: get }, 'Try again'));
    }
  };
  if (kept.has(key)) show(kept.get(key)); else get();
  return box;
}
