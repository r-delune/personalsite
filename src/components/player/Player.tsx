import {useSections} from './use-sections';
import {adjacentSection} from '../../lib/section-navigation';
import { navigate } from "astro:transitions/client";
import { chapterAt } from "../../lib/tracklist.mjs";
import { useStore } from "@nanostores/preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";
import {
  $player,
  currentTrack,
  getMedia,
  getInitialTrackId,
  seek,
  next,
  activeReleaseQueue,
  playTrack,
} from "../../lib/player";
import Dock from "./Dock";
import OrbitPlayhead from "./OrbitPlayhead";
import AlbumProgress from "./AlbumProgress";
import ParticleTransport from "./ParticleTransport";
import ToastHost from "./ToastHost";
import { toast, dismissToast } from "../../lib/toast";
import { time } from "../../lib/format";
import { setAnimationPaused, stageBridge } from "../../lib/stage-bridge";
import {
  $playMode,
  $hudAwake,
  wakeHud,
  bindPlayMode,
  backToTrackList,
  featuredTrackId,
  playModeToggle,
} from "../../lib/ui-mode";

// ---- icons (1.5 px strokes, drawn on a 24 grid so they sit with Geist)
const Svg = (props: {
  children: JSX.Element | JSX.Element[];
  size?: number;
}) => (
  <svg
    width={props.size ?? 18}
    height={props.size ?? 18}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {props.children}
  </svg>
);
const CollapseIcon = () => (
  <Svg size={16}>
    <path d="M19 10h-5V5M5 14h5v5M14 10l5.5-5.5M10 14l-5.5 5.5" />
  </Svg>
);

/**
 * A progress line drawn by hand, with a real range input over it for
 * keyboard, screen reader and touch use. Hovering previews the time.
 */
export function Progress(props: {
  value: number;
  max: number;
  onPreview: (v: number | null) => void;
  onCommit: (v: number) => void;
  variant?: "capsule" | "hud";
  chapters?: { at: number; artist: string; title: string }[];
}) {
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null);
  const canceled = useRef(false);
  const pct = props.max ? Math.min(100, (props.value / props.max) * 100) : 0;
  const style = { "--p": `${pct}%` } as Record<string, string>;
  return (
    <div
      class={`progress progress-${props.variant ?? "capsule"}`}
      style={style}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        setHover({ x: f * 100, t: f * props.max });
      }}
      onPointerLeave={() => setHover(null)}
    >
      <span class="progress-track">
        <span class="progress-fill" />
        {props.chapters?.map((ch) => (
          <i
            class="chapter-tick"
            style={{ left: `${(100 * ch.at) / props.max}%` }}
          />
        ))}
        {hover && (
          <span class="progress-ghost" style={{ width: `${hover.x}%` }} />
        )}
      </span>
      <span class="progress-thumb" />
      {hover && (
        <span class="progress-tip" style={{ left: `${hover.x}%` }}>
          {time(hover.t)}
          {(() => {
            const ch = chapterAt(props.chapters || [], hover.t);
            return ch ? ` · ${ch.artist} — ${ch.title}` : "";
          })()}
        </span>
      )}
      <input
        aria-label="Playback position"
        aria-valuetext={`${time(props.value)} of ${time(props.max)}`}
        type="range"
        min="0"
        max={props.max || 0}
        step="1"
        value={props.value}
        disabled={!props.max}
        onPointerDown={() => { canceled.current = false; }}
        onKeyDown={() => { canceled.current = false; }}
        onInput={(e) => props.onPreview(Number(e.currentTarget.value))}
        onPointerCancel={() => { canceled.current = true; setHover(null); props.onPreview(null); }}
        onChange={(e) => {
          if (!canceled.current) props.onCommit(Number(e.currentTarget.value));
          setHover(null);
          props.onPreview(null);
        }}
      />
    </div>
  );
}

