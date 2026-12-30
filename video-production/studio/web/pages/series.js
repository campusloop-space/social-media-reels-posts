import { cover, h, number, player, stage, STATUS, storyboard, when, whenInText } from '../dom.js';
import { script } from '../script.js';
import { blocks, labelled, rich } from '../text.js';

const link = (show, e) => `#series/${show.id}${e ? `/s${e.season}e${e.episode}` : ''}`;
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const fraction = (e) => (e.making ? Object.values(e.made.steps).reduce((sum, s) => sum + ({ done: 1, part: 0.5 }[s] ?? 0), 0) / 4 : 1);

export function series(studio, id, part) {
  const show = studio.board.series.find((s) => s.id === id);
  const episode = show?.episodes.find((e) => `s${e.season}e${e.episode}` === part);
  return episode ? episodePage(studio, show, episode) : show ? showPage(studio, show) : shelf(studio);
}

/** The cover of the first finished episode, or a drawn poster until there is one. */
function poster(studio, show) {
  const from = show.episodes.find((e) => e.reel === show.poster);
  const src = from && (from.version ? `/media/reel/${from.reel}.jpg?v=${from.version}` : `/media/still/${from.reel}.jpg?v=${from.made.still}`);
  if (src) return h('img.poster', { src, alt: `Poster of ${show.title}` });
  return h(`div.poster.drawn.for-${show.id}`, { role: 'img', 'aria-label': `Poster of ${show.title}` }, h('span.art'), h('span.sign', {}, h('small', {}, 'A CampusLoop Original'), h('b', {}, show.title), show.episodes[0]?.cover && h('span', {}, rich(show.episodes[0].cover))));
}

/** One mark for each episode, filled as far as the episode is. */
function progress(episodes) {
  const line = h('span.season-line', { 'aria-hidden': 'true' }, episodes.map((e) => { const i = h(`i.${e.status}`); i.style.setProperty('--far', `${fraction(e) * 100}%`); return i; }));
  const of = (...states) => episodes.filter((e) => states.includes(e.status)).length;
  const said = [[of('posted'), 'posted'], [of('planned', 'missed', 'checking'), 'ready'], [of('finished'), 'finished'], [of('held'), 'on hold'], [of('making'), 'in the making']].filter(([n]) => n).map((p) => p.join(' '));
  return [line, h('p', {}, `${count(episodes.length, 'episode')}: ${said.join(', ')}.`)];
}

function nextOne(show) {
  const e = show.episodes.find((x) => x.planned && x.status !== 'posted');
  if (!e) return show.episodes.every((x) => x.status === 'posted') ? 'The season is out.' : 'The next episode has no slot yet.';
  return `Episode ${e.episode} is planned for ${whenInText(e.at)}.`;
}

function shelf(studio) {
  const { series: all } = studio.board;
  return [h('h1', {}, 'Series'),
    all.length ? h('ul.shelf', {}, all.map((show) => h('li', {}, h('a.to-poster', { href: link(show), tabIndex: -1 }, poster(studio, show)),
      h('div.about', {}, h('h2', {}, h('a', { href: link(show) }, show.title)), h('p.promise', {}, show.promise), progress(show.episodes), h('p.note', {}, nextOne(show)),
        h('div.row', {}, h('a.button.main', { href: link(show) }, 'Open the series'))))))
      : h('p.wait', {}, 'There is no series yet. Each one is a folder in series/ with a bible.md.')];
}

