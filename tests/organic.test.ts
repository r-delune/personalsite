import test from 'node:test';
import assert from 'node:assert/strict';
import {softCull,CullThreshold,QualityFade,particleLifecycle,ColourFront,particleColour,EXCLUSION_FADE_STEP,CULL_THRESHOLD_STEP,CULL_BAND,particleLifeSeeds,seeded} from '../src/components/stage/coupling.ts';
test('surface, dust and exclusion masks remain continuous across extreme threshold requests',()=>{
  // Static terrain factor and both exclusion endpoints vary over their full
  // useful range. Include size/area attenuation, not just vertex alpha.
  for(const terrain of [.2,.5,1])for(let seed=0;seed<=1;seed+=.005) {
    const threshold=new CullThreshold(.2);
    let blend=0,previous=0,first=true;
    for(let frame=0;frame<1600;frame++) {
      const keep=threshold.step(frame<800?1:.2)*terrain;
      blend=Math.min(1,blend+EXCLUSION_FADE_STEP);
      const a=softCull(seed,keep),b=softCull(seed,keep*.68);
      const visibility=a+(b-a)*blend;
      const alpha=visibility*visibility*(1-.42*blend);
      if(!first)assert(Math.abs(alpha-previous)<=.1+1e-9,`surface ${seed}: ${Math.abs(alpha-previous)}`);
      first=false;previous=alpha;
    }
    const density=new CullThreshold(.72);let old=softCull(seed,.72)**2;
    for(let i=0;i<500;i++) {
      const alpha=softCull(seed,density.step(i<250?.9:.72))**2;
      assert(Math.abs(alpha-old)<=.1+1e-9);old=alpha;
    }
  }
});
test('quality down renders a zero-opacity frame before cutting; up extends at zero then fades for 1.5s',()=>{
  const q=new QualityFade();q.step(.5,1/60);
  assert.equal(q.draw,1);assert.equal(q.alpha(.8),1);
  for(let i=0;i<89;i++)q.step(.5,1/60);
  assert.equal(q.draw,1);assert(q.alpha(.8)>0);
  q.step(.5,1/60);q.step(.5,1/60); // float-safe final zero frame
  assert.equal(q.draw,1);assert.equal(q.alpha(.8),0);
  q.step(.5,1/60);assert.equal(q.draw,.5);
  q.step(1,1/60);assert.equal(q.draw,1);assert.equal(q.alpha(.8),0);
  for(let i=0;i<45;i++)q.step(1,1/60);
  assert(Math.abs(q.alpha(.8)-.5)<.02);assert.equal(q.alpha(.2),1);
  for(let i=0;i<48;i++)q.step(1,1/60);
  assert.equal(q.alpha(.8),1);assert.equal(q.active,false);
});
test('queued quality changes preserve opacity and exact rounded draw cohorts',()=>{
  const q=new QualityFade();q.step(.5,0);
  for(let i=0;i<30;i++)q.step(.125,1/60);
  assert.equal(q.draw,1);assert(q.opacity>0&&q.opacity<1);
  for(let i=0;i<200;i++)q.step(.125,1/60);
  assert.equal(q.draw,.125);assert.equal(q.active,false);
  // A median particle retained by round(N*.5) must not disappear and return.
  const odd=new QualityFade();odd.step(.5,0);for(let i=0;i<91;i++)odd.step(.5,1/60);
  assert.equal(odd.alpha(.5),1);
});
test('independent lifecycle periods stay 4–12 seconds with mean-one brightness',()=>{
  for(const amplitude of [.15,.3])for(const seed of [0,.2,.5,.99]) {
    const period=4+8*seed;let mean=0;
    for(let i=0;i<1000;i++)mean+=particleLifecycle(period*i/1000,.27,seed,amplitude)/1000;
    assert(Math.abs(mean-1)<1e-9);assert(period>=4&&period<=12);
  }
  assert.notEqual(particleLifecycle(1,.1,.3),particleLifecycle(1,.8,.6));
});
test('colour front crosses inner particles first, eases individuals and reverses without a global wash',()=>{
  const front=new ColourFront();front.step(0,0);
  for(let i=0;i<60;i++)front.step(1,1/60);
  const inner=particleColour(front.history,.1,.6),outer=particleColour(front.history,.8,1.2);
  assert(inner>.8);assert(outer<.05);
  for(let i=0;i<180;i++)front.step(1,1/60);
  assert.equal(particleColour(front.history,.8,1.2),1);
  for(let i=0;i<60;i++)front.step(0,1/60);
  assert(particleColour(front.history,.8,.6)<particleColour(front.history,.1,.6));
  front.step(.6,0,0,0,true);
  assert.equal(particleColour(front.history,.3,.6),1);
  assert.equal(particleColour(front.history,.9,.6),0);
});

test('the combined visibility/size/exclusion derivative stays below .1 per rendered frame',()=>{
  const worstCase=2*((1.5/CULL_BAND)*CULL_THRESHOLD_STEP+EXCLUSION_FADE_STEP)+1.2*EXCLUSION_FADE_STEP;
  assert(worstCase<.1);
  const q=new QualityFade();q.step(.5,0);
  let previous=q.alpha(.8);
  for(let i=0;i<30;i++) {q.step(.5,.1);const alpha=q.alpha(.8);assert(Math.abs(alpha-previous)<=.1);previous=alpha;}
  assert.equal(previous,0);
});

test('a shift tints only particles near the entering orbit, and drains when the band is removed',()=>{
  const f=new ColourFront();f.step(0,0);
  for(let i=0;i<120;i++)f.step(0,1/60,2,.65);
  assert(particleColour(f.history,.8,.9,[0,1,0])>.6);
  assert.equal(particleColour(f.history,.8,.9,[1,0,0]),0);
  assert.equal(particleColour(f.history,.8,.9,[0,0,0]),0);
  for(let i=0;i<120;i++)f.step(0,1/60,0,0);
  assert.equal(particleColour(f.history,.8,.9,[0,1,0]),0);
});

test('visible subsets keep varied lifecycle phases and the whole period range after density culling',()=>{
  let sum=0,count=0,min=1,max=0;
  for(let i=0;i<20000;i++) {
    const x=seeded(19,i*3),y=seeded(19,i*3+1),z=seeded(19,i*3+2);
    if(x>.35||z>.85)continue;
    const life=particleLifeSeeds(x,y,z);sum+=Math.sin(life.phase*Math.PI*2);count++;
    min=Math.min(min,life.period);max=Math.max(max,life.period);
  }
  assert(Math.abs(sum/count)<.05);assert(min<.02&&max>.98);
});
