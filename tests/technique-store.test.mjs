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
