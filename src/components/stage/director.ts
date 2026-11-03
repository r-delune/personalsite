import type { Storyboard, Character, Marker } from './storyboard.ts';
import { sectionEaseSeconds } from './coupling.ts';
import { MOODS } from './moods.ts';
import { prepareSignature } from './signatures.ts';
import { commitCurve } from './section-hits.ts';
export const CHARACTERS: Character[]=['still','flowing','driving','bright','deep'];
export const TEXTURES: Record<Character,readonly number[]>={still:[.15,.05,.55,.35,.2],flowing:[.45,.25,.35,.45,.3],driving:[.75,.7,.15,.3,.5],bright:[.5,.35,.25,.8,.25],deep:[.35,.45,.6,.2,.45]};
export const GESTURES=['glint','swell','ribbon','gather','release','settle','cut','climax'] as const;
export type Gesture=typeof GESTURES[number];
const ACT={intro:.6,rise:.85,peak:1,release:.75,outro:.5};
const ATTACK=[.08,.25,.6,0,.06,1.5,0,.2];
const HOLD=[.4,.6,1.5,0,.2,0,0,0];
const RELEASE=[1.2,2.5,3,0,2,2,0,8];
const COOLDOWN=[3,6,8,0,8,0,0,0];
export interface DirectorFrame {
  texture:Float32Array; channels:Float32Array; hero:number; act:number;
  /** Absolute gains reserved for optional, unapproved transient preview. */
  budget:number;
  pressure:number;
  section:number;
  /** kind, amount, entrance flourish, spatial spread, body reveal, section. */
  surface:Float32Array;
}
export interface WorldWindow {kind:number;strength:number;start:number;at:number;holdEnd:number;end:number;section:number}
interface Window { start:number; at:number; end:number; kind:number; amplitude:number; budget:boolean; merged:boolean }
export interface DirectorPlan {
  worlds:WorldWindow[]; stormStart:number; stormEnd:number;
  story:Storyboard; markers:Marker[]; windows:Window[]; prefixEnd:Float64Array;
  textures:Float32Array[]; acts:Float32Array; fades:Float32Array; leads:Float32Array;
  layers:Float32Array; drops:Float32Array; bands:Float32Array; angles:Float32Array;
  /** Section hit time per section (NaN when the section has none, D-085). */
  hits:Float64Array;
}
function writeSurface(out:DirectorFrame,kind:number,amount:number,flourish:number,spread:number,body:number,section:number){const f=out.surface;f[0]=kind;f[1]=amount;f[2]=flourish;f[3]=spread;f[4]=body;f[5]=section;}
export const createDirectorFrame=():DirectorFrame=>({texture:new Float32Array(5),channels:new Float32Array(8),hero:-1,act:1,budget:0,pressure:0,section:0,surface:new Float32Array(6)});
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function sectionAt(story:Storyboard,t:number) {
  let lo=0,hi=story.sections.length;
  while(lo+1<hi){const m=(lo+hi)>>>1;if(story.sections[m].start<=t)lo=m;else hi=m;}
  return lo;
}
export function prepareDirector(story:Storyboard):DirectorPlan {
  const windows:Window[]=[],last=new Float64Array(8).fill(-Infinity);
  const textures=story.sections.map(s=>Float32Array.from(s.texture??TEXTURES[s.character??(s.energy<.3?'still':'flowing')]));
  const acts=Float32Array.from(story.sections,s=>ACT[s.act??'rise']);
  const fades=Float32Array.from(story.sections,s=>sectionEaseSeconds(s.end-s.start));
  const leads=new Float32Array(story.sections.length);
  const markers=[...(story.markers??[])].sort((a,b)=>a.at-b.at);
  const layers=new Float32Array(markers.length),drops=new Float32Array(markers.length),bands=new Float32Array(markers.length*3),angles=new Float32Array(markers.length);
  let layer=0,drop=0,angle=0,band=0,left=0,bandStrength=0;
  const hitTimes=(story.hits??[]).map(h=>h[0]);
  const hits=Float64Array.from(story.sections,(s,i)=>i>0&&story.hits?.some(h=>h[5]===1&&Math.abs(h[0]-s.start)<.01)?s.start:NaN);
  const add=(kind:number,at:number,amplitude:number,lead=0,end?:number,merged=false)=>{
    // A section hit owns its moment: accents and the build's landing gust merge into it.
    if((kind<=2&&hitTimes.some(h=>Math.abs(h-at)<=2))||(kind===4&&hitTimes.some(h=>Math.abs(h-at)<=.5)))return;
    if(at-last[kind]<COOLDOWN[kind])return;
    last[kind]=at;
    windows.push({kind,at,start:at-lead,end:end??at+ATTACK[kind]+HOLD[kind]+RELEASE[kind],amplitude,budget:false,merged});
  };
  for(let i=0;i<markers.length;i++) {
    const m=markers[i],sec=sectionAt(story,m.at),s=story.sections[sec];
    angle+=m.strength*(m.minor?.25:1);
    if(!m.minor) {
      const w=m.moment?.5:1;
      if(m.kind==='arrival'){layer=Math.min(4,layer+m.strength*w);drop*=1-m.strength;}
      if(m.kind==='drop'){layer*=1-m.strength*w;drop=m.strength*(m.moment?.7:1);}
      if(m.kind==='peak'){layer=Math.max(layer,4*m.strength);drop*=1-m.strength;}
      if(m.kind==='shift'||m.moment==='entry'&&m.band!==m.from){band=m.band==='low'?1:m.band==='mid'?2:3;left=m.from==='low'?1:m.from==='mid'?2:3;bandStrength=m.strength*(m.moment?.6:1);}
    }
    layers[i]=layer;drops[i]=drop;angles[i]=angle;bands.set([band,left,bandStrength],i*3);
    if(!m.strength)continue;
    let at=m.at;
    if(s.pulse&&story.bpm){const beat=60/story.bpm,origin=story.beatStartAtSec??0,snap=origin+Math.round((at-origin)/beat)*beat;if(Math.abs(snap-at)<=.06)at=snap;}
    const amp=m.strength*(m.confidence??1)*acts[sec]*(story.mood?MOODS[story.mood].dust:1)*(m.minor?.25:1);
    const boundary=story.sections.findIndex((s,j)=>j>0&&Math.abs(s.start-at)<=2);
    const merged=boundary>=0;
    // Merged events keep their signature; a single cut window owns amplitude.
    if(m.lead) {
      if(at-last[4]<8)continue;
      add(3,at,amp,m.lead,at,merged);add(4,at,amp,0,undefined,merged);
      if(merged){fades[boundary]=m.lead;leads[boundary]=m.lead;}
    } else if(m.moment==='breakdown'||m.kind==='drop') {
      const next=markers.slice(i+1).find(n=>n.kind==='arrival'||n.kind==='peak');
      add(5,at,amp,0,(next?.at??story.sections.at(-1)!.end)+2,merged);
    } else if(m.kind!=='peak')add(m.band==='high'?0:m.band==='low'?1:2,at,amp,0,undefined,merged);
  }
  story.sections.forEach((s,i)=>{if(i>0&&!windows.some(w=>w.merged&&Math.abs(w.at-s.start)<=2))add(6,s.start,acts[i],0,s.start+fades[i]);});
  if(story.peakAt!==undefined)add(7,story.peakAt,markers.find(m=>m.kind==='peak')?.strength??1);
  windows.sort((a,b)=>a.start-b.start||a.kind-b.kind);
  // Reserve at most one <=3 s budget slot in any rolling eight seconds.
  let budgetEnd=-Infinity;
  for(const w of [...windows].sort((a,b)=>a.at-b.at||b.amplitude-a.amplitude)) {
    if([0,1,4].includes(w.kind)&&w.at>=budgetEnd){w.budget=true;budgetEnd=w.at+8;}
  }
  let end=-Infinity;
  const prefixEnd=Float64Array.from(windows,w=>end=Math.max(end,w.end));
  const signature=prepareSignature(story);
  const stormStart=signature?.kind==='storm'?signature.at-signature.lead:story.peakAt??Infinity;
  const stormEnd=(signature?.kind==='storm'?signature.at:story.peakAt??Infinity)+8;
  const worlds:WorldWindow[]=[];
  for(let i=0;i<story.sections.length;i++) {
    const s=story.sections[i],v=s.surface;if(!v?.[0])continue;
    const [kind,rawStrength,lead,hold,release]=v;
    const strength=rawStrength*(story.mood==='drift'?.7:1);
    let at=Number.isNaN(hits[i])?s.start:hits[i],start=at-lead;
    // Inscription assembly owns chapter starts. Its first hold frame admits a world.
    if(story.chapterStarts?.some(t=>Math.abs(t-s.start)<.01)) {start=s.start+2.2;at=start+lead;}
    if(start<4.2&&at>=2){start=4.2;at=start+lead;}
    // Entrance intervals must be wholly outside the climax / storm window.
    if(start<stormEnd&&at>=stormStart){start=stormEnd;at=start+lead;}
    const end=Math.min(s.end,at+hold+release),holdEnd=Math.max(at,end-release);
    if(end<=at)continue;
    while(worlds.length&&worlds[worlds.length-1].end>start){
      const previous=worlds[worlds.length-1],tail=previous.end-previous.holdEnd;
      previous.end=start;previous.holdEnd=Math.max(previous.at,Math.min(previous.holdEnd,start-tail));
      if(previous.end<=previous.at)worlds.pop();else break;
    }
    worlds.push({kind,strength,start,at,holdEnd,end,section:i});
  }
  return {worlds,stormStart,stormEnd,story,markers,windows,prefixEnd,textures,acts,fades,leads,layers,drops,bands,angles,hits};
}
function envelope(w:Window,t:number) {
  if(t<w.start||t>=w.end)return 0;
  if(w.kind===3){const p=(t-w.start)/Math.max(.01,w.at-w.start);return p*p*p;}
  if(w.kind===6)return Math.sin(Math.PI*(t-w.start)/Math.max(.01,w.end-w.start));
  if(w.kind===7)return Math.max(0,Math.sin(Math.PI*(t-w.at)/8));
  const age=t-w.at;
  if(w.kind===5)return smooth(age/1.5)*(1-smooth((t-(w.end-2))/2));
  if(age<ATTACK[w.kind])return smooth(age/ATTACK[w.kind]);
  return 1-smooth((age-ATTACK[w.kind]-HOLD[w.kind])/RELEASE[w.kind]);
}
/** No clock history, event replay, objects or typed-array allocations. */
export function directorAt(plan:DirectorPlan,t:number,reduced:boolean,out:DirectorFrame,suppressedAt=-Infinity):DirectorFrame {
  const {story,windows}=plan;
  let sec=sectionAt(story,t),from=sec,to=sec,blend=1;
  if(sec+1<story.sections.length&&plan.leads[sec+1]>0&&t>=story.sections[sec+1].start-plan.fades[sec+1]) {
    to=sec+1;blend=smooth((t-(story.sections[to].start-plan.fades[to]))/plan.fades[to]);
  } else if(sec>0&&!plan.leads[sec]){
    from=sec-1;const age=t-story.sections[sec].start;
    // Hit sections commit ~70% on the beat (D-085); others keep the centred crossfade.
    blend=Number.isNaN(plan.hits[sec])?smooth(age/Math.max(.01,plan.fades[sec])):age<=0?0:commitCurve(age,plan.fades[sec]);
  }
  out.act=plan.acts[from]+(plan.acts[to]-plan.acts[from])*blend;out.section=sec;
  for(let i=0;i<5;i++)out.texture[i]=reduced?plan.textures[sec][i]:plan.textures[from][i]+(plan.textures[to][i]-plan.textures[from][i])*blend;
  out.channels.fill(0);out.hero=-1;out.budget=0;out.pressure=0;
  let lo=0,hi=windows.length;
  while(lo<hi){const m=(lo+hi)>>>1;if(windows[m].start<=t)lo=m+1;else hi=m;}
  let best=0;
  // Prefix maximum end makes long settles visible without scanning old events.
  for(let i=lo-1;i>=0&&plan.prefixEnd[i]>t;i--) {
    const w=windows[i];if(w.start<=suppressedAt)continue;
    const value=envelope(w,t)*w.amplitude;
    if(w.kind===1&&value>0)out.pressure=Math.max(0,Math.min(1,(t-w.at)/(ATTACK[1]+HOLD[1]+RELEASE[1])));
    if(value>best){best=value;out.hero=w.kind;}
    out.channels[w.kind]=Math.max(out.channels[w.kind],value);
    if(w.budget&&t>=w.at&&t<w.at+3)out.budget=Math.max(out.budget,value);
  }
  // Duck continuously as another channel overtakes this one. Choosing the
  // hero is useful for the inspector, but must not step render amplitudes.
  for(let i=0;i<8;i++)if(best>0)out.channels[i]*=.35+.65*smooth(out.channels[i]/best);
  if(reduced){out.texture[0]=out.texture[1]=out.texture[2]=0;out.channels[1]=out.channels[3]=out.channels[4]=out.channels[5]=out.channels[6]=0;out.budget=0;}
  surfaceAt(plan,t,reduced,out,suppressedAt);
  return out;
}

