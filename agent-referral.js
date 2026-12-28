const form = document.querySelector('#agent-referral, #vendor-application');
form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  const status = form.querySelector('output');
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = 'Submitting…';
  try {
    const response = await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    if (![201,204].includes(response.status)) throw new Error();
    form.reset();
    status.textContent = 'Thank you. Copper Vine will review your partnership request.';
  } catch {
    status.textContent = 'We couldn’t confirm your submission. Please call 303.750.7070 for help.';
  } finally {
    button.disabled = false;
  }
});
