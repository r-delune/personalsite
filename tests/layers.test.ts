import test from 'node:test';
import assert from 'node:assert/strict';
import {LayerEnvelopes,sampleLayer,validLayers,type InstrumentLayers} from '../src/components/stage/layers.ts';
const fixture=(source:'auto'|'stems'='auto'):InstrumentLayers=>({version:1,source,rateHz:10,bass:Array(100).fill(255),drums:Array(100).fill(255),pads:Array(100).fill(255),lead:Array(100).fill(255),air:Array(100).fill(128),brightness:Array(100).fill(128),onsets:[[1,255],[1.2,128]],beat:{bpm:80,startSec:.2,confidence:.8}});
test('byte layers are interpolated by playback time and end at silence',()=>{
  assert.equal(sampleLayer([0,255],.05),.5);assert.equal(sampleLayer([0,255],-.1),0);
  assert.equal(sampleLayer([255],1),0);
});
test('both analysed mixes and real stems obey the same contract; corrupt or wrong-master arrays are rejected',()=>{
  assert(validLayers(fixture(),10));assert(validLayers(fixture('stems'),10));
  assert(!validLayers({...fixture(),bass:[300]}));assert(!validLayers(fixture(),20));
  assert(!validLayers({...fixture(),onsets:[[1,256]]}));
  assert(!validLayers({...fixture(),beat:{bpm:80,startSec:0,confidence:2}}));
});
test('drums attack faster than pads, release is gradual, and quiet layers settle in 1–2 seconds',()=>{
  const e=new LayerEnvelopes(),l=fixture();e.step(l,0,.1,true);
  assert(e.values.drums>e.values.pads);assert(e.values.bass>0&&e.values.bass<1);
  const prior=e.values.bass;
  e.step(l,0,.1,false);assert(e.values.bass>0&&e.values.bass<prior);
  for(let i=0;i<120;i++)e.step(l,0,1/60,false);
  assert(e.values.bass<prior*.1);assert(e.values.lead<.1);
});
test('onsets select independent cohorts only on uninterrupted playback and never on seek',()=>{
  const e=new LayerEnvelopes(),l=fixture();e.seek(.9);e.step(l,1.01,.11,true);
  assert.equal(e.events.filter(x=>x.age>=0).length,1);assert.equal(e.events[0].age,0);
  e.step(l,1.21,.2,true);assert.equal(e.events.filter(x=>x.age>=0).length,2);
  assert.notEqual(e.events[0].seed,e.events[1].seed);assert(e.events[1].strength<e.events[0].strength);
  e.seek(.9);assert(e.events.every(x=>x.age<0));e.step(l,5,.1,true);assert(e.events.every(x=>x.age<0));
});
test('buffering holds inputs and event ages; absent layers remain neutral and frames stay bounded',()=>{
  const e=new LayerEnvelopes();e.step(null,0,1,true);assert.equal(e.mix,0);assert.equal(e.values.bass,0);
  const l=fixture();for(let i=0;i<120;i++)e.step(l,i/60,1/60,true);
  const before=structuredClone({values:e.values,events:e.events});e.step(l,2,.1,true,true);
  assert.deepEqual({values:e.values,events:e.events},before);
  for(const v of Object.values(e.values))assert(v>=0&&v<=1);
});
