import {techniqueMomentAmount} from './technique-plan.ts';
import {techniqueByCode,techniqueById,type TechniqueFrame} from './techniques.ts';
import type {RuntimeContext} from './runtime-context.ts';
/** The authored contributions run first. Explicit catalogue choices are layered last. */
export function applyTechniques(input:RuntimeContext){
 const u=input.renderU,snap=input.bridge.getSnapshot(),story=input.story,t=snap.positionSec;
 u.uCatalogueSky.value.set(0,0,0,0);u.uTechniqueHistory.value=0;
 input.techniqueWorld=undefined;input.techniqueLegacy=false;input.techniqueReveal=undefined;
 if(!story||!(snap.ui==='storyboard'||snap.route==='listen'))return;
 const index=story.sections.findLastIndex(s=>s.start<=t),section=story.sections[index];if(!section)return;
 // Off stops automatic legacy contributions. Manual choices below can still preview them.
 const off=story.techniqueOff??[36,94,180,181,182];
 if(off.includes(36)){if(u.uParticleState.value.x===6)u.uParticleState.value.x=0;if(u.uParticleState.value.y===6)u.uParticleState.value.y=0;}
 if(off.includes(94)){if(u.uFace.value.x===4)u.uFace.value.x=0;if(u.uFace.value.y===4)u.uFace.value.y=0;}
 if(off.includes(180))u.uShock.value.y=0;if(off.includes(181))u.uRingAlpha.value=0;
 const solo=import.meta.env.DEV?input.techniqueSolo:null;
 if(solo){u.uAtmosphere.value.set(7,0,0,t);u.uBackdrop.value.set(0,0,0,0);u.uTheme.value.set(0,0,0,0);u.uSynth.value.w=0;u.uFaceEnabled.value=0;u.uDevice.value.set(0,0,0,0);u.uOrganic.value.set(0,0);u.uRingAlpha.value=0;u.uShock.value.y=0;input.techniqueReveal={id:0,amount:0,growth:0,age:0};}
 const manual=import.meta.env.DEV&&input.techniquePreview?.track===snap.itemId&&input.techniquePreview.section===index?input.techniquePreview.codes:story.techniqueRows?.find(r=>r[0]===index)?.[1]??[];
 // A world is a track foundation even when selected at a particular locator.
 const world=story.techniqueRows?.flatMap(r=>r[1]).map(techniqueByCode).find(x=>x?.family==='GPU worlds');
 const selected=solo?[techniqueById(solo)].filter(Boolean):manual.map(techniqueByCode).filter(Boolean);
 const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const amount=solo?1:smooth((t-section.start)/3)*smooth((section.end-t)/3);
 const f:TechniqueFrame={u,time:input.reduced()?0:t,age:solo?12+Math.max(0,t-(input.techniqueSoloAt??t)):t-section.start,amount:input.reduced()?.35:amount};
 if(world&&!solo)world.drive(f);
 if(!solo){
  // The catalogue owns new automatic sky moments, preventing old textures from
  // layering another sky wash over them. Particle texture IDs remain intact.
  if(story.techniqueOn||story.techniquePlan){u.uAtmosphere.value.x=7;u.uCloudGain.value=0;}
  for(const code of story.techniqueOn??[])techniqueByCode(code)?.drive({...f,amount:input.reduced()?.35:1});
  const manualSky=selected.some(t=>t?.family==='Sky'||t?.family==='Theme washes');
  for(const row of story.techniquePlan??[]){if(t<row[1]||t>=row[2]||manualSky&&['Sky','Theme washes'].includes(techniqueByCode(row[0])?.family??''))continue;
   techniqueByCode(row[0])?.drive({...f,age:t-row[1],amount:input.reduced()?0:techniqueMomentAmount(row,t)});
  }
 }
 if(selected.some(t=>t?.family==='Sky')){u.uAtmosphere.value.x=7;u.uCloudGain.value=0;}
 for(const technique of selected)technique!.drive(f);
 input.techniqueWorld=f.world;input.techniqueLegacy=f.legacy;
 if(f.reveal)input.techniqueReveal={id:f.reveal,amount:f.amount,growth:solo?1:smooth(f.age/12),age:f.age};
 input.host.dataset.techniqueSolo=solo??'';input.host.dataset.techniques=selected.map(t=>t!.id).join(',');
}
