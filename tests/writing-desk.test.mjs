import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writingStore, writingDesk } from "../scripts/writing-desk.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "writing-desk-"));
  mkdirSync(join(root, "src/content/posts"), { recursive: true });
  const raw =
    "---\ntitle: Original\nslug: stable-address\ndescription: A piece\ndate: 2026-11-08\ntags: [Personal]\ncustom: keep-me\n---\n\nAn unfinished thought.\n";
  writeFileSync(join(root, "src/content/posts/piece.md"), raw);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return { root, store: writingStore(root), raw };
}
test("save preserves metadata and body, with recoverable previous contents", (t) => {
  const { store, raw } = fixture(t);
  const saved = store.save({
    ...store.get("piece.md"),
    title: "A new title",
    body: "First line.\n\nSecond line.\n",
  });
  assert.equal(saved.slug, "stable-address");
  assert.equal(saved.body, "First line.\n\nSecond line.\n");
  const versions = store.history(saved.id);
  assert.equal(versions.length, 1);
  assert.equal(store.previous(saved.id, versions[0].name), raw);
  assert.match(store.previous(saved.id, versions[0].name), /custom: keep-me/);
  store.save(saved);
  assert.equal(
    store.history(saved.id).length,
    1,
    "unchanged saves do not add versions",
  );
});
test("stale saves cannot overwrite external edits", (t) => {
  const { root, store, raw } = fixture(t);
  const stale = store.get("piece.md");
  const external = raw.replace("Original", "Changed outside");
  writeFileSync(join(root, "src/content/posts/piece.md"), external);
  assert.throws(
    () => store.save({ ...stale, body: "Overwritten" }),
    (e) => e.status === 409,
  );
  assert.equal(
    readFileSync(join(root, "src/content/posts/piece.md"), "utf8"),
    external,
  );
});
test("new drafts have unique stable IDs and safe YAML for punctuation", (t) => {
  const { store } = fixture(t);
  const input = {
    title: "A title: with # marks",
    body: "**Something**\n",
    description: "",
    date: "2026-11-08",
    tags: [],
    draft: true,
  };
  const a = store.save(input),
    b = store.save(input);
  assert.notEqual(a.id, b.id);
  assert.equal(a.title, input.title);
  assert.equal(a.draft, true);
  assert.equal(store.list().length, 3);
  assert.throws(
    () => store.save({ ...a, date: "2026-02-31" }),
    (e) => e.status === 422,
  );
});
test("rejects path traversal and symlinks", (t) => {
  const { store, root } = fixture(t);
  assert.throws(
    () => store.get("../piece.md"),
    (e) => e.status === 400,
  );
  assert.throws(
    () => store.previous("piece.md", "../../secret"),
    (e) => e.status === 400,
  );
  symlinkSync(
    join(root, "src/content/posts/piece.md"),
    join(root, "src/content/posts/link.md"),
  );
  assert.throws(
    () => store.get("link.md"),
    (e) => e.status === 400,
  );
});
test("editor route is registered only in development", () => {
  const calls = [];
  const setup = writingDesk().hooks["astro:config:setup"];
  setup({
    command: "build",
    injectRoute: (route) => calls.push(route),
    updateConfig: () => {},
  });
  assert.equal(calls.length, 0);
  setup({
    command: "dev",
    injectRoute: (route) => calls.push(route),
    updateConfig: () => {},
  });
  assert.equal(calls[0].pattern, "/writing/desk");
});
test("retrying a new draft after a lost response does not duplicate it", (t) => {
  const { store } = fixture(t);
  const input = {
    creationKey: "12345678-1234-1234-1234-123456789abc",
    title: "",
    body: "First words",
    description: "",
    date: "2026-11-08",
    tags: [],
    draft: true,
  };
  const first = store.save(input);
  const retry = store.save({
    ...input,
    body: "New words while the response was lost",
  });
  assert.equal(retry.id, first.id);
  assert.equal(retry.revision, first.revision);
  assert.equal(store.list().length, 2);
  const updated = store.save({
    ...retry,
    body: "New words while the response was lost",
  });
  assert.equal(updated.body, "New words while the response was lost");
});
