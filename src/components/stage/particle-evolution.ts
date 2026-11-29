const clamp=(v:number)=>Math.max(0,Math.min(1,v)),smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
export const EVOLUTION_ACCENT_SHARE=.03,EVOLUTION_DRIFT_CAP=.25;
export function evolutionProgress(age:number,window:number,reduced=false){return reduced?Number(age>=0):age<0?.2*smooth((age+.5)/.5):.2+.8*smooth(age/Math.max(.001,window));}
export const evolutionDrift=(fraction:number,_last=false,reduced=false)=>reduced?0:Math.min(.2,EVOLUTION_DRIFT_CAP)*smooth((fraction-.25)/.75);
export function prepareEvolution(sections:{start:number;end:number}[],start=0){return sections.map((s,i)=>({...s,window:Math.min(6,(s.end-s.start)/4),source:(start+i)%4,phase:((start+i)*.173)%1}));}
export const createEvolutionFrame=()=>({index:0,progress:1,drift:0,source:0,oldPhase:0,phase:0,nextPhase:0,time:0});
export function evolutionAt(plan:ReturnType<typeof prepareEvolution>,time:number,reduced=false,out=createEvolutionFrame()){
 let i=0;while(i+1<plan.length&&time>=plan[i+1].start-(reduced?0:.5))i++;const s=plan[i],age=time-s.start;out.index=i;out.progress=!reduced&&i>0&&age<0?evolutionDrift((time-plan[i-1].start)/(plan[i-1].end-plan[i-1].start)):evolutionProgress(age,s.window,reduced);out.drift=evolutionDrift(age/(s.end-s.start),i===plan.length-1,reduced);out.source=s.source;out.phase=s.phase;out.oldPhase=i?plan[i-1].phase:((s.phase-.173)%1+1)%1;out.nextPhase=((s.phase+.173)%1+1)%1;out.time=reduced?s.start:time;return out;
}
/** CPU counterpart of the stable seed-space shader ranks, used for distribution tests. */
export function evolutionRank(source:number,kind:number,position:readonly number[],seed:number){if(source===3)return seed;if(source===1)return kind<.5?(position[0]+1)/2:.5+Math.asin(Math.sin(position[1]))/Math.PI;if(source===2)return kind<.5?(1-position[1])/2:.5-Math.asin(Math.cos(position[1]))/Math.PI;if(kind<.5)return 1-Math.abs(position[2]);if(kind<1.5)return clamp((position[0]-1.05)/2.2);if(kind<2.5)return clamp((position[0]-1.04)/1.3)**(1/2.4);if(kind<3.5)return clamp((position[0]-1.04)/1.6)**(1/1.6);return position[0]<1.55?.7*clamp((position[0]-1.38)/.14):.7+.3*clamp((position[0]-1.58)/.07);}

export const accentCohort=(index:number,count:number,quality=1)=>index<Math.floor(EVOLUTION_ACCENT_SHARE*Math.floor(count*quality));
