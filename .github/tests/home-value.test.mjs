import test from 'node:test';
import assert from 'node:assert/strict';
import {addressOf,propertyOf,contactOf} from '../../lib/home-value.js';
import {onRequestPost} from '../../functions/api/home-value.js';

const address='123 Main St, Denver, CO, 80202';
const property={propertyType:'Single Family',bedrooms:3,bathrooms:2,squareFootage:1878};
const contact={firstName:'Test',lastName:'Owner',email:'owner@example.test',phone:'303-555-0123',consent:true};
test('validate the US address, phone, consent, land and building attributes',()=>{
  assert.equal(addressOf(address),address);
  assert.equal(addressOf('123 Main St, Austin, TX, 78701'),null);
  assert.equal(contactOf({...contact,email:'bad@@example.com'}),null);
  assert.equal(contactOf({...contact,phone:'12345'}),null);
  assert.equal(contactOf({...contact,email:' Buyer@EXAMPLE.COM '}).email,'Buyer@example.com');
  assert.equal(addressOf('PO Box 22, Denver, CO 80202'),null);
  assert.equal(contactOf(contact).phone,'+13035550123');
  assert.equal(contactOf({...contact,consent:false}),null);
  assert.deepEqual(propertyOf({propertyType:'Land'}),{propertyType:'Land'});
  assert.equal(propertyOf({...property,bathrooms:2.2}),null);
  assert.equal(propertyOf({...property,squareFootage:null}),null);
});

test('sends the valuation inputs to an Aptly lead',async t=>{
  let card;
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    if(url.endsWith('contacts/by-email'))return Response.json({contacts:[{_id:'owner'}]});
    assert.ok(url.endsWith('/api/board/y3ihrCZGiX6EZhjRt'));
    card=JSON.parse(init.body);
    return Response.json({_id:'card'});
  });
  const request=new Request('https://example.org/api/home-value',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({address,property,contact})});
  const result=await onRequestPost({request,env:{APTLY_API_KEY:'test'}});
  assert.equal(result.status,201);
  assert.equal(card.totalArea,1878);
  assert.equal(card.gJj6t3jayWNpSNADT,'Single Family');
  assert.equal(card.address.zip,'80202');
  assert.equal(card['365aHPWrRHjcnNded'],'Competitive Market Analysis (CMA)');
});
