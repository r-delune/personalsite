/** A cache-warming boundary, not a gapless audio scheduler. */
export type PreloadTrack = {id:string;href:string;src:string;storyboardUrl?:string;experience?:string;kind:string};
export type PreloadPolicy = {online:boolean;hidden:boolean;saveData?:boolean;effectiveType?:string};
export function nextStoryURL(track: PreloadTrack, dev: boolean) {
  return track.storyboardUrl || (dev && track.id.startsWith('local:')
    ? `/__local-tracks/data/${track.id.slice(6)}/storyboard.json`
    : `/data/storyboards/${track.id.replace(/[^a-zA-Z0-9_-]/g, '-')}.json`);
}
export function preloadAllowed(policy: PreloadPolicy) {
  return policy.online && !policy.hidden && !policy.saveData && !['slow-2g','2g'].includes(policy.effectiveType || '');
}
export function albumPreloadTarget<T extends PreloadTrack>(queue:T[], current:T|undefined, time:number, duration:number, playing:boolean, policy:PreloadPolicy) {
  if (!current || current.kind !== 'track' || current.experience !== 'audiovisual' || !playing || !preloadAllowed(policy) || !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(time) || time / duration < .8 || time >= duration) return undefined;
  const index = queue.findIndex(track => track.id === current.id && track.href === current.href);
  const target = index >= 0 ? queue[index + 1] : undefined;
  return target?.src && target.href === current.href && target.experience === 'audiovisual' ? target : undefined;
}
export type PreparedAlbumStory = {track:PreloadTrack;story:unknown;context:string};
export function createAlbumPreloader(prepare:(track:PreloadTrack, signal:AbortSignal)=>{cancel:()=>void;story:Promise<unknown>}, onPrepared?:(value:PreparedAlbumStory)=>void) {
  let key = '', generation = 0, abort:AbortController|undefined, cancel:(()=>void)|undefined;
  let prepared: PreparedAlbumStory|undefined;
  const clear = () => { generation++; abort?.abort(); cancel?.(); abort=undefined;cancel=undefined;key='';prepared=undefined; };
  return {
    update(track:PreloadTrack|undefined, context:string) {
      const nextKey = track ? JSON.stringify([context,track.href,track.id,track.src,track.storyboardUrl]) : '';
      if (nextKey === key) return;
      clear();
      if (!track) return;
      key=nextKey;abort=new AbortController();const token=generation;
      try {
        const task=prepare(track,abort.signal);cancel=task.cancel;
        void task.story.then(story=>{
          if(token!==generation || abort?.signal.aborted || story == null)return;
          prepared={track,story,context};onPrepared?.(prepared);
        }).catch(()=>{});
      } catch { clear(); } // Speculative work must never fail active playback.
    },
    clear,
    prepared: () => prepared,
  };
}
