import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { prepareDirector,directorAt,createDirectorFrame,directorStructure,previewDirector } from '../src/components/stage/director.ts';
import { validStoryboard,type Storyboard } from '../src/components/stage/storyboard.ts';
import { Vector4 } from 'three';
import { applyDirector } from '../src/components/stage/director-apply.ts';
import { CAPS } from '../src/components/stage/params.ts';
import type { StageUniforms } from '../src/components/stage/scene.ts';
import { scoreSections } from '../scripts/director-score.mjs';
const story=():Storyboard=>({version:1,title:'Test',artist:'Roam',bpm:120,palette:['#abcdef','#fedcba'],peakAt:90,sections:[{start:0,end:40,energy:.2,dominant:'mid',character:'still',texture:[.15,.05,.55,.35,.2],act:'intro'},{start:40,end:100,energy:.8,dominant:'high',character:'driving',texture:[.75,.7,.15,.3,.5],act:'peak'}],shots:[{at:0,pose:0},{at:40,pose:1}],markers:[]});
const marker=(at:number,band='high',extra={})=>({time:at,at,source:'score' as const,minor:false,kind:'arrival' as const,strength:1,band,from:'mid',moment:'entry' as const,confidence:1,...extra});
test('overlapping gestures stay continuous when the hero changes',()=>{
  const s=story();s.markers=[marker(10),marker(10.1,'low')];
  const p=prepareDirector(s),f=createDirectorFrame(),previous=new Float32Array(8);
  let hero=-1,changes=0;
  for(let t=10;t<14;t+=.001){
    directorAt(p,t,false,f);
    if(hero>=0&&f.hero>=0&&hero!==f.hero)changes++;
    for(let i=0;i<8;i++)assert.ok(Math.abs(f.channels[i]-previous[i])<.04,`channel ${i} jumps at ${t}`);
    previous.set(f.channels);hero=f.hero;
  }
  assert.ok(changes>0,'exercise a hero handoff');
});
test('solos show the gesture attack, build, release and eight-second climax',()=>{
  const f=createDirectorFrame();
  previewDirector(0,.08,f);assert.equal(f.channels[0],1);
  previewDirector(3,1,f);const early=f.channels[3];
  previewDirector(3,3.9,f);assert.ok(f.channels[3]>early*10);
  previewDirector(4,.1,f);assert.equal(f.channels[4],1);
  previewDirector(4,2.26,f);assert.equal(f.channels[4],0);
  previewDirector(7,4,f);assert.equal(f.channels[7],1);
  previewDirector(7,8.2,f);assert.equal(f.channels[7],0);
});
test('director is pure, seek deterministic, reuses output storage',()=>{
  const s=story();s.markers=[marker(10),marker(40,'low',{lead:10,moment:'build'})];
  const p=prepareDirector(s),a=createDirectorFrame(),b=createDirectorFrame(),texture=a.texture,channels=a.channels;
  directorAt(p,10.3,false,a);directorAt(p,35,false,a);directorAt(p,10.3,false,a);directorAt(p,10.3,false,b);
  assert.deepEqual(a,b);assert.equal(a.texture,texture);assert.equal(a.channels,channels);
  assert.equal(a.hero,0);assert.ok(a.channels[0]>0);
  directorAt(p,39.99,false,a);const before=a.texture[0];directorAt(p,40,false,a);assert.ok(Math.abs(a.texture[0]-before)<.001,'build crossfade continuous at landing');
});
test('distinct bands, hero ducking, merging and cooldowns',()=>{
  const s=story();s.markers=[marker(10),marker(11),marker(12,'low'),marker(20,'mid'),marker(40)];
  const p=prepareDirector(s);assert.equal(p.windows.filter(w=>w.kind===0).length,2);
  assert.equal(p.windows.filter(w=>Math.abs(w.at-40)<2).length,1,'cut merges rather than stacking');
  const f=directorAt(p,12.5,false,createDirectorFrame());assert.equal(f.hero,1);assert.ok(f.channels[1]>0);assert.ok(f.channels[0]<.35);
});
test('reduced motion strips positional channels and texture motion',()=>{
  const s=story();s.markers=[marker(40,'low',{lead:10,moment:'build'})];
  const p=prepareDirector(s),f=directorAt(p,39,true,createDirectorFrame());
  for(const i of [0,1,2])assert.equal(f.texture[i],0);
  for(const i of [1,3,4,5,6])assert.equal(f.channels[i],0);
  assert.equal(f.budget,0);
});
test('every rolling 8s window respects the preview total sparkle/rim caps',()=>{
  const s=story();s.markers=Array.from({length:24},(_,i)=>marker(3+i*3,i%2?'low':'high'));
  const p=prepareDirector(s),f=createDirectorFrame(),dt=.02,sp:number[]=[],rim:number[]=[];
  for(let t=0;t<100;t+=dt){directorAt(p,t,false,f);sp.push(.14+.56*f.budget);rim.push(.30+.25*f.budget);}
  for(let start=0;start<sp.length-400;start+=5){let a=0,b=0;for(let i=start;i<start+400;i++){a+=sp[i];b+=rim[i];}assert.ok(a/400<=.35+1e-6);assert.ok(b/400<=.4+1e-6);}
});
test('seek gates existing windows, future gestures remain deterministic',()=>{
  const s=story();s.markers=[marker(10),marker(30)];const p=prepareDirector(s),f=createDirectorFrame();
  directorAt(p,10.5,false,f,10.2);assert.equal(f.channels[0],0);
  directorAt(p,30.5,false,f,10.2);assert.ok(f.channels[0]>0);
});
test('relative classification, stable release variation and every contrast edge',()=>{
  const sections=Array.from({length:7},(_,i)=>({start:i*20,end:(i+1)*20,energy:.15,dominant:'mid'}));
  const a=scoreSections(structuredClone(sections),null,'album-a',70),b=scoreSections(structuredClone(sections),null,'album-a',70),c=scoreSections(structuredClone(sections),null,'album-b',70);
  assert.deepEqual(a,b);assert.notDeepEqual(a[0].texture,c[0].texture);assert.ok(new Set(a.map((s:any)=>s.character)).size>=2);
  for(let i=1;i<a.length;i++)assert.ok(a[i].character!==a[i-1].character||a[i].texture.some((v:number,j:number)=>Math.abs(v-a[i-1].texture[j])>=.25));
});
test('legacy storyboards validate; optional score sheet fields validate strictly',()=>{
  const s=story();s.sections.forEach(x=>{delete x.character;delete x.texture;delete x.act;});assert.ok(validStoryboard(s));
  s.sections[0].texture=[1,2,3,4,5];assert.equal(validStoryboard(s),false);
});
test('catalogue storyboard files fit 6 KiB and provide section contrast',()=>{
  for(const name of readdirSync('public/data/storyboards'))if(name.endsWith('.json')) {
    const raw=readFileSync('public/data/storyboards/'+name,'utf8'),s=JSON.parse(raw);
    assert.ok(Buffer.byteLength(raw)<6144,name);assert.ok(validStoryboard(s),name);
    if(s.sections.length>=3)assert.ok(new Set(s.sections.map(x=>x.character)).size>=2,name);
  }
});
test('persistent marker values are prepared once and match clock selection',()=>{
  const s=story();s.markers=[marker(10),marker(20,'low',{kind:'drop',moment:'breakdown'})];const p=prepareDirector(s);
  const out={layers:0,drop:0,dropped:false,band:'',left:'',bandStrength:0,angle:0,strength:0};
  assert.equal(directorStructure(p,21,out),out);assert.ok(out.dropped);assert.ok(out.angle>0);
});

test('uniform adapter reserves beat-rim headroom inside both total gain limits',()=>{
  const frame=createDirectorFrame();frame.channels[1]=1;frame.budget=1;frame.act=1;
  const uniforms=()=>({uTexture:{value:new Vector4()},uGesture:{value:new Vector4()},uWeather:{value:new Vector4()},uBeat:{value:new Vector4(0,0,1,1)},uRimGain:{value:1+CAPS.rim},uSparkle:{value:.22*(1+CAPS.sparkle)},uRadius:{value:1},uColour:{value:1},uMarker:{value:new Vector4()}} as unknown as StageUniforms);
  const normal=uniforms();applyDirector(frame,normal,CAPS,1,1,false,false);assert.ok(normal.uRimGain.value+.12<=1+CAPS.rim+1e-6);
  const preview=uniforms();applyDirector(frame,preview,CAPS,1,1,false,true);assert.ok(preview.uRimGain.value+.12<=1.55+1e-6);
});
