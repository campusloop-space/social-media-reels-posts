import { daily, ranking } from '../chart.js';
import { day, h, number, whenInText } from '../dom.js';

const COLUMNS = [['views', 'Views'], ['reach', 'Accounts reached'], ['likes', 'Likes'], ['comments', 'Comments'], ['saved', 'Saves'], ['shares', 'Shares'], ['watched', 'Watched']];
let days = 28, sorted = 'postedAt';

/** All posts with their numbers: the planned reels and what else is on the account. */
function posts(studio) {
  const ours = studio.board.reels.filter((r) => r.status === 'posted' && r.postedAt);
  return [...ours, ...studio.board.others].map((p) => ({
    ...p, ...p.numbers,
    // Average watch time comes in milliseconds. The share needs the length, which is known for the planned reels only.
    watched: p.numbers?.ig_reels_avg_watch_time && p.seconds ? p.numbers.ig_reels_avg_watch_time / 10 / p.seconds : null,
    average: p.numbers?.ig_reels_avg_watch_time / 1000,
  }));
}

const total = (rows) => rows.reduce((t, r) => t + r.value, 0);

export function numbers(studio) {
  const { account } = studio.board;
  if (!account.at) return [h('h1', {}, 'Numbers'), h('p.wait', {}, 'The first numbers are being read from Instagram. This takes about two minutes.')];
  const [reach, follows] = [account.reach.slice(-days), account.follows.slice(-days)];
  const since = new Date(Date.now() - days * 86400000);
  const all = posts(studio);
  const recent = all.filter((p) => new Date(p.postedAt) > since);
  const best = recent.filter((p) => p.views).sort((a, b) => b.views - a.views).slice(0, 12).map((p) => ({ ...p, value: p.views }));
  return [
    h('h1', {}, 'Numbers'),
    h('div.filters', {}, h('label', {}, 'Period', h('select', { onchange: (e) => { days = Number(e.target.value); e.target.blur(); studio.redraw(); } },
      [[7, 'Last 7 days'], [28, 'Last 28 days']].map(([value, text]) => h('option', { value: String(value), selected: value === days }, text)))),
    h('p.note', {}, `Read from Instagram ${whenInText(account.at)}.`)),
    h('dl.figures', {}, [
      ['Followers', account.followers, `${total(follows)} new in this period`], ['Accounts reached', total(reach), 'day by day, added up'],
      ['Posts', recent.length, 'in this period'], ['Views', recent.reduce((t, p) => t + (p.views ?? 0), 0), 'of the reels posted in this period'],
    ].map(([name, value, note]) => h('div', {}, h('dt', {}, name), h('dd', {}, h('b', {}, number(value)), h('span', {}, note))))),
    h('div.charts', {}, reach.length > 0 && daily('Accounts reached per day', reach, 'violet', 'accounts'), follows.length > 0 && daily('New followers per day', follows, 'pink', 'new followers')),
    best.length > 0 && ranking('Most viewed reels of this period', best, studio.open),
    h('section', {}, h('h2', {}, 'All posts'), table(studio, all)),
  ];
}

function table(studio, all) {
  const body = h('tbody');
  const heads = [['postedAt', 'Posted'], ...COLUMNS].map(([key, text]) => h('th', { scope: 'col' }, h('button.plain', { onclick: () => { sorted = key; fill(); } }, text)));
  const fill = () => {
    heads.forEach((th, i) => th.setAttribute('aria-sort', ['postedAt', ...COLUMNS.map(([k]) => k)][i] === sorted ? 'descending' : 'none'));
    const value = (p) => (sorted === 'postedAt' ? Date.parse(p.postedAt) : p[sorted] ?? -1);
    body.replaceChildren(...[...all].sort((a, b) => value(b) - value(a)).map((p) => h('tr', {},
      h('th', { scope: 'row' }, p.reel ? h('button.plain', { onclick: () => studio.open(p.reel) }, p.title) : h('a', { href: p.link, target: '_blank', rel: 'noopener' }, p.title)),
      h('td', {}, day(p.postedAt)), COLUMNS.map(([key]) => h('td', {}, key !== 'watched' ? number(p[key]) : p.watched ? `${Math.round(p.watched)}%` : p.average ? `${p.average.toFixed(1)} s` : '–')))));
  };
  fill();
  return [h('p.note', {}, 'Watched is how much of a reel people see on average. For older reels it is the average time.'),
    h('div.scroll', { tabIndex: 0, role: 'region', 'aria-label': 'All posts' }, h('table.posts', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Post'), heads)), body))];
}
