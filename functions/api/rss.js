const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
  'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'
};

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function onRequestGet({ request, waitUntil }) {
  const reqUrl = new URL(request.url);
  const feedUrl = reqUrl.searchParams.get('url') || '';

  if (!feedUrl) {
    return new Response('Missing url parameter', { status: 400 });
  }
  if (!isValidHttpUrl(feedUrl)) {
    return new Response('Invalid url parameter', { status: 400 });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(reqUrl.toString(), { method: 'GET' });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  try {
    const upstream = await fetch(feedUrl, {
      signal: AbortSignal.timeout(8000),
      headers: DEFAULT_HEADERS,
      cf: { cacheTtl: 300, cacheEverything: true }
    });

    if (!upstream.ok) {
      return new Response(`Upstream HTTP ${upstream.status}`, {
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }

    const body = await upstream.text();
    const looksLikeXml = body.includes('<rss') || body.includes('<feed') || body.includes('<?xml');
    if (!looksLikeXml) {
      return new Response('Upstream response is not valid RSS/Atom XML', {
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*' }
      });
    }

    const res = new Response(body, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300'
      }
    });

    if (cache && typeof waitUntil === 'function') {
      waitUntil(cache.put(cacheKey, res.clone()));
    }
    return res;
  } catch (err) {
    return new Response(`Error: ${err.message}`, {
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' }
    });
  }
}
