// Album management for the live catalogue.
//
// Roam Studio's snapshot (src/content/showcase.json) stays the source of the
// albums and their published tracks. inputs/catalogue-edits.json layers
// your choices on top: the order albums appear in, each album's running order,
// tracks taken off an album and archived albums. It contains only names and
// public track ids, so it is safe in the public repository. /albums (dev only)
// edits it and publishes it with the same one-click deploy as writing.
import { readFileSync, writeFileSync, renameSync, mkdirSync, appendFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { dirname, basename } from "node:path";
import { family } from "./studio-library.mjs";
import { execFileSync } from "node:child_process";

import { applyCatalogueEdits, validEdits, emptyEdits, localTrackId, siteState, DESCRIPTION_MAX, albumExperience } from "./catalogue-apply.mjs";
export { applyCatalogueEdits, validEdits, emptyEdits };
export const EDITS_PATH = "inputs/catalogue-edits.json";
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const HISTORY_PATH = ".local-tracks/catalogue-edits-history.jsonl";
const LIVE_PATH = ".local-tracks/catalogue-edits-live.json";
export function readEdits(root = process.cwd()) {
  const path = join(root, EDITS_PATH);
  if (!existsSync(path)) return emptyEdits();
  const edits = JSON.parse(readFileSync(path, "utf8"));
  if (!validEdits(edits)) throw new Error(`${EDITS_PATH} is not valid`);
  return edits;
}
// The edits as last published. /music in development shows these, so it
// matches the live site until you press Publish on /albums.
export function readLiveEdits(root = process.cwd()) {
  try {
    const { edits } = JSON.parse(readFileSync(join(root, LIVE_PATH), "utf8"));
    return validEdits(edits) ? edits : emptyEdits();
  } catch {
    return emptyEdits();
  }
}
export const editsRevision = (edits) => createHash("sha256").update(JSON.stringify(edits)).digest("hex").slice(0, 16);

// Album editor used by the /albums page. `localIndex` lists the recordings in
// your local tracks folder (LOCAL_TRACKS_DIR) as { tracks, files }.
export function catalogueEditor(root = process.cwd(), { localIndex = async () => ({ tracks: [], files: new Map() }) } = {}) {
  const showcase = () => JSON.parse(readFileSync(join(root, "src/content/showcase.json"), "utf8"));
  const history = join(root, HISTORY_PATH);
  function write(next) {
    const path = join(root, EDITS_PATH);
    mkdirSync(join(root, "inputs"), { recursive: true });
    const temp = `${path}.${randomUUID()}.tmp`;
    writeFileSync(temp, JSON.stringify(next, null, 2) + "\n");
    renameSync(temp, path);
  }
  function save(next, previous, action) {
    if (!validEdits(next)) fail(422, "That change could not be saved.");
    mkdirSync(join(root, ".local-tracks"), { recursive: true });
    appendFileSync(history, JSON.stringify({ at: new Date().toISOString(), action, previous }) + "\n", { mode: 0o600 });
    write(next);
  }
  const live = () => {
    try {
      return JSON.parse(readFileSync(join(root, LIVE_PATH), "utf8")).edits;
    } catch {
      return emptyEdits();
    }
  };
  // Ableton sets linked to a tune in your studio library (/worksheet).
  const library = () => {
    try {
      return JSON.parse(readFileSync(join(root, ".local-tracks/studio/library.json"), "utf8"));
    } catch {
      return { tracks: [] };
    }
  };
  const tuneFor = (lib, { id, localId }) =>
    localId
      ? lib.tracks.find((tune) => (tune.versions || []).some((version) => version.localId === `local:${localId}`))
      : lib.tracks.find((tune) => tune.id === `site:${id}`);
  const hasProject = (tune) => !!(tune && (tune.project?.path || (tune.projectCandidates || []).length));
  // When did you last open this file? Spotlight knows on a Mac; otherwise use
  // the last time it was saved.
  const lastUsed = (path) => {
    try {
      const raw = execFileSync("mdls", ["-raw", "-name", "kMDItemLastUsedDate", path], { encoding: "utf8", timeout: 3000 }).trim();
      const date = Date.parse(raw.replace(/ ([+-]\d{4})$/, "$1").replace(" ", "T"));
      if (Number.isFinite(date)) return date;
    } catch {}
    return null;
  };
  // Every version of the set: the linked one, the suggested matches and the
  // other .als files saved in the same Ableton project folder.
  function projectsFor(ref) {
    const tune = tuneFor(library(), ref);
    if (!hasProject(tune)) return [];
    const paths = new Set([tune.project?.path, ...(tune.projectCandidates || []).map((candidate) => candidate.path)].filter(Boolean));
    for (const path of [...paths]) {
      try {
        for (const name of readdirSync(dirname(path)))
          if (name.toLowerCase().endsWith(".als")) paths.add(join(dirname(path), name));
      } catch {}
    }
    return [...paths]
      .filter((path) => path.toLowerCase().endsWith(".als") && !/\/Backup\//i.test(path))
      .map((path) => {
        try {
          const info = statSync(path);
          if (!info.isFile()) return null;
          const used = lastUsed(path);
          return { path, name: basename(path, ".als"), folder: basename(dirname(path)), opened: used, saved: info.mtimeMs, linked: path === tune.project?.path };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => Math.max(b.opened || 0, b.saved) - Math.max(a.opened || 0, a.saved));
  }
  function openProject(ref, path) {
    const projects = projectsFor(ref);
    if (!projects.length) fail(404, "No Ableton set is linked to this tune yet. Link one on /worksheet.");
    const chosen = path ? projects.find((project) => project.path === path) : projects[0];
    if (!chosen) fail(404, "That set is not one of this tune's versions.");
    execFileSync("open", [chosen.path], { timeout: 10000 });
    return { opened: chosen, projects };
  }
  // Recordings from the local folder only (not the mix archive).
  const localRecordings = async () =>
    (await localIndex()).tracks.filter((track) => track.id.startsWith("local:") && /^[a-f0-9]{24}$/.test(track.id.slice(6)));
  const visibleIds = (feed, edits, name) => {
    // Apply to the whole feed so tracks added from other albums resolve, and
    // read this album even when it is archived.
    const albums = { ...edits.albums, [name]: { ...(edits.albums[name] || {}), archived: false } };
    const applied = applyCatalogueEdits(feed, { ...edits, albumOrder: [], albums }, { dev: true }).albums.find((x) => x.name === name);
    return applied ? applied.tracks.map((track) => track.id) : [];
  };
  // Every track on an album in its running order, whether or not it shows on
  // the site: the album's own tracks plus tracks added to it.
  const allIds = (feed, edits, name) => {
    const album = feed.albums.find((x) => x.name === name);
    if (!album) return [];
    const edit = edits.albums[name] || {};
    const ids = [...new Set([...album.tracks.map((t) => t.id), ...(edit.added || []).map((a) => a.id)])];
    const order = new Map((edit.trackOrder || []).map((id, index) => [id, index]));
    return ids.map((id, index) => ({ id, index })).sort((a, b) => (order.get(a.id) ?? 1e6 + a.index) - (order.get(b.id) ?? 1e6 + b.index)).map((x) => x.id);
  };
  // Favourites are private: kept with your studio notes, never published.
  const favouritesPath = join(root, ".local-tracks/studio/favourites.json");
  const favourites = () => {
    try {
      const value = JSON.parse(readFileSync(favouritesPath, "utf8"));
      return { tracks: new Set(value.tracks || []), recordings: new Set(value.recordings || []) };
    } catch {
      return { tracks: new Set(), recordings: new Set() };
    }
  };
  function favourite(input) {
    const value = favourites();
    if (typeof input.localId === "string" && /^[a-f0-9]{24}$/.test(input.localId)) value.recordings[input.on ? "add" : "delete"](input.localId);
    else if (Number.isInteger(input.id)) value.tracks[input.on ? "add" : "delete"](input.id);
    else fail(422, "Choose a track.");
    mkdirSync(dirname(favouritesPath), { recursive: true });
    writeFileSync(favouritesPath, JSON.stringify({ tracks: [...value.tracks], recordings: [...value.recordings] }, null, 2) + "\n", { mode: 0o600 });
    return state();
  }
  // A newer recording of the same tune in the same folder (reflecto5 → reflecto6).
  function newerVersions(recordings, files) {
    const saved = (localId) => {
      try { return statSync(files.get(localId).path).mtimeMs; } catch { return 0; }
    };
    return (localId, title) => {
      const mine = recordings.find((track) => track.id === `local:${localId}`);
      // Same tune, any version number: reflecto5_dn → reflecto, reflecto6 → reflecto.
      const tune = (name) => family(name).replace(/\d+$/, "");
      const key = tune(title);
      if (!key) return null;
      const since = saved(localId);
      const candidates = recordings
        .filter((track) => track.id !== `local:${localId}` && tune(track.title) === key)
        .map((track) => ({ localId: track.id.slice(6), title: track.title, saved: saved(track.id.slice(6)) }))
        .filter((track) => track.saved > since + 1000)
        .sort((a, b) => b.saved - a.saved);
      return candidates[0] || null;
    };
  }
  async function state() {
    const feed = showcase();
    const edits = readEdits(root);
    const liveEdits = live();
    const names = feed.albums.map((album) => album.name);
    const position = new Map(edits.albumOrder.map((name, index) => [name, index]));
    const byYear = [...names].sort((a, b) => {
      const ya = feed.albums.find((x) => x.name === a).release_date || "";
      const yb = feed.albums.find((x) => x.name === b).release_date || "";
      return yb.localeCompare(ya);
    });
    const ordered = [...byYear].sort((a, b) => (position.get(a) ?? 1e6) - (position.get(b) ?? 1e6));
    const view = (name, source) => ({
      tracks: visibleIds(feed, source, name),
      archived: !!source.albums[name]?.archived,
      description: source.albums[name]?.description || "",
      experience: albumExperience(name, source),
    });
    const published = new Map(feed.albums.flatMap((album) => album.tracks.map((track) => [track.id, { ...track, album: album.name }])));
    const addedById = new Map(Object.values(edits.albums).flatMap((album) => (album.added || []).map((entry) => [entry.id, entry])));
    const lib = library();
    const fav = favourites();
    let recordings = [], files = new Map(), localError = "";
    try {
      const index = await localIndex();
      recordings = index.tracks.filter((track) => track.id.startsWith("local:") && /^[a-f0-9]{24}$/.test(track.id.slice(6)));
      files = index.files;
    } catch {
      localError = "Your local tracks folder could not be read. Check LOCAL_TRACKS_DIR in .env.local.";
    }
    const newer = newerVersions(recordings, files);
    const recordingById = new Map(recordings.map((track) => [track.id.slice(6), track]));
    const describe = (id) => {
      const entry = addedById.get(id);
      if (entry?.local) {
        const current = recordingById.get(entry.local.localId);
        return {
          id, localId: entry.local.localId, title: entry.local.title,
          // A file re-exported under the same name plays as it is now.
          duration: !entry.local.src && current ? current.duration : entry.local.duration,
          local: true, pending: !entry.local.src, missing: !entry.local.src && !current,
          src: entry.local.src || `/__local-tracks/audio/${entry.local.localId}`,
          project: hasProject(tuneFor(lib, { localId: entry.local.localId })),
          favourite: fav.recordings.has(entry.local.localId),
          newer: newer(entry.local.localId, entry.local.title),
        };
      }
      const track = published.get(id);
      return { id, title: track?.title || String(id), duration: track?.duration_seconds || 0, local: false, pending: false, src: track?.r2_url || "", project: hasProject(tuneFor(lib, { id })), favourite: fav.tracks.has(id) };
    };
    const albums = ordered.map((name) => {
      const album = feed.albums.find((x) => x.name === name);
      const now = view(name, edits), before = view(name, liveEdits);
      const hidden = new Set(edits.albums[name]?.hidden || []);
      const own = new Set(album.tracks.map((track) => track.id));
      return {
        name,
        year: album.release_date || "",
        artwork: `/artwork/optimized/${slug(name)}.webp`,
        href: `/music/${slug(name)}`,
        description: now.description,
        experience: now.experience,
        archived: now.archived,
        // On the site = not archived and at least one track showing (an album with none drops off).
        onSite: !now.archived && now.tracks.length > 0,
        liveOnSite: !before.archived && before.tracks.length > 0,
        changed: JSON.stringify(now) !== JSON.stringify(before),
        // Every track in running order. hidden: true = not showing on the site
        // (taken off the album, or the tune is not published).
        tracks: (() => {
          const showing = new Set(now.tracks);
          return allIds(feed, edits, name)
            .filter((id) => showing.has(id) || hidden.has(id) || own.has(id) || addedById.has(id))
            .map((id) => ({ ...describe(id), hidden: !showing.has(id), removed: hidden.has(id), added: !own.has(id) }));
        })(),
      };
    });
    // The pool: published tracks that are on no album right now, and local
    // recordings that are not on any album yet.
    const onSite = new Set(albums.filter((album) => !album.archived).flatMap((album) => album.tracks.filter((t) => !t.hidden).map((t) => t.id)));
    const removed = [...published.values()]
      .filter((track) => !onSite.has(track.id))
      .map((track) => ({ id: track.id, title: track.title, duration: track.duration_seconds, src: track.r2_url, from: track.album, project: hasProject(tuneFor(lib, { id: track.id })), favourite: fav.tracks.has(track.id) }));
    const addedLocal = new Set([...addedById.values()].filter((entry) => entry.local).map((entry) => entry.local.localId));
    const local = recordings
      .filter((track) => !addedLocal.has(track.id.slice(6)))
      .map((track) => ({ localId: track.id.slice(6), title: track.title, group: track.group, duration: track.duration, src: track.src, project: hasProject(tuneFor(lib, { localId: track.id.slice(6) })), favourite: fav.recordings.has(track.id.slice(6)) }));
    // Where each track shows now (draft) and on the live site, for the worksheet.
    const site = {};
    const keyFor = (id, source) => {
      const local = Object.values(source.albums).flatMap((value) => value.added || []).find((entry) => entry.id === id && entry.local);
      return local ? `local:${local.local.localId}` : `id:${id}`;
    };
    for (const [field, source] of [["draft", edits], ["live", liveEdits]])
      for (const name of names) {
        const v = view(name, source);
        if (v.archived) continue;
        for (const id of v.tracks) ((site[keyFor(id, source)] ||= { draft: [], live: [] })[field]).push(name);
      }
    return {
      revision: editsRevision(edits),
      site,
      customOrder: edits.albumOrder.length > 0,
      orderChanged: JSON.stringify(edits.albumOrder) !== JSON.stringify(liveEdits.albumOrder),
      canUndo: existsSync(history) && readFileSync(history, "utf8").trim().length > 0,
      pendingUploads: [...addedById.values()].filter((entry) => entry.local && !entry.local.src).length,
      albums,
      pool: { removed, local, localError },
    };
  }
  async function change(input) {
    const edits = readEdits(root);
    if (input.revision !== editsRevision(edits)) fail(409, "The albums changed in another window. Reload to see the latest.");
    const feed = showcase();
    const previous = structuredClone(edits);
    const album = (name) => {
      const found = feed.albums.find((x) => x.name === name);
      if (!found) fail(404, "Unknown album.");
      return found;
    };
    const entry = (name) => (edits.albums[name] ||= {});
    const tidy = (name) => {
      const value = edits.albums[name];
      if (!value) return;
      if (value.trackOrder && JSON.stringify(value.trackOrder) === JSON.stringify(album(name).tracks.map((t) => t.id))) delete value.trackOrder;
      if (value.hidden && !value.hidden.length) delete value.hidden;
      if (value.added && !value.added.length) delete value.added;
      if (value.held && !value.held.length) delete value.held;
      if (!value.archived) delete value.archived;
      if (!value.description) delete value.description;
      if (!Object.keys(value).length) delete edits.albums[name];
    };
    let action = input.action;
    if (input.action === "order-albums") {
      const names = feed.albums.map((x) => x.name);
      if (!Array.isArray(input.names) || input.names.length !== names.length || names.some((name) => !input.names.includes(name)))
        fail(422, "Album order must include every album once.");
      edits.albumOrder = [...input.names];
    } else if (input.action === "order-by-year") {
      edits.albumOrder = [];
    } else if (input.action === "order-tracks") {
      album(input.album);
      // Accept the full running order (every track, on the site or not), or
      // just the tracks showing on the site (older pages).
      const every = allIds(feed, edits, input.album);
      const visible = visibleIds(feed, edits, input.album);
      const same = (list) => Array.isArray(input.ids) && input.ids.length === list.length && list.every((id) => input.ids.includes(id));
      if (same(every)) entry(input.album).trackOrder = [...input.ids];
      else if (same(visible)) entry(input.album).trackOrder = [...input.ids, ...every.filter((id) => !visible.includes(id))];
      else fail(422, "Track order must include every track on the album once.");
      action = `order-tracks:${input.album}`;
    } else if (input.action === "remove-track" || input.action === "hide-track") {
      // Removing puts the track back in the pool; nothing is deleted.
      const own = album(input.album).tracks.map((t) => t.id);
      const value = entry(input.album);
      if ((value.added || []).some((added) => added.id === input.id)) {
        value.added = value.added.filter((added) => added.id !== input.id);
        if (value.trackOrder) value.trackOrder = value.trackOrder.filter((id) => id !== input.id);
      } else if (own.includes(input.id)) {
        value.hidden = own.filter((id) => id === input.id || (value.hidden || []).includes(id));
      } else fail(404, "Unknown track.");
      if (!visibleIds(feed, edits, input.album).length) fail(422, "An album needs at least one track. Archive the album instead.");
      action = `remove-track:${input.album}`;
    } else if (input.action === "show-track" || input.action === "add-track") {
      // A published track: put back on its own album, or added from the pool.
      if (!Number.isInteger(input.id)) fail(422, "Choose a track.");
      const own = album(input.album).tracks.map((t) => t.id);
      const value = entry(input.album);
      if (own.includes(input.id)) value.hidden = (value.hidden || []).filter((id) => id !== input.id);
      else {
        if (!feed.albums.some((x) => x.tracks.some((t) => t.id === input.id))) fail(404, "Unknown track.");
        if (!(value.added || []).some((added) => added.id === input.id)) value.added = [...(value.added || []), { id: input.id }];
      }
      action = `add-track:${input.album}`;
    } else if (input.action === "add-local") {
      album(input.album);
      const recording = (await localRecordings()).find((track) => track.id === `local:${input.localId}`);
      if (!recording) fail(404, "That recording is no longer in your local folder.");
      if (!(recording.duration > 0)) fail(422, "That recording's length could not be read.");
      const value = entry(input.album);
      const id = localTrackId(input.localId);
      if (!(value.added || []).some((added) => added.id === id))
        value.added = [...(value.added || []), { id, local: { localId: input.localId, title: recording.title, duration: recording.duration, src: null } }];
      action = `add-local:${input.album}`;
    } else if (input.action === "replace-local") {
      // Swap a local recording on an album for a newer one, in the same place.
      album(input.album);
      const value = entry(input.album);
      const old = (value.added || []).find((added) => added.id === input.id && added.local);
      if (!old) fail(404, "That recording is not on this album.");
      const recording = (await localRecordings()).find((track) => track.id === `local:${input.localId}`);
      if (!recording || !(recording.duration > 0)) fail(404, "That recording is no longer in your local folder.");
      const id = localTrackId(input.localId);
      Object.assign(old, { id, local: { localId: input.localId, title: recording.title, duration: recording.duration, src: null } });
      if (value.trackOrder) value.trackOrder = value.trackOrder.map((x) => (x === input.id ? id : x));
      // The newer render keeps the tune's site state.
      for (const key of ["published", "nameOnly"])
        if (edits[key]?.includes(input.id) && !edits[key].includes(id)) edits[key].push(id);
      action = `replace-local:${input.album}`;
    } else if (input.action === "rename-local") {
      const title = String(input.title || "").trim();
      if (!title || title.length > 200) fail(422, "Give the track a title.");
      const found = Object.values(edits.albums).flatMap((value) => value.added || []).filter((added) => added.id === input.id && added.local);
      if (!found.length) fail(404, "Only local recordings can be renamed here; published titles come from Roam Studio.");
      for (const added of found) added.local.title = title;
    } else if (input.action === "set-site") {
      // From the worksheet, for one tune: its published id and/or all its local renders.
      // state "published" or "name-only" puts every id on that list (and lifts old holds);
      // "off" takes them off both lists. Tunes start off: the site shows only listed ids.
      // If a tune going on the site shows on no album yet, the chosen local render is added
      // to the albums the worksheet lists. Old callers send on: true / false.
      const hex = /^[a-f0-9]{24}$/;
      const localIds = (Array.isArray(input.localIds) ? input.localIds : []).filter((id) => typeof id === "string" && hex.test(id));
      if (input.id !== undefined && !Number.isInteger(input.id)) fail(422, "Choose a track.");
      const ids = [...(Number.isInteger(input.id) ? [input.id] : []), ...localIds.map(localTrackId)];
      if (!ids.length) fail(422, "Choose a track.");
      const state = input.state ?? (input.on ? "published" : "off");
      if (!["published", "name-only", "off"].includes(state)) fail(422, "Choose published, name only or off.");
      edits.siteDefault = "off";
      edits.published = (edits.published || []).filter((id) => !ids.includes(id));
      edits.nameOnly = (edits.nameOnly || []).filter((id) => !ids.includes(id));
      for (const value of Object.values(edits.albums)) if (value.held) value.held = value.held.filter((id) => !ids.includes(id));
      if (state !== "off") {
        edits[state === "published" ? "published" : "nameOnly"].push(...ids);
        // On an album at all, whatever its state: read the albums as if everything showed.
        const everything = { ...edits, siteDefault: "on", nameOnly: [] };
        const onAnAlbum = feed.albums.some((x) => visibleIds(feed, everything, x.name).some((id) => ids.includes(id)));
        if (!onAnAlbum) {
          const localId = typeof input.addLocalId === "string" && hex.test(input.addLocalId) ? input.addLocalId : "";
          const names = (Array.isArray(input.albums) ? input.albums : []).filter((name) => feed.albums.some((x) => x.name === name));
          if (!localId || !names.length) fail(422, "This tune isn't on an album yet. Add it to one with + Add tunes.");
          const recording = (await localRecordings()).find((track) => track.id === `local:${localId}`);
          if (!recording || !(recording.duration > 0)) fail(404, "That recording is no longer in your local folder.");
          const id = localTrackId(localId);
          for (const name of names) {
            const value = entry(name);
            if (!(value.added || []).some((added) => added.id === id))
              value.added = [...(value.added || []), { id, local: { localId, title: String(input.title || "").trim() || recording.title, duration: recording.duration, src: null } }];
          }
        }
      }
      action = `set-site:${state}`;
    } else if (input.action === "archive" || input.action === "restore") {
      album(input.album);
      entry(input.album).archived = input.action === "archive";
      if (input.action === "archive" && feed.albums.every((x) => x.name === input.album || edits.albums[x.name]?.archived))
        fail(422, "Keep at least one album on the site.");
    } else if (input.action === "experience") {
      album(input.album);
      if (!["audio", "audiovisual", "coming-soon"].includes(input.experience)) fail(422, "Choose audio, audiovisual or coming-soon.");
      entry(input.album).experience = input.experience;
      action = `experience:${input.album}`;
    } else if (input.action === "describe") {
      album(input.album);
      const text = String(input.description ?? "").replace(/\s+/g, " ").trim();
      if (text.length > DESCRIPTION_MAX) fail(422, `Keep the description under ${DESCRIPTION_MAX} characters.`);
      entry(input.album).description = text;
      action = `describe:${input.album}`;
    } else if (input.action === "reset") {
      album(input.album);
      // Reset clears running-order changes. The description stays.
      const description = edits.albums[input.album]?.description;
      const experience = edits.albums[input.album]?.experience;
      delete edits.albums[input.album];
      if (description || experience) edits.albums[input.album] = { ...(description ? { description } : {}), ...(experience ? { experience } : {}) };
    } else fail(400, "Unknown change.");
    for (const name of Object.keys(edits.albums)) tidy(name);
    save(edits, previous, action);
    return state();
  }
  async function undo(input) {
    const edits = readEdits(root);
    if (input.revision !== editsRevision(edits)) fail(409, "The albums changed in another window. Reload to see the latest.");
    const lines = existsSync(history) ? readFileSync(history, "utf8").trim().split("\n").filter(Boolean) : [];
    if (!lines.length) fail(409, "Nothing to undo.");
    const last = JSON.parse(lines.pop());
    // Keep upload addresses already earned, even when undoing past them.
    const uploaded = new Map(Object.values(edits.albums).flatMap((value) => (value.added || []).filter((a) => a.local?.src).map((a) => [a.id, a.local.src])));
    for (const value of Object.values(last.previous.albums))
      for (const added of value.added || []) if (added.local && !added.local.src && uploaded.has(added.id)) added.local.src = uploaded.get(added.id);
    write(last.previous);
    writeFileSync(history, lines.length ? lines.join("\n") + "\n" : "", { mode: 0o600 });
    return state();
  }
  // Uploads local recordings added to albums to the audio host before a build.
  async function uploadPending({ run, step }) {
    const current = readEdits(root);
    // Name-only and unpublished recordings are never uploaded.
    const pending = Object.values(current.albums).flatMap((value) => value.added || []).filter((added) => added.local && !added.local.src && siteState(current, added.id) === "published");
    if (!pending.length) return;
    const { files } = await localIndex();
    const folder = join(root, ".cache/site-publish/uploads");
    mkdirSync(folder, { recursive: true });
    const done = new Map();
    let count = 0;
    for (const added of pending) {
      if (done.has(added.local.localId)) continue;
      step(`Uploading new recordings (${++count} of ${new Set(pending.map((a) => a.local.localId)).size})`);
      const file = files.get(added.local.localId);
      if (!file) throw new Error(`"${added.local.title}" is no longer in your local folder. Remove it from the album or put the file back.`);
      let mp3 = file.path;
      if (file.type !== "audio/mpeg") {
        mp3 = join(folder, `${added.local.localId}.mp3`);
        await run("ffmpeg", ["-y", "-v", "error", "-i", file.path, "-vn", "-codec:a", "libmp3lame", "-b:a", "320k", mp3]);
      }
      const hash = createHash("sha256").update(readFileSync(mp3)).digest("hex").slice(0, 16);
      const key = `site-tracks/${hash}.mp3`;
      const src = `https://audio.rdelune.dev/${key}`;
      const reachable = async () => { try { return (await fetch(src, { method: "HEAD" })).ok; } catch { return false; } };
      // Same bytes, same key: a file uploaded by an earlier, interrupted publish is reused.
      if (!(await reachable())) {
        for (let attempt = 1; ; attempt++) {
          try {
            await run("npx", ["--yes", "wrangler@4.81.0", "r2", "object", "put", `roam-tracks/${key}`, "--file", mp3,
              "--content-type", "audio/mpeg", "--cache-control", "public, max-age=31536000, immutable", "--remote"]);
            break;
          } catch (error) {
            if (attempt >= 3) throw error;
            step(`Upload of "${added.local.title}" failed; retrying (${attempt + 1} of 3)`);
            await new Promise((resolve) => setTimeout(resolve, 5000 * attempt));
          }
        }
        if (!(await reachable())) throw new Error(`"${added.local.title}" uploaded, but ${src} is not reachable yet.`);
      }
      done.set(added.local.localId, src);
      // Record each upload straight away, so an interrupted publish resumes where it stopped.
      const edits = readEdits(root);
      for (const value of Object.values(edits.albums))
        for (const entry of value.added || []) if (entry.local?.localId === added.local.localId) entry.local.src = src;
      write(edits);
    }
  }
  // Snapshot taken when a publish starts; written as "live" if it succeeds.
  const liveSnapshot = () => {
    const edits = readEdits(root);
    return () => {
      mkdirSync(join(root, ".local-tracks"), { recursive: true });
      writeFileSync(join(root, LIVE_PATH), JSON.stringify({ publishedAt: new Date().toISOString(), edits }, null, 2) + "\n", { mode: 0o600 });
    };
  };
  return { state, change, undo, favourite, liveSnapshot, uploadPending, projectsFor, openProject };
}
const slug = (name) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// The local studio as an installable app (Chrome: install icon in the address
// bar). No service worker, so it never shows a stale copy of your work.
const DEV_MANIFEST = {
  id: "/?studio",
  name: "rdeluna studio (local)",
  short_name: "Studio",
  description: "Your personal site's local studio: albums, writing, local recordings.",
  start_url: "/worksheet",
  scope: "/",
  display: "standalone",
  background_color: "#0b0c0e",
  theme_color: "#0b0c0e",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  shortcuts: [
    { name: "Albums", url: "/worksheet" },
    { name: "Writing", url: "/writing?edit=1" },
    { name: "Local recordings", url: "/worksheet" },
    { name: "Worksheet", url: "/worksheet" },
  ],
};
// Dev-only /albums page and its local API. Production builds never see either.
export function albumManager() {
  return {
    name: "personal-site-albums",
    hooks: {
      "astro:config:setup": ({ command, injectRoute, updateConfig }) => {
        if (command !== "dev") return;
        // Saving an album change should not reload the page you are editing on.
        updateConfig({
          vite: {
            // Publishing builds a copy under .cache; private stores change on save.
            // None of these should reload open pages.
            server: { watch: { ignored: ["**/.cache/**", "**/.writing-desk/**", "**/.local-tracks/**"] } },
            plugins: [{
              name: "albums-save",
              handleHotUpdate(ctx) {
                if (ctx.file.endsWith("/inputs/catalogue-edits.json")) return [];
              },
            }],
          },
        });
      },
      "astro:server:setup": async ({ server }) => {
        // The same local folder the Local page lists, read with its cached analysis.
        const { indexLocalTracks } = await import("./local-tracks.mjs");
        const { loadEnv } = await import("vite");
        let cached, cachedAt = 0;
        const localIndex = async () => {
          const directory = process.env.LOCAL_TRACKS_DIR || loadEnv("development", process.cwd(), "LOCAL_TRACKS_DIR").LOCAL_TRACKS_DIR;
          if (!cached || Date.now() - cachedAt > 30000) {
            cached = indexLocalTracks(directory);
            cachedAt = Date.now();
            cached.catch(() => { cached = undefined; });
          }
          return cached;
        };
        const editor = catalogueEditor(process.cwd(), { localIndex });
        const { sharedPublisher } = await import("./site-publish.mjs");
        const publisher = sharedPublisher();
        publisher.recordLive("albums", editor.liveSnapshot);
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url || "/", "http://localhost");
          if (url.pathname === "/__dev/manifest.webmanifest") {
            res.setHeader("Content-Type", "application/manifest+json");
            res.setHeader("Cache-Control", "no-store");
            return res.end(JSON.stringify(DEV_MANIFEST));
          }
          if (!url.pathname.startsWith("/__albums")) return next();
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("Content-Type", "application/json");
          const json = (value) => res.end(JSON.stringify(value));
          try {
            if (
              !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host || "") ||
              !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress) ||
              req.headers["x-phone-gateway"]
            )
              fail(403, "Manage albums on your Mac.");
            if (req.method === "GET" && url.pathname === "/__albums")
              return json({ ...(await editor.state()), publish: publisher.status() });
            if (req.method !== "POST") fail(405, "Method not allowed.");
            if (req.headers.origin !== `http://${req.headers.host}` || req.headers["content-type"] !== "application/json")
              fail(403, "Same-origin JSON required.");
            let body = "";
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 100000) fail(413, "Too large.");
            }
            const input = JSON.parse(body || "{}");
            if (url.pathname === "/__albums/change") return json(await editor.change(input));
            if (url.pathname === "/__albums/undo") return json(await editor.undo(input));
            if (url.pathname === "/__albums/favourite") return json(await editor.favourite(input));
            const ref = { id: Number.isInteger(input.id) ? input.id : undefined, localId: typeof input.localId === "string" && /^[a-f0-9]{24}$/.test(input.localId) ? input.localId : undefined };
            if (url.pathname === "/__albums/projects") return json({ projects: editor.projectsFor(ref) });
            if (url.pathname === "/__albums/open") return json(editor.openProject(ref, typeof input.path === "string" ? input.path : undefined));
            if (url.pathname === "/__albums/publish") {
              const state = await editor.state();
              const { status } = publisher.start({
                // New local recordings are uploaded to the audio host first.
                prepare: editor.uploadPending,
                reason: "Update albums",
                expect: state.albums.filter((album) => album.onSite).map((album) => `${album.href.slice(1)}.html`),
                forbid: state.albums.filter((album) => !album.onSite).map((album) => `${album.href.slice(1)}.html`),
              });
              return json({ ...state, publish: status });
            }
            fail(404, "Not found.");
          } catch (error) {
            res.statusCode = error.status || 500;
            json({ error: error.status ? error.message : `Something went wrong: ${error.message}` });
          }
        });
      },
    },
  };
}
