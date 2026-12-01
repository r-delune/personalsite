import {test} from 'node:test';import assert from 'node:assert/strict';
import {snowCount,snowFrame,sectionPulse} from '../src/components/stage/snow-story.ts';import {revealPlan,revealAt} from '../src/components/stage/reveal-plan.ts';import {packSectionVisuals,packPrivateTimelines,unpackPrivateStory} from '../src/components/stage/orchestration.ts';import {narrativeFor} from '../scripts/narrative-vu.mjs';import type {Storyboard} from '../src/components/stage/storyboard.ts';
const story={bpm:122,beatStartAtSec:.125,sections:[{start:0,end:31.5,pulse:false},{start:31.5,end:94.4,pulse:true},{start:94.4,end:125.9,pulse:false,break:true},{start:125.9,end:157.4,snowStill:true,pulse:false},{start:157.4,end:187.9,reveal:'frost-inside'},{start:187.9,end:204.6,break:true},{start:204.6,end:259.7,pulse:true},{start:259.7,end:283,act:'outro'}]} as Storyboard;
test('first snow has individually spaced deterministic births, then reaches full fall',()=>{
 assert.equal(snowCount(3.9,[4,27],1000),0);assert.equal(snowCount(4,[4,27],1000),1);assert.equal(snowCount(5.49,[4,27],1000),1);assert.equal(snowCount(5.5,[4,27],1000),2);assert.equal(snowCount(31,[4,27],1000),1000);
 const at=snowCount(20,[4,27],1000);snowCount(30,[4,27],1000);assert.equal(snowCount(20,[4,27],1000),at);
});
test('4/4 pulse follows the beat phase, accents beat one, and is silent in break/shift/outro after seeking',()=>{
 const beat=60/122,bar=.125+17*4*beat;assert.equal(sectionPulse(story,bar),1.3);assert(Math.abs(sectionPulse(story,bar+beat)-1)<1e-10);assert(sectionPulse(story,bar+.2)<.1);
 for(const t of [0,100,140,270])assert.equal(sectionPulse(story,t),0);const saved=sectionPulse(story,bar);sectionPulse(story,250);assert.equal(sectionPulse(story,bar),saved);
});
test('snow suspension settles over two native seconds, resumes, and ends with a solitary flake',()=>{
 assert.equal(snowFrame(story,125.9,1000).still,0);assert.equal(snowFrame(story,127.9,1000).still,1);assert.equal(snowFrame(story,159.4,1000).still,0);assert.equal(snowFrame(story,282,1000).count,1);assert.equal(snowFrame(story,283,1000).count,0);
});
test('reveal grows over ten seconds and leaves during the following break with no simultaneous inside/sky',()=>{
 const plan=revealPlan(story);assert.equal(plan.length,1);assert.equal(revealAt(plan,157.4).amount,0);assert.equal(revealAt(plan,170).amount,1);assert(revealAt(plan,190).amount<1);assert.equal(revealAt(plan,194).id,0);
 const twice={...story,sections:story.sections.map((s,i)=>i===6?{...s,reveal:'veins-sky' as const}:s)};assert.equal(revealPlan(twice).length,2);
});
test('compact private sections round-trip pulse, reveal and snow suspension losslessly',()=>{
 const source={...story,sections:story.sections.map(s=>({...s,energy:.5,dominant:'low'}))};assert.deepEqual(unpackPrivateStory(packPrivateTimelines(packSectionVisuals(source))),source);
});
test('Cloud Again uses current locator words rather than fixed timestamps, and preserves explicit overrides',()=>{
 const row={title:'Cloud Again',duration:283,worldKind:{world:'snow',reveal:'frost-inside'},story:{sections:story.sections},majors:[{t:0},{t:31.5,build:true},{t:94.4,break:true},{t:125.9,shift:true},{t:157.4,beauty:true},{t:187.9,break:true},{t:204.6,drop:true},{t:259.7,fadeout:true}]};
 const n=narrativeFor(row);assert(n.sections[1].pulse);assert(!n.sections[2].pulse);assert(n.sections[3].snowStill);assert.equal(n.sections[4].reveal,'frost-inside');assert.deepEqual(n.snowOnset,[4,27]);assert.equal(n.farGlobe,false); // Brian (1 Dec): no second globe by default
 assert.equal(narrativeFor(row,{sections:{'31.500':{pulse:false}}}).sections[1].pulse,false);
});

import {Scene,PlaneGeometry,ShaderMaterial,Vector2,type Mesh} from 'three';import {createFarGlobe} from '../src/components/stage/far-globe.ts';
test('distant globe stays eighteen percent size, follows slower parallax and does not dispose the shared main geometry',()=>{
 const scene=new Scene(),quad=new PlaneGeometry(2,2),material=new ShaderMaterial({uniforms:{uSnowWorld:{value:1},uCenter:{value:new Vector2(.1,.2)},uParallax:{value:new Vector2(.2,.3)},uRadius:{value:.6}}});
 let disposed=0;quad.addEventListener('dispose',()=>disposed++);const far=createFarGlobe(scene,quad,material);far.update();const mesh=scene.children[0] as Mesh<PlaneGeometry,ShaderMaterial>;
 assert.equal(mesh.visible,true);assert.equal(mesh.material.uniforms.uRadius.value,.108);assert(mesh.renderOrder>1&&mesh.renderOrder<2);assert(Math.abs(mesh.material.uniforms.uParallax.value.x-.07)<1e-10);assert(mesh.material.uniforms.uFarMain.value.toArray().every((v:number,i:number)=>Math.abs(v-[.15,.275,.6][i])<1e-10));
 material.uniforms.uSnowWorld.value=0;far.update();assert.equal(mesh.visible,false);far.dispose();assert.equal(disposed,0);quad.dispose();material.dispose();
});
