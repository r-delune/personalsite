import {REVEALS} from './worlds.ts';
import {FACES,faceId} from './faces.ts';
import {locatorBlend,LOCATOR_LEAD} from './section-transition.ts';
export interface ScoreLook {stage:number;face:string;nextFace:string;strength:number;fold:number;lead:'key'|'air';fractal:'none'|'brief'|'soft'|'full';gesture:string}
export function validScoreLook(v:unknown):v is ScoreLook{
 const s=v as ScoreLook;return !!s&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=5&&(FACES as readonly string[]).includes(s.face)&&(FACES as readonly string[]).includes(s.nextFace)&&Number.isFinite(s.strength)&&s.strength>=0&&s.strength<=1&&[0,3,5,6,8,12].includes(s.fold)&&['key','air'].includes(s.lead)&&['none','brief','soft','full'].includes(s.fractal)&&typeof s.gesture==='string'&&s.gesture.length<=2000&&Object.keys(s).every(k=>['stage','face','nextFace','strength','fold','lead','fractal','gesture'].includes(k));
}
export type FaceTimeline=number[][];
/** A compact private projection: time, two face IDs, strength, fold, lead. */
export function faceTimeline(rows:{at:number;look:ScoreLook}[]):FaceTimeline{return rows.map(({at,look})=>[at,faceId(look.face),faceId(look.nextFace),look.strength,look.fold,look.lead==='air'?1:0]);}
export function sampleFaces(timeline:FaceTimeline,time:number,settle=false){
 const i=timeline.findLastIndex(row=>row[0]-(settle?0:LOCATOR_LEAD)<=time);if(i<0)return null;
 const row=timeline[i],previous=timeline[Math.max(0,i-1)],mix=locatorBlend(time-row[0],settle);
 return {a:previous[2],b:row[2],mix,strength:previous[3]+(row[3]-previous[3])*mix,fold:row[4],lead:row[5]};
}
const KINDS=['arrival','drop','shift','turn','peak'],BANDS=['low','mid','high'],SOURCES=['manual','feed','score','chapter','suggested','auto','edited'],MOMENTS=['entry','build','breakdown'];
const ACTS=['intro','rise','peak','release','outro'],CHARACTERS=['still','flowing','driving','bright','deep'];
export function packMarkers(markers:any[]):any[][]{return markers.map(m=>[m.at,KINDS.indexOf(m.kind),m.strength,BANDS.indexOf(m.band),BANDS.indexOf(m.from),m.minor?1:0,SOURCES.indexOf(m.source),m.time,m.lead??null,m.moment?MOMENTS.indexOf(m.moment):null,m.confidence??null]);}
export function unpackPrivateStory(story:any):any{
 if(!story?.markersPacked&&!story?.sectionVisuals&&!story?.weatherRows&&!story?.faceRows&&!story?.sectionRows)return story;
 const result={...story};
 if(story.sectionRows){if(!Array.isArray(story.sectionRows)||story.sectionRows.length>64||story.sectionRows.some((r:any)=>!Array.isArray(r)||r.length<2||r.length>5||!r.slice(0,2).every(Number.isFinite)||r[2]!=null&&!Number.isFinite(r[2])||r.slice(3).some((v:any)=>v!=null&&v!==0&&v!==1)))throw Error('Invalid compact sections');result.sections=story.sectionRows.map((r:any[])=>({start:r[0],end:r[1],...(r[2]!=null?{energy:r[2]}:{}),...(r[3]!=null?{break:!!r[3]}:{}),...(r[4]!=null?{pulse:!!r[4]}:{})}));delete result.sectionRows;}

 for(const [rows,keys,target] of [['weatherRows','weatherKeys','weatherPacked'],['faceRows','faceKeys','faceScore']])if(story[rows]){
  if(!Array.isArray(story[rows])||!Array.isArray(story[keys])||story[rows].length>64||story[keys].length>64)throw Error('Invalid indexed timeline');
  result[target]=story[rows].map((row:any[])=>{if(row.length!==2||!Number.isInteger(row[1])||!Array.isArray(story[keys][row[1]]))throw Error('Invalid timeline reference');return [row[0],...story[keys][row[1]]];});delete result[rows];delete result[keys];
 }
 if(story.lookKeys&&story.sectionVisuals){result.sectionVisuals=story.sectionVisuals.map((r:any[])=>{const row=[...r];if(typeof row[0]==='number'){if(!story.lookKeys[row[0]])throw Error('Invalid look reference');row[0]=story.lookKeys[row[0]];}return row;});delete result.lookKeys;}

 if(result.sectionVisuals){
  if(!Array.isArray(result.sectionVisuals)||result.sectionVisuals.length!==result.sections?.length)throw Error('Invalid section visuals');
  result.sections=result.sections.map((s:any,i:number)=>{
   const row=result.sectionVisuals[i];if(!Array.isArray(row)||row.length>14||row[13]!=null&&![0,1].includes(row[13])||[[5,BANDS.length],[6,ACTS.length],[8,CHARACTERS.length],[12,REVEALS.length]].some(([i,n])=>row[i]!=null&&(!Number.isInteger(row[i])||row[i]<0||row[i]>=n)))throw Error('Invalid section visual row');
   const rain=Array.isArray(row[4])?{amount:row[4][0],wind:row[4][1],arrive:row[4][2]===1}:row[4];
   if(Array.isArray(row[4])&&(row[4].length!==3||![0,1].includes(row[4][2])))throw Error('Invalid particle rain row');
   return {...s,...(row[0]!=null?{look:Array.isArray(row[0])?{palette:row[0]}:row[0]}:{}),...(row[1]!=null?{surface:row[1]}:{}),...(row[2]!=null?{texture:row[2]}:{}),...(row[3]!=null?{signature:row[3]}:{}),...(rain!=null?{rain}:{}),...(row[5]!=null?{dominant:BANDS[row[5]]}:{}),...(row[6]!=null?{act:ACTS[row[6]]}:{}),...(row[7]!=null?{rung:row[7]}:{}),...(row[8]!=null?{character:CHARACTERS[row[8]]}:{}),...(row[9]!=null?{backlight:row[9]}:{}),...(row[10]!=null?{wind:row[10]}:{}),...(row[11]!=null?{rays:row[11]}:{}),...(row[12]!=null?{reveal:REVEALS[row[12]]}:{}),...(row[13]!=null?{snowStill:!!row[13]}:{})};
  });delete result.sectionVisuals;
 }
 if(story.markersPacked){result.markers=story.markersPacked.map((r:any[])=>({at:r[0],kind:KINDS[r[1]],strength:r[2],band:BANDS[r[3]],from:BANDS[r[4]],minor:r[5]===1,source:SOURCES[r[6]],time:r[7],...(r[8]!==null?{lead:r[8]}:{}),...(r[9]!==null?{moment:MOMENTS[r[9]]}:{}),...(r[10]!==null?{confidence:r[10]}:{})}));delete result.markersPacked;}
 return result;
}
/** Lossless local transport only. Authoring keeps readable, named controls. */
export function packSectionVisuals(story:any):any{
 const result=structuredClone(story),rows:any[]=[];
 for(const section of result.sections){
  const look=section.look&&Object.keys(section.look).length===1?section.look.palette:section.look;
  const rain=section.rain&&typeof section.rain==='object'?[section.rain.amount,section.rain.wind,section.rain.arrive?1:0]:section.rain;
  const row=[look??null,section.surface??null,section.texture??null,section.signature??null,rain??null,section.dominant===undefined?null:BANDS.indexOf(section.dominant),section.act===undefined?null:ACTS.indexOf(section.act),section.rung??null,section.character===undefined?null:CHARACTERS.indexOf(section.character),section.backlight??null,section.wind??null,section.rays??null,section.reveal===undefined?null:REVEALS.indexOf(section.reveal),section.snowStill===undefined?null:Number(section.snowStill)];
  while(row.length&&row.at(-1)===null)row.pop();rows.push(row);
  for(const key of ['look','surface','texture','signature','rain','dominant','act','rung','character','backlight','wind','rays','reveal','snowStill'])delete section[key];
 }
 result.sectionVisuals=rows;return result;
}

