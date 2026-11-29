import {momentPalette} from './colour-moments.ts';
import {locatorBlend,transitionIndex} from './section-transition.ts';
import type { Storyboard } from './storyboard.ts';
export interface SectionLook { palette:[string,string]; flow?:number; stream?:number; glow?:number; background?:number; build?:boolean; flip?:boolean; daylight?:number; eye?:boolean }
export const validSectionLook=(x:any):x is SectionLook=>!!x&&Array.isArray(x.palette)&&x.palette.length===2&&x.palette.every((c:unknown)=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))&&(x.flow===undefined||Number.isFinite(x.flow)&&Math.abs(x.flow)<=1)&&(x.stream===undefined||Number.isFinite(x.stream)&&x.stream>=0&&x.stream<=1)&&(x.glow===undefined||Number.isFinite(x.glow)&&x.glow>=0&&x.glow<=1)&&(x.background===undefined||Number.isFinite(x.background)&&x.background>=0&&x.background<=1)&&(x.build===undefined||typeof x.build==='boolean')&&(x.flip===undefined||typeof x.flip==='boolean')&&(x.eye===undefined||typeof x.eye==='boolean')&&(x.daylight===undefined||Number.isFinite(x.daylight)&&x.daylight>=0&&x.daylight<=1);
const smooth=(x:number)=>x*x*(3-2*x);
// Integral of a smooth velocity transition. Reversing direction never resets position.
function distance(t:number,d:number,a:number,b:number){const u=Math.min(t,d);return a*u+(b-a)*(u*u*u/(d*d)-u*u*u*u/(2*d*d*d))+Math.max(0,t-d)*b;}
export function prepareSectionLooks(story:Storyboard,ladder=true){
  if((!story.arc||!ladder)&&!story.sections.some(s=>s.look))return null;
  const fallback={palette:story.palette,flow:story.arc&&ladder?.3:0,stream:0,glow:0};let phase=0;
  return story.sections.map((s,i)=>{const look={...fallback,...s.look},previous={...fallback,...story.sections[i-1]?.look},duration=look.build?s.end-s.start:Math.min(4,(s.end-s.start)/2),offset=phase;
    look.palette=momentPalette(look.palette,story.colourMoments?.[i]??0);previous.palette=momentPalette(previous.palette,story.colourMoments?.[Math.max(0,i-1)]??0);
    phase+=distance(s.end-s.start,duration,previous.flow,look.flow);
    return {start:s.start,end:s.end,look,previous,duration,offset,paletteDuration:story.particleCues?(story.particleCues[i][4]===1?.6:story.particleCues[i][4]===2?4.5:2):undefined};});
}
export function sectionLookAt(plan:NonNullable<ReturnType<typeof prepareSectionLooks>>,time:number,out={index:0,blend:0,phase:0,stream:0,glow:0,background:0,density:1,build:-1,flip:0,paletteBlend:0},settle=false){
  let physical=0;while(physical+1<plan.length&&time>=plan[physical+1].start)physical++;
  const i=Math.max(0,transitionIndex(plan,time,settle,'start'));
  const s=plan[i],t=Math.max(0,Math.min(s.end-s.start,time-s.start)),blend=locatorBlend(time-s.start,settle);
  // A single eased half-cycle over 4.5 seconds (1.5 in, 3 settling).
  // No lead-in for flip, and no oscillation. Reduced motion cuts at the locator.
  const flipIndex=physical,flipSection=plan[flipIndex],age=Math.max(0,time-flipSection.start);
  const flipMix=settle?1:smooth(Math.min(1,age/4.5));
  out.flip=Number(!!flipSection.previous.flip)+(Number(!!flipSection.look.flip)-Number(!!flipSection.previous.flip))*flipMix;
  const slowPalette=!!s.look.flip!==!!s.previous.flip;
  out.paletteBlend=s.paletteDuration!==undefined?(settle?1:time<s.start?blend:.7+.3*smooth(Math.min(1,Math.max(0,time-s.start)/s.paletteDuration))):slowPalette?(settle?1:smooth(Math.min(1,Math.max(0,time-s.start)/4.5))):blend;
  out.index=i;out.blend=blend;out.phase=plan[physical].offset+distance(Math.max(0,time-plan[physical].start),plan[physical].duration,plan[physical].previous.flow,plan[physical].look.flow);out.stream=s.previous.stream+(s.look.stream-s.previous.stream)*blend;out.glow=s.previous.glow+(s.look.glow-s.previous.glow)*blend;
  const backgroundBlend=blend;
  out.background=(s.previous.background??0)+((s.look.background??0)-(s.previous.background??0))*backgroundBlend;
  const growth=smooth(Math.min(1,t/s.duration));out.build=s.look.build?growth:-1;out.density=s.look.build ? .55+.45*growth : 1;
  return out;
}
