import { onRequestGet as handleRss } from './functions/api/rss.js';
import { onRequestGet as handleMeta } from './functions/api/meta.js';
import { onRequestGet as handleArticle } from './functions/api/article.js';
import { onRequestGet as handlePage } from './functions/api/page.js';

const API_ROUTES = {
  '/api/rss': handleRss,
  '/api/meta': handleMeta,
  '/api/article': handleArticle,
  '/api/page': handlePage
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const handler = API_ROUTES[url.pathname];

    if (handler) {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
          }
        });
      }

      if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405 });
      }

      return handler({
        request,
        env,
        waitUntil: ctx.waitUntil.bind(ctx)
      });
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status === 404 && !url.pathname.includes('.')) {
        return env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), request));
      }
      return assetRes;
    }

    return new Response('Not Found', { status: 404 });
  }
};
