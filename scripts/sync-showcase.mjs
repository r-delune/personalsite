// Synchronizes showcase.
import { createRequire } from "node:module";
import { mkdtemp, writeFile, mkdir, copyFile, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { projectShowcase, albumSlug, verifyTrackAudio, fetchPublished } from "./showcase.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("astro/package.json"))("sharp");
const source = "https://audio.rdelune.dev/showcase.json";
const response = await fetchPublished(source);
assert(response.ok, `Showcase returned ${response.status}`);
const snapshot = projectShowcase(await response.json());
const staging = await mkdtemp(join(tmpdir(), "personal-showcase-"));
const media = [...new Map(snapshot.albums.flatMap((album) => album.tracks).map(track => [track.id, track])).values()];
const checks = [];
console.log(`Checking ${snapshot.albums.length} album covers and ${media.length} distinct published MP3s…`);
try {
  const tasks = [
    ...snapshot.albums.map((album) => async () => {
      try {
      const response = await fetchPublished(album.artwork_url, {}, 120000);
      // Older R2 covers use application/octet-stream; Sharp validates the
      // actual image bytes before we publish a local WebP with the proper MIME.
      assert(response.ok, `${album.name}: artwork unavailable (${response.status})`);
      const bytes = Buffer.from(await response.arrayBuffer());
      await sharp(bytes).rotate().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(staging, `${albumSlug(album.name)}.webp`));
      console.log(`Artwork ready: ${album.name}`);
      } catch (error) { throw new Error(`${album.name}: artwork download failed: ${error.message}`, { cause: error }); }
    }),
    ...media.map((track) => async () => {
      checks.push(await verifyTrackAudio(track));
      if (checks.length % 20 === 0) console.log(`Verified ${checks.length}/${media.length} MP3s`);
    }),
  ];
  let cursor = 0;
  // Bound parallel requests, and wait for every worker before cleaning staging.
  const results = await Promise.allSettled(Array.from({ length: 6 }, async () => {
    while (cursor < tasks.length) await tasks[cursor++]();
  }));
  for (const result of results) if (result.status === "rejected") throw result.reason;
  await mkdir("public/artwork/optimized", { recursive: true });
  for (const album of snapshot.albums) {
    const name = `${albumSlug(album.name)}.webp`;
    await copyFile(join(staging, name), `public/artwork/optimized/${name}`);
  }
  await writeFile("src/content/showcase.json.tmp", JSON.stringify(snapshot, null, 2) + "\n");
  await rename("src/content/showcase.json.tmp", "src/content/showcase.json");
  await mkdir("artifacts/catalogue", { recursive: true });
  await writeFile("artifacts/catalogue/sync.json", JSON.stringify({ source, checkedAt: new Date().toISOString(), generatedAt: snapshot.generated_at, albums: snapshot.albums.length, tracks: media.length, audio: checks.sort((a, b) => a.id - b.id) }, null, 2) + "\n");
  console.log(`Synced ${snapshot.albums.length} albums, ${media.length} verified published MP3s and all artwork.`);
} finally { await rm(staging, { recursive: true, force: true }); }
