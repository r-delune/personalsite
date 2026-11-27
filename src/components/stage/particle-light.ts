import type { Storyboard,StorySection } from './storyboard.ts';
export interface ParticleLight {backlight?:number;wind?:number;rays?:number}
export interface SolarFrame {amount:number;wind:number;rays:number;light:number;clock:number}
export const createSolarFrame=():SolarFrame=>({amount:0,wind:0,rays:0,light:0,clock:0});
export function validParticleLight(value:unknown):value is ParticleLight{
  return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,n])=>['backlight','wind','rays'].includes(key)&&typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1);
}
const smooth=(n:number)=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
/** Reveal is earned, peaks can crest separately, and the return thins slowly.
 * Only light responds to arrivals; no event can move an already visible grain. */
export function particleLightAt(story:Storyboard|null,time:number,out:SolarFrame,reduced=false,intensity=.5,energy=.5,enabled=true){
  out.amount=out.wind=out.rays=out.light=0;out.clock=time;
  if(!story||!enabled||reduced||!story.sections.length)return out;
  if(!Number.isFinite(intensity))intensity=.5;
  const duration=story.sections.at(-1)!.end;
  const index=story.sections.findLastIndex(s=>s.start<=time);if(index<0||time>duration)return out;
  const section=story.sections[index],previous=story.sections[Math.max(0,index-1)];
  const reveal=smooth((time-duration*.55)/16)*(1-.7*smooth((time-duration*.85)/16));
  const peak=story.peakAt??story.arc?.peak??-1;
  const crest=peak<0?0:smooth((time-peak+12)/12)*(1-smooth((time-peak-4)/12));
  const strength=/^(Kohnut Charm|Eve|Sa Pa)$/i.test(story.title)?.85:.45;
  const base=Math.max(reveal,crest)*strength*Math.max(0,Math.min(1,intensity*2));
  const mix=smooth((time-section.start)/4);
  const field=(key:keyof ParticleLight,fallback:number)=>{
    const a=(previous as StorySection&ParticleLight)[key]??fallback,b=(section as StorySection&ParticleLight)[key]??fallback;
    return a+(b-a)*mix;
  };
  out.amount=field('backlight',base);
  out.wind=field('wind',base*.8);
  out.rays=field('rays',base*.7);
  const age=time-section.start;
  const wave=age>=0&&age<4&&(index===0||section.start-previous.start>=3)?Math.sin(age/4*Math.PI)*.12:0;
  out.light=out.amount*(.6+.4*Math.max(0,Math.min(1,energy)))*(1+wave);
  return out;
}
