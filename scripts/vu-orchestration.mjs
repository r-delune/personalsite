// Provides vu orchestration tooling.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadAlbumBoard,cardPlacements,atomicStoryboardWrite,withStoryboardWrite,storyboardDigest,validateCard} from './album-storyboard.mjs';
import {normalizeAnchor} from './shot-cards.mjs';
import {validScoreLook} from '../src/components/stage/orchestration.ts';
import {quietSkyCards} from './quiet-skies.mjs';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const fail=(message,status=422)=>{throw Object.assign(Error(message),{status});};
const faceNames=['night-lights','iridescence','contours','ripples','vortex','cells','bands','x-ray','veins','terrain'];
const rainNames=['storm-wall','falling-in','lens-drops','after-rain','weeping','ash','veil'];
// Locator names identify musical sections across renders; proportional timing
// is only a fallback for rows whose locator is absent in the selected render.
export function timedScoreRows(row,track){
 return track.rows.map(score=>{
  const locator=row.majors.find(m=>normalizeAnchor(m.name)===normalizeAnchor(score.label));
  return {...score,requestedAt:score.at,at:locator?.t??(row.doc.sourceTiming?score.at*row.duration/row.doc.sourceTiming.duration:score.at)};
 });
}
export function difference(a,b){
 if(!a||!b)return 6;
 return Number(a.weather?.lines!==b.weather?.lines||a.orchestration?.stage!==b.orchestration?.stage)+Number(a.weather?.rain!==b.weather?.rain)+Number(a.weather?.mist!==b.weather?.mist)+Number(a.orchestration?.nextFace!==b.orchestration?.nextFace||a.orchestration?.fold!==b.orchestration?.fold)+Number(a.orchestration?.lead!==b.orchestration?.lead)+Number(a.rung!==b.rung)+Number(JSON.stringify(a.palette)!==JSON.stringify(b.palette))+Number(JSON.stringify([a.surface,a.texture])!==JSON.stringify([b.surface,b.texture]));
}
export function scoreLook(row,track,previous=null){
 const words=(row.lines+' '+row.weather+' '+row.face+' '+row.label).toLowerCase(),stages=[...row.lines.matchAll(/W([0-5])/g)].map(m=>Number(m[1]));
 const cleanFace=row.face.toLowerCase().replace(/night lights/g,'night-lights').replace(/x.ray/g,'x-ray');
 const faces=faceNames.filter(face=>cleanFace.includes(face)).sort((a,b)=>cleanFace.indexOf(a)-cleanFace.indexOf(b)),face=faces[0]||track.faces[0]||'terrain',nextFace=faces.at(-1)||face;
 let rain=rainNames.find(name=>row.weather.toLowerCase().replace(/after the rain/g,'after-rain').replace(/storm wall/g,'storm-wall').replace(/lens drops/g,'lens-drops').replace(/falling in/g,'falling-in').includes(name))||(/ember|ash/.test(row.weather)?'ash':'off');
 if(/rain stops|no rain|^off|dry/i.test(row.weather))rain='off';
 const endingMist=/mist only at ending/i.test(row.weather);
 const mist=endingMist?/volumnedown|exhale|ending/i.test(row.label):/mist|medium|heavy|light|low/.test(row.weather.split('·')[1]||'')&&!/off/.test(row.weather.split('·')[1]||'')||/after-rain/.test(row.weather);
 const family=track.family==='recap'?(/rivers/i.test(row.lines)?'rivers':/interference/i.test(row.lines)?'interference':/wake/i.test(row.lines)?'wake':/prism/i.test(row.lines)?'prism':'exhale'):track.family;
 const rung=Math.min(5,Math.max(1,Number(row.rung.match(/[1-5]/)?.[0]||2)));
 const look={stage:Math.min(track.maxStage,Math.max(0,...stages)),face,nextFace,strength:/half|dim|faint|soft/.test(words)?.4:track.fractal==='full'?1:.6,fold:/mandala/.test(words)?6:0,lead:/lead tone air/.test(words)?'air':'key',fractal:/W5|Mandelbrot|fractal/.test(row.lines+' '+row.face)?track.fractal:'none',gesture:row.gesture};
 const result={weather:{look:`Vũ · ${track.title} · ${row.label}`.slice(0,80),lines:/^off$/i.test(row.lines)?'off':family,rain,mist,overrides:{density:8+look.stage*3,flow:.15+look.stage*.08,glow:.15+look.stage*.08,...(mist?{mist:.35}:{}),...(rain!=='off'?{amount:/heav|storm/.test(words)?.65:.25}:{})}},orchestration:look,rung};
 // Extra locator sections inherit their score row, then make two explicit
 // differences. Neither an unimplemented wave stage nor prose counts as motion.
 if(previous&&difference(result,previous)<2){result.orchestration.lead=previous.orchestration?.lead==='air'?'key':'air';if(!endingMist){result.weather.mist=!previous.weather?.mist;if(result.weather.mist)result.weather.overrides.mist=.25;else delete result.weather.overrides.mist;}}
 if(!validScoreLook(result.orchestration))fail('Invalid generated score look');return result;
}
export function planTrack(row,track,availability={reviewedKills:{}}){
 const placements=cardPlacements(row.cards,row.majors,row.duration),cards=structuredClone(row.cards),changes=[],warnings=[],substitutions=[],mapping=[];
 const timed=timedScoreRows(row,track);
 for(const score of timed){const section=row.story.sections.reduce((best,s)=>Math.abs(s.start-score.at)<Math.abs(best.start-score.at)?s:best);mapping.push({label:score.label,listed:score.requestedAt,expected:score.at,actual:section.start,delta:section.start-score.at});if(Math.abs(section.start-score.at)>10)warnings.push({rule:0,id:row.id,message:`${score.label} lands ${Math.abs(section.start-score.at).toFixed(1)}s from its expected time`});}
 const peakRow=timed.find(score=>score.label==='PEAK'),peakStart=peakRow?row.story.sections.reduce((a,b)=>Math.abs(a.start-peakRow.at)<Math.abs(b.start-peakRow.at)?a:b).start:null;
 let previous=null;
 for(const section of row.story.sections){
  const placed=placements.find(p=>p.active&&Math.abs(p.t-section.start)<.01),old=placed?.card,ci=old?row.cards.indexOf(old):-1;
  if(old&&old.status!=='draft'){previous=old;continue;}
  const nearest=timed.reduce((best,s)=>Math.abs(s.at-section.start)<Math.abs(best.at-section.start)?s:best);
  let generated=scoreLook(nearest,track,previous);
  const words=(section.note||section.label||'').toLowerCase();
  if(/rain comes in/.test(words))generated.weather.rain='veil';
  if(/drums leave|\bbreak\b/.test(words)){generated.weather.lines='off';generated.orchestration.strength=.35;}
  if(/wall of noise|mental/.test(words))generated.weather.rain='storm-wall';
  for(const [key,value] of Object.entries({lines:generated.weather.lines,rain:generated.weather.rain,face:generated.orchestration.nextFace})){
   const replacement=availability.reviewedKills?.[value];if(!replacement)continue;
   if(key==='face')generated.orchestration.nextFace=replacement;else generated.weather[key]=replacement;substitutions.push({id:row.id,at:section.start,from:value,to:replacement});
  }
  const locator=row.majors.find(m=>Math.abs(m.t-section.start)<.01)?.name;
  const card={...(old||{}),anchor:{...(old?.anchor||{}),fallbackT:section.start,...(locator?{locator:normalizeAnchor(locator)}:{})},signature:section.start===peakStart&&row.settings.peak!=='none',rain:'auto',note:section.note||old?.note||nearest.face,status:'draft',source:'score',updatedAt:old?.updatedAt||'2026-11-21T00:00:00.000Z',...generated};
  // Idempotent plans do not invent new timestamps or rewrite protected cards.
  try{validateCard(card);}catch(error){throw Error(`${row.title} at ${section.start}: ${error.message} ${JSON.stringify(card)}`);}if(ci>=0)cards[ci]=card;else cards.push(card);if(JSON.stringify(card)!==JSON.stringify(old))changes.push({at:section.start,label:section.label||nearest.label,kind:old?'replace draft':'add',index:ci>=0?ci:cards.length-1});previous=card;
 }
 const quiet=quietSkyCards(row,cards);
 for(const conflict of quiet.conflicts)warnings.push({rule:11,id:row.id,message:`${conflict.at}s: ${conflict.reason}`});
 // Count only cards whose settled (post quiet-skies) bytes differ from the input, so a re-run is idempotent.
 const settled=[];
 quiet.cards.forEach((card,i)=>{
  if(JSON.stringify(card)===JSON.stringify(row.cards[i]))return;
  const planned=changes.find(c=>c.index===i);
  settled.push(planned?{at:planned.at,label:planned.label,kind:planned.kind}:{at:card.anchor?.fallbackT,kind:'quiet skies'});
 });
 return {doc:{...row.doc,shotCards:quiet.cards,sectionPlan:row.sectionPlan??row.doc.sectionPlan,weatherStale:settled.length?true:row.doc.weatherStale},changes:settled,warnings,mapping,substitutions};
}
const rainStep=card=>({off:0,'after-rain':0,ash:0,'lens-drops':1,weeping:1,veil:1,'falling-in':2,'storm-wall':3}[card?.weather?.rain||'off']??0);
export function orchestrationWarnings(album,rows){
 const warnings=[],report=(rule,id,message)=>warnings.push({rule,id,message,overrideReason:album.album.ruleOverrides[String(rule)]||''});
 let previous;
 for(const row of rows){
  const active=cardPlacements(row.cards,row.majors,row.duration).filter(p=>p.active).sort((a,b)=>a.t-b.t).map(p=>p.card);
  for(let i=1;i<active.length;i++)if(difference(active[i-1],active[i])<2)report(8,row.id,`${active[i].anchor.locator||active[i].anchor.fallbackT}: same as previous`);
  const track=album.orchestration?.tracks?.[row.id],closer=album.orchestration?.tracks?.[album.runningOrder.at(-1)];
  if(track&&closer&&track.maxStage>closer.maxStage)report(9,row.id,'Wave depth exceeds the closer');
  if(active.some(c=>c.orchestration?.stage===5&&c.orchestration?.strength>.8&&row.settings.peak!=='full'))report(9,row.id,'Soft peak exceeds reduced W5 strength');
  if(previous&&active.length&&Math.abs(rainStep(previous)-rainStep(active[0]))>1)report(10,row.id,'Weather handover differs by more than one step');
  previous=active.at(-1);
 }
 return warnings;
}
export async function albumScore({root=process.cwd(),apply=false,revision}={}){
 return withStoryboardWrite(root,async()=>{
  const board=await loadAlbumBoard(root),score=await read(join(root,'inputs/vu-orchestration.json'));
  const current=storyboardDigest({album:board.album,rows:board.rows.map(r=>({id:r.id,doc:r.doc,selected:r.selected.sha256,project:r.project?.sha256})),score});
  if(apply&&revision!==current)fail('Album changed since the dry run. Preview again.',409);
  const planned=board.rows.map(row=>({...row,proposal:planTrack(row,score.tracks[row.id],score.availability)}));
  const album={...board.album,orchestration:score};
  const warnings=[...planned.flatMap(r=>r.proposal.warnings),...orchestrationWarnings(album,planned.map(r=>({...r,cards:r.proposal.doc.shotCards})))];
  const report={revision:current,apply,tracks:planned.map(r=>({id:r.id,title:r.title,changes:r.proposal.changes,mapping:r.proposal.mapping,substitutions:r.proposal.substitutions})),warnings,unavailable:score.availability};
  if(!apply)return report;
  const {privateWeatherStory}=await import('./weather-workbench.mjs');
  const {validStoryboard}=await import('../src/components/stage/storyboard.ts');
  const {unpackPrivateStory}=await import('../src/components/stage/orchestration.ts');
  for(const row of planned){const story=privateWeatherStory({...row,cards:row.proposal.doc.shotCards});if(Buffer.byteLength(JSON.stringify(story))>8192||!validStoryboard(unpackPrivateStory(story)))fail(`Invalid or oversized private score for ${row.title}`);}
  const writes=[...planned.filter(r=>r.proposal.changes.length).map(r=>({file:r.file,doc:r.proposal.doc,old:r.doc})),{file:join(root,'.local-tracks/authoring/album-vu.json'),doc:album,old:board.album}];
  const written=[];try{for(const item of writes){await atomicStoryboardWrite(item.file,item.doc);written.push(item);}}catch(error){for(const item of written.reverse())await atomicStoryboardWrite(item.file,item.old);throw error;}
  const {readLibrary,saveLibrary}=await import('./studio-library.mjs');const library=await readLibrary(root);
  for(const row of planned){const tune=library.tracks.find(t=>t.id===row.id);if(tune&&row.proposal.changes.length){tune.shotCards=row.proposal.doc.shotCards;tune.storyboardStale=true;}}
  await saveLibrary(library,root);
  const manifestFile=join(root,'.local-tracks/manifest.json'),manifest=await read(manifestFile);
  for(const row of planned)if(row.proposal.changes.length&&manifest.entries[row.selected.localId.slice(6)])manifest.entries[row.selected.localId.slice(6)].storyboardStale=true;
  await atomicStoryboardWrite(manifestFile,manifest);
  return report;
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=await albumScore({apply:process.argv.includes('--apply'),revision:process.argv.find(a=>a.startsWith('--revision='))?.slice(11)});console.log(JSON.stringify(report,null,2));
}
