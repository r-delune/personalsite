import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  renameSync,
  lstatSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { parseDocument } from "yaml";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";

const revision = (text) => createHash("sha256").update(text).digest("hex");
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const validId = (id) =>
  typeof id === "string" && /^[a-zA-Z0-9_-]+\.mdx?$/.test(id);
export function writingStore(root = process.cwd()) {
  const directory = join(root, "src/content/posts");
  const history = join(root, ".writing-desk/history");
  function read(id) {
    if (!validId(id)) fail(400, "Invalid article.");
    const path = join(directory, id);
    let raw;
    try {
      if (!lstatSync(path).isFile() || lstatSync(path).isSymbolicLink())
        fail(400, "Invalid article file.");
      raw = readFileSync(path, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") fail(404, "Article not found.");
      throw error;
    }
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
      revision: revision(raw),
      title: meta.title || "",
      description: meta.description || "",
      date: String(meta.date || "").slice(0, 10),
      tags: meta.tags || [],
      draft: !!meta.draft,
      sample: !!meta.sample,
      slug: meta.slug,
      body: raw.slice(match[0].length).replace(/^\r?\n/, ""),
    };
  }
  const publicPost = ({ raw, doc, ...post }) => post;
  return {
    list: () =>
      readdirSync(directory)
        .filter(validId)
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
        typeof input.draft !== "boolean" ||
        !Array.isArray(input.tags) ||
        input.tags.length > 30 ||
        input.tags.some((t) => typeof t !== "string" || t.length > 100)
      )
        fail(422, "Check the article details.");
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
      const doc = existing?.doc || parseDocument("");
      for (const key of ["title", "description", "date", "tags", "draft"])
        doc.set(key, input[key]);
      if (!existing) doc.set("slug", id.slice(0, -3));
      const raw = `---\n${doc.toString()}---\n\n${input.body}`;
      if (existing?.raw === raw) return publicPost(existing);
      if (existing) {
        const folder = join(history, id);
        mkdirSync(folder, { recursive: true });
        writeFileSync(
          join(folder, `${Date.now()}-${randomUUID()}.txt`),
          existing.raw,
          { flag: "wx", mode: 0o600 },
        );
      }
      const path = join(directory, id);
      const temp = `${path}.${randomUUID()}.tmp`;
      writeFileSync(temp, raw, { flag: "wx", mode: 0o600 });
      renameSync(temp, path);
      return publicPost(read(id));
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
}
export function writingDesk() {
  return {
    name: "writing-desk",
    hooks: {
      "astro:config:setup": ({ command, injectRoute, updateConfig }) => {
        if (command !== "dev") return;
        injectRoute({
          pattern: "/writing/desk",
          entrypoint: "./src/lab/writing/desk.astro",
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
        const store = writingStore();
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
            if (
              url.pathname === "/writing" &&
              url.searchParams.get("edit") === "1"
            )
              res.setHeader("Clear-Site-Data", '"cache"');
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
            if (req.method === "GET") {
              if (url.pathname === "/__writing/posts")
                return json(store.list());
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
