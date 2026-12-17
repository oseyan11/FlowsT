const express = require('express');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7'
};

// Bounded in-memory TTL caches
function createTTLCache(ttlMs, maxEntries = 300) {
  const store = new Map();
  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expiresAt) {
        store.delete(key);
        return null;
      }
      return entry.value;
    },
    set(key, value) {
      if (store.size >= maxEntries) {
        const oldestKey = store.keys().next().value;
        if (oldestKey) store.delete(oldestKey);
      }
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
    }
  };
}

const rssCache = createTTLCache(5 * 60 * 1000, 150);
const metaCache = createTTLCache(30 * 60 * 1000, 400);
const articleCache = createTTLCache(30 * 60 * 1000, 200);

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

app.get('/api/rss', async (req, res) => {
  const feedUrl = typeof req.query?.url === 'string' ? req.query.url : '';

  if (!feedUrl) {
    return res.status(400).send('Missing url parameter');
  }
  if (!isValidHttpUrl(feedUrl)) {
    return res.status(400).send('Invalid url parameter');
  }

  const cached = rssCache.get(feedUrl);
  if (cached) {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(cached);
  }

  try {
    const response = await fetch(feedUrl, {
      timeout: 8000,
      headers: {
        ...DEFAULT_HEADERS,
        'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'
      }
    });

    if (!response.ok) {
      res.set('Access-Control-Allow-Origin', '*');
      return res.status(502).send(`Upstream HTTP ${response.status}`);
    }

    const body = await response.text();
    const looksLikeXml = body.includes('<rss') || body.includes('<feed') || body.includes('<?xml');
    if (!looksLikeXml) {
      res.set('Access-Control-Allow-Origin', '*');
      return res.status(502).send('Upstream response is not valid RSS/Atom XML');
    }

    rssCache.set(feedUrl, body);
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(body);
  } catch (err) {
    res.set('Access-Control-Allow-Origin', '*');
    return res.status(500).send(`Error: ${err.message}`);
  }
});

app.get('/api/meta', async (req, res) => {
  const targetUrl = typeof req.query?.url === 'string' ? req.query.url : '';

  if (!targetUrl || !isValidHttpUrl(targetUrl)) {
    return res.status(400).json({ error: 'Invalid url parameter' });
  }

  const cached = metaCache.get(targetUrl);
  if (cached) {
    res.set('Access-Control-Allow-Origin', '*');
    return res.status(200).json(cached);
  }

  try {
    const response = await fetch(targetUrl, {
      timeout: 7000,
      headers: {
        ...DEFAULT_HEADERS,
        'Accept': 'text/html,application/xhtml+xml'
      }
    });

    if (!response.ok) {
      return res.status(200).json({ image: '', resolvedUrl: response.url || targetUrl });
    }

    const finalUrl = response.url || targetUrl;
    const html = await response.text();
    const rawImage = extractMetaTag(html, [
      'og:image',
      'og:image:secure_url',
      'twitter:image',
      'twitter:image:src'
    ]);
    const image = resolveImageUrl(rawImage, finalUrl);
    const result = { image, resolvedUrl: finalUrl };
    metaCache.set(targetUrl, result);

    res.set('Access-Control-Allow-Origin', '*');
    return res.status(200).json(result);
  } catch {
    res.set('Access-Control-Allow-Origin', '*');
    return res.status(200).json({ image: '', resolvedUrl: targetUrl });
  }
});

