// Analyzes local tracks.
import { readFile, writeFile, mkdir, stat, rename, mkdtemp, rm } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadEnv } from "vite";
import { indexLocalTracks } from "./local-tracks.mjs";
import { makeStoryboard, paletteFromArt } from "./build-storyboards.mjs";
import { validateScore } from "../src/lib/visual-score.ts";
import { validStoryboard } from "../src/components/stage/storyboard.ts";
import { prepareJourney } from "../src/components/stage/journey.ts";
import { validateAlbum, verifiedRain } from './album-storyboard.mjs';
import {findAuthoring,verifyAuthoringSources,digest,writeAnalysisBundle,prepareAnalysisStory} from './track-authoring.mjs';

const exec = promisify(execFile);
const directory = process.env.LOCAL_TRACKS_DIR || loadEnv("development", process.cwd(), "LOCAL_TRACKS_DIR").LOCAL_TRACKS_DIR;
if (!directory) throw new Error("Set LOCAL_TRACKS_DIR in .env.local first.");
const indexed = await indexLocalTracks(directory),files=indexed.files;
const requested=process.env.LOCAL_TRACKS_ONLY?.split(',');
const tracks=requested?indexed.tracks.filter(t=>requested.includes(t.id)||requested.includes(t.id.slice(6))):indexed.tracks;
if(requested&&tracks.length!==requested.length)throw Error('Requested local track IDs were not found');
const cache = resolve(process.env.LOCAL_TRACKS_CACHE||".local-tracks");
await mkdir(join(cache, "data"), { recursive: true });
let manifest = { version: 1, entries: {} };
try { manifest = JSON.parse(await readFile(join(cache, "manifest.json"), "utf8")); } catch {}
// Changes to analysis or choreography invalidate derived data, not source audio.
const recipe = createHash("sha256");
for (const file of ["analyze-local-track.py", "analyze-mix.py", "mixes/detect_cues.py", "mixes/transients.py", "build-storyboards.mjs", "storyboard-journey.mjs", "director-score.mjs", "moments.mjs", "track-authoring.mjs", "arc-ladder.mjs", "locators.mjs", "album-storyboard.mjs", "shot-cards.mjs"])
  recipe.update(await readFile(join("scripts", file)));
