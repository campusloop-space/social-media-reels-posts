import { h, number } from './dom.js';

const nice = (max) => {
  const step = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  return [1, 2, 4, 6, 8, 10].map((n) => n * step).find((top) => top >= max && top % 2 === 0) ?? 10 * step;
};
const short = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** One column per day. Point at a day, or use the arrow keys, to read it. The table holds the same numbers. */
export function daily(title, rows, tone, noun) {
  const top = nice(Math.max(...rows.map((r) => r.value), 1));
  const tip = h('output.tip', { hidden: true });
  const columns = rows.map((r) => {
    const bar = h('i');
    bar.style.height = `${(r.value / top) * 100}%`;
    return h('span.column', {}, bar);
  });
  let active = -1;
  const show = (index) => {
    active = Math.max(0, Math.min(rows.length - 1, index));
    columns.forEach((c, i) => c.classList.toggle('on', i === active));
    tip.hidden = false;
    tip.replaceChildren(h('b', {}, rows[active].value.toLocaleString('en-IN')), ` ${noun}, ${short(rows[active].day)}`);
    tip.style.setProperty('--at', `${((active + 0.5) / rows.length) * 100}%`);
    tip.classList.toggle('left', active > rows.length / 2);
  };
  const clear = () => { tip.hidden = true; columns.forEach((c) => c.classList.remove('on')); };
  const plot = h('div.plot', {
    tabIndex: 0, role: 'img', 'aria-label': `${title}: one column per day, highest ${Math.max(...rows.map((r) => r.value))}. The table below has every number.`,
    onpointermove: (e) => { const box = plot.getBoundingClientRect(); show(Math.floor(((e.clientX - box.left) / box.width) * rows.length)); },
    onpointerleave: clear, onblur: clear, onfocus: () => show(rows.length - 1),
    onkeydown: (e) => { const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (move) { e.preventDefault(); show(active + move); } },
  }, columns, tip);
  return h(`figure.chart.${tone}`, {}, h('figcaption', {}, title),
    h('div.frame', {}, h('div.scale', { 'aria-hidden': 'true' }, [top, top / 2, 0].map((n) => h('span', {}, number(n)))), plot),
    h('div.ends', { 'aria-hidden': 'true' }, h('span', {}, short(rows[0].day)), h('span', {}, short(rows.at(-1).day))),
    h('details', {}, h('summary', {}, 'Show as a table'), h('table', {}, h('tbody', {}, [...rows].reverse().map((r) => h('tr', {}, h('th', { scope: 'row' }, short(r.day)), h('td', {}, r.value.toLocaleString('en-IN'))))))));
}

/** One bar per reel, longest first. */
export function ranking(title, rows, open) {
  const top = Math.max(...rows.map((r) => r.value), 1);
  return h('figure.chart.violet.ranking', {}, h('figcaption', {}, title), h('ol', {}, rows.map((r) => {
    const bar = h('i');
    bar.style.width = `${(r.value / top) * 100}%`;
    return h('li', {}, r.reel ? h('button.plain', { onclick: () => open(r.reel) }, r.title) : h('a', { href: r.link, target: '_blank', rel: 'noopener' }, r.title),
      h('span.bar', {}, bar, h('b', {}, number(r.value))));
  })));
}
