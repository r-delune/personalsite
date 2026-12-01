import type {Storyboard} from './storyboard.ts';
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
/** Ordinal arc: quiet opening, the strongest sixth/seventh tracks, a calm finale. */
export const ALBUM_INTENSITY=[.42,.54,.61,.68,.78,.96,1,.7,.38] as const;
export function albumIntensity(story:Storyboard){
  const index=(story.albumArc as {index?:number}|undefined)?.index;
  return index!==undefined?ALBUM_INTENSITY[Math.max(0,Math.min(8,index))]:.42+.58*Math.sin(Math.PI*(story.albumArc?.range[0]??0));
}
export function albumOpening(story:Storyboard){
  const duration=story.sections.at(-1)!.end;
  if(story.worldKind==='snow')return Math.max(1,Math.min(4,story.snowOnset?.[0]??4));
  // Outhere's assembly completes at its first actual section change.
  // Brian (1 Dec): every other track starts with its globe, fading up over 4 s. Only the opener assembles from dust.
  return story.albumArc?.range[0]===0?Math.max(.1,story.sections[0].end):Math.min(4,duration*.2);
}
export function albumEnding(story:Storyboard){return Math.min(12,story.sections.at(-1)!.end*.2);}
export function albumEndLevel(story:Storyboard){return story.sections.at(-1)?.act==='outro'?.025:.7;}
/** Stateful only at a track boundary; all within-track samples follow native audio time. */
export function createAlbumNarrative(){
  let previous:Storyboard|null=null,lastTime=0,start=.025,carried=false;
  const value={fade:1,body:1,assembly:-1,intensity:1,carried:false};
  return {sample(story:Storyboard|null,time:number,reduced=false,hold=false){
    if(!story&&previous&&hold)return value;
    if(!story?.albumArc){previous=null;carried=false;return Object.assign(value,{fade:1,body:1,assembly:-1,intensity:1,carried:false});}
    if(previous?.albumArc?.range[0]!==story.albumArc.range[0]){
      carried=!!previous?.albumArc&&Math.abs(previous.albumArc.range[1]-story.albumArc.range[0])<1e-6&&lastTime>=previous.sections.at(-1)!.end-albumEnding(previous)&&time<1;
      start=carried?value.fade:story.albumArc.range[0]===0?.025:.35;previous=story;
    }
    const duration=story.sections.at(-1)!.end,opening=smooth(time/albumOpening(story)),ending=smooth((time-duration+albumEnding(story))/albumEnding(story));
    lastTime=time;
    value.fade=reduced?1:(start+(1-start)*opening)*(1-(1-albumEndLevel(story))*ending);
    const opener=story.albumArc.range[0]===0;
    value.body=reduced||carried||!opener||story.worldKind==='snow'?1:smooth((opening-.15)/.85);
    value.assembly=reduced||carried||!opener||story.worldKind==='snow'||opening>=1?-1:opening;
    value.intensity=albumIntensity(story);value.carried=carried;
    return value;
  }};
}
