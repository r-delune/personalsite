// Explicit command only. Ingest never uploads; failed publication never exposes a mix.
import { readFile, writeFile, rename } from "node:fs/promises";
import { resolve, join, basename, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import { sha256, requireMatchingSource, run } from "./mixes/ingest.mjs";
export async function publishMix(
  slug,
  source,
  { root = process.cwd(), upload = run } = {},
) {
  if (!isAbsolute(source)) throw new Error("Master path must be absolute");
  const file = join(root, "src/content/mixes.json"),
    items = JSON.parse(await readFile(file, "utf8"));
  const item = items.find((m) => m.slug === slug);
  if (!item) throw new Error(`Unknown mix ${slug}`);
  const { stat } = await import("node:fs/promises");
  requireMatchingSource(
    { sha: await sha256(source), bytes: (await stat(source)).size },
    item,
  );
  let manifest;
  try {
    manifest = JSON.parse(
      await readFile(join(root, ".mix-ingest", `${slug}.json`), "utf8"),
    );
  } catch {
    throw new Error(
      "Ingest this master before publishing; its verified stream manifest is missing.",
    );
  }
  const streamSha = await sha256(manifest.streamPath),
    streamBytes = (await stat(manifest.streamPath)).size;
  if (
    streamSha !== item.streamSha256 ||
    streamBytes !== item.streamBytes ||
    manifest.streamFilename !== item.streamFilename ||
    !item.streamFilename.startsWith(`${slug}.${streamSha.slice(0, 8)}.`)
  )
    throw new Error(
      "Delivered stream differs from its analysed metadata; ingest again.",
    );
  for (const url of [item.peaks, item.score, item.cueSuggestions]) {
    const asset = JSON.parse(await readFile(join(root, "public", url), "utf8"));
    if (asset.sourceSha256 !== streamSha)
      throw new Error(`Stale analysis asset ${basename(url)}`);
  }
  const mime = item.streamFilename.endsWith(".m4a")
    ? "audio/mp4"
    : item.streamFilename.endsWith(".aac")
      ? "audio/aac"
      : "audio/mpeg";
  await upload("wrangler", [
    "r2",
    "object",
    "put",
    `roam-tracks/mixes/${item.streamFilename}`,
    "--file",
    manifest.streamPath,
    "--content-type",
    mime,
    "--cache-control",
    "public, max-age=31536000, immutable",
    "--remote",
  ]);
  const latest = JSON.parse(await readFile(file, "utf8")),
    index = latest.findIndex((m) => m.slug === slug);
  if (latest[index].streamFilename !== item.streamFilename)
    throw new Error(
      "Mix was re-ingested during upload; publication flag was not changed.",
    );
  latest[index].published = true;
  const temp = `${file}.publish-${process.pid}`;
  await writeFile(temp, JSON.stringify(latest, null, 2) + "\n");
  await rename(temp, file);
  return { slug, published: true, streamFilename: item.streamFilename };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const args = process.argv.slice(2).filter((v) => v !== "--");
  if (args.length !== 2)
    throw new Error(
      "Usage: pnpm mix:publish -- <slug> /absolute/path/to/master",
    );
  console.log(JSON.stringify(await publishMix(args[0], args[1]), null, 2));
}
