import { confirm, dayKey, h, number, player, send, STATUS, steps, storyboard, time, toast, when } from '../dom.js';
import { script } from '../script.js';

const dialog = document.querySelector('#reel');
const TIMES = ['09:35', '13:05', '18:05', '21:05'];
const FACTS = [['views', 'Views'], ['reach', 'Accounts reached'], ['likes', 'Likes'], ['comments', 'Comments'], ['saved', 'Saves'], ['shares', 'Shares']];

export async function hold(studio, reel) {
  const on = reel.status !== 'held';
  if (on && reel.season && !await confirm('Hold this episode?', 'The episodes after it wait too, so that the story stays in order.', 'Hold')) return false;
  return act(studio, () => send('hold', { reel: reel.reel, hold: on }), on ? 'On hold.' : 'Off hold.');
}

export async function postNow(studio, reel) {
  if (!await confirm('Post this reel now?', `“${reel.title}” goes public on @campusloop.space in a few minutes. You can only delete it in the Instagram app.`, 'Post now')) return false;
  return act(studio, () => send('post', { reel: reel.reel }), 'Posting started. The result shows on Today.');
}

async function act(studio, work, text) {
  try {
    const answer = await work();
    await studio.changed(typeof text === 'function' ? text(answer) : text);
    return true;
  } catch (problem) {
    toast(problem.message, true);
    return false;
  }
}

export function closeReel() { if (dialog.open) dialog.close(); }
dialog.addEventListener('close', () => dialog.replaceChildren());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

export function openReel(studio, name) {
  document.querySelectorAll('video').forEach((v) => v.pause());
  fill(studio, name);
  if (!dialog.open) dialog.showModal();
}

function fill(studio, name) {
  const r = studio.find(name);
  const again = () => { if (dialog.open) fill(studio, name); };
  const open = r.status !== 'posted';
  const at = dialog.scrollTop;
  dialog.replaceChildren(
    h('header', {}, h('h2', {}, r.title), h('button', { onclick: () => dialog.close() }, 'Close')),
    h('div.body', {}, player(r), h('div.side', {},
      h('p', {}, h(`span.tag.${r.status}`, {}, STATUS[r.status]), ` ${r.status === 'posted' && r.postedAt ? when(r.postedAt) : when(r.at)}`),
      r.at !== r.plannedAt && open && h('p.note', {}, `First planned for ${when(r.plannedAt)}.`),
      r.making && h('p.note', {}, 'The poster passes it by until its video is finished.'), r.making && r.made.draft && steps(r.made),
      r.numbers && h('dl.facts', {}, FACTS.map(([key, text]) => h('div', {}, h('dt', {}, text), h('dd', {}, number(r.numbers[key])))),
        r.seconds && r.numbers.ig_reels_avg_watch_time && h('div', {}, h('dt', {}, 'Watched'), h('dd', {}, `${Math.round(r.numbers.ig_reels_avg_watch_time / 10 / r.seconds)}% of ${Math.round(r.seconds)} s`))),
      open && h('div.row', {}, h('button', { onclick: async () => { if (await hold(studio, r)) again(); } }, r.status === 'held' ? 'Take off hold' : 'Hold'),
        !r.making && h('button', { disabled: r.status === 'held' || studio.board.job?.running, onclick: async () => { if (await postNow(studio, r)) again(); } }, 'Post now')),
      open && slots(studio, r, again), captionForm(studio, r, again), links(studio, r)), words(studio, r)));
  dialog.scrollTop = at;
}

