import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, utimesSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyCatalogueEdits, catalogueEditor, emptyEdits } from "../scripts/catalogue-edits.mjs";

const feed = {
  albums: [
    { name: "Old", release_date: "2010", tracks: [{ id: 1, title: "A" }, { id: 2, title: "B" }, { id: 3, title: "C" }] },
    { name: "New", release_date: "2024", tracks: [{ id: 4, title: "D" }] },
  ],
};
function fixture(t, options) {
  const root = mkdtempSync(join(tmpdir(), "albums-"));
  mkdirSync(join(root, "src/content"), { recursive: true });
  mkdirSync(join(root, "inputs"), { recursive: true });
  writeFileSync(join(root, "src/content/showcase.json"), JSON.stringify(feed));
  writeFileSync(join(root, "inputs/catalogue-edits.json"), JSON.stringify(emptyEdits()));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return { root, editor: catalogueEditor(root, options) };
}
test("edits reorder, hide and archive without touching the feed", () => {
  const edited = applyCatalogueEdits(feed, {
    version: 1,
    albumOrder: ["Old", "New"],
    albums: { Old: { trackOrder: [3, 1, 2], hidden: [1] }, New: { archived: true } },
  });
  assert.deepEqual(edited.albums.map((a) => a.name), ["Old"]);
  assert.deepEqual(edited.albums[0].tracks.map((t) => t.id), [3, 2]);
  assert.equal(feed.albums[0].tracks.length, 3);
  // Tracks added upstream later keep their place at the end.
  const grown = { albums: [{ ...feed.albums[0], tracks: [...feed.albums[0].tracks, { id: 9, title: "Z" }] }] };
  assert.deepEqual(applyCatalogueEdits(grown, { version: 1, albumOrder: [], albums: { Old: { trackOrder: [3, 1, 2] } } }).albums[0].tracks.map((t) => t.id), [3, 1, 2, 9]);
});
test("the editor records changes, guards conflicts, undoes and reports what is not live", async (t) => {
  const { root, editor } = fixture(t);
  let state = await editor.state();
  assert.deepEqual(state.albums.map((a) => a.name), ["New", "Old"], "newest first by default");
  state = await editor.change({ revision: state.revision, action: "order-albums", names: ["Old", "New"] });
  assert.deepEqual(state.albums.map((a) => a.name), ["Old", "New"]);
  assert.equal(state.orderChanged, true);
  await assert.rejects(editor.change({ revision: "stale", action: "order-by-year" }), (e) => e.status === 409);
  state = await editor.change({ revision: state.revision, action: "hide-track", album: "Old", id: 2 });
  const old = state.albums.find((a) => a.name === "Old");
  // Every track stays in its running place; tracks off the site are marked hidden.
  assert.deepEqual(old.tracks.map((t) => [t.id, t.hidden]), [[1, false], [2, true], [3, false]]);
  // The running order can include tracks that are not on the site.
  state = await editor.change({ revision: state.revision, action: "order-tracks", album: "Old", ids: [2, 3, 1] });
  assert.deepEqual(state.albums.find((a) => a.name === "Old").tracks.map((t) => t.id), [2, 3, 1]);
  state = await editor.change({ revision: state.revision, action: "order-tracks", album: "Old", ids: [1, 2, 3] });
  assert.deepEqual(state.pool.removed.map((t) => t.id), [2], "removed tracks go to the pool");
  assert.equal(old.changed, true);
  await assert.rejects(editor.change({ revision: state.revision, action: "hide-track", album: "New", id: 4 }), /at least one track/);
  state = await editor.change({ revision: state.revision, action: "archive", album: "New" });
  await assert.rejects(editor.change({ revision: state.revision, action: "archive", album: "Old" }), /at least one album/);
  state = await editor.undo({ revision: state.revision });
  assert.equal(state.albums.find((a) => a.name === "New").archived, false);
  // After a successful publish, the current edits count as live.
  editor.liveSnapshot()();
  state = await editor.state();
  assert.equal(state.albums.some((a) => a.changed), false);
  assert.equal(state.orderChanged, false);
  state = await editor.change({ revision: state.revision, action: "reset", album: "Old" });
  assert.deepEqual(JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8")).albums, {});
});

const localId = "ab".repeat(12);
const localIndex = async () => ({
  tracks: [{ id: `local:${localId}`, title: "Sa Pa sketch", group: "Unreleased", duration: 200, src: `/__local-tracks/audio/${localId}` }],
  files: new Map([[localId, { path: "/music/sapa.wav", type: "audio/wav" }]]),
});
test("tracks move between albums and the pool, including local recordings", async (t) => {
  const { root, editor } = fixture(t, { localIndex });
  let state = await editor.state();
  assert.deepEqual(state.pool.local.map((x) => x.title), ["Sa Pa sketch"]);
  state = await editor.change({ revision: state.revision, action: "remove-track", album: "Old", id: 2 });
  state = await editor.change({ revision: state.revision, action: "add-track", album: "New", id: 2 });
  assert.deepEqual(state.albums.find((a) => a.name === "New").tracks.map((x) => [x.id, x.added]), [[4, false], [2, true]]);
  assert.equal(state.pool.removed.length, 0);
  state = await editor.change({ revision: state.revision, action: "add-local", album: "New", localId });
  const added = state.albums.find((a) => a.name === "New").tracks.at(-1);
  assert.equal(added.title, "Sa Pa sketch");
  assert.equal(added.pending, true);
  assert.equal(state.pendingUploads, 1);
  assert.equal(state.pool.local.length, 0, "an added recording leaves the pool");
  // Pending local recordings play from the Mac in development, never on the live site.
  const edits = JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8"));
  assert.equal(applyCatalogueEdits(feed, edits).albums.find((a) => a.name === "New").tracks.length, 2);
  assert.match(applyCatalogueEdits(feed, edits, { dev: true }).albums.find((a) => a.name === "New").tracks.at(-1).r2_url, /__local-tracks/);
  state = await editor.change({ revision: state.revision, action: "remove-track", album: "New", id: added.id });
  assert.equal(state.pool.local.length, 1, "removing a local recording returns it to the pool");
});
test("publishing uploads added local recordings first", async (t) => {
  const { root, editor } = fixture(t, { localIndex });
  let state = await editor.state();
  state = await editor.change({ revision: state.revision, action: "add-local", album: "Old", localId });
  const calls = [];
  const realFetch = globalThis.fetch;
  let uploaded = false;
  globalThis.fetch = async () => ({ ok: uploaded, status: uploaded ? 200 : 404 });
  t.after(() => { globalThis.fetch = realFetch; });
  let failures = 1;
  await editor.uploadPending({
    step: () => {},
    run: async (command, args) => {
      calls.push(command);
      if (command === "ffmpeg") writeFileSync(args.at(-1), "mp3 bytes");
      if (command === "npx" && failures-- > 0) throw new Error("fetch failed");
      if (command === "npx") uploaded = true;
    },
  });
  assert.deepEqual(calls, ["ffmpeg", "npx", "npx"], "a dropped upload is retried");
  const edits = JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8"));
  const src = edits.albums.Old.added[0].local.src;
  assert.match(src, /^https:\/\/audio\.rdelune\.dev\/site-tracks\/[a-f0-9]{16}\.mp3$/);
  assert.equal(applyCatalogueEdits(feed, edits).albums.find((a) => a.name === "Old").tracks.at(-1).r2_url, src);
});
test("an interrupted publish reuses recordings already on R2", async (t) => {
  const { root, editor } = fixture(t, { localIndex });
  let state = await editor.state();
  state = await editor.change({ revision: state.revision, action: "add-local", album: "Old", localId });
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200 });
  t.after(() => { globalThis.fetch = realFetch; });
  await editor.uploadPending({
    step: () => {},
    run: async (command, args) => {
      calls.push(command);
      if (command === "ffmpeg") writeFileSync(args.at(-1), "mp3 bytes");
    },
  });
  assert.deepEqual(calls, ["ffmpeg"], "no second upload of the same bytes");
  const edits = JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8"));
  assert.match(edits.albums.Old.added[0].local.src, /^https:\/\/audio\.rdelune\.dev\/site-tracks\/[a-f0-9]{16}\.mp3$/);
});
test("tunes open their most recently used Ableton set", async (t) => {
  const { root, editor } = fixture(t, { localIndex });
  const folder = join(root, "Song Project");
  mkdirSync(join(folder, "Backup"), { recursive: true });
  for (const [name, age] of [["song_dn1.als", 300], ["song_dn2.als", 10], ["Backup/song_old.als", 1]]) {
    writeFileSync(join(folder, name), "set");
    const when = new Date(Date.now() - age * 1000);
    utimesSync(join(folder, name), when, when);
  }
  mkdirSync(join(root, ".local-tracks/studio"), { recursive: true });
  writeFileSync(join(root, ".local-tracks/studio/library.json"), JSON.stringify({ tracks: [
    { id: "site:1", title: "A", project: { path: join(folder, "song_dn1.als") }, projectCandidates: [], versions: [] },
    { id: "draft:x", title: "Sa Pa sketch", projectCandidates: [{ path: join(folder, "song_dn1.als") }], versions: [{ localId: `local:${localId}` }] },
  ] }));
  const projects = editor.projectsFor({ id: 1 });
  assert.deepEqual(projects.map((p) => p.name), ["song_dn2", "song_dn1"], "newest first, backups left out");
  assert.equal(projects.find((p) => p.name === "song_dn1").linked, true);
  assert.equal(editor.projectsFor({ localId }).length, 2, "local recordings find their tune by version");
  assert.deepEqual(editor.projectsFor({ id: 2 }), []);
  const state = await editor.state();
  assert.equal(state.albums.find((a) => a.name === "Old").tracks.find((x) => x.id === 1).project, true);
  assert.equal(state.pool.local[0].project, true);
});
test("favourites are private and newer local versions can replace older ones", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "recordings-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const old = "11".repeat(12), fresh = "22".repeat(12);
  writeFileSync(join(folder, "reflecto5_dn.wav"), "a");
  writeFileSync(join(folder, "reflecto6_dn.wav"), "b");
  utimesSync(join(folder, "reflecto5_dn.wav"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  const index = async () => ({
    tracks: [
      { id: `local:${old}`, title: "reflecto5_dn", group: "Unreleased", duration: 100, src: "" },
      { id: `local:${fresh}`, title: "reflecto6_dn", group: "Unreleased", duration: 110, src: "" },
    ],
    files: new Map([[old, { path: join(folder, "reflecto5_dn.wav"), type: "audio/wav" }], [fresh, { path: join(folder, "reflecto6_dn.wav"), type: "audio/wav" }]]),
  });
  const { root, editor } = fixture(t, { localIndex: index });
  let state = await editor.favourite({ localId: fresh, on: true });
  assert.equal(state.pool.local.find((x) => x.localId === fresh).favourite, true);
  assert.ok(existsSync(join(root, ".local-tracks/studio/favourites.json")));
  assert.equal(JSON.stringify(JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8"))).includes(fresh), false, "favourites never enter the public edits file");
  state = await editor.change({ revision: state.revision, action: "add-local", album: "New", localId: old });
  const added = state.albums.find((a) => a.name === "New").tracks.at(-1);
  assert.equal(added.newer.title, "reflecto6_dn");
  state = await editor.change({ revision: state.revision, action: "replace-local", album: "New", id: added.id, localId: fresh });
  const replaced = state.albums.find((a) => a.name === "New").tracks.at(-1);
  assert.equal(replaced.title, "reflecto6_dn");
  assert.equal(replaced.newer, null);
});
test("tunes start off the site; the worksheet publishes them or lists them by name only", async (t) => {
  const { root, editor } = fixture(t, { localIndex });
  const edits = () => JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8"));
  let state = await editor.state();
  // A manual removal on /albums stays removed whatever the site state.
  state = await editor.change({ revision: state.revision, action: "remove-track", album: "Old", id: 3 });
  state = await editor.change({ revision: state.revision, action: "add-track", album: "New", id: 1 });
  state = await editor.change({ revision: state.revision, action: "set-site", state: "off", id: 1, localIds: [] });
  assert.equal(edits().siteDefault, "off");
  assert.deepEqual(applyCatalogueEdits(feed, edits()).albums, [], "nothing published yet, so no albums");
  assert.deepEqual(state.site["id:1"], { draft: [], live: ["Old"] }, "still live until Publish");
  state = await editor.change({ revision: state.revision, action: "set-site", state: "published", id: 1, localIds: [] });
  assert.deepEqual(state.site["id:1"].draft.sort(), ["New", "Old"]);
  state = await editor.change({ revision: state.revision, action: "set-site", state: "name-only", id: 4, localIds: [] });
  const applied = applyCatalogueEdits(feed, edits());
  const nw = applied.albums.find((a) => a.name === "New").tracks;
  assert.deepEqual(nw.map((x) => [x.id, !!x.name_only]), [[4, true], [1, false]]);
  assert.equal(nw[0].r2_url, null, "name only carries no audio");
  assert.deepEqual(applied.albums.find((a) => a.name === "Old").tracks.map((x) => x.id), [1]);
  assert.deepEqual(state.site["id:3"].draft, [], "the manual removal is untouched");
  // Back to Not published.
  state = await editor.change({ revision: state.revision, action: "set-site", state: "off", id: 4, localIds: [] });
  assert.deepEqual(edits().nameOnly, []);
  assert.deepEqual(edits().published, [1]);
  await assert.rejects(editor.change({ revision: state.revision, action: "set-site", state: "maybe", id: 4, localIds: [] }), /published, name only or off/);
});
test("a name-only local recording keeps its place without audio and is never uploaded", async (t) => {
  const { root, editor } = fixture(t, { localIndex });
  let state = await editor.state();
  state = await editor.change({ revision: state.revision, action: "set-site", state: "name-only", localIds: [localId], addLocalId: localId, albums: ["New"], title: "Sa Pa" });
  const edits = JSON.parse(readFileSync(join(root, "inputs/catalogue-edits.json"), "utf8"));
  const shown = applyCatalogueEdits(feed, edits).albums.find((a) => a.name === "New").tracks;
  assert.deepEqual(shown.map((x) => [x.title, !!x.name_only, x.r2_url ?? null]), [["Sa Pa", true, null]]);
  const runs = [];
  await editor.uploadPending({ run: async (...a) => runs.push(a), step: () => {} });
  assert.equal(runs.length, 0, "no upload for a name-only tune");
});
test("a local tune marked On site joins the worksheet's albums; Hold takes it off again", async (t) => {
  const { editor } = fixture(t, { localIndex });
  let state = await editor.state();
  await assert.rejects(editor.change({ revision: state.revision, action: "set-site", on: true, localIds: [localId], addLocalId: localId, albums: [] }), /isn't on an album/);
  state = await editor.change({ revision: state.revision, action: "set-site", on: true, localIds: [localId], addLocalId: localId, albums: ["New"], title: "Sa Pa" });
  assert.deepEqual(state.site[`local:${localId}`].draft, ["New"]);
  assert.equal(state.albums.find((a) => a.name === "New").tracks.at(-1).title, "Sa Pa");
  state = await editor.change({ revision: state.revision, action: "set-site", on: false, localIds: [localId] });
  assert.deepEqual(state.site[`local:${localId}`], undefined, "never published, so not live either");
  state = await editor.change({ revision: state.revision, action: "set-site", on: true, localIds: [localId], addLocalId: localId, albums: ["New"] });
  assert.equal(state.albums.find((a) => a.name === "New").tracks.filter((x) => x.local).length, 1, "released, not added twice");
});

test("albums carry a short description that publishes and survives a reset", async (t) => {
  const { editor } = fixture(t);
  let state = await editor.state();
  state = await editor.change({ revision: state.revision, action: "describe", album: "Old", description: "  Rain on the   tin roof.\n" });
  const old = state.albums.find((a) => a.name === "Old");
  assert.equal(old.description, "Rain on the tin roof.");
  assert.equal(old.changed, true, "a new description is a change to publish");
  await assert.rejects(editor.change({ revision: state.revision, action: "describe", album: "Old", description: "x".repeat(401) }), /under 400/);
  state = await editor.change({ revision: state.revision, action: "reset", album: "Old" });
  assert.equal(state.albums.find((a) => a.name === "Old").description, "Rain on the tin roof.");
  state = await editor.change({ revision: state.revision, action: "describe", album: "Old", description: "" });
  assert.equal(state.albums.find((a) => a.name === "Old").description, "");
  assert.throws(() => applyCatalogueEdits(feed, { version: 1, albumOrder: [], albums: { Old: { description: 5 } } }), /not valid/);
});

test('album playback format persists, participates in pending changes, and survives reset', async (t) => {
  const { editor, root } = fixture(t);
  let state = await editor.state();
  assert.equal(state.albums.find(a => a.name === 'Old').experience, 'audio');
  state = await editor.change({revision:state.revision, action:'experience', album:'Old', experience:'audiovisual'});
  assert.equal(state.albums.find(a => a.name === 'Old').experience, 'audiovisual');
  assert.equal(state.albums.find(a => a.name === 'Old').changed, true);
  const saved=JSON.parse(readFileSync(join(root,'inputs/catalogue-edits.json'),'utf8'));
  assert.equal(saved.albums.Old.experience,'audiovisual');
  state=await editor.change({revision:state.revision,action:'reset',album:'Old'});
  assert.equal(state.albums.find(a => a.name === 'Old').experience,'audiovisual');
  await assert.rejects(editor.change({revision:state.revision,action:'experience',album:'Old',experience:'invalid'}));
});
