// Capture the figures displayed by the standalone, extended rent-versus-sell tool.
const legacyForm=document.querySelector('#calculator');
function updateLegacyEstimate(){
  if(!window.jQuery)throw Error('The calculator could not load. Please refresh and try again.');
  window.primary_residence=legacyForm.elements['primary-residence'].value==='Yes';
  window.jQuery('#home_value').trigger('keyup');
  const results=document.querySelector('.calc-results');
  results.classList.add('show');
  results.style.display='block';
}
legacyForm.addEventListener('submit',event=>event.preventDefault());
document.querySelector('[data-show-estimate]').onclick=()=>{
  updateLegacyEstimate();
  document.querySelector('.calc-results').scrollIntoView();
};
window.calculatorScenario=()=>{
  updateLegacyEstimate();
  const inputs={};
  for(const input of legacyForm.querySelectorAll('input[type=text]')){
    inputs[input.name]=Number(input.value.replaceAll(',','')||NaN);
  }
  inputs['primary-residence']=legacyForm.elements['primary-residence'].value;
  const rows=Array.from(document.querySelectorAll('#results_table tr')).slice(1).map(row=>
    Array.from(row.cells,cell=>Number(cell.textContent.trim().replaceAll(',','')||NaN)));
  if(!rows.length||rows.some(row=>row.length!==10||row.some(value=>!Number.isFinite(value))))throw Error('Please check the calculator inputs before requesting a report.');
  return {calculator:'extended-sell',inputs,rows};
};
const steps=[...legacyForm.querySelectorAll('.carousel-item')];
for(const [index,step] of steps.entries()){
  step.hidden=index!==0;
  step.querySelector('.calc-form__controls .calc-form__btn').onclick=event=>{
    event.preventDefault();
    const next=steps[1-index];
    step.hidden=true;step.classList.remove('active');
    next.hidden=false;next.classList.add('active');
    next.querySelector('input')?.focus();
  };
}
