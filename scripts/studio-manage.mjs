import { readFile, writeFile, stat, mkdir, realpath } from 'node:fs/promises';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { loadEnv } from 'vite';
import { indexLocalTracks } from './local-tracks.mjs';
import { studioStore } from './studio-versions.mjs';
import { readLibrary, saveLibrary, matchSongs, family, editAlbum, importList } from './studio-library.mjs';
const run = promisify(execFile);
const root = process.cwd();
const args = process.argv.slice(2);
const command = args.shift();
const apply = args.includes('--apply');
const feed = JSON.parse(await readFile('src/content/showcase.json', 'utf8'));
const library = await readLibrary();
const resolveTrack = text => {
  const matches = library.tracks.filter(track => track.id === text || track.title.toLowerCase() === text.toLowerCase());
  if (matches.length !== 1) throw new Error(`Unknown or ambiguous tune: ${text}`);
  return matches[0];
};
if (command === 'refresh') {
  const directory = process.env.LOCAL_TRACKS_DIR || loadEnv('development', root, 'LOCAL_TRACKS_DIR').LOCAL_TRACKS_DIR;
  const index = await indexLocalTracks(directory);
  const { stdout } = await run('python3', ['scripts/studio-roam-aliases.py'], { maxBuffer: 16 * 1024 * 1024 });
  const songs = JSON.parse(stdout);
  const published = new Map();
  for (const album of feed.albums) {
    library.albums[album.name] ||= { trackIds: album.tracks.map(track => `site:${track.id}`), draft: false };
    for (const track of album.tracks) {
      const id = `site:${track.id}`;
      const known = songs.filter(song => song.renderIds.includes(track.id));
      const item = library.tracks.find(track => track.id === id) || { id, title: track.title, status: 'Published — audition if needed', nextAction: '', versions: [], publishedAlbums: [], roamSongId: known.length === 1 ? known[0].id : null };
      if (!library.tracks.includes(item)) library.tracks.push(item);
      item.publishedAlbums ||= []; if (!item.publishedAlbums.includes(album.name)) item.publishedAlbums.push(album.name);
      published.set(track.id, item);
    }
  }
  const report = { scannedAt: new Date().toISOString(), recordings: index.tracks.length, matched: [], ambiguous: [], unmatched: [], selected: [], unchanged: [] };
  const discovered = new Set();
  for (const local of index.tracks) {
    const source = index.files.get(local.id.slice(6)); const info = await stat(source.path);
    const relativePath = source.path.slice(source.root.length + 1);
    const matches = matchSongs(local.title, songs);
    // User explicitly identified AMBO_X1s21 as Sa Pa. Do not merge sapavmmbus with it.
    const saPa = local.title === 'AMBO_X1s21';
    const candidates = matches.flatMap(song => song.renderIds.filter(id => published.has(id)).map(id => ({ item: published.get(id), song })));
    const unique = [...new Map(candidates.map(candidate => [candidate.item.id, candidate])).values()];
    let item, reason;
    const association = library.associations?.[local.id];
    if (association) {
      item = library.tracks.find(track => track.id === association.id);
      if (!item) throw new Error(`Missing recorded association ${association.id}`);
      reason = association.reason;
    }
    else if (unique.length === 1) { item = unique[0].item; reason = 'Unique Roam song/render alias association'; }
    else if (unique.length > 1) { report.ambiguous.push({ relativePath, candidates: unique.map(x => ({ id: x.item.id, title: x.item.title })) }); }
    else if (matches.length === 1 && !saPa) {
      const id = `roam:${matches[0].id}`;
      item = library.tracks.find(track => track.id === id);
      if (!item) { item = { id, title: matches[0].name, roamSongId: matches[0].id, publishedAlbums: [], status: 'Unreviewed', nextAction: 'Drums / rhythm / groove; locators; levels; A/B; _SAFE', versions: [] }; library.tracks.push(item); }
      reason = 'Unique Roam alias; not published in site snapshot';
    }
    if (!item) {
      // Conservative explicit local families; ambiguous associations remain distinct.
      let group = family(local.title);
      const families = [/^monica\d*$/, /^xmastechno4/, /^electrocratloe10/, /^sapavmmbus/, /^staysharp\d*$/, /^skippingbansko/, /^atlya2/, /^anew/, /^zeroplusone/, /^mydrumlife/, /^walkwithalex2/];
      const rule = families.find(rule => rule.test(group)); if (rule) group = String(rule);
      if (saPa) group = 'user:sapa:ambo';
      const id = `draft:${createHash('sha256').update(group).digest('hex').slice(0, 12)}`;
      item = library.tracks.find(track => track.id === id);
      if (!item) { item = { id, title: saPa ? 'Sa Pa' : local.title, publishedAlbums: [], status: /MIX|ALBUM3/.test(local.title) ? 'Mix / reference — verify' : 'Unreviewed', nextAction: 'Drums / rhythm / groove; locators; levels; A/B; _SAFE', versions: [] }; library.tracks.push(item); }
      reason = saPa ? 'User rename: AMBO_X1s21 → Sa Pa' : 'Local family only; upstream association unconfirmed';
    }
    if (saPa) { item.aliases = [...new Set([...(item.aliases || []), 'AMBO_X1s21', 'Ambo'])]; }
    const version = { localId: local.id, title: local.title, relativePath, sourcePath: source.path, bytes: info.size, mtimeMs: info.mtimeMs, duration: local.duration, reason, missing: false };
    const old = item.versions.find(version => version.localId === local.id);
    if (old) Object.assign(old, version); else item.versions.push(version);
    discovered.add(local.id);
    (unique.length === 1 ? report.matched : report.unmatched).push({ id: item.id, title: item.title, relativePath, reason });
  }
  const store = studioStore();
  for (const item of library.tracks) {
    for (const version of item.versions) version.missing = !discovered.has(version.localId);
    const eligible = item.versions.filter(version => !version.missing && !version.relativePath.startsWith('BIN/'));
    // Prefer explicit higher version numbers, then latest mtime, never BIN over release candidates.
    const rank = version => {
      const name = version.title;
      const numbers = [...name.matchAll(/(?:_dn_?|_cm)(\d+)/gi)].map(match => Number(match[1]));
      return numbers.reduce((n, value) => n * 100 + value, 0);
    };
    eligible.sort((a, b) => rank(b) - rank(a) || b.mtimeMs - a.mtimeMs || a.relativePath.localeCompare(b.relativePath));
    const chosen = eligible.find(version => version.localId === item.preferredVersionLocalId) || eligible[0]; if (!chosen) continue;
    if (eligible[1] && rank(chosen) === rank(eligible[1]) && chosen.mtimeMs === eligible[1].mtimeMs && chosen.bytes !== eligible[1].bytes) {
      report.ambiguous.push({ id: item.id, title: item.title, reason: 'Equally ranked different recordings', paths: eligible.slice(0, 2).map(v => v.relativePath) }); continue;
    }
    const sha256 = createHash('sha256').update(await readFile(chosen.sourcePath)).digest('hex');
    const selection = { ...chosen, sha256, localTitle: chosen.title, selectedAt: new Date().toISOString(), pendingResync: true };
    if (item.id.startsWith('site:')) {
      const id = item.id.slice(5), state = await store.read(), previous = state.selections[id];
      if (previous?.sha256 === sha256 && previous.sourcePath === chosen.sourcePath && previous.mtimeMs === chosen.mtimeMs) report.unchanged.push(item.title);
      else {
        report.selected.push({ id: item.id, title: item.title, relativePath: chosen.relativePath, reason: chosen.reason });
        if (apply) await store.update({ action: 'select', id, localId: chosen.localId, revision: state.revision }, index);
      }
    }
    // Preserve previous local audio identity in the library history as files are replaced.
    if (apply && item.selectedVersion?.sha256 !== sha256) library.history.push({ at: new Date().toISOString(), action: 'version:auto', id: item.id, previous: item.selectedVersion || null, next: selection });
    if (apply) item.selectedVersion = selection;
    for (const version of item.versions) version.selected = version.localId === (apply ? chosen.localId : item.selectedVersion?.localId);
  }
  if (apply) await saveLibrary(library);
  await mkdir('.local-tracks/studio', { recursive: true });
  await writeFile('.local-tracks/studio/match-report.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ apply, recordings: report.recordings, publishedVersions: report.selected, unchanged: report.unchanged.length, ambiguous: report.ambiguous, masterTunes: library.tracks.length }, null, 2));
} else if (command === 'projects') {
  const { stdout } = await run('python3', ['scripts/studio-projects.py'], { maxBuffer: 16 * 1024 * 1024 });
  for (const item of JSON.parse(stdout)) {
    const track = library.tracks.find(track => track.id === item.id);
    if (!track) continue;
    const previous = track.project;
    track.projectCandidates = item.candidates;
    if (item.project) {
      if (previous?.path !== item.project.path || previous?.sha256 !== item.project.sha256) library.history.push({ at: new Date().toISOString(), action: 'project:refresh', id: track.id, previous: previous || null, next: item.project });
      track.project = item.project;
    } else if (previous) track.project = { ...previous, missing: true };
  }
  await saveLibrary(library);
  console.log(`Associated ${library.tracks.filter(track => track.project && !track.project.missing).length}/${library.tracks.length} projects; sets untouched.`);
} else if (command === 'project-set') {
  const [id, path] = args;
  const track = resolveTrack(id), actual = await realpath(path), info = await stat(actual);
  if (!info.isFile() || !actual.toLowerCase().endsWith('.als')) throw new Error('Choose an existing Ableton .als set');
  const previous = track.project;
  track.project = { path: actual, name: basename(actual, '.als'), identity: `${info.dev}:${info.ino}`, bytes: info.size, mtimeMs: info.mtimeMs,
    sha256: createHash('sha256').update(await readFile(actual)).digest('hex'), confidence: 'User association', reason: 'Project path supplied through chat', locators: null, review: false,
    aliases: [...new Set([...(previous?.aliases || []), ...(previous ? [previous.name] : []), basename(actual, '.als')])] };
  library.history.push({ at: new Date().toISOString(), action: 'project:set', id: track.id, previous: previous || null, next: track.project });
  await saveLibrary(library);
} else if (command === 'note' || command === 'next' || command === 'project-name') {
  const [id, text] = args; if (typeof text !== 'string') throw new Error('Provide the note or name');
  const track = resolveTrack(id);
  if (command === 'note') track.notes = [track.notes, text].filter(Boolean).join('\n');
  if (command === 'next') track.nextAction = text;
  if (command === 'project-name') {
    if (!track.project) throw new Error('Associate a project first');
    track.project.aliases = [...new Set([...(track.project.aliases || []), track.project.name])];
    track.project.name = text;
    track.project.customName = true;
  }
  library.history.push({ at: new Date().toISOString(), action: command, id: track.id, text }); await saveLibrary(library);
} else if (command === 'import-list') {
  const text = await readFile('.local-tracks/studio/TRACKS.md', 'utf8');
  importList(library, text); await saveLibrary(library);
  console.log('Imported master-list order, tune edits and album sequences.');
} else if (command === 'associate') {
  const [relativePath, title, reason = 'Association requested through chat'] = args;
  const target = resolveTrack(title);
  const sources = library.tracks.filter(track => track.versions.some(version => version.relativePath === relativePath));
  if (sources.length !== 1) throw new Error('Unknown or ambiguous local recording path');
  const source = sources[0], version = source.versions.find(version => version.relativePath === relativePath);
  library.associations ||= {};
  library.associations[version.localId] = { id: target.id, reason };
  if (source.id !== target.id) {
    source.versions = source.versions.filter(value => value !== version);
    target.versions.push(version);
    if (!source.versions.length && source.id.startsWith('draft:') && !Object.values(library.albums).some(album => album.trackIds.includes(source.id))) library.tracks = library.tracks.filter(track => track !== source);
  }
  library.history.push({ at: new Date().toISOString(), action: 'associate', localId: version.localId, previous: source.id, next: target.id, reason });
  await saveLibrary(library);
} else if (command === 'album') {
  const [name, action, ...titles] = args;
  editAlbum(library, name, action, titles.map(title => resolveTrack(title).id)); await saveLibrary(library);
  console.log(`Saved private album draft: ${name}`);
} else if (command === 'order') {
  const selected = args.map(resolveTrack);
  if (new Set(selected.map(track => track.id)).size !== selected.length) throw new Error('Repeated tune in order');
  library.tracks = [...selected, ...library.tracks.filter(track => !selected.includes(track))];
  library.history.push({ at: new Date().toISOString(), action: 'session:order', first: selected.map(track => track.id) });
  await saveLibrary(library);
} else if (command === 'rename') {
  const [id, title] = args; if (!title) throw new Error('Provide the new title');
  const track = resolveTrack(id), previous = track.title; track.title = title;
  track.aliases = [...new Set([...(track.aliases || []), previous])];
  library.history.push({ at: new Date().toISOString(), action: 'rename', id: track.id, previous, next: title }); await saveLibrary(library);
} else throw new Error('Usage: node scripts/studio-manage.mjs refresh [--apply] | album "Album" add|remove|reorder|set "Tune" ... | order "Tune" ... | rename ID "Title"');
