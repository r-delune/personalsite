import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileAuthoring,reconcileAnchors,writeAnalysisBundle,verifyAuthoringSources,digest,validateAuthoring} from '../scripts/track-authoring.mjs';
const fixture=JSON.parse(await readFile(new URL('./fixtures/track-authoring.json',import.meta.url),'utf8'));
const score={version:1,sourceSha256:fixture.source.masterSha256,duration:16,rateHz:4,data:{energy:Array(64).fill(100)}};
const automatic={version:1,title:'Automatic',artist:'Auto',bpm:90,palette:['#aaaaaa','#bbbbbb'],journey:'x',journeyHz:1,peakAt:10,resolveAt:12,sections:[{start:0,end:16,energy:.2,dominant:'mid',surface:[1,1,1,1,1]}],shots:[{at:0,pose:3}],markers:[]};

test('authoring owns exact structure and visual channels while analysis supplies energy',()=>{
 const story=compileAuthoring(fixture,automatic,score);
 assert.equal(story.sections.length,2);assert.equal(story.sections[1].start,8);assert.equal(story.sections[0].energy,.392);
 assert.deepEqual(story.sections[1].look,fixture.sections[1].look);assert.equal(story.sections[0].surface,undefined);
 assert.equal(story.peakAt,undefined);assert.equal(story.bpm,120);assert.equal(story.title,'Synthetic authoring');
 assert.equal(automatic.sections[0].surface?.[0],1);
});
test('stale sources, missing boundaries and oversized required authoring are rejected',()=>{
 assert.throws(()=>compileAuthoring(fixture,automatic,{...score,sourceSha256:'0'.repeat(64)}),/Stale/);
 assert.throws(()=>validateAuthoring({...fixture,sections:fixture.sections.slice(0,1)}),/every anchor/);
 assert.throws(()=>compileAuthoring({...fixture,top:{...fixture.top,title:'x'.repeat(6500)}},automatic,score),/6 KiB/);
});
test('stable IDs preserve reviewed mapping; moved/deleted/ambiguous anchors are reported',()=>{
 const old=[{id:'a',name:'Rise',seconds:8,quarterNotes:16},{id:'b',name:'Hats',seconds:10,quarterNotes:20}];
 const report=reconcileAnchors(old,[{id:'a',name:'Rise renamed',seconds:9,quarterNotes:18},{name:'Hats',seconds:10,quarterNotes:20},{name:'Hats',seconds:12,quarterNotes:24}]);
 assert.deepEqual(report.moved,['a']);assert.deepEqual(report.ambiguous,['b']);assert.equal(report.matches[0].lookPreserved,true);
 assert.deepEqual(reconcileAnchors(old,[]).deleted,['a','b']);
});
test('immutable bundle publishing rejects collisions and stale ALS without replacing last-good bytes',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'authoring-test-'));
 try{
  await writeAnalysisBundle(directory,'good',{storyboard:{value:1}});
  await assert.rejects(writeAnalysisBundle(directory,'good',{storyboard:{value:2}}),/collision/);
  assert.equal(JSON.parse(await readFile(join(directory,'data/good/storyboard.json'),'utf8')).value,1);
  const project=join(directory,'synthetic.als');await writeFile(project,'synthetic ALS');
  const a={...fixture,source:{...fixture.source,projectPath:project,projectSha256:digest('synthetic ALS')}};
  await verifyAuthoringSources(a,a.source.masterSha256);await writeFile(project,'changed ALS');
  await assert.rejects(verifyAuthoringSources(a,a.source.masterSha256),/ALS hash mismatch/);
 }finally{await rm(directory,{recursive:true,force:true});}
});

test('reimport moves stable anchors and gestures without altering reviewed looks',async()=>{
 const {reimportAuthoring}=await import('../scripts/track-authoring.mjs');
 const incoming=fixture.anchors.map((a:any)=>({...a,seconds:9,quarterNotes:18}));
 const {proposal,report}=reimportAuthoring(fixture,incoming,'c'.repeat(64));
 assert.deepEqual(report.moved,['anchor-1']);assert.deepEqual(proposal.sections,fixture.sections);assert.equal(proposal.anchors[0].seconds,9);
 assert.equal(fixture.anchors[0].seconds,8);assert.equal(reimportAuthoring(fixture,[],'c'.repeat(64)).proposal,null);
});
