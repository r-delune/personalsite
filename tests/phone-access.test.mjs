import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { createPhoneGateway, privateIPv4 } from '../scripts/phone-access.mjs';

const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const close = server => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
test('phone gateway requires its private link, restricts requests, and preserves audio ranges', async () => {
  const upstream = createServer((req, res) => {
    assert.equal(req.headers.cookie, undefined);
    assert.equal(req.headers['x-forwarded-for'], undefined);
    if (req.url === '/__local-tracks/audio/test') {
      assert.equal(req.headers.range, 'bytes=0-3');
      res.writeHead(206, { 'Content-Range': 'bytes 0-3/10', 'Content-Length': 4 });
      return res.end('song');
    }
    res.end(req.headers['x-phone-gateway'] === '1' ? 'page' : 'unmarked');
  });
  await listen(upstream);
  const { server } = createPhoneGateway({ host: '127.0.0.1', port: 4356, upstreamPort: upstream.address().port, token: 'a'.repeat(64) });
  await listen(server);
  const call = (path, headers = {}, method = 'GET') => new Promise((resolve, reject) => {
    const req = request({ hostname: '127.0.0.1', port: server.address().port, path, method, headers: { host: '127.0.0.1:4356', ...headers } }, res => {
      let body = ''; res.on('data', chunk => body += chunk); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject); req.end();
  });
  try {
    for (const path of ['/unreleased', '/__local-tracks/catalogue', '/__local-tracks/audio/test', '/@fs/private']) assert.equal((await call(path)).status, 403);
    assert.equal((await call('/phone-connect?key=wrong')).status, 403);
    assert.equal((await call('/phone-connect?key=' + encodeURIComponent('é'.repeat(64)))).status, 403);
    const login = await call('/phone-connect?key=' + 'a'.repeat(64));
    assert.equal(login.status, 303);
    assert.equal(login.headers.location, '/unreleased');
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    assert.match(login.headers['set-cookie'][0], /HttpOnly; SameSite=Strict/);
    assert.equal((await call('/unreleased', { cookie })).body, 'page');
    assert.equal((await call('/unreleased', { cookie, host: 'evil.example:4356' })).status, 403);
    assert.equal((await call('/unreleased', { cookie, origin: 'https://evil.example' })).status, 403);
    assert.equal((await call('/unreleased', { cookie, 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal((await call('/unreleased', { cookie }, 'POST')).status, 405);
    const audio = await call('/__local-tracks/audio/test', { cookie, range: 'bytes=0-3', 'x-forwarded-for': 'evil' });
    assert.equal(audio.status, 206);
    assert.equal(audio.headers['content-range'], 'bytes 0-3/10');
    assert.equal(audio.headers['cache-control'], 'no-store');
    assert.equal(audio.body, 'song');
    assert.equal((await call('/unreleased', { cookie }, 'HEAD')).body, '');
    // Drafts, the writing desk and publishing never pass through the phone link.
    for (const path of ['/__writing/posts', '/__writing/post?id=a.md', '/writing/desk', '/writing/preview?id=a.md', '/__site/publish', '/albums', '/__albums', '/lab/storyboard?album=vu', '/lab/faces', '/lab/faces/', '/lab/weather', '/lab/weather/', '/__lab/weather-presets', '/__lab/weather-workbench'])
      assert.equal((await call(path, { cookie })).status, 403, path);
    assert.equal((await call('/writing', { cookie })).body, 'page');
  } finally { await close(server); await close(upstream); }
});
test('phone listener selects only private IPv4 addresses', () => {
  for (const ip of ['192.168.1.2', '10.0.0.4', '172.16.0.2', '172.31.9.2']) assert(privateIPv4(ip));
  for (const ip of ['0.0.0.0', '127.0.0.1', '8.8.8.8', '172.32.0.1', '::']) assert(!privateIPv4(ip));
});
