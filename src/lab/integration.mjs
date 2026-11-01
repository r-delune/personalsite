// Registers /lab and /sky while running `astro dev` only. Production builds
// never see the routes, their scripts, styles or the helper endpoints.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const AUDIO_HOSTS = new Set(["audio.rdelune.dev"]);
const SCORE_DIR = "public/data/tracks";
const FIXTURE = "src/fixtures/playable-tracks.json";
// Cue edits (Brian's adjustments over the automatic markers) and per-song
// instrument layers. Both are optional inputs to scripts/build-storyboards.mjs.
const CUE_DIR = "public/data/cues";
const LAYER_DIR = "public/data/layers";
const CUE_KINDS = new Set(["arrival", "drop", "shift", "turn", "peak"]);
const safeId = (id) => decodeURIComponent(id).replace(/[^a-zA-Z0-9_-]/g, "-");
const validCues = (c) =>
  c && c.version === 1 && Array.isArray(c.markers) && c.markers.length <= 200 &&
  c.markers.every((m) => Number.isFinite(m.at) && m.at >= 0 && CUE_KINDS.has(m.kind) &&
    Number.isFinite(m.strength) && m.strength >= 0 && m.strength <= 1);
const validLayers = (l) =>
  l && l.version === 1 && l.rateHz === 10 && ["drums", "bass", "pads", "lead", "air", "brightness"].every((k) => Array.isArray(l[k])) &&
  Array.isArray(l.onsets);
const json = (res, value) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(value)); };
const rebuild = async () => (await import("../../scripts/build-storyboards.mjs")).buildStoryboards();

const body = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });

const validScore = (s) =>
  s && s.version === 1 && s.rateHz === 4 && Number.isFinite(s.duration) && s.duration > 0 &&
  ["energy", "low", "mid", "high"].every((b) => Array.isArray(s.data?.[b]) && s.data[b].length === Math.ceil(s.duration * 4)) &&
  Array.isArray(s.boundaries) && typeof s.sourceSha256 === "string";

/** Point each playable track at its score file when one exists. */
export function indexTrackScores(root = ".") {
  const path = join(root, FIXTURE);
  const tracks = JSON.parse(readFileSync(path, "utf8"));
  let linked = 0;
  for (const t of tracks) {
    const file = join(root, SCORE_DIR, `${t.id}.score.json`);
    if (existsSync(file)) {
      t.scoreUrl = `/data/tracks/${t.id}.score.json`;
      linked++;
    } else delete t.scoreUrl;
  }
  const next = JSON.stringify(tracks, null, 2) + "\n";
  if (next !== readFileSync(path, "utf8")) writeFileSync(path, next);
  return { linked, total: tracks.length };
}

export function stageLab() {
  return {
    name: "personal-site-stage-lab",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        if (command !== "dev") return;
        injectRoute({ pattern: "/lab", entrypoint: "./src/lab/lab.astro" });
        // /sky was started but never finished; only register it once the page exists.
        if (existsSync("src/lab/sky.astro")) injectRoute({ pattern: "/sky", entrypoint: "./src/lab/sky.astro" });
        injectRoute({ pattern: "/cues", entrypoint: "./src/lab/cues.astro" });
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url || "/", "http://dev.local");
          try {
            if (req.method === "GET" && url.pathname === "/__lab/audio") {
              const target = new URL(url.searchParams.get("u") || "");
              if (target.protocol !== "https:" || !AUDIO_HOSTS.has(target.hostname)) {
                res.statusCode = 400;
                return res.end("Only the site's own audio host is proxied.");
              }
              const upstream = await fetch(target);
              res.statusCode = upstream.status;
              res.setHeader("Content-Type", upstream.headers.get("content-type") || "audio/mpeg");
              return res.end(Buffer.from(await upstream.arrayBuffer()));
            }
            const save = url.pathname.match(/^\/__lab\/score\/(\d+)$/);
            if (req.method === "POST" && save) {
              const score = JSON.parse(await body(req));
              if (!validScore(score)) {
                res.statusCode = 422;
                return res.end("Score failed validation.");
              }
              mkdirSync(SCORE_DIR, { recursive: true });
              writeFileSync(join(SCORE_DIR, `${save[1]}.score.json`), JSON.stringify(score) + "\n");
              res.setHeader("Content-Type", "application/json");
              return res.end(JSON.stringify({ ok: true }));
            }
            const cue = url.pathname.match(/^\/__lab\/cues\/([^/]+)$/);
            if (cue && req.method === "POST") {
              const cues = JSON.parse(await body(req));
              if (!validCues(cues)) { res.statusCode = 422; return res.end("Cues failed validation."); }
              cues.markers.sort((a, b) => a.at - b.at);
              mkdirSync(CUE_DIR, { recursive: true });
              writeFileSync(join(CUE_DIR, `${safeId(cue[1])}.json`), JSON.stringify(cues, null, 1) + "\n");
              await rebuild().catch((e) => console.warn("[cues] storyboard rebuild failed", e));
              return json(res, { ok: true });
            }
            if (cue && req.method === "DELETE") {
              const file = join(CUE_DIR, `${safeId(cue[1])}.json`);
              if (existsSync(file)) unlinkSync(file);
              await rebuild().catch((e) => console.warn("[cues] storyboard rebuild failed", e));
              return json(res, { ok: true });
            }
            const layer = url.pathname.match(/^\/__lab\/layers\/([^/]+)$/);
            if (layer && req.method === "POST") {
              const layers = JSON.parse(await body(req));
              if (!validLayers(layers)) { res.statusCode = 422; return res.end("Layers failed validation."); }
              mkdirSync(LAYER_DIR, { recursive: true });
              writeFileSync(join(LAYER_DIR, `${safeId(layer[1])}.json`), JSON.stringify(layers) + "\n");
              return json(res, { ok: true });
            }
            if (req.method === "POST" && url.pathname === "/__lab/score-index") {
              res.setHeader("Content-Type", "application/json");
              const indexed=indexTrackScores();
              await (await import("../../scripts/build-storyboards.mjs")).buildStoryboards();
              return res.end(JSON.stringify(indexed));
            }
          } catch (error) {
            res.statusCode = 500;
            return res.end(String(error));
          }
          next();
        });
      },
    },
  };
}
