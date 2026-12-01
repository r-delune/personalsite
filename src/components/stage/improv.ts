import {planTechniques} from './technique-plan.ts';
import type {TechniqueChoice} from './techniques.ts';
import type {Storyboard,StorySection} from './storyboard.ts';
import {WORLDS,validWorld,type World} from './worlds.ts';

export interface ImprovPulse {start:number;end:number;bpm:number;confidence:number}
export interface ImprovMetrics {energy:number;low:number;mid:number;high:number;dynamic:number;sparse:number;intro:number;cold:number}
export interface ImprovChoice {ranks:World[];metrics:ImprovMetrics;reason:string;peak:number;pulse:ImprovPulse|null;world?:World;albums?:Record<string,World>}
export interface ImprovHistory {id:string;href:string;world:World}
export function validImprovChoice(value:unknown):value is ImprovChoice{
  const v=value as ImprovChoice;
  return !!v&&Array.isArray(v.ranks)&&v.ranks.length===6&&new Set(v.ranks).size===6&&v.ranks.every(validWorld)&&!!v.metrics&&['energy','low','mid','high','dynamic','sparse','intro','cold'].every(k=>Number.isFinite(v.metrics[k as keyof ImprovMetrics]))&&Number.isInteger(v.peak)&&v.peak>=0&&(v.world===undefined||validWorld(v.world))&&(v.albums===undefined||!!v.albums&&typeof v.albums==='object'&&Object.values(v.albums).every(validWorld))&&(v.pulse===null||!!v.pulse&&[v.pulse.start,v.pulse.end,v.pulse.bpm,v.pulse.confidence].every(Number.isFinite)&&v.pulse.start>=0&&v.pulse.end-v.pulse.start>=30&&v.pulse.bpm>=60&&v.pulse.bpm<=160&&v.pulse.confidence>=0&&v.pulse.confidence<=1);
}
type Analysis={rateHz?:number;duration?:number;data?:Partial<Record<'energy'|'low'|'mid'|'high',readonly number[]>>};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const round=(v:number)=>Math.round(v*1000)/1000;
const mean=(a:readonly number[])=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
const hash=(id:string)=>{let n=2166136261;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};

