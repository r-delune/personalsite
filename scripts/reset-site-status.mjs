// One-off: every tune goes to Not published, except the albums named with --keep,
// whose tunes showing now stay Published. Backs up both files first and records the
// change in the album history, so "Undo last album change" on the desk reverses the
// album side. Restore the worksheet side with --restore.
//
//   node scripts/reset-site-status.mjs --keep "Vũ"
//   node scripts/reset-site-status.mjs --restore
import { readFileSync, writeFileSync, copyFileSync, appendFileSync, existsSync } from "node:fs";
import { projectShowcase } from "./showcase.mjs";
import { applyCatalogueEdits, localTrackId, validEdits } from "./catalogue-apply.mjs";

const EDITS = "inputs/catalogue-edits.json";
const LIBRARY = ".local-tracks/studio/library.json";
const HISTORY = ".local-tracks/catalogue-edits-history.jsonl";
const args = process.argv.slice(2);
const library = JSON.parse(readFileSync(LIBRARY, "utf8"));

if (args.includes("--restore")) {
  let n = 0;
  for (const track of library.tracks)
    if ("siteStatusBefore" in track) { track.siteStatus = track.siteStatusBefore; delete track.siteStatusBefore; n++; }
  library.revision = (library.revision || 0) + 1;
  writeFileSync(LIBRARY, JSON.stringify(library, null, 2) + "\n");
  console.log(`Restored the worksheet status of ${n} tunes. Use "Undo last album change" for the album side.`);
  process.exit(0);
}

const keep = [];
for (let i = 0; i < args.length; i++) if (args[i] === "--keep") keep.push(args[++i]);
const edits = JSON.parse(readFileSync(EDITS, "utf8"));
const previous = structuredClone(edits);
const feed = projectShowcase(JSON.parse(readFileSync("src/content/showcase.json", "utf8")));
for (const name of keep) if (!feed.albums.some((a) => a.name === name)) throw new Error(`No album called ${name}`);

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
copyFileSync(EDITS, `.local-tracks/catalogue-edits.before-unpublish-reset-${stamp}.json`);
copyFileSync(LIBRARY, `.local-tracks/studio/library.before-unpublish-reset-${stamp}.json`);

// Ids showing on the kept albums right now (local recordings included).
const applied = applyCatalogueEdits(feed, edits, { dev: true });
const keptIds = new Set(applied.albums.filter((a) => keep.includes(a.name)).flatMap((a) => a.tracks.map((t) => t.id)));

const idsOf = (track) => [
  ...(track.id.startsWith("site:") ? [Number(track.id.slice(5))] : []),
  ...(track.versions || []).map((v) => v.localId?.slice(6)).filter(Boolean).map(localTrackId),
];
let published = 0, off = 0;
for (const track of library.tracks) {
  if (!("siteStatusBefore" in track)) track.siteStatusBefore = track.siteStatus || "";
  const on = idsOf(track).some((id) => keptIds.has(id));
  track.siteStatus = on ? "site" : "";
  if (on) { published++; for (const id of idsOf(track)) keptIds.add(id); } else off++;
}

edits.siteDefault = "off";
edits.published = [...keptIds];
edits.nameOnly = [];
for (const value of Object.values(edits.albums)) delete value.held;
for (const [name, value] of Object.entries(edits.albums)) if (!Object.keys(value).length) delete edits.albums[name];
if (!validEdits(edits)) throw new Error("Reset produced invalid edits");

writeFileSync(EDITS, JSON.stringify(edits, null, 2) + "\n");
library.revision = (library.revision || 0) + 1;
writeFileSync(LIBRARY, JSON.stringify(library, null, 2) + "\n");
if (existsSync(".local-tracks")) appendFileSync(HISTORY, JSON.stringify({ at: new Date().toISOString(), action: "reset-site-status", previous }) + "\n", { mode: 0o600 });
console.log(`${published} tunes stay Published (${keep.join(", ") || "none"}), ${off} set to Not published. Backups saved in .local-tracks.`);
