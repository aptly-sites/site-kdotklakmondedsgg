(() => {
  const form=document.getElementById('value-details');
  const fields=form.elements;
  const status=document.getElementById('value-status');
  const validators=globalThis.valuationContact;
  function validate(field,format=false){
    const value=validators[field.name](field.value);
    const error=field.value&&!value ? (field.name==='email'?'Enter an email address like name@example.com.':'Enter a 10-digit US phone number, including the area code.') : '';
    field.setCustomValidity(error);
    field.setAttribute('aria-invalid',String(Boolean(error)));
    document.getElementById('value-'+field.name+'-error').textContent=error;
    if(format && value){
      field.value=field.name==='email'?value:'('+value.slice(2,5)+') '+value.slice(5,8)+'-'+value.slice(8);
    }
  }
  for(const field of [fields.email,fields.phone]){
    field.addEventListener('blur',()=>validate(field,true));
    field.addEventListener('input',()=>{if(field.validationMessage)validate(field);});
  }
  for(const group of form.querySelectorAll('.value-stepper')){
    const input=group.querySelector('input');
    function syncButtons(){
      group.querySelector('[data-step="-1"]').disabled=input.valueAsNumber<=0;
      group.querySelector('[data-step="1"]').disabled=input.valueAsNumber>=20;
    }
    for(const button of group.querySelectorAll('button')){
      button.addEventListener('click',()=>{
        if(button.dataset.step==='1')input.stepUp();else input.stepDown();
        syncButtons();
      });
    }
    input.addEventListener('input',syncButtons);
    syncButtons();
  }
  function syncType(){
    const type=fields.propertyType.value;
    document.getElementById('value-building').hidden=!['Apartment','Multi-Family'].includes(type);
    document.getElementById('value-size').hidden=type==='Land';
    for(const key of ['bedrooms','bathrooms','squareFootage'])fields[key].disabled=type==='Land';
  }
  fields.propertyType.addEventListener('change',syncType);
  syncType();
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    validate(fields.email,true);validate(fields.phone,true);
    if(!form.reportValidity())return;
    const button=form.querySelector('button[type=submit]');
    if(button.disabled)return;
    button.disabled=true;
    status.textContent='Sending your request…';
    const unit=fields.unit.value.trim();
    const address=[fields.street.value.trim()+(unit?' Unit '+unit:''),fields.city.value.trim(),'CO',fields.zip.value].join(', ');
    const property={propertyType:fields.propertyType.value};
    if(property.propertyType!=='Land')for(const key of ['bedrooms','bathrooms','squareFootage'])property[key]=fields[key].valueAsNumber;
    const contact={consent:true};
    for(const key of ['firstName','lastName','email','phone','intent'])contact[key]=fields[key].value;
    const query=new URLSearchParams(location.search);
    const tracking={utmSource:query.get('utm_source'),utmMedium:query.get('utm_medium'),utmCampaign:query.get('utm_campaign'),referrer:document.referrer};
    try{
      const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({address,property,contact,tracking,website:fields.website.value})});
      if(response.status===400){status.textContent='Check the street address, state, ZIP code, property details and US phone number.';return;}
      if(![201,204].includes(response.status))throw Error();
      status.textContent='Thank you. Copper Vine received your valuation request and will follow up with you.';
      form.hidden=true;
    }catch{status.textContent='We couldn’t confirm your request. Please try again or call 303.750.7070.';}
    finally{button.disabled=false;}
  });
})();
