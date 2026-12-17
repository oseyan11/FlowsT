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
    '&Uuml;': 'Ü',
    '&scaron;': 'š',
    '&euro;': '€',
    '&copy;': '©'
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

function extractArticleFromJsonLd(html) {
  const scripts = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const tag of scripts) {
    const inner = tag.replace(/^<script[^>]*>|<\/script>$/gi, '').trim();
    if (!inner) continue;
    try {
      const parsed = JSON.parse(inner);
      const candidates = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed['@graph'])
          ? parsed['@graph']
          : [parsed];

      for (const node of candidates) {
        if (!node || typeof node !== 'object') continue;
        const body = typeof node.articleBody === 'string' ? node.articleBody.trim() : '';
        if (body.length >= 200) {
          const headline = typeof node.headline === 'string' ? decodeHtmlEntities(node.headline.trim()) : '';
          let image = '';
          if (typeof node.image === 'string') image = node.image;
          else if (Array.isArray(node.image) && node.image[0]) {
            image = typeof node.image[0] === 'string' ? node.image[0] : (node.image[0].url || '');
          } else if (node.image && typeof node.image.url === 'string') {
            image = node.image.url;
          }

          const paragraphs = body
            .split(/\n{2,}|\r\n\r\n/)
            .map((p) => p.trim())
            .filter((p) => p.length > 30);

          const finalParagraphs = paragraphs.length > 1
            ? paragraphs
            : (body.match(/[^.!?]+[.!?]+(?:\s+[^.!?]+[.!?]+){0,2}/g) || [body]).map((s) => s.trim()).filter(Boolean);

          return {
            title: headline,
            image,
            content: finalParagraphs.map((p) => `<p>${decodeHtmlEntities(p)}</p>`).join('\n')
          };
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return null;
}

function isBoilerplateParagraph(text) {
  if (!text || text.length < 45) return true;
  return /(?:tüm hakları saklıdır|çerez politikası|gizlilik politikası|kvkk|abone ol|bizi takip edin|haberleri kaçırmayın|google news['’]?te|yorum yaz|copyright ©)/i.test(text);
}

function sanitizeArticleFragment(fragment) {
  return fragment
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
    .replace(/<(?:nav|header|footer|aside|form|button|iframe)[\s\S]*?<\/(?:nav|header|footer|aside|form|button|iframe)>/gi, '')
    .replace(/<(?!\/?(?:p|h2|h3|strong|em|b|i|br|ul|ol|li)\b)[^>]+>/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractParagraphsHtml(html) {
  const rawParagraphs = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
  const kept = [];
  const seen = new Set();

  for (const p of rawParagraphs) {
    const text = decodeHtmlEntities(p.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (isBoilerplateParagraph(text)) continue;
    if (seen.has(text)) continue;
    seen.add(text);
    kept.push(`<p>${text}</p>`);
  }

  return kept.join('\n');
}

export async function onRequestGet({ request, waitUntil }) {
  const reqUrl = new URL(request.url);
  const articleUrl = reqUrl.searchParams.get('url') || '';

  if (!articleUrl) {
    return Response.json({ error: 'Missing url parameter' }, { status: 400 });
  }
  if (!isValidHttpUrl(articleUrl)) {
    return Response.json({ error: 'Invalid url parameter' }, { status: 400 });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(reqUrl.toString(), { method: 'GET' });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  try {
    const upstream = await fetch(articleUrl, {
      signal: AbortSignal.timeout(9000),
      headers: DEFAULT_HEADERS,
      cf: { cacheTtl: 1800 }
    });

    if (!upstream.ok) {
      return Response.json(
        { error: `Upstream HTTP ${upstream.status}` },
        { status: 502, headers: { 'Access-Control-Allow-Origin': '*' } }
      );
    }

    const finalUrl = upstream.url || articleUrl;
    const html = await upstream.text();

    let title = extractMetaTag(html, ['og:title', 'twitter:title']);
    if (!title) {
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      if (h1Match) {
        title = decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, '').trim());
      }
    }
    if (!title) {
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) title = decodeHtmlEntities(titleMatch[1].replace(/\s*[-|]\s*[^-|]+$/, '').trim());
    }

    const metaImage = resolveImageUrl(
      extractMetaTag(html, ['og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src']),
      finalUrl
    );

    let content = '';
    let image = metaImage;

    const ldData = extractArticleFromJsonLd(html);
    if (ldData) {
      content = ldData.content;
      if (!title && ldData.title) title = ldData.title;
      if (!image && ldData.image) image = resolveImageUrl(ldData.image, finalUrl);
    }

    if (!content) {
      const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
      if (articleMatch) {
        const articleParagraphs = extractParagraphsHtml(articleMatch[1]);
        if (articleParagraphs.replace(/<[^>]+>/g, '').length >= 180) {
          content = articleParagraphs;
        } else {
          const sanitized = decodeHtmlEntities(sanitizeArticleFragment(articleMatch[1]));
          if (sanitized.replace(/<[^>]+>/g, '').length >= 180) {
            content = sanitized;
          }
        }
      }
    }

    if (!content) {
      const bodyOnly = html
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<(?:nav|header|footer|aside)[\s\S]*?<\/(?:nav|header|footer|aside)>/gi, '');
      content = extractParagraphsHtml(bodyOnly);
    }

    const payload = { title, image, content };
    const res = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': content ? 'public, max-age=1800' : 'no-store'
      }
    });

    if (content && cache && typeof waitUntil === 'function') {
      waitUntil(cache.put(cacheKey, res.clone()));
    }
    return res;
  } catch (err) {
    return Response.json(
      { error: err.message },
      { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } }
    );
  }
}
