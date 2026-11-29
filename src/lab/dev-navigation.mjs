export const devLinks = [['Worksheet','/worksheet'],['Storyboard','/lab/storyboard'],['Writing','/writing']];
export const toolLinks = [['Weather','/lab/weather'],['Soft surfaces','/lab/surfaces'],['Sky','/sky'],['Faces','/lab/faces'],['Photo review','/photo-review'],['Cues','/cues'],['Stage lab','/lab'],['Studio versions','/studio']];

export const albumSlug = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function currentDevLink(pathname) {
  const path = pathname.replace(/\/$/, '');
  return [...devLinks, ...toolLinks].find(([, href]) =>
    path === href || (href === '/writing' && path.startsWith('/writing/')))?.[1];
}

// Keep old bookmarks useful without retaining the retired editors' side effects.
export function worksheetRedirect(url) {
  if (!['/albums', '/unreleased'].includes(url.pathname.replace(/\/$/, ''))) return null;
  const query = new URLSearchParams();
  for (const key of ['album', 'tune', 'play']) {
    const value = url.searchParams.get(key);
    if (value) query.set(key, key === 'album' ? albumSlug(value) : value);
  }
  return '/worksheet' + (query.size ? `?${query}` : '');
}

// Explicit links override the remembered album. A tune outside that album must
// still be reachable, including a skipped tune with unfinished checks.
export function worksheetTarget(query, albums, tracks, remembered = '') {
  const requested = query.get('album');
  let album = requested === null ? remembered : albums.find(name => albumSlug(name) === albumSlug(requested)) || '';
  const tune = tracks.find(track => track.id === query.get('tune')) || null;
  if (tune && !tune.albums.includes(album)) album = '';
  return { album, tune: tune?.id || '', play: query.get('play') || '' };
}
