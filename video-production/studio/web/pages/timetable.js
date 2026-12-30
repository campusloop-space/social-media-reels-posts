import { cover, day, dayKey, h, number, STATUS, time } from '../dom.js';

const PERIODS = ['13:05', '18:05', '21:05'];
const SHOW = { all: 'Everything', coming: 'Still to come', posted: 'Posted', held: 'On hold or missed', series: 'ROOM 217', changed: 'Changed by you' };
let chosen = 'coming', searched = '';

const fits = {
  all: () => true, coming: (r) => r.status !== 'posted', posted: (r) => r.status === 'posted', held: (r) => ['held', 'missed', 'checking'].includes(r.status),
  series: (r) => r.season, changed: (r) => r.at !== r.plannedAt || r.caption !== r.plannedCaption || r.status === 'held',
};

const period = (r) => { const hour = Number(time(r.at).slice(0, 2)); return hour < 16 ? 0 : hour < 20 ? 1 : 2; };

/** The plan as a class timetable: a row for each day, a column for each time. */
export function timetable(studio) {
  const body = h('tbody');
  const fill = () => {
    const words = searched.toLowerCase().split(/\s+/).filter(Boolean);
    const found = studio.board.reels.filter((r) => fits[chosen](r) && words.every((w) => `${r.title} ${r.caption} ${r.mood}`.toLowerCase().includes(w)));
    const days = Map.groupBy ? Map.groupBy(found, (r) => dayKey(r.at)) : found.reduce((map, r) => map.set(dayKey(r.at), [...(map.get(dayKey(r.at)) ?? []), r]), new Map());
    body.replaceChildren(...[...days].map(([key, list]) => h(`tr${key === dayKey(Date.now()) ? '.now' : ''}`, {}, h('th', { scope: 'row' }, day(list[0].at)),
      PERIODS.map((_, i) => h('td', {}, list.filter((r) => period(r) === i).map((r) => lesson(studio, r)))))));
    if (!days.size) body.replaceChildren(h('tr', {}, h('td.none', { colSpan: 4 }, 'No reel fits. Choose another filter or change the search.')));
  };
  fill();
  return [
    h('h1', {}, 'Timetable'),
    h('div.filters', {},
      h('label', {}, 'Show', h('select', { onchange: (e) => { chosen = e.target.value; fill(); } }, Object.entries(SHOW).map(([value, text]) => h('option', { value, selected: value === chosen }, text)))),
      h('label', {}, 'Search', h('input', { type: 'search', value: searched, placeholder: 'Title, caption or mood', oninput: (e) => { searched = e.target.value; fill(); } }))),
    h('table.timetable', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Day'), PERIODS.map((p) => h('th', { scope: 'col' }, p)))), body),
  ];
}

function lesson(studio, r) {
  const marks = [
    studio.board.next?.reel === r.reel && h('span.tag.next', {}, 'Next'),
    r.status === 'posted' && h('span.tag.posted', {}, r.numbers ? `${number(r.numbers.views)} views` : 'Posted'),
    ['held', 'missed', 'checking'].includes(r.status) && h(`span.tag.${r.status}`, {}, STATUS[r.status]),
    r.at !== r.plannedAt && h('span.tag', {}, 'Moved'),
    r.caption !== r.plannedCaption && h('span.tag', {}, 'New caption'),
  ];
  return h(`button.lesson.${r.status}`, { onclick: () => studio.open(r.reel) }, cover(r),
    h('span', {}, !PERIODS.includes(time(r.at)) && h('span.time', {}, `${time(r.at)} `), h('span.name', {}, r.title), h('span.tags', {}, marks)));
}
