// Provides studio library tooling.
import { readFile, writeFile, rename, mkdir, stat } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { readyLocalAnalysis, localAnalysisMetadata } from './local-track-cache.mjs';

export const normalize = name => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
export function renderName(name) {
  let stem = name.replace(/\.(?:mp3|wav|m4a|flac|ogg)$/i, '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/\.+$/, '').trim();
  const tags = [];
  // Older renders use dn_3 as well as dn3, and DN2x combines two tags.
  const suffix = /[_\s-]+(safebutnotgreat|notgreat|recovered|safecm\d+|safe|mycm|cm\d*|dns|dn(?:[_\s-]*\d+)?x?|x|cons)$/i;
  for (let match; (match = suffix.exec(stem)); stem = stem.slice(0, match.index).trim()) {
    const tag = match[1].toLowerCase().replace(/[_\s-]/g, '');
    if (tag === 'safebutnotgreat') tags.unshift('safe', 'notgreat');
    else if (/^dn\d*x$/.test(tag)) tags.unshift(tag.slice(0, -1), 'x');
    else tags.unshift(tag);
  }
  return { stem, tags: [...new Set(tags)] };
}
export function family(name) {
  return normalize(renderName(name).stem.split(/[_\s-]+(?:cm\d|safe|mycm|recovered|dn)/i)[0]);
}
export function matchSongs(filename, songs) {
  const key = family(filename);
  return songs.filter(song => [song.name, ...song.aliases].some(alias => {
    const candidate = family(alias);
    return candidate && (key === candidate || (candidate.length >= 5 && key.startsWith(candidate) && /^\d+$/.test(key.slice(candidate.length))));
  }));
}
export async function readLibrary(root = process.cwd()) {
  try { return JSON.parse(await readFile(join(root, '.local-tracks/studio/library.json'), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return { version: 1, revision: 0, tracks: [], albums: {}, history: [] }; throw error; }
}
export async function saveLibrary(library, root = process.cwd()) {
  const folder = join(root, '.local-tracks/studio'); await mkdir(folder, { recursive: true });
  library.revision++; library.updatedAt = new Date().toISOString();
  const temp = join(folder, `library.${randomUUID()}.tmp`);
  await writeFile(temp, JSON.stringify(library, null, 2) + '\n', { mode: 0o600 });
  await rename(temp, join(folder, 'library.json'));
  await renderLibrary(library, root);
}
export async function renderLibrary(library, root = process.cwd()) {
  const esc = value => String(value || '').replaceAll('|', '\\|').replaceAll('\n', ' / ');
  const output = ['# Studio production worksheet', '', '[Open compact worksheet · Play · Demo · Notes · Reorder](http://127.0.0.1:4357/worksheet) · [All tunes](#ordered-tunes) · [Album sequences](#album-drafts)', '',
    `${library.tracks.length} tunes. Stable tune IDs retain notes and project-name history. Edit through the worksheet or chat. No publication or Ableton-set writes happen automatically.`, '',
    '## Album drafts', '', '<details><summary>Expand album running orders (separate from session priority)</summary>', ''];
  const albums = Object.entries(library.albums).sort(([a], [b]) => a === 'Vũ' ? -1 : b === 'Vũ' ? 1 : a === 'Suas Anseo' ? -1 : b === 'Suas Anseo' ? 1 : a.localeCompare(b));
  for (const [name, album] of albums) {
    output.push(`### ${name}`, '');
    album.trackIds.forEach((id, i) => { const track = library.tracks.find(track => track.id === id); output.push(`${i + 1}. **${track?.title || id}** — \`${id}\``); });
    output.push('');
  }
  output.push('</details>', '', '## Ordered tunes', '', '| Order | Tune | Status | Albums | Versions | Next action | ID | Notes | Project | Listen |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  library.tracks.forEach((track, i) => {
    const albums = Object.entries(library.albums).filter(([, album]) => album.trackIds.includes(track.id)).map(([name]) => name);
    const project = track.project ? `[${esc(track.project.name)}](<${track.project.path}>)${track.project.review ? ' ?' : ''}` : 'Unlinked';
    const play = `[Play / Demo](http://127.0.0.1:4357/worksheet?play=${encodeURIComponent(track.id)})`;
    output.push(`| ${i + 1} | ${esc(track.title)} | ${esc(track.status)} | ${esc(albums.join('; '))} | ${track.versions.length} | ${esc(track.nextAction)} | ${track.id} | ${esc(track.notes)} | ${project} | ${play} |`);
  });
  output.push('', '## Versions and provenance', '', '<details><summary>Expand source versions and associations</summary>', '');
  for (const track of library.tracks.filter(track => track.versions.length)) {
    output.push(`**${track.title}** — \`${track.id}\``);
    for (const version of track.versions) output.push(`- ${version.relativePath}${version.selected ? ' — selected' : ''}${version.missing ? ' — MISSING' : ''}`);
    output.push('');
  }
  output.push('</details>', '', 'Finishing: groove → A/B → locators → levels → full listen → recoverable export → `_SAFE`. Park time sinks with a reason. Project matches are suggestions; open the set and review before production work.', '', 'Direct Markdown edits: move master rows; edit Tune, Status, Next action or Notes; edit ID-bearing lines under an album heading. Keep all master IDs. Ask Codex to import before refresh. Project links and Listen are generated.');
  await writeFile(join(root, '.local-tracks/studio/TRACKS.md'), output.join('\n') + '\n');
}
export function editAlbum(library, name, action, ids, source = 'User instruction') {
  const album = library.albums[name]; if (!album) throw new Error(`Unknown album: ${name}`);
  if (ids.some(id => !library.tracks.some(track => track.id === id))) throw new Error('Unknown tune ID');
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate tune in sequence');
  const previous = [...album.trackIds];
  if (action === 'set') album.trackIds = [...ids];
  else if (action === 'add') album.trackIds = [...new Set([...previous, ...ids])];
  else if (action === 'remove') album.trackIds = previous.filter(id => !ids.includes(id));
  else if (action === 'reorder') {
    if (ids.length !== previous.length || previous.some(id => !ids.includes(id))) throw new Error('Reorder must contain every current album tune exactly once. Use set to replace membership.');
    album.trackIds = [...ids];
  } else throw new Error('Unknown album operation');
  album.draft = true; album.note = source;
  library.history.push({ at: new Date().toISOString(), action: `album:${action}`, album: name, previous, next: [...album.trackIds], source });
}
export function importList(library, markdown) {
  const albumsText = markdown.split('## Album drafts\n')[1]?.split('## Ordered tunes\n')[0];
  const table = markdown.split('## Ordered tunes\n')[1]?.split('## Versions and provenance\n')[0];
  if (!albumsText || !table) throw new Error('Missing master-list sections');
  const rows = table.split('\n').filter(line => /^\| \d+ \|/.test(line)).map(line => line.split(/(?<!\\)\|/).slice(1, -1).map(value => value.trim().replaceAll('\\|', '|')));
  const ids = rows.map(row => row[6]);
  if (ids.length !== library.tracks.length || new Set(ids).size !== ids.length || library.tracks.some(track => !ids.includes(track.id))) throw new Error('Keep every master tune and its ID exactly once; remove tunes from albums, not from the inventory.');
  const changes = [];
  for (const section of albumsText.split(/^### /m).slice(1)) {
    const name = section.split('\n')[0].trim();
    if (!library.albums[name]) throw new Error(`Unknown album heading: ${name}`);
    const order = section.split('\n').filter(line => /^\d+\. /.test(line)).map(line => /`([^`]+)`\s*$/.exec(line)?.[1]);
    if (order.some(id => !ids.includes(id)) || new Set(order).size !== order.length) throw new Error(`Invalid or repeated tune ID in ${name}`);
    changes.push({ name, order });
  }
  if (changes.length !== Object.keys(library.albums).length || new Set(changes.map(change => change.name)).size !== changes.length) throw new Error('Keep each album heading exactly once.');
  // Validate the complete edit before changing any state.
  for (const change of changes) if (JSON.stringify(library.albums[change.name].trackIds) !== JSON.stringify(change.order)) editAlbum(library, change.name, 'set', change.order, 'Edited master list');
  library.tracks = rows.map(row => {
    const track = library.tracks.find(track => track.id === row[6]);
    return { ...track, title: row[1], status: row[2], nextAction: row[5], ...(row.length > 7 ? { notes: row[7].replaceAll(' / ', '\n') } : {}) };
  });
  library.history.push({ at: new Date().toISOString(), action: 'list:import' });
}
// Applied on server requests only in development; production imports never call it.
export async function privateFeed(feed, root = process.cwd()) {
  let analysed = {};
  try { analysed = JSON.parse(await readFile(join(root, '.local-tracks/manifest.json'), 'utf8')).entries || {}; } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const library = await readLibrary(root);
  const byId = new Map(library.tracks.map(track => [track.id, track]));
  let choices = {};
  try { choices = JSON.parse(await readFile(join(root, '.local-tracks/studio/versions.json'), 'utf8')).selections; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const published = new Map(feed.albums.flatMap(album => album.tracks.map(track => [`site:${track.id}`, track])));
  const cache = new Map();
  async function localMedia(track, selection) {
    if (!selection) return null;
    try {
      const info = await stat(selection.sourcePath);
      if (info.size !== selection.bytes || info.mtimeMs !== selection.mtimeMs) return null;
      const id = selection.localId.slice(6), entry = analysed[id];
      const localAnalysis = readyLocalAnalysis(entry, info) && entry.sourceSha256 === selection.sha256 ? localAnalysisMetadata(id, entry) : {};
      return { id: `studio:${track.id}:${selection.sha256.slice(0, 12)}`, title: track.title, is_published: true, format: 'mp3', r2_url: `/__local-tracks/audio/${id}`, duration_seconds: selection.duration, section_times: [], section_times_source: null, bpm: null, beat_start_at: null, localAnalysis };
    } catch { return null; }
  }
  async function resolve(id) {
    if (cache.has(id)) return cache.get(id);
    const track = byId.get(id), original = published.get(id);
    if (!track) return original;
    const selection = id.startsWith('site:') ? choices[id.slice(5)] : track.selectedVersion;
    const media = await localMedia(track, selection);
    const result = media || (original && { ...original, title: track.title });
    cache.set(id, result); return result;
  }
  const albums = [];
  for (const album of feed.albums) {
    const draft = library.albums[album.name];
    const ids = draft?.draft ? draft.trackIds : album.tracks.map(track => `site:${track.id}`);
    const tracks = (await Promise.all(ids.map(resolve))).filter(Boolean);
    if (tracks.length) albums.push({ ...album, tracks });
  }
  return { ...feed, albums };
}

export function draftAlbumReport(library, feed) {
  const tunes = new Map(library.tracks.map(track => [track.id, track]));
  return feed.albums.filter(album => library.albums[album.name]?.draft).map(album => {
    const ids = library.albums[album.name].trackIds;
    const published = album.tracks.map(track => ({ id: `site:${track.id}`, title: track.title }));
    const selections = ids.map(id => [id, tunes.get(id)?.selectedVersion]);
    return {
      album: album.name,
      draft: ids.map(id => ({ id, title: tunes.get(id)?.title || id })),
      published,
      added: ids.filter(id => !published.some(track => track.id === id)),
      removed: published.filter(track => !ids.includes(track.id)),
      duration: selections.reduce((seconds, [, version]) => seconds + (version?.duration || 0), 0),
      warnings: selections.flatMap(([id, version]) => !version || version.missing ? [{ id, reason: 'Missing selected recording' }] :
        version.clip ? [{ id, reason: 'Selected recording is a clip' }] : []),
    };
  });
}

/** Shared set/render choice: exact normalized full stem, newest eligible file. */
export function newestMatchingRender(versions,project,selected){
 const stem=normalize((project?.path?.split(/[\\/]/).at(-1)??project?.name??'').replace(/\.als$/i,'')),hasFull=versions.some(v=>!v.missing&&v.duration>=120);
 const considered=versions.filter(v=>!v.missing&&!v.relativePath?.split(/[\\/]/).some(p=>p.toLowerCase()==='backup'));
 const matching=considered.filter(v=>normalize((v.title??v.relativePath).replace(/\.(mp3|wav|m4a|flac|ogg)$/i,''))===stem&&!(v.duration<90&&hasFull));
 matching.sort((a,b)=>b.mtimeMs-a.mtimeMs||a.relativePath.localeCompare(b.relativePath));
 return {render:matching[0]??selected,matched:!!matching[0],warning:matching.length?'':'set newer than render, re-render',considered};
}

/** The version Brian means is the newest full render whose name matches a set in the
 * project family: renders are deliberate, saves are not. Returns that render and its set. */
export function renderLedChoice(versions,sets,project){
 const stemOf=path=>normalize(String(path??'').split(/[\\/]/).at(-1).replace(/\.als$/i,''));
 const bySet=new Map();for(const s of sets??[])if(s?.path)bySet.set(stemOf(s.path),s);
 if(project?.path&&!bySet.has(stemOf(project.path)))bySet.set(stemOf(project.path),{path:project.path,mtimeMs:project.mtimeMs});
 const hasFull=versions.some(v=>!v.missing&&v.duration>=120);
 const usable=versions.filter(v=>!v.missing&&!v.relativePath?.split(/[\\/]/).some(p=>p.toLowerCase()==='backup')&&!(v.duration<90&&hasFull)).sort((a,b)=>b.mtimeMs-a.mtimeMs);
 for(const v of usable){const set=bySet.get(normalize((v.title??v.relativePath).replace(/\.(mp3|wav|m4a|flac|ogg)$/i,'')));if(set)return {render:v,set};}
 return null;
}
export function olderSetSavedLater(project,sets,render){
 const suffixed=path=>/[_ -](?:cm\d|safe|mycm|dn)/i.test(path?.split(/[\\/]/).at(-1)??'');
 return !!project&&!suffixed(project.path)&&sets.some(s=>suffixed(s.path))&&project.mtimeMs>(render?.mtimeMs??0);
}
