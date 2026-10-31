import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMarker, markerPoints, makeStoryboard, mutedHex, rgbHsl, paletteFromArt } from '../scripts/build-storyboards.mjs';
import { validStoryboard, storyboardAt, storyboardTint, isListeningSurface, markerState, crossedMarker, markerAnticipation } from '../src/components/stage/storyboard.ts';
const item={id:'test',duration:160,title:'Test',artist:'Roam',bpm:113,beatStartAtSec:.23,boundariesSec:[37,81,120]};
const palette=['#657585','#856575'];
test('storyboards are deterministic, bounded and aligned to authored bars',()=>{
  const a=makeStoryboard(item,null,palette),b=makeStoryboard(item,null,palette);
  assert.deepEqual(a,b); assert.ok(validStoryboard(a)); assert.ok(JSON.stringify(a).length<4096);
  for(let i=1;i<a.shots.length;i++) {

    const bars=(a.shots[i].at-item.beatStartAtSec)/(240/item.bpm);
    assert.ok(Math.abs(bars-Math.round(bars))<.003);
  }
  assert.equal(storyboardAt(a,159).section,3);
  assert.equal(storyboardTint('browse',1),0);assert.equal(storyboardTint('listen',1),0);
  assert.equal(storyboardTint('storyboard',1),.6);
});
test('scores determine section means and spectral dominance, unrelated masters are rejected',()=>{
  const data={energy:Array(640).fill(230),low:Array(640).fill(20),mid:Array(640).fill(80),high:Array(640).fill(200)};
  const score={version:1,rateHz:4,duration:160,boundaries:[30,100],data};
  const a=makeStoryboard(item,score,palette); assert.equal(a.sections.length,4);
  assert.equal(a.sections[0].energy,.9); assert.equal(a.sections[0].dominant,'high');
  assert.equal(makeStoryboard(item,{...score,duration:300},palette).sections.length,4);
});
test('cover palette clamps saturation and lightness, including deterministic fallback',async()=>{
  for(const rgb of [[0,0,0],[255,255,255],[255,0,0],[0,255,0],[20,70,250]]) {
    const hex=mutedHex(rgb); const output=hex.slice(1).match(/../g)!.map(n=>parseInt(n,16));
    const [,s,l]=rgbHsl([output[0],output[1],output[2]]); assert.ok(s<=.355);assert.ok(l>=.348&&l<=.702);
  }
  assert.deepEqual(await paletteFromArt('/missing/cover.jpg'),await paletteFromArt('/missing/cover.jpg'));
});

test('authored and feed markers override scores; chapters retain minor analysis markers',()=>{
  const score={boundaries:[20,60]};
  assert.deepEqual(markerPoints({...item,boundariesSource:'manual'},score).map(m=>m.source),['manual','manual','manual']);
  assert.equal(markerPoints(item,score)[0].source,'feed');
  assert.equal(markerPoints({...item,boundariesSec:[]},score)[0].source,'score');
  const mix=markerPoints({...item,tracklist:[{at:0},{at:60}]},score);
  assert.deepEqual(mix.map(m=>[m.time,m.source,m.minor]),[[20,'score',true],[60,'chapter',false]]);
});
test('classification uses strict relative 25% thresholds, silence entry and band changes',()=>{
  const before={energy:.4,low:.6,mid:.2,high:.1};
  assert.equal(classifyMarker(before,{...before,energy:.5}).kind,'turn');
  assert.equal(classifyMarker(before,{...before,energy:.501}).kind,'arrival');
  assert.equal(classifyMarker({...before,energy:1},{...before,energy:.75}).kind,'turn');
  assert.equal(classifyMarker({...before,energy:.8},{...before,energy:.6}).kind,'turn');
  assert.equal(classifyMarker({...before,energy:1},{...before,energy:.749}).kind,'drop');
  assert.equal(classifyMarker({...before,energy:.01},{...before,energy:.05}).kind,'arrival');
  assert.equal(classifyMarker(before,{...before,high:.9}).kind,'shift');
});
test('8s score windows classify the marker and bar-align its release',()=>{
  const data={energy:Array(640).fill(40),low:Array(640).fill(20),mid:Array(640).fill(15),high:Array(640).fill(10)};
  for(let i=40*4;i<640;i++)data.energy[i]=120;
  const s=makeStoryboard({...item,boundariesSec:[40]}, {version:1,rateHz:4,duration:160,boundaries:[20],data},palette);
  assert.ok(validStoryboard(s));
  assert.equal(s.markers[0].kind,'arrival');
  assert.equal(s.markers[0].time,40);
  const bars=(s.markers[0].at-item.beatStartAtSec)/(240/item.bpm);
  assert.ok(Math.abs(bars-Math.round(bars))<.003);
  assert.ok(markerAnticipation(s.markers[0],s.markers[0].at-480/item.bpm,item.bpm)<1e-12);
  assert.equal(markerAnticipation(s.markers[0],s.markers[0].at-1,item.bpm,true),0);
});
test('seeks restore layers, breakdown and orbit state without replaying transients',()=>{
  const s: unknown=makeStoryboard(item,null,palette);
  assert.ok(validStoryboard(s));
  s.markers=[
    {time:10,at:10,source:'manual',minor:false,kind:'arrival',strength:1,band:'low',from:'low'},
    {time:20,at:20,source:'manual',minor:false,kind:'arrival',strength:1,band:'low',from:'low'},
    {time:30,at:30,source:'manual',minor:false,kind:'shift',strength:0,band:'high',from:'low'},
    {time:50,at:50,source:'manual',minor:false,kind:'drop',strength:1,band:'high',from:'high'},
  ];
  assert.equal(markerState(s,35).layers,2);
  assert.equal(markerState(s,35).band,'high');
  assert.equal(markerState(s,55).layers,0); assert.equal(markerState(s,55).dropped,true);
  assert.equal(markerState(s,159).layers,0);
  assert.equal(crossedMarker(s,9.9,10.1,.75)?.kind,'arrival');
  assert.equal(crossedMarker(s,9.9,10.1,.75,true),null);
  assert.equal(crossedMarker(s,5,35,.75),null);
  assert.equal(crossedMarker(s,35,5,.75),null);
});

test('home listening shares reactions while browse pages remain neutral',()=>{
  assert.equal(isListeningSurface('listen','home'),true);
  assert.equal(isListeningSurface('storyboard','storyboard-0'),true);
  assert.equal(isListeningSurface('browse','home'),false);
  assert.equal(isListeningSurface('listen','listen'),false);
});
