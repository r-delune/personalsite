// Provides ingest tooling.
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rename,
  rm,
  stat,
} from "node:fs/promises";
import { join, resolve, basename, extname, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  parseTracklist,
  tracklistRows,
  suggestTracklist,
} from "../../src/lib/tracklist.mjs";
import { makeStoryboard, paletteFromArt } from "../build-storyboards.mjs";
import { prepareMixes } from "../prepare-mixes.mjs";
import { resolveMixMood } from "../../src/components/stage/moods.ts";
const exec = promisify(execFile),
  here = fileURLToPath(new URL("../", import.meta.url));
export const RECIPE = "mix-ingest-1";
export async function run(command, args) {
  return (await exec(command, args, { maxBuffer: 16 * 1024 * 1024 })).stdout;
}
export async function sha256(file) {
  const hash = createHash("sha256");
  for await (const data of createReadStream(file)) hash.update(data);
  return hash.digest("hex");
}
export function derivativePolicy(info, appleAAC) {
  if (info.codec === "aac")
    return {
      mode: "passthrough",
      extension: info.extension === ".aac" ? "aac" : "m4a",
      encoder: null,
    };
  if (info.codec === "mp3") {
    if (info.bitrate < 256000 || !info.cbr)
      throw new Error(
        "MP3 must be at least 256 kbps CBR; lossy sources are never transcoded.",
      );
    return { mode: "passthrough", extension: "mp3", encoder: null };
  }
  if (!/^(pcm_|flac$|alac$)/.test(info.codec))
    throw new Error(
      `Unsupported source codec ${info.codec}; provide lossless audio, AAC or a high-bitrate CBR MP3.`,
    );
  return {
    mode: "encode",
    extension: appleAAC ? "m4a" : "mp3",
    encoder: appleAAC ? "aac_at" : "libmp3lame",
  };
}
export function requireMatchingSource(info, item) {
  if (info.sha !== item.sourceSha256 || info.bytes !== item.sourceBytes)
    throw new Error(
      "Source differs from the analysed master; ingest and review it before publishing.",
    );
}
const exists = async (path) => {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
};
async function sourceInfo(file) {
  const info = JSON.parse(
    await run("ffprobe", [
      "-v",
      "error",
      "-show_format",
      "-show_streams",
      "-of",
      "json",
      file,
    ]),
  );
  const audio = info.streams.find((s) => s.codec_type === "audio");
  if (!audio) throw new Error("Source has no audio stream");
  const result = {
    sha: await sha256(file),
    bytes: (await stat(file)).size,
    codec: audio.codec_name,
    bitrate: Number(audio.bit_rate || info.format.bit_rate),
    duration: Number(info.format.duration),
    extension: extname(file).toLowerCase(),
    cbr: true,
  };
  if (!Number.isFinite(result.duration) || result.duration <= 0)
    throw new Error("Invalid source duration");
  if (result.codec === "mp3") {
    const packets = JSON.parse(
      await run("ffprobe", [
        "-v",
        "error",
        "-select_streams",
        "a:0",
        "-read_intervals",
        "%+#200",
        "-show_packets",
        "-show_entries",
        "packet=size",
        "-of",
        "json",
        file,
      ]),
    )
      .packets.slice(2)
      .map((p) => Number(p.size));
    result.cbr =
      packets.length > 2 && Math.max(...packets) - Math.min(...packets) <= 1;
  }
  return result;
}
const python = process.env.MIX_PYTHON || "python3";
async function inspect(file) {
  return JSON.parse(
    await run(python, [join(here, "mixes/inspect_audio.py"), file]),
  );
}
async function encode(file, policy, directory) {
  if (policy.mode === "passthrough") return { file, gainDb: 0 };
  const output = join(directory, `stream.${policy.extension}`);
  for (const gainDb of [0, -1, -1.5, -2, -2.5, -3]) {
    const codec =
      policy.encoder === "aac_at"
        ? ["-c:a", "aac_at", "-b:a", "256k", "-movflags", "+faststart"]
        : ["-c:a", "libmp3lame", "-b:a", "320k"];
    await run("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-i",
      file,
      "-vn",
      ...(gainDb ? ["-af", `volume=${gainDb}dB`] : []),
      ...codec,
      output,
    ]);
    if ((await inspect(output)).overs === 0) return { file: output, gainDb };
  }
  throw new Error(
    "Encoded audio still has decoded overs after -3 dB fixed trim. No metadata was changed.",
  );
}
async function loudness(file) {
  const { stderr } = await exec(
    "ffmpeg",
    [
      "-hide_banner",
      "-nostats",
      "-i",
      file,
      "-af",
      "ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { maxBuffer: 16 * 1024 * 1024 },
  );
  const values = [...stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)],
    peaks = [...stderr.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)];
  if (!values.length || !peaks.length)
    throw new Error("Could not measure LUFS/true peak");
  return { lufs: Number(values.at(-1)[1]), truePeak: Number(peaks.at(-1)[1]) };
}
async function analyse(file, slug, directory, count) {
  return JSON.parse(
    await run(python, [
      join(here, "analyze-mix.py"),
      file,
      "--slug",
      slug,
      "--output",
      directory,
      ...(count ? ["--track-count", String(count)] : []),
    ]),
  );
}
/** Roll back all staged JSON/text writes if any commit fails; audio is external. */
export async function commitFiles(files) {
  const backups = [];
  try {
    for (const [file, contents] of files) {
      await mkdir(resolve(file, ".."), { recursive: true });
      backups.push([file, (await exists(file)) ? await readFile(file) : null]);
      const temporary = `${file}.tmp-${process.pid}`;
      await writeFile(temporary, contents);
      await rename(temporary, file);
    }
  } catch (error) {
    for (const [file, data] of backups.reverse())
      if (data === null) await rm(file, { force: true });
      else await writeFile(file, data);
    throw error;
  }
}
export async function ingestMix(
  slug,
  source,
  {
    root = process.cwd(),
    dryRun = false,
    services = {},
    cacheDirectory = join(tmpdir(), "personalsite-mix-cache"),
  } = {},
) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    throw new Error("Invalid mix slug");
  if (!isAbsolute(source)) throw new Error("Master path must be absolute");
  source = resolve(source);
  const content = join(root, "src/content/mixes.json"),
    items = JSON.parse(await readFile(content, "utf8"));
  const item = items.find((m) => m.slug === slug);
  if (!item) throw new Error(`Unknown mix ${slug}`);
  const deps = {
    sourceInfo,
    inspect,
    encode,
    loudness,
    analyse,
    paletteFromArt,
    makeStoryboard,
    ...services,
  };
  const info = await deps.sourceInfo(source);
  const manifestFile = join(root, ".mix-ingest", `${slug}.json`);
  if (
    item.sourceSha256 === info.sha &&
    item.sourceBytes === info.bytes &&
    item.ingestRecipe === RECIPE &&
    item.streamFilename &&
    (await exists(manifestFile))
  ) {
    const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
    if (
      (await exists(manifest.streamPath)) &&
      (await Promise.all(
        [item.peaks, item.score, item.cueSuggestions].map((url) =>
          url ? exists(join(root, "public", url)) : false,
        ),
      ).then((v) => v.every(Boolean)))
    )
      return {
        slug,
        status: "skipped",
        reason: "Unchanged source and complete recipe outputs",
      };
  }
  const encoders =
    services.appleAAC === undefined
      ? await run("ffmpeg", ["-hide_banner", "-encoders"])
      : "";
  const policy = derivativePolicy(
    info,
    services.appleAAC ?? encoders.includes("aac_at"),
  );
  if (dryRun)
    return {
      slug,
      status: "dry-run",
      sourceSha256: info.sha,
      sourceBytes: info.bytes,
      probeDuration: info.duration,
      policy,
      fullDecode: "pending",
      publishes: false,
    };
  const decoded = await deps.inspect(source);
  if (Math.abs(decoded.decodedDuration - info.duration) > 0.5)
    throw new Error(
      "Source probe/full-decode duration mismatch. No metadata was changed.",
    );
  await mkdir(cacheDirectory, { recursive: true });
  const working = await mkdtemp(join(cacheDirectory, `${slug}-`));
  let succeeded = false;
  try {
    const stream = await deps.encode(source, policy, working),
      streamSha = await sha256(stream.file),
      streamBytes = (await stat(stream.file)).size;
    const tracklistPath =
        item.tracklistFile || `inputs/mixes/${slug}/tracklist.txt`,
      tracklistFile = join(root, tracklistPath);
    const original = (await exists(tracklistFile))
      ? await readFile(tracklistFile, "utf8")
      : "";
    const rows = tracklistRows(original),
      count = rows.some((r) => r.named) ? rows.length : undefined;
    const analysis = await deps.analyse(stream.file, slug, working, count);
    if (analysis.sourceSha256 !== streamSha)
      throw new Error("Analysis is not tied to the delivered stream");
    const measured = await deps.loudness(stream.file);
    const template =
      original ||
      [
        "# Detected suggestions only. Supply artist/title and remove ~ to confirm.",
        ...Array.from(
          { length: analysis.suggestions.length + 1 },
          () => "TODO TODO - TODO",
        ),
      ].join("\n") + "\n";
    const proposed = suggestTracklist(template, analysis.suggestions);
    const parsed = parseTracklist(proposed, analysis.duration);
    const streamFilename = `${slug}.${streamSha.slice(0, 8)}.${policy.extension}`;
    const update = {
      duration: analysis.duration,
      filename: streamFilename,
      streamFilename,
      peaks: analysis.peaks,
      score: analysis.score,
      cueSuggestions: analysis.cueSuggestions,
      sourceSha256: info.sha,
      sourceBytes: info.bytes,
      streamSha256: streamSha,
      streamBytes,
      ingestRecipe: RECIPE,
      published:
        item.streamFilename === streamFilename && item.published !== false,
      tracklistFile: tracklistPath,
      lufs: measured.lufs,
      truePeak: measured.truePeak,
      gainDb: stream.gainDb,
    };
    const boardItem = {
      ...item,
      ...update,
      tracklist: parsed.chapters,
      suggestedCues: analysis.suggestions,
      mood: resolveMixMood(item),
    };
    const score = JSON.parse(
      await readFile(join(working, basename(analysis.score)), "utf8"),
    );
    const key = item.id.replace(/[^a-zA-Z0-9_-]/g, "-");
    const optional = async (kind) => {
      const file = join(root, `public/data/${kind}/${key}.json`);
      return (await exists(file))
        ? JSON.parse(await readFile(file, "utf8"))
        : null;
    };
    const board =
      JSON.stringify(
        deps.makeStoryboard(
          boardItem,
          score,
          await deps.paletteFromArt(join(root, "public", item.cover)),
          { cues: await optional("cues"), layers: await optional("layers") },
        ),
      ) + "\n";
    if (Buffer.byteLength(board) >= 6144)
      throw new Error("Storyboard exceeds 6 KiB; no metadata was changed.");
    const writes = [];
    for (const url of [analysis.peaks, analysis.score, analysis.cueSuggestions])
      writes.push([
        join(root, "public", url),
        await readFile(join(working, basename(url))),
      ]);
    writes.push(
      [
        join(
          root,
          `public/data/storyboards/${item.id.replace(/[^a-zA-Z0-9_-]/g, "-")}.json`,
        ),
        board,
      ],
      [tracklistFile, proposed],
    );
    const manifest = {
      version: 1,
      recipe: RECIPE,
      slug,
      source,
      sourceSha256: info.sha,
      sourceBytes: info.bytes,
      streamPath: stream.file,
      streamSha256: streamSha,
      streamBytes,
      streamFilename,
    };
    writes.push([manifestFile, JSON.stringify(manifest, null, 2) + "\n"]);
    // Re-read before committing so unrelated metadata edits are retained.
    const latest = JSON.parse(await readFile(content, "utf8")),
      index = latest.findIndex((m) => m.slug === slug);
    latest[index] = { ...latest[index], ...update };
    if (
      (await sha256(source)) !== info.sha ||
      (await stat(source)).size !== info.bytes
    )
      throw new Error("Source changed during ingest; no metadata was changed.");
    const fixture = prepareMixes(root, {
      write: false,
      items: latest,
      tracklists: new Map([[tracklistPath, proposed]]),
    });
    writes.push([
      join(root, "src/fixtures/mixes.json"),
      JSON.stringify(fixture, null, 2) + "\n",
    ]);
    writes.push([content, JSON.stringify(latest, null, 2) + "\n"]);
    await commitFiles(writes);
    succeeded = true;
    return {
      slug,
      status: "done",
      policy,
      manifest: manifestFile,
      chapters: parsed.chapters.length,
      suggestions: analysis.suggestions.length,
      publishes: false,
    };
  } finally {
    if (!succeeded) await rm(working, { recursive: true, force: true });
  }
}
export async function ingestAll(folder, options = {}) {
  const root = options.root || process.cwd(),
    map = JSON.parse(
      await readFile(join(root, "inputs/mixes/sources.json"), "utf8"),
    );
  const results = [];
  for (const [slug, path] of Object.entries(map)) {
    if (typeof path !== "string" || !isAbsolute(path)) {
      results.push({
        slug,
        status: "skipped",
        reason: "Add an absolute master path to inputs/mixes/sources.json",
      });
      continue;
    }
    // Folder is a guard, never a fuzzy filename matcher.
    const relative = (await import("node:path")).relative(
      resolve(folder),
      resolve(path),
    );
    if (relative.startsWith("..") || isAbsolute(relative)) {
      results.push({
        slug,
        status: "failed",
        reason: "Mapped source is outside the supplied folder",
      });
      continue;
    }
    try {
      results.push(await ingestMix(slug, path, options));
    } catch (error) {
      results.push({ slug, status: "failed", reason: error.message });
    }
  }
  return results;
}
