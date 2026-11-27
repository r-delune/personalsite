/** Continuous rain is distinct from the short peak signature and lab streaks. */
export interface ParticleRain {amount:number;wind:number;arrive:boolean}
export function validParticleRain(value:unknown):value is ParticleRain {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as ParticleRain;
  return Object.keys(v).every(k=>['amount','wind','arrive'].includes(k))&&
    [v.amount,v.wind].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1)&&typeof v.arrive==='boolean';
}

import type { Storyboard } from './storyboard.ts';
const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
interface RainSegment {at:number;duration:number;from:number;to:number;windFrom:number;wind:number;start:number;stop:number}
export interface RainFrame {amount:number;wind:number;age:number;leaving:number;clock:number;music:number}
export const createRainFrame=():RainFrame=>({amount:0,wind:0,age:0,leaving:-1,clock:0,music:1});
const plans=new WeakMap<Storyboard,RainSegment[]>();
/** Compile transitions once. A section boundary never resets the falling clock. */
export function prepareParticleRain(story:Storyboard):RainSegment[]{
  const result:RainSegment[]=[];
  let previous:ParticleRain={amount:0,wind:0,arrive:false},start=0,stop=1e9;
  for(const section of [...story.sections,{start:story.sections.at(-1)?.end??0,rain:'off' as const}]){
    const card=typeof section.rain==='object'?section.rain:{amount:0,wind:previous.wind,arrive:false};
    if(card.amount===previous.amount&&card.wind===previous.wind)continue;
    const last=result.at(-1),f=last?smooth((section.start-last.at)/last.duration):1;
    const from=last?last.from+(last.to-last.from)*f:0;
    const windFrom=last?last.windFrom+(last.wind-last.windFrom)*f:card.wind;
    if(card.amount>0&&previous.amount===0){start=section.start;stop=1e9;}
    if(card.amount===0&&previous.amount>0)stop=section.start;
    result.push({at:section.start,duration:!card.amount||!previous.amount?(card.arrive||!card.amount?12:4):4,from,to:card.amount,windFrom,wind:card.wind,start,stop});
    previous=card;
  }
  return result;
}
/** Native-time reconstruction; no integration, seek burst or beat trigger. */
export function particleRainAt(story:Storyboard|null,time:number,out:RainFrame,reduced=false,enabled=true){
  out.amount=out.wind=out.age=0;out.leaving=-1;out.clock=time;out.music=1;
  if(!story||reduced||!enabled)return out;
  let plan=plans.get(story);if(!plan){plan=prepareParticleRain(story);plans.set(story,plan);}
  const segment=plan.findLast(s=>s.at<=time);if(!segment)return out;
  const f=smooth((time-segment.at)/segment.duration);
  out.amount=segment.from+(segment.to-segment.from)*f;
  out.wind=segment.windFrom+(segment.wind-segment.windFrom)*f;
  const arrival=story.markers?.findLast(m=>m.kind==='arrival'&&m.at<=time);
  const gustAge=arrival?time-arrival.at:Infinity;
  out.wind=Math.min(1,out.wind+(arrival?.strength??0)*.15*smooth(gustAge)*(1-smooth((gustAge-1)/4)));
  const index=story.sections.findLastIndex(s=>s.start<=time),section=story.sections[index],previous=story.sections[Math.max(0,index-1)];
  if(section){const a=previous.break?.2:1,b=section.break?.2:1;out.music=a+(b-a)*smooth((time-section.start)/4);}
  out.age=Math.max(0,time-segment.start);
  out.leaving=segment.stop>time?-1:time-segment.stop;
  return out;
}
