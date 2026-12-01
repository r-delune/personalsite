// Provides weather workbench tooling.
import {applyCatalogueEdits,albumExperience} from './catalogue-apply.mjs';
import {privateFeed} from './studio-library.mjs';
import {albumSlug} from './showcase.mjs';
import {difference} from './vu-orchestration.mjs';
import {actLabels} from './section-plan.mjs';
import {readFile,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {loadAlbumBoard,storyboardDigest,cardPlacements,atomicStoryboardWrite,withStoryboardWrite,applyShotCards} from './album-storyboard.mjs';
import {packPrivateTimelines,packMarkers,faceTimeline,packSectionVisuals} from '../src/components/stage/orchestration.ts';
import {packWeather,settingsFromCard} from '../src/components/stage/weather-cards.ts';
import {saveWeatherAuthoring,saveSectionEdit} from './weather-authoring.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const optional=async(p,fallback)=>{try{return await read(p);}catch(e){if(e.code!=='ENOENT')throw e;return fallback;}};
export async function weatherCatalogue(root=process.cwd()){
 const library=await read(join(root,'.local-tracks/studio/library.json')),album=await read(join(root,'.local-tracks/authoring/album-vu.json')),published=await read(join(root,'src/fixtures/playable-tracks.json'));
 const edits=await optional(join(root,'inputs/catalogue-edits.json'),{albums:{}}),links=new Map();
 for(const album of Object.values(edits.albums||{}))for(const added of album.added||[])if(added.local?.localId)links.set(`site:${added.id}`,`local:${added.local.localId}`);
 const owner=publicId=>{const local=links.get(publicId);return local&&library.tracks.find(t=>t.selectedVersion?.localId===local||t.versions?.some(v=>v.localId===local))?.id;};
 const songs=library.tracks.map(t=>({id:t.id,title:t.title,localId:t.selectedVersion?.localId,aliases:published.filter(p=>owner(`site:${p.id}`)===t.id).map(p=>`site:${p.id}`),vu:album.runningOrder.indexOf(t.id),available:!!t.selectedVersion||published.some(p=>`site:${p.id}`===t.id||owner(`site:${p.id}`)===t.id)}));
 for(const p of published)if(!songs.some(t=>t.id===`site:${p.id}`||t.aliases.includes(`site:${p.id}`)))songs.push({id:`site:${p.id}`,title:`${p.title} (public · ${Math.floor(p.duration/60)}:${String(Math.floor(p.duration%60)).padStart(2,'0')})`,aliases:[],vu:-1,available:true});
 return songs.sort((a,b)=>(a.vu<0?999:a.vu)-(b.vu<0?999:b.vu)||a.title.localeCompare(b.title));
}
export async function weatherRow(id,root=process.cwd()){
 // Dev: a recording added to an album on the worksheet plays under its catalogue id; find its render by local id.
 if(id&&!id.includes(':')){try{const edits=JSON.parse(await readFile(join(root,'inputs/catalogue-edits.json'),'utf8'));for(const album of Object.values(edits.albums??{}))for(const entry of album.added??[])if(String(entry.id)===id&&entry.local?.localId){id=`local:${entry.local.localId}`;break;}}catch{}}
 const catalog=await weatherCatalogue(root),item=catalog.find(t=>t.id===id||t.localId===id||t.aliases.includes(id.startsWith('site:')?id:`site:${id}`));if(!item)throw Object.assign(Error('Unknown song'),{status:404});
 if(item.vu>=0)return (await loadAlbumBoard(root,'vu',{allowUnavailable:true})).rows.find(r=>r.id===item.id);
 const library=await read(join(root,'.local-tracks/studio/library.json')),tune=library.tracks.find(t=>t.id===item.id),selected=tune?.selectedVersion;
 const cache=join(root,'.local-tracks'),directory=join(cache,'authoring');let story,media,score;
 if(selected){
  const info=await stat(selected.sourcePath);if(info.size!==selected.bytes||Math.abs(info.mtimeMs-selected.mtimeMs)>.01)throw Object.assign(Error('Selected recording changed. Analyse it again in the studio.'),{status:409});
  const manifest=await read(join(cache,'manifest.json')),entry=manifest.entries[selected.localId.slice(6)];if(!entry)throw Object.assign(Error('Analyse this recording in the studio first.'),{status:409});
  story=await read(join(cache,'data',entry.key,'storyboard.json'));score=await read(join(cache,'data',entry.key,'score.json'));if(entry.sourceSha256!==selected.sha256||score.sourceSha256!==selected.sha256)throw Object.assign(Error('Selected analysis is stale. Analyse this recording first.'),{status:409});
  media={id:selected.localId,kind:'track',title:item.title,artist:'Roam',duration:selected.duration,src:`/__local-tracks/audio/${selected.localId.slice(6)}`,scoreUrl:`/__local-tracks/data/${selected.localId.slice(6)}/score.json`,artwork:'/poster/listen.avif',href:'/unreleased'};
 }else{
  const p=(await read(join(root,'src/fixtures/playable-tracks.json'))).find(p=>`site:${p.id}`===item.id||item.aliases.includes(`site:${p.id}`));if(!p)throw Object.assign(Error('Choose a recording for this song in the studio first.'),{status:409});
  story=await optional(join(cache,'weather-compiled',`${p.id}.json`),null)??await read(join(root,'public/data/storyboards',`${p.id}.json`));score=p.scoreUrl?await read(join(root,'public',p.scoreUrl)):null;media={...p,kind:'track'};
 }
 const files=(await readdir(directory)).filter(n=>n.endsWith('.json')&&!n.startsWith('album-'));let found;
 for(const name of files){const doc=await read(join(directory,name));if(doc.track?.stableId===item.id||selected&&doc.track?.id===selected.localId){found={file:join(directory,name),doc};break;}}
 const doc=found?.doc??{version:1,cardsOnly:true,track:{id:selected?.localId??item.id,stableId:item.id,slug:item.id.replace(':','-'),duration:media.duration},source:{...(selected?.sha256?{masterSha256:selected.sha256}:{})},shotCards:[]};
 return {id:item.id,title:item.title,selected,duration:media.duration,story,score,media,doc,cards:doc.shotCards||[],majors:doc.anchors?.map(a=>({name:a.name,t:a.seconds}))||[],file:found?.file??join(directory,`${item.id.replace(':','-')}.json`)};
}
export function weatherTimeline(row){
 const placements=cardPlacements(row.cards,row.majors,row.story.sections.at(-1).end);
 const timeline=[];let previous=null;for(const s of row.story.sections){const value=placements.find(p=>p.active&&Math.abs(p.t-s.start)<.01)?.card.weather??null;if(JSON.stringify(settingsFromCard(value))!==JSON.stringify(settingsFromCard(previous)))timeline.push({at:s.start,value});previous=value;}return timeline;
}
/** Private Vũ stories aim for 6 KiB but may reach 8 KiB when a track has many locator sections. */
export const PRIVATE_STORY_BYTES=8192;
export function privateWeatherStory(row){
 const base=structuredClone(row.story),peak=cardPlacements(row.cards,row.majors,row.duration??base.sections.at(-1).end).find(p=>p.active&&p.card.signature);
 if(peak&&row.structure?.peak==null){base.peakAt=peak.t;if(base.arc)base.arc.peak=peak.t;}
 const story=applyShotCards(base,row.cards,row.majors,row.settings);
 for(const section of story.sections){delete section.label;delete section.note;delete section.source;}
 const events=[];let previousEvent=-Infinity;
 for(const entry of row.cards.some(c=>c.source==='progression')?[]:row.orchestration?.rows||[]){
  if(!entry.gesture||events.length>=8)continue;
  const listed=entry.gesture.match(/(\d+):(\d+)/),expected=listed?Number(listed[1])*60+Number(listed[2]):entry.at;
  const at=row.doc.sourceTiming?expected*(row.duration/row.doc.sourceTiming.duration):expected;
  if(at<0||at>=row.duration||at-previousEvent<20)continue;
  const build=/build|inhale|acceleration/.test(entry.gesture.toLowerCase());
  events.push({time:at,at,source:'edited',minor:false,kind:build?'turn':'arrival',strength:row.settings?.peak==='full'?.65:.4,band:'low',from:'low',...(build?{lead:7}:{})});previousEvent=at;
 }
 if(events.length){story.markers=[...(story.markers||[]),...events.filter(e=>!story.markers?.some(m=>Math.abs(m.at-e.at)<2))].sort((a,b)=>a.at-b.at);}
 const generated=cardPlacements(row.cards,row.majors,row.duration??base.sections.at(-1).end).filter(p=>p.active&&p.card.source==='progression').sort((a,b)=>a.t-b.t);
 if(generated.length){
   story.progressionLooks=true;
   const peakCard=generated.find(p=>p.card.signature);
   if(peakCard){story.peakAt=peakCard.t;if(story.arc)story.arc.peak=peakCard.t;story.signature=peakCard.card.progression.signature??'none';story.signatureStrength=1;}
   else story.signature='none';
   for(const [index,p] of generated.entries()){
     const next=generated[index+1];
     if(p.card.progression.build&&next){
       const marker=story.markers?.find(m=>!m.minor&&Math.abs(m.at-next.t)<.01);
       const build={time:next.t,at:next.t,source:'edited',minor:false,kind:'arrival',strength:next.card.progression.hit||.15,band:'mid',from:'mid',lead:Math.max(.5,Math.min(40,next.t-p.t))};
       if(marker)Object.assign(marker,build);else{story.markers??=[];story.markers.push(build);story.markers.sort((a,b)=>a.at-b.at);}
     }
     if(!p.card.progression.hit||p.t===0)continue;
     story.hits=(story.hits||[]).filter(h=>Math.abs(h[0]-p.t)>.01);
     story.hits.push([p.t,p.card.progression.hit,1,1,.8,1]);
   }
   story.hits?.sort((a,b)=>a[0]-b[0]);
 }
 // Plan 40: HIT locators (moments) and THEME1-3 marks, by time. Private like the rest of the story.
 {const end=row.duration??story.sections.at(-1).end,s=row.structure;
  const moments=[...(s?.hits??[]),...(s?.majors??[]).filter(m=>m.hit)].map(m=>[m.t,1,m.theme??0]).filter(m=>m[0]>0&&m[0]<end).sort((a,b)=>a[0]-b[0]).slice(0,64);
  if(moments.length)story.moments=moments;
  const themes=[...(s?.majors??[]),...(s?.minors??[]),...(s?.hits??[])].filter(m=>m.theme).map(m=>s?.majors?.includes(m)&&!m.hit?[m.t,m.theme]:[m.t,m.theme,8]).filter(m=>m[0]>=0&&m[0]<end).sort((a,b)=>a[0]-b[0]).slice(0,32);
  if(themes.length)story.themes=themes;}
 const weather=weatherTimeline(row).map(entry=>({...entry,value:entry.value?{...entry.value,look:null}:null}));
 const faces=faceTimeline(cardPlacements(row.cards,row.majors,row.duration??row.media?.duration??story.sections.at(-1).end).filter(p=>p.active&&p.card.orchestration).sort((a,b)=>a.t-b.t).map(p=>({at:p.t,look:p.card.orchestration})));
 if(weather.length)story.weatherPacked=packWeather(weather);if(faces.length)story.faceScore=faces;
 // Diagnostic provenance and raw locator text stay in authoring/the board.
 if(story.arc)delete story.arc.minorSources;
 if(row.albumArc){const {index,range,curve,entry,exit,opening,closing,rising}=row.albumArc;story.albumArc={index,range,curve,entry,exit,opening,closing,rising};}
 if(row.particlePlan)story.particleCues=row.particlePlan.cues;
 if(row.worldKind){story.worldKind=row.worldKind.world;story.reveal=row.worldKind.reveal;}
 if(row.narrative){const n=row.narrative;story.sections.forEach((s,i)=>{const c=n.sections[i];s.pulse=c.pulse;if(c.snowStill)s.snowStill=true;if(c.reveal!=='none')s.reveal=c.reveal;});if(n.snowOnset)story.snowOnset=n.snowOnset;if(n.farGlobe!==undefined)story.farGlobe=n.farGlobe;if(n.tempo)story.tempo=n.tempo;if(n.bpm)story.bpm=n.bpm;}
 const tuningPlacements=cardPlacements(row.cards,row.majors,row.duration??story.sections.at(-1).end);
 const particleTuning=story.sections.map(section=>tuningPlacements.find(p=>p.active&&Math.abs(p.t-section.start)<.05)?.card.particleTuning??null);
 if(particleTuning.some(Boolean))story.particleTuning=particleTuning;
 if(row.deviceAudit)story.colourMoments=row.deviceAudit.flags.map(f=>f.beauty?1:f.peak?2:0);
 if(row.surfaceCues)story.surfaceCues=row.surfaceCues;
 if(row.musicCues)story.musicCues=row.musicCues;
 if(row.deviceRows){story.devices=row.deviceRows;story.deviceClock=row.deviceClock;story.deviceColours=row.deviceColours;story.evolution=row.evolution;}
 // [space, accent]; the rest of the world stays in authoring.
 if(row.world)story.worldView=[row.world.camera??1,row.world.stars??1];
 if(row.world)story.world=[row.world.space,row.world.accent];if(Number.isFinite(row.albumIntensity))story.intensity=row.albumIntensity;
 const compact=JSON.parse(JSON.stringify(story,(_key,value)=>typeof value==='number'?Math.round(value*1000)/1000:value));
 if(row.deviceClock)compact.deviceClock=row.deviceClock.map(n=>Math.round(n*1e8)/1e8);
 if(row.albumArc)compact.albumArc.range=row.albumArc.range.map(n=>Math.round(n*1e8)/1e8);
 // Same optional-field budget policy as the normal generator. Never thin
 // sections, saved weather, face pins, or structural arrivals to meet the cap.
 for(let i=compact.sections.length-1;i>=0&&Buffer.byteLength(JSON.stringify(compact))>6144;i--){
  if(!row.cards.some(c=>c.texture&&Math.abs(c.anchor.fallbackT-compact.sections[i].start)<.01))delete compact.sections[i].texture;
 }
 // These are the renderer defaults; omit only redundant flags, retaining
 // explicit authored colours, texture recipes and surface worlds.
 for(const section of compact.sections){if(section.rain==='auto')delete section.rain;}
 while(Buffer.byteLength(JSON.stringify(compact))>6144){
  let index=-1;compact.markers?.forEach((m,i)=>{if((m.minor||m.moment)&&(index<0||m.strength<compact.markers[index].strength))index=i;});
  if(index<0)break;compact.markers.splice(index,1);
 }
 if(Buffer.byteLength(JSON.stringify(compact))>6144&&compact.markers){compact.markersPacked=packMarkers(compact.markers);delete compact.markers;}
 const packed=Buffer.byteLength(JSON.stringify(compact))>6144?packPrivateTimelines(packSectionVisuals(compact)):compact;
 // Add catalogue metadata after existing compaction so it cannot thin any older visual data.
 if(row.techniqueScore)Object.assign(packed,row.techniqueScore);if(row.techniques?.length)packed.techniqueRows=row.techniques;
 return packed;
}
export function weatherView(row){
 const media=row.media??{id:row.selected.localId,kind:'track',title:row.title,artist:row.story.artist,duration:row.duration,src:`/__local-tracks/audio/${row.selected.localId.slice(6)}`,scoreUrl:`/__local-tracks/data/${row.selected.localId.slice(6)}/score.json`,artwork:'/artwork/optimized/vu.webp',href:'/unreleased'};
 const placements=cardPlacements(row.cards,row.majors,row.duration??media.duration),sectionCards=row.story.sections.map(s=>placements.find(p=>p.active&&Math.abs(p.t-s.start)<.01)?.card);
 const timeline=weatherTimeline(row);return {id:row.id,title:row.title,media:{...media,storyboardUrl:`/__lab/weather-workbench?id=${encodeURIComponent(row.id)}&story=1`},revision:storyboardDigest(row.doc),sections:row.story.sections.map((s,i)=>({...s,sameAsPrevious:i>0&&difference(sectionCards[i-1],sectionCards[i])<2,orchestration:row.cards.find(c=>Math.abs(c.anchor.fallbackT-s.start)<.01)?.orchestration,label:s.label||row.majors.find(m=>Math.abs(m.t-s.start)<.01)?.name||actLabels(row.story.sections.map(s=>s.start),media.duration)[i],source:s.source,note:s.note,weather:timeline.findLast(w=>w.at<=s.start)?.value??null,reviewed:row.cards.some(c=>c.status==='looks-right'&&Math.abs(c.anchor.fallbackT-s.start)<.01)}))};
}
export async function weatherWorkbench(req,res,url,root=process.cwd()){
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 if(req.method==='GET'){
  if(url.searchParams.has('album-arc')){const board=await loadAlbumBoard(root),input=await read(join(root,'inputs/vu-progressions.json'));return res.end(JSON.stringify({keyframes:input.album.keyframes,tracks:board.rows.map(row=>({id:row.id,range:row.albumArc.range,media:weatherView(row).media}))}));}

  if(url.searchParams.has('album')){
   const requested=url.searchParams.get('album');
   const edits=await read(join(root,'inputs/catalogue-edits.json'));
   const feed=applyCatalogueEdits(await privateFeed(await read(join(root,'src/content/showcase.json')),root),edits,{dev:true});
   const album=feed.albums.find(a=>a.name===requested||albumSlug(a.name)===requested);
   if(!album)throw Object.assign(Error('Album not found or has no playable tracks.'),{status:404});
   const media=await Promise.all(album.tracks.filter(t=>!t.name_only&&t.r2_url).map(async t=>{
    const row=await weatherRow(`site:${t.id}`,root);
    return {...weatherView(row).media,reviewId:row.id,href:`/music/${albumSlug(album.name)}`,experience:albumExperience(album.name,edits,{dev:true})};
   }));
   return res.end(JSON.stringify({media}));
  }
  if(!url.searchParams.has('id'))return res.end(JSON.stringify({songs:await weatherCatalogue(root)}));
  const row=await weatherRow(url.searchParams.get('id'),root);
  if(url.searchParams.get('story')==='1'){
   const story=privateWeatherStory(row);if(Buffer.byteLength(JSON.stringify(story))>PRIVATE_STORY_BYTES)throw Object.assign(Error('Weather storyboard exceeds 8 KiB. Reduce overrides.'),{status:422});
   return res.end(JSON.stringify(story));
  }
  return res.end(JSON.stringify(weatherView(row)));
 }
 if(req.method!=='POST'){res.statusCode=405;return res.end('{}');}
 if(req.headers.origin!==`http://${req.headers.host}`||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;return res.end('{}');}
 let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>32768){res.statusCode=413;return res.end('{}');}}
 const input=JSON.parse(raw);
 if(input.action==='album-curve'){
  const {prepareAlbumCurve}=await import('../src/components/stage/album-weather.ts');const fields=['p','wetness','haze','warmth','daylight'];
  if(!Array.isArray(input.keyframes)||input.keyframes.length>32)throw Error('Choose 2–32 album keyframes');prepareAlbumCurve(input.keyframes.map(k=>fields.map(f=>k[f])));
  if(input.keyframes[0].p!==0||input.keyframes.at(-1).p!==1)throw Error('Album curve must run from 0 to 1');
  const file=join(root,'inputs/vu-progressions.json'),recipe=await read(file);recipe.album={version:1,keyframes:input.keyframes.map(k=>Object.fromEntries(fields.map(f=>[f,k[f]])))};await atomicStoryboardWrite(file,recipe);return res.end(JSON.stringify({ok:true}));
 }
 if(input.action==='progressions'){const {rebuildProgressions}=await import('./progressions.mjs');return res.end(JSON.stringify(await rebuildProgressions({root,write:true,id:input.id,settings:input.settings,override:input.override,revision:input.revision})));}
 if(input.action==='progression-sheet'){const {progressionSheets}=await import('./progression-sheets.mjs');return res.end(JSON.stringify(await progressionSheets({root,id:input.id})));}
 if(input.action==='album-score'){const {albumScore}=await import('./vu-orchestration.mjs');return res.end(JSON.stringify(await albumScore({root,apply:input.apply===true,revision:input.revision})));}
 const row=await weatherRow(input.id,root);
 if(input.action==='section-edit')return res.end(JSON.stringify(await saveSectionEdit(row,input,root)));
 if(input.action==='save')return res.end(JSON.stringify(await saveWeatherAuthoring(row,input,root)));
 if(input.action==='rebuild'){
  // Existing generator, selected song only, no draft regeneration or source-card edits.
  const {makeStoryboard}=await import('./build-storyboards.mjs');
  return res.end(JSON.stringify(await withStoryboardWrite(root,async()=>{
   const fresh=await optional(row.file,row.doc);if(storyboardDigest(fresh)!==storyboardDigest(row.doc))throw Object.assign(Error('Song changed elsewhere. Reload before rebuilding.'),{status:409});
   const manifestFile=join(root,'.local-tracks/manifest.json'),manifest=await read(manifestFile),local=row.selected?.localId?.slice(6);if(local&&manifest.entries[local]?.sourceSha256!==row.score.sourceSha256)throw Object.assign(Error('Selected analysis changed. Reload before rebuilding.'),{status:409});
   if(local){const entry=manifest.entries[local],file=join(root,'.local-tracks/data',entry.key,'storyboard.json');
    const story=makeStoryboard({id:row.selected.localId,title:row.title,artist:row.story.artist,duration:row.duration,bpm:row.story.bpm,structure:row.structure,boundariesSec:row.story.sections.map(s=>s.start)},row.score,row.story.palette,{authoring:row.doc,sectionPlan:row.sectionPlan,albumTrack:row.settings});
    const {writeAnalysisBundle}=await import('./track-authoring.mjs');const key=storyboardDigest({previous:entry.key,authoring:row.doc,generator:'weather-workbench-v1'});const peaks=await read(join(root,'.local-tracks/data',entry.key,'peaks.json'));await writeAnalysisBundle(join(root,'.local-tracks'),key,{score:row.score,storyboard:story,peaks});entry.key=key;entry.storyboardStale=false;await atomicStoryboardWrite(manifestFile,manifest);
   }else{const story=makeStoryboard(row.media,row.score,row.story.palette,{authoring:row.doc});await atomicStoryboardWrite(join(root,'.local-tracks/weather-compiled',`${row.media.id}.json`),story);}
   await atomicStoryboardWrite(row.file,{...row.doc,weatherStale:false});
   const {readLibrary,saveLibrary}=await import('./studio-library.mjs');const library=await readLibrary(root),tune=library.tracks.find(t=>t.id===row.id);if(tune){tune.storyboardStale=false;await saveLibrary(library,root);}
   return {ok:true};
  })));
 }
 res.statusCode=400;res.end('{"error":"Unknown action"}');
}