export default function Player({ home: initialHome = false }: { home?: boolean }) {
  const state = useStore($player);
  const [home, setHome] = useState(initialHome);
  useEffect(() => {
    const sync = () => setHome(location.pathname === "/");
    sync();
    document.addEventListener("astro:page-load", sync);
    return () => document.removeEventListener("astro:page-load", sync);
  }, []);
  useEffect(()=>{
    const measure=()=>{const column=document.querySelector<HTMLElement>('main .page-column'),rail=document.querySelector<HTMLElement>('.rail'),left=Math.max(24,rail?.getBoundingClientRect().left??32),columnLeft=column?.getBoundingClientRect().left??innerWidth*.24,edge=columnLeft>left+100?columnLeft:innerWidth*.24;document.documentElement.style.setProperty('--rail-block-height',`${rail?.getBoundingClientRect().height??390}px`);document.documentElement.style.setProperty('--dock-block-height',`${document.querySelector('.player-dock')?.getBoundingClientRect().height??92}px`);document.documentElement.style.setProperty('--dock-column-left',`${left}px`);document.documentElement.style.setProperty('--dock-column-width',`${Math.max(104,Math.min(360,edge-left-24))}px`);};
    const sync=()=>requestAnimationFrame(measure);sync();addEventListener('resize',sync);document.addEventListener('astro:page-load',sync);return()=>{removeEventListener('resize',sync);document.removeEventListener('astro:page-load',sync);};
  },[state.id]);
  const playMode = useStore($playMode);
  const hudAwake = useStore($hudAwake);
  const track = currentTrack();
  const queue = activeReleaseQueue();
  const albumIndex = queue.findIndex(item => item.id === track?.id);
  const albumStory = track?.experience === "audiovisual" && albumIndex >= 0;
  const following = queue[albumIndex + 1];
  const sectionData=useSections(track);
  // "New visuals" reroll button removed (Brian, 30 Nov): visuals change with the music, not on demand.
  const [sectionAnnouncement,setSectionAnnouncement]=useState('');
  useEffect(()=>{
    if(!playMode||!sectionData.privateVu)return;
    const jump=(direction:-1|1)=>{const target=adjacentSection(sectionData.starts,$player.get().time,direction);if(target){seek(target.at);setSectionAnnouncement(`Section ${target.index+1} of ${target.count}`);}};
    const key=(event:KeyboardEvent)=>{if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||(event.target as Element)?.closest('input,textarea,select,[contenteditable=true]'))return;if(event.key==='['||event.key===']'){event.preventDefault();jump(event.key==='['?-1:1);}};
    let tap={at:0,x:0,y:0,side:0};const touch=(event:PointerEvent)=>{if(event.pointerType!=='touch'||(event.target as Element)?.closest('button,a,input,textarea,select'))return;const side=event.clientX<innerWidth/3?-1:event.clientX>innerWidth*2/3?1:0,now=performance.now();if(side&&side===tap.side&&now-tap.at<320&&Math.abs(event.clientX-tap.x)<40&&Math.abs(event.clientY-tap.y)<40){event.preventDefault();jump(side as -1|1);tap.at=0;}else tap={at:now,x:event.clientX,y:event.clientY,side};};
    document.addEventListener('keydown',key);document.addEventListener('pointerup',touch,{passive:false});return()=>{document.removeEventListener('keydown',key);document.removeEventListener('pointerup',touch);};
  },[playMode,sectionData.privateVu,sectionData.starts,track?.id]);
  const chapter =
    track?.kind === "mix" ? chapterAt(track.tracklist || [], state.time) : null;

  const [preview, setPreview] = useState<number | null>(null);
  // The background stays still while the visitor's "pause animation"
  // preference is on. Say so while something plays, so a still scene never
  // reads as broken. Not shown for OS reduced motion (expected stillness).
  const [visualsPaused, setVisualsPaused] = useState(false);

  useEffect(() => {
    bindPlayMode();
    const sync = () => {
      const s = stageBridge.getSnapshot();
      setVisualsPaused(s.userPausedAnimation && !s.reducedMotion);
    };
    sync();
    return stageBridge.subscribe("motionprefs", sync);
  }, []);
  useEffect(() => setPreview(null), [state.id]);
  useEffect(() => {
    if (!state.pending) {
      dismissToast("slow-load");
      return;
    }
    const timer = window.setTimeout(
      () => toast(`Loading ${track?.title || "audio"}…`, { id: "slow-load" }),
      state.phase === "buffering" ? 3000 : 4000,
    );
    return () => clearTimeout(timer);
  }, [state.pending, state.id, state.phase]);
  useEffect(() => {
    if (state.playing && visualsPaused)
      toast("Background motion paused", {
        id: "animation-paused",
        action: { label: "Resume", run: () => setAnimationPaused(false) },
      });
    else dismissToast("animation-paused");
  }, [state.playing, visualsPaused]);
  useEffect(() => {
    if (!state.id) return;
    try {
      if (matchMedia("(hover: hover) and (pointer: fine)").matches && !localStorage.getItem("player-keyboard-hint")) {
        toast(playMode ? "Space: play/pause · ←/→: tracks · Esc: back to list" : "Space: play/pause · ←/→: seek · M: mute", {
          id: "keyboard-hint",
        });
        localStorage.setItem("player-keyboard-hint", "true");
      }
    } catch {}
  }, [state.id]);
  useEffect(() => {
    if (state.phase === "ended")
      toast(`${track?.title || "Playback"} finished`, {
        id: "playback-ended",
        action: {
          label: track?.kind === "mix" ? "More mixes" : "More music",
          run: () => {
            void navigate(track?.kind === "mix" ? "/mixes" : "/music");
          },
        },
      });
  }, [state.phase]);
  const duration = state.duration || track?.duration || 0;
  const build = track?.builds?.find(section => state.time >= section.start && state.time < section.end);
  const shown = preview ?? state.time;
  const [initialId,setInitialId]=useState<string|undefined>(undefined);
  useEffect(()=>setInitialId(getInitialTrackId()),[]);
  const idleFeatured = !track ? getMedia(initialId ?? featuredTrackId() ?? "") : undefined;

  const hud = (
    <div
      id="focus-mode"
      class={`play-hud ${playMode ? "is-on" : ""} ${hudAwake ? "is-awake" : ""}`}
      role="region"
      aria-label="Focus mode"
      aria-hidden={!playMode}
      tabIndex={-1}
      inert={!playMode}
    >
      {track && playMode && (
        albumStory ? <AlbumProgress queue={queue} id={track.id} value={state.time} max={duration} onWake={wakeHud} onSeek={seek} onActivate={(id,position,href)=>void playTrack(id,position,href)} />
        : <OrbitPlayhead onWake={wakeHud} id={track.id} storyboardUrl={track.storyboardUrl} value={shown} max={duration} onPreview={setPreview} onCommit={seek} />
      )}
      <p class="focus-track-announcement sr-only" aria-live="polite">
        {track?.title ?? idleFeatured?.title ?? "rdeluna"}{sectionAnnouncement?` · ${sectionAnnouncement}`:""}
        {albumStory ? ` · ${track?.album} · ${albumIndex+1} of ${queue.length}${following ? ` · Next: ${following.title}` : " · End of album"}` : chapter ? ` · ${chapter.artist} — ${chapter.title}` : track ? ` · ${track.artist}` : ""}
      </p>
      <div class="mobile-focus-caption visual-track-caption" aria-hidden="true">
        <span>{track?.title ?? idleFeatured?.title ?? "rdeluna"}</span>
        <span>{albumStory ? `${track?.album} · ${albumIndex+1} of ${queue.length}` : chapter ? `${chapter.artist} — ${chapter.title}` : track?.artist ?? idleFeatured?.artist}</span>
        {albumStory && hudAwake && <span class="album-next">{following ? `Next: ${following.title}` : "End of album"}</span>}
        {!albumStory&&!chapter&&<span class="visual-release-details">{[track?.album??idleFeatured?.album,track?.year??idleFeatured?.year].filter(Boolean).join(" · ")}</span>}
      </div>
      {build && <div class="visual-build-caption"><span>{build.label}</span><progress aria-label="Section build progress" max={1} value={(state.time-build.start)/(build.end-build.start)} /></div>}
      <ParticleTransport active={playMode} awake={hudAwake} playing={state.playing} tracks={track?.kind === "track"}
        toggle={playModeToggle} previous={() => next(-1)} next={() => next(1)} />
      <button
        class="play-hud-exit micro"
        onClick={backToTrackList}
        aria-label="Back to track list"
      >
        <CollapseIcon /> <span>Back to list</span>
      </button>

    </div>
  );

  const dockItem = track ?? (home ? idleFeatured : undefined);
  return <>
    {hud}
    <ToastHost />
    {dockItem && <Dock item={dockItem} active={!!track} state={state} inert={playMode} />}
  </>;
}