/** Lossless dictionaries keep resolved local timelines inside the existing 6 KiB contract. */
export function packPrivateTimelines(story:any){
 let result=structuredClone(story);
 for(const [target,keys,rows] of [['weatherPacked','weatherKeys','weatherRows'],['faceScore','faceKeys','faceRows']])if(result[target]){
  const pool:any[]=[],index=new Map<string,number>();const timeline=result[target].map((r:number[])=>{const key=JSON.stringify(r.slice(1));if(!index.has(key)){index.set(key,pool.length);pool.push(r.slice(1));}return [r[0],index.get(key)];});
  const next={...result,[keys]:pool,[rows]:timeline};delete next[target];if(JSON.stringify(next).length<JSON.stringify(result).length)result=next;
 }
 if(result.sectionVisuals){const pool:any[]=[],index=new Map<string,number>();const rows=result.sectionVisuals.map((r:any[])=>{const row=[...r];if(row[0]!=null){const key=JSON.stringify(row[0]);if(!index.has(key)){index.set(key,pool.length);pool.push(row[0]);}row[0]=index.get(key);}return row;});const next={...result,sectionVisuals:rows,lookKeys:pool};if(JSON.stringify(next).length<JSON.stringify(result).length)result=next;}
 if(result.sectionVisuals&&result.sections.every((s:any)=>Object.keys(s).every(k=>['start','end','energy','break','pulse'].includes(k)))){const rows=result.sections.map((s:any)=>{const r=[s.start,s.end,s.energy??null,s.break==null?null:Number(s.break),s.pulse==null?null:Number(s.pulse)];while(r.length>2&&r.at(-1)===null)r.pop();return r;});const next={...result,sectionRows:rows};delete next.sections;if(JSON.stringify(next).length<JSON.stringify(result).length)result=next;}
 return result;
}
