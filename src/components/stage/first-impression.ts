import type { Storyboard } from './storyboard.ts';
export interface LifePlan { starts:Float64Array; ends:Float64Array; angles:Float64Array }
export function prepareLife(story:Storyboard|null):LifePlan|null {
 if(!story)return null;
 let seed=2166136261;for(const char of story.title)seed=Math.imul(seed^char.charCodeAt(0),16777619);
 const angles=new Float64Array(story.sections.length+1);
 story.sections.forEach((_,i)=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const magnitude=(10+10*(seed/4294967296))*Math.PI/180;
  angles[i+1]=angles[i]+(i%2?-1:1)*magnitude;
 });
 return {starts:Float64Array.from(story.sections,s=>s.start),ends:Float64Array.from(story.sections,s=>s.end),angles};
}
/** Native-clock and C1 at every section boundary; no event history or allocation. */
export function sampleLife(plan:LifePlan|null,time:number,reduced:boolean,out:{angle:number;spin:number}) {
 out.angle=0;out.spin=0;if(!plan||reduced)return out;
 let i=0;while(i+1<plan.starts.length&&time>=plan.starts[i+1])i++;
 const q=Math.max(0,Math.min(1,(time-plan.starts[i])/(plan.ends[i]-plan.starts[i]))),ease=q*q*(3-2*q);
 out.angle=plan.angles[i]+(plan.angles[i+1]-plan.angles[i])*ease;
 out.spin=Math.max(0,time)*.08;return out;
}

/** Alternative runtime data only. The input, cards and album files are untouched. */
export function openerStory(source:Storyboard|null,enabled:boolean):Storyboard|null {
 if(!enabled||!source||source.title.trim().toLowerCase()!=='outhere')return source;
 const duration=source.sections.at(-1)!.end;if(duration<100||duration>108)return source;
 const story=structuredClone(source),boundaries=[0,8,16,28,40,64,80,96,duration],rungs=[1,2,3,3,4,5,4,2];
 story.sections=boundaries.slice(0,-1).map((start,i)=>{
  const original=source.sections.find(section=>start>=section.start&&start<section.end)??source.sections[0];
  const section={...original,start,end:boundaries[i+1],rung:rungs[i]};
  if(section.look)section.look={...section.look,glow:[0,.15,.25,.45,.65,1,.8,.15][i]};
  delete section.break;return section;
 });
 story.shots=story.sections.map(section=>({at:section.start,pose:source.shots.filter(shot=>shot.at<=section.start).at(-1)?.pose??0}));
 story.peakAt=64;story.signature='storm';story.signatureStrength=.5;
 story.arc={...(source.arc??{source:'inferred',shape:'rise-fall',minors:[]}),peak:64,peakInferred:false,signatureOverride:true};
 return story;
}
/** Use the existing light channel for eclipse/opening and the unapproved-weather fallback ending. */
export function openerLight(time:number,base:number){
 const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 if(time<16)return -.82+(base+.82)*smooth(time/16);
 if(time>96)return base+(-.82-base)*smooth((time-96)/8);
 return base;
}
