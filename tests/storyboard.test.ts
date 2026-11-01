import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMarker, markerPoints, makeStoryboard, mutedHex, rgbHsl, paletteFromArt } from '../scripts/build-storyboards.mjs';
import { validStoryboard, storyboardAt, storyboardTint, isListeningSurface, markerState, crossedMarker, markerAnticipation } from '../src/components/stage/storyboard.ts';
const item={id:'test',duration:160,title:'Test',artist:'Roam',bpm:113,beatStartAtSec:.23,boundariesSec:[37,81,120]};
const palette=['#657585','#856575'];
test('storyboards are deterministic, bounded and aligned to authored bars',()=>{
  const a=makeStoryboard(item,null,palette),b=makeStoryboard(item,null,palette);
  assert.deepEqual(a,b); assert.ok(validStoryboard(a)); assert.ok(JSON.stringify(a).length<6144);
  for(let i=1;i<a.shots.length;i++) {

    const bars=(a.shots[i].at-item.beatStartAtSec)/(240/item.bpm);
    assert.ok(Math.abs(bars-Math.round(bars))<.003);
  }
  assert.equal(storyboardAt(a,159).section,3);
  assert.equal(storyboardTint('browse',1),0);assert.equal(storyboardTint('listen',1),0);
  assert.equal(storyboardTint('storyboard',1),1);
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
    const [,s,l]=rgbHsl([output[0],output[1],output[2]]); assert.ok(s<=.555);assert.ok(l>=.348&&l<=.752);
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
    {time:30,at:30,source:'manual',minor:false,kind:'shift',strength:1,band:'high',from:'low'},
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

test('cue edits replace automatic markers verbatim, including reaction strength and fractional times',()=>{
  const cues={version:1,markers:[{at:28.123,kind:'arrival',strength:.2,source:'edited'},{at:62.71,kind:'drop',strength:1,source:'auto'}]};
  const s=makeStoryboard(item,null,palette,{cues});
  assert.ok(validStoryboard(s));
  assert.deepEqual(s.markers.map(({at,kind,strength,source}:{at:number;kind:string;strength:number;source:string})=>({at,kind,strength,source})),cues.markers);
  assert.deepEqual(s.sections.map(x=>x.start),[0,28.123,62.71]);
  assert.deepEqual(s.shots.map(x=>x.at),[0,28.123,62.71]);
  assert.equal(s.markers[0].time,28.123);
});
test('an empty cue file clears automatic markers; absent files preserve automatic selection',()=>{
  const auto=makeStoryboard(item,null,palette);
  assert.equal(auto.markers.length,item.boundariesSec.length);
  const empty=makeStoryboard(item,null,palette,{cues:{version:1,markers:[]}});
  assert.deepEqual(empty.markers,[]);assert.equal(empty.sections.length,1);assert.equal(empty.peakAt,auto.peakAt);
  assert.deepEqual(makeStoryboard(item,null,palette,{}),auto);
});
test('an authored peak controls both event time and the interpolated journey maximum',async()=>{
  const s=makeStoryboard(item,null,palette,{cues:{version:1,markers:[{at:58.125,kind:'peak',strength:.7,source:'edited'}]}});
  assert.ok(validStoryboard(s));assert.equal(s.peakAt,58.125);
  const {prepareJourney,journeyAt}=await import('../src/components/stage/journey.ts');
  await prepareJourney(s);assert.equal(journeyAt(s,58.125)!.amount,1);
  assert.equal(makeStoryboard(item,null,palette,{cues:{version:1,markers:[]}}).peakAt>0,true);
});
test('confident layer beat grids override metadata; low confidence or incomplete grids do not',()=>{
  const make=(confidence:number,startSec:number|null=.31)=>makeStoryboard(item,null,palette,{layers:{version:1,rateHz:10,source:'stems',beat:{bpm:96,startSec,confidence}}});
  const s=make(.4);assert.equal(s.bpm,96);assert.equal(s.beatStartAtSec,.31);assert.equal(s.beatSource,'layers');
  assert.equal(make(.39).bpm,item.bpm);assert.equal(make(.9,null).beatSource,'metadata');
  assert.equal(makeStoryboard(item,null,palette).beatSource,'metadata');
});
test('five sections use every pose and adjacent shots never repeat, including the former all-zero case',()=>{
  for(const energy of [10,120,250]) {
    const data=Object.fromEntries(['energy','low','mid','high'].map(k=>[k,Array(640).fill(energy)]));
    const s=makeStoryboard({...item,boundariesSec:[20,50,90,130]}, {version:1,rateHz:4,duration:160,data},palette);
    assert.equal(new Set(s.shots.map(x=>x.pose)).size,5);
    s.shots.slice(1).forEach((x,i)=>assert.notEqual(x.pose,s.shots[i].pose));
  }
});
test('invalid cue strength, provenance, out-of-range times and duplicate peaks are rejected',()=>{
  const cue={at:12,kind:'peak',strength:1,source:'edited'};
  for(const markers of [[{...cue,strength:2}],[{...cue,at:160}],[{...cue,source:'unknown'}],[cue,{...cue,at:30}]])
    assert.throws(()=>makeStoryboard(item,null,palette,{cues:{version:1,markers}}),/Invalid cue/);
});
test('reaction strength scales persistent structure, colour, camera angle and anticipation',()=>{
  const make=(strength:number)=>makeStoryboard(item,null,palette,{cues:{version:1,markers:[{at:10,kind:'arrival',strength,source:'edited'},{at:20,kind:'shift',strength,source:'edited'},{at:40,kind:'drop',strength,source:'edited'}]}});
  const whisper=make(.2),full=make(1),zero=make(0);
  assert.ok(validStoryboard(whisper)&&validStoryboard(full)&&validStoryboard(zero));
  const a=markerState(whisper,25),b=markerState(full,25);
  assert.equal(a.layers,b.layers*.2);assert.equal(a.angle,b.angle*.2);assert.equal(a.bandStrength,.2);
  assert.equal(markerState(whisper,45).drop,.2);assert.equal(markerState(full,45).drop,1);
  assert.equal(markerState(zero,45).layers,0);assert.equal(markerState(zero,45).angle,0);
  assert.equal(markerAnticipation(whisper.markers[0],9,80),markerAnticipation(full.markers[0],9,80)*.2);
});

test('the file generator reads optional inputs, enforces the budget and preserves the last good output',async()=>{
  const {mkdtemp,mkdir,writeFile,readFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');const {join}=await import('node:path');
  const {buildStoryboards}=await import('../scripts/build-storyboards.mjs');
  const root=await mkdtemp(join(tmpdir(),'cue-build-'));
  try {
    await mkdir(join(root,'src/fixtures'),{recursive:true});
    await mkdir(join(root,'public/data/cues'),{recursive:true});
    await mkdir(join(root,'public/data/layers'),{recursive:true});
    await writeFile(join(root,'src/fixtures/playable-tracks.json'),JSON.stringify([{...item,artwork:'/missing.jpg'}]));
    await writeFile(join(root,'src/fixtures/mixes.json'),'[]');
    const output=join(root,'public/data/storyboards/test.json');
    await buildStoryboards(root);const automatic=JSON.parse(await readFile(output,'utf8'));
    assert.equal(automatic.beatSource,'metadata');assert.equal(automatic.markers.length,3);
    const edits={version:1,markers:[{at:27.125,kind:'peak',strength:.2,source:'edited'}]};
    const cueFile=join(root,'public/data/cues/test.json');
    await writeFile(cueFile,JSON.stringify(edits));
    await writeFile(join(root,'public/data/layers/test.json'),JSON.stringify({version:1,rateHz:10,beat:{bpm:80,startSec:.25,confidence:.9}}));
    await buildStoryboards(root);const good=await readFile(output,'utf8'),s=JSON.parse(good);
    assert.equal(s.peakAt,27.125);assert.equal(s.bpm,80);assert.equal(s.markers[0].strength,.2);
    await writeFile(cueFile,JSON.stringify({version:1,markers:Array.from({length:200},(_,i)=>({at:i*.7,kind:'arrival',strength:1,source:'edited'}))}));
    await assert.rejects(()=>buildStoryboards(root),/exceeds 6 KiB/);
    assert.equal(await readFile(output,'utf8'),good);
  } finally {await rm(root,{recursive:true,force:true});}
});
