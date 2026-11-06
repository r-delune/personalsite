import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, stat, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { matchSongs, editAlbum, privateFeed, renderLibrary, importList } from '../scripts/studio-library.mjs';

test('alias matching accepts version suffixes but exposes conflicting song associations', () => {
  const songs = [{ id: 1, name: 'Sick In Bansko', aliases: [] }, { id: 2, name: 'Sa Pa', aliases: ['AMBO_X1s21.mp3'] }];
  assert.deepEqual(matchSongs('Sick In Bansko_dn_3.mp3', songs).map(s => s.id), [1]);
  assert.deepEqual(matchSongs('sapavmmbus.mp3', songs), []);
  const ambiguous = [{ id: 3, name: 'The Eternal City', aliases: ['corona_5.mp3'] }, { id: 4, name: 'Weekender 8', aliases: ['corona_5(acid+reflect).mp3'] }];
  assert.equal(matchSongs('corona_5(acid+reflect)_dn.mp3', ambiguous).length, 2);
});

test('album changes preserve independent session order and enforce complete reorders', () => {
  const library = { tracks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], albums: { Vũ: { trackIds: ['a', 'b'] } }, history: [] };
  editAlbum(library, 'Vũ', 'add', ['c']);
  editAlbum(library, 'Vũ', 'reorder', ['c', 'b', 'a']);
  assert.deepEqual(library.tracks.map(t => t.id), ['a', 'b', 'c']);
  assert.throws(() => editAlbum(library, 'Vũ', 'reorder', ['c', 'b']), /every current/);
  editAlbum(library, 'Vũ', 'remove', ['b']);
  assert.deepEqual(library.albums.Vũ.trackIds, ['c', 'a']);
  assert.equal(library.history.length, 3);
});

test('private album projection uses version-specific media identity and never mutates published feed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'studio-library-'));
  try {
    const folder = join(root, '.local-tracks/studio'); await mkdir(folder, { recursive: true });
    const path = join(root, 'new.mp3'); await writeFile(path, 'audio'); const info = await stat(path);
    const selection = { sourcePath: path, localId: 'local:' + 'a'.repeat(24), bytes: info.size, mtimeMs: info.mtimeMs, duration: 110, sha256: 'b'.repeat(64) };
    const library = { tracks: [{ id: 'site:1', title: 'Tune' }, { id: 'draft:sapa', title: 'Sa Pa', selectedVersion: selection }], albums: { Vũ: { draft: true, trackIds: ['draft:sapa', 'site:1'] } } };
    await writeFile(join(folder, 'library.json'), JSON.stringify(library));
    await writeFile(join(folder, 'versions.json'), JSON.stringify({ selections: { '1': selection } }));
    const feed = { albums: [{ name: 'Vũ', tracks: [{ id: 1, title: 'Tune', r2_url: 'https://audio.example/old.mp3', duration_seconds: 90 }] }] };
    const projected = await privateFeed(feed, root);
    assert.deepEqual(projected.albums[0].tracks.map(t => t.title), ['Sa Pa', 'Tune']);
    assert(projected.albums[0].tracks[1].id.startsWith('studio:site:1:'));
    assert.equal(projected.albums[0].tracks[0].duration_seconds, 110);
    assert.deepEqual(projected.albums[0].tracks[0].section_times, []);
    assert.equal(feed.albums[0].tracks[0].r2_url, 'https://audio.example/old.mp3');
    await writeFile(path, 'changed audio');
    const stale = await privateFeed(feed, root);
    assert.deepEqual(stale.albums[0].tracks.map(t => t.id), [1]);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('the editable list roundtrips order, title and album changes while rejecting missing inventory rows', async () => {
  const root = await mkdtemp(join(tmpdir(), 'studio-list-'));
  try {
    await mkdir(join(root, '.local-tracks/studio'), { recursive: true });
    const library = { tracks: [{ id: 'a', title: 'A', status: 'Unreviewed', versions: [] }, { id: 'b', title: 'B', status: 'Unreviewed', versions: [] }], albums: { Vũ: { trackIds: ['a', 'b'] } }, history: [] };
    await renderLibrary(library, root);
    const markdown = await readFile(join(root, '.local-tracks/studio/TRACKS.md'), 'utf8');
    const rows = markdown.split('\n').filter(line => /^\| \d+ \|/.test(line));
    const edited = markdown.replace(rows.join('\n'), [...rows].reverse().join('\n')).replace('1. **A** — `a`\n2. **B** — `b`', '1. **B** — `b`\n2. **A** — `a`');
    importList(library, edited);
    assert.deepEqual(library.tracks.map(t => t.id), ['b', 'a']);
    assert.deepEqual(library.albums.Vũ.trackIds, ['b', 'a']);
    assert.throws(() => importList(library, edited.replace(rows[0], '')), /every master tune/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
