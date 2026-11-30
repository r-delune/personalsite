import test from 'node:test';import assert from 'node:assert/strict';import {surfaceRecipe,validSurfaceRecipe} from '../src/components/stage/surface-synth.ts';import {planSurfaces} from '../scripts/surface-synth.mjs';
test('recipes reproduce seeds',()=>{for(let i=0;i<100;i++){assert.deepEqual(surfaceRecipe('x',i),surfaceRecipe('x',i));assert.ok(validSurfaceRecipe(surfaceRecipe('x',i)));}});
test('surface planner never repeats adjacent unpinned main layers and saves seeded overrides',()=>{const row:any={id:'x',duration:200,cards:[],story:{sections:Array.from({length:10},(_,i)=>({start:i*20,end:(i+1)*20}))}};const cues=planSurfaces(row);for(let i=1;i<cues.length;i++)assert.notEqual(cues[i][0],cues[i-1][0]);row.cards=[{anchor:{fallbackT:0},surfaceSeed:42}];assert.equal(planSurfaces(row)[0][1],42);});

import {applyCalmStage} from '../src/components/stage/calm-stage.ts';
test('ordinary audio resets private visual channels even after a Vũ handoff',()=>{
  const vector=()=>({value:{values:[7,1,1,42],set(...values:number[]){this.values=values;}}});
  const u={uPrivateStage:{value:1},uParticleState:vector(),uBackdrop:vector(),uAtmosphere:vector()};
  for(let frame=0;frame<3600;frame++){applyCalmStage(u);assert.equal(u.uPrivateStage.value,0);for(const name of ['uParticleState','uBackdrop','uAtmosphere'] as const)assert.deepEqual(u[name].value.values,[0,0,0,0]);}
});
