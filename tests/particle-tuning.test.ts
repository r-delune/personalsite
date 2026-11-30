import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validParticleTuning} from '../src/components/stage/particle-tuning.ts';
import {validateCard} from '../scripts/album-storyboard.mjs';

test('section tuning accepts bounded sliders and three hex tones, rejecting invalid or unknown controls',()=>{
  assert(validParticleTuning({}));assert(validParticleTuning({density:2.5,size:.4,spread:0,flowSpeed:3,curlScale:5,ramp:['#112233','#667788','#aabbcc']}));
  for(const value of [{density:0},{density:Infinity},{size:3.1},{spread:-.1},{flowSpeed:NaN},{curlScale:0},{ramp:['red','blue','white']},{mystery:1},null,[]])assert.equal(validParticleTuning(value),false);
});
test('shot-card validation preserves tuning alongside the existing authored note',()=>{
  const card=JSON.parse(readFileSync('tests/fixtures/shot-cards.json','utf8'))[0];
  const next=validateCard({...card,note:'Synthetic note',particleTuning:{density:1.6,size:1.2}});
  assert.deepEqual(next.particleTuning,{density:1.6,size:1.2});assert.equal(next.note,'Synthetic note');
  assert.throws(()=>validateCard({...card,particleTuning:{density:9}}),/particle tuning/i);
});
