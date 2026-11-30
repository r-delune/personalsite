import test from 'node:test';
import assert from 'node:assert/strict';
import { inscriptionCues, inscriptionLines, inscriptionPlacement, sampleInscriptionTargets, InscriptionSession } from '../src/components/stage/inscriptions.ts';
import { validStoryboard, type Storyboard } from '../src/components/stage/storyboard.ts';
const story:Storyboard={version:1,title:'Ehten',artist:'Roam',bpm:120,palette:['#667788','#998877'],sections:[{start:0,end:180,energy:.5,dominant:'mid'}],shots:[{at:0,pose:0}],peakAt:120,chapterStarts:[0,60],inscription:'Here now'};
test('only confirmed chapter names become inscription cues; peaks require authored text',()=>{
 const item={id:'mix',kind:'mix' as const,title:'Mix',artist:'Roam',tracklist:[{at:0,artist:'One',title:'Title'},{at:60,artist:'Two',title:'Tune'},{at:90,artist:'Three',title:'Proposal',suggested:true}]};
 assert.deepEqual(inscriptionCues(story,item).map(c=>[c.at,c.text]),[[0,'One – Title'],[60,'Two – Tune'],[120,'Here now']]);
 assert.deepEqual(inscriptionCues({...story,inscription:undefined},{...item,tracklist:undefined}).map(c=>[c.at,c.text,c.kind]),[[2,'Mix','title']]);
 assert.equal(inscriptionCues(story,{...item,kind:'track'})[0].at,2);
 assert.equal(validStoryboard({...story,inscription:'x'.repeat(25)}),false);
});
test('legible line rules split on words and preserve a caption fallback',()=>{
 assert.deepEqual(inscriptionLines('Ehten'),['Ehten']);
 assert.equal(inscriptionLines('x'.repeat(29)),null);
 assert.deepEqual(inscriptionLines('a'.repeat(28)+'\n'+'b'.repeat(28)),['a'.repeat(28),'b'.repeat(28)]);
 assert.equal(inscriptionLines('first\nsecond\nthird'),null);
 assert.ok(inscriptionLines('A long title that needs two lines in the sky')?.every(s=>s.length<=28));
});
test('placement never intersects exclusions or the conservative moon rectangle',()=>{
 const view={x:16,y:40,width:1408,height:720},obstacles=[{x:600,y:100,width:500,height:600},{x:0,y:0,width:1440,height:80}];
 const r=inscriptionPlacement(view,obstacles,180,50);assert.ok(r);assert.ok(r.x+r.width<=600);assert.ok(r.y>=80);
 const clipped=inscriptionPlacement(view,[{x:-1000,y:-1000,width:20,height:20}],180,50)!;assert.ok(clipped.x>=view.x&&clipped.y>=view.y&&clipped.x+clipped.width<=view.x+view.width&&clipped.y+clipped.height<=view.y+view.height);
 assert.equal(inscriptionPlacement({x:0,y:0,width:375,height:700},[{x:0,y:0,width:375,height:700}],100,20),null);
});
test('target samples are deterministic, inside the glyph mask, edge weighted',()=>{
 const w=16,h=16,mask=new Uint8ClampedArray(w*h*4);for(let y=4;y<12;y++)for(let x=3;x<13;x++)mask[(y*w+x)*4+3]=255;
 const a=sampleInscriptionTargets(mask,w,h,100,44)!;assert.deepEqual(a,sampleInscriptionTargets(mask,w,h,100,44));
 assert.notDeepEqual(a,sampleInscriptionTargets(mask,w,h,100,45));
 for(let i=0;i<100;i++){assert.ok(a[i*4]>3/16&&a[i*4]<13/16);assert.ok(a[i*4+1]>4/16&&a[i*4+1]<12/16);}
 assert.equal(sampleInscriptionTargets(new Uint8ClampedArray(64),4,4,10,1),null);
});
test('session titles never repeat on resume, seek, shuffle-back or controller replacement',()=>{
 const titles=new Set<string>(),cues=[{at:2,text:'Ehten',hold:3,kind:'title' as const}];
 const s=new InscriptionSession('track',cues,titles);
 assert.equal(s.next(0,true),null);assert.equal(s.next(1,true),null);assert.equal(s.next(2,false),null);assert.equal(s.next(2,true)?.text,'Ehten');
 assert.equal(s.next(2.2,true),null);s.seek(0);assert.equal(s.next(1,true),null);assert.equal(s.next(2,true),null);
 const again=new InscriptionSession('track',cues,titles);again.next(1,true);assert.equal(again.next(2,true),null);
 const sought=new InscriptionSession('other',cues,titles);sought.seek(1);assert.equal(sought.next(2,true),null);
});
test('presenting a title explicitly consumes its automatic cue without suppressing later chapter cues',()=>{
 const titles=new Set<string>(),cues=[{at:2,text:'Title',hold:3,kind:'title' as const},{at:30,text:'Chapter',hold:3,kind:'chapter' as const}];
 const session=new InscriptionSession('explicit-title',cues,titles);
 session.consumeTitle();assert.equal(session.titleAllowed,false);
 session.next(1,true);assert.equal(session.next(2,true),null);
 for(let t=3;t<30;t++)session.next(t,true);
 assert.equal(session.next(30,true)?.text,'Chapter');
 const replacement=new InscriptionSession('explicit-title',cues,titles);
 replacement.next(1,true);assert.equal(replacement.next(2,true),null);
});

test('track title inscription contains only the title, including AV release metadata',()=>{
 const cues=inscriptionCues(story,{id:'track',kind:'track',title:'Outhere',artist:'santaram',album:'Vũ',year:'2025'});
 assert.equal(cues.find(c=>c.kind==='title')?.text,'Outhere');
});