/** Conservative evidence from the existing 4 Hz low band, not BPM metadata alone. */
export function steadyKick(low:readonly number[],bpm:number|null,duration:number):ImprovPulse|null{
  if(!bpm||bpm<60||bpm>160||duration<30||low.length<120)return null;
  const period=240/bpm,beats=Math.floor(duration*bpm/60),levels:number[]=[];
  // Phase offsets account for the analysis grid; require contrast on every beat for 30 s.
  let best:ImprovPulse|null=null;
  for(let offset=0;offset<period;offset+=.25){
    levels.length=0;let start=-1;
    for(let beat=0;beat<beats;beat++){
      const at=offset+beat*period,i=Math.round(at),opposite=Math.round(at+period*.5);
      const peak=clamp((low[i]??0)/255),trough=clamp((low[opposite]??0)/255),contrast=peak-trough;
      const steady=peak>.18&&contrast>.09;
      if(steady){if(start<0)start=beat;levels.push(contrast);}
      if(!steady||beat===beats-1){
        const endBeat=steady?beat+1:beat,seconds=(endBeat-start)*60/bpm;
        if(start>=0&&seconds>=30){const confidence=round(clamp(mean(levels)*2));if(!best||seconds>best.end-best.start)best={start:round((offset+start*period)/4),end:round(Math.min(duration,(offset+endBeat*period)/4)),bpm,confidence};}
        start=-1;levels.length=0;
      }
    }
  }
  return best;
}
export function analyzeImprov(id:string,story:Storyboard,score:Analysis|null):ImprovChoice{
  const duration=story.sections.at(-1)!.end,valid=score?.rateHz===4&&Math.abs((score.duration??0)-duration)<2;
  const band=(name:'energy'|'low'|'mid'|'high')=>valid&&score?.data?.[name]?.length?score.data[name]!.map(v=>clamp(v/255)):story.sections.map(s=>name==='energy'?s.energy:s.dominant===name?s.energy:.25*s.energy);
  const energy=band('energy'),sorted=[...energy].sort((a,b)=>a-b),average=mean(energy);
  const introIndex=energy.findIndex(e=>e>Math.max(.15,average*.65));
  const cold=mean(story.palette.map(c=>(parseInt(c.slice(5,7),16)-parseInt(c.slice(1,3),16))/255));
  const metrics:ImprovMetrics={energy:round(average),low:round(mean(band('low'))),mid:round(mean(band('mid'))),high:round(mean(band('high'))),dynamic:round((sorted[Math.floor(sorted.length*.9)]??0)-(sorted[Math.floor(sorted.length*.1)]??0)),sparse:round(energy.filter(v=>v<.22).length/Math.max(1,energy.length)),intro:round(introIndex<0?duration:introIndex*(valid?.25:duration/Math.max(1,energy.length))),cold:round(cold)};
  const m=metrics,tempo=story.bpm??100;
  // Scores are normalized per master: relative bands and tempo distinguish vocabulary
  // better than absolute loudness, which otherwise labels almost every release Storm.
  const weights:Record<World,number>={drift:(1-m.energy)*.9+m.sparse*.9+(1-m.dynamic)*.2,rain:m.high/(m.mid+.1)*.55+(m.high-m.low+.2)*.7,ocean:Math.max(0,(115-tempo)/100)*1.1+(m.low-m.mid+.2)*.7,ember:(m.mid-m.high+.2)*1.1+m.dynamic*.35+m.energy*.1,storm:Math.max(0,(tempo-110)/100)*.8+Math.max(0,m.high-.5)*.8+m.dynamic*.35,snow:(m.sparse*.5+Math.min(1,m.intro/30)*.6+Math.max(0,m.cold)*.3+(1-m.energy)*.2)*(m.intro>=12&&m.cold>.03?1:.25)};
  const [preferred,reason]:[World,string]=m.intro>=12&&m.cold>.03&&m.sparse>=.1?['snow','cold palette, sparse field and long intro']:m.energy<.6||m.sparse>.15?['drift','calm or sparse analysis']:tempo<112&&m.low>m.high*1.05?['ocean','low-band weight and slow tempo']:m.high>m.mid*.91&&m.high>m.low*.95?['rain','high-band shimmer']:tempo>=125&&m.energy>.72&&m.high>.56?['storm','fast, busy and bright']:m.mid>m.high*1.1?['ember','punchy mid-band weight']:['drift','balanced, restrained flow'];
  weights[preferred]+=2;
  const ranks=[...WORLDS].sort((a,b)=>(weights[b]+hash(id+'|'+b)/4294967295*.035)-(weights[a]+hash(id+'|'+a)/4294967295*.035));
  const opening=Math.min(15,duration*.2),eligible=story.sections.map((s,i)=>({s,i})).filter(({s})=>s.end>opening+Math.min(4,duration*.08));
  let peak=eligible[0]?.i??0;(eligible.length?eligible:story.sections.map((s,i)=>({s,i}))).forEach(({s,i})=>{if(s.energy>story.sections[peak].energy)peak=i;});
  return {ranks,metrics,reason,peak,pulse:valid?steadyKick(score?.data?.low??[],story.bpm,duration):null};
}
/** A reload of the current selection does not consume another session choice. */
export function selectImprov(id:string,href:string,choice:ImprovChoice,history:readonly ImprovHistory[],allowed:readonly World[]=WORLDS):World{
  if(validWorld(choice.world)&&allowed.includes(choice.world))return choice.world;
  const last=history.at(-1);if(last?.id===id&&last.href===href&&allowed.includes(last.world))return last.world;
  const previous=new Set(history.slice(-2).map(h=>h.world));
  const ranked=[choice.albums?.[href],...choice.ranks].filter((w):w is World=>validWorld(w)&&allowed.includes(w));
  return ranked.find(world=>!previous.has(world))??ranked[0]??allowed[0]??'drift';
}
export function rememberImprov(history:readonly ImprovHistory[],entry:ImprovHistory):ImprovHistory[]{
  if(history.at(-1)?.id===entry.id&&history.at(-1)?.href===entry.href)return [...history.slice(0,-1),entry].slice(-2);
  return [...history,entry].slice(-2);
}
/** Only generated fullscreen improvs use this; authored Vũ stories are returned untouched. */
export function makeImprov(base:Storyboard,world:World,choice:ImprovChoice,id=base.title,policy:Record<string,TechniqueChoice>={}):Storyboard{
  if(base.albumArc)return base;
  const duration=base.sections.at(-1)!.end,fade=Math.min(8,duration*.15),opening=Math.min(15,duration*.2),epsilon=Math.min(.01,duration*.001);
  const peakSource=base.sections[Math.min(choice.peak,base.sections.length-1)];
  const peakAt=peakSource.start<opening?Math.min(peakSource.end-epsilon,Math.max(opening,(peakSource.start+peakSource.end)/2)):peakSource.start;
  const fadeAt=Math.max(duration-fade,Math.min(duration-epsilon,peakAt+1));
  const points=[...new Set([0,...base.sections.map(s=>s.start),peakAt,fadeAt,duration])].sort((a,b)=>a-b);
  const sections:StorySection[]=points.slice(0,-1).map((start,i)=>{
    const source=base.sections.find(s=>start>=s.start&&start<s.end)??base.sections.at(-1)!;
    const previous=base.sections[Math.max(0,base.sections.indexOf(source)-1)],peak=source===peakSource&&start>=peakAt&&start<fadeAt;
    const quiet=!peak&&source.energy<Math.max(.18,choice.metrics.energy*.55),build=!peak&&!quiet&&source.energy-previous.energy>.09;
    return {start,end:points[i+1],energy:source.energy,dominant:source.dominant,act:start>=fadeAt?'outro':peak?'peak':quiet?'release':build?'rise':i?'release':'intro',...(quiet?{break:true}:{}),look:{palette:base.palette,flow:1,stream:0,glow:.12,background:0}};
  });
  return {...planTechniques(id,duration,sections,policy,true,world),worldSignatureAt:Math.max(duration*2/3,Math.min(peakAt,duration-fade-4)),version:1,title:base.title,artist:base.artist,bpm:base.bpm,palette:base.palette,beatStartAtSec:base.beatStartAtSec,sections,shots:sections.map(s=>({at:s.start,pose:0})),signature:'none',worldKind:world,reveal:'none',improv:true,improvPulse:choice.pulse??undefined,particleCues:sections.map(s=>[0,0,.5,0,s.act==='peak'?1:s.break||s.act==='outro'?2:0])};
}
export function improvEnvelope(time:number,duration:number){return smooth(time/Math.min(15,duration*.2))*smooth((duration-time)/Math.min(8,duration*.15));}
export function improvPulseAt(story:Storyboard,time:number){
  const pulse=story.improvPulse,section=story.sections.find(s=>time>=s.start&&time<s.end);
  if(!pulse||time<pulse.start||time>=pulse.end||section?.break||section?.act==='outro')return 0;
  const phase=((time-pulse.start)*pulse.bpm/60)%1;return Math.exp(-phase*12);
}
