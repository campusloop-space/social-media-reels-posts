import { confirm, h, send, toast, when } from '../dom.js';

const KINDS = { V: 'Videos', M: 'Songs', P: 'Pictures', F: 'Other files' };
const TRIES = 6;
// These outlive a redraw: files on their way up, notes being written, and the chosen filter.
const line = h('ul.sending', { 'aria-live': 'polite' });
const waiting = [], notes = new Map();
let filter = 'all', working = false;

const size = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);
const length = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** One part of a file. XMLHttpRequest, because fetch does not tell how much was sent. */
function sendPart(id, offset, blob, onSent) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `/api/part/${id}/${offset}`);
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    request.responseType = 'json';
    request.timeout = 180000;
    request.upload.onprogress = (event) => onSent(event.loaded);
    request.onload = () => (request.status === 200 ? resolve() : reject(Object.assign(new Error(request.response?.error ?? 'The studio did not take this part.'), { final: request.status < 500 })));
    request.onerror = request.ontimeout = () => reject(new Error('The connection broke.'));
    request.send(blob);
  });
}

async function sendFile(file, row) {
  const { id, part } = await send('upload', { name: file.name, size: file.size });
  row.id.textContent = id;
  for (let offset = 0; offset < file.size; offset += part) {
    const blob = file.slice(offset, offset + part);
    for (let attempt = 1; ; attempt += 1) {
      try {
        await sendPart(id, offset, blob, (sent) => row.show(offset + sent));
        break;
      } catch (problem) {
        if (problem.final || attempt === TRIES) throw problem;
        row.state.textContent = 'The connection broke. Trying again…';
        await pause(1000 * 2 ** attempt);
      }
    }
  }
  return id;
}

function rowFor(file) {
  const id = h('b.code', {}, '…'), state = h('span.note', {}, 'Waiting'), bar = h('progress', { max: file.size, value: 0, 'aria-label': `Upload of ${file.name}` });
  const element = h('li', {}, h('div.row', {}, id, h('span', {}, file.name)), bar, state);
  return { element, id, state, show: (sent) => { bar.value = Math.min(sent, file.size); state.textContent = `${size(Math.min(sent, file.size))} of ${size(file.size)}`; } };
}

function add(files, studio) {
  for (const file of files) {
    const row = rowFor(file);
    line.append(row.element);
    waiting.push([file, row]);
  }
  if (!working) work(studio);
}

async function work(studio) {
  working = true;
  while (waiting.length) {
    const [file, row] = waiting.shift();
    try {
      const id = await sendFile(file, row);
      row.element.remove();
      await studio.changed(`${file.name} is there. Its ID is ${id}.`);
    } catch (problem) {
      row.state.textContent = `Not uploaded: ${problem.message}`;
      row.element.classList.add('bad');
      row.element.append(h('div.row', {}, h('button', { onclick: () => { row.element.remove(); add([file], studio); } }, 'Try again'), h('button', { onclick: () => row.element.remove() }, 'Remove from the list')));
    }
  }
  working = false;
}
addEventListener('beforeunload', (event) => { if (working) event.preventDefault(); });

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${text} is copied. Paste it in the chat.`);
  } catch { toast(`The browser did not allow copying. The ID is ${text}.`, true); }
}

function preview(upload) {
  const file = `/media/upload/${upload.id}`;
  return {
    V: () => h('video', { src: file, poster: upload.picture ? `${file}/picture` : null, controls: true, playsInline: true, preload: 'none', 'aria-label': upload.name }),
    M: () => h('audio', { src: file, controls: true, preload: 'none', 'aria-label': upload.name }),
    P: () => h('img', { src: file, alt: upload.name, loading: 'lazy' }),
  }[upload.id[0]]?.();
}

function card(studio, upload) {
  const keep = async (event) => {
    try { await send('upload-note', { id: upload.id, note: event.target.value }); notes.delete(upload.id); toast('Note saved.'); } catch (problem) { toast(problem.message, true); }
  };
  const remove = async () => {
    if (!await confirm(`Delete ${upload.id}?`, `“${upload.name}” is removed from the studio for good. Reels that were made with it stay.`, 'Delete')) return;
    try { await send('upload-remove', { id: upload.id }); await studio.changed(`${upload.id} is deleted.`); } catch (problem) { toast(problem.message, true); }
  };
  return h(`li.upload.kind-${upload.id[0].toLowerCase()}`, {}, preview(upload),
    h('div.about', {},
      h('div.row', {}, h('b.code', {}, upload.id), h('button.main', { 'aria-label': `Copy the ID ${upload.id}`, onclick: () => copy(upload.id) }, 'Copy ID')),
      h('p.name', {}, upload.name),
      h('p.note', {}, [size(upload.size), upload.seconds && length(upload.seconds), when(upload.at * 1000)].filter(Boolean).join(', ')),
      h('label', {}, 'Note', h('textarea', { rows: '2', maxlength: '2000', placeholder: 'What should it be used for?', oninput: (e) => notes.set(upload.id, e.target.value), onchange: keep }, notes.get(upload.id) ?? upload.note)),
      h('div.row', {}, h('a.button', { href: `/media/upload/${upload.id}/download`, download: upload.name }, 'Download'), h('button', { onclick: remove }, 'Delete'))));
}

export function uploads(studio) {
  const done = studio.board.uploads.filter((u) => u.done), present = Object.keys(KINDS).filter((k) => done.some((u) => u.id[0] === k));
  if (filter !== 'all' && !present.includes(filter)) filter = 'all';
  const picker = h('input', { type: 'file', multiple: true, onchange: (e) => { add([...e.target.files], studio); e.target.value = ''; } });
  const drop = h('label.drop', {
    ondragover: (e) => { e.preventDefault(); drop.classList.add('over'); }, ondragleave: () => drop.classList.remove('over'),
    ondrop: (e) => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files], studio); },
  }, h('b', {}, 'Choose files or drop them here'), h('span', {}, 'Reference videos, songs, pictures, anything up to 3 GB each'), picker);
  const shown = done.filter((u) => filter === 'all' || u.id[0] === filter);
  return [
    h('h1', {}, 'Uploads'),
    h('p', {}, 'Each file gets an ID. Copy it into the chat to say which file you mean, for example “recreate V-7K3Q with the song M-4XPT”.'),
    drop, line,
    present.length > 1 && h('div.row', { role: 'group', 'aria-label': 'Show' }, [['all', 'All'], ...present.map((k) => [k, KINDS[k]])].map(([key, label]) => h('button.chip', { 'aria-pressed': String(filter === key), onclick: () => { filter = key; studio.redraw(); } }, label))),
    shown.length ? h('ul.uploads', {}, shown.map((u) => card(studio, u))) : h('p.note', {}, 'Nothing here yet.'),
  ];
}
