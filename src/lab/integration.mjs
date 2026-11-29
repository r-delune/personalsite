import {surfacePresets} from './surface-server.mjs';
import {weatherWorkbench} from '../../scripts/weather-workbench.mjs';
import { weatherLocal, weatherPresets } from './weather-server.mjs';
import {validSurfaceOverrides} from '../../scripts/surface-worlds.mjs';
// Registers /lab and /sky while running `astro dev` only. Production builds
// never see the routes, their scripts, styles or the helper endpoints.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readSuggestions, confirmSuggestion } from "../../scripts/mixes/review.mjs";
import { validLayers } from "../components/stage/layers.ts";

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
  c && c.version === 1 && validSurfaceOverrides(c.surfaceWorlds) && Array.isArray(c.markers) && c.markers.length <= 200 &&
  c.markers.filter(m => m.kind === "peak").length <= 1 &&
  c.markers.every((m) => Number.isFinite(m.at) && m.at >= 0 && CUE_KINDS.has(m.kind) &&
    ["auto", "edited"].includes(m.source) && Number.isFinite(m.strength) && m.strength >= 0 && m.strength <= 1);
const json = (res, value) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(value)); };
const rebuild = async () => (await import("../../scripts/build-storyboards.mjs")).buildStoryboards();
// An oversized/invalid storyboard must never leave a successful-looking save.
async function persistInput(directory, id, value) {
  mkdirSync(directory, {recursive:true});
  const file=join(directory,`${safeId(id)}.json`);
  const previous=existsSync(file)?readFileSync(file,'utf8'):null;
  if(value===null) {if(previous!==null)unlinkSync(file);}
  else writeFileSync(file,JSON.stringify(value)+'\n');
  try {await rebuild();}
  catch(error) {
    if(previous===null) {if(existsSync(file))unlinkSync(file);}
    else writeFileSync(file,previous);
    await rebuild();throw error;
  }
}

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
        injectRoute({ pattern: "/lab/surfaces", entrypoint: "./src/lab/surfaces.astro" });
        injectRoute({ pattern: "/lab/weather", entrypoint: "./src/lab/weather.astro" });
        injectRoute({ pattern: "/lab/faces", entrypoint: "./src/lab/faces.astro" });
        injectRoute({ pattern: "/lab", entrypoint: "./src/lab/lab.astro" });
        // /sky was started but never finished; only register it once the page exists.
        if (existsSync("src/lab/sky.astro")) injectRoute({ pattern: "/sky", entrypoint: "./src/lab/sky.astro" });
        injectRoute({ pattern: "/cues", entrypoint: "./src/lab/cues.astro" });
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url || "/", "http://dev.local");
          if (/^\/lab\/faces(?:\/|$)/.test(url.pathname) && (
            process.env.PHONE_DEV_SERVER === '1' || req.headers['x-phone-gateway'] ||
            req.headers.forwarded || req.headers['x-forwarded-host'] ||
            !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host || '') ||
            !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
          )) {res.statusCode=403;return res.end('Face gallery is only available on your Mac.');}
          if ((/^\/lab\/weather(?:\/|$)/.test(url.pathname)||url.pathname.startsWith('/__lab/weather-'))&&!weatherLocal(req)){res.statusCode=403;return res.end('Weather lab is only available on your Mac.');}
          try {
            if(url.pathname==='/__lab/surface-presets')return await surfacePresets(req,res);
            if(url.pathname==='/__lab/weather-workbench')return await weatherWorkbench(req,res,url);
            if(url.pathname==='/__lab/weather-presets')return await weatherPresets(req,res);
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
            const suggestion = url.pathname.match(/^\/__lab\/mix-chapters\/([a-z0-9-]+)$/);
            if (suggestion && req.method === "GET") return json(res, await readSuggestions(suggestion[1]));
            if (suggestion && req.method === "POST") {
              await confirmSuggestion(suggestion[1],JSON.parse(await body(req)),{rebuild});
              return json(res,{ok:true,...await readSuggestions(suggestion[1])});
            }
            const cue = url.pathname.match(/^\/__lab\/cues\/([^/]+)$/);
            if (cue && req.method === "POST") {
              const cues = JSON.parse(await body(req));
              if (!validCues(cues)) { res.statusCode = 422; return res.end("Cues failed validation."); }
              cues.markers.sort((a, b) => a.at - b.at);
              await persistInput(CUE_DIR,cue[1],cues);
              return json(res, { ok: true });
            }
            if (cue && req.method === "DELETE") {
              await persistInput(CUE_DIR,cue[1],null);
              return json(res, { ok: true });
            }
            const layer = url.pathname.match(/^\/__lab\/layers\/([^/]+)$/);
            if (layer && req.method === "POST") {
              const layers = JSON.parse(await body(req));
              if (!validLayers(layers)) { res.statusCode = 422; return res.end("Layers failed validation."); }
              await persistInput(LAYER_DIR,layer[1],layers);
              return json(res, { ok: true });
            }
            if (req.method === "POST" && url.pathname === "/__lab/score-index") {
              res.setHeader("Content-Type", "application/json");
              const indexed=indexTrackScores();
              await (await import("../../scripts/build-storyboards.mjs")).buildStoryboards();
              return res.end(JSON.stringify(indexed));
            }
          } catch (error) {
            res.statusCode = error.status || 500;
            return res.end(JSON.stringify({error:String(error.message||error)}));
          }
          next();
        });
      },
    },
  };
}
