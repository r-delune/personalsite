// Provides vu update tooling.
import {readFile,readdir,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readLibrary,newestMatchingRender,olderSetSavedLater,renderLedChoice} from './studio-library.mjs';
import {atomicStoryboardWrite} from './album-storyboard.mjs';
import {albumOrder} from './album-arc.mjs';
const run=promisify(execFile),rootDefault=process.cwd();let cached,inflight;
const json=async f=>JSON.parse(await readFile(f,'utf8'));
export async function scanVu({root=rootDefault,force=false}={}){
 if(!force&&cached&&Date.now()-Date.parse(cached.checkedAt)<600000)return cached;
 if(inflight)return inflight;
 inflight=(async()=>{
 const file=join(root,'.local-tracks/studio',`vu-scan-${randomUUID()}.tmp`);await mkdir(join(root,'.local-tracks/studio'),{recursive:true});
 try{
 const members=(await json(join(root,'.local-tracks/authoring/album-vu.json'))).runningOrder.join(',');
 const results=await Promise.allSettled([run(process.execPath,['scripts/studio-manage.mjs','refresh','--output-library='+file],{cwd:root,maxBuffer:32*1024*1024}),run('python3',['scripts/studio-projects.py','--only',members],{cwd:root,maxBuffer:32*1024*1024})]);for(const r of results)if(r.status==='rejected')throw r.reason;
 const discovered=await json(file),library=await readLibrary(root),projects=JSON.parse(results[1].value.stdout),album=await json(join(root,'.local-tracks/authoring/album-vu.json')),edits=await json(join(root,'inputs/catalogue-edits.json'));
 const ordered=albumOrder(album.runningOrder.map(id=>({id})),library,edits),tracks=[];
 for(const {id} of ordered){const old=library.tracks.find(t=>t.id===id),fresh=discovered.tracks.find(t=>t.id===id)??old,p=projects.find(p=>p.id===id);let project=p?.project??old.project,choice=newestMatchingRender(fresh.versions,project,old.selectedVersion);
 // Render-led: the newest full render with a matching set decides both (Eve, Roundy, Sa Pa while it renders).
 const led=renderLedChoice(fresh.versions,p?.candidates??[],project);let newerSet='';
 if(led){if(led.set.path!==project?.path)project={...(old.project??{}),path:led.set.path,name:led.set.path.split('/').at(-1).replace(/\.als$/i,''),mtimeMs:led.set.mtimeMs,locators:null,sha256:null,identity:null};choice={render:led.render,matched:true,warning:'',considered:choice.considered};
  const newest=(p?.candidates??[]).reduce((a,b)=>(b.mtimeMs??0)>(a?.mtimeMs??0)?b:a,null);if(newest&&newest.path!==led.set.path&&newest.mtimeMs>led.render.mtimeMs)newerSet=`newer set ${newest.path.split('/').at(-1)} has no render yet`;}
 const render=choice.render,sets=p?.candidates??[],changed=project?.path!==old.project?.path||project?.sha256!==old.project?.sha256||render?.sourcePath!==old.selectedVersion?.sourcePath||render?.mtimeMs!==old.selectedVersion?.mtimeMs;
 const oldSavedLater=led?false:olderSetSavedLater(project,sets,render);
 tracks.push({id,title:old.title,previous:{project:old.project,render:old.selectedVersion},project,render,sets,renders:choice.considered,matched:choice.matched,changed,warning:[choice.warning,oldSavedLater?'an older set was saved after the newest version':'',newerSet,!led&&project?.mtimeMs>(render?.mtimeMs??0)?'set newer than render, re-render':''].filter((x,i,a)=>x&&a.indexOf(x)===i).join('; '),locatorCount:project?.locators?.length??0});
 }
 cached={checkedAt:new Date().toISOString(),tracks};await atomicStoryboardWrite(join(root,'.local-tracks/studio/vu-update-plan.json'),cached);return cached;
 }finally{await rm(file,{force:true});}
 })();try{return await inflight;}finally{inflight=null;}
}
let applying=Promise.resolve();
export function updateVu(options={}){const task=applying.then(()=>applyVu(options));applying=task.catch(()=>{});return task;}
async function applyVu({root=rootDefault,id,apply=false}={}){
 const report=await scanVu({root,force:true}),tracks=report.tracks.filter(t=>!id||t.id===id);if(id&&!tracks.length)throw Error('Unknown Vũ track');
 if(apply)for(const t of tracks){
  if(!t.project||!t.render)continue;
  const library=await readLibrary(root),current=library.tracks.find(x=>x.id===t.id);if(JSON.stringify(current.selectedVersion)!==JSON.stringify(t.previous.render)||JSON.stringify(current.project)!==JSON.stringify(t.previous.project))throw Error('Selection changed during scan. Retry.');
  const {createHash}=await import('node:crypto'),sha=createHash('sha256').update(await readFile(t.render.sourcePath)).digest('hex');
  if(!t.project.sha256)t.project={...t.project,sha256:createHash('sha256').update(await readFile(t.project.path)).digest('hex')};
  const directory=join(root,'.local-tracks/authoring');let authoring;
  for(const name of (await readdir(directory)).sort()){if(!name.endsWith('.json'))continue;const file=join(directory,name),doc=await json(file);if(doc.track?.stableId!==t.id)continue;
   // Prefer the doc already bound to this render, so an older proposal never collides with it.
   if(doc.track.id===t.render.localId){authoring={file,doc};break;}authoring??={file,doc};}
  if(authoring){const {file,doc}=authoring;if(doc.source.masterSha256!==sha||doc.source.projectSha256!==t.project.sha256)await atomicStoryboardWrite(join(directory,'history',`${t.id.replace(':','-')}-${Date.now()}.json`),doc);await atomicStoryboardWrite(file,{...doc,cardsOnly:true,track:{...doc.track,id:t.render.localId,duration:t.render.duration},source:{...doc.source,masterSha256:sha,projectSha256:t.project.sha256,projectPath:t.project.path}});}
  try{await run(process.execPath,['scripts/analyze-local-tracks.mjs'],{cwd:root,env:{...process.env,LOCAL_TRACKS_ONLY:t.render.localId},maxBuffer:16*1024*1024});}catch(error){if(authoring)await atomicStoryboardWrite(authoring.file,authoring.doc);throw error;}
  await run(process.execPath,['scripts/studio-manage.mjs','project-set',t.id,t.project.path,'Newest saved set in project family; explicit Update from Ableton'],{cwd:root,maxBuffer:16*1024*1024});
  if(t.matched)await run(process.execPath,['scripts/studio-manage.mjs','select-version',t.id,t.render.relativePath,'--apply'],{cwd:root,maxBuffer:16*1024*1024});
  const {rebuildProgressions}=await import('./progressions.mjs');await rebuildProgressions({root,id:t.id,write:true});
 }
 if(apply)cached=null;return {...report,apply,tracks};
}
export function updateLine(t){return `${t.title}: set ${t.project?.path??'missing'} | render ${t.render?.relativePath??'missing'} | ${t.render?.duration?.toFixed(2)??'?'}s | ${t.locatorCount} locators | ${t.changed?'changed':'unchanged'}${t.warning?' | '+t.warning:''}`;}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const id=process.argv.find(a=>a.startsWith('--only='))?.slice(7),r=await updateVu({id,apply:process.argv.includes('--apply')});for(const t of r.tracks){console.log(updateLine(t));for(const s of t.sets)console.log(`  set ${s.modifiedAt} ${s.path}`);for(const v of t.renders)console.log(`  render ${new Date(v.mtimeMs).toISOString()} ${v.duration.toFixed(2)}s ${v.relativePath}`);}}
