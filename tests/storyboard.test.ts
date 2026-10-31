import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStoryboard, mutedHex, rgbHsl, paletteFromArt } from '../scripts/build-storyboards.mjs';
import { validStoryboard, storyboardAt, storyboardTint } from '../src/components/stage/storyboard.ts';
const item={id:'test',duration:160,title:'Test',artist:'Roam',bpm:113,beatStartAtSec:.23,boundariesSec:[37,81,120]};
const palette=['#657585','#856575'];
test('storyboards are deterministic, bounded, distinct and aligned to authored bars',()=>{
  const a=makeStoryboard(item,null,palette),b=makeStoryboard(item,null,palette);
  assert.deepEqual(a,b); assert.ok(validStoryboard(a)); assert.ok(JSON.stringify(a).length<4096);
  for(let i=1;i<a.shots.length;i++) {
    assert.notEqual(a.shots[i].pose,a.shots[i-1].pose);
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
  const a=makeStoryboard(item,score,palette); assert.equal(a.sections.length,3);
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
