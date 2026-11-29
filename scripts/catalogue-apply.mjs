// Pure catalogue edits (no file access), shared by the site and the build checks.
// A short line or two about an album, shown on its Music page.
export const DESCRIPTION_MAX = 400;
// Vũ already has an authored experience; all other albums start as audio.
export const albumExperience = (name, edits, { dev = false } = {}) => {
  const mode = edits?.albums?.[name]?.experience ?? (name === 'Vũ' ? 'audiovisual' : 'audio');
  return dev && mode === 'coming-soon' ? 'audiovisual' : mode;
};

// Hold recordings globally, including copies added to other albums.
export function comingSoonMedia(feed, edits) {
  const held = feed.albums.filter(a => albumExperience(a.name, edits) === 'coming-soon');
  const entries = held.flatMap(a => [...a.tracks, ...(edits.albums[a.name]?.added || []).map(e => ({id:e.id, r2_url:e.local?.src}))]);
  return { ids: new Set(entries.map(t => t.id)), urls: new Set(entries.map(t => t.r2_url).filter(Boolean)) };
}
export const emptyEdits = () => ({ version: 1, albumOrder: [], albums: {} });

// Ids for local recordings added on /albums sit far above Roam Studio's ids.
export const LOCAL_ID_BASE = 9_000_000_000_000;
export const localTrackId = (localId) => LOCAL_ID_BASE + parseInt(String(localId).slice(0, 10), 16);

const validAdded = (entry) =>
  entry && Number.isInteger(entry.id) &&
  (entry.local === undefined || (
    typeof entry.local === "object" &&
    typeof entry.local.localId === "string" && /^[a-f0-9]{24}$/.test(entry.local.localId) &&
    typeof entry.local.title === "string" && entry.local.title.trim().length > 0 &&
    Number.isFinite(entry.local.duration) && entry.local.duration > 0 &&
    (entry.local.src === undefined || entry.local.src === null || /^https:\/\/[^\s]+\.mp3$/.test(entry.local.src))
  ));

export function validEdits(edits) {
  if (!edits || edits.version !== 1 || !Array.isArray(edits.albumOrder) || typeof edits.albums !== "object" || Array.isArray(edits.albums))
    return false;
  if (edits.albumOrder.some((name) => typeof name !== "string") || new Set(edits.albumOrder).size !== edits.albumOrder.length) return false;
  if(edits.publicVisuals!==undefined&&!['classic','shuffle'].includes(edits.publicVisuals))return false;
  if (edits.siteDefault !== undefined && !["on", "off"].includes(edits.siteDefault)) return false;
  for (const key of ["published", "nameOnly"])
    if (edits[key] !== undefined && !(Array.isArray(edits[key]) && edits[key].every(Number.isInteger))) return false;
  return Object.values(edits.albums).every(
    (album) =>
      album && typeof album === "object" &&
      (album.trackOrder === undefined || (Array.isArray(album.trackOrder) && album.trackOrder.every(Number.isInteger))) &&
      (album.hidden === undefined || (Array.isArray(album.hidden) && album.hidden.every(Number.isInteger))) &&
      (album.held === undefined || (Array.isArray(album.held) && album.held.every(Number.isInteger))) &&
      (album.added === undefined || (Array.isArray(album.added) && album.added.every(validAdded))) &&
      (album.archived === undefined || typeof album.archived === "boolean") &&
      (album.experience === undefined || ["audio", "audiovisual", "coming-soon"].includes(album.experience)) &&
      (album.description === undefined || (typeof album.description === "string" && album.description.length <= DESCRIPTION_MAX)),
  );
}

// A track added to an album: a published track from elsewhere in the feed, or a
// local recording. Local recordings play from this Mac in development; on the
// live site they appear only once uploaded (local.src set at publish time).
function addedTrack(entry, byId, { dev }) {
  if (!entry.local) return byId.get(entry.id) || null;
  const src = entry.local.src || (dev ? `/__local-tracks/audio/${entry.local.localId}` : null);
  if (!src) return null;
  return {
    id: entry.id,
    title: entry.local.title,
    is_published: true,
    format: "mp3",
    r2_url: src,
    duration_seconds: entry.local.duration,
    section_times: [],
    section_times_source: null,
    bpm: null,
    beat_start_at: null,
  };
}

// A tune shown by name only: its place in the running order, but no audio,
// no analysis and nothing that points at the recording.
const nameOnlyTrack = (track) => ({
  id: track.id,
  title: track.title,
  is_published: true,
  name_only: true,
  format: track.format,
  r2_url: null,
  duration_seconds: track.duration_seconds || 0,
  section_times: [],
  section_times_source: null,
  bpm: null,
  beat_start_at: null,
});

// Site state of a track id under these edits: "published", "name-only" or "off".
// With siteDefault "off", only ids listed in published / nameOnly show.
export function siteState(edits, id) {
  if ((edits.nameOnly || []).includes(id)) return "name-only";
  if (edits.siteDefault !== "off" || (edits.published || []).includes(id)) return "published";
  return "off";
}

// Applies edits to a projected showcase feed. Unknown names and ids are ignored,
// and tracks that arrive later from Roam Studio keep their place at the end.
export function applyCatalogueEdits(feed, edits = emptyEdits(), { dev = false } = {}) {
  if (!validEdits(edits)) throw new Error("inputs/catalogue-edits.json is not valid");
  const heldMedia = comingSoonMedia(feed, edits);
  const byId = new Map(feed.albums.flatMap((album) => album.tracks.map((track) => [track.id, track])));
  const albums = feed.albums
    .filter((album) => !edits.albums[album.name]?.archived)
    .map((album) => {
      const edit = edits.albums[album.name] || {};
      // "held": tunes marked Hold or Private on the worksheet.
      const hidden = new Set([...(edit.hidden || []), ...(edit.held || [])]);
      const order = new Map((edit.trackOrder || []).map((id, index) => [id, index]));
      const own = new Set(album.tracks.map((track) => track.id));
      const added = (edit.added || [])
        .filter((entry) => !own.has(entry.id))
        // A name-only local recording never needs its audio, uploaded or not.
        .map((entry) => (entry.local && siteState(edits, entry.id) === "name-only"
          ? { id: entry.id, title: entry.local.title, format: "mp3", duration_seconds: entry.local.duration }
          : addedTrack(entry, byId, { dev })))
        .filter(Boolean);
      const tracks = [...album.tracks, ...added]
        .map((track, index) => ({ track, index }))
        .filter(({ track }) => (dev || (!heldMedia.ids.has(track.id) && !heldMedia.urls.has(track.r2_url))) && !hidden.has(track.id) && siteState(edits, track.id) !== "off")
        .sort((a, b) => (order.get(a.track.id) ?? 1e6 + a.index) - (order.get(b.track.id) ?? 1e6 + b.index))
        .map(({ track }) => (siteState(edits, track.id) === "name-only" ? nameOnlyTrack(track) : track));
      return { ...album, tracks };
    })
    .filter((album) => album.tracks.length || albumExperience(album.name, edits) === "coming-soon");
  const position = new Map(edits.albumOrder.map((name, index) => [name, index]));
  return { ...feed, albums, albumOrder: albums.map((album) => album.name).sort((a, b) => (position.get(a) ?? 1e6) - (position.get(b) ?? 1e6)), customOrder: edits.albumOrder.length > 0 };
}
