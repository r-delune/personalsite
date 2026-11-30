// Brian's listening notes: many per track, each stamped with a time and the nearest
// locator. Kept in their own file so storyboard generators never touch them, and saved
// without storyboard revisions, so writing a note never asks for a reload.
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

export const TAGS = ["more", "less", "surprise here", "too busy", "too similar", "love this", "colour", "timing"];
const file = (root, album) => {
  if (!/^[a-z0-9-]+$/.test(album)) throw Object.assign(Error("Invalid album"), { status: 400 });
  return join(root, ".local-tracks/authoring", `listening-notes-${album}.json`);
};

export async function readNotes(root = process.cwd(), album = "vu") {
  try {
    const data = JSON.parse(await readFile(file(root, album), "utf8"));
    return Array.isArray(data.notes) ? data.notes : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function save(root, album, notes) {
  const path = file(root, album);
  await mkdir(join(path, ".."), { recursive: true });
  const temp = `${path}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify({ album, notes }, null, 2) + "\n", { mode: 0o600 });
  await rename(temp, path);
}

const clean = (value, max) => String(value ?? "").replace(/\s+$/g, "").slice(0, max);
const cleanTags = (tags) => (Array.isArray(tags) ? [...new Set(tags.filter((t) => TAGS.includes(t)))] : []);

// One writer at a time, so two quick saves can't lose each other.
let queue = Promise.resolve();
export function changeNotes(input, root = process.cwd()) {
  const run = queue.then(async () => {
    const album = input.album || "vu";
    const notes = await readNotes(root, album);
    const now = new Date().toISOString();
    if (input.op === "add") {
      const t = Number(input.t);
      if (typeof input.trackId !== "string" || !input.trackId || !Number.isFinite(t) || t < 0) throw Object.assign(Error("A note needs a track and a time"), { status: 400 });
      const text = clean(input.text, 2000);
      if (!text.trim() && !cleanTags(input.tags).length) throw Object.assign(Error("Write something or pick a tag"), { status: 400 });
      const note = { id: randomUUID(), trackId: input.trackId, title: clean(input.title, 200), t: Math.round(t * 100) / 100, locator: clean(input.locator, 200), section: Number.isInteger(input.section) ? input.section : null, text, tags: cleanTags(input.tags), createdAt: now, updatedAt: now };
      notes.push(note);
      await save(root, album, notes);
      return { notes, note };
    }
    const index = notes.findIndex((n) => n.id === input.id);
    if (index < 0) throw Object.assign(Error("That note no longer exists"), { status: 404 });
    if (input.op === "update") {
      notes[index] = { ...notes[index], text: clean(input.text ?? notes[index].text, 2000), tags: input.tags ? cleanTags(input.tags) : notes[index].tags, updatedAt: now };
    } else if (input.op === "delete") notes.splice(index, 1);
    else throw Object.assign(Error("Unknown note action"), { status: 400 });
    await save(root, album, notes);
    return { notes };
  });
  queue = run.catch(() => {});
  return run;
}
