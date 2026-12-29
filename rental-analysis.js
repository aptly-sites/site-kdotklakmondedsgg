const resultsDialog=document.querySelector('#results-dialog');
if(resultsDialog){
  const form=resultsDialog.querySelector('form');
  document.querySelector('[data-send-results]').addEventListener('click',()=>{
    const address=document.querySelector('#calc-address');
    address.value=address.value.trim();
    if(!address.reportValidity())return;
    const scenario=document.querySelector('#scenario');
    if(scenario && !scenario.reportValidity())return;
    if(!form.querySelector('button[type=submit]').disabled)form.querySelector('output').textContent='';
    resultsDialog.showModal();
    form.querySelector('[name=name]').focus();
  });
  resultsDialog.querySelector('[data-close-results]').onclick=()=>resultsDialog.close();
}
for (const form of document.querySelectorAll('.analysis-form')) {
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=form.querySelector('button'),status=form.querySelector('output');
    if(button.disabled)return;
    const data=Object.fromEntries(new FormData(form));
    data.source=form.classList.contains('calculator-inquiry')?'Calculator':(form.dataset.source || (document.querySelector('.owners-hero')?'Owners rental analysis':'Homepage rental analysis'));
    if(data.source==='Calculator'){
      try {Object.assign(data,window.calculatorScenario());data.address=document.querySelector('#calc-address').value.trim();}
      catch(error){status.textContent=error.message;return;}
    }
    button.disabled=true;status.textContent='Submitting…';
    try{
      const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      if(response.status===202){
        form.querySelector('fieldset').disabled=true;
        status.textContent='Copper Vine received your request, but PDF delivery could not be confirmed. Please call 303.750.7070 for your copy.';
        return;
      }
      if(![201,204].includes(response.status))throw Error();
      form.reset();status.textContent=data.source==='Calculator'?'Your PDF was sent. Check your inbox for an email from Copper Vine.':'Thank you. Copper Vine received your request and will follow up.';
    }catch{status.textContent='Your request could not be confirmed. Please call 303.750.7070.';}
    finally{button.disabled=form.querySelector('fieldset')?.disabled===true;}
  });
}
