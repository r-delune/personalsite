import { readFile, writeFile, mkdir, stat, rename, mkdtemp, rm } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadEnv } from "vite";
import { indexLocalTracks } from "./local-tracks.mjs";
import { makeStoryboard } from "./build-storyboards.mjs";
import { validateScore } from "../src/lib/visual-score.ts";
import { validStoryboard } from "../src/components/stage/storyboard.ts";
import { prepareJourney } from "../src/components/stage/journey.ts";

const exec = promisify(execFile);
const directory = process.env.LOCAL_TRACKS_DIR || loadEnv("development", process.cwd(), "LOCAL_TRACKS_DIR").LOCAL_TRACKS_DIR;
if (!directory) throw new Error("Set LOCAL_TRACKS_DIR in .env.local first.");
const { tracks, files } = await indexLocalTracks(directory);
const cache = resolve(".local-tracks");
await mkdir(join(cache, "data"), { recursive: true });
let manifest = { version: 1, entries: {} };
try { manifest = JSON.parse(await readFile(join(cache, "manifest.json"), "utf8")); } catch {}
// Changes to analysis or choreography invalidate derived data, not source audio.
const recipe = createHash("sha256");
for (const file of ["analyze-local-track.py", "analyze-mix.py", "mixes/detect_cues.py", "mixes/transients.py", "build-storyboards.mjs", "storyboard-journey.mjs", "director-score.mjs", "moments.mjs"])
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
      const key = createHash("sha256").update(sha + version + track.id + track.group + track.title).digest("hex");
      const output = join(cache, "data", key);
      let score, story;
      try {
        score = JSON.parse(await readFile(join(output, "score.json"), "utf8"));
        story = JSON.parse(await readFile(join(output, "storyboard.json"), "utf8"));
        validateScore(score);
        if (score.sourceSha256 !== sha || !validStoryboard(story)) throw new Error("Stale analysis");
        reused++;
      } catch {
        staging = await mkdtemp(join(tmpdir(), "local-track-analysis-"));
        const { stdout } = await exec(process.env.MIX_PYTHON || "/usr/local/bin/python3.11", ["scripts/analyze-local-track.py", source, "--output", staging], { maxBuffer: 4 * 1024 * 1024 });
        const result = JSON.parse(stdout);
        if (result.sourceSha256 !== sha) throw new Error("Source changed during analysis");
        score = JSON.parse(await readFile(join(staging, `${result.base}.score.json`), "utf8"));
        validateScore(score);
        story = makeStoryboard({ ...track, boundariesSec: score.boundaries, boundariesSource: "detected", releaseSlug: track.group }, score, ["#7d919e", "#a6a18b"]);
        if (!validStoryboard(story) || Buffer.byteLength(JSON.stringify(story)) + 1 >= 6144) throw new Error("Invalid or oversized storyboard");
        await prepareJourney(story);
        await mkdir(output, { recursive: true });
        for (const [name, data] of [["score", score], ["storyboard", story], ["peaks", JSON.parse(await readFile(join(staging, `${result.base}.peaks.json`), "utf8"))]])
          await writeFile(join(output, `${name}.json`), JSON.stringify(data) + "\n");
        analysed++;
      }
      const after = await stat(source);
      if (before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new Error("Source changed during analysis");
      manifest.entries[id] = { key, recipe: version, sourceSha256: sha, size: after.size, mtimeMs: after.mtimeMs, duration: score.duration, boundaries: score.boundaries };
      writes = writes.then(saveManifest); await writes;
      console.log(`[${analysed + reused}/${tracks.length}] ${track.group} / ${track.title} — ${score.boundaries.length} section changes`);
    } catch (error) { failures.push({ id: track.id, title: track.title, error: error.message }); console.error(`${track.title}: ${error.message}`); }
    finally { if (staging) await rm(staging, { recursive: true, force: true }); }
  }
}));
await writes;
await writeFile(join(cache, "analysis-report.json"), JSON.stringify({ checkedAt: new Date().toISOString(), total: tracks.length, analysed, reused, failures }, null, 2) + "\n");
console.log(`${analysed} analysed, ${reused} cached, ${failures.length} failed.`);
if (failures.length) process.exitCode = 1;
