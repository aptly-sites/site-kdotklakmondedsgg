import {addressOf,propertyOf,contactOf} from '../../lib/home-value.js';
import {createValuationLead} from '../../lib/valuation-lead.js';

export async function onRequestPost({request,env}){
  const respond=status=>new Response(null,{status});
  if(request.headers.get('origin')!==new URL(request.url).origin)return respond(403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return respond(415);
  const body=await request.json().catch(()=>null);
  if(!body)return respond(400);
  if(body.website)return respond(204);
  const address=addressOf(body.address),property=propertyOf(body.property),contact=contactOf(body.contact);
  if(!address||!property||!contact)return respond(400);
  const tracking={};
  for(const key of ['utmSource','utmMedium','utmCampaign','referrer']){
    tracking[key]=typeof body.tracking?.[key]==='string'?body.tracking[key].slice(0,300):'';
  }
  if(!env.APTLY_API_KEY)return respond(503);
  try{
    await createValuationLead(env,address,property,contact,tracking);
    return respond(201);
  }catch{return respond(502);}
}
