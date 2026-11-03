import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareSignature, signatureAt, createSignatureFrame, isSignature } from '../src/components/stage/signatures.ts';
import { validStoryboard, type Storyboard } from '../src/components/stage/storyboard.ts';
import { makeStoryboard,validCueEdits } from '../scripts/build-storyboards.mjs';
const story=():Storyboard=>({version:1,title:'Cloud Again',artist:'Roam',bpm:120,peakAt:30,palette:['#abcdef','#fedcba'],sections:[{start:0,end:60,energy:.7,dominant:'low',character:'driving'}],shots:[{at:0,pose:0}]});
test('heritage, automatic, saved override and ambient choices',()=>{
  assert.equal(prepareSignature(story())?.kind,'storm');
  assert.equal(prepareSignature({...story(),title:'Visiting Time'})?.kind,'rain');
  assert.equal(prepareSignature({...story(),title:'Afteropenear'})?.kind,'river');
  assert.equal(prepareSignature({...story(),signature:'none'})?.kind,'none');
  assert.equal(prepareSignature({...story(),sections:[{...story().sections[0],character:'deep'}]})?.kind,'river');
  assert.equal(prepareSignature({...story(),peakAt:undefined}),null);
  assert.equal(prepareSignature({...story(),title:'New song',sections:[{...story().sections[0],character:'deep'}]})?.kind,'rain');
  const map=JSON.parse(readFileSync('inputs/signatures.json','utf8'));
  assert.ok(Object.values(map).every(isSignature));
});
test('river lead, storm opening, release and bounded playback-clock values',()=>{
  const p=prepareSignature(story())!,f=createSignatureFrame();
  signatureAt(p,26,f);assert.ok(f.amount>0&&f.amount<.6);assert.equal(f.spread,0);
  signatureAt(p,30.25,f);assert.equal(f.amount,1);assert.equal(f.spread,1);
  signatureAt(p,36,f);assert.ok(f.amount>0&&f.amount<1);
  signatureAt(p,38,f);assert.equal(f.amount,0);
  for(let t=0;t<60;t+=.01){signatureAt(p,t,f);assert.ok(f.amount>=0&&f.amount<=1);assert.ok(f.spread>=0&&f.spread<=1);}
});
test('seeks reconstruct position and suppress the opening burst; reduced motion stays still',()=>{
  const p=prepareSignature(story())!,a=createSignatureFrame(),b=createSignatureFrame();
  signatureAt(p,32,a);signatureAt(p,10,a);signatureAt(p,32,a);signatureAt(p,32,b);assert.deepEqual(a,b);
  signatureAt(p,30.05,a,false,30.05);assert.equal(a.spread,1);assert.equal(a.amount,1);
  signatureAt(p,32,a,true);assert.equal(a.amount,0);
  signatureAt(p,26,a,false,-Infinity,false);assert.equal(a.amount,0);
  const rain=prepareSignature({...story(),signature:'rain'})!;
  signatureAt(rain,32,a);assert.equal(a.direction,-1);assert.equal(a.spread,1);assert.ok(a.amount<=.7);
  signatureAt(prepareSignature({...story(),signature:'river'}),32,a);assert.equal(a.spread,.35);
});
test('peak snaps to nearby hit; optional fields validate and saved signature survives rebuild',()=>{
  assert.equal(prepareSignature({...story(),hits:[[30.2,.8,1,1,0,1]]})?.at,30.2);
  assert.ok(validStoryboard({...story(),signature:'rain',signatureStrength:.5}));
  assert.equal(validStoryboard({...story(),signature:'typo'}),false);
  assert.equal(validStoryboard({...story(),signatureStrength:2}),false);
  assert.equal(validCueEdits({version:1,markers:[],signature:'typo'}),false);
  const board=makeStoryboard({id:'test',title:'Cloud Again',duration:60,bpm:120},null,['#abcdef','#fedcba'],{cues:{version:1,markers:[],signature:'rain',signatureStrength:.4}});
  assert.equal(board.signature,'rain');assert.equal(board.signatureStrength,.4);
  assert.ok(Buffer.byteLength(JSON.stringify(board))<6144);
});
