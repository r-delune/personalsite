import type {StageItemMeta} from '../../lib/stage-bridge.ts';
import {nextStoryURL,type PreloadTrack} from '../../lib/album-story-preload.ts';
import {unpackPrivateStory} from './orchestration.ts';
import {validStoryboard,type Storyboard} from './storyboard.ts';

/** A cache identity carries the actual release/source, never only the shared track ID. */
export function storyCacheKey(id:string,meta:Pick<StageItemMeta,'releaseHref'|'mediaSource'|'storyboardUrl'>|null,dev:boolean){
  const url=nextStoryURL({id,href:meta?.releaseHref??'',src:meta?.mediaSource??'',kind:'track',storyboardUrl:meta?.storyboardUrl??undefined},dev);
  return {url,key:JSON.stringify([id,meta?.releaseHref??'',meta?.mediaSource??'',url])};
}
/** Speculative JSON never advances the transport or visual handover. */
export function cachePreparedStory(cache:Map<string,Storyboard|null>,value:{track:PreloadTrack;story:unknown},dev:boolean){
  if(value.track.kind!=='track'||value.track.experience!=='audiovisual')return false;
  let story:unknown;
  try{story=unpackPrivateStory(value.story);}catch{return false;}
  if(!validStoryboard(story)||!story.albumArc)return false;
  const identity=storyCacheKey(value.track.id,{releaseHref:value.track.href,mediaSource:value.track.src,storyboardUrl:value.track.storyboardUrl},dev);
  cache.set(identity.key,story);return true;
}
