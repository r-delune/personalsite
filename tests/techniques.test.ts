import {test} from 'node:test';import assert from 'node:assert/strict';
import {TECHNIQUES,defaultTechniquePolicy} from '../src/components/stage/techniques.ts';

test('catalogue has stable unique ids and codes, and every entry has an executable driver',()=>{
 assert.equal(new Set(TECHNIQUES.map(t=>t.id)).size,TECHNIQUES.length);assert.equal(new Set(TECHNIQUES.map(t=>t.code)).size,TECHNIQUES.length);
 for(const t of TECHNIQUES){assert.ok(t.source.length>8);assert.ok(t.description.length>15);assert.equal(typeof t.drive,'function');}
 const p=defaultTechniquePolicy();for(const id of ['ring-shockwave','ring-debris','history-feedback','particle-burst','face-contours'])assert.equal(p[id].status,'off');
 assert.equal(p['sky-glints'].status,'on');assert.equal(p['sky-glow'].status,'moment');
});

import {planTechniques,techniqueMomentAmount} from '../src/components/stage/technique-plan.ts';
import {techniqueByCode} from '../src/components/stage/techniques.ts';
test('improvs use only ticked enabled entries, leave the first third clear and cap nonoverlapping sky moments',()=>{
 const sections=[{start:0,end:300,act:'peak'}],policy=defaultTechniquePolicy();
 policy['device-orbit']={status:'moment',improv:true};policy['motion-camera'].improv=false;policy['motion-rare'].improv=false;
 for(let i=0;i<100;i++){
  const a=planTechniques('track-'+i,300,sections,policy,true);assert.deepEqual(a,planTechniques('track-'+i,300,sections,policy,true));
  const plan=a.techniquePlan??[];assert(plan.length<=3);let skyEnd=-1,skyCount=0,cameras=0;
  for(const row of plan){const t=techniqueByCode(row[0])!,p=policy[t.id];assert(p.improv);assert(['on','moment','peak'].includes(p.status));assert(row[1]>=100);assert(row[2]-row[1]>=8&&row[2]-row[1]<=12);assert.equal(techniqueMomentAmount(row,row[1]),0);assert.equal(techniqueMomentAmount(row,row[2]),0);
   if(t.family==='Sky'||t.family==='Theme washes'){assert(row[1]>=skyEnd);skyEnd=row[2];skyCount++;}else {cameras++;assert(row[1]>=200);}
  }assert(skyCount<=2);assert(cameras<=1);
 }
 const none=Object.fromEntries(TECHNIQUES.map(t=>[t.id,{status:'off' as const,improv:true}]));assert.equal(planTechniques('silent',300,sections,none,true).techniquePlan,undefined);
 policy['sky-aurora']={status:'peak',improv:true};const quiet=planTechniques('quiet',300,[{start:0,end:300,act:'release'}],policy,true);assert(!quiet.techniquePlan?.some(r=>r[0]===4));
});

import {improvWorlds} from '../src/components/stage/technique-plan.ts';
import {selectImprov,type ImprovChoice} from '../src/components/stage/improv.ts';
test('world eligibility follows the same checkbox/status rule, including old session choices and world locks',()=>{
 const p=defaultTechniquePolicy();assert.equal(improvWorlds(p).length,6);p['world-rain']={status:'off',improv:true};p['world-storm']={status:'on',improv:false};const allowed=improvWorlds(p);assert(!allowed.includes('rain'));assert(!allowed.includes('storm'));
 const choice={world:'rain',ranks:['rain','storm','drift','ocean','ember','snow']} as ImprovChoice;
 assert.equal(selectImprov('a','/a',choice,[{id:'a',href:'/a',world:'rain'}],allowed),'drift');
 for(const id of Object.keys(p).filter(id=>id.startsWith('world-')))p[id]={status:'off',improv:true};assert.deepEqual(improvWorlds(p),[]);
});

test('backdrop defaults follow the track world and do not schedule weather when available or off',()=>{
 const p=defaultTechniquePolicy(),sections=[{start:0,end:200}];
 assert.deepEqual(planTechniques('rain',200,sections,p,true,'rain').techniqueOn,[6,20]);assert.deepEqual(planTechniques('snow',200,sections,p,true,'snow').techniqueOn,[6,21]);assert.deepEqual(planTechniques('drift',200,sections,p,true,'drift').techniqueOn,[6]);
 p['weather-snow'].status='available';assert.deepEqual(planTechniques('snow',200,sections,p,true,'snow').techniqueOn,[6]);
});

import {validStoryboard} from '../src/components/stage/storyboard.ts';
test('story validation rejects missing or malformed technique data without throwing',()=>{for(const value of [null,undefined,{},[],{techniquePlan:[[999,0,10]]}])assert.equal(validStoryboard(value),false);});

import {revealAt} from '../src/components/stage/reveal-plan.ts';
test('off reveal policy suppresses an automatic narrative reveal without deleting its plan',()=>{const plan=[{kind:'frost-inside' as const,start:50,end:90}];assert.equal(revealAt(plan,65).id,3);assert.equal(revealAt(plan,65,[162]).id,0);assert.equal(revealAt(plan,65).id,3);});
