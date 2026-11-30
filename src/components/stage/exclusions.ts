import {stageExclusionRects} from './exclusion-rects.ts';
import {MAX_EXCLUSIONS} from './params.ts';
import type {StageBridge} from '../../lib/stage-bridge.ts';
import type {StageUniforms} from './scene.ts';

/** Contained review canvases never inherit full-page exclusion rectangles. */
export function createExclusionUpdater(input:{contained?:boolean;bridge:StageBridge;uniforms:StageUniforms;width:number;height:number}){
  return ()=>{
    const rects=input.contained?[]:input.bridge.getExclusionRects();
    const slots=input.uniforms.uExcl.value;
    const visible=stageExclusionRects(rects,input.width,input.height,MAX_EXCLUSIONS);
    for(let i=0;i<visible.length;i++){const r=visible[i];slots[i].set(r.left,r.top,r.right,r.bottom);}
    input.uniforms.uExclCount.value=visible.length;
  };
}
