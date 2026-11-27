import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSectionLooks,sectionLookAt} from '../src/components/stage/section-look.ts';
import {validStoryboard,type Storyboard} from '../src/components/stage/storyboard.ts';
const look=(flow:number)=>({palette:['#55bbcc','#cc77aa'] as [string,string],flow,stream:1,glow:.7});
const story:Storyboard={version:1,title:'Test',artist:'Test',bpm:145,palette:['#55bbcc','#cc77aa'],shots:[{at:0,pose:0},{at:20,pose:0}],sections:[{start:0,end:20,energy:.5,dominant:'mid',look:look(-.4)},{start:20,end:40,energy:.5,dominant:'mid',look:look(.4)}]};
test('section looks hold after a seek and reverse flow without resetting phase',()=>{
 const plan=prepareSectionLooks(story)!;
 assert.equal(sectionLookAt(plan,30).glow,.7);assert.equal(sectionLookAt(plan,30).stream,1);
 assert(Math.abs(sectionLookAt(plan,20-1e-6).phase-sectionLookAt(plan,20+1e-6).phase)<1e-5);
 assert(sectionLookAt(plan,21).phase<sectionLookAt(plan,20).phase);
 assert(sectionLookAt(plan,30).phase>sectionLookAt(plan,29).phase);
 const settled=sectionLookAt(plan,30);sectionLookAt(plan,2);assert.deepEqual(sectionLookAt(plan,30),settled);
});
test('legacy boards stay inactive and malformed section controls are rejected',()=>{
 const legacy={...story,sections:story.sections.map(({look,...s})=>s)};
 assert.equal(prepareSectionLooks(legacy),null);assert(validStoryboard(legacy));assert(validStoryboard(story));
 for(const bad of [{...look(0),flow:Infinity},{...look(0),stream:2},{...look(0),glow:-1},{...look(0),palette:['red','blue']}])assert.equal(validStoryboard({...story,sections:[{...story.sections[0],look:bad}]}),false);
});
test('organic backgrounds are opt-in, commit on boundaries and reconstruct after seeks',()=>{
 const organic={...story,sections:story.sections.map((s,i)=>({...s,look:{...s.look!,background:i===0?1:0}}))};
 assert(validStoryboard(organic));const plan=prepareSectionLooks(organic)!;
 assert.equal(sectionLookAt(plan,0).background,.7);assert.equal(sectionLookAt(plan,4).background,1);assert.equal(sectionLookAt(plan,10).background,1);
 assert(Math.abs(sectionLookAt(plan,20).background-.3)<1e-9);assert.equal(sectionLookAt(plan,24).background,0);assert.equal(sectionLookAt(plan,30).background,0);
 assert.equal(sectionLookAt(prepareSectionLooks(story)!,10).background,0);
 assert.equal(validStoryboard({...story,sections:[{...story.sections[0],look:{...look(0),background:2}}]}),false);
});

test('an authored build grows for the whole section and reconstructs continuously after seeks',()=>{
 const build={...story,sections:[{...story.sections[0],look:{...look(.3),build:true}},{...story.sections[1],look:look(.3)}]};
 assert(validStoryboard(build));const plan=prepareSectionLooks(build)!;
 const start=sectionLookAt(plan,0),middle=sectionLookAt(plan,10),late=sectionLookAt(plan,19.99),next=sectionLookAt(plan,20);
 assert.equal(start.density,.55);assert.equal(start.stream,.7);assert.equal(middle.build,.5);
 assert(start.density<middle.density&&middle.density<late.density);
 assert(start.glow<middle.glow);assert.equal(middle.glow,late.glow);
 assert(Math.abs(late.density-next.density)<.001);assert(Math.abs(late.phase-next.phase)<.01);
 sectionLookAt(plan,35);assert.deepEqual(sectionLookAt(plan,10),middle);
 assert.equal(validStoryboard({...story,sections:[{...story.sections[0],look:{...look(0),build:'yes'}}]}),false);
});
