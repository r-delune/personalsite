import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLocator,parseLocators,validateStructure} from '../scripts/locators.mjs';

test('grammar fixture parses, including HIT, SHIFT and THEME words',()=>{
  for(const f of JSON.parse(readFileSync('tests/fixtures/locator-grammar.json','utf8'))){
    const p=parseLocator({name:f.input,t:0,beats:0});
    if(f.error){assert.ok(p.errors.length,f.input);continue;}
    assert.deepEqual(p.errors,[],f.input);
    for(const [k,v] of Object.entries(f.expected))assert.equal(p.item[k],v,f.input);
  }
});
test('a HIT is a moment, merges into a section start within 2 s, and themes travel with it',()=>{
  const r=parseLocators([[0,'intro'],[20,'snare HIT'],[30,'drop DROP'],[31,'stab HIT THEME2'],[45,'~ THEME1'],[60,'odd SHIFT'],[90,'bass PEAK THEME3']].map(([t,name])=>({t,name})),120);
  assert.deepEqual(r.errors,[]);
  assert.equal(r.structure.majors.length,4,'HITs never start sections');
  assert.deepEqual(r.structure.hits,[{t:20,name:'snare'}]);
  const drop=r.structure.majors.find(m=>m.t===30);assert.equal(drop.hit,true);assert.equal(drop.theme,2);
  assert.equal(r.structure.majors.find(m=>m.t===60).shift,true);
  assert.equal(r.structure.majors.find(m=>m.t===90).theme,3);
  assert.deepEqual(r.structure.minors,[{t:45,name:'',theme:1}]);
  assert.equal(validateStructure(r.structure,120).structure.hits.length,1);
});
test('marker words count as whole words in any case, and marked locators are never merged away',()=>{
  const r=parseLocators([[0,'a'],[10,'a hitter me'],[14,'b HIT'],[40,'c'],[44,'d THEME1']].map(([t,name])=>({t,name})),120);
  assert.equal(r.structure.majors.find(m=>m.name==='a hitter me').hit,undefined,'part of a word never counts');
  assert.ok(r.structure.majors.some(m=>m.name==='d'&&m.theme===1),'a themed locator survives the 8 s merge');
});
test('invalid theme numbers are rejected by structure validation',()=>{
  assert.throws(()=>validateStructure({version:1,source:'locators',majors:[{t:0,name:'a',theme:4}],minors:[],peak:null,arc:null,sig:null},60));
});
test('lowercase marker words count anywhere in a name, and a capital PEAK wins over a lowercase one',()=>{
  const r=parseLocators(['BUILD','peak: arp arrives','beauty bell arrives','return to original beauty','drop','PEAK','fadeout','end'].map((name,i)=>({name,t:i*12})),8*12+30);
  assert.deepEqual(r.errors,[]);
  const m=r.structure.majors;
  assert.equal(m.filter(x=>x.peak).length,1);assert.equal(m.find(x=>x.peak).t,60);
  assert(r.warnings.some(w=>w.startsWith('Lowercase peak ignored')));
  assert.equal(m.find(x=>x.name==='bell arrives').beauty,true);
  assert.equal(m.find(x=>x.name==='return to original').beauty,true);
  assert.equal(m.find(x=>x.t===48).drop,true);assert.equal(m.find(x=>x.t===72).fadeout,true);
  assert.equal(r.endMarkers.length,1,'"end" is never a section');
});
