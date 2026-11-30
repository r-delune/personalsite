// Checks site.
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { htmlFiles } from "./launch-assets.mjs";
import { siteOrigin } from "./site-config.mjs";
import { projectShowcase, albumSlug } from "./showcase.mjs";
import { applyCatalogueEdits, albumExperience } from "./catalogue-apply.mjs";
import { writingStore, readinessProblem, unfinished } from "./writing-desk.mjs";

const preview = process.argv.includes("--preview");
const root = "dist";
const pages = await htmlFiles(root);
assert(pages.length, "Build emitted no HTML pages");
const feed = projectShowcase(JSON.parse(await readFile("src/content/showcase.json", "utf8")));
const catalogueEdits = JSON.parse(await readFile("inputs/catalogue-edits.json", "utf8"));
const showcase = applyCatalogueEdits(feed, catalogueEdits);
// Albums archived and tracks removed on /albums must be gone from the live site.
for (const album of feed.albums) {
  const kept = showcase.albums.find((item) => item.name === album.name);
  const slug = albumSlug(album.name);
  if (!kept) {
    await assert.rejects(stat(join(root, `music/${slug}.html`)), { code: "ENOENT" }, `${album.name}: archived album is still published`);
    continue;
  }
  const html = await readFile(join(root, `music/${slug}.html`), "utf8");
  for (const track of album.tracks)
    if (!kept.tracks.some((item) => item.id === track.id))
      assert(!html.includes(`data-track-id="${track.id}"`), `${album.name}: removed track ${track.id} is still listed`);
}
for (const album of showcase.albums) {
  const slug = albumSlug(album.name);
  const html = await readFile(join(root, `music/${slug}.html`), "utf8");
  await stat(join(root, `artwork/optimized/${slug}.webp`));
  if (albumExperience(album.name, catalogueEdits) === 'coming-soon') {
    assert(html.includes('Visual album · coming soon'));
    assert(!html.includes('data-track-id='), 'Coming-soon release has playback controls');
  }
  for (const track of album.tracks)
    if (track.name_only) assert(!html.includes(`data-track-id="${track.id}"`), `${album.name}: name-only track ${track.id} is playable`);
    else assert(html.includes(`data-track-id="${track.id}"`), `${album.name}: missing published track ${track.id}`);
}
// Audio for tunes that are not published (off, private, held or name only) must
// not be reachable from anything in the build: pages, scripts or data.
{
  const shown = new Set(showcase.albums.flatMap((album) => album.tracks.filter((track) => !track.name_only).map((track) => track.r2_url)));
  const unpublished = [...new Set(feed.albums.flatMap((album) => album.tracks.map((track) => track.r2_url)))].filter((url) => url && !shown.has(url));
  if (unpublished.length) {
    const { readdir } = await import("node:fs/promises");
    const files = (await readdir(root, { recursive: true })).filter((file) => /\.(?:html|js|mjs|json|xml|txt|webmanifest)$/.test(file));
    for (const file of files) {
      const text = await readFile(join(root, file), "utf8");
      for (const url of unpublished) assert(!text.includes(url), `${file}: audio for an unpublished track is in the build (${url})`);
    }
  }
}
// Writing is published only from src/content/posts; drafts stay in .writing-desk.
const livePosts = writingStore().list().filter((post) => post.published && !post.sample && !unfinished(post.body) && !unfinished(post.description));
for (const post of livePosts) {
  const problem = readinessProblem(post);
  assert(!problem, `Writing "${post.title || post.id}": ${problem}`);
  const html = await readFile(join(root, `writing/${post.slug}.html`), "utf8").catch(() => readFile(join(root, `writing/${post.slug}/index.html`), "utf8"));
  assert(!html.includes("/writing/desk") && !html.includes("__writing"), `${post.slug}: writing desk link on public page`);
}
const writingPaths = livePosts.length ? [] : ["writing", "writing.html", "rss.xml"];
for (const path of ["writing/desk", "writing/desk.html"]) await assert.rejects(stat(join(root, path)), { code: "ENOENT" }, `${path}: the writing desk must not be published`);
for (const path of ["worksheet", "worksheet.html", "studio", "studio.html", "unreleased", "unreleased.html", ...writingPaths, "sky", "sky.html", "lab", "lab.html", "cues", "cues.html", "photo-review", "photo-review.html", "albums", "albums.html"]) {
  await assert.rejects(stat(join(root, path)), { code: "ENOENT" }, `${path}: development content must not be published`);
}
for (const path of pages) {
  const html = await readFile(path, "utf8");
  const head = html.split("</head>")[0];
  const builtPath = relative(root, path).replaceAll("\\", "/");
  const posterGroup = builtPath === "index.html" ? "home" : /^music(?:\/|\.html)/.test(builtPath) ? "listen" : /^mixes(?:\/|\.html)/.test(builtPath) ? "mixes" : "read";
  assert(html.includes(`/poster/${posterGroup}.avif`), `${path}: incorrect first-paint poster`);
  const publicText = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  assert(!/Framing:|\b(?:fps|GPU|DPR)\b/.test(publicText), `${path}: debug readout on public page`);
  assert(!/href=["']\/(?:worksheet|studio|unreleased|sky|cues|lab|photo-review|albums)(?:\/|["'?#])/.test(html), `${path}: development navigation on public page`);
  if (!livePosts.length) assert(!/href=["']\/(?:writing|rss\.xml)(?:\/|["'?#])/.test(html), `${path}: writing link while writing is unpublished`);
  assert(!/href=["']\/writing\/desk|__writing/.test(html), `${path}: writing desk link on public page`);
  assert(!html.includes("/__local-tracks/") && !html.includes("local-track-catalogue"), `${path}: local tracks leaked into build`);
  assert(!html.includes("nav-dev-badge"), `${path}: development menu badge on public page`);
  const is404 = relative(root, path) === "404.html";
  const isOffline = ["offline/index.html", "offline.html"].includes(relative(root, path).replaceAll("\\", "/"));
  assert(/<html\b[^>]*\blang="[^"]+"/.test(html), `${path}: missing document language`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${path}: expected one primary heading`);
  assert(/<main\b[^>]*\bid="main"/.test(html) && /href="#main"/.test(html), `${path}: missing main landmark or skip link`);
  for (const image of html.matchAll(/<img\b[^>]*>/g))
    assert(/\salt(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=[\s/>])/.test(image[0]), `${path}: image missing alt text`);
  assert(/<meta name="description" content="[^"]+"/.test(head), `${path}: missing description`);
  assert(/property="og:image" content="https:\/\//.test(head), `${path}: missing social image`);
  assert(/http-equiv="content-security-policy"/i.test(head), `${path}: missing CSP`);
  const noindex = /name="robots" content="[^"]*noindex/.test(head);
  const localRedirect = /<meta http-equiv="refresh" content="0;url=\/(?!\/)[^"<>]*"\s*\/?>(?:<\/meta>)?/.test(head);
  if (!localRedirect) assert.equal(noindex, preview || is404 || isOffline, `${path}: incorrect indexing policy`);
  if (!is404 && !isOffline && !localRedirect) assert(/rel="canonical" href="https:\/\//.test(head), `${path}: missing canonical`);
  for (const match of html.matchAll(/<script\b[^>]*type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g))
    JSON.parse(match[1]);
  const pageURL = new URL(relative(root, path).replace(/index\.html$/, "").replace(/\.html$/, ""), siteOrigin());
  for (const match of html.matchAll(/\shref="([^"]+)"/g)) {
    const href = match[1].replaceAll("&amp;", "&");
    if (href.startsWith("#") || !href || /^[a-z]+:/i.test(href) || href.startsWith("//")) continue;
    const url = new URL(href, pageURL);
    const target = join(root, decodeURIComponent(url.pathname));
    const candidates = [target, `${target}.html`, join(target, "index.html")];
    let found = false;
    for (const candidate of candidates) {
      try { if ((await stat(candidate)).isFile()) { found = true; break; } } catch {}
    }
    assert(found, `${path}: broken internal link ${href}`);
  }
}
await stat(join(root, "social/default.png"));
const sitemap = await readFile(join(root, "sitemap.xml"), "utf8");
assert.equal(sitemap.includes("<loc>"), !preview, "Incorrect sitemap visibility");
console.log(`Verified metadata, JSON, CSP, indexing, internal links and accessibility basics across ${pages.length} HTML pages.`);
