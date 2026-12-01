import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeImprov,makeImprov,selectImprov,rememberImprov,steadyKick,improvEnvelope,improvPulseAt,validImprovChoice,type ImprovHistory} from '../src/components/stage/improv.ts';
import {validStoryboard,type Storyboard} from '../src/components/stage/storyboard.ts';
import {canManualVisuals} from '../src/lib/manual-visuals.ts';
import {canAutoVisuals} from '../src/lib/visuals-idle.ts';
const base:Storyboard={version:1,title:'Synthetic',artist:'Test',bpm:120,palette:['#334477','#8899bb'],sections:[{start:0,end:20,energy:.1,dominant:'high'},{start:20,end:40,energy:.45,dominant:'mid'},{start:40,end:70,energy:.9,dominant:'low'},{start:70,end:100,energy:.2,dominant:'mid'}],shots:[{at:0,pose:0},{at:20,pose:1},{at:40,pose:2},{at:70,pose:0}]};
test('analysis and tie-breaking are deterministic, complete and finite',()=>{
  const a=analyzeImprov('one',base,null),b=analyzeImprov('one',structuredClone(base),null);
  assert.deepEqual(a,b);assert(validImprovChoice(a));assert.equal(a.peak,2);assert.equal(new Set(a.ranks).size,6);
  assert.equal(validImprovChoice({...a,ranks:['drift']}),false);assert.equal(validImprovChoice({...a,metrics:{...a.metrics,energy:Infinity}}),false);
});
test('normalized analysis maps calm, shimmer, busy, slow-low, punchy-mid and cold intros to the six worlds',()=>{
  const example=(world:string,energy:number,low:number,mid:number,high:number,bpm:number,intro=0)=>{
    const values=(v:number)=>Array.from({length:400},(_,i)=>i<intro*4?0:Math.round(v*255));
    const choice=analyzeImprov('mapping',{...base,bpm,palette:['#112266','#8899dd']},{duration:100,rateHz:4,data:{energy:values(energy),low:values(low),mid:values(mid),high:values(high)}});
    assert.equal(choice.ranks[0],world,choice.reason);
  };
  example('drift',.2,.2,.2,.2,100);example('rain',.65,.4,.5,.8,120);example('storm',.85,.8,.8,.7,135);example('ocean',.7,.9,.5,.4,80);example('ember',.7,.7,.9,.5,120);example('snow',.3,.2,.2,.2,100,15);
});
test('five-track listening sessions avoid both recent worlds and reload the current choice stably',()=>{
  let history:ImprovHistory[]=[];const worlds=[];
  for(let i=0;i<5;i++){
    const id=String(i),choice=analyzeImprov(id,base,null),world=selectImprov(id,'/album',choice,history);
    assert(!history.some(h=>h.world===world));history=rememberImprov(history,{id,href:'/album',world});worlds.push(world);
    assert.equal(selectImprov(id,'/album',choice,JSON.parse(JSON.stringify(history))),world);
    assert.equal(rememberImprov(history,{id,href:'/album',world}).length,history.length);
  }
  assert.equal(worlds.length,5);
});
test('a saved world takes precedence over session avoidance and album defaults',()=>{
  const choice=analyzeImprov('locked',base,null);choice.world='rain';choice.albums={'/album':'ocean'};
  assert.equal(selectImprov('locked','/album',choice,[{id:'previous',href:'/album',world:'rain'}]),'rain');
});
test('one fullscreen world has a unique peak, quiet sections and an ending without mutating its source',()=>{
  const original=structuredClone(base),choice=analyzeImprov('song',base,null),story=makeImprov(base,'ember',choice);
  assert(validStoryboard(story));assert.equal(story.worldKind,'ember');assert.equal(story.reveal,'none');assert.equal(story.sections.filter(s=>s.act==='peak').length,1);assert(story.sections.some(s=>s.break));assert.equal(story.sections.at(-1)?.act,'outro');assert.deepEqual(base,original);
  const authored={...base,albumArc:{range:[0,1] as [number,number],curve:[],entry:[],exit:[],opening:1,closing:1,rising:false}} as unknown as Storyboard;
  assert.equal(makeImprov(authored,'rain',choice),authored);
});
test('a loud first section gets its signature after the opening, within that same section',()=>{
  const loudFirst={...base,sections:[{start:0,end:80,energy:.9,dominant:'low'},{start:80,end:100,energy:.2,dominant:'mid'}]};
  const choice=analyzeImprov('first',loudFirst,null),story=makeImprov(loudFirst,'ocean',choice),peak=story.sections.find(s=>s.act==='peak')!;
  assert(peak.start>=15&&peak.start<80);assert.equal(improvEnvelope(peak.start,100),1);assert.equal(story.sections[0].act,'intro');
});
test('kick pulse requires thirty uninterrupted seconds of contrasting low-band quarter notes',()=>{
  const regular=Array.from({length:160},(_,i)=>i%2?0:255),pulse=steadyKick(regular,120,40);
  assert(pulse&&pulse.end-pulse.start>=30);assert.equal(steadyKick(Array(160).fill(150),120,40),null);assert.equal(steadyKick(regular,120,20),null);assert.equal(steadyKick(regular,null,40),null);
  const interrupted=regular.map((v,i)=>i>=70&&i<=90?0:v);assert.equal(steadyKick(interrupted,120,40),null);
  const story={...base,improvPulse:{start:0,end:100,bpm:120,confidence:1}};
  assert.equal(improvPulseAt({...story,sections:[{...base.sections[0],start:0,end:100,break:true}]},50),0);
});
test('native-time opening/ending stay bounded and manual song visuals never enable idle entry',()=>{
  assert.equal(improvEnvelope(0,100),0);assert.equal(improvEnvelope(50,100),1);assert.equal(improvEnvelope(100,100),0);
  for(let t=0;t<=100;t+=.1){const v=improvEnvelope(t,100);assert(v>=0&&v<=1);}
  assert(canManualVisuals({kind:'track',src:'/audio.mp3',experience:'audio'}));assert(!canManualVisuals({kind:'mix',src:'/mix.mp3'}));assert(!canManualVisuals(undefined));
  assert.equal(canAutoVisuals({experience:'audio',desktop:true,reduced:false,hidden:false,playing:true,focused:false,blocked:false,manualLeft:false}),false);
});
