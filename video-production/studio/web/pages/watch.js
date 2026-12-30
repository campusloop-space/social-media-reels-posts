import { cover, h, player, STATUS, when } from '../dom.js';

const LISTS = {
  room: ['ROOM 217', (r) => r.season], stories: ['Other reels', (r) => !r.season], posted: ['Posted', (r) => r.status === 'posted'], all: ['All reels', () => true],
};
let list = 'room', onward = localStorage.getItem('onward') !== 'no';

/** Every reel, one after the other. Arrow keys or a swipe change the reel. */
export function watch(studio, wanted) {
  if (wanted && !LISTS[list][1](studio.find(wanted) ?? {})) list = 'all';
  const reels = studio.board.reels.filter(LISTS[list][1]);
  const stage = h('div.stage'), items = h('ol.queue');
  let index = Math.max(0, reels.findIndex((r) => r.reel === wanted));

  const show = (to, play) => {
    if (!reels[to]) return;
    index = to;
    const r = reels[index];
    const video = player(r, { autoplay: play, onended: () => onward && show(index + 1, true) });
    stage.replaceChildren(video, h('div.about', {}, h('h2', {}, r.title), h('p.note', {}, `${STATUS[r.status]}, ${when(r.at)}`),
      h('div.row', {}, h('button', { disabled: index === 0, onclick: () => show(index - 1, true) }, 'Previous'), h('button', { disabled: index === reels.length - 1, onclick: () => show(index + 1, true) }, 'Next'),
        h('button', { onclick: () => { video.pause?.(); studio.open(r.reel); } }, 'Edit or move'))));
    [...items.querySelectorAll('button')].forEach((b, i) => { if (i === index) { b.setAttribute('aria-current', 'true'); if (play) b.scrollIntoView({ block: 'nearest' }); } else b.removeAttribute('aria-current'); });
    history.replaceState(null, '', `#watch/${r.reel}`);
  };

  let season;
  items.append(...reels.flatMap((r, i) => {
    const heading = list === 'room' && r.season !== season && h('li.season', {}, h('h2', {}, `Season ${r.season}`));
    season = r.season;
    return [heading, h('li', {}, h('button', { onclick: () => { show(i, true); stage.scrollIntoView({ block: 'nearest' }); } }, cover(r),
      h('span', {}, h('span.name', {}, r.season && list === 'room' ? `${r.episode}. ${r.title.split(': ').slice(1).join(': ')}` : r.title), h('span.note', {}, when(r.at)))))].filter(Boolean);
  }));

  let start;
  stage.addEventListener('touchstart', (e) => { start = e.touches[0]; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const [x, y] = [e.changedTouches[0].clientX - start.clientX, e.changedTouches[0].clientY - start.clientY];
    if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) show(index + (x < 0 ? 1 : -1), true);
  });
  const keys = (e) => {
    if (!stage.isConnected) return removeEventListener('keydown', keys);
    const move = { ArrowDown: 1, ArrowUp: -1, j: 1, k: -1 }[e.key];
    if (move && !e.target.closest('input, select, textarea, dialog')) { e.preventDefault(); show(index + move, true); }
  };
  addEventListener('keydown', keys);

  show(index, false);
  return [
    h('h1', {}, 'Watch'),
    h('div.filters', {},
      h('label', {}, 'List', h('select', { onchange: (e) => { list = e.target.value; history.replaceState(null, '', '#watch'); studio.redraw(); } }, Object.entries(LISTS).map(([value, [text]]) => h('option', { value, selected: value === list }, text)))),
      h('label.check', {}, h('input', { type: 'checkbox', checked: onward, onchange: (e) => { onward = e.target.checked; localStorage.setItem('onward', onward ? 'yes' : 'no'); } }), 'Play the next one by itself')),
    h('div.cinema', {}, stage, items),
  ];
}