function showPage(studio, show) {
  const seasons = [...new Set(show.episodes.map((e) => e.season))];
  return [
    h('section.hero', {}, poster(studio, show), h('div.about', {}, h('a.back', { href: '#series' }, 'All series'), h('h1', {}, show.title), h('p.promise', {}, show.promise),
      progress(show.episodes), h('p.note', {}, nextOne(show)),
      h('dl.traits', {}, [['Theme', show.theme], ['Tone', show.tone], ['Told by', show.teller]].filter(([, text]) => text).map(([name, text]) => h('div', {}, h('dt', {}, name), h('dd', {}, rich(text))))))),
    ...seasons.map((n) => h('section', {}, h('h2', {}, `Season ${n}`), h('ol.episodes', {}, show.episodes.filter((e) => e.season === n).map((e) => row(show, e))))),
    show.cast.length > 0 && h('section', {}, h('h2', {}, 'The people'), h('ul.cast', {}, show.cast.map((p) => h('li', {}, h('h3', {}, p.name), h('p', {}, rich(p.about)), p.points.length > 0 && h('ul', {}, p.points.map((x) => h('li', {}, labelled(x)))))))),
    ...show.ideas.map((idea) => h('section', {}, h('h2', {}, `Season ${idea.season}: ${idea.title}`), h('div.ideas', {}, h('p.note', {}, `Ideas for later${idea.note ? `, ${idea.note}` : ''}. Nothing of it is written yet.`), blocks(idea.text)))),
  ];
}

/** Where an episode stands, in words. */
function state(e) {
  const at = e.at && (e.status === 'posted' ? when(e.at) : `Planned for ${whenInText(e.at)}`);
  return [h(`span.tag.${e.status}`, {}, STATUS[e.status]), e.status === 'making' && h('span', {}, `${stage(e.made)}.`), at ? h('span', {}, `${at}.`) : e.status !== 'finished' && h('span', {}, 'Not in the plan yet.'),
    e.status === 'posted' && e.views !== null && h('span', {}, `${number(e.views)} views.`)];
}

const DAY = 24 * 60 * 60 * 1000;

/** Who can watch an episode on campusloop.space, and from when. */
function onWebsite({ website: w }) {
  if (!w) return null;
  const opens = new Date(w.at).getTime();
  if (!w.ready) return 'On campusloop.space: the video is not there yet.';
  if (Date.now() >= opens) return 'On campusloop.space: open for everybody.';
  return Date.now() >= opens - DAY ? `On campusloop.space: members can watch it now, everybody from ${whenInText(w.at)}.` : `On campusloop.space: members from ${whenInText(new Date(opens - DAY).toISOString())}, everybody a day later.`;
}

function row(show, e) {
  return h('li', {}, h('a', { href: link(show, e) }, cover(e),
    h('span.about', {}, h('span.name', {}, `${e.episode}. ${e.title}`), h('span.logline', {}, e.logline), h('span.state', {}, state(e)))));
}

function episodePage(studio, show, e) {
  const at = show.episodes.indexOf(e);
  const near = (step, text) => { const other = show.episodes[at + step]; return other ? h('a.button', { href: link(show, other) }, text) : h('button', { disabled: true }, text); };
  return [
    h('header.top', {}, h('a.back', { href: link(show) }, `${show.title}, season ${e.season}`), h('h1', {}, `${e.episode}. ${e.title}`), h('p.promise', {}, e.logline), h('p.state', {}, state(e)), onWebsite(e) && h('p.note', {}, onWebsite(e))),
    h('div.episode', {},
      h('div.stage', {}, player(e), h('div.row', {}, near(-1, 'Previous'), near(1, 'Next'), e.planned && h('button', { onclick: () => studio.open(e.reel) }, 'Edit or move'), e.link && h('a.button', { href: e.link, target: '_blank', rel: 'noopener' }, 'Open on Instagram'),
        e.website && h('a.button', { href: e.website.link, target: '_blank', rel: 'noopener' }, 'Open on campusloop.space'))),
      h('div.pages', {}, storyboard(e), e.reel ? script(e.reel, e.edited, ending) : h('p.wait', {}, 'Its reel folder is not made yet, so there is no script to show.'))),
  ];
}

const ending = ({ hangsOn, planted }) => [h('dl.traits', {}, hangsOn && h('div', {}, h('dt', {}, 'The cliffhanger'), h('dd', {}, hangsOn)),
  planted.length > 0 && h('div', {}, h('dt', {}, 'Planted for later'), h('dd', {}, h('ul', {}, planted.map((p) => h('li', {}, p))))))];
