// Remove held recordings' static analysis after Astro copies public/, before PWA.
import { readFile, readdir, rm } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { comingSoonMedia } from './catalogue-apply.mjs';
const feed = JSON.parse(await readFile('src/content/showcase.json', 'utf8'));
const edits = JSON.parse(await readFile('inputs/catalogue-edits.json', 'utf8'));
const { ids } = comingSoonMedia(feed, edits);
for (const file of await readdir('dist/data', { recursive: true })) {
  if ([...ids].some(id => new RegExp(`^${id}(?:[.-]|$)`).test(basename(file))))
    await rm(join('dist/data', file), { recursive: true, force: true });
}
