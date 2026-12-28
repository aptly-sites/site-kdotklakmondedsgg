const inquiry = document.querySelector('#contact-inquiry');
inquiry.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=inquiry.querySelector('button'), status=inquiry.querySelector('output');
  if(button.disabled)return;
  button.disabled=true;
  status.textContent='Sending…';
  try {
    const response=await fetch(inquiry.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(inquiry)))});
    if(response.status!==204)throw new Error();
    inquiry.reset();
    status.textContent='Your inquiry has been sent to the Copper Vine team.';
  } catch {
    status.textContent='We couldn’t confirm delivery. Please email admin@coppervinepm.com or call 303.750.7070.';
  } finally {button.disabled=false;}
});
