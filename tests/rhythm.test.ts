import test from 'node:test';
import assert from 'node:assert/strict';
import { RhythmResponse } from '../src/components/stage/rhythm.ts';
import { PhaseEnvelopes, PlayingPresence } from '../src/components/stage/coupling.ts';
import { validateScore, type ScoreWindow } from '../src/lib/visual-score.ts';

const score = (onsets?: [number, number][]): ScoreWindow => ({rateHz:4,duration:3,startIndex:0,endIndex:12,
  data:{energy:Array(12).fill(128),low:Array(12).fill(128),mid:Array(12).fill(128),high:Array(12).fill(128)},boundaries:[],onsets});

test('exact transients start a smooth attack in the crossing frame and release between beats at 30 and 60 fps', () => {
  for (const hz of [30,60]) {
    const r = new RhythmResponse(), s = score([[1.017,255],[1.517,255]]);
    r.reset(1);
    const crossing=1+Math.ceil(.017*hz)/hz;
    const first=r.step(s,crossing,1/hz,true,null,null);
    assert(first>0 && first<.55);
    let peak=first;
    for (let t=crossing+1/hz;t<1.5;t+=1/hz) {r.step(s,t,1/hz,true,null,null);peak=Math.max(peak,r.accent);}
    assert(peak>.45);assert(r.accent<peak*.3);
    const previous=r.accent;
    assert(r.step(s,1.517+1/hz,1/hz,true,null,null)>previous);
  }
});
test('legacy scores use actual rising edges and constant scores never invent rhythm', () => {
  const r=new RhythmResponse(), s=score();r.reset(.9);
  assert.equal(r.step(s,1,.1,true,null,null),0);
  const rising={...s,data:{...s.data,low:Array.from({length:12},(_,i)=>i===4?200:128)}};
  r.reset(.9);assert(r.step(rising,1,.1,true,null,null)>.8);
  const silence=score([]);r.reset(.9);
  assert.equal(r.step(silence,1,.1,true,null,null),0);
});
test('pause releases detected accents and seeks skip crossed events', () => {
  const r=new RhythmResponse(),s=score([[1,255],[2,255]]);
  r.reset(.9);r.step(s,1,.1,true,null,null);assert(r.accent>.8);
  for(let i=0;i<20;i++)r.step(s,1,1/60,false,null,null);
  assert(r.accent<.1);
  r.reset(0);assert.equal(r.step(s,2.1,.016,true,null,null),0);
  r.reset(1);assert.equal(r.step(s,.5,.016,true,null,null),0);
});
test('known tempo never invents accents in sustained, empty or unavailable audio', () => {
  for(const s of [score(),score([]),null]) {
    const r=new RhythmResponse();r.reset(0);
    for(let i=1;i<180;i++)assert.equal(r.step(s,i/60,1/60,true,145,0),0);
  }
  const r=new RhythmResponse();r.reset(.9);
  assert(r.step(score([[1,255]]),1,.1,true,145,0)>.8,'Real attacks still respond with a known tempo');
});
test('play and pause become visible within 350 ms', () => {
  const p=new PlayingPresence(),e=new PhaseEnvelopes(.1);
  for(let i=0;i<21;i++){p.step(1/60,'playing');e.step(1/60,'playing',i/60);}
  assert(p.pulse>.99);assert(e.coupling>.8);
  for(let i=0;i<21;i++){p.step(1/60,'paused');e.step(1/60,'paused',i/60);}
  assert(p.pulse<.001);assert(e.coupling<.25);assert(e.dim<.88);
});
test('optional onset arrays reject malformed timing and strength', () => {
  const s=score([[1,255]]);const input={...s,version:1,bands:['energy','low','mid','high']};
  assert(validateScore(input).onsets?.length===1);
  for(const onsets of [[[2,255],[1,255]],[[1,256]],[[4,128]],[[NaN,128]]])
    assert.throws(()=>validateScore({...input,onsets}));
});