/** Passage state is independent of seek history; only the entrance is gated. */
export function surfaceAt(plan:DirectorPlan,t:number,reduced:boolean,out:DirectorFrame,suppressedAt=-Infinity) {
  out.surface.fill(0);
  for(const w of plan.worlds) {
    const section=plan.story.sections[w.section];
    if(reduced){if(t>=section.start&&t<section.end)writeSurface(out,w.kind,w.strength,0,1,0,w.section);continue;}
    if(t<w.start||t>=w.end)continue;
    const arrival=smooth((t-w.start)/Math.max(.01,w.at-w.start));
    const pointsExit=w.kind===3?w.holdEnd+(w.end-w.holdEnd)*.6:w.holdEnd;
    const exit=1-smooth((t-pointsExit)/Math.max(.01,w.end-pointsExit));
    const dim=t>=plan.stormStart&&t<plan.stormEnd?.7:1;
    const age=t-w.at;
    const flourish=w.at>suppressedAt&&age>=0&&age<1.6?Math.exp(-Math.max(0,age-.08)/.35)*smooth(age/.08):0;
    // Geography: points first (2s), body follows (3s); exit reverses.
    const body=smooth((t-w.start-2)/3)*(1-smooth((t-w.holdEnd)/Math.max(.01,(w.end-w.holdEnd)*.6)));
    writeSurface(out,w.kind,w.strength*arrival*exit*dim,flourish*w.strength,arrival,body,w.section);
    break;
  }
  return out;
}
/** Preview uses the same director passage sampler, with no independent renderer timer. */
export function previewSurface(kind:number,age:number,out:DirectorFrame) {
  out.surface.fill(0);if(age<0||age>=12||kind<1||kind>3)return;
  const exit=kind===3?10.8:9;
  const amount=smooth(age/2)*(1-smooth((age-exit)/(12-exit)));
  writeSurface(out,kind,amount,age>=2&&age<3.6?Math.exp(-(age-2)/.35):0,smooth(age/2),smooth((age-2)/3)*(1-smooth((age-9)/1.8)),0);
}

