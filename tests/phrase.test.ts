import test from 'node:test';import assert from 'node:assert/strict';
import {phrasePlan,phraseFrame} from '../src/components/stage/phrase.ts';
// Sometimes Rain++: 79 BPM, then 110 from the time change. Locators from Brian's project.
const starts=[0,82.0106,116.9197,151.9042,160.5561,169.2834,186.7379,247.8288],end=271.78;
const story:any={tempo:[[0,79],[82.0106,110]],sections:starts.map((s,i)=>({start:s,end:starts[i+1]??end,...(i===3?{break:true}:{})}))};
test('phrase grid lands on the locators and the tempo change',()=>{
  const p=phrasePlan(story)!;const loc=p.boundaries.filter(b=>b.level===4).map(b=>b.t);
  for(const s of starts.slice(1))assert(loc.some(t=>Math.abs(t-s)<1e-6),`locator ${s}`);
  // 16 bars at 110 BPM from the time change is the main chorus locator.
  assert(Math.abs(82.0106+16*240/110-116.9197)<.05);
});
test('perspective, texture and black hole windows sit in the middle, late and before the fadeout, without overlap',()=>{
  const p=phrasePlan(story)!;
  assert.deepEqual([p.persp?.start,p.persp?.end].map(v=>Math.round(v!*10)/10),[151.9,169.3]);
  assert(p.texture&&p.hole&&p.texture.end<=p.hole.start);
  assert(Math.abs(p.hole!.end-247.8288)<1e-6);
});
test('changes ease in from the downbeat: nothing jumps across a boundary',()=>{
  for(const t of starts.slice(1)){const a=phraseFrame(story,t-1e-4)!,b=phraseFrame(story,t+1e-4)!;assert(Math.abs(a.eclipse-b.eclipse)<.01);assert(Math.abs(a.rim-b.rim)<.01);assert(Math.abs(a.persp-b.persp)<.01);}
});
test('no tempo, no phrase clock',()=>{assert.equal(phraseFrame({sections:[{start:0,end:10}]} as any,5),null);});
