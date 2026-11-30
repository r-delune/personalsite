// Provides studio manage tooling.
import { readFile, writeFile, stat, mkdir, realpath } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { loadEnv } from 'vite';
import { indexLocalTracks } from './local-tracks.mjs';
import { studioStore } from './studio-versions.mjs';
import { readLibrary, saveLibrary, matchSongs, family, renderName, newestMatchingRender, draftAlbumReport, editAlbum, importList } from './studio-library.mjs';
const run = promisify(execFile);
const root = process.cwd();
const args = process.argv.slice(2);
const command = args.shift();
const apply = args.includes('--apply');
const heldRenders = new Set(args.filter(arg => arg.startsWith('--hold=')).map(arg => arg.slice(7)));
const feed = JSON.parse(await readFile('src/content/showcase.json', 'utf8'));
const library = await readLibrary();
const originalLibrary=structuredClone(library);
const onlyArg=args.find(arg=>arg.startsWith('--only='));
const only=onlyArg?new Set(onlyArg.slice(7).split(',')):null;
for (const path of library.heldRenders || []) heldRenders.add(path);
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
  const report = { scannedAt: new Date().toISOString(), recordings: index.tracks.length, matched: [], ambiguous: [], unmatched: [], selected: [], unchanged: [], versions: [], missing: [] };
  const discovered = new Set();
  const knownById = new Map(library.tracks.flatMap(track => track.versions.map(version => [version.localId, track])));
  const byStem = new Map([...index.files.values()].map(file => [file.path.toLowerCase(), file.path]));
  const relativeRoot = file => file.path.slice(file.root.length + 1);
  const matchingNames = library.tracks.map(track => ({
    track,
    families: new Set(track.versions.map(version => family(version.title || version.relativePath))),
  }));
  for (const local of index.tracks) {
    const source = index.files.get(local.id.slice(6)); const info = await stat(source.path);
    const relativePath = relativeRoot(source);
    const extension = extname(source.path);
    const stem = source.path.slice(0, -extension.length);
    if (extension.toLowerCase() === '.wav' && byStem.has(stem.toLowerCase() + '.mp3')) continue;
    const masterPath = extension.toLowerCase() === '.mp3' ? byStem.get(stem.toLowerCase() + '.wav') : undefined;
    const matches = matchSongs(local.title, songs);
    // User explicitly identified AMBO_X1s21 as Sa Pa. Do not merge sapavmmbus with it.
    const saPa = family(local.title) === family('AMBO_X1s21');
    const candidates = matches.flatMap(song => song.renderIds.filter(id => published.has(id)).map(id => ({ item: published.get(id), song })));
    const unique = [...new Map(candidates.map(candidate => [candidate.item.id, candidate])).values()];
    let item, reason;
    const association = library.associations?.[local.id];
    if (association) {
      item = library.tracks.find(track => track.id === association.id);
      if (!item) throw new Error(`Missing recorded association ${association.id}`);
      reason = association.reason;
    }
    else if (knownById.has(local.id)) { item = knownById.get(local.id); reason = 'Existing version identity'; }
    else if (unique.length === 1) { item = unique[0].item; reason = 'Unique Roam song/render alias association'; }
    else if (unique.length > 1) { report.ambiguous.push({ relativePath, candidates: unique.map(x => ({ id: x.item.id, title: x.item.title })) }); }
    else if (matchingNames.filter(({ families }) => families.has(family(local.title))).length === 1) {
      item = matchingNames.find(({ families }) => families.has(family(local.title))).track;
      reason = 'Unique existing studio render family';
    }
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
    const version = { localId: local.id, title: local.title, relativePath, sourcePath: source.path, bytes: info.size, mtimeMs: info.mtimeMs, duration: local.duration, tags: renderName(local.title).tags, ...(masterPath ? { masterPath } : {}), reason, missing: false };
    const old = item.versions.find(version => version.localId === local.id);
    if (old) Object.assign(old, version); else item.versions.push(version);
    discovered.add(local.id);
    (unique.length === 1 ? report.matched : report.unmatched).push({ id: item.id, title: item.title, relativePath, reason });
  }
  const outputLibrary=args.find(a=>a.startsWith('--output-library='))?.slice(17);
  if(outputLibrary){await writeFile(outputLibrary,JSON.stringify(library));process.exit(0);}
  const store = studioStore();
  for (const item of library.tracks) {
    if(only&&!only.has(item.id))continue;
    for (const version of item.versions) version.missing = !discovered.has(version.localId);
    const previous = item.selectedVersion;
    const current = item.versions.find(version => version.localId === previous?.localId && !version.missing);
    let relinked;
    if (previous && !current && previous.sha256) {
      for (const version of item.versions.filter(version => !version.missing && version.bytes === previous.bytes && Math.abs(version.duration - previous.duration) < .05)) {
        const hash = createHash('sha256').update(await readFile(version.sourcePath)).digest('hex');
        if (hash === previous.sha256) {
          relinked = version;
          break;
        }
      }
    }
    for (const version of item.versions) {
      // Keep existing clips flagged when a later edit changes the baseline length.
      version.clip = Boolean(version !== current && version !== relinked && (version.clip || version.duration < 90 || version.duration < (previous?.duration ?? 0) * .4));
    }
    const eligible = item.versions.filter(version => !version.missing && !heldRenders.has(version.relativePath) && !/^BIN\//i.test(version.relativePath) && !version.clip && !version.tags?.includes('notgreat'));
    eligible.sort((a, b) => b.mtimeMs - a.mtimeMs || a.relativePath.localeCompare(b.relativePath));
    const newer = eligible.find(version => !previous || version.mtimeMs > previous.mtimeMs);
    const chosen = args.includes('--match-project')&&item.project?newestMatchingRender(item.versions,item.project,previous).render:relinked ?? (previous && !current ? undefined : newer ?? current);
    const reason = relinked ? 'relinked by fingerprint' : chosen === newer ? 'Newest eligible render' : 'Existing selected version';
    for (const version of item.versions.filter(version => !version.missing)) {
      report.versions.push({ id: item.id, title: item.title, relativePath: version.relativePath, tags: version.tags,
        duration: version.duration, reason: version === chosen ? reason : heldRenders.has(version.relativePath) ? 'Held for review' : version.clip ? 'Clip' : version.tags?.includes('notgreat') ? 'Tagged notgreat' : /^BIN\//i.test(version.relativePath) ? 'BIN recording' : 'Alternative version' });
    }
    if (!chosen) {
      if (previous) {
        report.missing.push({ id: item.id, title: item.title, relativePath: previous.relativePath });
        previous.missing = true;
      }
      continue;
    }
    const sha256 = createHash('sha256').update(await readFile(chosen.sourcePath)).digest('hex');
    if (!previous || previous.sha256 !== sha256 || previous.localId !== chosen.localId) {
      report.selected.push({ id: item.id, title: item.title, relativePath: chosen.relativePath, reason });
    }
    const selection = { ...chosen, sha256, localTitle: chosen.title, selectedAt: new Date().toISOString(), pendingResync: true };
    if (item.id.startsWith('site:')) {
      const id = item.id.slice(5), state = await store.read(), previous = state.selections[id];
      if (previous?.sha256 === sha256 && previous.sourcePath === chosen.sourcePath && previous.mtimeMs === chosen.mtimeMs) report.unchanged.push(item.title);
      else {
        if (apply) await store.update({ action: 'select', id, localId: chosen.localId, revision: state.revision }, index);
      }
    }
    // Preserve previous local audio identity in the library history as files are replaced.
    if (apply && (previous?.sha256 !== sha256 || previous?.localId !== chosen.localId)) library.history.push({ at: new Date().toISOString(), action: 'version:auto', id: item.id, previous: item.selectedVersion || null, next: selection });
    if (apply) item.selectedVersion = selection;
    for (const version of item.versions) version.selected = version.localId === (apply ? chosen.localId : item.selectedVersion?.localId);
  }
  if (apply) {if(only)library.tracks=originalLibrary.tracks.map(track=>only.has(track.id)?library.tracks.find(t=>t.id===track.id):track);library.heldRenders = [...heldRenders].sort(); await saveLibrary(library);}
  report.albums = draftAlbumReport(library, feed);
  await mkdir('.local-tracks/studio', { recursive: true });
  await writeFile('.local-tracks/studio/match-report.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ apply, recordings: report.recordings, publishedVersions: report.selected, unchanged: report.unchanged.length, ambiguous: report.ambiguous, masterTunes: library.tracks.length, albums: report.albums }, null, 2));
} else if (command === 'select-version') {
  const [id,relativePath]=args,track=resolveTrack(id);
  const directory=process.env.LOCAL_TRACKS_DIR||loadEnv('development',root,'LOCAL_TRACKS_DIR').LOCAL_TRACKS_DIR;
  const index=await indexLocalTracks(directory),local=index.tracks.find(t=>index.files.get(t.id.slice(6)).path.slice(directory.length+1)===relativePath);
  if(!local)throw Error('Recording path not found in the local index.');
  const source=index.files.get(local.id.slice(6)).path,info=await stat(source),sha256=createHash('sha256').update(await readFile(source)).digest('hex');
  const next={localId:local.id,title:local.title,localTitle:local.title,relativePath,sourcePath:source,bytes:info.size,mtimeMs:info.mtimeMs,duration:local.duration,sha256,selectedAt:new Date().toISOString(),pendingResync:true};
  console.log(JSON.stringify({apply,id:track.id,previous:track.selectedVersion,next},null,2));
  if(apply){library.history.push({at:new Date().toISOString(),action:'version:explicit',id:track.id,previous:track.selectedVersion,next});track.selectedVersion=next;if(!track.versions.some(v=>v.localId===next.localId))track.versions.push(next);await saveLibrary(library);}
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
  const { stdout } = await run('python3', ['scripts/studio-projects.py', '--locators', actual]);
  const locators = JSON.parse(stdout);
  const reason = args[2] || 'Project path supplied through chat';
  track.project = { path: actual, name: basename(actual, '.als'), identity: `${info.dev}:${info.ino}`, bytes: info.size, mtimeMs: info.mtimeMs,
    sha256: createHash('sha256').update(await readFile(actual)).digest('hex'), confidence: 'User association', reason, locators, review: false,
    aliases: [...new Set([...(previous?.aliases || []), ...(previous ? [previous.name] : []), basename(actual, '.als')])] };
  const change={ at:new Date().toISOString(), action:'project:set', id:track.id, previous:previous||null, next:track.project };
  console.log(JSON.stringify({apply:!args.includes('--dry-run'),...change},null,2));
  if(!args.includes('--dry-run')){library.history.push(change);await saveLibrary(library);}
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
