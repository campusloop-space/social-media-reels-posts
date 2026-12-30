import { h, whenInText } from '../dom.js';

const OWN = 'campusloop.space';
let own = false;

export function comments(studio) {
  const { reels, others, account } = studio.board;
  const posts = new Map([...reels, ...others].filter((p) => p.media).map((p) => [p.media, p]));
  const found = Object.entries(studio.board.comments).flatMap(([media, list]) => (posts.has(media) ? list.map((c) => ({ ...c, post: posts.get(media) })) : []))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  const fromPeople = found.filter((c) => c.username !== OWN);
  const all = own ? found : fromPeople;
  return [
    h('h1', {}, 'Comments'),
    h('div.filters', {}, h('label.check', {}, h('input', { type: 'checkbox', checked: own, onchange: (e) => { own = e.target.checked; e.target.blur(); studio.redraw(); } }), `Show your own comments too (${found.length - fromPeople.length})`)),
    h('p.note', {}, account.at ? 'The newest comments on your last posts. To answer, open the post on Instagram.' : 'The comments are being read from Instagram.'),
    all.length ? h('ul.comments', {}, all.map((c) => h('li', {}, h('p', {}, c.text || 'No text'),
      h('p.note', {}, `${c.username ? `@${c.username}` : 'Someone'}, ${whenInText(c.timestamp)}, on `, h('a', { href: c.post.link, target: '_blank', rel: 'noopener' }, c.post.title)))))
      : account.at && h('p.wait', {}, 'Nobody else has commented on the last posts yet.'),
  ];
}
