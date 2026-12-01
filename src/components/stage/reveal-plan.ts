import {REVEALS,type Reveal} from './worlds.ts';import type {Storyboard} from './storyboard.ts';
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export interface RevealWindow {kind:Reveal;start:number;end:number}
export function revealPlan(story:Storyboard):RevealWindow[]{
 return story.sections.flatMap(s=>s.reveal&&s.reveal!=='none'?[{kind:s.reveal,start:s.start,end:s.end}]:[]).slice(0,2).map((w,i,all)=>({...w,end:Math.min(w.end+(w.kind==='fractal-inside'?0:6),story.sections.at(-1)!.end,all[i+1]?.start??Infinity)}));
}
export function revealAt(plan:readonly RevealWindow[],time:number,off:readonly number[]=[]){
 const w=plan.find(w=>time>=w.start&&time<w.end);if(!w||off.includes(159+REVEALS.indexOf(w.kind)))return {id:0,amount:0,growth:0,age:0};
 const age=time-w.start,duration=w.end-w.start,enter=Math.min(10,Math.max(1,duration-6));
 return {id:REVEALS.indexOf(w.kind),amount:smooth(age/enter)*smooth((w.end-time)/6),growth:smooth(age/Math.min(12,Math.max(1,duration-6))),age};
}
