const board='board/y3ihrCZGiX6EZhjRt';
async function post(env,path,payload){
  const response=await fetch('https://core-api.getaptly.com/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','x-token':env.APTLY_API_KEY},body:JSON.stringify(payload)});
  if(!response.ok)throw Error('Aptly '+response.status);
  return response.json();
}
export async function createValuationLead(env,address,p,c,tracking){
  const {contacts}=await post(env,'contacts/by-email',{email:c.email});
  if(!Array.isArray(contacts)||contacts.length>1)throw Error('Ambiguous contact');
  const person=contacts[0]??await post(env,'contacts',{firstname:c.firstName,lastname:c.lastName,email:c.email,phone:[{type:'mobile',number:c.phone}]});
  if(!person._id)throw Error('Missing contact');
  const [street,city,state,zip]=address.split(', ');
  const card=await post(env,board,{name:c.firstName+' '+c.lastName+' — Home value estimate',stage:'New Lead',leadType:'Web Form',tags:['Home value estimate'],trackingEmail:c.email,trackingPhone:c.phone,
    address:{street,city,state,zip},relatedContacts:[{_id:person._id}],pkycuiYcqMWdnLzeA:{_id:person._id},
    uGFi83b2eMNWQSLrg:c.intent==='Thinking of renting it out'?'Looking for property management services':c.intent==='Just curious'?'Other':'Looking to sell a home',
    '365aHPWrRHjcnNded':'Competitive Market Analysis (CMA)',gJj6t3jayWNpSNADT:p.propertyType,
    ...(p.propertyType==='Land'?{}:{bedCount:String(p.bedrooms),bathCount:String(p.bathrooms),totalArea:p.squareFootage}),
    '9bPFfg7JP32Afgses':c.intent,naSrhvBk8xwiqk3RJ:new Date().toISOString(),
    iWGCfqMegNN5FYPbz:tracking.utmSource,hnGgDS9L5MtyudN2y:tracking.utmMedium,PpkNKE5Ee2vQDnyRW:tracking.utmCampaign,'7Cac8Ci6gvzfdZGnB':tracking.referrer});
  const id=card.data?._id||card._id||card.cardId;if(!id)throw Error('Missing card');return id;
}
