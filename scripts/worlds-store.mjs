// Brian's world and reveal choice per Vũ track (plan 53). Its own small file, so choosing a
// world never conflicts with storyboard revisions. Unset tracks use the default spread.
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { validWorld, validReveal } from "../src/components/stage/worlds.ts";

const file = (root, album) => {
  if (!/^[a-z0-9-]+$/.test(album)) throw Object.assign(Error("Invalid album"), { status: 400 });
  return join(root, ".local-tracks/authoring", `worlds-${album}.json`);
};
export async function readWorlds(root = process.cwd(), album = "vu") {
  try {
    const data = JSON.parse(await readFile(file(root, album), "utf8"));
    return data && typeof data.tracks === "object" ? data.tracks : {};
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}
let queue = Promise.resolve();
/** { trackId, world?: World|null, reveal?: Reveal|null }. null clears back to the default. */
export function chooseWorld(input, root = process.cwd()) {
  const run = queue.then(async () => {
    const album = input.album || "vu";
    if (typeof input.trackId !== "string" || !input.trackId) throw Object.assign(Error("Choose a track"), { status: 400 });
    for (const [key, valid] of [["world", validWorld], ["reveal", validReveal]])
      if (input[key] !== undefined && input[key] !== null && !valid(input[key])) throw Object.assign(Error(`Unknown ${key}`), { status: 400 });
    const tracks = await readWorlds(root, album);
    const next = { ...tracks[input.trackId] };
    for (const key of ["world", "reveal"]) {
      if (input[key] === null) delete next[key];
      else if (input[key] !== undefined) next[key] = input[key];
    }
    if (Object.keys(next).length) tracks[input.trackId] = next; else delete tracks[input.trackId];
    const path = file(root, album);
    await mkdir(join(path, ".."), { recursive: true });
    const temp = `${path}.${randomUUID()}.tmp`;
    await writeFile(temp, JSON.stringify({ album, tracks }, null, 2) + "\n", { mode: 0o600 });
    await rename(temp, path);
    return { tracks };
  });
  queue = run.catch(() => {});
  return run;
}
