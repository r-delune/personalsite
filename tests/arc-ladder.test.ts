import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLocator,parseLocators,validateStructure} from '../scripts/locators.mjs';
import {arcWarnings} from '../scripts/arc-ladder.mjs';
import {makeStoryboard} from '../scripts/build-storyboards.mjs';
import {arcAt,createArcFrame} from '../src/components/stage/arc-ladder.ts';
import {validStoryboard} from '../src/components/stage/storyboard.ts';
import {prepareSignature,signatureAt,createSignatureFrame} from '../src/components/stage/signatures.ts';
const item={id:'arc-test',title:'Arc',duration:160,bpm:120,boundariesSec:[30,60,90,120]},palette=['#789abc','#ab9876'];
const structure={version:1,source:'locators',majors:[{t:0,name:'Intro'},{t:30,name:'Build',intensity:2},{t:60,name:'Break',break:true},{t:90,name:'Drop'},{t:120,name:'End'}],minors:[{t:40,name:'pads'},{t:41,name:'bass'},{t:62,name:'merge'}],peak:100,arc:'rise-fall',sig:'river'};
test('shared locator grammar covers all tokens, case, comments, ignored names and errors',()=>{
  const fixture=JSON.parse(readFileSync('tests/fixtures/locator-grammar.json','utf8'));
  for(const f of fixture){const p=parseLocator({name:f.input,t:0,beats:0});if(f.error)assert.ok(p.errors.length,f.input);else{assert.deepEqual(p.errors,[]);for(const [k,v] of Object.entries(f.expected))assert.equal((p.item as Record<string,unknown>)[k],v,f.input);}}
});
test('validation blocks duplicate peaks, invalid ranges/spacing and warns without blocking',()=>{
  const parse=(rows:any[])=>parseLocators(rows.map(([t,name])=>({t,name})),160);
  assert.ok(parse([[0,'PEAK'],[10,'== Drop PEAK']]).errors.length);
  assert.ok(parse([[10,'== A'],[13,'== B']]).errors.length);
  assert.equal(parse([[0,'== A BREAK'],[10,'== B'],[11,'~ merge']]).warnings.length,4);
  assert.deepEqual(parse([[0,'working']]).structure?.majors,[{t:0,name:'working',peak:false,break:false,beauty:false,drop:false,build:false,fadeout:false,shift:false}]);
  assert.throws(()=>validateStructure({...structure,peak:170},160));
});
test('feed structure owns exact majors, peak, break, intensity, beat-committed minor cap',()=>{
  const s=makeStoryboard({...item,structure},null,palette);
  assert.ok(validStoryboard(s));assert.deepEqual(s.sections.map(s=>s.start),[0,30,60,90,120]);
  assert.deepEqual(s.sections.map(s=>s.rung),[2,2,1,5,3]);
  assert.equal(s.sections[2].break,true);assert.equal(s.peakAt,100);assert.equal(s.signature,'river');
  assert.deepEqual(s.arc.minors,[40,62]);assert.equal(s.arc.source,'locators');
  const edited=makeStoryboard({...item,structure},null,palette,{cues:{version:1,markers:[{at:50,kind:'peak',strength:1,source:'edited'}]}});
  assert.equal(edited.peakAt,50);assert.deepEqual(edited.sections.map(s=>s.start),[0,50]);assert.equal(edited.arc.source,'reviewed');assert.equal(edited.arc.peakInferred,undefined);
});
test('all arc shapes are bounded and inferred boards retain three distinct rungs',()=>{
  for(const arc of ['rise-fall','slow-build','two-peak','plateau','fade']){
    const s=makeStoryboard({...item,structure:{...structure,arc}},null,palette);
    assert.ok(validStoryboard(s));assert.equal(s.sections[3].rung,5);assert.ok(s.sections.every(s=>s.rung!>=1&&s.rung!<=5));
  }
  const s=makeStoryboard(item,null,palette);assert.equal(s.arc.source,'inferred');assert.ok(new Set(s.sections.map(x=>x.rung)).size>=3);
  assert.equal(validStoryboard({...s,arc:{...s.arc,energy:'bad!'}}),false);
  assert.equal(validStoryboard({...s,sections:s.sections.map(x=>({...x,rung:6}))}),false);
});
test('native-clock ladder is deterministic, minors never move streams, legacy can be disabled',()=>{
  const s=makeStoryboard({...item,structure},null,palette),a=createArcFrame(),b=createArcFrame();
  arcAt(s,40,a);arcAt(s,41,a);arcAt(s,41,b);assert.deepEqual(a,b);
  const noMinor=structuredClone(s);noMinor.arc.minors=[];arcAt(noMinor,41,b);assert.equal(a.stream,b.stream);assert.notEqual(a.minor,b.minor);
  const minor=s.arc.minors[0];
  arcAt(s,minor-1e-6,a);arcAt(s,minor+1e-6,b);assert(Math.abs(a.minor-b.minor)<1e-6,'major commit changes must not introduce a jump at minor gestures');
  arcAt(s,0,a);arcAt(s,100,b);assert.ok(b.light>a.light);arcAt(s,80,a);assert.equal(a.stream,0);
  arcAt(s,80,a,false);assert.equal(a.active,false);
});
test('peak signature has no lead or seek replay and exists only within the peak window',()=>{
  const s=makeStoryboard({...item,structure},null,palette),plan=prepareSignature(s)!,f=createSignatureFrame();
  assert.equal(plan.at,100);assert.equal(plan.lead,0);
  for(const t of [99,100,108,120])assert.equal(signatureAt(plan,t,f).amount,0);
  assert.ok(signatureAt(plan,101,f).amount>0);assert.equal(signatureAt(plan,101,f,false,100.1).amount,0);
});
test('local convention minors and ignored anchors never become major sections',()=>{
  const a=JSON.parse(readFileSync('tests/fixtures/track-authoring.json','utf8'));
  a.anchors.forEach((anchor:any,i:number)=>anchor.name=i===0?'== Intro':i===1?'~ pads':'working label');
  // Use a real fixture's source identity, matching synthetic score.
  const duration=a.track.duration,n=Math.ceil(duration*4),score={version:1,rateHz:4,duration,sourceSha256:a.source.masterSha256,boundaries:[],data:{energy:Array(n).fill(100),low:Array(n).fill(60),mid:Array(n).fill(40),high:Array(n).fill(20)}};
  const s=makeStoryboard({id:a.track.id,title:'Local',duration},score,palette,{authoring:a});
  assert.deepEqual(s.sections.map(s=>s.start),[0,...a.anchors.slice(0,1).filter((x:any)=>x.seconds>0).map((x:any)=>x.seconds)]);assert.equal(s.arc.source,'locators');assert.equal(s.sections[0].start,0);
});
test('the compositor arc contribution changes only light/palette and warms/cools in cover order',async()=>{
  const {Color}=await import('three');const {applyArcLight}=await import('../src/components/stage/arc-ladder.ts');
  const make=(reverse=false)=>({uSurfaceAlpha:{value:1},uDustAlpha:{value:1},uRimAlpha:{value:1},uAtmoIntensity:{value:1},uSparkle:{value:1},uColour:{value:1},uAccent:{value:new Color(reverse?'#7799bb':'#bb9977')},uAccent2:{value:new Color(reverse?'#bb9977':'#7799bb')},uParticlePalette:{value:[new Color('#bb9977'),new Color('#7799bb')]}});
  for(const reverse of [false,true]){
    const a=createArcFrame();a.active=true;a.light=.32;a.chroma=1;a.temperature=0;
    const warm=make(reverse),cool=make(reverse);applyArcLight(warm as any,a);a.temperature=1;applyArcLight(cool as any,a);
    const temperature=(u:any)=>u.uAccent.value.b+u.uAccent2.value.b-u.uAccent.value.r-u.uAccent2.value.r;
    assert.ok(temperature(cool)>temperature(warm));assert.equal(cool.uSurfaceAlpha.value,.32);
    const grey=make(reverse);a.chroma=0;applyArcLight(grey as any,a);assert.equal(grey.uAccent.value.r,grey.uAccent.value.b);assert.equal(grey.uParticlePalette.value[0].r,grey.uParticlePalette.value[0].b);
  }
});
test('published structure survives the public projection while private fields are stripped',async()=>{
  const {projectShowcase}=await import('../scripts/showcase.mjs');
  const track={id:1,title:'Arc',is_published:true,format:'mp3',r2_url:'https://audio.example/arc.mp3',duration_seconds:160,structure:{...structuredClone(structure),privateProjectPath:'/private/project.als'}};
  const feed={albums:[{name:'Arc',artwork_url:'https://audio.example/art.jpg',tracks:[track]}]};
  const projected=projectShowcase(feed).albums[0].tracks[0];assert.deepEqual(projected.structure,validateStructure(structure,160).structure);assert.ok(!JSON.stringify(projected).includes('project.als'));
  track.structure.majors[1]={t:30,name:'Invalid',intensity:1.5};assert.throws(()=>projectShowcase(feed));
});

