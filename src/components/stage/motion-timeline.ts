import type { SceneParams } from './params.ts';
import type { ContinuousPhases } from './compositor.ts';
import type { DirectorPlan } from './director.ts';
import { createHitFrame, hitAt, hitMotion, type HitPlan } from './section-hits.ts';

const RATE=20;
export interface MotionTimeline {values:Float64Array;velocities:Float64Array;length:number;features:Float32Array;hasAnalysis:boolean}
/** Prepare phase integrals from source analysis at load, independent of playback
 * history, listener volume, rAF cadence or asynchronous feature smoothing. */
export function prepareMotionTimeline(duration:number,energy:readonly number[]|null,energyRate:number,params:SceneParams,director:DirectorPlan|null,hits:HitPlan|null,bands?:Readonly<Record<string,readonly number[]>>):MotionTimeline {
  const length=Math.ceil(duration*RATE)+2,values=new Float64Array(length*2),velocities=new Float64Array(length*2),hit=createHitFrame();
  const features=new Float32Array(length*4),names=['energy','low','mid','high'];
  let drop=0,index=-1;
  for(let i=0;i<length;i++){
    const t=i/RATE,x=t*energyRate,j=Math.floor(x),level=energy?((energy[j]??0)+((energy[j+1]??energy[j]??0)-(energy[j]??0))*(x-j))/255:.25;
    for(let k=0;k<4;k++){
      const series=bands?.[names[k]]??energy,raw=series?((series[j]??0)+((series[j+1]??series[j]??0)-(series[j]??0))*(x-j))/255:0,previous=i?features[(i-1)*4+k]:0;
      features[i*4+k]=previous+(raw-previous)*(1-Math.exp(-1/RATE/(raw>previous?.08:.6)));
    }
    if(director)while(index+1<director.markers.length&&director.markers[index+1].at<=t)index++;
    const target=index>=0?director!.drops[index]:0;
    // This filter is integrated offline on the declared native grid.
    drop+=(target-drop)*(1-Math.exp(-1/RATE/1.2));
    const motion=hits?hitMotion(hitAt(hits,t,false,hit)):1;
    const flow=(1+.6*Math.min(1,level))*motion;
    velocities[i*2]=flow*(1-.7*drop)*params.driftSpeed;velocities[i*2+1]=flow;
    if(i)for(let k=0;k<2;k++)values[i*2+k]=values[(i-1)*2+k]+(velocities[(i-1)*2+k]+velocities[i*2+k])/(2*RATE);
  }
  return {values,velocities,length,features,hasAnalysis:energy!==null};
}
export function sampleNativeFeatures(plan:MotionTimeline,t:number,out:{energy:number;low:number;mid:number;high:number;playing:number}){
  const x=Math.max(0,Math.min(plan.length-1.000001,t*RATE)),i=Math.floor(x),f=x-i;
  // Shared Catmull-Rom tangents make the sampled controls C1 at native grid
  // points. Source analysis is already bounded and these are light controls.
  for(let k=0;k<4;k++){
    const a=plan.features[Math.max(0,i-1)*4+k],b=plan.features[i*4+k],c=plan.features[(i+1)*4+k],d=plan.features[Math.min(plan.length-1,i+2)*4+k];
    const value=b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
    if(k===0)out.energy=value;else if(k===1)out.low=value;else if(k===2)out.mid=value;else out.high=value;
  }
  return out;
}
/** Cubic Hermite phase interpolation shares endpoint velocity exactly. */
function phaseAt(plan:MotionTimeline,t:number,k:number){
  const x=Math.max(0,Math.min(plan.length-1.000001,t*RATE)),i=Math.floor(x),f=x-i,f2=f*f,f3=f2*f;
  return (2*f3-3*f2+1)*plan.values[i*2+k]+(f3-2*f2+f)*plan.velocities[i*2+k]/RATE+(-2*f3+3*f2)*plan.values[(i+1)*2+k]+(f3-f2)*plan.velocities[(i+1)*2+k]/RATE;
}
export function sampleMotionTimeline(plan:MotionTimeline|null,t:number,params:SceneParams,bpm:number,out:ContinuousPhases){
  out.spin=t*params.spinSpeed;out.drift=plan?phaseAt(plan,t,0):t*params.driftSpeed;out.flow=plan?phaseAt(plan,t,1):t;
  // Preserve the established slow two-bar breath at folded tempo. The
  // separate beat grid still uses the authored, unfolded BPM.
  const raw=Number.isFinite(bpm)&&bpm>0?bpm:120;
  let felt=raw;while(felt<70)felt*=2;while(felt>140)felt/=2;
  const drive=Math.max(0,Math.min(1,(raw-80)/70)),weight=drive*drive*(3-2*drive);
  out.twinkle=t*1.1*(felt/105)*(.85+.45*weight);out.life=t;out.pulse=t/(480/felt);return out;
}
