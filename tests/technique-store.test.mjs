import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {readTechniques,saveTechniques,techniqueRows} from '../scripts/technique-store.mjs';
test('technique policy saves are serialized and restricted to the separate status file',async()=>{const root=await mkdtemp(join(tmpdir(),'techniques-'));try{
 await Promise.all(['sky-glow','sky-mist'].map(id=>saveTechniques({op:'policy',id,status:'moment',improv:true},null,root)));
 const data=await readTechniques(root);assert.equal(data.policy['sky-glow'].status,'moment');assert.equal(data.policy['sky-mist'].improv,true);
 await assert.rejects(saveTechniques({op:'policy',id:'../../worlds-vu',status:'on',improv:true},null,root),/known/);
 await assert.rejects(saveTechniques({op:'policy',id:'sky-glow',status:'loud',improv:true},null,root),/known/);
 await assert.rejects(readFile(join(root,'.local-tracks/authoring/listening-notes-vu.json')),/ENOENT/);
 }finally{await rm(root,{recursive:true,force:true});}});
test('section picks compile to stable codes and reject stale locators and conflicting sky picks',async()=>{const root=await mkdtemp(join(tmpdir(),'techniques-'));try{
 const row={id:'a',story:{sections:[{start:0,end:10},{start:10,end:20}]}};
 assert.deepEqual(techniqueRows(row,{a:{'10.000':['sky-glow','face-veins']}}),[[1,[3,91]]]);
 await assert.rejects(saveTechniques({op:'section',trackId:'a',at:4,ids:['sky-glow']},{rows:[row]},root),/current locator/);
 await assert.rejects(saveTechniques({op:'section',trackId:'a',at:10,ids:['sky-glow','sky-mist']},{rows:[row]},root),/one sky/);
 await assert.rejects(saveTechniques({op:'section',trackId:'a',at:10,ids:['not-an-effect']},{rows:[row]},root),/known/);
 }finally{await rm(root,{recursive:true,force:true});}});

import {privateWeatherStory} from '../scripts/weather-workbench.mjs';
test('new catalogue bytes cannot trigger thinning of existing authored visuals',()=>{
 const row={id:'a',doc:{},cards:[],majors:[],story:{version:1,title:'Budget',artist:'Test',palette:['#112244','#aabbcc'],sections:Array.from({length:20},(_,i)=>({start:i*10,end:i*10+10,energy:.5,dominant:'mid',texture:[.2,.3,.4,.5,.6],look:{palette:['#112244','#aabbcc'],flow:1,stream:0,glow:.2,background:0}})),shots:[{at:0,pose:0}]}};
 const base=privateWeatherStory(row),withPicks=privateWeatherStory({...row,techniques:[[1,[3,91]]],techniqueScore:{techniqueOn:[6],techniquePlan:[[3,90,100]]}});
 const {techniqueRows,techniqueOn,techniquePlan,...unchanged}=withPicks;assert.deepEqual(unchanged,base);assert.deepEqual(techniqueRows,[[1,[3,91]]]);assert.deepEqual(techniqueOn,[6]);assert.deepEqual(techniquePlan,[[3,90,100]]);
});
