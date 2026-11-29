/** Plan 40 D: a thin ring that leaves the planet on big kicks and on HIT locators.
 * Everything is precomputed per track and sampled from playback time, so seeking
 * is pure: the same time always gives the same ring. */
import {sampleLayer,type InstrumentLayers} from './layers.ts';
export const SHOCK_LIFE=.8;
export const SHOCK_GAP=.4;
type Section={start:number;end:number;rung?:number;break?:boolean};
export interface ShockPlan{times:Float32Array;strength:Float32Array}
/** Rung gate: quiet sections stay quiet; breaks only fire on explicit HITs. */
export const rungStrength=(rung=1,isBreak=false)=>isBreak?0:rung>=5?1:rung>=4?.7:rung>=3?.45:0;
export function prepareShocks(layers:InstrumentLayers|null,sections:Section[],moments:number[][]=[],{threshold=.55,scale=1}={}):ShockPlan{
  const events:[number,number][]=[];
  const sectionAt=(t:number)=>{let i=0;while(i+1<sections.length&&t>=sections[i+1].start)i++;return sections[i];};
  if(layers&&sections.length){
    let last=-Infinity;
    for(const [at,raw] of layers.onsets){
      const s=sectionAt(at),gate=rungStrength(s?.rung,!!s?.break);if(!gate)continue;
      const strength=raw/255*sampleLayer(layers.drums,at),low=sampleLayer(layers.bass,at);
      if(strength<threshold||low<.35||at-last<SHOCK_GAP)continue;
      events.push([at,Math.min(1,gate*strength*scale)]);last=at;
    }
  }
  // HITs always fire at full strength and win over a kick within the gap.
  for(const m of moments){const at=m[0];for(let i=events.length-1;i>=0;i--)if(Math.abs(events[i][0]-at)<SHOCK_GAP)events.splice(i,1);events.push([at,Math.min(1,m[1]??1)]);}
  events.sort((a,b)=>a[0]-b[0]);
  return {times:Float32Array.from(events,e=>e[0]),strength:Float32Array.from(events,e=>e[1])};
}
export function shockAt(plan:ShockPlan|null,time:number,reduced:boolean,out={age:-1,strength:0}){
  out.age=-1;out.strength=0;if(!plan||!plan.times.length||reduced)return out;
  let a=0,b=plan.times.length;while(a<b){const m=(a+b)>>>1;if(plan.times[m]<=time)a=m+1;else b=m;}
  const i=a-1;if(i<0)return out;const age=time-plan.times[i];if(age>SHOCK_LIFE)return out;
  out.age=age;out.strength=plan.strength[i];return out;
}
