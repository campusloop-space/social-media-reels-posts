// Who says what in a reel, with the shots beside it.
import { h, later } from './dom.js';
import { rich } from './text.js';

let withShots = matchMedia('(min-width: 60rem)').matches;

const shot = (s) => h('li', {}, h('p', {}, s.see), s.joke && h('p', {}, h('b', {}, 'The joke: '), s.joke),
  h('p.note', {}, [s.where.join(', '), s.sound && `Sound: ${s.sound}`].filter(Boolean).join('. ')));

function line(l, shots) {
  return h('li', {}, h(`p.who${l.narrator ? '.narrator' : ''}`, {}, l.who),
    h('div.said', {}, h('p.text', {}, rich(l.text)), l.english && h('p.note', {}, 'In English: ', rich(l.english)), l.feel && h('p.note', {}, l.feel)),
    withShots && h('ul.shots', {}, shots.filter((s) => s.line === l.id).map(shot)));
}

function sheet({ lines, shots }) {
  const list = h('ol.script');
  const fill = () => { list.className = `script${withShots ? ' both' : ''}`; list.replaceChildren(...lines.map((l) => line(l, shots))); };
  fill();
  return [h('div.row', {}, h('p.note', {}, `${lines.length} lines${shots.length ? `, ${shots.length} shots` : ''}`),
    shots.length > 0 && h('label.check', {}, h('input', { type: 'checkbox', checked: withShots, onchange: (e) => { withShots = e.target.checked; fill(); } }), 'Show the shots')), list];
}

/** The script of a reel. `more` gets the rest of the answer: what is planted, and what the episode hangs on. */
export const script = (reel, version, more = () => []) => later(`/api/script/${reel}`, version, (data) => [...more(data), h('section', {}, h('h2', {}, 'Script'), sheet(data))]);
