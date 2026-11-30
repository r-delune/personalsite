export interface AlbumMembership {
  title?:string;year?:string;
  experience?: "audio" | "audiovisual";
  href: string;
  artwork: string;
  artist: string;
  trackIds: string[];
}
type AlbumTrack = { id: string; href: string; artwork: string; artist: string; albums?: AlbumMembership[] };
export const avCoverStart = (experience: string, tracks: {id:string}[]) => experience === 'audiovisual' ? tracks[0]?.id : undefined;

// Precompute album-specific display metadata without changing source track IDs
// or allocating new objects on the playback clock's hot path.
export function albumVersions<T extends AlbumTrack>(tracks: T[]) {
  const versions = new Map<string, T>();
  for (const track of tracks)
    for (const album of track.albums || [])
      versions.set(`${track.id}|${album.href}`, { ...track, album:album.title,year:album.year,experience: album.experience ?? "audio", href: album.href, artwork: album.artwork, artist: album.artist });
  return versions;
}

export function albumQueue<T extends AlbumTrack>(item: T, media: Map<string, T>, versions: Map<string, T>) {
  const album = item.albums?.find((a) => a.href === item.href);
  if (!album) return [...media.values()].filter((other) => other.href === item.href);
  return album.trackIds.map((id) => versions.get(`${id}|${item.href}`) || media.get(id)).filter((track): track is T => !!track);
}
