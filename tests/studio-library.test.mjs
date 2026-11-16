import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, stat, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { matchSongs, editAlbum, draftAlbumReport, privateFeed, renderLibrary, importList } from '../scripts/studio-library.mjs';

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
    const library = { tracks: [{ id: 'site:1', title: 'Tune' }, { id: 'draft:sapa', title: 'Sa Pa', visualNotes: 'private worksheet test phrase', selectedVersion: selection }], albums: { Vũ: { draft: true, trackIds: ['draft:sapa', 'site:1'] } } };
    await writeFile(join(folder, 'library.json'), JSON.stringify(library));
    await writeFile(join(folder, 'versions.json'), JSON.stringify({ selections: { '1': selection } }));
    const feed = { albums: [{ name: 'Vũ', tracks: [{ id: 1, title: 'Tune', r2_url: 'https://audio.example/old.mp3', duration_seconds: 90 }] }] };
    const projected = await privateFeed(feed, root);
    assert.deepEqual(projected.albums[0].tracks.map(t => t.title), ['Sa Pa', 'Tune']);
    assert(!JSON.stringify(projected).includes('private worksheet test phrase'));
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

test('studio suffixes are parsed in order and preserve the tune family', async () => {
  const { renderName, family } = await import('../scripts/studio-library.mjs');
  const examples = [
    ['Outhere_DN2x_SAFECM261.mp3', 'Outhere_DN2', ['dn2', 'x', 'safecm261']],
    ['AMBO_X1s21_cm26_SAFE.mp3', 'AMBO_X1s21', ['cm26', 'safe']],
    ['reflecto5 (sera AWL-leavibg2)3_RECOVERED_safeCM26.wav', 'reflecto53', ['recovered', 'safecm26']],
    ['Sick In Bansko_dn_3_SAFEBUTNOTGREAT.mp3', 'Sick In Bansko', ['dn3', 'safe', 'notgreat']],
    ['NIMAH GONE_dn_creep_dn3.mp3', 'NIMAH GONE_dn_creep', ['dn3']],
  ];
  for (const [name, base, tags] of examples) {
    assert.equal(family(name), family(base));
    assert.deepEqual(renderName(name).tags, tags);
  }
});

test('re-anchor a 16:53 arrangement to a 7:33 edit by normalized names', async () => {
  const { normalizeAnchor, reanchorCards, shotAuthoringInput } = await import('../scripts/shot-cards.mjs');
  const cards = [
    { anchor: { locator: normalizeAnchor('== Theme   RETURNS 4 PEAK # draft'), fallbackT: 580 }, status: 'looks-right' },
    { anchor: { locator: 'opening', fallbackT: 0 }, status: 'redo' },
    { anchor: { locator: 'long outro', fallbackT: 941 }, status: 'draft' },
    { anchor: { fallbackT: 250 }, status: 'draft' },
  ];
  const initial = JSON.stringify(cards);
  const result = reanchorCards(cards, [{ name: 'Opening', t: 0 }, { name: 'Theme Returns BREAK', t: 263 }, { name: 'Short outro', t: 441 }]);
  assert.deepEqual(result.map(card => card.state), ['moved', 'kept', 'orphaned', 're-anchor', 'new']);
  assert.equal(result[0].t, 263);
  assert.equal(JSON.stringify(cards), initial);
  assert.equal(shotAuthoringInput({ shotCards: cards, visualNotes: 'private' }).visualNotes, 'private');
});


test('draft report retains published Vũ order and counts private versions', () => {
  const order = ['site:4', 'roam:2', 'site:1', 'site:3', 'site:8', 'roam:7', 'roam:9', 'roam:5', 'draft:abcdef123456'];
  const tracks = order.map(id => ({id, title:id, selectedVersion:{duration:200}}));
  const library = { tracks, albums: { Vũ: {draft:true, trackIds:order} } };
  const feed = {albums:[{name:'Vũ', tracks:[{id:1,title:'Cloud Again'}, {id:8,title:'Roundy DN'}]}]};
  const [report] = draftAlbumReport(library, feed);
  assert.deepEqual(report.draft.map(tune => tune.id), order);
  assert.deepEqual(report.published.map(tune => tune.id), ['site:1','site:8']);
  assert.equal(report.removed.length, 0);
  assert.equal(report.added.length, 7);
  assert.equal(report.duration, 1800);
});
