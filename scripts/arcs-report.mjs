// Provides arcs report tooling.
import {readdir,readFile} from 'node:fs/promises';
import {arcWarnings} from './arc-ladder.mjs';
import {parseLocators,validateStructure} from './locators.mjs';
const read=async path=>JSON.parse(await readFile(path,'utf8')),records=[],metadata=new Map();
for(const t of await read('src/fixtures/playable-tracks.json'))if(t.structure)metadata.set(t.id,validateStructure(t.structure,t.duration));
for(const name of await readdir('public/data/storyboards'))if(name.endsWith('.json'))records.push({id:name.slice(0,-5),story:await read(`public/data/storyboards/${name}`)});
try{
 const m=await read('.local-tracks/manifest.json');
 for(const [id,e] of Object.entries(m.entries))records.push({id:`local:${id}`,story:await read(`.local-tracks/data/${e.key}/storyboard.json`)});
 for(const name of await readdir('.local-tracks/authoring'))if(name.endsWith('.json')){const a=await read(`.local-tracks/authoring/${name}`);metadata.set(a.track.id,a.structure?validateStructure(a.structure,a.track.duration):parseLocators(a.anchors,a.track.duration));}
}catch(e){if(e.code!=='ENOENT')throw e;}
for(const {id,story:s} of records){
 const m=metadata.get(id),warnings=[...new Set([...arcWarnings(s),...(m?.warnings??[])])];
 if(m?.ignored.length)warnings.push(`${m.ignored.length} working locator names ignored by convention`);
 console.log(`${s.title} [${id}] | ${s.arc?.source??'legacy'} ${s.arc?.shape??'—'} | ${s.sections.map(x=>`${x.start}:${x.rung??'—'}${x.break?' BREAK':''}`).join(' → ')} | PEAK ${s.arc?.peak??s.peakAt??'—'} | minors ${s.arc?.minors.length??0}${warnings.map(w=>`\n  ! ${w}`).join('')}`);
}
console.log(`${records.length} tracks; ${records.filter(x=>x.story.arc).length} with ladder.`);
