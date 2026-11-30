// Checks the authored runtime size and keeps development probe implementations out of production.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
const files=(await readdir('dist/_astro')).filter(name=>name.endsWith('.js'));
const runtimes=files.filter(name=>/^runtime\.[\w-]+\.js$/.test(name));
assert.equal(runtimes.length,1,'Expected one lazy stage runtime');
const runtime=await readFile('dist/_astro/'+runtimes[0]);
assert(runtime.length<500000,`Stage runtime exceeds 500 KB: ${runtime.length}`);
for(const file of files){
  const source=await readFile('dist/_astro/'+file,'utf8');
  assert(!source.includes('Unknown probe uniform'),'Development continuity probe leaked into production: '+file);
}
console.log(`Verified lazy stage runtime: ${runtime.length} bytes raw / ${gzipSync(runtime,{level:9}).length} gzip; development probe implementation excluded.`);
