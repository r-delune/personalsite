// Prepares mixes.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { resolveMixMood } from "../src/components/stage/moods.ts";
import { parseTracklist, tracklistRows, validateTracklist } from "../src/lib/tracklist.mjs";
// Build-time ingest projection: only named, validated chapters reach HTML/client JSON.
export function prepareMixes(
  root = process.cwd(),
  { write = true, items = null, tracklists = new Map() } = {},
) {
  const mixes = (
    items ??
    JSON.parse(readFileSync(join(root, "src/content/mixes.json"), "utf8"))
  ).map((mix) => {
    const { tracklistFile, tracklist = [], ...rest } = mix;
    let suggestedCues = [];
    let trackNames = [];
    let chapters = validateTracklist(tracklist, mix.duration);
    if (tracklistFile) {
      const text = tracklists.get(tracklistFile) ?? readFileSync(join(root, tracklistFile), "utf8");
      // Named tracks in order, for pages without confirmed chapters. Times only when confirmed.
      trackNames = tracklistRows(text)
        .filter((row) => row.named)
        .map((row) => ({ artist: row.artist.trim(), title: row.title.trim(), ...(row.confirmed && row.at !== null ? { at: row.at } : {}) }));
      const result = parseTracklist(text, mix.duration);
      chapters = result.chapters;
      suggestedCues = result.suggestions;
      if (result.droppedLines.length)
        console.log(
          `${mix.slug}: excluded ${result.droppedLines.length} unconfirmed/TODO tracklist lines (${result.droppedLines.join(", ")})`,
        );
    }
    return {
      ...rest,
      mood: resolveMixMood(mix),
      tracklist: chapters,
      trackNames,
      ...(suggestedCues.length ? { suggestedCues } : {}),
    };
  });
  const path = join(root, "src/fixtures/mixes.json"),
    output = JSON.stringify(mixes, null, 2) + "\n";
  let previous = "";
  try {
    previous = readFileSync(path, "utf8");
  } catch {}
  if (write && previous !== output) writeFileSync(path, output);

  return mixes;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  prepareMixes();
