// Provides writing desk tooling.
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  renameSync,
  lstatSync,
  unlinkSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { parseDocument } from "yaml";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";
import { sharedPublisher } from "./site-publish.mjs";

const revision = (text) => createHash("sha256").update(text).digest("hex");
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const validId = (id) =>
  typeof id === "string" && /^[a-zA-Z0-9_-]+\.mdx?$/.test(id);
// Public web addresses: lowercase words joined by single hyphens.
export const validSlug = (slug) =>
  typeof slug === "string" &&
  slug.length <= 80 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
  !["desk", "rss"].includes(slug);
export const slugify = (title = "") =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
// Starting-point text that must never reach the live site.
export const unfinished = (text = "") =>
  /\bplaceholder\b|\bto come\b|TODO\(copy\)/i.test(text);
// The live site needs a title, its own address, some words and no placeholder.
export function readinessProblem(post) {
  if (!post.title.trim()) return "Give this piece a title before publishing.";
  if (!validSlug(post.slug) || post.slug.startsWith("draft-"))
    return "Give this piece a web address before publishing.";
  if (!post.body.trim()) return "Write something before publishing.";
  if (unfinished(post.body) || unfinished(post.description))
    return "This piece still contains placeholder text. Replace it before publishing.";
  return null;
}
// A short summary for lists, feeds and link previews when none was written.
export function summarise(body = "") {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s*/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentence = text.match(/^.{20,}?[.!?](?=\s|$)/)?.[0] || text;
  return sentence.length > 160
    ? `${sentence.slice(0, 157).replace(/\s+\S*$/, "")}…`
    : sentence;
}
// Drafts live in the ignored .writing-desk/drafts folder, so they can never be
// committed to the public repository or built into the site. Publishing moves a
// piece into src/content/posts; unpublishing moves it back.
export function writingStore(root = process.cwd()) {
  const published = join(root, "src/content/posts");
  const drafts = join(root, ".writing-desk/drafts");
  const history = join(root, ".writing-desk/history");
  const removed = join(root, ".writing-desk/removed");
  mkdirSync(drafts, { recursive: true, mode: 0o700 });
  const where = (id) => {
    if (!validId(id)) fail(400, "Invalid article.");
    for (const folder of [drafts, published]) {
      try {
        const info = lstatSync(join(folder, id));
        if (!info.isFile() || info.isSymbolicLink()) fail(400, "Invalid article file.");
        return folder;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    fail(404, "Article not found.");
  };
  function read(id) {
    const folder = where(id);
    const raw = readFileSync(join(folder, id), "utf8");
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match) fail(422, "This article has no readable details header.");
    const doc = parseDocument(match[1]);
    if (doc.errors.length)
      fail(422, "This article’s details need repair before editing.");
    const meta = doc.toJS();
    return {
      id,
      raw,
      doc,
      folder,
      revision: revision(raw),
      title: meta.title || "",
      description: meta.description || "",
      date: String(meta.date || "").slice(0, 10),
      tags: meta.tags || [],
      // Only files in the published folder are public, whatever the header says.
      draft: folder === drafts || !!meta.draft,
      published: folder === published && !meta.draft,
      sample: !!meta.sample,
      slug: meta.slug,
      body: raw.slice(match[0].length).replace(/^\r?\n/, ""),
    };
  }
  const publicPost = ({ raw, doc, folder, ...post }) => post;
  const ids = () => [
    ...new Set(
      [drafts, published].flatMap((folder) =>
        readdirSync(folder).filter(validId),
      ),
    ),
  ];
  const slugTaken = (slug, except) =>
    ids().some((name) => {
      if (name === except) return false;
      try {
        return read(name).slug === slug;
      } catch {
        return false;
      }
    });
  function keepPrevious(existing) {
    const folder = join(history, existing.id);
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    writeFileSync(
      join(folder, `${Date.now()}-${randomUUID()}.txt`),
      existing.raw,
      { flag: "wx", mode: 0o600 },
    );
  }
  function write(folder, id, raw) {
    const path = join(folder, id);
    const temp = `${path}.${randomUUID()}.tmp`;
    writeFileSync(temp, raw, { flag: "wx", mode: 0o600 });
    renameSync(temp, path);
  }
  const serialise = (doc, body) => `---\n${doc.toString()}---\n\n${body}`;
  function checkRevision(existing, expected, action) {
    if (existing.revision !== expected)
      fail(409, `This piece changed elsewhere. Reload before ${action} it.`);
  }
  return {
    list: () =>
      ids()
        .map((id) => publicPost(read(id)))
        .sort((a, b) => b.date.localeCompare(a.date)),
    get: (id) => publicPost(read(id)),
    save(input) {
      if (!input || typeof input !== "object") fail(422, "Missing article.");
      for (const field of ["title", "description", "body", "date"])
        if (typeof input[field] !== "string") fail(422, `Missing ${field}.`);
      if (
        input.title.length > 500 ||
        input.description.length > 3000 ||
        input.body.length > 500000
      )
        fail(422, "This piece is too large to save.");
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
        !Number.isFinite(Date.parse(input.date)) ||
        new Date(input.date).toISOString().slice(0, 10) !== input.date
      )
        fail(422, "Choose a valid date.");
      if (
        !Array.isArray(input.tags) ||
        input.tags.length > 30 ||
        input.tags.some((t) => typeof t !== "string" || t.length > 100)
      )
        fail(422, "Check the article details.");
      if (input.slug !== undefined && !validSlug(input.slug))
        fail(
          422,
          "Use lowercase letters, numbers and single hyphens for the web address.",
        );
      const existing = input.id ? read(input.id) : null;
      if (existing && existing.revision !== input.revision)
        fail(
          409,
          "This piece changed elsewhere. Your text is still here. Download a copy, then reload to compare.",
        );
      if (
        input.creationKey &&
        (typeof input.creationKey !== "string" ||
          !/^[a-f0-9-]{36}$/.test(input.creationKey))
      )
        fail(422, "Invalid draft identity.");
      const id =
        existing?.id || `draft-${input.creationKey || randomUUID()}.md`;
      // Retrying a creation after a dropped response returns its original receipt.
      if (!existing && input.creationKey) {
        try {
          return publicPost(read(id));
        } catch (error) {
          if (error.status !== 404) throw error;
        }
      }
      const slug = input.slug || existing?.slug || id.slice(0, -3);
      if (slugTaken(slug, id))
        fail(409, "Another piece already uses this web address. Choose a different one.");
      // A published piece must stay publishable while it is edited.
      if (existing?.published) {
        const problem = readinessProblem({ ...input, slug });
        if (problem) fail(422, `${problem} (This piece is published, so the change was not saved.)`);
      }
      const doc = existing?.doc || parseDocument("");
      for (const key of ["title", "description", "date", "tags"])
        doc.set(key, input[key]);
      doc.set("draft", !existing?.published);
      doc.set("slug", slug);
      const raw = serialise(doc, input.body);
      if (existing?.raw === raw) return publicPost(existing);
      if (existing) keepPrevious(existing);
      write(existing?.folder || drafts, id, raw);
      return publicPost(read(id));
    },
    publish(id, expected) {
      const existing = read(id);
      checkRevision(existing, expected, "publishing");
      if (existing.published) return publicPost(existing);
      const problem = readinessProblem(existing);
      if (problem) fail(422, problem);
      const ext = id.endsWith(".mdx") ? ".mdx" : ".md";
      const target = `${existing.slug}${ext}`;
      if (target !== id && ids().includes(target))
        fail(409, "Another file already uses this web address.");
      const doc = existing.doc;
      doc.set("draft", false);
      if (!String(existing.description).trim())
        doc.set("description", summarise(existing.body));
      keepPrevious(existing);
      // Published files are named after their web address.
      write(published, target, serialise(doc, existing.body));
      unlinkSync(join(existing.folder, id));
      if (target !== id) moveHistory(id, target);
      return publicPost(read(target));
    },
    unpublish(id, expected) {
      const existing = read(id);
      checkRevision(existing, expected, "unpublishing");
      if (existing.folder === drafts) return publicPost(existing);
      const doc = existing.doc;
      doc.set("draft", true);
      keepPrevious(existing);
      write(drafts, id, serialise(doc, existing.body));
      unlinkSync(join(published, id));
      return publicPost(read(id));
    },
    // Removing keeps a recoverable copy outside the content folders.
    remove(id, expected) {
      const existing = read(id);
      checkRevision(existing, expected, "removing");
      if (existing.published) fail(409, "Unpublish this piece before removing it.");
      mkdirSync(removed, { recursive: true, mode: 0o700 });
      renameSync(join(existing.folder, id), join(removed, `${Date.now()}-${id}`));
      return { removed: id };
    },
    history(id) {
      read(id);
      try {
        return readdirSync(join(history, id))
          .filter((n) => /^[0-9]+-[a-f0-9-]+\.txt$/.test(n))
          .sort()
          .reverse()
          .map((name) => ({
            name,
            date: new Date(Number(name.split("-")[0])).toISOString(),
          }));
      } catch (error) {
        if (error.code === "ENOENT") return [];
        throw error;
      }
    },
    previous(id, name) {
      read(id);
      if (!/^[0-9]+-[a-f0-9-]+\.txt$/.test(name)) fail(400, "Invalid version.");
      return readFileSync(join(history, id, name), "utf8");
    },
  };
  function moveHistory(from, to) {
    try {
      renameSync(join(history, from), join(history, to));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
// Move seeded or older drafts out of the public content folder (idempotent).
export function moveDraftsToPrivate(root = process.cwd()) {
  const published = join(root, "src/content/posts");
  const drafts = join(root, ".writing-desk/drafts");
  mkdirSync(drafts, { recursive: true, mode: 0o700 });
  const moved = [];
  for (const id of readdirSync(published).filter(validId)) {
    const raw = readFileSync(join(published, id), "utf8");
    const meta = parseDocument(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "").toJS() || {};
    if (meta.sample) continue;
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    if (meta.draft || unfinished(body) || unfinished(meta.description || "")) {
      const doc = parseDocument(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
      doc.set("draft", true);
      writeFileSync(join(drafts, id), `---\n${doc.toString()}---\n\n${body.replace(/^(?:\r?\n)+/, "")}`, { flag: "wx", mode: 0o600 });
      unlinkSync(join(published, id));
      moved.push(id);
    }
  }
  return moved;
}
// Writing appears on the live site as soon as one piece is published.
export const hasPublishedWriting = (root = process.cwd()) =>
  writingStore(root).list().some((post) => post.published && !post.sample && !readinessProblem(post));
// What the live site showed after the last successful publish.
const liveFile = (root) => join(root, ".writing-desk/live.json");
export function liveRecord(root = process.cwd()) {
  try {
    return JSON.parse(readFileSync(liveFile(root), "utf8"));
  } catch {
    return { pieces: {} };
  }
}
export function liveState(post, record) {
  const live = record.pieces[post.slug];
  if (!post.published) return live ? "removing" : "draft";
  if (!live) return "not-live";
  return live === post.revision ? "live" : "changed";
}
function liveSnapshot(store, root = process.cwd()) {
  const pieces = Object.fromEntries(
    store.list().filter((post) => post.published && !post.sample).map((post) => [post.slug, post.revision]),
  );
  return () =>
    writeFileSync(liveFile(root), JSON.stringify({ publishedAt: new Date().toISOString(), pieces }, null, 2) + "\n", { mode: 0o600 });
}
export function writingDesk() {
  return {
    name: "writing-desk",
    hooks: {
      "astro:config:setup": ({ command, injectRoute, updateConfig }) => {
        if (command === "build" && hasPublishedWriting()) {
          // Published writing: the reading pages only, never the desk or its API.
          injectRoute({ pattern: "/writing", entrypoint: "./src/lab/writing/published.astro" });
          injectRoute({ pattern: "/writing/[slug]", entrypoint: "./src/lab/writing/[slug].astro" });
        }
        if (command !== "dev") return;
        injectRoute({
          pattern: "/writing/desk",
          entrypoint: "./src/lab/writing/desk.astro",
        });
        injectRoute({
          pattern: "/writing/preview",
          entrypoint: "./src/lab/writing/preview.astro",
        });
        // Saving an article should not tear down the active editor.
        updateConfig({
          vite: {
            plugins: [
              {
                name: "writing-desk-save",
                handleHotUpdate(ctx) {
                  if (ctx.file.startsWith(resolve("src/content/posts") + "/"))
                    return [];
                },
              },
            ],
          },
        });
      },
      "astro:server:setup": ({ server }) => {
        // Drafts never stay in the public content folder, including older ones.
        const moved = moveDraftsToPrivate();
        if (moved.length)
          console.log(`Writing desk: moved ${moved.length} draft(s) to private .writing-desk/drafts: ${moved.join(", ")}`);
        const store = writingStore();
        sharedPublisher().recordLive("writing", () => liveSnapshot(store));
        let renderer;
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url || "/", "http://localhost");
          if (!url.pathname.startsWith("/__writing/")) {
            // Local authoring must always see current HTML, even after a PWA preview.
            if (
              url.pathname === "/writing" ||
              url.pathname.startsWith("/writing/")
            )
              res.setHeader("Cache-Control", "no-store");
            // No Clear-Site-Data here: wiping the browser cache made every
            // return to Writing re-download the whole site and stop playback.
            return next();
          }
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Content-Type", "application/json");
          const json = (value) => res.end(JSON.stringify(value));
          try {
            // This first editor is for the Mac only, including reads and recovery copies.
            if (
              !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(
                req.headers.host || "",
              ) ||
              !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
                req.socket.remoteAddress,
              )
            )
              fail(403, "Open the writing desk locally on your Mac.");
            if (req.headers["sec-fetch-site"] === "cross-site")
              fail(403, "Open the writing desk from this site.");
            if (req.headers["x-phone-gateway"])
              fail(403, "Open the writing desk locally on your Mac.");
            if (req.method === "GET") {
              if (url.pathname === "/__writing/posts")
                return json(store.list());
              if (url.pathname === "/__writing/live") {
                const record = liveRecord();
                return json({
                  publish: sharedPublisher().status(),
                  pieces: Object.fromEntries(store.list().map((post) => [post.id, liveState(post, record)])),
                });
              }
              if (url.pathname === "/__writing/post")
                return json(store.get(url.searchParams.get("id")));
              if (url.pathname === "/__writing/history")
                return json(store.history(url.searchParams.get("id")));
              if (url.pathname === "/__writing/version")
                return json({
                  text: store.previous(
                    url.searchParams.get("id"),
                    url.searchParams.get("name") || "",
                  ),
                });
            }
            if (req.method !== "POST") fail(405, "Method not allowed.");
            if (
              req.headers.origin !== `http://${req.headers.host}` ||
              req.headers["content-type"] !== "application/json"
            )
              fail(403, "Same-origin JSON required.");
            req.setEncoding("utf8");
            let body = "";
            for await (const chunk of req) {
              body += chunk;
              if (Buffer.byteLength(body) > 600000)
                fail(413, "This piece is too large.");
            }
            const input = JSON.parse(body);
            if (url.pathname === "/__writing/save")
              return json(store.save(input));
            if (url.pathname === "/__writing/remove")
              return json(store.remove(input.id, input.revision));
            if (url.pathname === "/__writing/publish" || url.pathname === "/__writing/unpublish" || url.pathname === "/__writing/update-live") {
              const publisher = sharedPublisher();
              if (publisher.status().state === "running")
                fail(409, "A publish is already running. Wait for it to finish.");
              let post = input.id ? store.get(input.id) : null;
              if (url.pathname === "/__writing/publish") post = store.publish(input.id, input.revision);
              if (url.pathname === "/__writing/unpublish") post = store.unpublish(input.id, input.revision);
              const live = post?.published;
              const { status, done } = publisher.start({
                reason: post ? `${live ? "Publish" : "Unpublish"} writing: ${post.title}` : "Update writing",
                urls: post && live ? [`/writing/${post.slug}`] : [],
                expect: post && live ? [`writing/${post.slug}.html`] : [],
                forbid: post && !live ? [`writing/${post.slug}.html`] : [],
              });
              void done;
              return json({ post, publish: status });
            }
            if (url.pathname === "/__writing/preview") {
              if (typeof input.body !== "string" || input.body.length > 500000)
                fail(422, "Invalid preview.");
              renderer ||= createSatteriMarkdownProcessor({
                syntaxHighlight: false,
              });
              return json({
                html: (await (await renderer).render(input.body)).code,
              });
            }
            fail(404, "Not found.");
          } catch (error) {
            res.statusCode = error.status || 500;
            json({
              error: error.status
                ? error.message
                : "Could not save or load this piece. Your text is still in the editor; download a copy and try again.",
            });
          }
        });
      },
    },
  };
}
