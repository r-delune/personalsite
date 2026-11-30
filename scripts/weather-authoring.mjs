// Provides weather authoring tooling.
import {readFile,readdir,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {atomicStoryboardWrite,withStoryboardWrite,storyboardDigest,cardPlacements,validateCard} from './album-storyboard.mjs';
import {validWeatherCard} from '../src/components/stage/weather-cards.ts';
import {validParticleRain} from '../src/components/stage/particle-weather.ts';
import {validParticleLight} from '../src/components/stage/particle-light.ts';
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const fail=(message,status=422)=>{throw Object.assign(Error(message),{status});};
/** Pure edit transaction: validate all targets before altering any card. */
export function editWeatherCards(doc,sections,input,majors=doc.structure?.majors||doc.anchors?.map(a=>({name:a.name,t:a.seconds}))||[]){
 if(!Number.isInteger(input.index)||input.index<0||input.index>=sections.length)fail('Choose a section.');
 if(!['section','remaining','clear'].includes(input.scope))fail('Unknown save scope.');
 if(input.scope!=='clear'&&!validWeatherCard(input.weather))fail('Invalid weather look.');
 if(input.particles!==undefined){
  const {rain,...light}=input.particles||{};
  if(!validParticleRain(rain)||!validParticleLight(light))fail('Invalid particle controls.');
 }
 const cards=structuredClone(doc.shotCards||[]),placements=cardPlacements(cards,majors,sections.at(-1).end);
 const targets=input.scope==='remaining'?sections.map((_,i)=>i).slice(input.index):[input.index];
 const changes=[];
 for(const index of targets){
  const section=sections[index],found=placements.find(p=>p.active&&Math.abs(p.t-section.start)<.01),cardIndex=found?cards.indexOf(found.card):-1;
  // Placements retain the original card reference; copies above are the source.
  const card=cardIndex>=0?cards[cardIndex]:null;
  if(input.particles&&(doc.cardsOnly!==true||card?.status==='looks-right'||card?.status==='redo')){
   if(input.scope==='remaining')continue;
   fail('Particle edits preserve source, looks-right and redo cards. Edit a draft section instead.',409);
  }
  if(input.scope==='remaining'&&card?.weather!==undefined)continue;
  if(card?.status==='looks-right'){
   if(input.scope==='remaining')continue;
   if(!input.confirmReviewed)fail('This section is marked looks right. Replace?',409);
  }
  if(input.scope==='clear'&&!card?.weather)continue;
  const locator=majors.find(m=>Math.abs(m.t-section.start)<.01)?.name;
  const next=card?{...card}:{anchor:{fallbackT:section.start,...(locator?{locator}: {})},signature:false,rain:'auto',note:'',source:locator?'locators':'inferred',status:'draft',updatedAt:new Date().toISOString()};
  if(input.scope==='clear')delete next.weather;else next.weather=structuredClone(input.weather);
  if(input.particles){for(const key of ['backlight','wind','rays'])delete next[key];Object.assign(next,structuredClone(input.particles));}
  next.source='edited';next.status='draft';next.updatedAt=new Date().toISOString();validateCard(next);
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
  const {privateWeatherStory}=await import('./weather-workbench.mjs');
  if(Buffer.byteLength(JSON.stringify(privateWeatherStory({...row,cards:edited.doc.shotCards})))>8192)fail('Weather storyboard exceeds 8 KiB. Reduce overrides.');
  await atomicStoryboardWrite(row.file,edited.doc);
  const manifestFile=join(root,'.local-tracks/manifest.json');let manifest;try{manifest=await read(manifestFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  const local=row.selected?.localId?.slice(6);if(local&&manifest?.entries[local]){manifest.entries[local].storyboardStale=true;await atomicStoryboardWrite(manifestFile,manifest);}
  const libraryFile=join(root,'.local-tracks/studio/library.json');let library;try{library=await read(libraryFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  const tune=library?.tracks?.find(t=>t.id===row.id);if(tune){tune.shotCards=edited.doc.shotCards;tune.storyboardStale=true;const {saveLibrary}=await import('./studio-library.mjs');await saveLibrary(library,root);}
  return {revision:storyboardDigest(edited.doc),changes:edited.changes,stale:true};
 });
}

export async function saveSectionEdit(row,input,root=process.cwd()){
 return withStoryboardWrite(root,async()=>{
  const doc=await read(row.file);
  if(input.revision!==storyboardDigest(doc))fail('Song changed elsewhere. Reload before editing.',409);
  if(!doc.cardsOnly)fail('Reviewed source timing is protected. Make a separate proposal.');
  const {editSectionPlan}=await import('./section-plan.mjs');
  const plan=row.sectionPlan??{version:1,locatorDigest:JSON.stringify(row.majors.map(m=>[m.t,m.name])),starts:row.story.sections.map(s=>({at:s.start,source:s.source||'detected',label:s.label||'',note:s.note||''}))};
  const oldStart=plan.starts[input.index]?.at;
  const placed=cardPlacements(doc.shotCards||[],row.majors,row.duration),merged=placed.find(p=>p.active&&Math.abs(p.t-oldStart)<.01)?.card;
  if(input.operation==='merge'&&merged&&merged.status!=='draft')fail('This card is reviewed. Keep it unchanged.');
  const sectionPlan=editSectionPlan(plan,{action:input.operation,time:input.time,index:input.index},row.duration,row.story.bpm);
  let cards=structuredClone(doc.shotCards||[]);
  if(input.operation==='split'){
   const added=sectionPlan.starts.find(s=>!plan.starts.some(p=>p.at===s.at));
   const previous=placed.filter(p=>p.active&&p.t<added.at).sort((a,b)=>a.t-b.t).at(-1)?.card;
   const inherited=previous?structuredClone(previous):{signature:false,rain:'auto',note:''};
   inherited.anchor={fallbackT:added.at};inherited.status='draft';inherited.source='manual';inherited.signature=false;inherited.updatedAt=new Date().toISOString();
   if(inherited.weather){inherited.weather.mist=!inherited.weather.mist;if(inherited.weather.mist)inherited.weather.overrides.mist=.25;else delete inherited.weather.overrides.mist;}
   if(inherited.orchestration)inherited.orchestration.lead=inherited.orchestration.lead==='key'?'air':'key';
   else inherited.rung=Math.max(1,Math.min(5,(inherited.rung||2)+(inherited.rung===5?-1:1)));
   validateCard(inherited);cards.push(inherited);
  }else if(merged)cards=cards.filter((_,i)=>i!==doc.shotCards.indexOf(merged));
  await atomicStoryboardWrite(row.file,{...doc,sectionPlan,shotCards:cards,weatherStale:true});
  const manifestFile=join(root,'.local-tracks/manifest.json'),manifest=await read(manifestFile);
  const entry=manifest.entries[row.selected.localId.slice(6)];if(entry){entry.storyboardStale=true;await atomicStoryboardWrite(manifestFile,manifest);}
  const {readLibrary,saveLibrary}=await import('./studio-library.mjs');const library=await readLibrary(root),tune=library.tracks.find(t=>t.id===row.id);if(tune){tune.shotCards=cards;tune.storyboardStale=true;await saveLibrary(library,root);}
  return {ok:true,sectionPlan};
 });
}
