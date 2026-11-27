import test from 'node:test';
import assert from 'node:assert/strict';
import {createRainFrame,particleRainAt,validParticleRain} from '../src/components/stage/particle-weather.ts';
import type {Storyboard} from '../src/components/stage/storyboard.ts';
import {createSolarFrame,particleLightAt,validParticleLight} from '../src/components/stage/particle-light.ts';
import {packSectionVisuals,unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {stripWeather} from '../src/components/stage/weather-cards.ts';
import {editWeatherCards} from '../scripts/weather-authoring.mjs';
import {validateCard} from '../scripts/album-storyboard.mjs';
const story=():Storyboard=>({version:1,title:'Rain',artist:'Test',bpm:120,palette:['#abcdef','#fedcba'],shots:[{at:0,pose:0}],sections:[
  {start:0,end:20,energy:.6,dominant:'low',rain:{amount:.6,wind:.2,arrive:true}},
  {start:20,end:62.95,energy:.8,dominant:'mid',rain:{amount:.4,wind:.3,arrive:false}},
  {start:62.95,end:90,energy:.4,dominant:'high',rain:'off'},
]});
test('rain reconstructs arrival, continuous section clock, leaving and exact seeks',()=>{
  const s=story(),f=createRainFrame();
  assert.equal(particleRainAt(s,0,f).amount,0);
  assert.equal(particleRainAt(s,6,f).amount,.3);
  assert.equal(particleRainAt(s,12,f).amount,.6);
  assert.equal(particleRainAt(s,20,f).amount,.6);
  assert.equal(particleRainAt(s,24,f).amount,.4);
  assert.equal(f.age,24);
  assert.equal(particleRainAt(s,62.95,f).leaving,0);
  assert.ok(particleRainAt(s,68.95,f).amount>0);
  assert.equal(particleRainAt(s,74.95,f).amount,0);
  const reference={...particleRainAt(s,8,f)};
  particleRainAt(s,80,f);particleRainAt(s,1,f);
  assert.deepEqual(particleRainAt(s,8,f),reference);
  assert.equal(particleRainAt(s,8,f,true).amount,0);
  assert.equal(particleRainAt(s,8,f,false,false).amount,0);
});
test('short sections start from the interpolated amount and off states stay off',()=>{
  const s=story();s.sections[0].end=3;s.sections[1].start=3;
  const f=createRainFrame(),before=particleRainAt(s,3-1e-6,f).amount;
  assert.ok(Math.abs(particleRainAt(s,3,f).amount-before)<1e-6);
  assert.equal(particleRainAt(null,20,f).amount,0);
  assert.equal(validParticleRain({amount:.6,wind:.2,arrive:true}),true);
  for(const bad of [{amount:2,wind:0,arrive:true},{amount:.6,wind:NaN,arrive:true},{amount:.6,wind:0,arrive:1}])assert.equal(validParticleRain(bad),false);
});
test('backlight is late, peaks crest, return thins and reduced motion is off',()=>{
 const s=story(),f=createSolarFrame();s.title='Sa Pa';s.peakAt=65;
 assert.equal(particleLightAt(s,10,f).amount,0);
 assert.ok(particleLightAt(s,65,f).amount>.7);
 const peak={...f};particleLightAt(s,5,f);assert.deepEqual(particleLightAt(s,65,f),peak);
 assert.ok(particleLightAt(s,89,f).amount<peak.amount);
 assert.equal(particleLightAt(s,65,f,true).amount,0);
 assert.equal(particleLightAt(s,65,f,false,0).amount,0);
 assert.equal(particleLightAt(s,65,f,false,.5,.5,false).amount,0);
 s.sections[1].backlight=0;s.sections[1].wind=.2;s.sections[1].rays=.1;
 assert.equal(particleLightAt(s,40,f).amount,0);
 assert.equal(f.wind,.2);assert.equal(f.rays,.1);
 assert.equal(validParticleLight({rays:2}),false);assert.equal(validParticleLight({backlight:.5,wind:NaN}),false);
});
test('private light fields round trip losslessly but never enter public stories',()=>{
 const s=story();Object.assign(s.sections[0],{backlight:.5,wind:.7,rays:.3});
 const packed=packSectionVisuals(s),unpacked=unpackPrivateStory(packed);
 assert.deepEqual(unpacked,s);
 const published=stripWeather(s);
 for(const key of ['backlight','wind','rays'])assert.equal(key in published.sections[0],false);
 assert.equal(typeof published.sections[0].rain,'undefined');
});
test('particle saves validate fields and preserve reviewed, redo and source cards',()=>{
 const s=story(),card={anchor:{fallbackT:0},signature:false,rain:'auto',note:'keep',source:'inferred',status:'draft',updatedAt:'2026-11-27T00:00:00Z'};
 const weather={look:null,lines:'off',rain:'off',mist:false,overrides:{}};
 const particles={rain:{amount:.6,wind:.2,arrive:true},backlight:.8,wind:.4,rays:.3};
 const input={index:0,scope:'section',weather,particles};
 const doc={cardsOnly:true,shotCards:[card]};
 const edited=editWeatherCards(doc,s.sections,input);
 assert.deepEqual(edited.doc.shotCards[0].rain,particles.rain);assert.equal(edited.doc.shotCards[0].rays,.3);
 assert.equal(validateCard(edited.doc.shotCards[0]).backlight,.8);
 assert.throws(()=>editWeatherCards(doc,s.sections,{...input,particles:{...particles,rays:4}}),/Invalid particle/);
 for(const status of ['looks-right','redo']){
  const protectedDoc={...doc,shotCards:[{...card,status}]},before=JSON.stringify(protectedDoc);
  assert.throws(()=>editWeatherCards(protectedDoc,s.sections,input),/preserve source/);
  assert.equal(JSON.stringify(protectedDoc),before);
 }
 assert.throws(()=>editWeatherCards({...doc,cardsOnly:false},s.sections,input),/preserve source/);
 assert.deepEqual(doc.shotCards,[card]);
});
