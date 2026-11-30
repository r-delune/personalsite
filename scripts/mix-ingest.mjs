// Provides mix ingest tooling.
import { ingestMix, ingestAll } from "./mixes/ingest.mjs";
const args = process.argv.slice(2).filter((v) => v !== "--"),
  dryRun = args.includes("--dry-run"),
  clean = args.filter((v) => v !== "--dry-run");
try {
  if (clean[0] === "--all") {
    if (!clean[1])
      throw new Error(
        "Usage: pnpm mix:ingest-all -- /absolute/folder [--dry-run]",
      );
    const results = await ingestAll(clean[1], { dryRun });
    for (const result of results) console.log(JSON.stringify(result));
    if (results.some((r) => r.status === "failed")) process.exitCode = 1;
  } else {
    if (clean.length !== 2)
      throw new Error(
        "Usage: pnpm mix:ingest -- <slug> /absolute/master [--dry-run]",
      );
    console.log(
      JSON.stringify(await ingestMix(clean[0], clean[1], { dryRun }), null, 2),
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
