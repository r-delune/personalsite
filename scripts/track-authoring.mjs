// Provides track authoring tooling.
import {stripStoryboardNotes} from './storyboard-privacy.mjs';
import { validateCard } from './album-storyboard.mjs';
import {validPalette} from './section-visuals.mjs';
import {packSectionVisuals,packMarkers} from '../src/components/stage/orchestration.ts';
import {validateStructure,parseLocators} from './locators.mjs';
// Versioned tools; all real masters, projects and reviewed mappings stay local.
import {readFile,readdir,mkdir,writeFile,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {validStoryboard} from '../src/components/stage/storyboard.ts';
import {validSectionLook} from '../src/components/stage/section-look.ts';
export const digest=value=>createHash('sha256').update(typeof value==='string'||ArrayBuffer.isView(value)?value:JSON.stringify(value)).digest('hex');
const finite=x=>Number.isFinite(x);
export function validateAuthoring(a){
  const fail=message=>{throw Error(`Invalid track authoring: ${message}`);};
  if(a?.palette!==undefined&&!validPalette(a.palette))fail('palette');
  if(a?.paletteStatus!==undefined&&a.paletteStatus!=='draft')fail('palette status');
  if(a?.version!==1||!(a.cardsOnly?/^(?:local:[a-f0-9]{24}|site:[0-9]+)$/:/^local:[a-f0-9]{24}$/).test(a.track?.id)||!/^[a-z0-9_-]+$/.test(a.track?.slug)||!finite(a.track.duration)||a.track.duration<=0)fail('track identity/version');
  if(!a.cardsOnly&&(!/^[a-f0-9]{64}$/.test(a.source?.masterSha256)||!/^[a-f0-9]{64}$/.test(a.source?.projectSha256)))fail('source hashes');
  if(a.shotCards !== undefined){if(!Array.isArray(a.shotCards))fail('shot cards');a.shotCards.forEach(validateCard);}
  if(a.cardsOnly === true){if(!Array.isArray(a.shotCards))fail('shot cards');return a;}
  if(!finite(a.bpm)||a.bpm<=0||a.bpm>300||!finite(a.exportOriginQuarterNotes))fail('tempo/export origin');
  if(!Array.isArray(a.anchors)||!Array.isArray(a.sections)||!a.sections.length)fail('anchors/sections');
  if(a.structure)validateStructure(a.structure,a.track.duration);
  const ids=new Set();let previous=-1;
  for(const anchor of a.anchors){
    if(typeof anchor.id!=='string'||ids.has(anchor.id)||typeof anchor.name!=='string'||!finite(anchor.quarterNotes)||!finite(anchor.seconds)||anchor.seconds<0||anchor.seconds<=previous||anchor.seconds>=a.track.duration)fail('anchor identity/order');
    const resolved=(anchor.quarterNotes-a.exportOriginQuarterNotes)*60/a.bpm;
    if(Math.abs(resolved-anchor.seconds)>1e-7)fail(`anchor timing ${anchor.id}`);
    ids.add(anchor.id);previous=anchor.seconds;
  }
  const starts=[0,...a.anchors.filter(x=>x.seconds>0).map(x=>x.seconds)];
  if(starts.length!==a.sections.length)fail('every anchor must retain a section');
  a.sections.forEach((s,i)=>{
    const expected=a.anchors.find(x=>x.seconds===starts[i])?.id??'intro';
    if(s.anchorId!==expected||s.look!==undefined&&!validSectionLook(s.look)||!Number.isInteger(s.pose)||s.pose<0||s.pose>4)fail(`section ${i}`);
  });
  if(!a.top||typeof a.top.title!=='string'||typeof a.top.artist!=='string'||!Array.isArray(a.omit)||a.omit.some(k=>!['journey','journeyHz','peakAt','resolveAt','chapterStarts','inscription'].includes(k)))fail('top-level control ownership');
  if(a.energyPrecision!==null&&(!Number.isInteger(a.energyPrecision)||a.energyPrecision<0||a.energyPrecision>8))fail('energy precision');
  return a;
}
export async function findAuthoring(cache,id){
  const directory=join(cache,'authoring');let files;
  try{files=await readdir(directory);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  let found=null;
  for(const file of files.filter(x=>x.endsWith('.json'))){
    const a=JSON.parse(await readFile(join(directory,file),'utf8'));
    if(a.track?.id!==id)continue;
    validateAuthoring(a);if(found)throw Error(`Duplicate authoring for ${id}`);found=a;
  }
  return found;
}
export async function verifyAuthoringSources(a,masterSha256){
  validateAuthoring(a);
  if(masterSha256!==a.source.masterSha256)throw Error('Authored master hash mismatch; last-good entry retained. Review the new master explicitly.');
  if(!a.source.projectPath)throw Error('Authored project path missing; last-good entry retained.');
  if(digest(await readFile(a.source.projectPath))!==a.source.projectSha256)throw Error('Authored ALS hash mismatch; last-good entry retained. Re-import and review locators.');
}
/** Reviewed fields own only declared channels. Source analysis fills energy;
 * exact anchors own structure. No section thinning is permitted. */
export function compileAuthoring(a,automatic,score,masterSha256=score?.sourceSha256){
  validateAuthoring(a);
  if(a.cardsOnly)return automatic;
  if(masterSha256!==a.source.masterSha256||score?.sourceSha256!==masterSha256||Math.abs(score.duration-a.track.duration)>.001)throw Error('Stale authored source; last-good entry retained.');
  const originalStarts=[0,...a.anchors.filter(x=>x.seconds>0).map(x=>x.seconds)],end=a.track.duration;
  const convention=a.structure?validateStructure(a.structure,end).structure:parseLocators(a.anchors,end).structure;
  const starts=convention?[0,...convention.majors.filter(m=>m.t>0).map(m=>m.t)]:originalStarts;
  const reviewed=starts.map(start=>a.sections[originalStarts.indexOf(start)]??{anchorId:'implicit',pose:automatic.shots.findLast(s=>s.at<=start)?.pose??0});
  const result={...automatic,...a.top,bpm:a.bpm,beatStartAtSec:0,beatSource:'metadata'};
  for(const key of a.omit)delete result[key];
  result.sections=reviewed.map((s,i)=>{
    const start=starts[i],finish=starts[i+1]??end,samples=score.data.energy.slice(Math.floor(start*score.rateHz),Math.ceil(finish*score.rateHz));
    let energy=samples.reduce((sum,v)=>sum+v,0)/Math.max(1,samples.length)/255;
    if(a.energyPrecision!==null){const factor=10**a.energyPrecision;energy=Math.round(energy*factor)/factor;}
    const inherited=automatic.sections.find(x=>x.start<=start&&x.end>start)??{};
    const {anchorId,pose,clear,...overrides}=s;
    const section={...inherited,start,end:finish,energy,...overrides};
    for(const key of clear??[])delete section[key];
    return section;
  });
  result.shots=reviewed.map((s,i)=>({at:starts[i],pose:s.pose}));
  if(convention){result.markers=automatic.markers;result.hits=automatic.hits;}
  // Only explicitly optional gestures may be dropped. Trial markers are all
  // reviewed and required, so these never enter the thinning branch.
  while(Buffer.byteLength(JSON.stringify(result))+1>6144){
    const index=result.markers?.findLastIndex(m=>m.minor===true)??-1;
    if(index<0)throw Error('Authored sections exceed 6 KiB; last-good entry retained. Review optional gestures.');
    result.markers=result.markers.filter((_,i)=>i!==index);
  }
  if(!validStoryboard(result))throw Error('Invalid authored storyboard; last-good entry retained.');
  return result;
}
/** Return a review proposal. Never change a reviewed file implicitly.
 * Imported stable IDs are authoritative; unique names are only a candidate
 * match, and repeated names are reported as ambiguous. */
export function reconcileAnchors(existing,incoming){
  /** @type {{deleted:string[],moved:string[],ambiguous:string[],added:any[],unchanged:string[],matches:{id:string,lookPreserved:boolean,incoming:any}[]}} */
  const report={deleted:[],moved:[],ambiguous:[],added:[],unchanged:[],matches:[]};
  const consumed=new Set();
  for(const old of existing){
    let matches=incoming.filter(n=>n.id===old.id);
    if(!matches.length)matches=incoming.filter(n=>n.name===old.name);
    if(matches.length!==1){report[matches.length?'ambiguous':'deleted'].push(old.id);continue;}
    const next=matches[0];
    if(consumed.has(next)){report.ambiguous.push(old.id);continue;}
    consumed.add(next);report.matches.push({id:old.id,lookPreserved:true,incoming:next});
    report[next.seconds===old.seconds&&next.quarterNotes===old.quarterNotes?'unchanged':'moved'].push(old.id);
  }
  report.added=incoming.filter(n=>!consumed.has(n));return report;
}
/** Re-import produces a new reviewable value, never mutates the saved mapping.
 * Unknown/deleted/ambiguous anchors retain the entire last-good input. */
export function reimportAuthoring(a,incoming,projectSha256){
  validateAuthoring(a);const report=reconcileAnchors(a.anchors,incoming);
  if(report.deleted.length||report.ambiguous.length||report.added.length)return {report,proposal:null};
  const proposal=structuredClone(a);
  proposal.anchors=report.matches.map(m=>({id:m.id,name:m.incoming.name,quarterNotes:m.incoming.quarterNotes,seconds:m.incoming.seconds})).sort((a,b)=>a.seconds-b.seconds);
  proposal.source.projectSha256=projectSha256;
  const sections=new Map(a.sections.map(s=>[s.anchorId,s]));
  proposal.sections=[...(proposal.anchors[0]?.seconds===0?[]:[structuredClone(sections.get('intro'))]),...proposal.anchors.map(anchor=>structuredClone(sections.get(anchor.id)))];
  if(proposal.top.markers)proposal.top.markers=proposal.top.markers.map(marker=>{
    const old=a.anchors.find(anchor=>anchor.seconds===marker.at),next=old?proposal.anchors.find(anchor=>anchor.id===old.id):null;
    return next?{...marker,at:next.seconds,time:next.seconds}:marker;
  });
  validateAuthoring(proposal);return {report,proposal};
}
/** Compact runtime projection; validate every track before changing serving state. */
export function prepareAnalysisStory(input){
  let story=stripStoryboardNotes(input);
  if(Buffer.byteLength(JSON.stringify(story))+1>6144&&story.markers){story={...story,markersPacked:packMarkers(story.markers)};delete story.markers;}
  if(Buffer.byteLength(JSON.stringify(story))+1>6144)story=packSectionVisuals(story);
  if(Buffer.byteLength(JSON.stringify(story))+1>6144)throw Error('Local storyboard exceeds 6 KiB; no bundle written');
  return story;
}
/** Publish a complete immutable bundle, then let the caller atomically switch
 * the manifest. A failed write never changes the serving entry. */
export async function writeAnalysisBundle(cache,key,files){
  if(files.storyboard)files={...files,storyboard:prepareAnalysisStory(files.storyboard)};
  const root=join(cache,'data');await mkdir(root,{recursive:true});
  const staging=join(root,`.staging-${randomUUID()}`),output=join(root,key);await mkdir(staging);
  try{
    for(const [name,value] of Object.entries(files))await writeFile(join(staging,`${name}.json`),JSON.stringify(value)+'\n');
    try{await rename(staging,output);}catch(e){if(!['EEXIST','ENOTEMPTY'].includes(e.code))throw e;for(const [name,value] of Object.entries(files)){if(await readFile(join(output,`${name}.json`),'utf8')!==JSON.stringify(value)+'\n')throw Error('Immutable analysis cache collision');}}
  }finally{await rm(staging,{recursive:true,force:true});}
  return output;
}
