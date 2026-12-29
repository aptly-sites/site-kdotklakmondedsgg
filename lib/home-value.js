import '../valuation-contact.js';
export const types = ['Single Family','Condo','Townhouse','Manufactured','Multi-Family','Apartment','Land'];
const clear = (v,max) => typeof v === 'string' && v.length <= max ? v.trim() : '';
export function addressOf(input) {
  const match = clear(input,300).match(/^(\d[\w-]*\s+[^,\r\n]+),\s*([^,\d\r\n]+),\s*([a-z]{2})[ ,]+(\d{5})$/i);
  if (!match || match[3].toUpperCase()!=='CO' || /\bp\.?\s*o\.?\s*box\b/i.test(input)) return null;
  return [match[1].trim(), match[2].trim(), match[3].toUpperCase(),match[4]].join(', ');
}
export function propertyOf(p) {
  if (!types.includes(p?.propertyType)) return null;
  const result = {propertyType:p.propertyType};
  if (p.propertyType==='Land') return result;
  for(const [key,min,max,scale] of [['bedrooms',0,20,1],['bathrooms',0,20,2],['squareFootage',100,50000,1]]){
    const v=p[key];
    if(typeof v!=='number'||v<min||v>max||!Number.isInteger(v*scale))return null;
    result[key]=v;
  }
  return result;
}
export function contactOf(c) {
  const firstName=clear(c?.firstName,80),lastName=clear(c?.lastName,80),email=globalThis.valuationContact.email(c?.email);
  const phone=globalThis.valuationContact.phone(c?.phone);
  const intent=c?.intent??'';
  if(!firstName||!lastName||!email||!phone||c?.consent!==true||
    !['','Thinking of selling','Thinking of renting it out','Just curious'].includes(intent))return null;
  return {firstName,lastName,email,phone,intent};
}
