import {PathHandoff} from './path-handoff.ts';
import {createControlDraft} from './compositor.ts';
import type {StageUniforms} from './scene.ts';

/** Carries one live scene through interruption; never stores a previous rendered frame. */
export function createHandoff(renderU:StageUniforms,onReveal:()=>void){
  const path=new PathHandoff(),outgoing=createControlDraft(renderU);
  let outgoingPlanVersion=0,outgoingTime=0,renderedTime=0;
  return {
    path,
    get outgoingPlanVersion(){return outgoingPlanVersion;},
    get renderedTime(){return renderedTime;},
    request(planVersion:number){
      outgoing.capture();outgoingTime=renderedTime;outgoingPlanVersion=planVersion;path.request();
    },
    apply(dt:number){
      const cx=renderU.uCenter.value.x,cy=renderU.uCenter.value.y,radius=renderU.uRadius.value,px=renderU.uParallax.value.x,py=renderU.uParallax.value.y;
      const held=path.holdOld;path.step(dt);if(path.holdOld)outgoing.copy();renderU.uPathFade.value=path.alpha;
      if(path.active){
        const old=outgoing.draft,t=path.progress;
        renderU.uCenter.value.set(old.uCenter.value.x+(cx-old.uCenter.value.x)*t,old.uCenter.value.y+(cy-old.uCenter.value.y)*t);
        renderU.uRadius.value=old.uRadius.value+(radius-old.uRadius.value)*t;
        renderU.uParallax.value.set(old.uParallax.value.x+(px-old.uParallax.value.x)*t,old.uParallax.value.y+(py-old.uParallax.value.y)*t);
      }
      if(held&&!path.holdOld)onReveal();
    },
    markRendered(position:number){renderedTime=path.holdOld?outgoingTime:position;},
  };
}
