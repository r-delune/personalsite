// Checks locator privacy.
import { readdir,readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

export async function checkLocatorPrivacy(root=process.cwd()) {
  const privateDir=join(root,'.local-tracks/authoring');
  const notes=[];
  for(const file of await readdir(privateDir)){
    if(!file.endsWith('.json'))continue;
    const doc=JSON.parse(await readFile(join(privateDir,file),'utf8'));
    for(const card of doc.shotCards||[])if(card.note?.trim().length>=12)notes.push(card.note.trim());
  }
  async function scan(dir){
    for(const entry of await readdir(dir,{withFileTypes:true})){
      const file=join(dir,entry.name);if(entry.isDirectory()){await scan(file);continue;}
      if(!/\.(?:html|js|json)$/.test(file))continue;
      assert(!entry.name.includes('vu-progressions'),`Private progression input in ${file}`);
      const text=await readFile(file,'utf8');
      for(const note of notes)assert(!text.includes(note)&&!text.includes(JSON.stringify(note).slice(1,-1)),`Private card note in ${file}`);
      if(file.endsWith('.json')){
        const value=JSON.parse(text);
        assert(!(value.progressions&&value.tracks),`Private progression recipe in ${file}`);
        if(Array.isArray(value.sections))for(const section of value.sections)assert(!Object.hasOwn(section,'note'),`Private section note field in ${file}`);
      }
    }
  }
  await scan(join(root,'public/data/storyboards'));await scan(join(root,'dist'));
  console.log(`Private card-note scan passed (${notes.length} descriptions; public storyboards and dist).`);
}
if(process.argv[1]?.endsWith('check-locator-privacy.mjs'))await checkLocatorPrivacy();
