// Provides album arc tooling.
import {Color,SRGBColorSpace} from 'three';
import {prepareAlbumCurve,sampleAlbumCurve} from '../src/components/stage/album-weather.ts';
export function albumOrder(rows,library,edits){
 const order=edits?.albums?.['Vũ']?.trackOrder??[],added=edits?.albums?.['Vũ']?.added??[],result=[];
 for(const id of order){const local=added.find(a=>a.id===id)?.local?.localId;const tune=library.tracks.find(t=>t.id===`site:${id}`||local&&(t.selectedVersion?.localId===`local:${local}`||t.versions?.some(v=>v.localId===`local:${local}`)));const row=rows.find(r=>r.id===tune?.id);if(row&&!result.includes(row))result.push(row);}
 for(const row of rows)if(!result.includes(row))result.push(row);return result;
}
export function rawBoundaryLook(look,cover){
 const temperature={cool:-.5,warm:.6,amber:.9}[look.palette]??0;
 const colours=cover.map(hex=>{const c=new Color(hex),h=c.getHSL({h:0,s:0,l:0},SRGBColorSpace);c.setHSL(h.h,h.s*(look.palette==='dark'?.4:1),Math.max(.12,h.l-(look.palette==='dark'?.1:0)),SRGBColorSpace);return '#'+c.getHexString(SRGBColorSpace);});
 return [look.rain.amount,look.mist?.3:0,temperature,{far:0,mid:1,close:2}[look.camera],look.face==='off'?0:look.strength,...colours,look.daylight??.5];
}
/** Current catalogue order (including hidden aliases), selected durations; never persisted per track. */
export function albumContexts(rows,library,edits,input){
 if(!input.album)return {rows,contexts:new Map(),warnings:[]};
 const ordered=albumOrder(rows,library,edits),total=ordered.reduce((n,r)=>n+r.duration,0),curve=input.album.keyframes.map(k=>[k.p,k.wetness,k.haze,k.warmth,k.daylight]),plan=prepareAlbumCurve(curve),warnings=[];let elapsed=0;
 const contexts=new Map(),own=ordered.map(r=>{const s=input.tracks[r.id],p=input.progressions[s.progression];return {first:rawBoundaryLook(p.stages[(s.startStage??1)-1],r.doc.palette??r.palette),last:rawBoundaryLook(p.ending,r.doc.palette??r.palette),s};});
 for(const [i,row] of ordered.entries()){
  const start=elapsed/total;elapsed+=row.duration;const end=elapsed/total,entryVars=sampleAlbumCurve(plan,start),exitVars=sampleAlbumCurve(plan,end),previous=own[i-1]?.last??own[i].first;
  const mod=(look,vars,allowRain=true)=>[allowRain?Math.max(look[0],vars.wetness*.3):look[0],Math.max(look[1],vars.haze*.3),Math.max(-1,Math.min(1,look[2]+vars.warmth*.25)),look[3],look[4],look[5],look[6],look[7]];
  const entry=mod(previous,entryVars,own[i].s.progression!=='F'),exit=mod(own[i].last,exitVars,own[i].s.progression!=='F');
  contexts.set(row.id,{index:i,range:[start,end],curve,entry,exit,opening:Math.min(8,row.story.sections[0].end),closing:Math.min(8,row.duration-(row.story.sections.at(-1)?.start??0)),rising:own[i].s.progression==='F',entryVariables:entryVars,exitVariables:exitVars});
  if(i&&own[i-1].s.progression===own[i].s.progression&&(own[i-1].s.startStage??1)===(own[i].s.startStage??1)&&own[i-1].s.maxStage===own[i].s.maxStage&&own[i-1].s.reverse===own[i].s.reverse)warnings.push(`Adjacent ${row.title} shares a configured opening/peak; review its progression settings`);
 }
 // A shared seam: outgoing closing and incoming opening meet at exactly one state.
 for(let i=0;i+1<ordered.length;i++){const a=contexts.get(ordered[i].id),b=contexts.get(ordered[i+1].id);const midpoint=a.exit.map((v,k)=>k<5||k===7?(v+b.entry[k])*.5:v);a.exit=midpoint;b.entry=[...midpoint];}
 return {rows:ordered,contexts,warnings};
}
