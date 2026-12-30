import { confirm, h, send, toast, when, whenInText } from '../dom.js';

const act = (studio, work, text) => async () => {
  try { await work(); await studio.changed(text); } catch (problem) { toast(problem.message, true); }
};

export function controls(studio) {
  const { paused, runs, log, account, job, reels, clockBehind } = studio.board;
  const finished = reels.filter((r) => !r.making);
  const ready = finished.filter((r) => r.version).length;
  const pause = async () => {
    if (!paused && !await confirm('Switch posting off?', 'No reel goes out until you switch it on again. Reels that miss their slot go out later, one at a time.', 'Switch off')) return;
    await act(studio, () => send('pause', { paused: !paused }), paused ? 'Posting is on.' : 'Posting is off.')();
  };
  return [
    h('h1', {}, 'Controls'),
    h('section', {}, h('h2', {}, `Posting is ${paused ? 'off' : 'on'}`),
      h('p', {}, runs.length ? `The poster starts next: ${runs.map((r) => when(r)).join('; ')}.` : 'The poster is not in this computer’s schedule.'),
      h('div.row', {}, h('button.main', { onclick: pause }, paused ? 'Switch posting on' : 'Switch posting off'),
        h('button', { disabled: job?.running, onclick: act(studio, () => send('test'), 'Test run started.') }, 'Test run, posts nothing'))),
    h('section', {}, h('h2', {}, 'Instagram’s numbers'),
      h('p', {}, account.syncing ? 'They are being read now.' : account.at ? `Last read ${whenInText(account.at)}. They are read again every 4 hours and after each post.` : 'They were not read yet.'),
      h('div.row', {}, h('button', { disabled: account.syncing, onclick: act(studio, () => send('sync'), 'Reading the numbers. This takes about two minutes.') }, 'Read them now'))),
    h('section', {}, h('h2', {}, 'The poster’s log'), h('div.scroll', { tabIndex: 0, role: 'region', 'aria-label': 'Log' }, h('ol.log', {}, log.map((line) => h('li', {}, line)))),
      h('p.note', {}, `Newest first, in this computer’s time${Math.abs(clockBehind) > 90 ? `, which is ${Math.round(Math.abs(clockBehind) / 60)} minutes ${clockBehind > 0 ? 'behind' : 'ahead'}` : ''}. ${ready} of ${finished.length} previews are ready.`)),
    h('section', {}, h('h2', {}, 'Password'), password(),
      h('div.row', {}, h('button', { onclick: async () => { await send('sign-out'); location.reload(); } }, 'Sign out'),
        h('button', { onclick: async () => { if (await confirm('Sign out everywhere?', 'Every browser needs the password again, this one too.', 'Sign out everywhere')) { await send('sign-out', { everywhere: true }); location.reload(); } } }, 'Sign out everywhere'))),
  ];
}

function password() {
  const field = (name, label, complete) => h('label', {}, label, h('input', { type: 'password', name, autocomplete: complete, required: true, minlength: name === 'new' ? '12' : null }));
  return h('form.password', {
    onsubmit: async (event) => {
      event.preventDefault();
      const form = event.target;
      try {
        await send('password', { old: form.elements.old.value, new: form.elements.new.value });
        form.reset();
        toast('Password changed. Other browsers are signed out.');
      } catch (problem) { toast(problem.message, true); }
    },
  }, h('input', { type: 'text', name: 'username', value: 'studio', autocomplete: 'username', hidden: true }),
  field('old', 'Password now', 'current-password'), field('new', 'New password, 12 characters or more', 'new-password'), h('button', {}, 'Change password'));
}
