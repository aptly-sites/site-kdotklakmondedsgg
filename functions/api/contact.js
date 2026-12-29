import {onRequestPost as createLead} from './owner-lead.js';
const mailbox='admin@coppervinepm.com';
const channelId='88355aaa-6920-50d0-be78-f0f8d7f95600';
const reasons=['Property management services','Question about a rental','Current owner support','Current resident support','Vendor inquiry','Agent partnership','Other'];
const limits={name:120,email:254,reason:60,subject:120,message:4000,address:300,phone:30};
const escapeHtml=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export async function onRequestPost({request,env}){
  if(request.headers.get('Origin')!==new URL(request.url).origin)return new Response(null,{status:403});
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return new Response(null,{status:415});
  const data=await request.json().catch(()=>null);
  if(!data || typeof data!=='object')return new Response(null,{status:400});
  if(data.website)return new Response(null,{status:204});
  const estate=data.source==='Real estate inquiry';
  if(estate)data.subject=data.reason;
  for(const [key,max] of Object.entries(limits)){
    if(typeof data[key]!=='string'||data[key].length>max)return new Response(null,{status:400});
    data[key]=data[key].trim();
  }
  if(!data.name||!data.subject||!data.message||/[\r\n]/.test(data.subject)||(!estate && !reasons.includes(data.reason))||!/^\S+@\S+\.\S+$/.test(data.email))return new Response(null,{status:400});
  if(!env.APTLY_API_KEY)return new Response(null,{status:503});
  if(estate){
    const lead=await createLead({request:new Request(request.url,{method:'POST',headers:request.headers,body:JSON.stringify(data)}),env});
    if(lead.status!==201)return lead;
  }
  const lines=['Copper Vine website inquiry',data.reason,'From: '+data.name,'Email: '+data.email];
  if(data.phone)lines.push('Phone: '+data.phone);
  if(data.address)lines.push('Property: '+data.address);
  lines.push('',data.message);
  try {
    const result=await fetch('https://core-api.getaptly.com/api/email/send',{method:'POST',headers:{'Content-Type':'application/json','x-token':env.APTLY_API_KEY},body:JSON.stringify({
      userId:env.APTLY_CONTACT_USER_ID || 'agnhR9MTnaCvRMDr4',channelId,to:[{value:mailbox}],failOnCreateNewThread:false,
      subject:'Website inquiry · '+data.subject,body:escapeHtml(lines.join('\n')).replaceAll('\n','<br>')
    })});
    if(!result.ok){console.error('Aptly contact mail status',result.status);return new Response(null,{status:estate?204:502});}
    return new Response(null,{status:204});
  }catch{return new Response(null,{status:estate?204:502});}
}
