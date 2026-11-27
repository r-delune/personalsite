import test from 'node:test';
import assert from 'node:assert/strict';
import {splitLongSections,planSections,editSectionPlan} from '../scripts/section-plan.mjs';
import {parseLocators} from '../scripts/locators.mjs';
import {reanchorCards} from '../scripts/shot-cards.mjs';
test('plain locators coalesce without changing explicit grammar',()=>{
 const p=parseLocators([{t:0,name:'first'},{t:5,name:'later'},{t:20,name:'5'},{t:22,name:'rain comes in'},{t:40,name:'~ pads'}],100);
 assert.deepEqual(p.structure.majors.map(m=>[m.t,m.name]),[[5,'later'],[22,'rain comes in']]);
 assert(parseLocators([{t:0,name:'== first'},{t:3,name:'== second'}],100).errors.length);
});
test('long gaps split on bars while strong boundaries stay put and sparse data is deterministic',()=>{
 const sections=[{start:0,end:48},{start:48,end:199},{start:199,end:360}],a=splitLongSections(sections,null,120);
 assert(a.some(s=>s.at===48));assert(a.some(s=>s.at===199));
 const edges=[...a.map(s=>s.at),360];edges.slice(1).forEach((t,i)=>assert(t-edges[i]>=16&&t-edges[i]<=50));
 assert(a.filter(s=>s.source==='inferred-split').every(s=>s.at%2===0));assert.deepEqual(a,splitLongSections(sections,null,120));
});
test('manual split merge persists labels, and later locators replace inferred boundaries and move saved looks',()=>{
 const sections=[{start:0,end:120}],plan=planSections(sections,null,120);
 const edited=editSectionPlan(plan,{action:'split',time:20},120,120);
 assert(edited.starts.some(s=>s.at===20&&s.source==='manual'));
 const merged=editSectionPlan(edited,{action:'merge',index:1},120,120);assert.equal(merged.starts.length,plan.starts.length);
 const locators=[{t:0,name:'new intro'},{t:46,name:'rain comes in'},{t:80,name:'end'}];
 const next=planSections(sections,null,120,locators,edited);assert(next.starts.some(s=>s.at===20&&s.source==='manual'));assert(!next.starts.some(s=>s.source==='inferred-split'));
 const card={anchor:{locator:'rain comes in',fallbackT:40},weather:{lines:'wake'},status:'looks-right'};
 const before=JSON.stringify(card),moved=reanchorCards([card],locators)[0];assert.equal(moved.state,'moved');assert.equal(moved.t,46);assert.equal(JSON.stringify(card),before);
 assert.throws(()=>editSectionPlan(next,{action:'merge',index:2},120),/Ableton/);
});
