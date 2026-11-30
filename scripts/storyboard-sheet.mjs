// Provides storyboard sheet tooling.
import { readFile, mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  loadAlbumBoard,
  applyShotCards,
  cardPlacements,
  stillCacheKey,
  storyboardDigest,
  atomicStoryboardWrite,
  storyboardLookHash,
} from "./album-storyboard.mjs";
import { openReference } from "./look-support.mjs";
import { contactSheet } from "./look-metrics.mjs";
import { captureLookStill } from "./look-sheet.mjs";
import { launchVisualBrowser } from "./visual-browser.mjs";

export async function storyboardSheet({
  root = process.cwd(),
  slug = "vu",
  labBaseUrl,
} = {}) {
  const board = await loadAlbumBoard(root, slug),
    out = join(root, "artifacts/storyboard", slug),
    cache = join(out, "stills");
  await mkdir(cache, { recursive: true });
  const lookHash = await storyboardLookHash(root);
  const browser = await launchVisualBrowser(),
    combined = [],
    report = { album: slug, lookHash, tracks: [], errors: [] };
  try {
    for (const row of board.rows) {
      const story = applyShotCards(
        structuredClone(row.story),
        row.cards,
        row.majors,
      );
      if (board.rainVerified) story.rainTexture = true;
      const cells = [],
        stills = [];
      let handle;
      try {
        for (const [index, placement] of cardPlacements(
          row.cards,
          row.majors,
          row.duration,
        ).entries()) {
          if (!placement.active) {
            stills.push({ index, state: placement.state });
            continue;
          }
          const at = Math.min(row.duration - 0.01, placement.t + 2),
            key = stillCacheKey(
              row.selected.sha256,
              placement.card,
              storyboardDigest({ lookHash, story, at }),
            ),
            path = join(cache, `${key}.png`);
          let cached = true;
          try {
            await stat(path);
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
            cached = false;
          }
          if (!cached) {
            handle ||= await openReference(
              browser,
              {
                id: row.selected.localId,
                title: row.title,
                slug: row.doc.track.slug,
                duration: row.duration,
                story,
                score: row.score,
              },
              { width: 960, height: 600, dpr: 1, look: 1, baseUrl: labBaseUrl },
            );
            await captureLookStill(handle, at, path);
          }
          cells.push({
            path,
            label: `${row.title} ${placement.card.anchor.locator || "inferred"} ${at.toFixed(1)}s ${placement.card.status}`,
          });
          stills.push({
            index,
            key,
            at,
            path: join("stills", `${key}.png`),
            status: placement.card.status,
            state: placement.state,
            cached,
          });
        }
        if (handle) report.errors.push(...handle.errors);
      } finally {
        if (handle) await handle.context.close();
      }
      const sheet = join(out, `${row.id.replace(":", "-")}.png`);
      if (cells.length) {
        await contactSheet(cells, sheet);
        combined.push({ path: sheet, label: row.title });
      }
      report.tracks.push({
        id: row.id,
        title: row.title,
        versionSha: row.selected.sha256,
        cardDigest: storyboardDigest(row.cards),
        stills,
        sheet,
      });
    }
    if (combined.length)
      await contactSheet(combined, join(out, "album.png"), {
        columns: 3,
        tileWidth: 640,
      });
    await atomicStoryboardWrite(join(out, "index.json"), report);
  } finally {
    await browser.close();
  }
  if (report.errors.length) throw Error(report.errors.join("\n"));
  return report;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const args = process.argv.slice(2);
  console.log(
    JSON.stringify(
      await storyboardSheet({
        slug: args[args.indexOf("--album") + 1] || "vu",
      }),
      null,
      2,
    ),
  );
}
