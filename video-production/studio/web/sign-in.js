const form = document.querySelector('#sign-in');
const problem = document.querySelector('#problem');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  problem.textContent = '';
  try {
    const reply = await fetch('/api/sign-in', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: form.password.value }),
    });
    if (reply.ok) return location.reload();
    problem.textContent = (await reply.json()).error;
  } catch {
    problem.textContent = 'The studio did not answer. Check your connection and try again.';
  }
  button.disabled = false;
  form.password.select();
});
