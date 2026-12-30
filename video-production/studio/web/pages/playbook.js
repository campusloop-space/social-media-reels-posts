import { h, later, number } from '../dom.js';
import { blocks, chapters } from '../text.js';

const HOUR = 3600000, MOST = 5, GAP = 2, TAGS = 5;

const figure = (name, value, note) => h('div', {}, h('dt', {}, name), h('dd', {}, h('b', {}, value), h('span', {}, note)));

/** How the account keeps the rules right now. */
function kept(studio) {
  const { reels, others } = studio.board;
  const posts = [...reels.filter((r) => r.postedAt), ...others].map((p) => ({ ...p, ago: (Date.now() - Date.parse(p.postedAt)) / HOUR }));
  const last = Math.min(...posts.map((p) => p.ago));
  const loud = reels.filter((r) => r.status !== 'posted' && (r.caption.match(/#\w+/g) ?? []).length > TAGS);
  const held = posts.filter((p) => p.numbers?.ig_reels_avg_watch_time).sort((a, b) => b.numbers.ig_reels_avg_watch_time - a.numbers.ig_reels_avg_watch_time)[0];
  return h('section', {}, h('h2', {}, 'Right now'), h('dl.figures', {},
    figure('Posts in the last 24 hours', number(posts.filter((p) => p.ago < 24).length), `of ${MOST} at most`),
    Number.isFinite(last) && figure('Since the last post', last < 48 ? `${Math.floor(last)} h ${Math.round((last % 1) * 60)} min` : `${Math.floor(last / 24)} days`, last < GAP ? `the next one waits for ${GAP} hours` : `more than the ${GAP} hours needed`),
    figure('Too many hashtags', number(loud.length), loud.length ? [...loud.slice(0, 3).map((r) => h('button.plain', { onclick: () => studio.open(r.reel) }, r.title))] : `every planned caption has ${TAGS} or fewer`),
    held && figure('Watched longest', `${Math.round(held.numbers.ig_reels_avg_watch_time / 1000)} s`, `on average, “${held.title}”`)));
}

export function playbook(studio) {
  if (!studio.board.playbook) return [h('h1', {}, 'Playbook'), h('p.wait', {}, 'The playbook is not written yet. It belongs in plan/PLAYBOOK.md.')];
  return [later('/api/playbook', studio.board.playbook, ({ text }) => {
    const { title, start, parts } = chapters(text);
    const [rules, ...rest] = parts;
    const chapter = ({ name, text: body }) => h('section', {}, h('h2', {}, name), blocks(body));
    return [h('header.top', {}, h('h1', {}, title), blocks(start)), kept(studio), rules && h('div.rules', {}, chapter(rules)), h('div.chapters', {}, rest.map(chapter))];
  })];
}
