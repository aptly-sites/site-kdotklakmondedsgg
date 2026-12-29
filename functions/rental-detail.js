// Each listing shares one HTML template. Identify the individual home in the
// response headers so crawlers receive its canonical before any scripts run.
export async function onRequest({ request, next }) {
  const response = await next();
  if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) {
    return response;
  }

  const result = new Response(response.body, response);
  const id = new URL(request.url).searchParams.get('id');
  if (id) {
    const canonical = new URL('https://site-kdotklakmondedsgg.pages.dev/rental-detail');
    canonical.searchParams.set('id', id);
    result.headers.append('Link', '<' + canonical.href + '>; rel="canonical"');
  } else {
    result.headers.set('X-Robots-Tag', 'noindex');
  }
  return result;
}
