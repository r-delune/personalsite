import type { Chapter } from "./tracklist.mjs";
import feed from "../content/showcase.json";
import edits from "../../inputs/catalogue-edits.json";
import { applyCatalogueEdits, albumExperience } from "../../scripts/catalogue-apply.mjs";
import mixData from "../fixtures/mixes.json";
import { isPreview } from "./content";
import type { MediaItem } from './player';
export { time } from "./format";
export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
// Album order, running orders, removed tracks and archived albums chosen on
// /albums (inputs/catalogue-edits.json) apply on top of Roam Studio's feed.
type Edits = NonNullable<Parameters<typeof applyCatalogueEdits>[1]> & { albums: Record<string, { description?: string; experience?: "audio" | "audiovisual" | "coming-soon" }> };
const releaseList = (source: typeof import("../content/showcase.json"), current: Edits = edits as unknown as Edits) => {
  const edited = applyCatalogueEdits(source, current, { dev: import.meta.env.DEV });
  const position = new Map<string, number>(edited.albumOrder.map((name: string, index: number) => [name, index] as [string, number]));
  return (edited.albums as typeof source.albums)
  .filter((a) => a.active !== false)
  .sort((a, b) => edited.customOrder
    ? (position.get(a.name) ?? 1e6) - (position.get(b.name) ?? 1e6)
    : (b.release_date || "").localeCompare(a.release_date || ""))
  .map((a) => ({
    slug: slugify(a.name),
    title: a.name,
    artist: a.artist_name || "",
    year: a.release_date || "",
    description: current.albums?.[a.name]?.description || "",
    experience: albumExperience(a.name, current, { dev: import.meta.env.DEV }) as "audio" | "audiovisual" | "coming-soon",
    artwork: `/artwork/optimized/${slugify(a.name)}.webp`,
    // Running order as shown, including tunes listed by name only (no audio).
    listing: a.tracks
      .filter((t) => (t as typeof t & { name_only?: boolean }).name_only || (t.is_published === true && t.r2_url && t.format === "mp3"))
      .map((t) => ({
        id: String(t.id),
        title: t.title,
        duration: t.duration_seconds || 0,
        nameOnly: !!(t as typeof t & { name_only?: boolean }).name_only,
      })),
    tracks: a.tracks
      .filter((t) => !(t as typeof t & { name_only?: boolean }).name_only && t.is_published === true && t.r2_url && t.format === "mp3")
      .map((t) => ({
        ...((t as typeof t & {localAnalysis?:Partial<MediaItem>}).localAnalysis || {}),
        id: String(t.id),
        title: t.title,
        src: t.r2_url!,
        duration: t.duration_seconds || 0,
        artist: a.artist_name || "",
        album:a.name,year:(a.release_date||"").slice(0,4),
        artwork: `/artwork/optimized/${slugify(a.name)}.webp`,
        href: `/music/${slugify(a.name)}`,
        experience: albumExperience(a.name, current, { dev: import.meta.env.DEV }) as "audio" | "audiovisual",
      })),
  }))
  .filter((a) => a.listing.length || a.experience === "coming-soon");
};
export const releases = releaseList(feed);
export async function getReleases() {
  if (!import.meta.env.DEV) return releases;
  const { privateFeed } = await import("../../scripts/studio-library.mjs");
  // Album edits as last published, read fresh, so Music changes only when you
  // press Publish on /albums (drafts there stay off this page).
  const { readLiveEdits } = await import("../../scripts/catalogue-edits.mjs");
  const list = releaseList(await privateFeed(feed), readLiveEdits() as Edits);
  // Preview: Vũ is "coming soon" on the live site; in development it plays end to end with the
  // storyboard's running order and newest renders, so it can be watched as it will be released.
  const { vuPreviewTracks } = await import("../../scripts/vu-preview.mjs");
  const preview = vuPreviewTracks();
  return list.map((r) => r.slug !== "vu" || !preview.length ? r : {
    ...r,
    listing: preview.map((t) => ({ id: t.id, title: t.title, duration: t.duration, nameOnly: false })),
    tracks: preview.map((t) => ({ id: t.id, title: t.title, src: t.src, duration: t.duration, artist: r.artist, album:r.title,year:r.year.slice(0,4),artwork: r.artwork, href: `/music/${r.slug}`, experience: "audiovisual" as const })),
  });
}
export const tracks = releases.flatMap((a) => a.tracks).filter((track, index, all) =>
  all.findIndex((other) => other.id === track.id) === index,
);
const mediaBase =
  import.meta.env.PUBLIC_MIX_MEDIA_BASE?.replace(/\/$/, "") || "";
export const mixes = mixData
  .map((mix) => ({
    ...mix,
    published: (mix as typeof mix & { published?: boolean }).published,
    tracklist: mix.tracklist as Chapter[],
    src:
      mix.filename && mediaBase && (isPreview || mix.published !== false) && (isPreview || /^https:\/\//.test(mediaBase))
        ? `${mediaBase}/${mediaBase.endsWith("/__local-media") ? mix.filename : mix.streamFilename || mix.filename}`
        : "",
    scoreUrl: mix.score ?? null,
    kind: "mix" as const,
    artist: "Roam",
    artwork: mix.cover,
    href: `/mixes/${mix.slug}`,
  }))
  .filter(
    (mix) => isPreview || ((mix.src ? mix.published !== false : !!mix.mixcloudUrl) && !mix.title.includes("TODO(") && mix.year),
  );
export const visibleYearRange = (items: { year: string | null }[]) => {
  const years = items.flatMap((i) =>
    i.year && /^\d{4}$/.test(i.year) ? [Number(i.year)] : [],
  );
  return years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
};
