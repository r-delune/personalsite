import { parseLocator } from './locators.mjs';

export function normalizeAnchor(name) {
  const text = name.normalize('NFKC').trim();
  const { item } = parseLocator({ name: /^==(?:\s|$)/.test(text) ? text : `== ${text}` });
  return (item.name||text).toLowerCase();
}

// Duplicate locator names are ambiguous. Keep their cards visible for manual review.
export function reanchorCards(cards, majors) {
  const markers = new Map();
  for (const major of majors) {
    const name = normalizeAnchor(major.name);
    markers.set(name, [...(markers.get(name) || []), major]);
  }
  const used = new Set();
  const result = cards.map(card => {
    const name = card.anchor.locator && normalizeAnchor(card.anchor.locator);
    if (!name) return { state: majors.length ? 're-anchor' : 'kept', card };
    const matches = markers.get(name);
    if (matches?.length !== 1 || used.has(matches[0])) return { state: 'orphaned', card };
    const marker = matches[0];
    used.add(marker);
    return { state: marker.t === card.anchor.fallbackT ? 'kept' : 'moved', card, t: marker.t };
  });
  return [...result, ...majors.filter(major => !used.has(major)).map(major => ({ state: 'new', major }))];
}

// The authoring generator consumes this private input. The public feed projection
// continues to read the allow-listed fields on the selected render.
export function shotAuthoringInput(track) {
  return { selectedVersion: track.selectedVersion, project: track.project, cards: track.shotCards || [], visualNotes: track.visualNotes || '' };
}
