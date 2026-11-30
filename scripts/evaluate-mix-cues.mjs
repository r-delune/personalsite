// Evaluates mix cues.
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { run } from "./mixes/ingest.mjs";
import { tracklistRows } from "../src/lib/tracklist.mjs";
const folder = process.argv[2] || "artifacts/mix-cues";
await mkdir(folder, { recursive: true });
const map = JSON.parse(await readFile("inputs/mixes/sources.json", "utf8")),
  results = [];
for (const slug of [
  "autnote-6",
  "bank-holiday-chillout",
  "dream-gathering-african-vibes",
]) {
  const rows = tracklistRows(
    await readFile(`inputs/mixes/${slug}/tracklist.txt`, "utf8"),
  );
  // Even unidentified tunes have authored Mixcloud times: retain them in evaluation.
  const truth = rows
    .filter((r) => r.confirmed)
    .map((r) => r.at)
    .filter((t) => t > 0);
  if (!map[slug]) {
    results.push({
      slug,
      status: "pending-master",
      trackCount: rows.length,
      referenceBoundaries: truth.length,
    });
    continue;
  }
  await stat(map[slug]);
  const output = join(tmpdir(), "personalsite-cue-evaluation", slug);
  await mkdir(output, { recursive: true });
  const data = JSON.parse(
    await run(process.env.MIX_PYTHON || "/usr/local/bin/python3.11", [
      "scripts/analyze-mix.py",
      resolve(map[slug]),
      "--slug",
      slug,
      "--output",
      output,
      "--track-count",
      String(rows.length),
    ]),
  );
  const errors = data.suggestions.map((s, i) => Math.abs(s.at - truth[i]));
  const result = {
    slug,
    status: "measured",
    trackCount: rows.length,
    predicted: data.suggestions,
    expected: truth,
    within10: errors.filter((e) => e <= 10).length / errors.length,
    within30: errors.filter((e) => e <= 30).length / errors.length,
    meanError: errors.reduce((a, b) => a + b, 0) / errors.length,
    errors,
  };
  results.push(result);
}
const measured = results.filter((r) => r.status === "measured");
const report = {
  detector: "mix-cues-1",
  targetWithin30: 0.7,
  complete: measured.length === 3,
  note: "Missing masters are not zero scores. The 70% target is unverified until all three real mixes are measured. Synthetic tests are not a substitute.",
  results,
};
await writeFile(
  join(folder, "evaluation.json"),
  JSON.stringify(report, null, 2) + "\n",
);
for (const r of results)
  console.log(
    r.status === "measured"
      ? `${r.slug}: ±10s ${(r.within10 * 100).toFixed(1)}%, ±30s ${(r.within30 * 100).toFixed(1)}%, mean ${r.meanError.toFixed(1)}s${r.within30 < 0.7 ? " — BELOW TARGET; inspect per-cue errors" : ""}`
      : `${r.slug}: pending master (${r.referenceBoundaries} authored boundaries)`,
  );
