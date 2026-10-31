import type { Storyboard } from './storyboard.ts';
import type { Pose } from './coupling.ts';
interface Curves { whole: Float32Array; chapters: {start:number;end:number;values:Float32Array}[] }
const cache=new WeakMap<Storyboard,Curves>();
/** Expand once at item load, never in the frame loop. Legacy boards remain valid. */
export async function prepareJourney(story: Storyboard) {
  if(!story.journey || cache.has(story))return;
  const bytes=Uint8Array.from(atob(story.journey),c=>c.charCodeAt(0));
  const raw=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const duration=story.sections.at(-1)!.end;
  const length=Math.ceil(duration)+1;
  let offset=length;
  const whole=Float32Array.from(raw.subarray(0,length),v=>v/63);
  const chapters=(story.chapterStarts||[]).map((start,i,starts)=>{
    const end=starts[i+1]??duration,n=Math.ceil(end-start)+1;
    const values=Float32Array.from(raw.subarray(offset,offset+n),v=>v/63);offset+=n;
    return {start,end,values};
  });
  if(raw.length!==offset || whole.length!==length || raw.some(v=>v>63))throw new Error('Invalid 1 Hz journey length');
  cache.set(story,{whole,chapters});
}
function sample(values:Float32Array,sec:number) {
  const x=Math.max(0,Math.min(values.length-1,sec)),i=Math.floor(x);
  return values[i]+((values[i+1]??values[i])-values[i])*(x-i);
}
export function journeyAt(story:Storyboard,position:number) {
  const curves=cache.get(story);if(!curves)return null;
  if(position>=story.sections.at(-1)!.end)return {amount:0,ending:1,global:0};
  const global=sample(curves.whole,position);
  const chapter=curves.chapters.find(c=>position>=c.start&&position<c.end);
  // A gentle whole-mix arc carries local chapter builds. The global peak
  // remains the one full-system climax even across a chapter reset.
  const local=chapter?sample(chapter.values,position-chapter.start):global;
  const peakWeight=story.peakAt===undefined?0:Math.max(0,1-Math.abs(position-story.peakAt)/12);
  const amount=chapter?Math.min(1,.75*local+.25*global+peakWeight*(1-local)*.75):global;
  const end=story.sections.at(-1)!.end,resolve=story.resolveAt??end*.85;
  const ending=Math.max(0,Math.min(1,(position-resolve)/Math.max(1,end-resolve)));
  return {amount:Math.max(0,Math.min(1,amount)),ending,global};
}
/** Continuous reveal: the complete system is widest at the peak. */
export function journeyPose(home:Pose,amount:number,drop:number,ending:number,out:Pose) {
  const settle=ending*ending*(3-2*ending);
  const scale=(1.18-.54*amount)*(1-drop)+1.35*drop;
  out.cx=home.cx;out.cy=home.cy*(1-.6*amount)*(1-settle)+home.cy*settle;
  out.r=home.r*(scale*(1-settle)+settle);out.calm=home.calm;
  return out;
}
export function crossedPeak(story:Storyboard,previous:number,position:number,maxStep:number,fired:boolean,seeking=false) {
  return !fired&&!seeking&&story.peakAt!==undefined&&position>previous&&position-previous<=maxStep&&previous<story.peakAt&&position>=story.peakAt;
}
