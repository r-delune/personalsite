import test from 'node:test';
import {readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {makeJourney,packJourney} from '../scripts/storyboard-journey.mjs';
import {makeStoryboard} from '../scripts/build-storyboards.mjs';
import {prepareJourney,journeyAt,journeyPose,crossedPeak} from '../src/components/stage/journey.ts';
import {validStoryboard} from '../src/components/stage/storyboard.ts';
import {musicalGains,poseFor} from '../src/components/stage/coupling.ts';
import {CAPS,VARIANTS} from '../src/components/stage/params.ts';
const score=(energy:number[])=>({version:1,rateHz:4,duration:energy.length/4,data:{energy,low:energy,mid:energy,high:energy},boundaries:[40,120]});
const sections=[{start:0,end:40},{start:40,end:120},{start:120,end:160}];
test('a quiet piece normalises to its own climax, then resolves to grey',async()=>{
  const energy=Array.from({length:640},(_,i)=>Math.round(10+20*Math.sin(i/640*Math.PI)));
  const source=score(energy),curve=makeJourney(source,160,sections);
  assert.equal(curve.values[0],0);assert.equal(curve.values.at(-1),0);
  assert.equal(curve.values[curve.peakAt],1);assert(curve.peakAt>160/3&&curve.peakAt<=120);
  const raw:unknown=makeStoryboard({duration:160,title:'quiet',boundariesSec:[40,120]},source,['#657585','#856575']);
  assert.ok(validStoryboard(raw));await prepareJourney(raw);
  assert.equal(journeyAt(raw,raw.peakAt!)!.amount,1);
  assert.equal(journeyAt(raw,160)!.amount,0);
  assert(journeyAt(raw,8)!.amount<.2);
  assert.equal(packJourney(curve.values),packJourney(curve.values));
});
test('the cumulative baseline holds small dips but falls after a sustained >30% breakdown',()=>{
  const energy=Array.from({length:1600},(_,i)=>i<400?150:i<800?140:i<1200?40:220);
  const s=score(energy),curve=makeJourney(s,400,[{start:0,end:100},{start:100,end:300},{start:300,end:370},{start:370,end:400}]);
  assert(curve.values[180]>=curve.values[100]);
  assert(curve.values[240]<curve.values[190]);
});
test('mix chapters have individual 1 Hz curves plus a whole-mix journey within the file budget',async()=>{
  const raw:unknown=makeStoryboard({duration:160,title:'mix',tracklist:[{at:0},{at:80}]},score(Array(640).fill(100)),['#657585','#856575']);
  assert.ok(validStoryboard(raw));await prepareJourney(raw);
  assert.deepEqual(raw.chapterStarts,[0,80]);
  assert(journeyAt(raw,85)!.amount<journeyAt(raw,60)!.amount);
  assert(JSON.stringify(raw).length<6144);
});
test('the reveal uses the full approved gains at the peak and one-third of them early',()=>{
  const p=VARIANTS.a.params;
  for(const j of [0,.5,1]) {
    const g=musicalGains(p,{breath:0,arc:0,high:0,low:0,playing:1,journey:j});
    const drive=1/3+2/3*j;
    assert(Math.abs(g.drift-(1+CAPS.drift*drive))<1e-9);
    assert(Math.abs(g.rim-(1+CAPS.rim*drive))<1e-9);
    assert(Math.abs(g.sparkle-(1+CAPS.sparkle*drive))<1e-9);
    assert(Math.abs(g.atmosphere-(1+CAPS.atmosphere*drive))<1e-9);
    assert(Math.abs(g.density-(.72*(1+CAPS.density*drive)))<1e-9);
  }
  const home=poseFor('home',1.6),early={...home},peak={...home},end={...home};
  journeyPose(home,0,0,0,early);journeyPose(home,1,0,0,peak);journeyPose(home,0,0,1,end);
  assert(peak.r<early.r*.6);assert.deepEqual(end,home);
});
test('one peak event can only fire on a small forward crossing, never a seek or replay',()=>{
  const raw:unknown=makeStoryboard({duration:160,title:'peak'},null,['#657585','#856575']);
  assert.ok(validStoryboard(raw));const peak=raw.peakAt!;
  assert(crossedPeak(raw,peak-.1,peak+.1,1,false));
  assert(!crossedPeak(raw,peak-.1,peak+.1,1,false,true));
  assert(!crossedPeak(raw,peak-.1,peak+.1,1,true));
  assert(!crossedPeak(raw,0,peak+1,1,false));
});

test('a highest-energy final section can be the climax and still resolve',()=>{
  const source=score(Array.from({length:640},(_,i)=>i<480?30:220));
  const curve=makeJourney(source,160,sections);
  assert.equal(curve.peakAt,120);assert.equal(curve.resolveAt,120);
  assert.equal(curve.values[120],1);assert.equal(curve.values.at(-1),0);
});

test('every published storyboard expands to valid 1 Hz item and chapter arrays within 6 KiB',async()=>{
  for(const file of await readdir('public/data/storyboards')) {
    const text=await readFile('public/data/storyboards/'+file,'utf8');
    assert(Buffer.byteLength(text)<6144,file);
    const story:unknown=JSON.parse(text);assert.ok(validStoryboard(story),file);
    await prepareJourney(story);
    const end=story.sections.at(-1)!.end;
    assert.equal(journeyAt(story,0)!.amount,0,file);
    assert.equal(journeyAt(story,end)!.amount,0,file);
    assert.equal(journeyAt(story,story.peakAt!)!.amount,1,file);
  }
});
