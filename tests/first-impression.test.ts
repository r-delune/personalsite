import test from 'node:test';import assert from 'node:assert/strict';
import {prepareLife,sampleLife} from '../src/components/stage/first-impression.ts';
import type {Storyboard} from '../src/components/stage/storyboard.ts';
const story={title:'test',sections:[{start:0,end:8},{start:8,end:40},{start:40,end:64}]} as Storyboard;
test('life motion is seek-safe, deterministic, and continuous across majors',()=>{
 const plan=prepareLife(story)!,out={angle:0,spin:0};
 const forward={...sampleLife(plan,29,false,out)};sampleLife(plan,61,false,out);assert.deepEqual(sampleLife(plan,29,false,out),forward);
 assert.deepEqual(prepareLife(story),plan);
 for(const at of [8,40]){const a={...sampleLife(plan,at-1e-5,false,out)},b={...sampleLife(plan,at+1e-5,false,out)};assert(Math.abs(a.angle-b.angle)<1e-8);assert(Math.abs(a.spin-b.spin)<1e-5);}
 assert(sampleLife(plan,2,false,out).angle>0);assert(sampleLife(plan,60,false,out).spin>1);
 assert.deepEqual(sampleLife(plan,30,true,out),{angle:0,spin:0});assert.deepEqual(sampleLife(null,30,false,out),{angle:0,spin:0});
});
import {openerStory,openerLight} from '../src/components/stage/first-impression.ts';
import {validStoryboard} from '../src/components/stage/storyboard.ts';
test('opener is explicit, Outhere-only, and leaves reviewed source byte-identical',()=>{
 const source={version:1,title:'Outhere',artist:'test',bpm:120,palette:['#aabbcc','#bbccdd'],sections:[{start:0,end:104,energy:.5,dominant:'mid',look:{palette:['#aabbcc','#bbccdd'],flow:0,stream:0,glow:0}}],shots:[{at:0,pose:0}]} as Storyboard;
 const before=JSON.stringify(source);assert.equal(openerStory(source,false),source);
 const candidate=openerStory(source,true)!;assert.notEqual(candidate,source);assert.equal(JSON.stringify(source),before);assert(validStoryboard(candidate));assert.equal(candidate.peakAt,64);assert.equal(candidate.sections.find(s=>s.start===64)?.rung,5);assert.equal(candidate.signatureStrength,.5);
 assert.equal(openerStory({...source,title:'Other'},true)?.title,'Other');
 assert(openerLight(0,.5)<0);assert.equal(openerLight(40,.5),.5);assert(openerLight(104,.5)<0);
});
