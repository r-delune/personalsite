const html = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><title>Temporarily unavailable</title></head><body><main><h1>Temporarily unavailable</h1></main></body></html>";
const retirementWorker = "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', event => event.waitUntil((async () => {\n  for (const key of await caches.keys()) if (key.startsWith('bd-pwa-')) await caches.delete(key);\n  await self.registration.unregister();\n  await self.clients.claim();\n  for (const client of await self.clients.matchAll({type:'window'})) await client.navigate(client.url);\n})()));\n";
export default {
  async fetch(request) {
    const url = new URL(request.url);
    // Only the custom hostname is hidden. Pages URLs continue to serve the
    // exact preserved release; this is a fixed upstream, never an open proxy.
    if (url.hostname !== 'me.rdelune.dev') {
      if (!['GET', 'HEAD'].includes(request.method))
        return new Response('Method not allowed', {status:405});
      const upstream = new URL(url.pathname + url.search, 'https://3521ae3e.rdelune-personalsite.pages.dev');
      const forwarded = new Headers();
      for (const name of ['Accept', 'Accept-Encoding', 'Range', 'If-None-Match', 'If-Modified-Since']) {
        const value = request.headers.get(name);
        if (value) forwarded.set(name, value);
      }
      const response = await fetch(upstream, {method:request.method,headers:forwarded,redirect:'manual'});
      return new Response(response.body, {status:response.status,headers:response.headers});
    }
    const path = url.pathname;
    const headers = {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Strict-Transport-Security': 'max-age=31536000',
      'Content-Type': 'text/html; charset=utf-8',
    };
    let body=html, status=503;
    if (path === '/sw.js') {
      body=retirementWorker; status=200;
      headers['Content-Type']='application/javascript';
    } else if (path === '/robots.txt') {
      body='User-agent: *\nDisallow: /\n'; status=200;
      headers['Content-Type']='text/plain; charset=utf-8';
    } else headers['Retry-After']='3600';
    return new Response(request.method==='HEAD' ? null : body, {status,headers});
  }
};
