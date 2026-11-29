import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { indexLocalTracks, indexMixArchive, localTracks } from "../scripts/local-tracks.mjs";
import { readyLocalAnalysis, localAnalysisMetadata } from "../scripts/local-track-cache.mjs";

test("local library indexes nested audio with opaque URLs and ignores sidecars, hidden files and symlinks", async () => {
  const root = await mkdtemp(join(tmpdir(), "local-tracks-test-"));
  try {
    await mkdir(join(root, "Album"));
    for (const name of ["Song.mp3", "Song.mp3.asd", ".hidden.mp3", "notes.txt"])
      await writeFile(join(root, "Album", name), "test");
    await symlink(join(root, "Album/Song.mp3"), join(root, "linked.mp3"));
    const result = await indexLocalTracks(root, async () => 90);
    assert.equal(result.tracks.length, 1);
    const track = result.tracks[0];
    assert.equal(track.title, "Song");
    assert.equal(track.group, "Album");
    assert.equal(track.duration, 90);
    assert.match(track.src, /^\/__local-tracks\/audio\/[a-f0-9]{24}$/);
    assert(!JSON.stringify(result.tracks).includes(root));
    assert.equal((await indexLocalTracks(root, async () => 90)).tracks[0].id, track.id);
    // Unreadable files are skipped rather than hiding the whole library.
    assert.equal((await indexLocalTracks(root, async () => 0)).tracks.length, 0);
    assert.equal((await indexLocalTracks(root, async () => { throw new Error("ffprobe failed"); })).tracks.length, 0);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("mix archive keeps only complete unmatched or earlier recordings within its own directory", async () => {
  const root = await mkdtemp(join(tmpdir(), "mix-archive-test-"));
  try {
    const archive = join(root, "archive");
    await mkdir(archive);
    for (const name of ["unknown.mp3", "earlier.wav", "final.wav", "incomplete.wav"])
      await writeFile(join(archive, name), "test");
    await writeFile(join(root, "outside.mp3"), "test");
    const row = (id: string, relativePath: string, extra = {}) => ({ id, relativePath, filename: relativePath, ready: true, expectedBytes: 4, duration: 90, ...extra });
    await writeFile(join(archive, "inventory.json"), JSON.stringify([
      row("skirmish", "unknown.mp3"),
      row("techno-earlier", "earlier.wav", { versionRole: "earlier-version" }),
      row("annual-24-final", "final.wav", { versionRole: "release-master" }),
      row("lisbon-autnote", "incomplete.wav", { expectedBytes: 5 }),
      row("skirmish", "../outside.mp3"),
      row("lisbon-autnote", "missing.wav"),
    ]));
    const result = await indexMixArchive(archive);
    assert.deepEqual(result.tracks.map(t => t.group), ["Unmatched mixes", "Earlier mix versions"]);
    assert.equal(result.files.size, 2);
    assert(!JSON.stringify(result.tracks).includes(root));
    assert.equal((await indexMixArchive(archive)).tracks[0].id, result.tracks[0].id);
    assert.equal((await indexMixArchive(join(root, "missing"))).tracks.length, 0);
    await writeFile(join(archive, "inventory.json"), "incomplete metadata");
    assert.equal((await indexMixArchive(archive)).tracks.length, 0);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("local library route is only registered for development, never either static build mode", () => {
  const plugin = localTracks({ directory: "/private/example" });
  for (const command of ["build", "preview"]) {
    const routes: unknown[] = [];
    plugin.hooks["astro:config:setup"]({ command, injectRoute: (route: unknown) => routes.push(route) });
    assert.deepEqual(routes, []);
  }
  const routes: any[] = [];
  plugin.hooks["astro:config:setup"]({ command: "dev", injectRoute: (route: unknown) => routes.push(route) });
  assert.ok(!routes.some((route:any)=>route.pattern==="/unreleased"));
  assert.ok(routes.some((route:any)=>route.pattern==="/studio"));
});
test("local storyboard caches stop being eligible when a recording changes and only expose local URLs", () => {
  const entry = { key: "a".repeat(64), sourceSha256: "b".repeat(64), size: 100, mtimeMs: 123, duration: 90, boundaries: [30, 60] };
  assert(readyLocalAnalysis(entry, { size: 100, mtimeMs: 123 }));
  assert(!readyLocalAnalysis(entry, { size: 101, mtimeMs: 123 }));
  assert(!readyLocalAnalysis(entry, { size: 100, mtimeMs: 124 }));
  assert(!readyLocalAnalysis({ ...entry, key: "../outside" }, { size: 100, mtimeMs: 123 }));
  const metadata = localAnalysisMetadata("c".repeat(24), entry);
  assert.equal(metadata.storyboardReady, true);
  assert.equal(metadata.duration, 90);
  assert(metadata.scoreUrl.startsWith("/__local-tracks/data/"));
  assert(metadata.scoreUrl.includes(entry.key));
  assert.deepEqual(metadata.boundariesSec, [30, 60]);
});

test("local SSR receives the actual loopback port rather than a client-supplied value", async () => {
  let handler: any;
  const plugin = localTracks({ directory: undefined });
  plugin.hooks["astro:server:setup"]({ server: {
    httpServer: { address: () => ({ port: 4357 }) },
    middlewares: { use: (fn: any) => { handler = fn; } },
  } });
  const req = { url: "/unreleased", headers: { "x-local-server-port": "9999" } };
  let next = false;
  await handler(req, {}, () => { next = true; });
  assert(next);
  assert.equal(req.headers["x-local-server-port"], "4357");
});
