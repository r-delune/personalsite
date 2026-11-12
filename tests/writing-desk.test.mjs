import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  symlinkSync,
  readdirSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writingStore, writingDesk, slugify, summarise, moveDraftsToPrivate } from "../scripts/writing-desk.mjs";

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
  // A build only ever gets the reading pages (and only with published writing).
  assert.ok(calls.every((route) => ["/writing", "/writing/[slug]"].includes(route.pattern)));
  calls.length = 0;
  setup({
    command: "dev",
    injectRoute: (route) => calls.push(route),
    updateConfig: () => {},
  });
  assert.deepEqual(calls.map((route) => route.pattern), ["/writing/desk", "/writing/preview"]);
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
const finished = (over = {}) => ({
  title: "A finished piece",
  description: "",
  date: "2026-11-08",
  tags: [],
  body: "The first sentence says enough. Then more follows.",
  ...over,
});
test("new pieces are private drafts outside the content folder", (t) => {
  const { root, store } = fixture(t);
  const saved = store.save(finished());
  assert.equal(saved.draft, true);
  assert.equal(saved.published, false);
  assert.ok(existsSync(join(root, ".writing-desk/drafts", saved.id)));
  assert.ok(!existsSync(join(root, "src/content/posts", saved.id)));
});
test("web addresses are validated and unique", (t) => {
  const { store } = fixture(t);
  assert.throws(() => store.save(finished({ slug: "Not Valid" })), /web address/);
  assert.throws(
    () => store.save(finished({ slug: "stable-address" })),
    (error) => error.status === 409,
  );
  const saved = store.save(finished({ slug: "a-finished-piece" }));
  assert.equal(store.get(saved.id).slug, "a-finished-piece");
});
test("publishing moves a ready piece into the site, named by its address", (t) => {
  const { root, store } = fixture(t);
  const early = store.save(finished({ body: "Placeholder — to come", slug: "early" }));
  assert.throws(() => store.publish(early.id, early.revision), /placeholder/);
  const noAddress = store.save(finished());
  assert.throws(() => store.publish(noAddress.id, noAddress.revision), /web address/);
  const ready = store.save({ ...finished({ slug: "ready-piece" }), id: noAddress.id, revision: noAddress.revision });
  const live = store.publish(ready.id, ready.revision);
  assert.equal(live.id, "ready-piece.md");
  assert.equal(live.published, true);
  assert.equal(live.description, "The first sentence says enough.");
  assert.ok(existsSync(join(root, "src/content/posts/ready-piece.md")));
  assert.ok(!existsSync(join(root, ".writing-desk/drafts", ready.id)));
  assert.throws(
    () => store.save({ ...live, body: "Placeholder" }),
    /published/,
    "a published piece cannot be saved into an unpublishable state",
  );
  assert.throws(() => store.remove(live.id, live.revision), /Unpublish/);
  const back = store.unpublish(live.id, live.revision);
  assert.equal(back.published, false);
  assert.ok(existsSync(join(root, ".writing-desk/drafts/ready-piece.md")));
  assert.ok(!existsSync(join(root, "src/content/posts/ready-piece.md")));
});
test("removing a draft keeps a recoverable copy", (t) => {
  const { root, store } = fixture(t);
  const piece = store.save(finished());
  assert.throws(() => store.remove(piece.id, "stale"), (error) => error.status === 409);
  store.remove(piece.id, piece.revision);
  assert.throws(() => store.get(piece.id), (error) => error.status === 404);
  const [copy] = readdirSync(join(root, ".writing-desk/removed"));
  assert.match(readFileSync(join(root, ".writing-desk/removed", copy), "utf8"), /The first sentence/);
});
test("seeded and draft posts move out of the public folder", (t) => {
  const { root } = fixture(t);
  writeFileSync(join(root, "src/content/posts/idea.md"), "---\ntitle: Idea\nslug: idea\ndescription: Placeholder — to come.\ndate: 2026-11-05\n---\n\n*Placeholder.*\n");
  writeFileSync(join(root, "src/content/posts/_sample.mdx"), "---\ntitle: S\nslug: s\ndescription: d\ndate: 2026-11-05\nsample: true\n---\n\nSample\n");
  assert.deepEqual(moveDraftsToPrivate(root), ["idea.md"]);
  assert.match(readFileSync(join(root, ".writing-desk/drafts/idea.md"), "utf8"), /draft: true/);
  assert.ok(existsSync(join(root, "src/content/posts/piece.md")), "finished posts stay");
  assert.ok(existsSync(join(root, "src/content/posts/_sample.mdx")), "the template sample stays");
});
test("slugify and summarise make readable defaults", () => {
  assert.equal(slugify("The Story behind Vũ & more!"), "the-story-behind-vu-and-more");
  assert.equal(summarise("## Heading\n\nA **bold** [link](https://x) start. Next."), "Heading A bold link start.");
});
