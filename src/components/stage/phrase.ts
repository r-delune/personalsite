import type {Storyboard} from './storyboard.ts';

/**
 * Phrase clock (Brian, 1 Dec). For a track with a tempo map, things happen on the bar grid:
 * every 8 bars a small accent, every 16 and 32 bars a new phase of light behind the globe,
 * and the locators are the biggest changes. A perspective shift over the top of the globe in
 * the middle of the song, with beams firing on the beat, and a black hole before the fadeout.
 * Everything starts on a downbeat and eases in. A pure function of native time.
 */
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
interface Segment {start:number;end:number;bpm:number;bar:number}
interface Boundary {t:number;level:number;bar:number}
interface Window {start:number;end:number;bar:number}
export interface PhrasePlan {segments:Segment[];boundaries:Boundary[];persp:Window|null;hole:Window|null;texture:Window|null;duration:number}
export interface PhraseFrame {beat:number;beatPhase:number;barPhase:number;pulse:number;accent:number;eclipse:number;rim:number;persp:number;beams:number;hole:number;texture:number}

// Phases of light behind the globe, stepped through at 16- and 32-bar lines and locators.
const LOOKS=[
  {eclipse:0,rim:1},
  {eclipse:.22,rim:1.2},
  {eclipse:.08,rim:1.5},
  {eclipse:.38,rim:1.1},
  {eclipse:.16,rim:1.65},
  {eclipse:.5,rim:1.3},
] as const;

const plans=new WeakMap<Storyboard,PhrasePlan|null>();
export function phrasePlan(story:Storyboard):PhrasePlan|null{
  if(plans.has(story))return plans.get(story)!;
  const tempo=story.tempo,duration=story.sections.at(-1)?.end??0;
  if(!tempo?.length||!(duration>0)){plans.set(story,null);return null;}
  const segments=tempo.map(([start,bpm],i)=>({start,end:tempo[i+1]?.[0]??duration,bpm,bar:240/bpm}));
  const grid:Boundary[]=[];
  for(const s of segments){
    if(s.start>0)grid.push({t:s.start,level:3,bar:s.bar});
    for(let k=1;s.start+k*8*s.bar<s.end-.5;k++)grid.push({t:s.start+k*8*s.bar,level:k%4===0?3:k%2===0?2:1,bar:s.bar});
  }
  const barAt=(t:number)=>segments.findLast(s=>s.start<=t)?.bar??segments[0].bar;
  for(const section of story.sections.slice(1)){
    const near=grid.find(b=>Math.abs(b.t-section.start)<.6);
    if(near){near.t=section.start;near.level=4;}else grid.push({t:section.start,level:4,bar:barAt(section.start)});
  }
  grid.sort((a,b)=>a.t-b.t);
  const locators=grid.filter(b=>b.level===4);
  // The perspective shift: from the first locator past 45% of the song to the next locator at least 8 bars later.
  const from=locators.find(b=>b.t>=duration*.45),to=from&&locators.find(b=>b.t>=from.t+8*from.bar-.5);
  // The black hole: the 8 bars before the final locator, in the last third.
  const last=locators.at(-1),holeStart=last?last.t-8*last.bar:0;
  // The texture takeover: 16 bars of organic noise filling the sky, from the first locator past 66%, clear of the black hole.
  const late=locators.find(b=>b.t>=duration*.66),lateEnd=late?Math.min(late.t+16*late.bar,holeStart-2*late.bar):0;
  const plan:PhrasePlan={segments,boundaries:grid,duration,
    persp:from&&to?{start:from.t,end:to.t,bar:from.bar}:null,
    hole:last&&holeStart>duration*.66?{start:holeStart,end:last.t,bar:last.bar}:null,
    texture:late&&lateEnd>late.t+8*late.bar?{start:late.t,end:lateEnd,bar:late.bar}:null};
  plans.set(story,plan);return plan;
}

export function phraseFrame(story:Storyboard|null|undefined,time:number,out?:PhraseFrame):PhraseFrame|null{
  const plan=story?phrasePlan(story):null;if(!plan||!story)return null;
  const f=out??{beat:0,beatPhase:0,barPhase:0,pulse:0,accent:0,eclipse:0,rim:1,persp:0,beams:0,hole:0,texture:0};
  const seg=plan.segments.findLast(s=>s.start<=time)??plan.segments[0],beats=Math.max(0,(time-seg.start)*seg.bpm/60);
  f.beat=beats;f.beatPhase=beats%1;f.barPhase=(beats/4)%1;
  const stage=Math.max(0,Math.min(1,time/plan.duration)),section=story.sections.findLast(s=>s.start<=time);
  // The beat arc grows through the song and nearly rests in breaks.
  f.pulse=section?.break?.15:.3+.7*stage;
  // Light phases: the look of the previous change eases into the current one over 1 bar (2 at locators).
  let index=-1,count=0;for(let i=0;i<plan.boundaries.length&&plan.boundaries[i].t<=time;i++){index=i;if(plan.boundaries[i].level>=2)count++;}
  const b=index>=0?plan.boundaries[index]:null,scale=.6+.6*stage;
  const look=(n:number)=>LOOKS[((n%LOOKS.length)+LOOKS.length)%LOOKS.length];
  const now=look(count),before=look(count-1);
  const mix=b&&b.level>=2?smooth((time-b.t)/(b.bar*(b.level===4?2:1))):1;
  f.eclipse=(before.eclipse+(now.eclipse-before.eclipse)*mix)*scale;
  f.rim=1+((before.rim+(now.rim-before.rim)*mix)-1)*scale;
  f.accent=b?b.level/4*Math.exp(-(time-b.t)/b.bar*1.5):0;
  const w=plan.persp;
  f.persp=w?smooth((time-w.start)/(2*w.bar))*smooth((w.end-time)/(2*w.bar)):0;
  f.beams=f.persp*f.persp;
  const h=plan.hole;
  f.hole=h?smooth((time-h.start)/(2*h.bar))*smooth((h.end-time)/(1.5*h.bar)):0;
  const x=plan.texture;
  f.texture=x?smooth((time-x.start)/(2*x.bar))*smooth((x.end-time)/(2*x.bar)):0;
  return f;
}
