import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,readFile,rm,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { planSections } from '../scripts/section-plan.mjs';
import { reconcileCards } from '../scripts/shot-cards.mjs';
import { prepareTempoMap,beatsToSeconds,locatorTiming } from '../scripts/tempo-map.mjs';
import { locatorBlend } from '../src/components/stage/section-transition.ts';
import { prepareWeatherTimeline,sampleWeatherTimeline } from '../src/components/stage/weather-timeline.ts';
import { prepareSectionLooks,sectionLookAt } from '../src/components/stage/section-look.ts';
import { arcAt,createArcFrame } from '../src/components/stage/arc-ladder.ts';
import { sampleFaces } from '../src/components/stage/orchestration.ts';
import { directorAt,prepareDirector,createDirectorFrame } from '../src/components/stage/director.ts';
import { writeAnalysisBundle } from '../scripts/track-authoring.mjs';
import type { Storyboard } from '../src/components/stage/storyboard.ts';
import { avCoverStart } from '../src/lib/album-playback.ts';
import { cardPlacements } from '../scripts/album-storyboard.mjs';

test('only playable AV covers start an experience; audio covers retain browsing',()=>{
  assert.equal(avCoverStart('audiovisual',[{id:'first'},{id:'second'}]),'first');
  assert.equal(avCoverStart('audiovisual',[]),undefined);
  assert.equal(avCoverStart('audio',[{id:'first'}]),undefined);
});

