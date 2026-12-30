import { h } from '../dom.js';

export function music(studio) {
  const tracks = [...studio.board.music].sort((a, b) => b.reels.length - a.reels.length || a.title.localeCompare(b.title));
  const sound = h('audio', { preload: 'none' });
  let playing;
  const toggle = (track, button) => {
    const same = playing === button;
    if (playing) playing.textContent = 'Play';
    playing = null;
    sound.pause();
    if (same) return;
    sound.src = `/media/music/${track.id}.mp3`;
    sound.play();
    playing = button;
    button.textContent = 'Stop';
  };
  sound.addEventListener('ended', () => { if (playing) playing.textContent = 'Play'; playing = null; });
  return [
    h('h1', {}, 'Music'),
    h('p.note', {}, `${tracks.length} tracks. The captions carry the credit where the licence asks for it. `, h('a', { href: '#uploads' }, 'Upload a song')), sound,
    h('ul.tracks', {}, tracks.map((t) => h('li', {},
      t.playable ? h('button', { 'aria-label': `Play or stop ${t.title}`, onclick: (e) => toggle(t, e.currentTarget) }, 'Play') : h('span.note', {}, 'No file'),
      h('div', {}, h('p.name', {}, t.title), h('p.note', {}, `${t.author}, ${t.licence}`), t.private && h('p.note', {}, 'Use it in reels only. Do not share the file.')),
      t.reels.length ? h('details', {}, h('summary', {}, `In ${t.reels.length} ${t.reels.length === 1 ? 'reel' : 'reels'}`), t.reels.map((r) => h('button.plain', { onclick: () => studio.open(r) }, studio.find(r).title))) : h('span.note', {}, 'Not used')))),
  ];
}
