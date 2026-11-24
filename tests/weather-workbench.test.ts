import {makeStoryboard} from '../scripts/build-storyboards.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {editWeatherCards,saveWeatherAuthoring} from '../scripts/weather-authoring.mjs';
import {weatherTimeline} from '../scripts/weather-workbench.mjs';
import {stripWeather} from '../src/components/stage/weather-cards.ts';
import {prepareWeatherTimeline,sampleWeatherTimeline} from '../src/components/stage/weather-timeline.ts';
import {storyboardDigest} from '../scripts/album-storyboard.mjs';
const weather={look:null,lines:'exhale' as const,rain:'off' as const,mist:false,overrides:{}};
const sections=[{start:0,end:10},{start:10,end:20},{start:20,end:30}];
const card=(at:number,status='draft')=>({anchor:{fallbackT:at},status,signature:false,rain:'auto',source:'inferred',note:'',updatedAt:'2026-11-20T00:00:00Z'});
test('section save, replace and clear preserve unrelated and reviewed cards',()=>{
 const protectedCard=card(10,'looks-right'),doc={shotCards:[card(0),protectedCard,card(20)]};const before=JSON.stringify(doc);
 const result=editWeatherCards(doc,sections,{scope:'section',index:0,weather});assert.deepEqual(result.changes,[0]);assert.equal(JSON.stringify(result.doc.shotCards[1]),JSON.stringify(protectedCard));assert.equal(JSON.stringify(doc),before);
 assert.throws(()=>editWeatherCards(doc,sections,{scope:'section',index:1,weather}),/looks right/);
 const replace=editWeatherCards(doc,sections,{scope:'section',index:1,weather,confirmReviewed:true});assert.equal(replace.doc.shotCards[1].status,'draft');
 const clear=editWeatherCards(result.doc,sections,{scope:'clear',index:0});assert.equal(clear.doc.shotCards[0].weather,undefined);
});
test('remaining fills only missing looks and skips protected cards',()=>{
 const doc={shotCards:[{...card(0),weather},card(10,'looks-right'),card(20)]};const result=editWeatherCards(doc,sections,{scope:'remaining',index:0,weather:{...weather,lines:'wake'}});assert.deepEqual(result.changes,[2]);assert.equal(result.doc.shotCards[0].weather.lines,'exhale');assert.equal(result.doc.shotCards[1].weather,undefined);
});
test('saved timeline survives card compilation while public projection strips it',()=>{
 const doc=editWeatherCards({shotCards:[]},sections,{scope:'section',index:1,weather}).doc;
 const timeline=weatherTimeline({story:{sections},cards:doc.shotCards,majors:[]});const rebuilt=JSON.parse(JSON.stringify({sections,weather:timeline}));assert.equal(rebuilt.weather.find((w:{at:number})=>w.at===10).value.lines,'exhale');assert.equal(stripWeather(rebuilt).weather,undefined);assert.equal(doc.shotCards[0].weather.lines,'exhale');
 const prepared=prepareWeatherTimeline(timeline);assert.equal(sampleWeatherTimeline(prepared,12).mix,.5);assert.equal(sampleWeatherTimeline(prepared,12).to.line,'exhale');assert.equal(sampleWeatherTimeline(prepared,4).to.line,'off');assert.deepEqual(sampleWeatherTimeline(prepared,12),sampleWeatherTimeline(prepared,12));
});
test('a scrub settles saved weather immediately without changing the normal four-second transition',()=>{
 const plan=prepareWeatherTimeline([{at:0,value:{...weather,rain:'veil'}},{at:20,value:{...weather,lines:'interference',rain:'off'}}]);
 assert(sampleWeatherTimeline(plan,20.01).mix<.01);
 const destination=sampleWeatherTimeline(plan,20.01,true);assert.equal(destination.mix,1);assert.equal(destination.to.line,'interference');assert.equal(destination.to.rain,'off');
});
test('atomic save enforces revisions, preserves last-good and marks analysis stale',async()=>{
 const root=await mkdtemp(join(tmpdir(),'weather-workbench-'));try{
 const file=join(root,'.local-tracks/authoring/song.json'),doc={shotCards:[card(0)]};await mkdir(join(root,'.local-tracks/authoring'),{recursive:true});await writeFile(file,JSON.stringify(doc));await writeFile(join(root,'.local-tracks/manifest.json'),JSON.stringify({entries:{abc:{storyboardStale:false}}}));
 const row={id:'test',file,doc,story:{sections},cards:doc.shotCards,majors:[],selected:{localId:'local:abc'}};
 await assert.rejects(saveWeatherAuthoring(row,{scope:'section',index:0,weather,revision:'old'},root),/changed elsewhere/);
 await saveWeatherAuthoring(row,{scope:'section',index:0,weather,revision:storyboardDigest(doc)},root);
 assert.equal((await readFile(file+'.last-good','utf8')),JSON.stringify(doc));assert.equal(JSON.parse(await readFile(file,'utf8')).shotCards[0].weather.lines,'exhale');assert.equal(JSON.parse(await readFile(join(root,'.local-tracks/manifest.json'),'utf8')).entries.abc.storyboardStale,true);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('normal storyboard rebuild retains authoring weather for dev while public output omits it',()=>{
 const doc=editWeatherCards({version:1,cardsOnly:true,track:{id:'site:1',slug:'site-1',duration:30},shotCards:[]},sections,{scope:'section',index:1,weather}).doc;
 const story=makeStoryboard({id:'1',title:'Fixture',artist:'Fixture',duration:30,boundariesSec:[10,20]},null,['#7799aa','#aa9977'],{authoring:doc});
 const privateStory={...story,weather:weatherTimeline({story,cards:doc.shotCards,majors:[]})};assert(privateStory.weather.some((w:{value:{lines:string}|null})=>w.value?.lines==='exhale'));assert.equal(stripWeather(privateStory).weather,undefined);assert.equal(doc.shotCards[0].weather.lines,'exhale');
});
