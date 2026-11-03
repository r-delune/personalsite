import { readdir, realpath, stat, readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { join, relative, extname, sep } from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadEnv } from "vite";
import { readyLocalAnalysis, localAnalysisMetadata } from "./local-track-cache.mjs";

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
      const duration = await readDuration(path, id);
      if (!(duration > 0)) throw new Error(`Cannot read local track duration: ${name}`);
      const group = relative(root, join(path, "..")).split(sep).join("/") || "Tracks";
      tracks.push({ id: `local:${id}`, kind: "track", title: name.split(sep).at(-1).replace(/\.[^.]+$/, ""), artist: "Roam", group, src: `/__local-tracks/audio/${id}`, duration, artwork: "/poster/listen.avif", href: `/unreleased#${encodeURIComponent(group)}` });
      files.set(id, { path, root, type: extensions.get(extname(path).toLowerCase()) });
    }
  }));
  tracks.sort((a, b) => a.group.localeCompare(b.group) || a.title.localeCompare(b.title));
  return { tracks, files };
}

export function localTracks({ directory }) {
  let index, indexedDirectory;
  const catalogue = async () => {
    // A server started before .env.local was configured must not retain an
    // empty catalogue. Resolve local configuration at request time as well.
    const currentDirectory = directory || process.env.LOCAL_TRACKS_DIR || loadEnv("development", process.cwd(), "LOCAL_TRACKS_DIR").LOCAL_TRACKS_DIR;
    let archiveRevision = 0;
    try { archiveRevision = (await stat(join(process.cwd(), ".mix-ingest/review/inventory.json"))).mtimeMs; } catch {}
    const key = `${currentDirectory || ""}\0${archiveRevision}`;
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
        if (command === "dev") injectRoute({ pattern: "/unreleased", entrypoint: "./src/lab/local-tracks.astro" });
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          // Replace any client value with the actual listening port. SSR must
          // fetch its catalogue over loopback even behind a private HTTPS proxy.
          const address = server.httpServer?.address();
          delete req.headers["x-local-server-port"];
          if (address && typeof address === "object") req.headers["x-local-server-port"] = String(address.port);
          const url = new URL(req.url || "/", "http://localhost");
          if (!url.pathname.startsWith("/__local-tracks/")) return next();
          if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress)) { res.statusCode = 403; return res.end(); }
          res.setHeader("Cache-Control", "no-store");
          if (!["GET", "HEAD"].includes(req.method || "")) { res.statusCode = 405; return res.end(); }
          try {
            const { tracks, files } = await catalogue();
            let entries = {};
            try { entries = JSON.parse(await readFile(".local-tracks/manifest.json", "utf8")).entries || {}; } catch {}
            if (url.pathname === "/__local-tracks/catalogue") {
              res.setHeader("Content-Type", "application/json");
              const enriched = await Promise.all(tracks.map(async (track) => {
                const id = track.id.slice(6), file = files.get(id), entry = entries[id];
                const source = await stat(file.path);
                return { ...track, storyboardReady: false, ...(readyLocalAnalysis(entry, source) ? localAnalysisMetadata(id, entry) : {}) };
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
