import type {Storyboard} from './storyboard.ts';
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export const FIRST_FLAKES=[0,1.5,2.8,3.9,4.9,5.8,6.6,7.3,7.9,8.4] as const;
/** A count, not an opacity fade. First births remain conspicuous and individually spaced. */
export function snowCount(time:number,onset:readonly [number,number],capacity:number){
 const age=time-onset[0];if(age<0)return 0;
 const scale=Math.min(1,onset[1]/12),first=FIRST_FLAKES.filter(t=>age>=t*scale).length;
 if(first<10)return first;
 const u=Math.max(0,Math.min(1,(age-FIRST_FLAKES[9]*scale)/Math.max(.1,onset[1]-FIRST_FLAKES[9]*scale)));
 return Math.floor(10+(Math.max(10,capacity)-10)*u*u*u);
}
export function snowFrame(story:Storyboard,time:number,capacity:number){
 const sections=story.sections,index=Math.max(0,sections.findLastIndex(s=>s.start<=time)),s=sections[index],previous=sections[Math.max(0,index-1)],end=sections.at(-1)!.end;
 const frozen=Number(!!previous.snowStill)+(Number(!!s.snowStill)-Number(!!previous.snowStill))*smooth((time-s.start)/2);
 const count=snowCount(time,story.snowOnset??[4,27],capacity);
 const tail=Math.max(0,Math.min(1,(end-time-2)/Math.max(1,Math.min(15,end*.2)-2)));
 return {count:time>=end?0:Math.min(count,Math.floor(1+(capacity-1)*tail*tail*tail)),still:frozen};
}
/** Local geometry/rim only; never used as picture exposure or a full-screen flash. */
export function sectionPulse(story:Storyboard,time:number){
 const section=story.sections.find(s=>time>=s.start&&time<s.end);
 if(!section?.pulse||section.break||section.snowStill||section.act==='outro'||!story.bpm)return 0;
 let beats=(time-(story.beatStartAtSec??0))*story.bpm/60;if(beats<0)return 0;
 if(Math.abs(beats-Math.round(beats))<1e-8)beats=Math.round(beats);
 const phase=beats-Math.floor(beats),bar=Math.floor(beats)%4;
 return Math.exp(-phase*9)*(bar===0?1.3:1);
}
