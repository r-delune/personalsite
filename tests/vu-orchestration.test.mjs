import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planTrack,difference,orchestrationWarnings,scoreLook,timedScoreRows} from '../scripts/vu-orchestration.mjs';
import {stripWeather} from '../src/components/stage/weather-cards.ts';
import {sampleFaces,faceTimeline} from '../src/components/stage/orchestration.ts';
const score=JSON.parse(readFileSync('inputs/vu-orchestration.json'));
const track=score.tracks['roam:1073'];
const old={anchor:{fallbackT:0},rung:2,signature:false,rain:'auto',note:'keep',source:'inferred',status:'looks-right',updatedAt:'2026-11-21T00:00:00Z',weather:{look:null,lines:'wake',rain:'off',mist:false,overrides:{}}};
const row={id:'roam:1073',title:'Fixture',duration:120,settings:{peak:'full'},cards:[old,{...old,anchor:{fallbackT:40},status:'redo'}],majors:[],doc:{cardsOnly:true,shotCards:[old]},story:{sections:[{start:0,end:40},{start:40,end:80},{start:80,end:120}]},sectionPlan:null};
test('expected table has nine tracks, 69 source rows, all eight joins and full closer',()=>{
 assert.equal(Object.keys(score.tracks).length,9);assert.equal(Object.values(score.tracks).reduce((sum,t)=>sum+t.rows.length,0),69);assert.equal(score.handovers.length,8);assert.equal(Object.values(score.tracks).at(-1).fractal,'full');
});
test('Outhere follows its seven original locator times rather than repeating the opener',()=>{
 const track=score.tracks['site:188754103'];
 const anchors=[['Out there',0],['growing',8],['whistles',16],['sun beauty',39.95674793956044],['bass',64],['voicebutsame',80],['volumnedown',96]];
 assert.deepEqual(track.rows.map(s=>[s.label,s.at]),anchors);
 const fixture={...row,cards:[],doc:{},majors:anchors.map(([name,t])=>({name,t})),duration:104.01955,story:{sections:track.rows.map((s,i)=>({start:s.at,end:track.rows[i+1]?.at??104.01955}))}};
 const cards=planTrack(fixture,track).doc.shotCards;
 assert.deepEqual(cards.map(c=>c.weather.look.split(' · ').at(-1)),track.rows.map(s=>s.label));
 assert.deepEqual(cards.map(c=>c.orchestration.stage),[0,1,3,4,5,5,0]);
 assert.deepEqual(cards.map(c=>c.weather.mist),[false,false,false,false,false,false,true]);
});
test('short Outhere uses selected-render locator names ahead of scaled source timing',()=>{
 const track=score.tracks['site:188754103'];
 const majors=[{name:'growing',t:1},{name:'sun beauty',t:17},{name:'voicebutsame',t:41}];
 const fixture={...row,cards:[],duration:56.0065,doc:{sourceTiming:{duration:104.01955}},majors,story:{sections:[0,1,17,41].map((start,i,a)=>({start,end:a[i+1]??56.0065}))}};
 const timings=timedScoreRows(fixture,track);
 assert.deepEqual(majors.map(m=>timings.find(t=>t.label===m.name).at),[1,17,41]);
 const cards=planTrack(fixture,track).doc.shotCards;
 assert.deepEqual(cards.map(c=>c.orchestration.stage),[0,1,4,5]);
 assert(cards.every(c=>!c.weather.mist&&c.weather.rain==='off'));
 assert.equal(scoreLook(track.rows.at(-1),track).weather.mist,true);
});
test('dry planning preserves reviewed/redo bytes and inputs, fills only draft/missing, and is idempotent',()=>{
 const before=JSON.stringify(row),plan=planTrack(row,track);assert.equal(JSON.stringify(row),before);assert.equal(JSON.stringify(plan.doc.shotCards[0]),JSON.stringify(old));assert.equal(plan.doc.shotCards[1].status,'redo');assert.equal(plan.changes.length,1);
 const again=planTrack({...row,cards:plan.doc.shotCards,doc:plan.doc},track);assert.equal(again.changes.length,0);
});
test('two concrete differences, warning reason propagation, and private projection',()=>{
 const a=planTrack({...row,cards:[],doc:{}},track).doc.shotCards;assert(difference(a[1],a[2])>=2);
 const album={runningOrder:['x'],tracks:{x:{peak:'soft'}},album:{ruleOverrides:{8:'review intentionally repeated'}},orchestration:{tracks:{x:track}}};
 const warnings=orchestrationWarnings(album,[{...row,id:'x',cards:[a[0],{...a[0],anchor:{fallbackT:40}}]}]);assert(warnings.some(w=>w.rule===8&&w.overrideReason));
 const stripped=stripWeather({sections:[{}],weather:[a[0].weather],faceScore:[[0,0,1,.5,0,0]]});assert.equal(stripped.weather,undefined);assert.equal(stripped.faceScore,undefined);
});
test('face sampling is seek-pure and kept effects substitutions are reported',()=>{
 const plan=planTrack({...row,cards:[],doc:{}},track,{reviewedKills:{rivers:'wake'}});assert(plan.substitutions.length);assert(plan.doc.shotCards.every(c=>c.weather.lines==='wake'));
 const timeline=faceTimeline(plan.doc.shotCards.map(c=>({at:c.anchor.fallbackT,look:c.orchestration})));assert.deepEqual(sampleFaces(timeline,83),sampleFaces(timeline,83));
});
test('a section seek settles face strength and mix instead of showing the preceding face',()=>{
 const timeline=[[0,0,0,.2,0,0],[20,0,7,.8,6,1]];
 assert(sampleFaces(timeline,20.01).mix<.01);
 assert.deepEqual(sampleFaces(timeline,20.01,true),{a:0,b:7,mix:1,strength:.8,fold:6,lead:1});
 const a={palette:['#abcdef','#fedcba'],surface:[1,.5,1,2,1],texture:[.1,.2,.3,.4,.5]},b={palette:['#112233','#ddffee'],surface:[2,.5,1,2,1],texture:[.5,.4,.3,.2,.1]};assert(difference(a,b)>=2);
});

test('packed private transport round-trips exact weather and marker semantics',async()=>{
 const {packWeather,unpackWeather,validPackedWeather}=await import('../src/components/stage/weather-cards.ts');
 const {packMarkers,unpackPrivateStory}=await import('../src/components/stage/orchestration.ts');
 const weather=[{at:0,value:{look:null,lines:'rivers',rain:'veil',mist:true,overrides:{mist:.35,density:20}}}];
 assert(validPackedWeather(packWeather(weather)));assert.deepEqual(unpackWeather(packWeather(weather)),weather);
 assert.equal(validPackedWeather([[0,99,0,0]]),false);
 const markers=[{at:12,time:11.9,kind:'arrival',strength:.5,band:'low',from:'mid',minor:false,source:'score',lead:4}];assert.deepEqual(unpackPrivateStory({markersPacked:packMarkers(markers)}).markers,markers);
});