app.get('/api/article', async (req, res) => {
  const articleUrl = typeof req.query?.url === 'string' ? req.query.url : '';

  if (!articleUrl) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }
  if (!isValidHttpUrl(articleUrl)) {
    return res.status(400).json({ error: 'Invalid url parameter' });
  }

  const cached = articleCache.get(articleUrl);
  if (cached) {
    res.set('Access-Control-Allow-Origin', '*');
    return res.status(200).json(cached);
  }

  try {
    const response = await fetch(articleUrl, {
      timeout: 9000,
      headers: {
        ...DEFAULT_HEADERS,
        'Accept': 'text/html,application/xhtml+xml'
      }
    });

    if (!response.ok) {
      return res.status(502).json({ error: `Upstream HTTP ${response.status}` });
    }

    const finalUrl = response.url || articleUrl;
    const html = await response.text();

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

    // 1. Try structured JSON-LD articleBody first (most accurate for Turkish news portals)
    const ldData = extractArticleFromJsonLd(html);
    if (ldData) {
      content = ldData.content;
      if (!title && ldData.title) title = ldData.title;
      if (!image && ldData.image) image = resolveImageUrl(ldData.image, finalUrl);
    }

    // 2. Try <article> tag paragraphs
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

    // 3. Fallback: aggregate substantive <p> elements across the page
    if (!content) {
      const bodyOnly = html
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<(?:nav|header|footer|aside)[\s\S]*?<\/(?:nav|header|footer|aside)>/gi, '');
      content = extractParagraphsHtml(bodyOnly);
    }

    const payload = { title, image, content };
    if (content) {
      articleCache.set(articleUrl, payload);
    }

    res.set('Access-Control-Allow-Origin', '*');
    return res.status(200).json(payload);
  } catch (err) {
    res.set('Access-Control-Allow-Origin', '*');
    return res.status(500).json({ error: err.message });
  }
});

function renderBlockedFallbackHtml(message) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0F0E17; color: rgba(255,255,255,0.8); font-family: system-ui, -apple-system, sans-serif; padding: 24px; text-align: center; }
    .box { max-width: 340px; }
    h2 { font-size: 18px; margin: 0 0 8px; color: #fff; }
    p { font-size: 14px; line-height: 1.5; color: rgba(255,255,255,0.55); margin: 0; }
  </style>
</head>
<body>
  <div class="box">
    <h2>Sayfa Uygulama İçinde Görüntülenemedi</h2>
    <p>${message}</p>
  </div>
</body>
</html>`;
}

app.get('/api/page', async (req, res) => {
  const pageUrl = typeof req.query?.url === 'string' ? req.query.url : '';
  if (!pageUrl || !isValidHttpUrl(pageUrl)) {
    return res.status(400).type('html').send(renderBlockedFallbackHtml('Geçersiz haber bağlantısı.'));
  }

  try {
    const response = await fetch(pageUrl, {
      timeout: 10000,
      headers: {
        ...DEFAULT_HEADERS,
        'Accept': 'text/html,application/xhtml+xml'
      }
    });

    if (!response.ok) {
      return res.status(200).type('html').send(
        renderBlockedFallbackHtml(`Kaynak site doğrudan erişimi kısıtladı (HTTP ${response.status}). Üstteki Okuyucu modunu deneyebilirsiniz.`)
      );
    }

    const finalUrl = response.url || pageUrl;
    let html = await response.text();

    // Remove frame-blocking meta tags and force links/forms to stay inside the in-app view
    html = html
      .replace(/<meta[^>]+http-equiv=["'](?:X-Frame-Options|Content-Security-Policy)["'][^>]*>/gi, '')
      .replace(/target=["']_blank["']/gi, 'target="_self"')
      .replace(/target=["']_top["']/gi, 'target="_self"')
      .replace(/target=["']_parent["']/gi, 'target="_self"');

    const baseTag = `<base href="${finalUrl.replace(/"/g, '&quot;')}" target="_self">`;
    if (/<head[^>]*>/i.test(html)) {
      html = html.replace(/<head[^>]*>/i, (m) => `${m}\n${baseTag}`);
    } else {
      html = `${baseTag}\n${html}`;
    }

    res.set('Content-Type', 'text/html; charset=utf-8');
    res.set('Cache-Control', 'no-store');
    return res.status(200).send(html);
  } catch {
    return res.status(200).type('html').send(
      renderBlockedFallbackHtml('Haber sayfasına şu anda ulaşılamadı. Lütfen tekrar deneyin.')
    );
  }
});

// Serve static frontend assets from root while blocking server/config internals
app.use(['/server.js', '/worker.js', '/build.js', '/package.json', '/package-lock.json', '/wrangler.toml', '/functions', '/_headers'], (_req, res) => {
  res.status(404).send('Not found');
});
app.use(express.static(__dirname));

app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Flow server listening on http://${HOST}:${PORT}`);
});
