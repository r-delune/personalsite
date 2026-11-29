import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseLocators,parseLocator,validateStructure} from '../scripts/locators.mjs';
import {resolveProgression,planProgression,validateProgressions,overrideProgressionCard} from '../scripts/progressions.mjs';
import {difference} from '../scripts/vu-orchestration.mjs';
import {reconcileCards} from '../scripts/shot-cards.mjs';
import {sectionLookAt,prepareSectionLooks} from '../src/components/stage/section-look.ts';
import {privateWeatherStory} from '../scripts/weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {checkLocatorPrivacy} from '../scripts/check-locator-privacy.mjs';
const input=validateProgressions(JSON.parse(await readFile('inputs/vu-progressions.json','utf8')));
const make=(flags,n=10)=>Array.from({length:n},(_,i)=>({t:i*20,name:`section ${i}`,...flags[i]}));
const resolve=(majors,settings={},extra={})=>resolveProgression({majors,duration:majors.length*20,energy:majors.map((_,i)=>i),progression:input.progressions.A,settings:{maxStage:5,reverse:false,...settings},...extra});
test('marker words anywhere in plain labels are stripped and published additively',()=>{
 const parsed=parseLocators([{t:0,name:'sun BEAUTY'},{t:20,name:'drums BREAK beauty'},{t:40,name:'bass DROP BUILD'},{t:60,name:'PEAK strong'},{t:80,name:'tail FADEOUT'}],100);
 assert.deepEqual(parsed.errors,[]);assert.deepEqual(parsed.structure.majors.map(m=>m.name),['sun','drums beauty','bass','strong','tail']);
 assert(parsed.structure.majors[0].beauty);assert(parsed.structure.majors[1].break);assert(parsed.structure.majors[2].drop);assert(parsed.structure.majors[2].build);assert(parsed.structure.majors[3].peak);assert(parsed.structure.majors[4].fadeout);
 assert.deepEqual(validateStructure(parsed.structure,100).errors,[]);assert(!parsed.warnings.includes('BREAK on first section'));
 for(const word of ['PEAK','BREAK','BEAUTY','DROP','BUILD','FADEOUT'])for(const markedFirst of [true,false]){
  const rows=[{t:0,name:markedFirst?`hold ${word}`:'plain'},{t:5,name:markedFirst?'plain':`hold ${word}`}];const s=parseLocators(rows,30).structure;assert.equal(s.majors.length,1);assert(s.majors[0][word.toLowerCase()]);
 }
 const both=parseLocators([{t:0,name:'breakdown BREAK'},{t:5,name:'bass DROP'}],30);assert.equal(both.structure.majors.length,2);assert.deepEqual(parseLocators([{t:0,name:'a BREAK'},{t:2,name:'b DROP'}],30).errors,[]);assert(both.warnings.some(w=>w.includes('retained')));
 assert(!parseLocator({name:'breakwater peakish drops building fadeouts'}).item.peak);
 assert(parseLocators([{t:0,name:'BEAUTY a'},{t:20,name:'tail'}],40).warnings.every(w=>!w.includes('first')));
 assert(parseLocators([{t:0,name:'BREAK a'},{t:20,name:'tail'}],40).warnings.includes('BREAK on first section'));
 assert(parseLocators([{t:0,name:'a PEAK'},{t:20,name:'b PEAK'}],40).errors.includes('More than one PEAK'));
});
test('first stage, monotonic growth, repeated-stage variety, one peak and descending coda',()=>{
 const result=resolve(make({12:{peak:true}},17)),s=result.sections;
 assert.equal(s[0].stage,1);assert.equal(s[11].stage,5);assert(s.slice(1,12).every((v,i)=>v.stage>=s[i].stage));
 assert(s.slice(1).every((v,i)=>difference(v,s[i])>=2));assert.equal(s.filter(x=>x.signature!=='none').length,1);
 assert.equal(s[12].stage,6);assert.equal(s.at(-1).role,'ending');assert(s.slice(14,-1).every((v,i)=>v.stage<=s[i+13].stage));
 assert.equal(resolve(make({2:{peak:true},3:{break:true}},4)).sections.at(-1).role,'ending');
 assert.equal(resolve(make({2:{peak:true}},4),{}, {overrides:[undefined,undefined,undefined,'beauty']}).sections.at(-1).role,'beauty');
 const single=resolve(make({2:{peak:true}},4));assert.equal(single.sections[3].role,'ending');
});
test('break/drop cycles rotate colour, differ, increase hits, stay below peak, and retain soft coda hits',()=>{
 const s=resolve(make({1:{break:true},3:{break:true},5:{break:true},7:{break:true},9:{break:true},11:{peak:true},12:{break:true}},15)).sections;
 assert.deepEqual(s.filter(v=>v.role==='break').slice(0,5).map(v=>v.family),['cover','cool','warm','amber','cover']);
 const breaks=s.filter(v=>v.role==='break');for(let i=1;i<breaks.length;i++)assert(difference(breaks[i-1],breaks[i])>=2);
 const drops=s.filter(v=>v.drop);assert(drops.every(v=>v.stage<=5));assert(drops[0].hit<drops[1].hit&&drops[1].hit<drops[2].hit);assert.equal(s[13].hit,.15);
 assert.equal(s[2].stage,s[0].stage+1);
});
test('beauty overlays breaks, build makes a drop, optional drop advances cycle, fadeout owns coda',()=>{
 const s=resolve(make({1:{break:true,beauty:true},3:{build:true},5:{drop:true},6:{peak:true},7:{fadeout:true},8:{fadeout:true}},10));
 assert.equal(s.sections[1].role,'break');assert.equal(s.sections[1].orchestration.face,'iridescence');assert.equal(s.sections[1].rain.amount,0);assert(s.sections[3].build);assert.equal(s.sections[3].weather.overrides.buildGain,.6);assert(s.sections[4].drop);assert(s.sections[5].drop);assert(s.sections[5].cycle>s.sections[4].cycle);assert.equal(s.sections[7].role,'coda');assert(s.warnings.some(w=>w.includes('FADEOUT')));
});
test('reverse settles downward; cap uses capped peak content at full strength; inference is flagged',()=>{
 const s=resolve(make({7:{peak:true}}),{reverse:true}).sections;assert.equal(s[0].stage,5);assert.equal(s[6].stage,1);assert(s.slice(1,7).every((v,i)=>v.stage<=s[i].stage));
 const cap=resolve(make({7:{peak:true}}),{maxStage:4},{progression:input.progressions.C}).sections;
 assert.equal(cap[7].rain.amount,.4);assert.equal(cap[7].orchestration.strength,1);assert.equal(cap[6].stage,4);
 const partial=resolve([{t:0,name:'open'},{t:1,name:'next'},{t:17,name:'beauty',beauty:true},{t:41,name:'last'}],{}, {duration:56,energy:[0,.1,1,.2]});assert.equal(partial.peak,41);
 const inferred=resolve(make({},8));assert(inferred.inferred);assert(inferred.warnings.some(w=>w.includes('inferred')));assert(inferred.peak>=80);
});
const card=(name,t,extra={})=>({anchor:{locator:name,fallbackT:t},signature:false,rain:'auto',note:`private note ${name}`,status:'draft',source:'score',updatedAt:'2026-11-29T00:00:00.000Z',...extra});
test('draft generation preserves notes, protected cards, orphans and locator-relative overrides across moves and renames',()=>{
 const majors=make({5:{peak:true}},7),cards=majors.map((m,i)=>card(m.name,m.t,i===1?{status:'looks-right'}:i===2?{status:'redo'}:i===3?{source:'manual'}:i===4?{source:'edited'}:{}));cards.push(card('orphan',900,{anchor:{locator:'deleted',fallbackT:900,orphaned:true}}));cards[0].progression={id:'A',stage:1,role:'stage',override:'beauty'};
 const row={id:'test',majors,duration:140,story:{sections:majors.map((m,i)=>({start:m.t,end:m.t+20,energy:i/7}))},cards,doc:{shotCards:cards},palette:['#668899','#aabbcc']};
 const config={...input,tracks:{test:{progression:'A',maxStage:5,reverse:false}}},planned=planProgression(row,config);
 for(let i=1;i<=4;i++)assert.deepEqual(planned.doc.shotCards[i],cards[i]);assert.deepEqual(planned.doc.shotCards.at(-1),cards.at(-1));assert.deepEqual(planned.doc.shotCards.map(c=>c.note),cards.map(c=>c.note));assert.equal(planned.sections[0].role,'beauty');
 const peakOverride=resolve(majors,{}, {overrides:majors.map((_,i)=>i===4?'peak':undefined)});assert.equal(peakOverride.peak,80);assert.equal(peakOverride.sections.filter(s=>s.role==='peak').length,1);
 assert.throws(()=>overrideProgressionCard({...row,cards:planned.doc.shotCards},{index:7,value:2}),/active generated/);
 const overridden=overrideProgressionCard({...row,cards:planned.doc.shotCards},{index:0,value:2});assert.equal(overridden.cards[0].progression.override,2);assert.equal(planned.doc.shotCards[0].progression.override,'beauty');
 const renamed=majors.map((m,i)=>({...m,name:i?'moved '+i:'renamed',t:m.t+3}));const reconciled=reconcileCards(planned.doc.shotCards,renamed,majors);
 assert.equal(reconcileCards([cards.at(-1)],[{name:'deleted',t:900}]).placements[0].state,'orphaned');
 assert.equal(reconciled.cards[0].progression.override,'beauty');assert.equal(reconciled.cards[0].anchor.locator,'renamed');assert.equal(reconciled.cards[0].note,cards[0].note);
 assert.deepEqual(planProgression({...row,cards:planned.doc.shotCards,doc:planned.doc},config).changes,[]);
});
test('flip is seek-pure, bounded, monotone over 4.5s and an instant reduced-motion cut',()=>{
 const story={palette:['#112233','#445566'],sections:[{start:0,end:20,look:{palette:['#112233','#445566']}},{start:20,end:40,look:{palette:['#112233','#445566'],flip:true}},{start:40,end:60,look:{palette:['#112233','#445566']}}]};
 const plan=prepareSectionLooks(story);let last=0,maxStep=0;
 for(let i=0;i<=450;i++){const value=sectionLookAt(plan,20+i/100).flip;assert(value>=last&&value<=1);maxStep=Math.max(maxStep,value-last);last=value;}
 assert(maxStep<.004);assert.equal(sectionLookAt(plan,20).flip,0);assert(sectionLookAt(plan,21.5).flip<1);assert.equal(sectionLookAt(plan,24.5).flip,1);
 assert.equal(sectionLookAt(plan,19.99,undefined,true).flip,0);assert.equal(sectionLookAt(plan,20,undefined,true).flip,1);assert.equal(sectionLookAt(plan,40,undefined,true).flip,0);
 assert.equal(sectionLookAt(plan,19.9).paletteBlend,0);assert(sectionLookAt(plan,21.5).paletteBlend<1);
 const at=sectionLookAt(plan,22).flip;sectionLookAt(plan,55);assert.equal(sectionLookAt(plan,22).flip,at);
});
test('privacy check rejects the progression recipe in a built artifact',async()=>{
 const root=await mkdtemp(join(tmpdir(),'progression-privacy-'));
 try{for(const d of ['.local-tracks/authoring','public/data/storyboards','dist'])await mkdir(join(root,d),{recursive:true});await writeFile(join(root,'dist','vu-progressions.json'),JSON.stringify(input));await assert.rejects(checkLocatorPrivacy(root));}finally{await rm(root,{recursive:true,force:true});}
});
test('BUILD compiles an existing arrival gather at the next locator without scheduling a signature',()=>{
 const majors=make({1:{build:true},4:{peak:true}},6),sections=majors.map(m=>({start:m.t,end:m.t+20,energy:.5,dominant:'mid'}));
 const row={id:'test',title:'Build test',duration:120,palette:['#668899','#aabbcc'],majors,cards:[],doc:{shotCards:[]},story:{version:1,title:'Build test',artist:'Test',bpm:120,palette:['#668899','#aabbcc'],sections,shots:sections.map(s=>({at:s.start,pose:0})),markers:[]}};
 const config={...input,tracks:{test:{progression:'A',maxStage:5,reverse:false}}},plan=planProgression(row,config);
 const story=unpackPrivateStory(privateWeatherStory({...row,cards:plan.doc.shotCards})),marker=story.markers.find(m=>m.at===40);
 assert.equal(marker.lead,20);assert.equal(marker.kind,'arrival');assert.equal(story.sections[1].look.build,true);assert.equal(story.sections.filter(s=>s.signature).length,1);assert.equal(story.peakAt,80);
});
test('SHIFT changes the scene without stepping the stage; themes and hits pass through',()=>{
 const plain=resolve(make({9:{peak:true}}));
 const shifted=resolve(make({4:{shift:true,theme:2,hit:true},9:{peak:true}}));
 assert.equal(shifted.sections[4].stage,shifted.sections[3].stage,'SHIFT holds the stage reached so far');
 assert(plain.sections[4].stage>=plain.sections[3].stage);
 assert.equal(shifted.sections[4].shift,true);assert.equal(shifted.sections[4].theme,2);assert.equal(shifted.sections[4].moment,true);
 assert(shifted.sections[5].stage>=shifted.sections[4].stage,'the climb continues after a SHIFT');
});