test('a convention payload without majors keeps only the implicit zero section',()=>{
  const s=makeStoryboard({...item,structure:{...structure,majors:[],minors:[{t:40,name:'pads'}]}},null,palette);
  assert.deepEqual(s.sections.map(s=>s.start),[0]);assert.equal(s.sections[0].rung,5);assert.deepEqual(s.arc.minors,[40]);
});
test('explicit signature overrides survive the quiet-track automatic choice',()=>{
  const s=makeStoryboard({...item,structure:{...structure,sig:'storm'}},null,palette);
  s.sections.forEach(s=>s.character='still');
  assert.equal(prepareSignature(s)?.kind,'storm');assert.equal(prepareSignature(s,false)?.kind,'river');
});
test('minor cooldown validation tolerates decimal floating-point representation',()=>{
  const s=makeStoryboard(item,null,palette);s.arc.minors=[.1,4.1];assert.ok(validStoryboard(s));
});


test('album peak strengths respect the cap and the precedence of locator arcs and reviewed cues',()=>{
  const local = {...item,structure:{...structure,majors:structure.majors.map(major=>major.t===30?{...major,intensity:4}:major)}};
  const albumTrack = {arc:'fade',cap:2,sig:'storm'};
  for(const [peak,rung,signature,strength] of [['full',5,'river',1],['soft',4,'river',.5],['none',2,'none',1]] as const){
    const settings = {...albumTrack,peak};
    const board = makeStoryboard(local,null,palette,{albumTrack:settings});
    assert.ok(validStoryboard(board));
    assert.equal(board.arc.shape,'rise-fall');
    assert.equal(board.sections[3].rung,rung);
    assert.equal(board.sections[4].rung,2);
    assert.equal(board.sections[1].rung,4);
    assert.equal(board.signature,signature);
    assert.equal(prepareSignature(board)?.strength,strength);
    assert.ok(arcWarnings(board,settings).some(warning=>warning.includes('exceeds')));
  }
  const board = makeStoryboard(local,null,palette,{albumTrack:{...albumTrack,peak:'none'},cues:{version:1,signature:'rain',markers:[{at:50,kind:'peak',strength:1,source:'edited'}]}});
  assert.equal(board.signature,'rain');
  assert.equal(board.sections[1].rung,5);
});
