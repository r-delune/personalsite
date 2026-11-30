// Provides showcase tooling.
import {validateStructure} from './locators.mjs';
import assert from "node:assert/strict";

export const albumSlug = (name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function fetchPublished(url, options = {}, timeoutMs = 30000) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
      if (attempt < 2 && (response.status === 429 || response.status >= 500)) {
        await response.body?.cancel();
        continue;
      }
      return response;
    } catch (error) {
      if (attempt === 2) throw new Error(`Could not fetch published asset ${url}: ${error.message}`, { cause: error });
    }
  }
  throw new Error(`Could not fetch published asset ${url}`);
}

function publicURL(value) {
  const url = new URL(value);
  assert(url.protocol === "https:" && !url.username && !url.password, "Showcase media requires a public HTTPS URL");
  return url.href;
}

// An explicit publication projection: never copy private notes, ratings, local
// paths, unpublished tracks or inactive albums into the website snapshot.
export function projectShowcase(feed) {
  assert(Array.isArray(feed.albums), "Showcase must contain albums");
  const ids = new Map(), slugs = new Set();
  const albums = [];
  for (const album of feed.albums) {
    if (album.active === false) continue;
    assert(Array.isArray(album.tracks), "Album must contain tracks");
    const published = album.tracks.filter((track) => track.is_published === true);
    if (!published.length) continue;
    assert(typeof album.name === "string" && album.name.trim(), "Album needs a name");
    const slug = albumSlug(album.name);
    assert(slug && !slugs.has(slug), `Duplicate or empty album slug: ${slug}`);
    slugs.add(slug);
    const albumIds = new Set();
    const tracks = published.map((track) => {
      assert(Number.isInteger(track.id) && !albumIds.has(track.id), `Invalid or duplicate album track id: ${track.id}`);
      albumIds.add(track.id);
      assert(typeof track.title === "string" && track.title.trim(), `Missing title: ${track.id}`);
      assert(track.format === "mp3", `Published track ${track.id} must be MP3`);
      assert(typeof track.r2_url === "string", `Missing published audio URL: ${track.id}`);
      const src = publicURL(track.r2_url);
      assert(new URL(src).pathname.toLowerCase().endsWith(".mp3"), `Non-MP3 audio URL: ${track.id}`);
      assert(Number.isFinite(track.duration_seconds) && track.duration_seconds > 0, `Missing duration: ${track.id}`);
      const identity = { title: track.title, src, duration: track.duration_seconds };
      if (ids.has(track.id)) assert.deepEqual(identity, ids.get(track.id), `Conflicting media for shared track ${track.id}`);
      else ids.set(track.id, identity);
      return {
        id: track.id, title: track.title, is_published: true, format: "mp3",
        r2_url: src, duration_seconds: track.duration_seconds,
        section_times: Array.isArray(track.section_times) ? track.section_times.filter(Number.isFinite) : [],
        ...(track.structure ? {structure:validateStructure(track.structure,track.duration_seconds).structure} : {}),
        section_times_source: track.section_times_source ?? null,
        bpm: Number.isFinite(track.bpm) ? track.bpm : null,
        beat_start_at: Number.isFinite(track.beat_start_at) ? track.beat_start_at : null,
      };
    });
    assert(typeof album.artwork_url === "string", `Missing artwork: ${album.name}`);
    albums.push({
      name: album.name, active: true,
      artist_name: album.artist_name === "Brian Diolún" ? "Brían Diolún" : album.artist_name || "Brían Diolún",
      release_date: album.release_date || "",
      artwork_url: publicURL(album.artwork_url), tracks,
    });
  }
  assert(albums.length, "Showcase has no playable published albums");
  return { generated_at: feed.generated_at ?? null, albums };
}

export async function verifyTrackAudio(track) {
  const response = await fetchPublished(track.r2_url, { headers: { Range: "bytes=0-0" } });
  try {
    assert.equal(response.status, 206, `${track.id}: audio unavailable or seeking unsupported (${response.status})`);
    assert(response.headers.get("content-type")?.startsWith("audio/"), `${track.id}: invalid audio MIME`);
    assert(/^bytes 0-0\/[1-9]\d*$/.test(response.headers.get("content-range") || ""), `${track.id}: invalid range response`);
    return { id: track.id, status: response.status, type: response.headers.get("content-type") };
  } finally { await response.body?.cancel(); }
}
