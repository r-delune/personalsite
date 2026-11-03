// Local chapter approval is separate from visual cue editing.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseTracklist } from "../../src/lib/tracklist.mjs";
import { prepareMixes } from "../prepare-mixes.mjs";
async function source(slug, root) {
  const mixes = JSON.parse(
    await readFile(join(root, "src/content/mixes.json"), "utf8"),
  );
  const mix = mixes.find((m) => m.slug === slug);
  if (!mix?.tracklistFile) throw new Error("Mix has no tracklist source");
  const file = join(root, mix.tracklistFile),
    text = await readFile(file, "utf8");
  return { mix, file, text };
}
export async function readSuggestions(slug, { root = process.cwd() } = {}) {
  const { mix, text } = await source(slug, root);
  return {
    chapters: parseTracklist(text, mix.duration).chapters,
    suggestions: text.split(/\r?\n/).flatMap((raw, line) => {
      if (!raw.trim().startsWith("~")) return [];
      const suggestion = parseTracklist(raw, mix.duration).suggestions[0];
      return suggestion ? [{ ...suggestion, line, raw }] : [];
    }),
  };
}
export async function confirmSuggestion(
  slug,
  { line, raw },
  { root = process.cwd(), rebuild = async () => {} } = {},
) {
  const { mix, file, text } = await source(slug, root),
    lines = text.split(/\r?\n/);
  if (
    !Number.isInteger(line) ||
    lines[line] !== raw ||
    !raw?.trim().startsWith("~")
  )
    throw new Error("Suggestion changed; reload before confirming");
  const confirmed = raw
    .replace(/^(\s*)~/, "$1")
    .replace(/\s+#\s*suggested\s+[\d.]+\s*$/i, "");
  if (/TODO|unidentified/i.test(confirmed))
    throw new Error(
      "Supply an artist and title in the tracklist before confirming",
    );
  lines[line] = confirmed;
  const next = lines.join("\n");
  parseTracklist(next, mix.duration);
  // Track order includes proposals: partial approval cannot invert adjacent tunes.
  const all = next
    .replace(/^(\s*)~/gm, "$1")
    .replace(/\s+#\s*suggested\s+[\d.]+\s*$/gim, "");
  parseTracklist(all, mix.duration);
  await writeFile(file, next);
  try {
    prepareMixes(root);
    await rebuild();
  } catch (error) {
    await writeFile(file, text);
    prepareMixes(root);
    await rebuild();
    throw error;
  }
}
