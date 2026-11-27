import test from 'node:test';
import assert from 'node:assert/strict';
import {createRainFrame,particleRainAt,validParticleRain} from '../src/components/stage/particle-weather.ts';
import type {Storyboard} from '../src/components/stage/storyboard.ts';
const story=():Storyboard=>({version:1,title:'Rain',artist:'Test',bpm:120,palette:['#abcdef','#fedcba'],shots:[{at:0,pose:0}],sections:[
  {start:0,end:20,energy:.6,dominant:'low',rain:{amount:.6,wind:.2,arrive:true}},
  {start:20,end:62.95,energy:.8,dominant:'mid',rain:{amount:.4,wind:.3,arrive:false}},
  {start:62.95,end:90,energy:.4,dominant:'high',rain:'off'},
]});
test('rain reconstructs arrival, continuous section clock, leaving and exact seeks',()=>{
  const s=story(),f=createRainFrame();
  assert.equal(particleRainAt(s,0,f).amount,0);
  assert.equal(particleRainAt(s,6,f).amount,.3);
  assert.equal(particleRainAt(s,12,f).amount,.6);
  assert.equal(particleRainAt(s,20,f).amount,.6);
  assert.equal(particleRainAt(s,24,f).amount,.4);
  assert.equal(f.age,24);
  assert.equal(particleRainAt(s,62.95,f).leaving,0);
  assert.ok(particleRainAt(s,68.95,f).amount>0);
  assert.equal(particleRainAt(s,74.95,f).amount,0);
  const reference={...particleRainAt(s,8,f)};
  particleRainAt(s,80,f);particleRainAt(s,1,f);
  assert.deepEqual(particleRainAt(s,8,f),reference);
  assert.equal(particleRainAt(s,8,f,true).amount,0);
  assert.equal(particleRainAt(s,8,f,false,false).amount,0);
});
test('short sections start from the interpolated amount and off states stay off',()=>{
  const s=story();s.sections[0].end=3;s.sections[1].start=3;
  const f=createRainFrame(),before=particleRainAt(s,3-1e-6,f).amount;
  assert.ok(Math.abs(particleRainAt(s,3,f).amount-before)<1e-6);
  assert.equal(particleRainAt(null,20,f).amount,0);
  assert.equal(validParticleRain({amount:.6,wind:.2,arrive:true}),true);
  for(const bad of [{amount:2,wind:0,arrive:true},{amount:.6,wind:NaN,arrive:true},{amount:.6,wind:0,arrive:1}])assert.equal(validParticleRain(bad),false);
});
