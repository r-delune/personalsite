// Verifies trial authoring.
import {readFile,writeFile,mkdtemp,mkdir,cp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
const local='.local-tracks',cache=await mkdtemp(join(tmpdir(),'trial-authoring-copies-'));
try{
 const source=JSON.parse(await readFile(`${local}/manifest.json`,'utf8')),manifest={version:1,entries:{}},originals=new Map();
 await mkdir(join(cache,'authoring'));
 for(const slug of ['electrocratloe10_cm26','monica3']){
  const file=`${slug}.json`,a=JSON.parse(await readFile(`${local}/authoring/${file}`,'utf8')),id=a.track.id.slice(6),entry=source.entries[id];
  manifest.entries[id]=entry;originals.set(id,JSON.parse(await readFile(`${local}/data/${entry.key}/storyboard.json`,'utf8')));
  await cp(`${local}/authoring/${file}`,join(cache,'authoring',file));await cp(`${local}/data/${entry.key}`,join(cache,'data',entry.key),{recursive:true});
 }
 await writeFile(join(cache,'manifest.json'),JSON.stringify(manifest));
 const env={...process.env,LOCAL_TRACKS_CACHE:cache,LOCAL_TRACKS_ONLY:Object.keys(manifest.entries).join(',')};
 function run(){return spawnSync(process.execPath,['--experimental-strip-types','scripts/analyze-local-tracks.mjs'],{env,encoding:'utf8'});}
 const result=run();if(result.status!==0)throw Error(result.stderr||result.stdout);
 const after=JSON.parse(await readFile(join(cache,'manifest.json'),'utf8'));
 const tracks=[];
 for(const [id,old] of originals){const entry=after.entries[id],story=JSON.parse(await readFile(join(cache,'data',entry.key,'storyboard.json'),'utf8'));if(!isDeepStrictEqual(old,story))throw Error('Reanalysis changed trial authoring');tracks.push({id,sections:story.sections.length,bytes:Buffer.byteLength(JSON.stringify(story)),unchanged:true});}
 const lastGood=await readFile(join(cache,'manifest.json'),'utf8');
 const file=join(cache,'authoring','monica3.json'),stale=JSON.parse(await readFile(file,'utf8'));stale.source.masterSha256='0'.repeat(64);await writeFile(file,JSON.stringify(stale));
 const rejected=run();if(rejected.status===0||!rejected.stderr.includes('hash mismatch'))throw Error('Stale authoring was not refused');
 const retained=JSON.parse(await readFile(join(cache,'manifest.json'),'utf8'));
 if(retained.entries[stale.track.id.slice(6)].key!==JSON.parse(lastGood).entries[stale.track.id.slice(6)].key)throw Error('Stale authoring changed last-good entry');
 const report={tracks,staleMasterRejected:true,lastGoodRetained:true,scope:'copies only; originals and private authoring untouched'};
 await mkdir('artifacts/continuity',{recursive:true});await writeFile(`artifacts/continuity/authoring-${Date.now()}.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await rm(cache,{recursive:true,force:true});}
