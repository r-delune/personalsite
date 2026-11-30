// Provides studio versions tooling.
import { readFile, writeFile, rename, mkdir, stat } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { join, relative } from 'node:path';
import { projectShowcase } from './showcase.mjs';

export class StudioError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export function studioStore(root = process.cwd()) {
  const file = join(root, '.local-tracks/studio/versions.json');
  let pending = Promise.resolve();
  async function read() {
    try {
      const data = JSON.parse(await readFile(file, 'utf8'));
      if (data.version !== 1 || !Number.isInteger(data.revision) || !Array.isArray(data.history) || !data.selections) throw new Error('Invalid studio version manifest');
      return data;
    } catch (error) {
      if (error.code === 'ENOENT') return { version: 1, revision: 0, selections: {}, history: [] };
      throw error;
    }
  }
  async function catalogue(index) {
    const feed = projectShowcase(JSON.parse(await readFile(join(root, 'src/content/showcase.json'), 'utf8')));
    const songs = new Map();
    for (const album of feed.albums) for (const track of album.tracks) {
      if (!songs.has(String(track.id))) songs.set(String(track.id), { ...track, albums: [] });
      songs.get(String(track.id)).albums.push(album.name);
    }
    const state = await read();
    const selections = await Promise.all(Object.entries(state.selections).map(async ([id, value]) => {
      const file = index.files.get(value.localId.slice(6));
      let available = false;
      if (file) {
        try { const info = await stat(file.path); available = info.size === value.bytes && info.mtimeMs === value.mtimeMs && file.path === value.sourcePath; } catch {}
      }
      return { id, title: songs.get(id)?.title || value.title, localId: value.localId, localTitle: value.localTitle, selectedAt: value.selectedAt, available, upstreamPresent: songs.has(id), pendingResync: true };
    }));
    return { revision: state.revision, songs: [...songs.values()], selections, local: index.tracks };
  }
  async function update(input, index) {
    const operation = pending.then(async () => {
      const state = await read();
      if (input.revision !== state.revision) throw new StudioError('The list changed. Reload before saving.', 409);
      const current = await catalogue(index);
      const id = String(input.id);
      const song = current.songs.find(song => String(song.id) === id);
      if (!song && !(input.action === 'restore' && state.selections[id])) throw new StudioError('Choose an existing site tune.');
      const previous = state.selections[id] || null;
      if (input.action === 'restore') delete state.selections[id];
      else if (input.action === 'select') {
        const track = index.tracks.find(track => track.id === input.localId);
        const source = track && index.files.get(track.id.slice(6));
        if (!source) throw new StudioError('Choose a recording from the local library.');
        const before = await stat(source.path);
        const sha256 = createHash('sha256').update(await readFile(source.path)).digest('hex');
        const after = await stat(source.path);
        if (before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new StudioError('Recording changed while saving. Try again.', 409);
        state.selections[id] = {
          siteRenderId: Number(id), title: song.title, localId: track.id, localTitle: track.title,
          sourcePath: source.path, relativePath: relative(source.root, source.path), sha256,
          bytes: after.size, mtimeMs: after.mtimeMs, duration: track.duration,
          // Original upstream identity remains intact for later Roam reconciliation.
          upstream: previous?.upstream || song, selectedAt: new Date().toISOString(), pendingResync: true,
        };
      } else throw new StudioError('Unknown action.');
      state.history.push({ operationId: randomUUID(), at: new Date().toISOString(), action: input.action, siteRenderId: Number(id), previous, next: state.selections[id] || null });
      state.revision++;
      await mkdir(join(root, '.local-tracks/studio'), { recursive: true });
      const temp = `${file}.${randomUUID()}.tmp`;
      await writeFile(temp, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
      await rename(temp, file);
      return { revision: state.revision };
    });
    pending = operation.catch(() => {});
    return operation;
  }
  return { read, catalogue, update };
}
