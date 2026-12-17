const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
  'Accept': 'text/html,application/xhtml+xml'
};

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function decodeHtmlEntities(str) {
  if (!str) return '';
  const named = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&quot;': '"',
    '&apos;': "'",
    '&#39;': "'",
    '&lt;': '<',
    '&gt;': '>',
    '&rsquo;': '’',
    '&lsquo;': '‘',
    '&rdquo;': '”',
    '&ldquo;': '“',
    '&mdash;': '—',
    '&ndash;': '–',
    '&hellip;': '…',
    '&ccedil;': 'ç',
    '&Ccedil;': 'Ç',
    '&ouml;': 'ö',
    '&Ouml;': 'Ö',
    '&uuml;': 'ü',
    '&Uuml;': 'Ü'
  };
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&[a-zA-Z0-9#]+;/g, (entity) => named[entity] || entity);
}

function extractMetaTag(html, attrNames) {
  for (const name of attrNames) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=(["'])([\\s\\S]*?)\\1`, 'i');
    const regex2 = new RegExp(`<meta[^>]+content=(["'])([\\s\\S]*?)\\1[^>]+(?:property|name)=["']${escaped}["']`, 'i');
    const match = html.match(regex1) || html.match(regex2);
    if (match && match[2]) {
      return decodeHtmlEntities(match[2].trim());
    }
  }
  return '';
}

function resolveImageUrl(rawUrl, baseUrl) {
  if (!rawUrl) return '';
  try {
    const resolved = new URL(rawUrl, baseUrl).href;
    if (!/^https?:\/\//i.test(resolved)) return '';
    if (/(?:1x1|pixel|spacer|blank\.gif|logo-default)/i.test(resolved)) return '';
    return resolved;
  } catch {
    return '';
  }
}

export async function onRequestGet({ request, waitUntil }) {
  const reqUrl = new URL(request.url);
  const targetUrl = reqUrl.searchParams.get('url') || '';

  if (!targetUrl || !isValidHttpUrl(targetUrl)) {
    return Response.json({ error: 'Invalid url parameter' }, { status: 400 });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(reqUrl.toString(), { method: 'GET' });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  try {
    const upstream = await fetch(targetUrl, {
      signal: AbortSignal.timeout(7000),
      headers: DEFAULT_HEADERS,
      cf: { cacheTtl: 1800 }
    });

    if (!upstream.ok) {
      return Response.json(
        { image: '', resolvedUrl: upstream.url || targetUrl },
        { status: 200, headers: { 'Access-Control-Allow-Origin': '*' } }
      );
    }

    const finalUrl = upstream.url || targetUrl;
    const html = await upstream.text();
    const rawImage = extractMetaTag(html, [
      'og:image',
      'og:image:secure_url',
      'twitter:image',
      'twitter:image:src'
    ]);
    const image = resolveImageUrl(rawImage, finalUrl);

    const res = new Response(JSON.stringify({ image, resolvedUrl: finalUrl }), {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=1800'
      }
    });

    if (cache && typeof waitUntil === 'function') {
      waitUntil(cache.put(cacheKey, res.clone()));
    }
    return res;
  } catch {
    return Response.json(
      { image: '', resolvedUrl: targetUrl },
      { status: 200, headers: { 'Access-Control-Allow-Origin': '*' } }
    );
  }
}
