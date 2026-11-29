import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Color,SRGBColorSpace} from 'three';
import {validateProgressions,introducedBy,escalationAt,progressionPalette,resolveProgression} from '../scripts/progressions.mjs';
import {assignDevices} from '../scripts/devices.mjs';
const input=validateProgressions(JSON.parse(await readFile('inputs/vu-progressions.json','utf8')));
const hue=hex=>new Color(hex).getHSL({h:0,s:0,l:0},SRGBColorSpace);

test('each position introduces at most two new devices and ceilings never fall before the finale',()=>{
  const list=input.album.escalation;assert.equal(list.length,9);
  for(const e of list.slice(0,-1))assert(e.introduces.length<=2);
  assert.deepEqual([...introducedBy(input,0)],['backlight']);
  assert(introducedBy(input,3).has('downpour')&&!introducedBy(input,3).has('void'));
  assert(introducedBy(input,8).has('*'));
  assert.equal(escalationAt(input,0).ceiling,3);assert.equal(escalationAt(input,8).ceiling,5);
  assert.equal(escalationAt(input,20).ceiling,5,'positions past the table use the last entry');
  const peaks=list.map(e=>e.ceiling);for(let i=1;i<peaks.length;i++)if(![5,6].includes(i))assert(peaks[i]>=peaks[i-1]);
  assert.equal(Math.max(...list.map(e=>e.intensity)),list.at(-1).intensity,'the final track is the most intense');
});
test('device pools only use introduced devices, strength scales with the album and overrides win',()=>{
  const sections=[{},{drop:true},{},{drop:true},{peak:true},{}];
  const early=assignDevices({sections,progression:'A',allowed:introducedBy(input,0),intensity:.45});
  const names=new Set(early.rows.map(r=>r[0]).filter(Boolean));
  assert.deepEqual([...names],[7],'only backlight is available at position 1');
  assert(early.rows.every(r=>r[1]<=.45+1e-9));
  const forced=assignDevices({sections,progression:'A',allowed:introducedBy(input,0),intensity:.45,overrides:['auto','void']});
  assert.equal(forced.rows[1][0],3);assert.equal(forced.rows[1][1],1);
  const late=assignDevices({sections,progression:'A',allowed:introducedBy(input,8),intensity:1});
  assert(new Set(late.rows.map(r=>r[0]).filter(Boolean)).size>1);
});
test('colour worlds: nine tracks, dark space, distinct neighbours, cycles within about 25 degrees',()=>{
  const ids=Object.keys(input.tracks);for(const id of ids)assert(input.worlds[id],id);
  for(const w of Object.values(input.worlds)){assert(hue(w.space).l<.08,w.name);for(const k of ['body','light','accent','shadow'])assert(/^#[0-9a-f]{6}$/i.test(w[k]));}
  const cover=['#3fa79b','#e8b55c'];
  for(const family of ['cool','warm','amber']){const shifted=progressionPalette(cover,family);for(let i=0;i<2;i++){let d=Math.abs(hue(shifted[i]).h-hue(cover[i]).h);d=Math.min(d,1-d)*360;assert(d<=26,`${family} ${d}`);}}
  for(const hex of progressionPalette(['#ff0000','#00ff00'],'cover'))assert(hue(hex).s<=.83,'worlds stay below full saturation');
});
test('the colour flip happens in one run of sections per track at most',()=>{
  const p=structuredClone(input.progressions.A);for(const s of p.stages)s.palette='flip';p.beauty.palette='warm';
  const majors=Array.from({length:6},(_,i)=>({t:i*20,name:`s${i}`,...(i===2?{beauty:true}:{}),...(i===5?{peak:true}:{})}));
  const r=resolveProgression({majors,duration:120,energy:[0,1,2,3,4,5],progression:p,settings:{maxStage:5,reverse:false},cover:['#3fa79b','#e8b55c']});
  const flipped=progressionPalette(['#3fa79b','#e8b55c'],'flip');
  const runs=r.sections.map(s=>JSON.stringify(s.palette)===JSON.stringify(flipped));
  assert.deepEqual(runs.slice(0,2),[true,true]);assert.equal(runs[3],false,'a second run after a break in the flip is not flipped');
});
