// Checks coming soon.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {join,basename} from 'node:path';
import {comingSoonMedia,albumExperience} from './catalogue-apply.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const feed=await read('src/content/showcase.json'),edits=await read('inputs/catalogue-edits.json');
const {ids,urls}=comingSoonMedia(feed,edits);
const tracks=await read('src/fixtures/playable-tracks.json');
assert(tracks.every(t=>!ids.has(Number(t.id))&&!urls.has(t.src)), 'Held recording in the player/shuffle fixture');
for(const album of feed.albums.filter(a=>albumExperience(a.name,edits)==='coming-soon')) {
  const slug=album.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const html=await readFile(`dist/music/${slug}.html`,'utf8');
  assert(html.includes('Visual album · coming soon'));
  assert(!/data-track-id=|component-url="[^"]*Player\./.test(html), 'Coming-soon page has a player');
}
const music=await readFile('dist/music.html','utf8');
if(ids.size) assert(music.includes('Visual album · coming soon'));
for(const file of await readdir('dist',{recursive:true})) {
  if(file.startsWith('data/')&&[...ids].some(id=>new RegExp(`^${id}(?:[.-]|$)`).test(basename(file))))
    assert.fail(`Held analysis/storyboard in build: ${file}`);
  if(!/\.(html|js|json)$/.test(file)) continue;
  const text=await readFile(join('dist',file),'utf8');
  for(const url of urls)assert(!text.includes(url),`Held audio URL in ${file}`);
  if(file.startsWith('_astro/') && !feed.albums.some(a=>a.active !== false && !edits.albums[a.name]?.archived && albumExperience(a.name,edits)==='audiovisual'))assert(!text.includes('facePattern('),'Private face renderer shipped');
}
console.log(`Coming-soon build verified: ${ids.size} held IDs, ${urls.size} held media URLs; no player, scene data or private face renderer.`);
