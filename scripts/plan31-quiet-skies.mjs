// Provides plan31 quiet skies tooling.
import {readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadAlbumBoard,atomicStoryboardWrite,withStoryboardWrite,validateCard,storyboardDigest} from './album-storyboard.mjs';
import {quietSkyCards} from './quiet-skies.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
export async function migrateQuietSkies({root=process.cwd(),apply=false}={}){
 return withStoryboardWrite(root,async()=>{
  const board=await loadAlbumBoard(root);
  const planned=board.rows.map(row=>({row,plan:quietSkyCards(row)}));
  const report={checkpoint:'471f5e2',apply,tracks:planned.map(({row,plan})=>({id:row.id,title:row.title,gate:plan.gate,changes:plan.changes,conflicts:plan.conflicts})),rainRenderer:'Particle states migrated; continuous renderer follows in Part B. Analytic rain is lab-only.'};
  if(!apply)return report;
  // Preflight the entire album before any authoring write.
  for(const {row,plan} of planned){
   for(const card of plan.cards)validateCard(card);
   const payload=privateWeatherStory({...row,cards:plan.cards});
   if(Buffer.byteLength(JSON.stringify(payload))>6144)throw Error(`${row.title}: private payload exceeds 6 KiB`);
   if(storyboardDigest(JSON.parse(await readFile(row.file,'utf8')))!==storyboardDigest(row.doc))throw Error(`${row.title}: changed during migration`);
  }
  const backup=join(root,'.local-tracks/plan31-before');await mkdir(backup,{recursive:true});
  const preserve=async(file,name)=>{try{await copyFile(file,join(backup,name),constants.COPYFILE_EXCL);}catch(e){if(e.code!=='EEXIST')throw e;}};
  for(const {row} of planned)await preserve(row.file,basename(row.file));
  const manifestFile=join(root,'.local-tracks/manifest.json'),libraryFile=join(root,'.local-tracks/studio/library.json');
  await preserve(manifestFile,'manifest.json');await preserve(libraryFile,'library.json');
  const manifest=JSON.parse(await readFile(manifestFile,'utf8')),library=JSON.parse(await readFile(libraryFile,'utf8'));
  for(const {row,plan} of planned){
   if(!plan.changes.length)continue;
   await atomicStoryboardWrite(row.file,{...row.doc,shotCards:plan.cards,weatherStale:true});
   const entry=manifest.entries[row.selected.localId.slice(6)];if(entry)entry.storyboardStale=true;
   const tune=library.tracks.find(t=>t.id===row.id);if(tune){tune.shotCards=plan.cards;tune.storyboardStale=true;}
  }
  await atomicStoryboardWrite(manifestFile,manifest);await atomicStoryboardWrite(libraryFile,library);
  await mkdir(join(root,'artifacts/plan31'),{recursive:true});
  await writeFile(join(root,'artifacts/plan31/part-a-migration.json'),JSON.stringify(report,null,2)+'\n');
  return report;
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await migrateQuietSkies({apply:process.argv.includes('--apply')}),null,2));
