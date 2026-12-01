import {worldRamp} from './worlds.ts';import {revealPlan,revealAt} from './reveal-plan.ts';import {branchingTexture} from './reveal-texture.ts';import {createPhysarum} from './physarum.ts';import {sectionPulse} from './snow-story.ts';
import type {RuntimeContext} from './runtime-context.ts';import type {Storyboard} from './storyboard.ts';
export function createRevealRuntime(input:RuntimeContext){
 let story:Storyboard|null=null,plan:ReturnType<typeof revealPlan>=[],sim:ReturnType<typeof createPhysarum>=null,frost:ReturnType<typeof branchingTexture>|null=null,branches:ReturnType<typeof branchingTexture>|null=null,dimensions='',active=0;
 function dispose(){sim?.dispose();sim=null;frost?.dispose();branches?.dispose();frost=branches=null;}
 return {update(){
  const s=input.bridge.getSnapshot(),u=input.renderU,enabled=s.ui==='storyboard'||s.route==='listen';
  if(story!==input.story){sim?.dispose();sim=null;story=input.story;plan=story?revealPlan(story):[];active=0;input.measureRevealSim=undefined;delete input.host.dataset.revealSimMedian;delete input.host.dataset.revealSimP95;delete input.host.dataset.revealSimSamples;}
  const r=story&&enabled&&!input.reduced()?(input.techniqueReveal??revealAt(plan,s.positionSec,story.techniqueOff)):{id:0,amount:0,growth:0,age:0};
  u.uReveal.value.set(r.id,r.amount,r.growth,r.age);input.host.dataset.reveal=String(r.id);
  if(!story||!r.id||r.amount<=0)return;
  const section=story.sections.find(x=>s.positionSec>=x.start&&s.positionSec<x.end),palette=section?.look?.palette??story.palette,ramp=worldRamp(story.worldKind??'drift',[palette[0],palette[1]]);
  u.uRevealLow.value.fromArray(ramp[0]);u.uRevealMain.value.fromArray(ramp[1]);u.uRevealHigh.value.fromArray(ramp[2]);
  if(r.id===1||r.id===2){
   const size=`${input.width}|${input.height}|${input.dpr}|${input.mobile}`;
   if(dimensions!==size||active!==r.id){sim?.dispose();sim=null;dimensions=size;}
   try{sim??=createPhysarum(input.renderer,input.width*input.dpr,input.height*input.dpr,input.mobile);if(!sim){u.uReveal.value.y=0;input.host.dataset.revealStatus='unsupported';return;}
    if(import.meta.env.DEV)input.measureRevealSim=()=>sim!.probe();
    const begin=s.positionSec-r.age;u.uRevealTrail.value=sim.update(r.age,t=>sectionPulse(story!,begin+t));input.host.dataset.revealPasses=String(sim.passes());input.host.dataset.revealResolution=`${sim.width}×${sim.height}`;const cost=sim.cost();if(cost?.median!==null&&cost?.median!==undefined){input.host.dataset.revealSimMedian=String(cost.median);input.host.dataset.revealSimP95=String(cost.p95);input.host.dataset.revealSimSamples=String(cost.samples);}
   }catch(error){u.uReveal.value.y=0;sim?.dispose();sim=null;input.host.dataset.revealStatus='fallback';console.warn('Reveal retained the world face.',error);}
  }else if(r.id===3){frost??=branchingTexture();u.uRevealTrail.value=frost;}
  else if(r.id===4){branches??=branchingTexture(true);u.uRevealTrail.value=branches;}
  active=r.id;
 },dispose};
}
