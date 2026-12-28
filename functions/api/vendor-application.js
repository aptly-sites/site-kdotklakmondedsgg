const limits = { business: 160, contact: 160, email: 254, phone: 30, trade: 120, street: 160, city: 100, state: 40, zip: 10, notes: 1500 };

export async function onRequestPost({request, env}) {
  const respond = status => new Response(null, {status});
  if (request.headers.get('Origin') !== new URL(request.url).origin) return respond(403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return respond(415);
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== 'object') return respond(400);
  if (data.website) return respond(204);
  for (const [field, limit] of Object.entries(limits)) {
    const value = data[field] ?? '';
    if (typeof value !== 'string' || value.length > limit) return respond(400);
    data[field] = value.trim();
    if (field !== 'notes' && !data[field]) return respond(400);
  }
  if (!/^\S+@\S+\.\S+$/.test(data.email) || !/^[+\d(). -]+$/.test(data.phone) ||
      !/^\d{7,15}$/.test(data.phone.replace(/\D/g, '')) || !/^\d{5}(-\d{4})?$/.test(data.zip)) return respond(400);
  if (!env.APTLY_API_KEY) return respond(503);
  const card = {
    name: data.business, stage: 'Needs Review', email: data.email, phoneNumber: data.phone,
    vendorType: data.trade, address: {street: data.street, city: data.city, state: data.state, zip: data.zip},
    Ajz8pAMcjvPiY9Qck: data.contact, x26SaARoaarqnkAXy: data.notes
  };
  try {
    const result = await fetch('https://core-api.getaptly.com/api/board/vendor', {
      method: 'POST', headers: {'Content-Type': 'application/json', 'x-token': env.APTLY_API_KEY},
      body: JSON.stringify(card)
    });
    return respond(result.ok ? 201 : 502);
  } catch {
    return respond(502);
  }
}
