import {worldRamp,type World} from './worlds.ts';
import type {Storyboard} from './storyboard.ts';
export const LIVING_FACES=[
 {id:'face-soft-cloud',name:'Soft cloud',world:'drift',description:'Warm and cool clouds turning slowly across the globe.'},
 {id:'face-wet',name:'Wet',world:'rain',description:'Dark moving pools with small, soft glints on the day side.'},
 {id:'face-living-bands',name:'Living bands',world:'storm',description:'Fuzzy bands churning at different speeds across latitudes.'},
 {id:'face-deep-glass',name:'Deep glass',world:'ocean',description:'Deep, quiet colour with a broad, soft reflection.'},
 {id:'face-cracks',name:'Cracks',world:'ember',description:'Soft glowing seams that breathe with bass contrast.'},
] as const;
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export const faceBassContrast=(bass:number)=>1+.15*(2*Math.max(0,Math.min(1,bass))-1);
export function faceSignature(story:Storyboard,time:number){
 const at=story.worldSignatureAt??story.sections.find((s,i)=>s.act==='peak'||story.particleCues?.[i]?.[4]===1)?.start;
 return at===undefined?0:smooth((time-at)/4)*(1-smooth((time-at-8)/6));
}
/** Stateless native-clock sample: seeks and paused previews choose the same light and palette. */
export function livingFaceFrame(story:Storyboard,time:number,world:World=story.worldKind??'drift',reduced=false){
 const i=Math.max(0,story.sections.findLastIndex(s=>s.start<=time)),s=story.sections[i],prev=story.sections[Math.max(0,i-1)],mix=smooth((time-s.start)/3);
 const a=worldRamp(world,prev.look?.palette??story.palette),b=worldRamp(world,s.look?.palette??story.palette);
 const ramp=a.map((c,j)=>c.map((v,k)=>v+(b[j][k]-v)*mix) as [number,number,number]);
 return {ramp,clock:reduced?0:time,signature:reduced?0:faceSignature(story,time),lightAngle:reduced?0:Math.sin(time*.008)*.75};
}
