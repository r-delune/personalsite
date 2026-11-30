import {albumSegments, type StoryTrack} from '../../lib/album-story';
import {time} from '../../lib/format';
import {useState} from 'preact/hooks';

/** Separate hit areas: buttons choose a track; the native slider seeks it. */
export default function AlbumProgress(props:{queue:StoryTrack[];id:string;value:number;max:number;onActivate:(id:string,position:number,href:string)=>void;onSeek:(time:number)=>void;onWake:()=>void}) {
  const [hoverTitle,setHoverTitle]=useState<string|null>(null);
  const [focusTitle,setFocusTitle]=useState<string|null>(null);
  const tip=hoverTitle ?? focusTitle;
  return <div class="album-progress" data-stage-exclude onFocusIn={props.onWake} onPointerEnter={props.onWake}>
    <div class="album-segments" role="group" aria-label="Album tracks">
      {albumSegments(props.queue,props.id,props.value,props.max).map(segment=><button
        key={`${segment.track.href}|${segment.track.id}`} type="button" class="album-segment" data-state={segment.state}
        aria-current={segment.state==='current'?'step':undefined}
        aria-label={`Play ${segment.index+1} of ${props.queue.length}: ${segment.track.title} from beginning`}
        title={segment.track.title}
        onPointerEnter={()=>setHoverTitle(segment.track.title)} onPointerLeave={()=>setHoverTitle(null)}
        onFocus={()=>{setFocusTitle(segment.track.title);setHoverTitle(null);}} onBlur={()=>setFocusTitle(null)}
        onClick={()=>props.onActivate(segment.target.id,segment.target.position,segment.target.href)}>
        <span class="album-segment-line"><span style={{width:`${segment.fraction*100}%`}} /></span>
      </button>)}
    </div>
    <span class="album-segment-tip" aria-hidden="true">{tip || '\u00a0'}</span>
    <label class="album-track-seek"><span class="sr-only">Seek in current track</span>
      <input type="range" min="0" max={props.max||0} step="1" value={props.value} disabled={!props.max}
        aria-valuetext={`${time(props.value)} of ${time(props.max)}`}
        onInput={event=>props.onSeek(Number(event.currentTarget.value))} />
    </label>
    <span class="album-track-time">{time(props.value)} / {time(props.max)}</span>
  </div>;
}