function slots(studio, r, again) {
  const taken = new Map(studio.board.reels.filter((x) => x.reel !== r.reel).map((x) => [x.at, x]));
  const last = Math.max(...studio.board.reels.map((x) => Date.parse(x.at)));
  const days = [];
  for (let t = Date.now(); t < last + 7 * 86400000; t += 86400000) days.push(dayKey(t));
  const slot = (key, hour) => `${key}T${hour}:00+05:30`;
  const note = h('p.note', { role: 'status' });
  const form = h('form.move', { onsubmit: async (e) => {
    e.preventDefault();
    const done = await act(studio, () => send('move', { reel: r.reel, at: value() }), (a) => (a.swapped ? `Moved. “${a.swapped}” took the old slot.` : 'Moved.'));
    if (done) again();
  } },
  h('label', {}, 'Day', h('select', { name: 'day' }, days.map((key) => h('option', { value: key, selected: key === dayKey(r.at) }, when(slot(key, '12:00')).split(', ').slice(0, -1).join(', '))))),
  h('label', {}, 'Time', h('select', { name: 'hour' }, TIMES.map((t) => h('option', { value: t, selected: t === time(r.at) }, t)))), h('button', {}, 'Move'));
  const value = () => slot(form.elements.day.value, form.elements.hour.value);
  const tell = () => {
    const there = taken.get(value());
    form.querySelector('button').disabled = value() === r.at || Date.parse(value()) < Date.now();
    note.textContent = value() === r.at ? '' : Date.parse(value()) < Date.now() ? 'That slot is over.' : there ? `“${there.title}” is there. The two change places.` : 'This slot is free.';
  };
  form.addEventListener('change', tell);
  tell();
  return h('section', {}, h('h3', {}, 'Slot'), form, note, r.season && h('p.note', {}, 'The episodes go out in order, one a day at the same hour.'));
}

function captionForm(studio, r, again) {
  if (r.captionLocked) return h('section', {}, h('h3', {}, 'Caption'), h('p.caption', {}, r.caption), r.status !== 'posted' && h('p.note', {}, 'It was already sent once, so the caption stays.'));
  const box = h('textarea', { name: 'caption', rows: '10', maxlength: '2200', 'aria-label': 'Caption' });
  box.value = r.caption;
  const count = h('span.note', {});
  const save = h('button.main', {}, 'Save caption');
  const tell = () => { count.textContent = `${box.value.length} of 2200`; save.disabled = box.value.trim() === r.caption; };
  box.addEventListener('input', tell);
  tell();
  const store = async (caption, text) => { if (await act(studio, () => send('caption', { reel: r.reel, caption }), text)) again(); };
  return h('section', {}, h('h3', {}, 'Caption'), h('form', { onsubmit: (e) => { e.preventDefault(); store(box.value, 'Caption saved.'); } }, box,
    h('div.row', {}, save, r.caption !== r.plannedCaption && h('button', { type: 'button', onclick: () => store(null, 'The planned caption is back.') }, 'Bring the planned one back'), count)));
}

/** The address of an episode's own page. */
function episodePage(studio, r) {
  const show = studio.board.series.find((s) => s.episodes.some((e) => e.reel === r.reel));
  return show && `#series/${show.id}/s${r.season}e${r.episode}`;
}

/** The script of a reel in the making. An episode has its own page for that. */
function words(studio, r) {
  if (!r.making || !r.made.lines || episodePage(studio, r)) return null;
  return h('div.words', {}, storyboard(r), script(r.reel, JSON.stringify(r.made)));
}

function links(studio, r) {
  const names = new Map(studio.board.music.map((t) => [t.id, t.title])), page = episodePage(studio, r);
  return h('section', {}, h('h3', {}, 'More'), h('ul.links', {},
    r.link && h('li', {}, h('a', { href: r.link, target: '_blank', rel: 'noopener' }, 'Open on Instagram')),
    page && h('li', {}, h('a', { href: page }, 'Open the page of this episode')),
    !r.making && h('li', {}, h('a', { href: r.file }, 'Download in full quality')),
    h('li', {}, h('a', { href: `#watch/${r.reel}` }, 'Watch from here')),
    r.tracks.length > 0 && h('li', {}, `Music: ${r.tracks.map((t) => names.get(t) ?? t).join(', ')}`), h('li.note', {}, `Mood: ${r.mood}. Name: ${r.reel}`)));
}
