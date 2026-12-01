// Provides local tracks tooling.
import { readdir, realpath, stat, readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { join, relative, extname, sep } from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadEnv } from "vite";
import { readyLocalAnalysis, localAnalysisMetadata } from "./local-track-cache.mjs";
import { studioStore } from "./studio-versions.mjs";
import { randomBytes } from "node:crypto";
import { readLibrary } from "./studio-library.mjs";
import { worksheetStore } from "./studio-worksheet.mjs";

const probe = promisify(execFile);
const extensions = new Map([[".mp3", "audio/mpeg"], [".m4a", "audio/mp4"], [".wav", "audio/wav"], [".flac", "audio/flac"], [".ogg", "audio/ogg"]]);

// Unmatched recordings and earlier edits remain available alongside the
// original local library. Confirmed release sources belong in the Mixes tab.
export async function indexMixArchive(directory = join(process.cwd(), ".mix-ingest/review")) {
  let rows, root;
  try {
    root = await realpath(directory);
    rows = JSON.parse(await readFile(join(root, "inventory.json"), "utf8"));
  } catch { return { tracks: [], files: new Map() }; }
  if (!Array.isArray(rows)) return { tracks: [], files: new Map() };
  const tracks = [], files = new Map();
  for (const row of rows) {
    const earlier = row.versionRole === "earlier-version" || row.id === "annual-24-earlier";
    const unmatched = row.matchStatus === "unmatched" || (!row.matchStatus && ["lisbon-autnote", "skirmish"].includes(row.id));
    if (!row.ready || (!earlier && !unmatched)) continue;
    let path;
    try { path = await realpath(join(root, row.relativePath)); } catch { continue; }
    const type = extensions.get(extname(path).toLowerCase());
    if (!path.startsWith(root + sep) || !type || !Number.isFinite(row.duration) || !(row.duration > 0)) continue;
    let source;
    try { source = await stat(path); } catch { continue; }
    if (!source.isFile() || source.size !== row.expectedBytes) continue;
    const id = createHash("sha256").update(`mix-archive:${row.id}`).digest("hex").slice(0, 24);
    const group = earlier ? "Earlier mix versions" : "Unmatched mixes";
    const title = row.filename.replace(/\.[^.]+$/, "");
    tracks.push({ id: `local:${id}`, kind: "track", title, artist: "Roam", group, src: `/__local-tracks/audio/${id}`, duration: row.duration, artwork: "/poster/mixes.avif", href: `/unreleased#${encodeURIComponent(group)}` });
    files.set(id, { path, root, type });
  }
  return { tracks, files };
}

export async function indexLocalTracks(directory, inspectDuration) {
  if (!directory) return { tracks: [], files: new Map() };
  const root = await realpath(directory);
  let analysed = {};
  if (!inspectDuration) {
    try { analysed = JSON.parse(await readFile(".local-tracks/manifest.json", "utf8")).entries || {}; } catch {}
  }
  const readDuration = inspectDuration || (async (path, id) => {
    const entry = analysed[id];
    if (readyLocalAnalysis(entry, await stat(path))) return entry.duration;
    const { stdout } = await probe("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "json", path], { timeout: 15000 });
    return Number(JSON.parse(stdout).format?.duration);
  });
  const paths = [];
  async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile() && extensions.has(extname(path).toLowerCase())) paths.push(path);
    }
  }
  await walk(root);
  paths.sort((a, b) => a.localeCompare(b));
  const tracks = [], files = new Map();
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cursor < paths.length) {
      const path = paths[cursor++];
      const name = relative(root, path);
      const id = createHash("sha256").update(name).digest("hex").slice(0, 24);
      // One unreadable or half-copied file must not hide the whole library.
      let duration;
      try {
        duration = await readDuration(path, id);
      } catch (error) {
        duration = NaN;
      }
      if (!(duration > 0)) {
        console.warn(`Local track library: skipped ${name} (could not read its length; is the file complete?)`);
        continue;
      }
      const group = relative(root, join(path, "..")).split(sep).join("/") || "Tracks";
      tracks.push({ id: `local:${id}`, kind: "track", title: name.split(sep).at(-1).replace(/\.[^.]+$/, ""), artist: "Roam", group, src: `/__local-tracks/audio/${id}`, duration, artwork: "/poster/listen.avif", href: `/unreleased#${encodeURIComponent(group)}` });
      files.set(id, { path, root, type: extensions.get(extname(path).toLowerCase()) });
    }
  }));
  tracks.sort((a, b) => a.group.localeCompare(b.group) || a.title.localeCompare(b.title));
  return { tracks, files };
}

