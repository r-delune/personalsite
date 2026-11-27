import test from 'node:test';
import assert from 'node:assert/strict';
import {makeStoryboard} from '../scripts/build-storyboards.mjs';
import {validateCard,proposeCards} from '../scripts/album-storyboard.mjs';
import {packSectionVisuals,unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {validStoryboard} from '../src/components/stage/storyboard.ts';
import {prepareSectionLooks,sectionLookAt} from '../src/components/stage/section-look.ts';
const card=(at,palette,surface)=>({anchor:{fallbackT:at},signature:false,rain:'auto',note:'draft',status:'draft',source:'inferred',updatedAt:'2026-11-22T00:00:00Z',palette,surface,texture:[.2,.4,.6,.3,.5]});
test('draft compilation uses sectionPlan and palette overrides without changing cover fallback',()=>{
 const item={id:'local:aaaaaaaaaaaaaaaaaaaaaaaa',title:'Draft',duration:120,boundariesSec:[30,90]},cover=['#7361d1','#7061d1'];
 const a=card(0,['#d3bd7e','#6fb8c3'],[1,.55,.5,8,.5]),b=card(60,['#79b4ab','#b1c4a1'],[2,.55,.5,8,.5]);
 const doc={version:1,cardsOnly:true,track:{id:item.id,slug:'draft',duration:120},palette:['#b9d9d3','#e3bd83'],paletteStatus:'draft',sectionPlan:{starts:[{at:0},{at:60}]},shotCards:[a,b]};
 const before=JSON.stringify(doc),s=makeStoryboard(item,null,cover,{authoring:doc});
 assert.equal(JSON.stringify(doc),before);assert.deepEqual(s.palette,doc.palette);assert.deepEqual(s.sections.map(s=>s.start),[0,60]);
 assert.deepEqual(s.sections.map(s=>s.look.palette),[a.palette,b.palette]);assert.deepEqual(s.sections.map(s=>s.surface[0]),[1,2]);assert.deepEqual(s.sections[1].texture,b.texture);
 assert.deepEqual(makeStoryboard(item,null,cover).palette,cover);
 const refilled=proposeCards({cards:[{...a,status:'looks-right'},b],story:s,settings:{peak:'none',sig:'none'},majors:[]});
 assert.deepEqual(refilled.find(c=>c.anchor.fallbackT===0),{...a,status:'looks-right'});assert.deepEqual(refilled.find(c=>c.anchor.fallbackT===60).palette,b.palette);
});
test('compact private visuals round-trip control ownership, including disabled signatures',()=>{
 const story={version:1,title:'Roundtrip',artist:'Test',bpm:null,palette:['#abcdef','#fedcba'],sections:[{start:0,end:30,energy:.5,dominant:'mid',character:'flowing',act:'rise',rung:2,signature:false,rain:'off',look:{palette:['#d3bd7e','#6fb8c3']},surface:[1,.5,.5,4,.5],texture:[.1,.2,.3,.4,.5]}],shots:[{at:0,pose:0}]};
 const encoded=packSectionVisuals(story);assert.deepEqual(unpackPrivateStory(encoded),story);assert(validStoryboard(encoded));assert(encoded.sections[0].look===undefined);assert.equal(unpackPrivateStory(encoded).sections[0].signature,false);
 assert.equal(validStoryboard({...encoded,sectionVisuals:[[null,null,null,null,null,99]]}),false);
 assert.throws(()=>validateCard({...card(0,['#abcdef','#fedcba'],[1,.5,.5,4,.5]),palette:['red','blue']}),/palette/);
});
test('reduced motion cuts headline palette while build growth retains native progress',()=>{
 const s={palette:['#abcdef','#fedcba'],sections:[{start:0,end:20,look:{palette:['#abcdef','#fedcba']}},{start:20,end:40,look:{palette:['#d3bd7e','#6fb8c3']}}]};
 const plan=prepareSectionLooks(s);assert.equal(sectionLookAt(plan,20.01,undefined,true).blend,1);assert(sectionLookAt(plan,20.01).blend>=.7);
 s.sections[1].look={...s.sections[1].look,build:true};const built=prepareSectionLooks(s);assert.equal(sectionLookAt(built,20.01,undefined,true).blend,1);assert(sectionLookAt(built,20.01,undefined,true).build<.01);
});
