import { bar, cover, day, dayKey, h, number, player, stage, STATUS, time, until, when, whenInText } from '../dom.js';
import { hold, postNow } from './reel.js';

const TIMES = ['09:35', '13:05', '18:05', '21:05'], DAYS_AHEAD = 5;
const DONE = { idea: 'an idea', script: 'a script', voices: 'voices', picture: 'a picture', video: 'a finished video' };
const sum = (rows, days) => rows.slice(-days).reduce((total, r) => total + r.value, 0);

export function today(studio) {
  const { next, reels, problems, account, job } = studio.board;
  return [
    job && working(job, studio),
    problems.length > 0 && h('ul.problems', {}, problems.map((p) => h('li', {}, p.reel ? h('button.plain', { onclick: () => studio.open(p.reel) }, p.text) : p.text))),
    next ? onAir(studio, next) : h('section.quiet', {}, h('h1', {}, studio.board.paused ? 'Posting is switched off' : 'Nothing is planned'),
      h('p', {}, studio.board.paused ? 'Your reels wait until you switch it on.' : 'No reel goes out in the next days.'), h('a.button.main', { href: '#controls' }, 'Open controls')),
    h('section', {}, h('h2', {}, 'Today and tomorrow'), h('div.strip', {}, soon(reels).map((r) => slot(studio, r, next)))),
    production(studio),
    h('section', {}, h('h2', {}, 'The account'), h('dl.figures', {},
      figure('Followers', account.followers, `${sum(account.follows, 7)} new in 7 days`),
      figure('Accounts reached', account.reach.length ? sum(account.reach, 7) : null, 'last 7 days, day by day'),
      figure('Views of planned reels', reels.reduce((total, r) => total + (r.numbers?.views ?? 0), 0), `${reels.filter((r) => r.status === 'posted').length} of ${reels.length} posted`)),
      account.at && h('p.note', {}, `Read from Instagram ${whenInText(account.at)}. `, h('a', { href: '#numbers' }, 'See all numbers'))),
  ];
}

const figure = (name, value, note) => h('div', {}, h('dt', {}, name), h('dd', {}, h('b', {}, number(value)), h('span', {}, note)));

function working(job, studio) {
  const title = studio.find(job.reel)?.title;
  if (job.running) return h('p.job', { role: 'status' }, job.kind === 'post' ? `“${title}” is being posted. This takes a few minutes.` : 'Test run: the poster checks the connection. Nothing is posted.');
  return h(`p.job${job.good || job.text.endsWith('nothing to post') ? '.good' : ''}`, {}, job.kind === 'post' ? `“${title}”: ${job.text}` : `Test run: ${tested(job.text, studio)}`);
}

function tested(text, studio) {
  const next = studio.find(text.match(/^would post \d+ (\S+)/)?.[1]);
  if (next) return `the connection to Instagram works. “${next.title}” would go out now.`;
  return text.endsWith('nothing to post') ? 'the connection to Instagram works. No reel is due right now.' : text;
}

function soon(reels) {
  const days = [0, 1].map((n) => dayKey(Date.now() + n * 86400000));
  return reels.filter((r) => days.includes(dayKey(r.at)));
}

function onAir(studio, next) {
  const reel = studio.find(next.reel);
  // The poster starts a few minutes before the slot, so the slot is the time to show.
  const at = next.late ? next.at : reel.at;
  const left = h('span.left', {}, until(at));
  const tick = setInterval(() => { if (left.isConnected) left.textContent = until(at); else clearInterval(tick); }, 20000);
  return h('section.onair', {},
    player(reel),
    h('div.about', {},
      h('h1', {}, `${day(at)} at ${time(at)}`, ' ', left),
      h('p.title', {}, reel.title),
      next.late && h('p.note', {}, `It missed its slot (${when(reel.at)}), so it goes out at the next free start.`),
      h('p.caption', {}, reel.caption),
      h('div.row', {}, h('button.main', { onclick: () => studio.open(reel.reel) }, 'Edit or move'),
        h('button', { onclick: () => hold(studio, reel) }, 'Hold'), h('button', { onclick: () => postNow(studio, reel) }, 'Post now'))));
}

function slot(studio, reel, next) {
  const isNext = next?.reel === reel.reel;
  return h(`button.slot.${reel.status}${isNext ? '.next' : ''}`, { onclick: () => studio.open(reel.reel) }, cover(reel),
    h('span.time', {}, `${day(reel.at)} ${time(reel.at)}`), h('span.name', {}, reel.title),
    h('span.state', {}, reel.status === 'posted' ? `${number(reel.numbers?.views)} views` : isNext ? 'Next' : STATUS[reel.status]));
}

/** The next days as a small line: what is ready, what is in the making, and what is empty. */
function production(studio) {
  const { production: line, reels, next } = studio.board;
  const needed = studio.find(line.needed), there = new Map(reels.map((r) => [Date.parse(r.at), r]));
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => dayKey(Date.now() + i * 86400000));
  const cell = (key, hour) => {
    const at = Date.parse(`${key}T${hour}:00+05:30`), r = there.get(at);
    if (!r) return h(`span.cell.${at > Date.now() ? 'free' : 'over'}`, {}, h('span.time', {}, hour), h('span.word', {}, at > Date.now() ? 'Free' : '–'));
    return h(`button.cell.${r.status}${next?.reel === r.reel ? '.next' : ''}`, { onclick: () => studio.open(r.reel), title: r.title }, h('span.time', {}, hour),
      r.making ? bar(r.made) : h('span.word', {}, r.status === 'planned' ? 'Ready' : STATUS[r.status]), h('span.name', {}, r.title));
  };
  const parts = Object.keys(DONE).filter((k) => line.steps[k]).map((k) => `${line.steps[k]} with ${DONE[k]}`);
  return h('section.production', {}, h('h2', {}, 'Production line'),
    h('ol.line', {}, days.map((key) => h('li', {}, h('b', {}, day(`${key}T12:00:00+05:30`)), TIMES.map((hour) => cell(key, hour))))),
    h('dl.figures', {}, figure('Ready ahead', line.ready, 'finished, waiting for their slot'), figure('In the making', line.making, parts.join(', ') || 'nothing is unfinished'),
      figure('Empty slots', line.freeCount, line.free.length ? `next: ${line.free.map(whenInText).join('; ')}` : 'every slot of the plan has a reel')),
    needed && h('p', {}, 'Needed first: ', h('button.plain', { onclick: () => studio.open(needed.reel) }, needed.title), `. ${stage(needed.made)}, planned for ${whenInText(needed.at)}.`));
}