test('locator-backed saved plans lose inferred splits, keep deliberate splits and warn without subdivision',()=>{
  const majors=[{t:0,name:'Intro'},{t:120,name:'Next'}],locatorDigest=JSON.stringify(majors.map(m=>[m.t,m.name]));
  const plan=planSections([{start:0,end:250}],null,120,majors,{manualEdited:true,locatorDigest,starts:[{at:0,source:'locators'},{at:40,source:'inferred-split'},{at:60,source:'manual',label:'Manual',note:'private'},{at:120,source:'locators'},{at:180,source:'inferred-split'}]});
  assert.deepEqual(plan.starts.map((s:{at:number})=>s.at),[0,60,120]);assert.equal(plan.starts[1].note,'private');assert(plan.warnings.some((w:string)=>w.includes('120.000')));
  assert(planSections([{start:0,end:250}],null,120).starts.some((s:{source:string})=>s.source==='inferred-split'));
});
const card=(locator:string|undefined,t:number,status='looks-right')=>({anchor:{...(locator?{locator}:{}),fallbackT:t},note:'PRIVATE_CARD_SENTINEL',status,source:'locators'});
test('cards follow names, duplicate occurrence order, one-for-one renames and bounded time matches without data loss',()=>{
  const old=[{t:10,name:'A'},{t:20,name:'B'},{t:30,name:'B'}],cards=[card('A',10),card('B',20),card('B',30),card(undefined,49,'redo'),card(undefined,90,'draft')];
  const before=JSON.stringify(cards),next=[{t:12,name:'Renamed A'},{t:35,name:'B'},{t:50,name:'B'}];
  const result=reconcileCards(cards,next,old);
  assert.deepEqual(result.cards.slice(0,3).map(c=>c.anchor.fallbackT),[12,35,50]);
  assert.equal(result.placements[0].state,'renamed');assert.equal(result.placements[3].state,'orphaned');assert.equal(result.placements[4].state,'orphaned');
  assert.deepEqual(result.cards.map(c=>[c.note,c.status]),cards.map(c=>[c.note,c.status]));assert.equal(JSON.stringify(cards),before);
  assert.equal(reconcileCards([card(undefined,19)], [{name:'Nearby',t:20}]).cards[0].anchor.locator,'Nearby');
  assert.equal(reconcileCards([card('Deleted',10)], [{name:'Other',t:30}],old).placements[0].state,'orphaned');
  assert.equal(reconcileCards([card('Renamed',10)], [{name:'New',t:13}]).cards[0].anchor.locator,'New');
  assert.equal(reconcileCards([card(undefined,10)],[{name:'Too far',t:12.001}]).placements[0].state,'orphaned');
  const removed=reconcileCards([card('A',10),card(undefined,20)],[],old);
  assert(removed.cards.every(c=>c.anchor.orphaned));
  assert(cardPlacements(removed.cards,[],100).every(p=>!p.active),'persisted orphans do not reactivate at fallback times when all locators are removed');
});
test('linear 120→90 BPM automation integrates logarithmically and respects a nonzero export origin',()=>{
  const map=prepareTempoMap([{beat:0,bpm:120},{beat:120,bpm:90}],120),expected=-240*Math.log(.75);
  assert(Math.abs(beatsToSeconds(120,0,map)-expected)<1e-10);
  assert.equal(beatsToSeconds(140,120,map),20*60/90);
  assert(Math.abs(beatsToSeconds(120,40,map)-(expected-beatsToSeconds(40,0,map)))<1e-10);
  const timing=locatorTiming({locators:[{beats:120,name:'Arrival'}],bpm:120,tempoMap:map},{exportOriginQuarterNotes:0,exportEndQuarterNotes:120,originStatus:'confirmed'},expected+.051);
  assert.equal(timing.source,'ALS tempo automation');assert(timing.warnings.some(w=>w.includes('51.0 ms')));
  const constant=locatorTiming({bpm:120,locators:[]},{},60);assert(constant.source.includes('single BPM'));assert.equal(constant.drift,null);assert(constant.warnings.some(w=>w.includes('unverified')));
});
test('ALS inspection returns tempo target events without mistaking other automation for tempo',async()=>{
  const root=await mkdtemp(join(tmpdir(),'tempo-inspect-'));
  try{
    const file=join(root,'test.als');await writeFile(file,'<Ableton><LiveSet><MainTrack><DeviceChain><Mixer><Tempo><Manual Value="120"/><AutomationTarget Id="42"/></Tempo></Mixer></DeviceChain></MainTrack><AutomationEnvelope><EnvelopeTarget><PointeeId Value="42"/></EnvelopeTarget><Automation><Events><FloatEvent Time="0" Value="120"/><FloatEvent Time="120" Value="90"/></Events></Automation></AutomationEnvelope><AutomationEnvelope><EnvelopeTarget><PointeeId Value="43"/></EnvelopeTarget><Automation><Events><FloatEvent Time="1" Value="999"/></Events></Automation></AutomationEnvelope></LiveSet></Ableton>');
    const result=JSON.parse(execFileSync('python3',['scripts/studio-projects.py','--inspect',file],{encoding:'utf8'}));assert.deepEqual(result.errors,[]);assert.deepEqual(result.tempoMap,[{beat:0,bpm:120},{beat:120,bpm:90}]);
  }finally{await rm(root,{recursive:true,force:true});}
});
const story={version:1,title:'Synthetic',artist:'Test',bpm:120,palette:['#112233','#ddeeff'],sections:[{start:0,end:20,energy:.5,dominant:'mid',rung:1,look:{palette:['#112233','#112233'],stream:0,glow:0}},{start:20,end:40,energy:.5,dominant:'mid',rung:5,look:{palette:['#ddeeff','#ddeeff'],stream:1,glow:1}}],shots:[{at:0,pose:0},{at:20,pose:0}],arc:{source:'locators',shape:'rise-fall',peak:30,minors:[]}} as Storyboard;
test('headline controls reach 70% on the locator, remain continuous, seek-pure and cut under reduced motion',()=>{
  const off={look:null,lines:'off' as const,rain:'off' as const,mist:false,overrides:{}},on={...off,lines:'exhale' as const};
  const weather=prepareWeatherTimeline([{at:0,value:off},{at:20,value:on}]),looks=prepareSectionLooks(story)!;
  const textures=structuredClone(story);textures.sections[0].texture=[0,0,0,0,0];textures.sections[1].texture=[1,1,1,1,1];const director=prepareDirector(textures);
  for(const t of [19.49,19.6,19.99,20,20.01,21,23]){
    const expected=locatorBlend(t-20),sample=sampleWeatherTimeline(weather,t);
    if(t>=19.5){assert.equal(sample.mix,expected);assert.equal(sectionLookAt(looks,t).blend,expected);assert.equal(sampleFaces([[0,0,0,0,0,0],[20,0,1,1,0,0]],t)!.mix,expected);assert.equal(arcAt(story,t,createArcFrame()).blend,expected);assert(Math.abs(directorAt(director,t,false,createDirectorFrame()).texture[0]-expected)<1e-6);}
    const before=sampleWeatherTimeline(weather,t);sampleWeatherTimeline(weather,35);assert.deepEqual(sampleWeatherTimeline(weather,t),before);
  }
  assert.equal(locatorBlend(0),.7);assert.equal(sampleWeatherTimeline(weather,19.99,true).to.line,'off');assert.equal(sampleWeatherTimeline(weather,20,true).mix,1);
  assert.equal(arcAt(story,20,createArcFrame(),true,true).blend,1);assert.equal(sectionLookAt(looks,20,undefined,true).blend,1);
  assert(Math.abs(locatorBlend(-1e-6)-locatorBlend(1e-6))<1e-6);
});
test('private notes never enter an analysis bundle',async()=>{
  const root=await mkdtemp(join(tmpdir(),'private-notes-'));
  try{const input={...story,shotCards:[card('A',10)],note:'PRIVATE_CARD_SENTINEL',sections:story.sections.map(s=>({...s,note:'PRIVATE_CARD_SENTINEL'}))};const dir=await writeAnalysisBundle(root,'test',{storyboard:input});assert(!(await readFile(join(dir,'storyboard.json'),'utf8')).includes('PRIVATE_CARD_SENTINEL'));assert.equal(input.sections[0].note,'PRIVATE_CARD_SENTINEL');}
  finally{await rm(root,{recursive:true,force:true});}
});
