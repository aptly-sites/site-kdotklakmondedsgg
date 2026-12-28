for (const form of document.querySelectorAll('.analysis-form')) {
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=form.querySelector('button'),status=form.querySelector('output');
    if(button.disabled)return;
    const data=Object.fromEntries(new FormData(form));
    data.source=form.classList.contains('calculator-inquiry')?'Calculator':document.querySelector('.owners-hero')?'Owners rental analysis':'Homepage rental analysis';
    if(data.source==='Calculator'){
      try {Object.assign(data,window.calculatorScenario());}
      catch(error){status.textContent=error.message;return;}
    }
    button.disabled=true;status.textContent='Submitting…';
    try{
      const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      if(![201,204].includes(response.status))throw Error();
      form.reset();status.textContent='Thank you. Copper Vine received your request and will follow up.';
    }catch{status.textContent='Your request could not be confirmed. Please call 303.750.7070.';}
    finally{button.disabled=false;}
  });
}
