const fetch = require('node-fetch');

exports.handler = async function(event) {
  const articleUrl = event.queryStringParameters?.url;
  
  if (!articleUrl) {
    return { statusCode: 400, body: 'Missing url parameter' };
  }

  try {
    const response = await fetch(articleUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'tr-TR,tr;q=0.9'
      }
    });

    const html = await response.text();

    // İçerik çıkarma — sırayla dene
    let content = '';
    let title = '';

    // Title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch) title = titleMatch[1].replace(/\s*[-|]\s*[^-|]+$/, '').trim();

    // 1. article tag
    const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    if (articleMatch) content = articleMatch[1];

    // 2. Yaygın içerik class'ları
    if (!content) {
      const patterns = [
        /class="[^"]*(?:news-detail|article-body|article-content|haber-detay|detay-icerik|content-body|post-content|entry-content|story-body)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|section|article)>/i
      ];
      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match) { content = match[1]; break; }
      }
    }

    // 3. En uzun <p> bloğu
    if (!content) {
      const paragraphs = html.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
      content = paragraphs
        .filter(p => p.replace(/<[^>]+>/g, '').trim().length > 100)
        .join('\n');
    }

    // HTML temizle, sadece p, h2, h3, img bırak
    const clean = content
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<(?!\/?(?:p|h2|h3|img|strong|em|b|i|br)[^>]*>)[^>]+>/gi, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title, content: clean })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: err.message })
    };
  }
};
