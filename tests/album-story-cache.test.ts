import test from 'node:test';
import assert from 'node:assert/strict';
import {cachePreparedStory,storyCacheKey} from '../src/components/stage/story-cache.ts';
import type {Storyboard} from '../src/components/stage/storyboard.ts';

const track={id:'shared',href:'/music/vu',src:'/vu.mp3',kind:'track',experience:'audiovisual'};
const story:Storyboard={version:1,title:'Synthetic',artist:'Test',bpm:120,palette:['#112233','#667788'],sections:[{start:0,end:100,energy:.5,dominant:'mid'}],shots:[{at:0,pose:0}],albumArc:{range:[0,1],curve:[[0,0,0,0,.5],[1,1,0,0,.5]],entry:[0,0,0,0,0,'#112233','#667788',.5],exit:[0,0,0,0,0,'#112233','#667788',.5],opening:4,closing:4,rising:false}};
test('prepared stories reach only the matching release, source and storyboard identity',()=>{
  const cache=new Map<string,Storyboard|null>();
  assert.equal(cachePreparedStory(cache,{track,story},false),true);
  const meta={releaseHref:track.href,mediaSource:track.src};
  assert.equal(cache.get(storyCacheKey(track.id,meta,false).key),story);
  for(const changed of [{...meta,releaseHref:'/music/other'},{...meta,mediaSource:'/different.mp3'},{...meta,storyboardUrl:'/different.json'}])assert.equal(cache.has(storyCacheKey(track.id,changed,false).key),false);
});
test('malformed, ordinary-audio and non-album speculative payloads cannot populate the stage cache',()=>{
  const cache=new Map<string,Storyboard|null>();
  assert.equal(cachePreparedStory(cache,{track,story:{sectionRows:[null]}},false),false);
  assert.equal(cachePreparedStory(cache,{track:{...track,experience:'audio'},story},false),false);
  assert.equal(cachePreparedStory(cache,{track,story:{...story,albumArc:undefined}},false),false);
  assert.equal(cache.size,0);
});