/** Dev solos retain each gesture's attack/hold/release, including the build. */
export function previewSeconds(kind:number) {
  return kind===3?4:kind===5?6:kind===6?3:kind===7?8:kind>=0&&kind<GESTURES.length?ATTACK[kind]+HOLD[kind]+RELEASE[kind]:0;
}
export function previewDirector(kind:number,age:number,out:DirectorFrame) {
  out.channels.fill(0);out.hero=-1;out.budget=0;out.pressure=0;
  if(kind<0||kind>=GESTURES.length||age<0)return;
  const at=kind===3?4:0;
  const end=previewSeconds(kind);
  const value=envelope({kind,start:0,at,end,amplitude:1,budget:false,merged:false},age);
  out.channels[kind]=value;out.hero=value>0?kind:-1;
  out.pressure=kind===1?Math.min(1,age/(ATTACK[1]+HOLD[1]+RELEASE[1])):0;
  out.budget=age<3?value:0;
}
/** Precomputed persistent marker state, filled into a caller-owned object. */
export function directorStructure(plan:DirectorPlan,t:number,out:{layers:number;drop:number;dropped:boolean;band:string;left:string;bandStrength:number;angle:number;strength:number}) {
  const markers=plan.markers;let lo=0,hi=markers.length;
  while(lo<hi){const m=(lo+hi)>>>1;if(markers[m].at<=t)lo=m+1;else hi=m;}
  const i=lo-1,last=plan.story.sections.at(-1)!;
  const ending=t>=last.start&&plan.story.sections.length>1?Math.max(0,(last.end-t)/(last.end-last.start)):1;
  out.layers=i<0?0:plan.layers[i]*ending;out.drop=i<0?0:plan.drops[i];out.dropped=out.drop>0;
  out.band=i<0?'':plan.bands[i*3]===1?'low':plan.bands[i*3]===2?'mid':plan.bands[i*3]===3?'high':'';
  out.left=i<0?'':plan.bands[i*3+1]===1?'low':plan.bands[i*3+1]===2?'mid':plan.bands[i*3+1]===3?'high':'';
  out.bandStrength=i<0?0:plan.bands[i*3+2];out.angle=i<0?0:plan.angles[i];out.strength=i<0?0:markers[i].strength;
  return out;
}
