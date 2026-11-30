import test from 'node:test';
import assert from 'node:assert/strict';
import {albumQueue,albumVersions} from '../src/lib/album-playback.ts';
import {albumSegments,albumFocusKey} from '../src/lib/album-story.ts';
import {albumPreloadTarget,createAlbumPreloader,nextStoryURL} from '../src/lib/album-story-preload.ts';
const release={title:'Vũ',href:'/music/vu',artist:'Artist',artwork:'/vu.webp',trackIds:['opener','shared','closing'],experience:'audiovisual' as const};
const other={...release,title:'Other',href:'/music/other',artwork:'/other.webp',trackIds:['shared'],experience:'audio' as const};
const tracks=['shared','closing','opener'].map(id=>({...other,experience:other.experience as 'audio'|'audiovisual',id,title:`Title ${id}`,duration:100,src:`/${id}.mp3`,kind:'track',albums:id==='shared'?[other,release]:[release]}));
const media=new Map(tracks.map(track=>[track.id,track]));
const versions=albumVersions(tracks);
const current=versions.get('shared|/music/vu')!;
const queue=albumQueue(current,media,versions);
const policy={online:true,hidden:false};
test('selected release supplies ordered queue identity, metadata and segment activation targets',()=>{
 assert.deepEqual(queue.map(t=>t.id),release.trackIds);
 assert.equal(queue[1],current);
 assert.ok(queue.every(t=>t.href===release.href && t.artwork===release.artwork && t.experience==='audiovisual'));
 assert.equal(albumQueue(versions.get('shared|/music/other')!,media,versions).length,1);
 const segments=albumSegments(queue,current.id,25,100);
 assert.deepEqual(segments.map(s=>s.state),['played','current','upcoming']);
 assert.deepEqual(segments.map(s=>s.fraction),[1,.25,0]);
 assert.deepEqual(segments.map(s=>s.target),release.trackIds.map(id=>({id,position:0,href:release.href})));
 assert.deepEqual(segments.map(s=>s.track.title),queue.map(t=>t.title));
 assert.equal(albumSegments(queue,current.id,900,100)[1].fraction,1);
 assert.equal(albumSegments(queue,current.id,25,0)[1].fraction,0);
 assert.ok(albumSegments(queue,'missing',0,100).every(s=>s.state==='upcoming'));
});
test('focus routing owns track arrows and Space but leaves native controls, typing and modifiers alone',()=>{
 for(const [key,action] of [['ArrowLeft','previous'],['ArrowRight','next'],[' ','toggle']]) {
  assert.equal(albumFocusKey({key},false),action);
  assert.equal(albumFocusKey({key},true),null);
  for(const flag of ['repeat','defaultPrevented','ctrlKey','metaKey','altKey','shiftKey'])assert.equal(albumFocusKey({key,[flag]:true},false),null);
 }
 assert.equal(albumFocusKey({key:'Escape'},false),null);
 assert.equal(albumFocusKey({key:'s'},false),null);
});
test('preload threshold requires active AV playback, valid time, a next track and media policy',()=>{
 const target=(time=80,duration=100,playing=true,p=policy,item=current,q=queue)=>albumPreloadTarget(q,item,time,duration,playing,p);
 assert.equal(target(79.99),undefined);assert.equal(target(),queue[2]);
 for(const time of [-1,100,101,NaN])assert.equal(target(time),undefined);
 for(const duration of [0,-1,Infinity,NaN])assert.equal(target(80,duration),undefined);
 assert.equal(target(80,100,false),undefined);
 for(const p of [{...policy,online:false},{...policy,hidden:true},{...policy,saveData:true},{...policy,effectiveType:'2g'},{...policy,effectiveType:'slow-2g'}])assert.equal(target(80,100,true,p),undefined);
 assert.equal(target(80,100,true,policy,{...current,kind:'mix'}),undefined);
 assert.equal(target(80,100,true,policy,{...current,experience:'audio' as any}),undefined);
 assert.equal(target(80,100,true,policy,queue[2]),undefined);
 assert.equal(target(80,100,true,policy,current,[current,{...queue[2],href:'/other'}]),undefined);
 assert.equal(nextStoryURL({...current,storyboardUrl:'/selected-release.json'},true),'/selected-release.json');
 assert.equal(nextStoryURL({...current,id:'local:example'},true),'/__local-tracks/data/example/storyboard.json');
 assert.equal(nextStoryURL({...current,id:'track:one'},false),'/data/storyboards/track-one.json');
});
test('preload cancellation discards stale completions and restarts only for a new generation or target',async()=>{
 const tasks:{signal:AbortSignal;cancelled:number;resolve:(story:unknown)=>void}[]=[];
 const ready:unknown[]=[];
 const loader=createAlbumPreloader((_track,signal)=>{
  let resolve!:(story:unknown)=>void;const story=new Promise(r=>resolve=r);
  const task={signal,cancelled:0,resolve};tasks.push(task);
  return {story,cancel:()=>task.cancelled++};
 },value=>ready.push(value));
 loader.update(queue[2],'generation-1');loader.update(queue[2],'generation-1');assert.equal(tasks.length,1);
 loader.update(undefined,'generation-1');assert.equal(tasks[0].signal.aborted,true);assert.equal(tasks[0].cancelled,1);
 tasks[0].resolve({stale:true});await Promise.resolve();assert.equal(loader.prepared(),undefined);assert.equal(ready.length,0);
 loader.update(queue[2],'generation-2');tasks[1].resolve({sections:[]});await Promise.resolve();assert.equal(loader.prepared()?.track,queue[2]);assert.equal(ready.length,1);assert.equal(loader.prepared()?.context,'generation-2');
 loader.update(queue[2],'different-release');assert.equal(tasks[1].cancelled,1);assert.equal(loader.prepared(),undefined);
 loader.clear();tasks[2].resolve({late:true});await Promise.resolve();assert.equal(loader.prepared(),undefined);
});
test('speculative failures are contained and can be cancelled',async()=>{
 const loader=createAlbumPreloader(()=>({story:Promise.reject(new Error('offline')),cancel:()=>{}}));
 loader.update(queue[2],'1');await new Promise(r=>setImmediate(r));assert.equal(loader.prepared(),undefined);loader.clear();
 const broken=createAlbumPreloader(()=>{throw new Error('resource unavailable');});assert.doesNotThrow(()=>broken.update(queue[2],'1'));
});
