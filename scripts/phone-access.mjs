// Provides phone access tooling.
import { createServer, request } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function privateIPv4(address) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address);
}

export function createPhoneGateway({ host, port = 4356, upstreamPort = 4357, token = randomBytes(32).toString('hex') }) {
  const origin = `http://${host}:${port}`;
  const matches = (value) => typeof value === 'string' && Buffer.byteLength(value) === Buffer.byteLength(token) && timingSafeEqual(Buffer.from(value), Buffer.from(token));
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // An exact Host check also prevents DNS rebinding through another hostname.
    if (req.headers.host !== `${host}:${port}`) { res.writeHead(403); return res.end('Access denied'); }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    if (req.headers.origin && req.headers.origin !== origin) { res.writeHead(403); return res.end('Access denied'); }
    if (req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403); return res.end('Access denied'); }
    const url = new URL(req.url, origin);
    if (url.pathname === '/phone-connect' && matches(url.searchParams.get('key'))) {
      res.setHeader('Set-Cookie', `phone_access=${token}; HttpOnly; SameSite=Strict; Path=/`);
      res.writeHead(303, { Location: '/unreleased' });
      return res.end();
    }
    const cookie = req.headers.cookie?.split(';').map(value => value.trim()).find(value => value.startsWith('phone_access='))?.slice('phone_access='.length);
    if (!matches(cookie)) { res.writeHead(403); return res.end('Open the private phone link printed on your Mac.'); }
    // Private writing (drafts, the desk and its API) and publishing stay on the Mac.
    if (/^\/(?:__writing|__site|__lab\/weather-(?:presets|workbench)|__albums|albums|__local-tracks\/storyboard|lab\/(?:storyboard|faces|weather)|writing\/(?:desk|preview))(?:\/|$)/.test(url.pathname)) { res.writeHead(403); return res.end('Writing and publishing are only available on your Mac.'); }
    const headers = { ...req.headers, host: `127.0.0.1:${upstreamPort}` };
    delete headers.cookie;
    delete headers.authorization;
    delete headers.forwarded;
    for (const name of Object.keys(headers)) if (name.startsWith('x-forwarded-')) delete headers[name];
    headers['x-phone-gateway'] = '1';
    const upstream = request({ hostname: '127.0.0.1', port: upstreamPort, method: req.method, path: url.pathname + url.search, headers }, response => {
      const responseHeaders = { ...response.headers, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' };
      delete responseHeaders['set-cookie'];
      res.writeHead(response.statusCode, responseHeaders);
      response.pipe(res);
      response.on('error', () => res.destroy());
    });
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end('Local server unavailable. Keep pnpm dev:phone running on your Mac.');
    });
    res.on('close', () => upstream.destroy());
    upstream.end();
  });
  // The phone can browse and stream; Vite's development websocket stays private.
  server.on('upgrade', (_req, socket) => socket.destroy());
  return { server, link: `${origin}/phone-connect?key=${token}` };
}

async function main() {
  const addresses = Object.values(networkInterfaces()).flat().filter(item => item.family === 'IPv4' && !item.internal && privateIPv4(item.address));
  const host = process.env.PHONE_HOST || addresses[0]?.address;
  if (!addresses.some(item => item.address === host)) throw new Error('Connect to trusted Wi-Fi first. PHONE_HOST may select a private IPv4 address belonging to this Mac.');
  // A separate loopback-only dev server avoids changing any running preview.
  const reservation = createServer();
  await new Promise((resolve, reject) => { reservation.once('error', reject); reservation.listen(0, '127.0.0.1', resolve); });
  const upstreamPort = reservation.address().port;
  await new Promise(resolve => reservation.close(resolve));
  const child = spawn(process.execPath, ['scripts/astro.mjs', 'dev', '--host', '127.0.0.1', '--port', String(upstreamPort), '--ignore-lock'], { env: { ...process.env, PHONE_DEV_SERVER: '1' }, stdio: 'inherit', detached: process.platform !== 'win32' });
  const { server, link } = createPhoneGateway({ host, upstreamPort });
  const stop = () => {
    server.close();
    server.closeAllConnections();
    try { if (process.platform === 'win32') child.kill('SIGTERM'); else process.kill(-child.pid, 'SIGTERM'); } catch {}
  };
  child.on('error', error => { console.error(error.message); stop(); process.exitCode = 1; });
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  child.on('exit', code => { server.close(); server.closeAllConnections(); process.exitCode = code || 0; });
  server.on('error', error => { console.error(error.message); stop(); process.exitCode = 1; });
  server.listen(4356, host, () => console.log(`\nPhone access — trusted Wi-Fi only. Keep this Mac awake.\nOpen on your phone after Astro is ready:\n${link}\n\nTreat this link as a password. Ctrl-C turns access off; each start creates a new link.\n`));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(error => { console.error(error.message); process.exitCode = 1; });
