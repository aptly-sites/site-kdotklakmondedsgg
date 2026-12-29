import '../../calculator-models.js';

import {calculatorPdf} from '../../lib/calculator-report.js';
import {deliverCalculator} from '../../lib/deliver-calculator.js';
import {extendedEstimate} from '../../lib/extended-estimate.js';

const board='y3ihrCZGiX6EZhjRt';
const text=(v,max)=>typeof v==='string' && v.length<=max?v.trim():'';
const properties={'Single-family home':'Single Family Home',Condo:'Condo',Townhouse:'Townhouse','Apartment or studio':'Apartment',Duplex:'Duplex',Triplex:'Triplex','Apartment complex':'Multi-Family',Other:'Other (if select please describe below)'};
const escapeHtml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export async function onRequestPost({request,env}){
  if(request.headers.get('Origin')!==new URL(request.url).origin)return new Response(null,{status:403});
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return new Response(null,{status:415});
  const d=await request.json().catch(()=>null),bad=()=>new Response(null,{status:400});
  if(!d||typeof d!=='object')return bad();
  if(d.website)return new Response(null,{status:204});
  const name=text(d.name,120),address=text(d.address,300),email=text(d.email,254),phone=text(d.phone,30);
  const estate=d.source==='Real estate inquiry';
  if(!name||(!estate&&!address)||!/^\S+@\S+\.\S+$/.test(email)||(phone&&!/^\+?[\d(). -]{7,30}$/.test(phone)))return bad();
  const notes=[d.source,address,email,phone], fields={};
  let pdf;
  let tag='Rental analysis';
  if(estate){
    const reasons=['Looking to sell a home','Looking to buy a home','Looking for property management services','Other'];
    if(!reasons.includes(d.reason)||!text(d.message,4000))return bad();
    tag=d.reason;
    fields.uGFi83b2eMNWQSLrg=tag;
    notes.push(tag,d.message);
  }else if(d.source==='Calculator'){
    try{
      const {models,evaluate}=globalThis.ownerCalculators;
      const extended=d.calculator==='extended-sell';
      const {model,result}=extended?extendedEstimate(d):{model:models[d.calculator],result:evaluate(d.calculator,d.inputs)};
      tag=model.title;
      const fmt=v=>v===null?'Not applicable':typeof v==='number'?v.toLocaleString('en-US',{maximumFractionDigits:2}):v;
      const inputs=Object.entries(model.fields).map(([id,f])=>f.label+': '+fmt(d.inputs[id]));
      const summary=Object.entries(result.results).map(([k,v])=>k+': '+fmt(v));
      const details=extended?result.rows.flatMap(row=>['Year '+row[0],...row.slice(1).map((v,i)=>result.columns[i+1]+': '+fmt(v))]):
        [result.columns.join('  |  '),...result.rows.map(row=>row.map(fmt).join('  |  '))];
      fields.HJHnpANapZMSJkY7y=inputs.join('\n');
      fields.WPiQDAKnr8QknhPDy=[...summary,...details].join('\n');
      pdf=calculatorPdf({title:tag,note:model.note,name,address,inputs,summary,details});
      notes.push(tag,fields.HJHnpANapZMSJkY7y,fields.WPiQDAKnr8QknhPDy);
    }catch{return bad();}
  }else{
    if(!['Owners rental analysis','Homepage rental analysis'].includes(d.source)||!Object.hasOwn(properties,d.propertyType)||!text(d.goal,160)||
       !/^(Studio|[1-9]|10)$/.test(d.bedrooms)||!Array.from({length:16},(_,i)=>String((i+1)/2)).includes(d.bathrooms))return bad();
    Object.assign(fields,{bedCount:d.bedrooms,bathCount:d.bathrooms,gJj6t3jayWNpSNADT:properties[d.propertyType],'9bPFfg7JP32Afgses':d.goal,'365aHPWrRHjcnNded':'Competitive Market Analysis (CMA)'});
    notes.push(d.propertyType,d.goal,text(d.message,2000));
  }
  if(!env.APTLY_API_KEY)return new Response(null,{status:503});
  async function post(path,body){
    const r=await fetch('https://core-api.getaptly.com/api/'+path,{method:'POST',headers:{'x-token':env.APTLY_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok)throw Error(path.split('/')[0]+' '+r.status);
    return r.json();
  }
  try{
    const {contacts}=await post('contacts/by-email',{email});
    if(!Array.isArray(contacts)||contacts.length>1)throw Error('Ambiguous contact');
    const [firstname,...rest]=name.split(/\s+/);
    const contact=contacts[0]??await post('contacts',{firstname,lastname:rest.join(' '),email,...(phone?{phone:[{number:phone,type:'mobile'}]}:{})});
    if(!contact._id)throw Error('Contact unavailable');
    const card=await post('board/'+board,{...fields,name:name+' — '+tag,stage:'New Lead',leadType:'Web Form',tags:[tag],...(address?{address:{street:address}}:{}),relatedContacts:[{_id:contact._id}],pkycuiYcqMWdnLzeA:{_id:contact._id},trackingEmail:email,...(phone?{trackingPhone:phone}:{}),description:notes.filter(Boolean).map(escapeHtml).join('\n').replaceAll('\n','<br>')});
    if(pdf){
      const cardId=card.data?._id||card._id||card.cardId;
      try{
        if(!cardId)throw Error('Missing card ID');
        await deliverCalculator({pdf,calculator:d.calculator,title:tag,cardId,board,email,env,post});
      }catch(error){
        console.error('Calculator delivery for card',cardId,error.message);
        return new Response(null,{status:202});
      }
    }
    return new Response(null,{status:201});
  }catch(e){console.error('Owner lead:',e.message);return new Response(null,{status:502});}
}
