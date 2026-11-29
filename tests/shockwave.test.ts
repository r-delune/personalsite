import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareShocks,shockAt,rungStrength,SHOCK_GAP} from '../src/components/stage/shockwave.ts';
const layers=(onsets:[number,number][])=>({version:1,source:'auto',rateHz:10,bass:Array(400).fill(220),drums:Array(400).fill(255),pads:[],lead:[],air:[],brightness:[],onsets}) as any;
const sections=[{start:0,end:10,rung:2},{start:10,end:20,rung:3},{start:20,end:30,rung:5,break:true},{start:30,end:40,rung:5}];
test('kicks only fire from rung 3, never in breaks, and are rate limited',()=>{
  const plan=prepareShocks(layers([[5,255],[11,255],[11.2,255],[12,255],[25,255],[31,255]]),sections);
  assert.deepEqual([...plan.times],[11,12,31]);
  assert(Math.abs(plan.strength[0]-rungStrength(3))<1e-6);assert.equal(plan.strength[2],1);
  for(let i=1;i<plan.times.length;i++)assert(plan.times[i]-plan.times[i-1]>=SHOCK_GAP);
});
test('HIT moments fire at full strength anywhere, including breaks and quiet sections',()=>{
  const plan=prepareShocks(layers([[11,255]]),sections,[[5,1],[11.1,1],[25,1]]);
  assert.deepEqual([...plan.times].map(t=>+t.toFixed(2)),[5,11.1,25]);
  assert(plan.strength.every(s=>s===1));
});
test('sampling is pure and respects reduced motion',()=>{
  const plan=prepareShocks(null,sections,[[5,1]]);
  const f=shockAt(plan,5.3,false);assert(Math.abs(f.age-.3)<1e-5);assert.equal(f.strength,1);
  assert.equal(shockAt(plan,4.9,false).age,-1);assert.equal(shockAt(plan,5.9,false).age,-1);
  assert.equal(shockAt(plan,5.3,true).strength,0);
  assert.deepEqual(shockAt(plan,5.3,false),shockAt(plan,5.3,false));
});
