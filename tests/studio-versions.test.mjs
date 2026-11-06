import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { studioStore } from '../scripts/studio-versions.mjs';

test('private selections persist, retain upstream identity, flag changed files and restore with history', async () => {
  const root = await mkdtemp(join(tmpdir(), 'studio-'));
  try {
    await mkdir(join(root, 'src/content'), { recursive: true });
    const baseline = { albums: [{ name: 'Album', artwork_url: 'https://audio.example/cover.jpg', tracks: [{ id: 12, title: 'Tune', format: 'mp3', is_published: true, r2_url: 'https://audio.example/original.mp3', duration_seconds: 90 }] }] };
    const feed = join(root, 'src/content/showcase.json');
    await writeFile(feed, JSON.stringify(baseline));
    const source = join(root, 'new.mp3'); await writeFile(source, 'new audio');
    const localId = 'local:' + 'a'.repeat(24);
    const index = { tracks: [{ id: localId, title: 'New recording', duration: 100 }], files: new Map([['a'.repeat(24), { path: source, root }]]) };
    const store = studioStore(root);
    await store.update({ action: 'select', id: '12', localId, revision: 0 }, index);
    const reopened = studioStore(root);
    const state = await reopened.read();
    assert.equal(state.revision, 1);
    assert.equal(state.selections['12'].upstream.r2_url, baseline.albums[0].tracks[0].r2_url);
    assert.match(state.selections['12'].sha256, /^[a-f0-9]{64}$/);
    assert.equal((await reopened.catalogue(index)).selections[0].available, true);
    await writeFile(source, 'newer recording with a different length');
    assert.equal((await reopened.catalogue(index)).selections[0].available, false);
    await assert.rejects(reopened.update({ action: 'restore', id: '12', revision: 0 }, index), /list changed/);
    await reopened.update({ action: 'restore', id: '12', revision: 1 }, index);
    const restored = await reopened.read();
    assert.deepEqual(restored.selections, {});
    assert.equal(restored.history.length, 2);
    assert.equal(restored.history[1].previous.localId, localId);
    assert.deepEqual(JSON.parse(await (await import('node:fs/promises')).readFile(feed)), baseline);
    await assert.rejects(reopened.update({ action: 'select', id: '12', localId: 'missing', revision: 2 }, index), /local library/);
    await assert.rejects(reopened.update({ action: 'select', id: '999', localId, revision: 2 }, index), /existing site tune/);
    await reopened.update({ action: 'select', id: '12', localId, revision: 2 }, index);
    baseline.albums[0].tracks[0].id = 13;
    await writeFile(feed, JSON.stringify(baseline));
    assert.equal((await reopened.catalogue(index)).selections[0].upstreamPresent, false);
    await reopened.update({ action: 'restore', id: '12', revision: 3 }, index);
    assert.deepEqual((await reopened.read()).selections, {});
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('concurrent stale edits cannot overwrite a saved selection', async () => {
  const root = await mkdtemp(join(tmpdir(), 'studio-'));
  try {
    await mkdir(join(root, 'src/content'), { recursive: true });
    await writeFile(join(root, 'src/content/showcase.json'), JSON.stringify({ albums: [{ name: 'Album', artwork_url: 'https://audio.example/c.jpg', tracks: [{ id: 1, title: 'Tune', format: 'mp3', is_published: true, r2_url: 'https://audio.example/a.mp3', duration_seconds: 90 }] }] }));
    const source = join(root, 'a.mp3'); await writeFile(source, 'audio');
    const localId = 'local:' + 'b'.repeat(24);
    const index = { tracks: [{ id: localId, title: 'New', duration: 100 }], files: new Map([['b'.repeat(24), { path: source, root }]]) };
    const store = studioStore(root);
    const results = await Promise.allSettled([store.update({ action: 'select', id: '1', localId, revision: 0 }, index), store.update({ action: 'restore', id: '1', revision: 0 }, index)]);
    assert.equal(results[0].status, 'fulfilled'); assert.equal(results[1].status, 'rejected');
    assert((await store.read()).selections['1']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('studio write API rejects remote clients, cross-origin saves and missing tokens before indexing audio', async () => {
  const { localTracks } = await import('../scripts/local-tracks.mjs');
  let handler;
  localTracks({ directory: '/does-not-exist' }).hooks['astro:server:setup']({ server: {
    httpServer: { address: () => ({ port: 4357 }) },
    middlewares: { use: value => { handler = value; } },
  } });
  for (const [remoteAddress, headers] of [
    ['192.168.1.12', { host: '127.0.0.1:4357' }],
    ['127.0.0.1', { host: '127.0.0.1:4357', origin: 'https://other.example', 'content-type': 'application/json' }],
    ['127.0.0.1', { host: '127.0.0.1:4357', origin: 'http://127.0.0.1:4357', 'content-type': 'application/json' }],
  ]) {
    const res = { statusCode: 200, setHeader() {}, end() {} };
    await handler({ url: '/__local-tracks/studio', method: 'POST', headers, socket: { remoteAddress } }, res, () => { throw new Error('Unexpected fallthrough'); });
    assert.equal(res.statusCode, 403);
  }
});
