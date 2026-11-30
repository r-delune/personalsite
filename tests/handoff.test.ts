import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector2,Color} from 'three';
import {createHandoff} from '../src/components/stage/handoff.ts';
import type {StageUniforms} from '../src/components/stage/scene.ts';

test('live handoff retains old time and controls until relocation, reveals once and settles to the new scene',()=>{
  const u={uCenter:{value:new Vector2(0,0)},uRadius:{value:1},uParallax:{value:new Vector2(0,0)},uPathFade:{value:1},uAccent:{value:new Color('#102030')}};
  let revealed=0;
  const handoff=createHandoff(u as unknown as StageUniforms,()=>revealed++);
  handoff.markRendered(8);handoff.request(7);
  const nextFrame=()=>{u.uCenter.value.set(.8,.4);u.uRadius.value=.6;u.uParallax.value.set(.1,.2);u.uAccent.value.set('#abcdef');};
  nextFrame();handoff.apply(.125);handoff.markRendered(42);
  assert.equal(handoff.path.holdOld,true);assert.equal(handoff.renderedTime,8);assert.equal(handoff.outgoingPlanVersion,7);
  assert.equal(u.uAccent.value.getHexString(),'102030');assert.equal(revealed,0);assert(u.uPathFade.value>0&&u.uPathFade.value<1);
  nextFrame();handoff.apply(.125);handoff.markRendered(42);
  assert.equal(handoff.path.holdOld,false);assert.equal(handoff.renderedTime,42);assert.equal(revealed,1);assert.equal(u.uPathFade.value,0);
  assert.equal(u.uCenter.value.x,.4);assert.equal(u.uRadius.value,.8);
  nextFrame();handoff.apply(.25);
  assert.equal(handoff.path.active,false);assert.equal(u.uCenter.value.x,.8);assert.equal(u.uRadius.value,.6);assert.equal(u.uPathFade.value,1);assert.equal(revealed,1);
});
