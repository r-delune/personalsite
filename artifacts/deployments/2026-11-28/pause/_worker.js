const html = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Brian Dillon</title>\n<link rel=\"icon\" href=\"/favicon.svg\" type=\"image/svg+xml\">\n<style>\n  html,body{margin:0;height:100%;background:#07080a;color:#c9cdd3;font:15px/1.6 ui-sans-serif,system-ui,-apple-system,\"Helvetica Neue\",sans-serif}\n  main{min-height:100%;display:grid;place-items:center;text-align:center;padding:2rem;box-sizing:border-box}\n  h1{font-weight:400;letter-spacing:.32em;text-transform:uppercase;font-size:.8rem;margin:0 0 1.2rem;color:#8b929c}\n  p{margin:.3rem 0}\n  a{color:#c9cdd3;text-decoration:none;border-bottom:1px solid #3a3f47}\n  a:hover{border-color:#c9cdd3}\n  .glow{width:6px;height:6px;border-radius:50%;background:#9fb4c8;margin:0 auto 2rem;box-shadow:0 0 24px 6px rgba(159,180,200,.35);animation:b 4s ease-in-out infinite}\n  @keyframes b{50%{opacity:.35;box-shadow:0 0 10px 2px rgba(159,180,200,.2)}}\n</style>\n</head>\n<body>\n<main><div>\n  <div class=\"glow\"></div>\n  <h1>Work in progress</h1>\n  <p>The site is being reworked and will be back soon.</p>\n  <p><a href=\"https://rdelune.dev\">rdelune.dev</a></p>\n</div></main>\n\n</body>\n</html>\n";
const retirementWorker = "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', event => event.waitUntil((async () => {\n  for (const key of await caches.keys()) await caches.delete(key);\n  await self.clients.claim();\n  const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});\n  await self.registration.unregister();\n  await Promise.allSettled(windows.map(client => client.navigate(client.url)));\n})()));\n";
export default {
  async fetch(request) {
    const url = new URL(request.url);
    // Only the custom hostname is hidden. Pages URLs continue to serve the
    // exact preserved release; this is a fixed upstream, never an open proxy.
    if (url.hostname !== 'me.rdelune.dev') {
      if (!['GET', 'HEAD'].includes(request.method))
        return new Response('Method not allowed', {status:405});
      const upstream = new URL(url.pathname + url.search, 'https://98c592df.rdelune-personalsite.pages.dev');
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
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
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
