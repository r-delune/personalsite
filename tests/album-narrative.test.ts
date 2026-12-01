import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAlbumNarrative,ALBUM_INTENSITY} from '../src/components/stage/album-narrative.ts';
import type {Storyboard} from '../src/components/stage/storyboard.ts';
const story=(start:number,end:number,index:number,outro=false)=>({title:'Track',sections:[{start:0,end:20},{start:20,end:100,act:outro?'outro':'release'}],albumArc:{index,range:[start,end]}} as unknown as Storyboard);
test('Outhere forms exactly by its first section change, while native seeking is repeatable',()=>{
 const s=story(0,.1,0),n=createAlbumNarrative();assert.equal(n.sample(s,0).body,0);assert.equal(n.sample(s,0).fade,.025);assert.equal(n.sample(s,20).body,1);assert.equal(n.sample(s,20).assembly,-1);
 const halfway={...n.sample(s,10)};n.sample(s,80);assert.deepEqual(n.sample(s,10),halfway);assert.equal(n.sample(s,0,true).fade,1);
});
test('adjacent native ending carries its exact level without reassembling or resetting a loaded seam',()=>{
 const a=story(0,.1,0),b=story(.1,.2,1),n=createAlbumNarrative();n.sample(a,99.9);const ending={...n.sample(a,100)};assert.equal(ending.fade,.7);
 assert.equal(n.sample(null,0,false,true).fade,.7);
 const first={...n.sample(b,0)};assert.equal(first.fade,ending.fade);assert.equal(first.body,1);assert.equal(first.assembly,-1);assert.equal(first.carried,true);assert.equal(n.sample(b,18).fade,1);
});
test('explicit fadeout carries near-black; skipped or reversed songs start their own opening',()=>{
 const n=createAlbumNarrative(),a=story(0,.1,0,true),b=story(.1,.2,1);n.sample(a,100);assert(Math.abs(n.sample(b,0).fade-.025)<1e-8);
 const other=createAlbumNarrative();other.sample(a,50);assert.equal(other.sample(b,0).carried,false);assert.equal(other.sample(b,0).body,1);assert(Math.abs(other.sample(b,0).fade-.35)<1e-8); // Brian (1 Dec): later tracks start with their globe
});
test('album arc is strongest at six/seven and closes below the opening',()=>{
 assert.equal(ALBUM_INTENSITY.findIndex(v=>v===Math.max(...ALBUM_INTENSITY)),6);assert(ALBUM_INTENSITY[5]>.9);assert(ALBUM_INTENSITY[8]<ALBUM_INTENSITY[0]);
});

test('an early crossfade carries the rendered outgoing level, without jumping to its future endpoint',()=>{
 const n=createAlbumNarrative(),a=story(0,.1,0,true),b=story(.1,.2,1);const level=n.sample(a,96).fade;assert(level>.025);assert.equal(n.sample(b,0).fade,level);
});
