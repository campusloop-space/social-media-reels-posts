import { cover, day, dayKey, h, number, STATUS, time } from '../dom.js';

const PERIODS = ['09:35', '13:05', '18:05', '21:05'];
const SHOW = { all: 'Everything', coming: 'Still to come', ready: 'Ready to go out', making: 'In the making', posted: 'Posted', held: 'On hold or missed', changed: 'Changed by you' };
const KINDS = { all: ['All', () => true], series: ['Series', (r) => r.kind === 'series'], story: ['Stories', (r) => r.kind === 'story'], aura: ['Aura', (r) => r.kind === 'aura'], event: ['Events', (r) => r.event] };
let chosen = 'coming', kind = 'all', searched = '';

const fits = {
  all: () => true, coming: (r) => r.status !== 'posted', posted: (r) => r.status === 'posted', ready: (r) => r.status === 'planned', making: (r) => r.making, held: (r) => ['held', 'missed', 'checking'].includes(r.status),
  changed: (r) => r.at !== r.plannedAt || r.caption !== r.plannedCaption || r.status === 'held',
};

/** The column of a reel. One that went out between two times stands in the nearest column before the next one. */
const period = (r) => { const hour = Number(time(r.at).slice(0, 2)); return hour < 11 ? 0 : hour < 16 ? 1 : hour < 20 ? 2 : 3; };

/** The plan as a class timetable: a row for each day, a column for each time. */
export function timetable(studio) {
  const body = h('tbody'), chips = h('div.row.kinds', { role: 'group', 'aria-label': 'Kind of reel' });
  const taken = new Set(studio.board.reels.map((r) => Date.parse(r.at)));
  // Empty slots show only where nothing is filtered out.
  const free = (key, i) => { if (kind !== 'all' || searched || !['all', 'coming'].includes(chosen)) return false; const at = Date.parse(`${key}T${PERIODS[i]}:00+05:30`); return at > Date.now() && !taken.has(at); };
  const fill = () => {
    const words = searched.toLowerCase().split(/\s+/).filter(Boolean);
    const listed = studio.board.reels.filter((r) => fits[chosen](r) && words.every((w) => `${r.title} ${r.caption} ${r.mood} ${r.event ?? ''}`.toLowerCase().includes(w)));
    const found = listed.filter(KINDS[kind][1]);
    chips.replaceChildren(...Object.entries(KINDS).map(([key, [text, fit]]) => h('button.chip', { 'aria-pressed': String(key === kind), onclick: () => { kind = key; fill(); chips.querySelector('[aria-pressed=true]').focus(); } }, `${text} ${listed.filter(fit).length}`)));
    const days = Map.groupBy ? Map.groupBy(found, (r) => dayKey(r.at)) : found.reduce((map, r) => map.set(dayKey(r.at), [...(map.get(dayKey(r.at)) ?? []), r]), new Map());
    body.replaceChildren(...[...days].map(([key, list]) => h(`tr${key === dayKey(Date.now()) ? '.now' : ''}`, {}, h('th', { scope: 'row' }, day(list[0].at)),
      PERIODS.map((hour, i) => { const here = list.filter((r) => period(r) === i); return h('td', {}, h('span.clock', {}, hour), here.length ? here.map((r) => lesson(studio, r)) : free(key, i) && h('span.free', {}, 'Free')); }))));
    if (!days.size) body.replaceChildren(h('tr', {}, h('td.none', { colSpan: 5 }, 'No reel fits. Choose another filter or change the search.')));
  };
  fill();
  return [
    h('h1', {}, 'Timetable'),
    h('div.filters', {},
      h('label', {}, 'Show', h('select', { onchange: (e) => { chosen = e.target.value; fill(); } }, Object.entries(SHOW).map(([value, text]) => h('option', { value, selected: value === chosen }, text)))),
      h('label', {}, 'Search', h('input', { type: 'search', value: searched, placeholder: 'Title, caption or mood', oninput: (e) => { searched = e.target.value; fill(); } }))), chips,
    h('table.timetable', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Day'), PERIODS.map((p) => h('th', { scope: 'col' }, p)))), body),
  ];
}

function lesson(studio, r) {
  const marks = [
    studio.board.next?.reel === r.reel && h('span.tag.next', {}, 'Next'),
    r.status === 'posted' && h('span.tag.posted', {}, r.numbers ? `${number(r.numbers.views)} views` : 'Posted'),
    r.event && h('span.tag', {}, r.event),
    ['held', 'missed', 'checking', 'making'].includes(r.status) && h(`span.tag.${r.status}`, {}, STATUS[r.status]),
    r.at !== r.plannedAt && h('span.tag', {}, 'Moved'),
    r.caption !== r.plannedCaption && h('span.tag', {}, 'New caption'),
  ];
  return h(`button.lesson.${r.status}`, { onclick: () => studio.open(r.reel) }, cover(r),
    h('span', {}, !PERIODS.includes(time(r.at)) && h('span.time', {}, `${time(r.at)} `), h('span.name', {}, r.title), h('span.tags', {}, marks)));
}
