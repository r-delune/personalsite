import test from 'node:test';
import assert from 'node:assert/strict';
import {colourRoles,prepareLookRoles,sampleLookRoles,lookFraming,LOOK_RINGS} from '../src/components/stage/look-pass.ts';
import {labRGB} from '../src/components/stage/surface-colour.ts';
import type {Storyboard} from '../src/components/stage/storyboard.ts';
import {Vector3} from 'three';
const story={version:1,title:'Test',artist:'test',palette:['#8b9daa','#c19892'],bpm:120,arc:{source:'inferred',shape:'rise-fall',peak:30,minors:[25]},sections:[1,2,3,4,5].map((rung,i)=>({start:i*10,end:(i+1)*10,energy:.5,dominant:'mid',rung})),shots:[{at:0,pose:0}]} as Storyboard;
test('role shaping is deterministic, in gamut and preserves source hue for authored palettes',()=>{
 const palette=['#8b9daa','#c19892'];const a=colourRoles(palette,true);assert.deepEqual(a,colourRoles(palette,true));
 for(const k of ['deep','body','key','air'] as const){assert(labRGB(a[k]).every(v=>v>=-1e-5&&v<=1.0001));}
 assert(a.deep[0]<=.14);assert(a.body[0]>=.35&&a.body[0]<=.55);assert(a.key[0]>=.75);assert(a.warnings.length>0);
 const mono=colourRoles(['#888888','#aaaaaa'],true);assert(mono.warnings.some(x=>x.includes('authored near-neutral')));assert(Math.hypot(mono.key[1],mono.key[2])<.015);
});
test('OKLab sampling retains authored source and only minors change highlight roles',()=>{
 const s=structuredClone(story);s.sections[1].look={palette:['#447788','#bb9977'],flow:.1,stream:.3,glow:.2,build:true};const before=JSON.stringify(s),plan=prepareLookRoles(s),out=Array.from({length:4},()=>new Vector3());
 sampleLookRoles(plan,1,.5,out,0);const saved=out.map(v=>v.toArray());sampleLookRoles(plan,1,.5,out,1);
 assert.deepEqual(out[0].toArray(),saved[0]);assert.deepEqual(out[1].toArray(),saved[1]);assert.notDeepEqual(out[2].toArray(),saved[2]);sampleLookRoles(plan,1,.5,out,-1);assert.deepEqual(out[2].toArray(),saved[2]);assert.equal(JSON.stringify(s),before);
});
test('framing is native-time sampled on majors, centred on phones, and leaves authored poses alone',()=>{
 assert.equal(lookFraming(story,1,.7,false,false).scale,.75);assert.equal(lookFraming(story,23,.7,false,false).scale,1);
 assert.equal(lookFraming(story,43,.7,false,false).scale,1.2);assert.equal(lookFraming(story,1,.7,true,false).x,0);
 assert.equal(lookFraming(story,40,.7,false,true).scale,1.2);
 const authored=structuredClone(story);authored.sections[4].look={palette:authored.palette,flow:0,stream:0,glow:.2};assert.equal(lookFraming(authored,45,.7,false,false).scale,1);
 assert.deepEqual(lookFraming(story,23,.7,false,false),lookFraming(story,23,.7,false,false));assert.equal(LOOK_RINGS.squash,.28);
});

test('look startup has visible body roles before asynchronous song data exists',async()=>{const {initialLookRoleColours}=await import('../src/components/stage/look-pass.ts');const roles=initialLookRoleColours(['#649fb7','#cbda77']);assert.equal(roles.length,4);assert(roles.every(c=>c.every(Number.isFinite)));assert(roles[1].reduce((a,b)=>a+b,0)>.05);assert(roles[2].reduce((a,b)=>a+b,0)>.5);});
