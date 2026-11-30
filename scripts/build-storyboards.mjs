// Builds storyboards.
import {stripStoryboardNotes} from './storyboard-privacy.mjs';
import {stripWeather} from '../src/components/stage/weather-cards.ts';
import { applyShotCards, cardPlacements } from './album-storyboard.mjs';
import {resolveStructure,applyArcLadder} from './arc-ladder.mjs';
import surfaceMap from '../inputs/surface-worlds.json' with {type:'json'};
import {selectWorlds,validSurfaceOverrides} from './surface-worlds.mjs';
import {compileAuthoring,validateAuthoring} from './track-authoring.mjs';
import { scoreSections } from './director-score.mjs';
import signatureMap from '../inputs/signatures.json' with {type:'json'};
import { isSignature } from '../src/components/stage/signatures.ts';
import { MOODS, resolveMixMood } from '../src/components/stage/moods.ts';
import { makeJourney, packJourney } from './storyboard-journey.mjs';
import { detectMoments, leadsForSections } from './moments.mjs';
import { computeHits, applyHits, REFINED_FILE } from './section-hits.mjs';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const sharp=createRequire(require.resolve('astro/package.json'))('sharp');

export const round = (n) => Math.round(n * 100) / 100;
export function rgbHsl([r,g,b]) {
  [r,g,b] = [r,g,b].map(v=>v/255);
  const hi=Math.max(r,g,b), lo=Math.min(r,g,b), d=hi-lo, l=(hi+lo)/2;
  let h=0;
  if(d) h=hi===r ? ((g-b)/d+6)%6 : hi===g ? (b-r)/d+2 : (r-g)/d+4;
  return [h/6, d ? d/(1-Math.abs(2*l-1)) : 0, l];
}
export function mutedHex(rgb) {
  let [h,s,l]=rgbHsl(rgb); s=s>.025?Math.min(.545,Math.max(.38,s*1.25)):s; l=Math.max(.6,Math.min(.745,l));
  const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h*6)%2-1)), m=l-c/2;
  const values=h<1/6?[c,x,0]:h<2/6?[x,c,0]:h<3/6?[0,c,x]:h<4/6?[0,x,c]:h<5/6?[x,0,c]:[c,0,x];
  // Quantisation stays safely inside the requested limits.
  return '#'+values.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
}
export async function paletteFromArt(file) {
  try {
    const {data}=await sharp(file).resize(24,24,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
    // Two deterministic dominant quantised colour bins; ignore almost-black pixels.
    const bins=new Map();
    for(let i=0;i<data.length;i+=3) {
      const rgb=[data[i],data[i+1],data[i+2]];
      if(Math.max(...rgb)<28)continue;
      const key=rgb.map(v=>v>>5).join(',');
      const bin=bins.get(key)||{count:0,sum:[0,0,0]};
      bin.count++; rgb.forEach((v,j)=>bin.sum[j]+=v); bins.set(key,bin);
    }
    const ranked=[...bins.entries()].sort((a,b)=>b[1].count-a[1].count||a[0].localeCompare(b[0]));
    if(!ranked.length)throw new Error('No visible cover colours');
    const a=ranked[0][1];
    const b=ranked.find(([,bin])=>bin.sum.some((v,i)=>Math.abs(v/bin.count-a.sum[i]/a.count)>32))?.[1]||ranked[1]?.[1]||a;
    const palette=[a,b].map(bin=>mutedHex(bin.sum.map(v=>v/bin.count)));
    palette.shares=[round(a.count/(a.count+b.count)),round(b.count/(a.count+b.count))];
    return palette;
  } catch { return [[169,197,229],[160,128,181]].map(mutedHex); }
}
export function shotFor(energy, dominant, previous, counts = [0,0,0,0,0]) {
  const preferred=energy<.32?[4,0,3,2,1]:energy<.65?[0,3,2,4,1]:[1,2,3,0,4];
  if(dominant==='high')preferred.push(preferred.shift());
  // Balance all five views, retaining spectral/energy preference on ties.
  return preferred.filter(n=>n!==previous).sort((a,b)=>counts[a]-counts[b])[0];
}
export function validCueEdits(cues, duration = Infinity) {
  return cues?.version===1 && validSurfaceOverrides(cues.surfaceWorlds) && Array.isArray(cues.markers) && cues.markers.length<=200
    && (cues.signature===undefined||isSignature(cues.signature))
    && (cues.signatureStrength===undefined||(Number.isFinite(cues.signatureStrength)&&cues.signatureStrength>=0&&cues.signatureStrength<=1))
    && cues.markers.filter(m=>m.kind==='peak').length<=1
    && cues.markers.every(m=>Number.isFinite(m.at)&&m.at>=0&&m.at<duration
      && ['arrival','drop','shift','turn','peak'].includes(m.kind)
      && Number.isFinite(m.strength)&&m.strength>=0&&m.strength<=1
      && ['auto','edited'].includes(m.source));
}
export function preferredBeat(item, layers) {
  const beat=layers?.version===1&&layers.rateHz===10?layers.beat:null;
  const use=beat&&Number.isFinite(beat.bpm)&&beat.bpm>0&&Number.isFinite(beat.startSec)
    && Number.isFinite(beat.confidence)&&beat.confidence>=.4&&beat.confidence<=1;
  return {bpm:use?beat.bpm:Number.isFinite(item.bpm)&&item.bpm>0?item.bpm:null,
    beatStartAtSec:use?beat.startSec:item.beatStartAtSec||0,
    beatSource:use?'layers':'metadata'};
}
// Marker times remain authored; `at` is the nearest musical bar for reactions.
export function classifyMarker(before, after) {
  const change = (after.energy - before.energy) / Math.max(before.energy, .02);
  const dominant = v => ['low','mid','high'].reduce((a,b)=>v[b]>v[a]?b:a,'low');
  const from=dominant(before), band=dominant(after);
  const kind = (before.energy < .04 && after.energy >= .04) || change > .25 + 1e-9 ? 'arrival'
    : change < -.25 - 1e-9 ? 'drop' : from !== band ? 'shift' : 'turn';
  return {kind, strength:round(Math.min(1,Math.abs(change))), band, from};
}
export function markerPoints(item, score) {
  const clean = list => [...new Set((list || []).filter(n=>Number.isFinite(n)&&n>0&&n<item.duration))].sort((a,b)=>a-b);
  const chapters=clean(item.tracklist?.map(c=>c.at));
  const own=clean(item.boundariesSec), detected=clean(score?.boundaries);
  const isMix=item.kind==='mix'||item.id?.startsWith('mix:');
  const proposals=(item.suggestedCues||[]).filter(c=>Number.isFinite(c.at)&&c.at>0&&c.at<item.duration);
  if(isMix) {
    const internal=[...proposals.map(c=>({time:c.at,source:'suggested',minor:true,confidence:c.confidence??.5})),
      ...detected.filter(t=>!proposals.some(c=>Math.abs(c.at-t)<2)).map(time=>({time,source:'score',minor:true}))]
      .filter(m=>!chapters.some(t=>Math.abs(t-m.time)<2));
    return [...chapters.map(time=>({time,source:'chapter',minor:false})),...internal].sort((a,b)=>a.time-b.time);
  }
  if(chapters.length) return [
    ...chapters.map(time=>({time,source:'chapter',minor:false})),
    ...detected.filter(t=>!chapters.some(c=>Math.abs(c-t)<2)).map(time=>({time,source:'score',minor:true})),
  ].sort((a,b)=>a.time-b.time);
  const points=own.length?own:detected;
  const source=own.length?(item.boundariesSource==='manual'?'manual':'feed'):'score';
  return points.map(time=>({time,source,minor:false}));
}
function scoreMean(score, start, end) {
  const means={};
  for(const band of ['energy','low','mid','high']) {
    const data=score?.data?.[band] || [];
    const a=Math.max(0,Math.floor(start*4)), b=Math.min(data.length,Math.ceil(end*4));
    let sum=0; for(let i=a;i<b;i++)sum+=data[i]/255;
    means[band]=b>a?sum/(b-a):0;
  }
  return means;
}
/**
 * @param {any} item
 * @param {any} score
 * @param {string[]} palette
 * @param {{cues?: object|null, layers?: object|null, authoring?: any, albumTrack?: any, signature?:any, refinedHits?:any, surfaceLog?:any, surfaceSummary?:any, surfaceWorlds?:any, sectionPlan?:any, evidenceLog?:any}} [options]
 */
export function makeStoryboard(item, score, palette, options = {}) {
  if(options.authoring?.palette){validateAuthoring(options.authoring);palette=[...options.authoring.palette];}
  const {cues = null, layers = null}=options;
  const duration=item.duration;
  const locatorStructure=resolveStructure(item,options);
  if(locatorStructure)item={...item,boundariesSec:locatorStructure.majors.map(m=>m.t),boundariesSource:"locators"};
  let cardPoints=null;
  if(options.authoring?.cardsOnly&&!locatorStructure&&!options.sectionPlan&&!options.authoring.sectionPlan&&!cues&&options.authoring.shotCards?.length){
    const boundaries=cardPlacements(options.authoring.shotCards,locatorStructure?.majors??[],duration).filter(row=>row.active).map(row=>row.t);
    cardPoints=boundaries;
    item={...item,boundariesSec:boundaries,boundariesSource:'manual'};
  }
  const validScore=score?.version===1 && Math.abs(score.duration-duration)<=2 && score.rateHz===4;
  const scored=validScore ? score : null;
  if(cues && !validCueEdits(cues,duration))throw new Error(`Invalid cue edits for ${item.id}`);
  const mixMood=item.id?.startsWith("mix:")?resolveMixMood(item):null;
  let selected=cues?cues.markers.map(m=>({time:m.at,at:m.at,source:m.source,minor:false,kind:m.kind,strength:m.strength})).sort((a,b)=>a.at-b.at):locatorStructure?locatorStructure.majors.filter(m=>m.t>0).map(m=>({time:m.t,source:'feed',minor:false})):markerPoints(item,scored);
  if(mixMood&&cues)selected=[...selected,...markerPoints(item,scored).filter(m=>m.source==='chapter'&&!selected.some(c=>c.time===m.time)).map(m=>({...m,at:m.time}))].sort((a,b)=>a.time-b.time);
  const points=(options.sectionPlan??options.authoring?.sectionPlan)?.starts.map(s=>s.at)??cardPoints??(locatorStructure?locatorStructure.majors.map(m=>m.t):mixMood?(item.tracklist||[]).filter(c=>!c.suggested).map(c=>c.at):cues?selected.map(m=>m.at):selected.length?selected.filter(m=>!m.minor).map(m=>m.time):[duration/4,duration/2,duration*3/4]);
  const clean=[0,...[...new Set(points.filter(n=>Number.isFinite(n)&&n>0&&n<duration-.01))].sort((a,b)=>a-b),duration];
  const sections=[]; const shots=[]; let previous=-1; const poseCounts=[0,0,0,0,0];
  const {bpm,beatStartAtSec:origin,beatSource}=preferredBeat(item,layers);
  const bar=bpm?240/bpm:0;
  for(let i=0;i<clean.length-1;i++) {
    const start=clean[i], end=clean[i+1];
    const means={};
    for(const band of ['energy','low','mid','high']) {
      const a=Math.floor(start*4), b=Math.ceil(end*4); let sum=0, count=0;
      if(scored)for(let j=a;j<b&&j<scored.data[band].length;j++){sum+=scored.data[band][j]/255;count++;}
      means[band]=count?sum/count:band==='energy'?[.24,.43,.72,.3][i%4]:.3;
    }
    const dominant=['low','mid','high'].sort((a,b)=>means[b]-means[a])[0];
    sections.push({start:cues||mixMood?start:round(start),end:cues||mixMood?end:round(end),energy:round(means.energy),dominant});
    const pose=mixMood?MOODS[mixMood].poses[i%5]:shotFor(means.energy,dominant,previous,poseCounts); previous=pose; poseCounts[pose]++;
    const at=i===0?0:(cues||mixMood)?start:bar?Math.max(0,origin+Math.round((start-origin)/bar)*bar):start;
    shots.push({at:cues||mixMood?at:round(at),pose});
  }
  const markers=selected.map(m=>{
    const classified=classifyMarker(scoreMean(scored,m.time-8,m.time),scoreMean(scored,m.time,m.time+8));
    return cues?{...classified,...m}:{...m,...classified,strength:m.minor?Math.min(.15,(m.confidence??classified.strength)*.15):classified.strength,at:m.source==='chapter'?m.time:round(bar?Math.min(duration,Math.max(0,origin+Math.round((m.time-origin)/bar)*bar)):m.time)};
  }).sort((a,b)=>a.at-b.at||Number(a.minor)-Number(b.minor));
  // Moments: accents inside sections (entries, builds, breakdowns). They never
  // create sections or shots; builds that land on a section change lend it a lead-in.
  if(scored) {
    const sectionTimes=markers.filter(m=>!m.minor).map(m=>m.at);
    const leads=leadsForSections(scored,duration,sectionTimes);
    for(const m of markers)if(!m.minor&&leads.has(m.at)&&!m.lead)m.lead=leads.get(m.at);
    const validLayers=layers?.version===1&&layers.rateHz===10?layers:null;
    for(const m of detectMoments({score:scored,layers:validLayers,duration,bpm,beatStartAtSec:origin,sectionTimes:markers.map(m=>m.at)}))
      markers.push({time:m.at,source:'score',minor:false,...m});
    markers.sort((a,b)=>a.at-b.at||Number(a.minor)-Number(b.minor));
  }
  const peakOverride=locatorStructure?.peak ?? markers.find(m=>m.kind==='peak')?.at;
  // Moving ordinary cues must not move the automatically chosen climax.
  const peakAt=peakOverride ?? (cues ? makeStoryboard(item,score,palette,{layers}).peakAt : undefined);
  const build=makeJourney(scored,round(duration),sections,peakAt);
  scoreSections(sections,scored,item.releaseSlug||item.albumSlug||item.albums?.[0]?.href||item.href||item.slug||item.id||"unknown",build.peakAt,beatSource==='layers',options.evidenceLog);
  const chapterValues=[];
  const chapterStarts=[...new Set((item.tracklist||[]).filter(c=>!c.suggested).map(c=>c.at).filter(t=>t>=0&&t<duration))].sort((a,b)=>a-b);
  if(chapterStarts.length) {
    if(chapterStarts[0]!==0)chapterStarts.unshift(0);
    for(let i=0;i<chapterStarts.length;i++) {
      const start=chapterStarts[i],end=chapterStarts[i+1]??round(duration),length=end-start;
      const data=scored?{data:{energy:scored.data.energy.slice(Math.floor(start*4),Math.ceil(end*4))}}:null;
      const local=makeJourney(data,length,[{start:0,end:length*.8},{start:length*.8,end:length}]);
      chapterValues.push(...local.values);
    }
  }
  const slug=item.slug||item.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const signature=options.signature??cues?.signature??signatureMap[slug];
  if(signature!==undefined&&!isSignature(signature))throw new Error(`Invalid signature for ${item.id}`);
  const result={...(mixMood?{mood:mixMood}:{}),...(signature!==undefined?{signature}:{}),...(cues?.signatureStrength!==undefined?{signatureStrength:cues.signatureStrength}:{}),journey:packJourney([...build.values,...chapterValues]),journeyHz:1,peakAt:build.peakAt,resolveAt:round(build.resolveAt),...(chapterStarts.length?{chapterStarts}:{}),markers,version:1,title:item.title,artist:item.artist||'Roam',bpm,beatStartAtSec:origin,beatSource,palette,...(palette.shares?{paletteShares:palette.shares}:{}),sections,shots};
  // Section hits (D-085): precise strike times; onset-refined when cached.
  if(scored&&!mixMood)applyHits(result,computeHits(result,scored,options.refinedHits?.src===item.src?options.refinedHits:null));
  const surfaceReport=selectWorlds(result,scored,slug,options.surfaceWorlds??surfaceMap[slug]??'auto',cues?.surfaceWorlds,options.surfaceLog);
  options.surfaceSummary?.(surfaceReport);
  // Reviewed authoring composes before the additive ladder; it owns its sections.
  const authored=options.authoring&&!cues?compileAuthoring(options.authoring,result,score):result;
  applyArcLadder(authored,scored,locatorStructure,cues?'reviewed':locatorStructure?'locators':'inferred',cues?null:options.albumTrack);
  if(options.authoring?.shotCards&&!cues)applyShotCards(authored,options.authoring.shotCards,locatorStructure?.majors ?? options.authoring.anchors?.map(anchor=>({name:anchor.name,t:anchor.seconds})) ?? options.authoring.sectionPlan?.starts.filter(s=>s.source==='locators').map(s=>({name:s.label,t:s.at})) ?? [],options.albumTrack);
  if(cues?.signature!==undefined)authored.arc.signatureOverride=true;
  if(cues?.markers.some(m=>m.kind==='peak'))delete authored.arc.peakInferred;
  if(authored!==result) {
    while(Buffer.byteLength(JSON.stringify(authored))+1>=6144){const s=authored.sections.findLast(s=>s.texture&&!options.authoring.sections.some(a=>a.texture===s.texture));if(!s)throw Error('Authored ladder exceeds 6 KiB');delete s.texture;}
    return /** @type {Omit<typeof result,"sections"> & import("../src/components/stage/storyboard.ts").Storyboard & {arc: import("../src/components/stage/arc-ladder.ts").ArcPlan}} */(authored);
  }
  // Full suggestions remain in their sidecar/editor. Only optional internal
  // gestures may be pruned to honour the storyboard budget; never chapters.
  while(Buffer.byteLength(JSON.stringify(result))+1>=6144) {
    let weakest=-1;
    result.markers.forEach((m,i)=>{if(m.minor&&(weakest<0||m.strength<result.markers[weakest].strength))weakest=i;});
    if(weakest<0)result.markers.forEach((m,i)=>{if(m.moment&&(weakest<0||m.strength<result.markers[weakest].strength))weakest=i;});
    if(weakest<0)break;result.markers.splice(weakest,1);
  }
  // Long unscored mixes can exceed the budget after director textures are
  // added. Their per-release texture nudges are optional: the renderer already
  // derives a default from character. Preserve every authored chapter and shot.
  if(!scored)for(let i=result.sections.length-1;i>=0&&Buffer.byteLength(JSON.stringify(result))+1>=6144;i--)
    delete result.sections[i].texture;
  // These values match renderer defaults. Omit redundant fields to preserve
  // every authored chapter, shot and meaningful character/act within the budget.
  for(const section of result.sections) {
    if(Buffer.byteLength(JSON.stringify(result))+1<6144)break;
    if(section.act==='rise')delete section.act;
    if(!section.texture&&section.character===(section.energy<.3?'still':'flowing'))delete section.character;
  }
  for(let i=result.sections.length-1;i>=0&&Buffer.byteLength(JSON.stringify(result))+1>=6144;i--){
    if(!options.authoring?.shotCards?.some(c=>c.texture&&Math.abs(c.anchor.fallbackT-result.sections[i].start)<.01))delete result.sections[i].texture;
  }
  // Keep the established compiler shape for its un-authored JS callers.
  return /** @type {Omit<typeof result,"sections"> & import("../src/components/stage/storyboard.ts").Storyboard & {arc: import("../src/components/stage/arc-ladder.ts").ArcPlan}} */(result);
}
export async function buildStoryboards(root=process.cwd()) {
  const read=(f)=>JSON.parse(readFileSync(resolve(root,f),'utf8'));
  const items=[...read('src/fixtures/playable-tracks.json'),...read('src/fixtures/mixes.json').map(m=>({...m,artist:'Roam',artwork:m.cover,scoreUrl:m.score,boundariesSec:m.tracklist?.map(c=>c.at)||[]}))];
  mkdirSync(resolve(root,'public/data/storyboards'),{recursive:true});
  const outputs=[];
  for(const item of items) {
    if(!(item.duration>0))continue;
    let score=null;
    if(item.scoreUrl?.startsWith('/data/')&&existsSync(resolve(root,'public'+item.scoreUrl)))score=read('public'+item.scoreUrl);
    if(item.cueSuggestions?.startsWith('/data/')&&existsSync(resolve(root,'public'+item.cueSuggestions))) {
      const proposals=read('public'+item.cueSuggestions);
      if(!score||proposals.sourceSha256===score.sourceSha256)item.suggestedCues=proposals.cues;
    }
    const palette=await paletteFromArt(resolve(root,'public'+item.artwork));
    const key=item.id.replace(/[^a-zA-Z0-9_-]/g,'-');
    const optional=dir=>existsSync(resolve(root,`public/data/${dir}/${key}.json`))?read(`public/data/${dir}/${key}.json`):null;
    const refinedHits=existsSync(resolve(root,REFINED_FILE))?read(REFINED_FILE).tracks?.[item.id]??null:null;
    const output=JSON.stringify(stripStoryboardNotes(stripWeather(makeStoryboard(item,score,palette,{refinedHits,surfaceLog:entry=>{if(process.env.SURFACE_EVIDENCE==='1')console.log(JSON.stringify(entry));},cues:optional('cues'),layers:optional('layers'),evidenceLog:entry=>{if(process.env.DIRECTOR_EVIDENCE==='1')console.log(JSON.stringify({id:item.id,...entry}));}}))))+'\n';
    if(Buffer.byteLength(output)>=6144)throw new Error(`Storyboard ${item.id} exceeds 6 KiB; review source section count.`);
    const file=resolve(root,`public/data/storyboards/${item.id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`);
    outputs.push({file,output});
  }
  for(const {file,output} of outputs)if(!existsSync(file)||readFileSync(file,'utf8')!==output)writeFileSync(file,output);
  return items.length;
}
async function runStoryboardCli() {
  const albumIndex=process.argv.indexOf('--album');
  if(albumIndex>=0){
    const {draftAlbum}=await import('./storyboard-draft.mjs');
    console.log(JSON.stringify(await draftAlbum({slug:process.argv[albumIndex+1],apply:true,regenerate:false}),null,2));
  }else console.log(`Prepared ${await buildStoryboards()} storyboards.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  runStoryboardCli().catch(error=>{console.error(error);process.exitCode=1;});
}
