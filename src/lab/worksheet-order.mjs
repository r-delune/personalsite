// Draft visibility, rather than the live site, determines the working tracklist.
export function isOffTracklist(row) {
  return !row.site || row.site.hidden || row.site.removed ||
    (row.kind === 'tune' && !['site', 'name'].includes(row.track.siteStatus));
}

export function groupTracklist(rows) {
  return [...rows.filter(row => !isOffTracklist(row)), ...rows.filter(isOffTracklist)];
}

// A tune may have several recordings on an album, including removed versions.
export function worksheetRowKey(row) {
  return row.site ? `recording:${row.site.id}` : `tune:${row.track.id}`;
}

// Reorder active recordings while retaining the positions of held-back recordings.
export function moveActiveTrack(allIds, activeIds, from, to) {
  if (from < 0 || to < 0 || from >= activeIds.length || to >= activeIds.length) return null;
  const moved = [...activeIds];
  const [id] = moved.splice(from, 1);
  moved.splice(to, 0, id);
  const active = new Set(activeIds);
  let index = 0;
  return allIds.map(id => active.has(id) ? moved[index++] : id);
}