const version = recipe.digest("hex");
const hashFile = async (path) => {
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest("hex");
};
let cursor = 0, analysed = 0, reused = 0;
const failures = [];
async function saveManifest() {
  await writeFile(join(cache, "manifest.json.tmp"), JSON.stringify(manifest, null, 2) + "\n");
  await rename(join(cache, "manifest.json.tmp"), join(cache, "manifest.json"));
}
// Manifest writes are serialized while the two analysis workers run independently.
let writes = Promise.resolve();
await Promise.all(Array.from({ length: 2 }, async () => {
  while (cursor < tracks.length) {
    const track = tracks[cursor++], id = track.id.slice(6), source = files.get(id).path;
    let staging;
    try {
      const before = await stat(source), sha = await hashFile(source);
      const authoring=await findAuthoring(cache,track.id);
      if(!authoring&&manifest.entries[id]?.authoringDigest)throw Error('Reviewed authoring is missing; last-good entry retained.');
      if(authoring)await verifyAuthoringSources(authoring,sha);
      const album=authoring?.track.albumSlug?validateAlbum(JSON.parse(await readFile(join(cache,'authoring',`album-${authoring.track.albumSlug}.json`),'utf8'))):null;
      const albumTrack=album?.tracks[authoring.track.stableId];
      const authoringDigest=authoring?digest({authoring,album}):null;
      const key = createHash("sha256").update(sha + version + track.id + track.group + track.title+(authoringDigest??'')).digest("hex");
      const output = join(cache, "data", key);
      let score, story;
      try {
        score = JSON.parse(await readFile(join(output, "score.json"), "utf8"));
        story = JSON.parse(await readFile(join(output, "storyboard.json"), "utf8"));
        validateScore(score);
        if (score.sourceSha256 !== sha || !validStoryboard(story)) throw new Error("Stale analysis");
        reused++;
      } catch {
        score=null;
        let peaks;
        // A reviewed trial can reuse its matching analysis while compiling a
        // new authoring version. Never invoke a disposable per-track script.
        if(manifest.entries[id]?.sourceSha256===sha)try{
          const previous=join(cache,'data',manifest.entries[id].key);
          score=JSON.parse(await readFile(join(previous,'score.json'),'utf8'));validateScore(score);
          if(score.sourceSha256!==sha)throw Error('Stale analysis');
          peaks=JSON.parse(await readFile(join(previous,'peaks.json'),'utf8'));
        }catch{score=null;}
        if(!score){
          staging = await mkdtemp(join(tmpdir(), "local-track-analysis-"));
          const { stdout } = await exec(process.env.MIX_PYTHON || "/usr/local/bin/python3.11", ["scripts/analyze-local-track.py", source, "--output", staging], { maxBuffer: 4 * 1024 * 1024 });
          const result = JSON.parse(stdout);
          if (result.sourceSha256 !== sha) throw new Error("Source changed during analysis");
          score = JSON.parse(await readFile(join(staging, `${result.base}.score.json`), "utf8"));
          validateScore(score);peaks=JSON.parse(await readFile(join(staging, `${result.base}.peaks.json`), "utf8"));analysed++;
        }else reused++;
        const palette=album?await paletteFromArt(join(process.cwd(),'public/artwork/optimized',album.slug+'.webp')):["#7d919e", "#a6a18b"];
        story = makeStoryboard({ ...track, boundariesSec: score.boundaries, boundariesSource: "detected", releaseSlug: track.group }, score, palette,{authoring,albumTrack});
        if(album)story.rainTexture=await verifiedRain();
        // The budget applies to the packed bundle that is actually written, not the unpacked draft.
        if (!validStoryboard(story)) throw new Error("Invalid storyboard");
        if (Buffer.byteLength(JSON.stringify(prepareAnalysisStory(story))) + 1 >= 6144) throw new Error(`Oversized storyboard (${story.sections.length} sections)`);
        await prepareJourney(story);
        await writeAnalysisBundle(cache,key,{score,storyboard:story,peaks});
      }
      const after = await stat(source);
      if (before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new Error("Source changed during analysis");
      const starts=authoring&&!authoring.cardsOnly?[0,...authoring.anchors.filter(a=>a.seconds>0).map(a=>a.seconds)]:[];
      const builds=authoring&&!authoring.cardsOnly?authoring.sections.flatMap((section,i)=>section.look?.build?[{start:starts[i],end:starts[i+1]??score.duration,label:'Build'}]:[]):[];
      manifest.entries[id] = { key, recipe: version, sourceSha256: sha, size: after.size, mtimeMs: after.mtimeMs, duration: score.duration, boundaries: authoring&&!authoring.cardsOnly?authoring.anchors.filter(a=>a.seconds>0).map(a=>a.seconds):score.boundaries,builds,...(authoringDigest?{authoringDigest}:{} ) };
      writes = writes.then(saveManifest); await writes;
      console.log(`[${analysed + reused}/${tracks.length}] ${track.group} / ${track.title} — ${authoring ? `${story.sections.length} authored sections` : `${score.boundaries.length} section changes`}`);
    } catch (error) { failures.push({ id: track.id, title: track.title, error: error.message }); console.error(`${track.title}: ${error.message}`); }
    finally { if (staging) await rm(staging, { recursive: true, force: true }); }
  }
}));
await writes;
await writeFile(join(cache, "analysis-report.json"), JSON.stringify({ checkedAt: new Date().toISOString(), total: tracks.length, analysed, reused, failures }, null, 2) + "\n");
console.log(`${analysed} analysed, ${reused} cached, ${failures.length} failed.`);
if (failures.length) process.exitCode = 1;
