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

export const cover = (reel) => (reel.version
  ? h('img.cover', { src: `/media/reel/${reel.reel}.jpg?v=${reel.version}`, alt: '', loading: 'lazy', width: '360', height: '640' })
  : h('span.cover.empty', {}, 'Preview is being made'));

export const player = (reel, more = {}) => (reel.version
  ? h('video.player', { src: `/media/reel/${reel.reel}.mp4?v=${reel.version}`, poster: `/media/reel/${reel.reel}.jpg?v=${reel.version}`, controls: true, playsInline: true, preload: 'metadata', 'aria-label': reel.title, ...more })
  : h('div.player.empty', {}, 'The preview is being made. ', h('a', { href: reel.file }, 'Open the full file')));

export const STATUS = { posted: 'Posted', planned: 'Planned', held: 'On hold', missed: 'Missed', checking: 'Checking' };
