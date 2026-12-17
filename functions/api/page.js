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

export async function onRequestGet({ request }) {
  const reqUrl = new URL(request.url);
  const pageUrl = reqUrl.searchParams.get('url') || '';

  if (!pageUrl || !isValidHttpUrl(pageUrl)) {
    return new Response(renderBlockedFallbackHtml('Geçersiz haber bağlantısı.'), {
      status: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }

  try {
    const upstream = await fetch(pageUrl, {
      signal: AbortSignal.timeout(10000),
      headers: DEFAULT_HEADERS
    });

    if (!upstream.ok) {
      return new Response(
        renderBlockedFallbackHtml(`Kaynak site doğrudan erişimi kısıtladı (HTTP ${upstream.status}). Üstteki Okuyucu modunu deneyebilirsiniz.`),
        {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
        }
      );
    }

    const finalUrl = upstream.url || pageUrl;
    let html = await upstream.text();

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

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  } catch {
    return new Response(
      renderBlockedFallbackHtml('Haber sayfasına şu anda ulaşılamadı. Lütfen tekrar deneyin.'),
      {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
      }
    );
  }
}
