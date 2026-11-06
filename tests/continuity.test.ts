import test from 'node:test';
import assert from 'node:assert/strict';
import {JumpJournal,uniformReaders} from '../src/components/stage/jump-journal.ts';
import {prepareMotionTimeline,sampleMotionTimeline} from '../src/components/stage/motion-timeline.ts';
import {VARIANTS} from '../src/components/stage/params.ts';
import {detectMotion} from '../scripts/continuity-detector.mjs';

test('journal wraps in order, latches events and reads replaced vectors',()=>{
 let time=0;const values={a:{value:1},v:{value:{isVector2:true,x:2,y:3}}};
 const journal=new JumpJournal({time:()=>time,...uniformReaders(values)},3);
 for(time=0;time<5;time++){if(time===3)journal.event(4);journal.record();}
 const snapshot=journal.snapshot();assert.deepEqual(snapshot.rows.map(r=>r[1]),[2,3,4]);assert.equal(snapshot.rows[1][0],4);
 values.v.value={isVector2:true,x:9,y:8};journal.record();assert.equal(journal.snapshot().rows.at(-1)!.at(-1),8);
});
test('detector distinguishes smooth high-speed motion, teleports, invisibility and stalls',()=>{
 const frames=Array.from({length:8},(_,i)=>({dt:1/60,pixels:[i*10,0,.1,1]}));
 assert.equal(detectMotion(frames,{height:900}).flags.length,0);
 const jumped=frames.map((f,i)=>({...f,pixels:[f.pixels[0]+(i>=4?200:0),0,.1,1]}));
 assert(detectMotion(jumped,{height:900}).flags.some(f=>f.frame===4));
 jumped[3].pixels[2]=0;assert(!detectMotion(jumped,{height:900}).flags.some(f=>f.frame===4));
 frames[4].dt=.4;assert.equal(detectMotion(frames,{height:900}).stalls.length,1);
});
test('native phase reconstruction is independent of playback path and has shared endpoint velocities',()=>{
 const params=VARIANTS.a.params,plan=prepareMotionTimeline(40,[0,255,0,255],.1,params,null,null);
 const out={spin:0,drift:0,twinkle:0,flow:0,pulse:0,life:0,orbit:0};
 const sample=(t:number)=>({...sampleMotionTimeline(plan,t,params,145,out)});
 const at=sample(20);assert.equal(at.pulse,20/(480/72.5));sample(3);sample(34);assert.deepEqual(sample(20),at);
 const epsilon=1e-5;
 for(const t of [5,10,20,30])for(const key of ['flow','drift'] as const){
  const a=(sample(t)[key]-sample(t-epsilon)[key])/epsilon,b=(sample(t+epsilon)[key]-sample(t)[key])/epsilon;
  assert(Math.abs(a-b)<1e-3);
 }
});

test('a contribution handoff renders exact zero before committing the new path, including stalls',async()=>{
 const {PathHandoff}=await import('../src/components/stage/path-handoff.ts');
 for(const dt of [1/30,1/60,.4]){
  const handoff=new PathHandoff();handoff.request();let sawZero=false,previousAlpha=1;
  for(let i=0;i<80;i++){const held=handoff.holdOld;handoff.step(dt);if(held&&!handoff.holdOld){assert.equal(handoff.alpha,0);sawZero=true;}if(handoff.alpha>0&&!handoff.holdOld)assert(sawZero);previousAlpha=handoff.alpha;}
  assert(sawZero);assert.equal(previousAlpha,1);assert.equal(handoff.active,false);
 }
});

test('reviewed palette and fixed framing win; text ceilings apply after overlapping hits',async()=>{
 const {Color,Vector2,Vector4}=await import('three');
 const {createControlDraft,composeControls}=await import('../src/components/stage/compositor.ts');
 const {createDirectorContribution}=await import('../src/components/stage/director-apply.ts');
 const {createHitFrame}=await import('../src/components/stage/section-hits.ts');
 const raw:any={uPathFade:1,uRadius:1,uColour:1,uRimGain:1,uSparkle:.22,uAtmoThick:.1,uRippleLight:1,uSpin:0,uDrift:0,uTwinkle:0,uFlow:0,uPulse:0,uLifeTime:0,uOrbit:0,uCenter:new Vector2(),uAccent:new Color('#ff0000'),uAccent2:new Color('#ff0000'),uMarker:new Vector4(),uGesture:new Vector4(.8,.8,.8,.8),uWeather:new Vector4(),uBeat:new Vector4(),uRipple:new Vector4(-1,0,0,3),uOnsets:[new Vector4(0,1,0,0)]};
 const actual:any={};for(const [key,value]of Object.entries(raw))actual[key]={value};
 const prepared=createControlDraft(actual),hit=createHitFrame();hit.strike=hit.amp=hit.camera=1;hit.age=.1;hit.dir=1;
 const input={persistent:{authoredPalette:[new Color('#74cbe8'),new Color('#8e8de5')],fixedCamera:true,cx:0,cy:0,radius:.72},phases:{spin:1,drift:2,twinkle:3,flow:4,pulse:5,life:6,orbit:7},transients:{textCalm:1,hit,hitPresence:1,reduced:false,rippleStrength:1,rippleAngle:0,sparkleBase:.22,surfaceLight:0},director:createDirectorContribution()};
 input.director.radius=1.08;input.director.bloom=.9;
 composeControls(prepared.draft,actual,input,prepared.copy);
 assert.equal(actual.uRadius.value,.72);assert.equal(actual.uAccent.value.getHexString(),'74cbe8');assert.equal(actual.uGesture.value.x,0);
 assert.equal(actual.uMarker.value.y,.35);assert.equal(actual.uOnsets.value[0].y,0);assert.equal(actual.uFlow.value,4);
 const rim=actual.uRimGain.value;composeControls(prepared.draft,actual,input,prepared.copy);assert.equal(actual.uRimGain.value,rim);
 hit.strike=0;hit.settle=.00001;hit.age=3.119;composeControls(prepared.draft,actual,input,prepared.copy);assert(actual.uRipple.value.z<1e-8);
 hit.settle=0;composeControls(prepared.draft,actual,input,prepared.copy);assert.equal(actual.uRipple.value.x,-1);
});

test('composition and outgoing handoffs preserve live renderer dimensions after resize',async()=>{
 const {Vector2}=await import('three');
 const {createControlDraft}=await import('../src/components/stage/compositor.ts');
 // Drafts are prepared before the first renderer resize. Copying their
 // initial 1×1 viewport back produced the stretched globe and radial wedges.
 const actual:any={uAspect:{value:1},uViewport:{value:new Vector2(1,1)},uDpr:{value:1},uRadius:{value:.72}};
 const controls=createControlDraft(actual),outgoing=createControlDraft(actual);
 for(const [width,height,dpr] of [[2048,1150,2],[1200,900,1],[390,844,3]]){
  actual.uAspect.value=width/height;actual.uViewport.value.set(width,height);actual.uDpr.value=dpr;
  outgoing.capture();controls.copy();outgoing.copy();
  assert.equal(actual.uAspect.value,width/height);
  assert.deepEqual(actual.uViewport.value.toArray(),[width,height]);
  assert.equal(actual.uDpr.value,dpr);
 }
});