export function localTracks({ directory }) {
  const studio = studioStore();
  const worksheet = worksheetStore();
  const studioToken = randomBytes(32).toString('hex');
  let index, indexedDirectory;
  const catalogue = async () => {
    // A server started before .env.local was configured must not retain an
    // empty catalogue. Resolve local configuration at request time as well.
    const currentDirectory = directory || process.env.LOCAL_TRACKS_DIR || loadEnv("development", process.cwd(), "LOCAL_TRACKS_DIR").LOCAL_TRACKS_DIR;
    let archiveRevision = 0;
    try { archiveRevision = (await stat(join(process.cwd(), ".mix-ingest/review/inventory.json"))).mtimeMs; } catch {}
    let analysisRevision = 0;
    try { analysisRevision = (await stat(join(process.cwd(), ".local-tracks/manifest.json"))).mtimeMs; } catch {}
    const key = `${currentDirectory || ""}\0${archiveRevision}\0${analysisRevision}`;
    if (key !== indexedDirectory) { index = undefined; indexedDirectory = key; }
    return index ||= Promise.all([indexLocalTracks(currentDirectory), indexMixArchive()]).then(([original, archive]) => ({
      tracks: [...original.tracks, ...archive.tracks],
      files: new Map([...original.files, ...archive.files]),
    })).catch(error => { index = undefined; throw error; });
  };
  return {
    name: "personal-site-local-tracks",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        if (command === "dev") {
          injectRoute({ pattern: "/studio", entrypoint: "./src/lab/studio.astro" });
          injectRoute({ pattern: "/worksheet", entrypoint: "./src/lab/worksheet.astro" });
          injectRoute({ pattern: "/lab/storyboard", entrypoint: "./src/lab/storyboard.astro" });
        }
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          // Replace any client value with the actual listening port. SSR must
          // fetch its catalogue over loopback even behind a private HTTPS proxy.
          const address = server.httpServer?.address();
          delete req.headers["x-local-server-port"];
          if (address && typeof address === "object") req.headers["x-local-server-port"] = String(address.port);
          const url = new URL(req.url || "/", "http://localhost");
          const boardRequest = /^\/(?:lab\/storyboard|__local-tracks\/storyboard)(?:\/|$)/.test(url.pathname);
          const localBoardHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host || '');
          if (boardRequest && (process.env.PHONE_DEV_SERVER === "1" || !localBoardHost || req.headers['x-forwarded-host'] || req.headers['forwarded'] || req.headers["x-phone-gateway"] || !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress))) {
            res.statusCode = 403;
            return res.end();
          }
          if (!url.pathname.startsWith("/__local-tracks/")) return next();
          if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress)) { res.statusCode = 403; return res.end(); }
          res.setHeader("Cache-Control", "no-store");
          if (url.pathname.startsWith('/__local-tracks/storyboard') && (process.env.PHONE_DEV_SERVER === '1' || req.headers['x-phone-gateway'])) {res.statusCode=403;return res.end();}
          const still = /^\/__local-tracks\/storyboard\/stills\/([a-f0-9]{64})\.png$/.exec(url.pathname);
          if(still && ['GET','HEAD'].includes(req.method)){
            try{const bytes=await readFile(join(process.cwd(),'artifacts/storyboard/vu/stills',still[1]+'.png'));res.setHeader('Content-Type','image/png');return res.end(req.method==='HEAD'?undefined:bytes);}
            catch{res.statusCode=404;return res.end();}
          }
          const boardMedia = /^\/__local-tracks\/storyboard\/media\/([a-f0-9]{24})$/.exec(url.pathname);
          if(boardMedia && ['GET','HEAD'].includes(req.method)){
            try{
              const {loadAlbumBoard,applyShotCards}=await import('./album-storyboard.mjs');
              const board=await loadAlbumBoard();const row=board.rows.find(row=>row.selected.localId==='local:'+boardMedia[1]);
              if(!row){res.statusCode=404;return res.end();}
              const story=applyShotCards(row.story,row.cards,row.majors,row.settings);
              story.rainTexture=board.rainVerified;
              const output=JSON.stringify(story);if(Buffer.byteLength(output)+1>6144)throw Error('Storyboard exceeds 6 KiB. Review its cards.');
              res.setHeader('Content-Type','application/json');return res.end(req.method==='HEAD'?undefined:output);
            }catch(error){res.statusCode=409;return res.end(error.message);}
          }
          if(url.pathname==='/__local-tracks/vu-update'&&req.method==='GET'){
            try{const {scanVu}=await import('./vu-update.mjs');res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');return res.end(JSON.stringify(await scanVu({force:url.searchParams.get('refresh')==='1'})));}catch(error){res.statusCode=500;return res.end(JSON.stringify({error:error.message}));}
          }
          if (url.pathname === '/__local-tracks/studio-export' && req.method === 'GET') {
            try {
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Content-Disposition', 'attachment; filename="studio-versions-resync.json"');
              return res.end(JSON.stringify({ ...await studio.read(), library: await readLibrary() }, null, 2));
            } catch { res.statusCode = 503; return res.end('Studio history unavailable.'); }
          }
          // Plan 53: each track's world and reveal, in their own file.
          if(url.pathname==='/__local-tracks/techniques'){
            res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
            try{const {readTechniques,saveTechniques}=await import('./technique-store.mjs');
              if(req.method==='GET')return res.end(JSON.stringify(await readTechniques()));
              if(req.method!=='POST'){res.statusCode=405;return res.end('{}');}
              if(!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||req.headers['x-studio-token']!==studioToken||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;return res.end('{}');}
              let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>8192){res.statusCode=413;return res.end('{}');}}
              const input=JSON.parse(body),board=await(await import('./album-storyboard.mjs')).loadAlbumBoard(process.cwd(),'vu');
              return res.end(JSON.stringify(await saveTechniques(input,board)));
            }catch(error){res.statusCode=error.status||500;return res.end(JSON.stringify({error:error.message}));}
          }
          if(url.pathname==='/__local-tracks/narrative'){
            res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
            try{const {readNarrative,saveNarrative}=await import('./narrative-store.mjs');
              if(req.method==='GET')return res.end(JSON.stringify({tracks:await readNarrative()}));
              if(req.method!=='POST'){res.statusCode=405;return res.end('{}');}
              if(!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||req.headers['x-studio-token']!==studioToken||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;return res.end('{}');}
              let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>4096){res.statusCode=413;return res.end('{}');}}
              const input=JSON.parse(body),{loadAlbumBoard}=await import('./album-storyboard.mjs'),board=await loadAlbumBoard(process.cwd(),'vu'),result=await saveNarrative(input,board),{narrativeFor}=await import('./narrative-vu.mjs');
              return res.end(JSON.stringify({...result,effective:narrativeFor(board.rows.find(r=>r.id===input.trackId),result.tracks[input.trackId])}));
            }catch(error){res.statusCode=error.status||500;return res.end(JSON.stringify({error:error.message}));}
          }
          if(url.pathname==='/__local-tracks/improv'){
            res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
            try{
              const {readImprovWorlds,chooseImprovWorld}=await import('./improv-worlds-store.mjs');
              if(req.method==='GET')return res.end(JSON.stringify(await readImprovWorlds()));
              if(req.method!=='POST'){res.statusCode=405;return res.end('{}');}
              const origin=req.headers.origin;
              if(!origin||new URL(origin).host!==req.headers.host||req.headers['x-studio-token']!==studioToken||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;return res.end(JSON.stringify({error:'Reload the storyboard before fixing a world.'}));}
              let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>4096){res.statusCode=413;return res.end('{}');}}
              return res.end(JSON.stringify(await chooseImprovWorld(JSON.parse(body))));
            }catch(error){res.statusCode=error.status||500;return res.end(JSON.stringify({error:error.message}));}
          }
          if (url.pathname === '/__local-tracks/worlds') {
            res.setHeader('Content-Type', 'application/json');
            try {
              const { readWorlds, chooseWorld } = await import('./worlds-store.mjs');
              if (req.method === 'GET') return res.end(JSON.stringify({ tracks: await readWorlds(process.cwd(), url.searchParams.get('album') || 'vu') }));
              if (req.method !== 'POST') { res.statusCode = 405; return res.end('{}'); }
              const origin = req.headers.origin;
              if (!origin || new URL(origin).host !== req.headers.host || req.headers['x-studio-token'] !== studioToken || !req.headers['content-type']?.startsWith('application/json')) { res.statusCode = 403; return res.end(JSON.stringify({ error: 'Reload the storyboard once, then choose again.' })); }
              let body = '';
              for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 4096) { res.statusCode = 413; return res.end('{}'); } }
              return res.end(JSON.stringify(await chooseWorld(JSON.parse(body))));
            } catch (error) { res.statusCode = error.status || 500; return res.end(JSON.stringify({ error: error.message })); }
          }
          // Brian's listening notes: their own file, no storyboard revision, never a reload.
          // Brian (1 Dec): a picture of the stage with a note. Stored beside the notes, never inside the notes file.
          if (url.pathname === '/__local-tracks/note-shot' || url.pathname.startsWith('/__local-tracks/note-shot/')) {
            try {
              const { mkdir, writeFile } = await import('node:fs/promises');
              const dir = join(process.cwd(), '.local-tracks', 'authoring', 'note-shots');
              if (req.method === 'GET') {
                const id = url.pathname.split('/').pop()?.replace(/\.jpg$/, '') ?? '';
                if (!/^[a-z0-9-]{4,80}$/i.test(id)) { res.statusCode = 404; return res.end(); }
                const file = join(dir, `${id}.jpg`);
                try { await stat(file); } catch { res.statusCode = 404; return res.end(); }
                res.setHeader('Content-Type', 'image/jpeg'); res.setHeader('Cache-Control', 'no-store');
                return createReadStream(file).pipe(res);
              }
              const origin = req.headers.origin;
              if (req.method !== 'POST' || !origin || new URL(origin).host !== req.headers.host || req.headers['x-studio-token'] !== studioToken || !req.headers['content-type']?.startsWith('application/json')) { res.statusCode = 403; return res.end('{}'); }
              let body = '';
              for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 3_000_000) { res.statusCode = 413; return res.end('{}'); } }
              const { id, image } = JSON.parse(body);
              const match = typeof image === 'string' && image.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
              if (typeof id !== 'string' || !/^[a-z0-9-]{4,80}$/i.test(id) || !match) { res.statusCode = 400; return res.end(JSON.stringify({ error: 'Invalid picture' })); }
              await mkdir(dir, { recursive: true });
              await writeFile(join(dir, `${id}.jpg`), Buffer.from(match[1], 'base64'));
              res.setHeader('Content-Type', 'application/json');
              return res.end(JSON.stringify({ ok: true, path: `.local-tracks/authoring/note-shots/${id}.jpg` }));
            } catch (error) { res.statusCode = 500; return res.end(JSON.stringify({ error: error.message })); }
          }
          if (url.pathname === '/__local-tracks/notes') {
            res.setHeader('Content-Type', 'application/json');
            try {
              const { readNotes, changeNotes } = await import('./listening-notes.mjs');
              if (req.method === 'GET') return res.end(JSON.stringify({ notes: await readNotes(process.cwd(), url.searchParams.get('album') || 'vu') }));
              if (req.method !== 'POST') { res.statusCode = 405; return res.end('{}'); }
              const origin = req.headers.origin;
              if (!origin || new URL(origin).host !== req.headers.host || req.headers['x-studio-token'] !== studioToken || !req.headers['content-type']?.startsWith('application/json')) { res.statusCode = 403; return res.end(JSON.stringify({ error: 'Reload the storyboard once, then save the note again.' })); }
              let body = '';
              for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 16384) { res.statusCode = 413; return res.end('{}'); } }
              return res.end(JSON.stringify(await changeNotes(JSON.parse(body))));
            } catch (error) { res.statusCode = error.status || 500; return res.end(JSON.stringify({ error: error.message })); }
          }
          if (url.pathname === '/__local-tracks/studio' || url.pathname === '/__local-tracks/worksheet' || url.pathname === '/__local-tracks/storyboard') {
            try {
              if (req.method === 'GET' && url.pathname !== '/__local-tracks/storyboard') {
                if (url.searchParams.get('refresh') === '1') { index = undefined; indexedDirectory = undefined; }
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({ ...(url.pathname.endsWith('/worksheet') ? await worksheet.view() : await studio.catalogue(await catalogue())), token: studioToken }));
              }
              if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
              const origin = req.headers.origin;
              if (!origin || new URL(origin).host !== req.headers.host || req.headers['x-studio-token'] !== studioToken || !req.headers['content-type']?.startsWith('application/json')) {
                res.statusCode = 403; return res.end('Reload the studio page before saving.');
              }
              let body = '';
              for await (const chunk of req) {
                body += chunk;
                if (Buffer.byteLength(body) > 16384) { res.statusCode = 413; return res.end(); }
              }
              const input = JSON.parse(body);
              let result;
              if(url.pathname.endsWith('/storyboard')){
                if(input.action==='updateAbleton'){const {updateVu}=await import('./vu-update.mjs');result=await updateVu({id:input.id,apply:true});index=undefined;}else if(input.action==='editCard'){
                  const {updateAlbumCard}=await import('./album-storyboard.mjs');result=await updateAlbumCard(input);
                }else if(['draft','storyboard'].includes(input.action)){
                  const {draftAlbum}=await import('./storyboard-draft.mjs');result=await draftAlbum({slug:'vu',apply:true,regenerate:input.action==='draft'});
                }else if(input.action==='stills'){
                  const {storyboardSheet}=await import('./storyboard-sheet.mjs');result=await storyboardSheet({labBaseUrl:`http://127.0.0.1:${address.port}`});
                }else{res.statusCode=400;return res.end('Unknown storyboard action');}
              }else if (url.pathname.endsWith('/worksheet')) {
                if (input.action === 'openProject') {
                  const library = await readLibrary();
                  const track = library.tracks.find(track => track.id === input.id);
                  const project = track?.project;
                  const alternatives = [track?.projectProposal, ...(project?.freshness?.newerCandidates || [])];
                  const candidate = input.path === undefined ? project : alternatives.find(item => item?.path && item.path === input.path);
                  const path = candidate?.path && await realpath(candidate.path).catch(() => null);
                  if (!path || !path.toLowerCase().endsWith('.als') || !(await stat(path).catch(() => null))?.isFile()) {
                    res.statusCode = 404;
                    return res.end('This Ableton set is unavailable. Check that its folder or drive is accessible.');
                  }
                  try { await probe('open', [path]); }
                  catch { res.statusCode = 500; return res.end('macOS could not open this set. Check that Ableton Live is installed and associated with .als files.'); }
                  result = { revision: library.revision };
                } else result = await worksheet.update(input);
              } else {
                index = undefined; indexedDirectory = undefined;
                result = await studio.update(input, await catalogue());
              }
              res.setHeader('Content-Type', 'application/json');
              return res.end(JSON.stringify(result));
            } catch (error) {
              res.statusCode = error.status || 500;
              return res.end(error.status ? error.message : 'Studio data could not be saved or loaded. Check the server log.');
            }
          }
          if (!["GET", "HEAD"].includes(req.method || "")) { res.statusCode = 405; return res.end(); }
          try {
            const { tracks, files } = await catalogue();
            let entries = {};
            try { entries = JSON.parse(await readFile(".local-tracks/manifest.json", "utf8")).entries || {}; } catch {}
            if (url.pathname === "/__local-tracks/catalogue") {
              res.setHeader("Content-Type", "application/json");
              const library = await readLibrary();
              const names = new Map(library.tracks.filter(track => track.selectedVersion).map(track => [track.selectedVersion.localId, track.title]));
              for (const choice of Object.values((await studio.read()).selections)) names.set(choice.localId, library.tracks.find(track => track.id === `site:${choice.siteRenderId}`)?.title || choice.title);
              const enriched = await Promise.all(tracks.map(async (track) => {
                const id = track.id.slice(6), file = files.get(id), entry = entries[id];
                const source = await stat(file.path);
                return { ...track, sourceTitle: track.title, title: names.get(track.id) || track.title, storyboardReady: false, ...(readyLocalAnalysis(entry, source) ? localAnalysisMetadata(id, entry) : {}) };
              }));
              return res.end(req.method === "HEAD" ? undefined : JSON.stringify(enriched));
            }
            const data = /^\/__local-tracks\/data\/([a-f0-9]{24})\/(score|storyboard|peaks|layers)\.json$/.exec(url.pathname);
            if (data) {
              const file = files.get(data[1]), entry = entries[data[1]];
              if (!file || !readyLocalAnalysis(entry, await stat(file.path))) { res.statusCode = 404; return res.end(); }
              let bytes;
              try { bytes = await readFile(join(".local-tracks/data", entry.key, `${data[2]}.json`)); }
              catch (error) { if (error.code === 'ENOENT') { res.statusCode = 404; return res.end(); } throw error; }
              res.setHeader("Content-Type", "application/json");
              return res.end(req.method === "HEAD" ? undefined : bytes);
            }
            const id = /^\/__local-tracks\/audio\/([a-f0-9]{24})$/.exec(url.pathname)?.[1];
            const file = id && files.get(id);
            if (!file) { res.statusCode = 404; return res.end(); }
            const path = await realpath(file.path);
            if (!path.startsWith(file.root + sep)) { res.statusCode = 404; return res.end(); }
            const { size } = await stat(path);
            let start = 0, end = size - 1;
            const range = req.headers.range;
            if (range) {
              const match = /^bytes=(\d+)-(\d*)$/.exec(range);
              if (match) { start = Number(match[1]); if (match[2]) end = Math.min(Number(match[2]), end); }
              if (!match || !Number.isSafeInteger(start) || start > end || start >= size) {
                res.statusCode = 416; res.setHeader("Content-Range", `bytes */${size}`); return res.end();
              }
              res.statusCode = 206;
              res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
            }
            res.setHeader("Content-Type", file.type);
            res.setHeader("Accept-Ranges", "bytes");
            res.setHeader("Content-Length", end - start + 1);
            if (req.method === "HEAD") return res.end();
            const stream = createReadStream(path, { start, end });
            stream.on("error", () => res.destroy());
            res.on("close", () => stream.destroy());
            stream.pipe(res);
          } catch (error) {
            console.error("Local track library:", error.message);
            res.statusCode = 503;
            res.end("Local track library unavailable. Check LOCAL_TRACKS_DIR and ffprobe.");
          }
        });
      },
    },
  };
}
