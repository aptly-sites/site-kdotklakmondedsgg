const board = 'jtRMGdETxqXrBv25e';
const limits = {first:80,last:80,email:254,phone:30,brokerage:160,area:200,method:8,notes:1500};
const escapeText = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response(null,{status:403});
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return new Response(null,{status:415});
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== 'object') return new Response(null,{status:400});
  if (data.website) return new Response(null,{status:204});
  for (const [key,max] of Object.entries(limits)) {
    if (typeof data[key] !== 'string' || data[key].length > max) return new Response(null,{status:400});
    data[key] = data[key].trim();
  }
  const {first,last,email,phone,brokerage,area,method,notes} = data;
  if (!first || !last || !/^\S+@\S+\.\S+$/.test(email) || !/^\+?[\d(). -]+$/.test(phone) ||
      !/^\d{7,15}$/.test(phone.replace(/\D/g,'')) || !['Email','Phone'].includes(method)) return new Response(null,{status:400});
  if (!env.APTLY_API_KEY) return new Response(null,{status:503});
  async function post(path, body) {
    const response = await fetch('https://core-api.getaptly.com/api/'+path,{
      method:'POST',headers:{'Content-Type':'application/json','x-token':env.APTLY_API_KEY},body:JSON.stringify(body)
    });
    if (!response.ok) throw new Error(path.split('/')[0]+' '+response.status);
    return response.json();
  }
  try {
    const lookup = await post('contacts/by-email',{email});
    const matches = lookup.contacts;
    if (!Array.isArray(matches) || matches.length > 1) throw new Error('Ambiguous contact lookup');
    let contact = matches[0];
    if (!contact) {
      const created = await post('contacts',{firstname:first,lastname:last,email,phone:[{number:phone,type:'work'}],company:brokerage});
      contact = created.data ?? created;
    }
    if (!contact._id) throw new Error('Missing contact ID');
    const description = ['Website · Agent Referral page', first+' '+last,email,phone,notes].filter(Boolean).map(escapeText).join('<br>');
    await post('board/'+board,{name:first+' '+last,stage:'Unverified',relatedContacts:[{_id:contact._id}],
      BmjuZjba6YtDc6NKx:brokerage,KxZKtHwwvt5MiPR2C:area,Zy23ekNpxcJxQZvm2:method,description});
    return new Response(null,{status:201});
  } catch (error) {
    console.error('Agent referral submission:',error.message);
    return new Response(null,{status:502});
  }
}
