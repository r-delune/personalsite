import type { Storyboard } from './storyboard.ts';
export interface SectionLook { palette:[string,string]; flow?:number; stream?:number; glow?:number; background?:number; build?:boolean }
export const validSectionLook=(x:any):x is SectionLook=>!!x&&Array.isArray(x.palette)&&x.palette.length===2&&x.palette.every((c:unknown)=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))&&(x.flow===undefined||Number.isFinite(x.flow)&&Math.abs(x.flow)<=1)&&(x.stream===undefined||Number.isFinite(x.stream)&&x.stream>=0&&x.stream<=1)&&(x.glow===undefined||Number.isFinite(x.glow)&&x.glow>=0&&x.glow<=1)&&(x.background===undefined||Number.isFinite(x.background)&&x.background>=0&&x.background<=1)&&(x.build===undefined||typeof x.build==='boolean');
const smooth=(x:number)=>x*x*(3-2*x);
// Integral of a smooth velocity transition. Reversing direction never resets position.
function distance(t:number,d:number,a:number,b:number){const u=Math.min(t,d);return a*u+(b-a)*(u*u*u/(d*d)-u*u*u*u/(2*d*d*d))+Math.max(0,t-d)*b;}
export function prepareSectionLooks(story:Storyboard,ladder=true){
  if((!story.arc||!ladder)&&!story.sections.some(s=>s.look))return null;
  const fallback={palette:story.palette,flow:story.arc&&ladder?.3:0,stream:0,glow:0};let phase=0;
  return story.sections.map((s,i)=>{const look={...fallback,...s.look},previous={...fallback,...story.sections[i-1]?.look},duration=look.build?s.end-s.start:Math.min(4,(s.end-s.start)/2),offset=phase;
    phase+=distance(s.end-s.start,duration,previous.flow,look.flow);
    return {start:s.start,end:s.end,look,previous,duration,offset};});
}
export function sectionLookAt(plan:NonNullable<ReturnType<typeof prepareSectionLooks>>,time:number,out={index:0,blend:0,phase:0,stream:0,glow:0,background:0,density:1,build:-1},settle=false){
  let i=0;while(i+1<plan.length&&time>=plan[i+1].start)i++;
  const s=plan[i],t=Math.max(0,Math.min(s.end-s.start,time-s.start)),blend=settle&&!s.look.build?1:smooth(Math.min(1,t/s.duration));
  out.index=i;out.blend=blend;out.phase=s.offset+distance(t,s.duration,s.previous.flow,s.look.flow);out.stream=s.previous.stream+(s.look.stream-s.previous.stream)*blend;out.glow=s.previous.glow+(s.look.glow-s.previous.glow)*blend;
  const backgroundBlend=smooth(Math.min(1,t/Math.min(8,(s.end-s.start)/2)));
  out.background=(s.previous.background??0)+((s.look.background??0)-(s.previous.background??0))*backgroundBlend;
  out.build=s.look.build?blend:-1;out.density=s.look.build ? .55+.45*blend : 1;
  return out;
}
