import {readFile,readdir,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {atomicStoryboardWrite,withStoryboardWrite,storyboardDigest,cardPlacements,validateCard} from './album-storyboard.mjs';
import {validWeatherCard} from '../src/components/stage/weather-cards.ts';
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const fail=(message,status=422)=>{throw Object.assign(Error(message),{status});};
/** Pure edit transaction: validate all targets before altering any card. */
export function editWeatherCards(doc,sections,input,majors=doc.structure?.majors||doc.anchors?.map(a=>({name:a.name,t:a.seconds}))||[]){
 if(!Number.isInteger(input.index)||input.index<0||input.index>=sections.length)fail('Choose a section.');
 if(!['section','remaining','clear'].includes(input.scope))fail('Unknown save scope.');
 if(input.scope!=='clear'&&!validWeatherCard(input.weather))fail('Invalid weather look.');
 const cards=structuredClone(doc.shotCards||[]),placements=cardPlacements(cards,majors,sections.at(-1).end);
 const targets=input.scope==='remaining'?sections.map((_,i)=>i).slice(input.index):[input.index];
 const changes=[];
 for(const index of targets){
  const section=sections[index],found=placements.find(p=>p.active&&Math.abs(p.t-section.start)<.01),cardIndex=found?cards.indexOf(found.card):-1;
  // Placements retain the original card reference; copies above are the source.
  const card=cardIndex>=0?cards[cardIndex]:null;
  if(input.scope==='remaining'&&card?.weather!==undefined)continue;
  if(card?.status==='looks-right'){
   if(input.scope==='remaining')continue;
   if(!input.confirmReviewed)fail('This section is marked looks right. Replace?',409);
  }
  if(input.scope==='clear'&&!card?.weather)continue;
  const locator=majors.find(m=>Math.abs(m.t-section.start)<.01)?.name;
  const next=card?{...card}:{anchor:{fallbackT:section.start,...(locator?{locator}: {})},signature:false,rain:'auto',note:'',source:locator?'locators':'inferred',status:'draft',updatedAt:new Date().toISOString()};
  if(input.scope==='clear')delete next.weather;else next.weather=structuredClone(input.weather);
  next.status='draft';next.updatedAt=new Date().toISOString();validateCard(next);
  if(cardIndex<0)cards.push(next);else cards[cardIndex]=next;
  changes.push(index);
 }
 return {doc:{...doc,shotCards:cards,weatherStale:true},changes};
}
export async function saveWeatherAuthoring(row,input,root=process.cwd()){
 return withStoryboardWrite(root,async()=>{
  let doc;try{doc=await read(row.file);}catch(e){if(e.code!=='ENOENT')throw e;doc=row.doc;}
  if(input.revision!==storyboardDigest(doc))fail('Song changed elsewhere. Reload before saving.',409);
  const edited=editWeatherCards(doc,row.story.sections,input,row.majors);
  if(!edited.changes.length)return {revision:storyboardDigest(doc),changes:[],stale:false};
  const {weatherTimeline}=await import('./weather-workbench.mjs');
  if(Buffer.byteLength(JSON.stringify({...row.story,weather:weatherTimeline({...row,cards:edited.doc.shotCards})}))>6144)fail('Weather storyboard exceeds 6 KiB. Reduce overrides.');
  await atomicStoryboardWrite(row.file,edited.doc);
  const manifestFile=join(root,'.local-tracks/manifest.json');let manifest;try{manifest=await read(manifestFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  const local=row.selected?.localId?.slice(6);if(local&&manifest?.entries[local]){manifest.entries[local].storyboardStale=true;await atomicStoryboardWrite(manifestFile,manifest);}
  const libraryFile=join(root,'.local-tracks/studio/library.json');let library;try{library=await read(libraryFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  const tune=library?.tracks?.find(t=>t.id===row.id);if(tune){tune.shotCards=edited.doc.shotCards;tune.storyboardStale=true;const {saveLibrary}=await import('./studio-library.mjs');await saveLibrary(library,root);}
  return {revision:storyboardDigest(edited.doc),changes:edited.changes,stale:true};
 });
}
