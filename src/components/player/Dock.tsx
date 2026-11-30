import {useSections} from './use-sections';
import {snapToSection} from '../../lib/section-navigation';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { MediaItem } from '../../lib/player';
import { useStore } from '@nanostores/preact';
import { $shuffle, next, playTrack, seek, toggle, shuffleAll } from '../../lib/player';
import { chapterAt } from '../../lib/tracklist.mjs';
import { playerDisclosure } from '../../lib/player-disclosure';
import { time } from '../../lib/format';

/** Typography first; the audio engine continues to own every transport action. */
export default function Dock({ item, active, state, inert }: {
  item: MediaItem; active: boolean; inert: boolean;
  state: { playing: boolean; pending: boolean; error: string; time: number; duration: number; phase: string };
}) {
  const {starts}=useSections(item);
  const [hoverTime,setHoverTime]=useState<number|null>(null);
  const root = useRef<HTMLDivElement>(null);
  const shuffle = useStore($shuffle);
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const disclosure = useRef<ReturnType<typeof playerDisclosure> | null>(null);
  if (!disclosure.current) disclosure.current = playerDisclosure(setExpanded);
  const controls = disclosure.current;
  useEffect(() => {
    const dismiss=(event:PointerEvent)=>{
      if(event.isPrimary&&event.button===0&&root.current&&!event.composedPath().includes(root.current))controls.dismiss();
    };
    document.addEventListener('pointerdown',dismiss,true);
    return ()=>{document.removeEventListener('pointerdown',dismiss,true);controls.dispose();};
  }, [controls]);
  useEffect(() => setPreview(null), [item.id]);
  // One mounted title: finish the outgoing fade before swapping its text.
  const chapter = item.kind === 'mix' && active ? chapterAt(item.tracklist || [], state.time) : null;
  const title = chapter ? `${chapter.artist} – ${chapter.title}` : item.title;
  // Artist and year sit in the controls; the particle title writes only the name.
  const secondary = chapter ? item.title : [item.artist, item.kind === 'track' ? item.year : ''].filter(Boolean).join(' · ');
  const [displayed,setDisplayed]=useState({title,secondary});
  const [captionPhase,setCaptionPhase]=useState('');
  const latest=useRef({title,secondary});latest.current={title,secondary};
  const swapTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{
    if(displayed.title===title&&displayed.secondary===secondary||swapTimer.current!==null)return;
    setCaptionPhase('dock-outgoing');
    swapTimer.current=setTimeout(()=>{
      setDisplayed(latest.current);setCaptionPhase('dock-incoming');swapTimer.current=null;
    },250);
  },[title,secondary,displayed]);
  useEffect(()=>()=>{if(swapTimer.current!==null)clearTimeout(swapTimer.current);},[]);
  const duration = active ? state.duration || item.duration : item.duration;
  const shown = preview ?? (active ? state.time : 0);
  const transport = () => active ? toggle() : void playTrack(item.id);
  const move = (direction: number) => {
    if (item.kind !== 'mix') { next(direction); return; }
    const chapters = item.tracklist || [];
    const index = chapters.findIndex(ch => ch.at === chapter?.at);
    const target = chapters[index + direction];
    if (target) seek(target.at);
  };
  const hasChapters = item.kind === 'mix' && !!item.tracklist?.length;
  const chapterIndex = item.tracklist?.findIndex(ch => ch.at === chapter?.at) ?? -1;
  return <div ref={root} class={`player player-dock ${state.pending && active ? 'is-pending' : ''}`}
    style={{ '--dock-progress': `${duration ? Math.min(100, shown / duration * 100) : 0}%` }}
    role="region" aria-label="Audio player" data-stage-exclude data-expanded={expanded} data-phase={active ? state.phase : 'idle'} inert={inert}
    onPointerEnter={e => { if (e.pointerType === 'mouse') { controls.hover(true); } }}
    onPointerLeave={() => { controls.hover(false); }}
    onFocusIn={e => controls.focus(true, !(e.target as HTMLElement).closest(".dock-toggle") && (e.target as HTMLElement).matches(':focus-visible'))} onFocusOut={e => { if (!root.current?.contains(e.relatedTarget as Node)) controls.focus(false); }}
    onKeyDown={e => { if (e.key === 'Escape') { root.current?.querySelector<HTMLButtonElement>('.dock-play')?.focus(); controls.close(); } }}>
    <div class="dock-line">
      <button class="dock-play" onClick={transport} aria-label={`${active && state.pending ? 'Cancel playback of' : active && state.playing ? 'Pause' : 'Play'} ${item.title} by ${item.artist}`}>
        <svg class="dock-glyph" width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">{active && state.playing ? <path d="M2 1h3v10H2zm5 0h3v10H7z"/> : <path d="M2 1v10l9-5z"/>}</svg>
        <span class="dock-title" aria-live="polite" aria-atomic="true">
          <span key={displayed.title+displayed.secondary} class={captionPhase} data-dock-caption onAnimationEnd={()=>{if(captionPhase==='dock-incoming')setCaptionPhase('');}}>{displayed.title}</span>
          <span class="dock-mobile-secondary" aria-hidden="true">{active && state.error ? "Couldn't load · tap to retry" : active && state.pending ? 'Loading audio…' : displayed.secondary}</span>
        </span>
      </button>
      <span class="dock-context" aria-live="polite" aria-atomic="true">{active && state.error ? <button class="dock-secondary dock-retry" onClick={toggle}>couldn't load · retry</button> :
        <span class="dock-secondary"><span aria-hidden="true">· </span><span class={captionPhase}>{displayed.secondary}</span></span>}</span>
      {active && <span class="dock-elapsed">{time(shown)}</span>}
      {active && <button class="dock-shuffle dock-visuals" onClick={() => void import('../../lib/ui-mode').then(m => m.enterPlayMode())}
        aria-label="Show the visuals full screen" title="Visuals · F">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
        <span class="dock-visuals-label">Visuals</span>
      </button>}
      {item.kind === 'track' && <button class="dock-shuffle" aria-pressed={shuffle.on} onClick={shuffleAll}
        aria-label="Shuffle: play another song" title="Play another song · S">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3.5-2 5-5m2-2c1.5-3 3-5 5-5h3m-4-4 4 4-4 4" /></svg>
      </button>}
      <button class="dock-toggle" aria-label={expanded ? 'Collapse player' : 'Expand player'} aria-expanded={expanded} aria-controls={active ? 'dock-details dock-scrub' : 'dock-details'}
        onClick={() => { controls.toggle(); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d={expanded ? 'm6 9 6 6 6-6' : 'm6 15 6-6 6 6'}/></svg></button>
    </div>
    <div id="dock-details" class="dock-details" inert={!expanded} aria-hidden={!expanded}>
      <div class="dock-actions">
        {active && (item.kind === 'track' || hasChapters) && <>
          <button onClick={() => move(-1)} disabled={hasChapters && chapterIndex <= 0} aria-label={hasChapters ? 'Previous chapter' : 'Previous track'}>‹</button>
          <button onClick={() => move(1)} disabled={hasChapters && chapterIndex >= (item.tracklist?.length ?? 0) - 1} aria-label={hasChapters ? 'Next chapter' : 'Next track'}>›</button>
        </>}
        <span class="dock-times">{time(shown)} / {time(duration)}</span>
        <a href={item.href} aria-label={item.kind === 'mix' ? 'View mix' : 'View release'}>{item.kind === 'mix' ? 'Mix' : 'Release'} ↗</a>
      </div>

    </div>
      {active && <div id="dock-scrub" class="dock-scrub">
        <div class="dock-hairline" aria-hidden="true"><span style={{ transform: `scaleX(${duration ? Math.min(1, shown / duration) : 0})` }}/></div>
        {starts.map(at=><i class="dock-section-tick" style={{left:`${duration?100*at/duration:0}%`}} title={time(at)} aria-hidden="true"/>)}
        {hoverTime!==null&&<span class="dock-section-time" aria-hidden="true">{time(hoverTime)}</span>}
        <input type="range" aria-label="Playback position" aria-valuetext={`${time(shown)} of ${time(duration)}`} min="0" max={duration} step="1" value={shown} disabled={!duration}
          onPointerDown={e => { controls.scrub(true); e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setHoverTime(snapToSection(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*duration,duration,starts));}}
          onPointerLeave={()=>setHoverTime(null)}
          onInput={e => setPreview(Number(e.currentTarget.value))}
          onChange={e => { seek(snapToSection(Number(e.currentTarget.value),duration,starts)); setPreview(null); }}
          onPointerUp={() => { controls.scrub(false); }}
          onPointerCancel={() => { setPreview(null); controls.scrub(false); }}/>
      </div>}
  </div>;
}
