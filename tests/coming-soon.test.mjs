import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyCatalogueEdits, albumExperience, validEdits } from '../scripts/catalogue-apply.mjs';
const track = { id: 1, title: 'Held tune', is_published: true, r2_url: 'https://example.com/held.mp3', format: 'mp3' };
const feed = { albums: [{ name: 'Vũ', tracks: [track] }, {name: 'Other', tracks: [track, {...track, id:2}, {...track,id:3,r2_url:'https://example.com/live.mp3'}]}] };
const edits = { version:1, albumOrder:[], albums:{'Vũ':{experience:'coming-soon'}} };
test('coming-soon keeps the release but excludes its IDs and duplicate recordings globally', () => {
  assert(validEdits(edits));
  const result = applyCatalogueEdits(feed, edits);
  assert.deepEqual(result.albums[0].tracks, []);
  assert.deepEqual(result.albums[1].tracks.map(t=>t.id), [3]);
  // This projection supplies both the global player fixture and shuffle pool.
  assert.deepEqual(result.albums.flatMap(a=>a.tracks).map(t=>t.id), [3]);
});
test('development and changing the flag back restore audiovisual playback', () => {
  assert.equal(albumExperience('Vũ', edits, {dev:true}), 'audiovisual');
  assert.equal(applyCatalogueEdits(feed, edits, {dev:true}).albums[0].tracks.length, 1);
  const live = structuredClone(edits); live.albums['Vũ'].experience='audiovisual';
  assert.equal(albumExperience('Vũ', live), 'audiovisual');
  assert.equal(applyCatalogueEdits(feed, live).albums[0].tracks.length, 1);
});
test('release templates render the label and suppress player and track list for coming-soon', () => {
  const page=readFileSync('src/pages/music/[slug].astro','utf8');
  const card=readFileSync('src/components/ReleaseCard.astro','utf8');
  assert(card.includes('Visual album · coming soon'));
  assert(page.includes('hidePlayer={comingSoon}'));
  assert(page.includes('{!comingSoon && (release.tracks.length'));
  assert(page.includes('{!comingSoon && <div data-stage-exclude class="track-list">'));
});
