import { navigate } from "astro:transitions/client";
import { chapterAt } from "../../lib/tracklist.mjs";
import { useStore } from "@nanostores/preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";
import {
  $player,
  currentTrack,
  playingElement,
  getMedia,
  playTrack,
  toggle,
  seek,
  next,
  volume,
  mute,
} from "../../lib/player";
import Artwork from "./Artwork";
import ToastHost from "./ToastHost";
import { toast, dismissToast } from "../../lib/toast";
import { time } from "../../lib/format";
import { setAnimationPaused, stageBridge } from "../../lib/stage-bridge";
import {
  $playMode,
  $hudAwake,
  bindPlayMode,
  exitPlayMode,
  featuredTrackId,
  playModeToggle,
  togglePlayMode,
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
const PlayIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />
  </Svg>
);
const PauseIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <rect
      x="7"
      y="5.5"
      width="3.2"
      height="13"
      rx="1"
      fill="currentColor"
      stroke="none"
    />
    <rect
      x="13.8"
      y="5.5"
      width="3.2"
      height="13"
      rx="1"
      fill="currentColor"
      stroke="none"
    />
  </Svg>
);
const PrevIcon = () => (
  <Svg size={16}>
    <path d="M17 6.5v11L9.5 12z" fill="currentColor" stroke="none" />
    <path d="M7 6.5v11" stroke-width="1.8" />
  </Svg>
);
const NextIcon = () => (
  <Svg size={16}>
    <path d="M7 6.5v11l7.5-5.5z" fill="currentColor" stroke="none" />
    <path d="M17 6.5v11" stroke-width="1.8" />
  </Svg>
);
const VolumeIcon = ({ level, muted }: { level: number; muted: boolean }) => (
  <Svg size={17}>
    <path d="M4.5 9.5h3l4.5-3.8v12.6l-4.5-3.8h-3z" />
    {muted || level === 0 ? (
      <path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5" />
    ) : (
      <>
        <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
        {level > 0.5 ? <path d="M18 7a7.2 7.2 0 0 1 0 10" /> : <></>}
      </>
    )}
  </Svg>
);
const ExpandIcon = () => (
  <Svg size={16}>
    <path d="M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5l-6 6M4.5 19.5l6-6" />
  </Svg>
);
const CollapseIcon = () => (
  <Svg size={16}>
    <path d="M19 10h-5V5M5 14h5v5M14 10l5.5-5.5M10 14l-5.5 5.5" />
  </Svg>
);

/** Three bars that breathe while music plays; still when paused. */
const Bars = ({ playing }: { playing: boolean }) => (
  <span class={`np-bars ${playing ? "is-live" : ""}`} aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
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
  const pct = props.max ? Math.min(100, (props.value / props.max) * 100) : 0;
  const style = { "--p": `${pct}%` } as Record<string, string>;
  return (
    <div
      class={`progress progress-${props.variant ?? "capsule"}`}
      style={style}
      onPointerMove={(e) => {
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
        onInput={(e) => props.onPreview(Number(e.currentTarget.value))}
        onPointerCancel={() => props.onPreview(null)}
        onChange={(e) => {
          props.onCommit(Number(e.currentTarget.value));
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
  const playMode = useStore($playMode);
  const hudAwake = useStore($hudAwake);
  const track = currentTrack();
  const chapter =
    track?.kind === "mix" ? chapterAt(track.tracklist || [], state.time) : null;
  const ref = useRef<HTMLDivElement>(null);
  const [showLoading, setShowLoading] = useState(false);
  useEffect(() => {
    setShowLoading(false);
    if (!state.pending) return;
    const timer = window.setTimeout(() => setShowLoading(true), 350);
    return () => clearTimeout(timer);
  }, [state.pending, state.id]);
  const [preview, setPreview] = useState<number | null>(null);
  const [volumeOpen, setVolumeOpen] = useState(false);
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
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const touched = useRef(0);
  const sheetTouch = useRef(0);
  useEffect(() => {
    touched.current = performance.now();
    const scroll = () => {
      if (
        scrollY > innerHeight &&
        performance.now() - touched.current > 8000 &&
        !ref.current?.contains(document.activeElement)
      )
        setCollapsed(true);
    };
    const timer = window.setInterval(scroll, 1000);
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      clearInterval(timer);
      removeEventListener("scroll", scroll);
    };
  }, []);
  useEffect(() => {
    const dialog = sheetRef.current;
    if (sheetOpen && dialog && !dialog.open) dialog.showModal();
    if (!sheetOpen && dialog?.open) dialog.close();
  }, [sheetOpen]);
  useEffect(() => {
    const close = () => setSheetOpen(false);
    document.addEventListener("astro:before-preparation", close);
    return () =>
      document.removeEventListener("astro:before-preparation", close);
  }, []);
  useEffect(() => {
    if (state.error)
      toast(state.error, {
        id: "playback-error",
        tone: "error",
        action: { label: "Retry", run: toggle },
      });
    else dismissToast("playback-error");
  }, [state.error]);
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
      toast("Animation paused", {
        id: "animation-paused",
        action: { label: "Resume", run: () => setAnimationPaused(false) },
      });
  }, [state.playing, visualsPaused]);
  useEffect(() => {
    if (!state.id) return;
    try {
      if (matchMedia("(hover: hover) and (pointer: fine)").matches && !localStorage.getItem("player-keyboard-hint")) {
        toast("Space: play/pause · ←/→: seek · M: mute · F: focus", {
          id: "keyboard-hint",
        });
        localStorage.setItem("player-keyboard-hint", "true");
      }
    } catch {}
    if (collapsed)
      toast(`Now playing: ${track?.title}`, { id: "auto-advance" });
  }, [state.id]);
  const [offscreen, setOffscreen] = useState(false);
  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    const bind = () => {
      observer?.disconnect();
      setOffscreen(false);
      const row = playingElement();
      if (row) {
        observer = new IntersectionObserver(([entry]) =>
          setOffscreen(!entry.isIntersecting),
        );
        observer.observe(row);
      }
    };
    bind();
    document.addEventListener("astro:page-load", bind);
    return () => {
      observer?.disconnect();
      document.removeEventListener("astro:page-load", bind);
    };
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
  const shown = preview ?? state.time;
  const idleFeatured = !track ? getMedia(featuredTrackId() || "") : undefined;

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
      <div class="play-hud-caption" aria-live="polite">
        <span class="micro play-hud-kicker">
          {track ? (
            <>
              <Bars playing={state.playing} />
              {state.playing
                ? "Now playing"
                : state.pending
                  ? "Loading"
                  : "Paused"}
            </>
          ) : (
            "Play mode"
          )}
        </span>
        <span class="play-hud-title">
          {track?.title ?? idleFeatured?.title ?? "Brían Diolún"}
        </span>
        <span class="micro play-hud-sub">
          {chapter
            ? `${chapter.artist} — ${chapter.title}`
            : track
              ? track.artist
              : idleFeatured
                ? `${idleFeatured.artist} · press space to listen`
                : ""}
        </span>
      </div>
      <div class="play-hud-controls">
        {track?.kind === "track" && (
          <button
            class="icon-btn"
            onClick={() => next(-1)}
            aria-label="Previous track"
          >
            <PrevIcon />
          </button>
        )}
        <button
          class="play-btn play-btn-lg"
          onClick={playModeToggle}
          aria-label={state.playing ? "Pause" : "Play"}
        >
          {state.playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
        </button>
        {track?.kind === "track" && (
          <button
            class="icon-btn"
            onClick={() => next(1)}
            aria-label="Next track"
          >
            <NextIcon />
          </button>
        )}
      </div>
      <button
        class="play-hud-exit micro"
        onClick={exitPlayMode}
        aria-label="Exit focus mode"
      >
        <CollapseIcon /> <span>Close</span>
      </button>
      {track && (
        <div class="play-hud-time micro">
          {time(shown)} <span>/ {time(duration)}</span>
        </div>
      )}
      {track && (
        <Progress
          variant="hud"
          value={shown}
          max={duration}
          onPreview={setPreview}
          onCommit={seek}
        />
      )}
    </div>
  );

  if (!track)
    return (
      <>
        {hud}
        <ToastHost />
        {home && idleFeatured && <div class="player capsule is-ready" data-stage-exclude aria-label="Audio player" inert={playMode}>
          <div class="player-meta">
            <span class="player-art"><Artwork src={idleFeatured.artwork} /></span>
            <a href={idleFeatured.href} class="player-text"><span class="player-title">{idleFeatured.title}</span><span class="player-artist">{idleFeatured.artist}</span></a>
          </div>
          <button class="ready-listen" onClick={() => playTrack(idleFeatured.id)} aria-label={`Listen to ${idleFeatured.title}`}><PlayIcon /> Listen</button>
        </div>}
      </>
    );
  return (
    <>
      {hud}
      <ToastHost />
      {offscreen && !playMode && (
        <button
          class="np-chip"
          onClick={() => {
            const row = playingElement();
            row?.scrollIntoView({
              behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
                ? "instant"
                : "smooth",
              block: "center",
            });
            row?.focus({ preventScroll: true });
          }}
        >
          Now playing ↓
        </button>
      )}
      <dialog
        class="now-sheet"
        ref={sheetRef}
        onClose={() => setSheetOpen(false)}
        onCancel={() => setSheetOpen(false)}
        onClick={(e) => {
          if (
            e.target === e.currentTarget &&
            (e.clientY < e.currentTarget.getBoundingClientRect().top ||
              e.clientX < e.currentTarget.getBoundingClientRect().left ||
              e.clientX > e.currentTarget.getBoundingClientRect().right)
          )
            setSheetOpen(false);
        }}
        onTouchStart={(e) => {
          sheetTouch.current = e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (
            e.currentTarget.scrollTop === 0 &&
            e.changedTouches[0].clientY - sheetTouch.current > 80
          )
            setSheetOpen(false);
        }}
      >
        <header>
          <span class="micro">Now playing</span>
          <button
            class="icon-btn"
            data-sheet-close
            onClick={() => setSheetOpen(false)}
            aria-label="Close now playing"
          >
            ×
          </button>
        </header>
        <img
          src={track.artwork}
          width="240"
          height="240"
          alt={`${track.title} artwork`}
        />
        <h2>{track.title}</h2>
        <p>{chapter ? `${chapter.artist} — ${chapter.title}` : track.artist}</p>
        <Progress
          value={shown}
          max={duration}
          onPreview={setPreview}
          onCommit={seek}
          chapters={track.tracklist}
        />
        <p class="micro">
          {time(shown)} / {time(duration)}
        </p>
        <div class="sheet-transport">
          {track.kind === "track" && (
            <button
              class="icon-btn"
              onClick={() => next(-1)}
              aria-label="Previous track"
            >
              <PrevIcon />
            </button>
          )}
          <button
            class="play-btn"
            onClick={toggle}
            aria-label={state.playing ? "Pause" : "Play"}
          >
            {state.playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          {track.kind === "track" && (
            <button
              class="icon-btn"
              onClick={() => next(1)}
              aria-label="Next track"
            >
              <NextIcon />
            </button>
          )}
        </div>
        {track.kind === "mix" && (
          <>
            <button
              class="text-control"
              onClick={() => {
                const url = new URL(track.href, location.origin);
                url.searchParams.set("t", String(Math.floor(state.time)));
                void navigator.clipboard.writeText(url.href).then(
                  () => toast("Link copied"),
                  () => toast("Could not copy link", { tone: "error" }),
                );
              }}
            >
              Copy link at {time(state.time)}
            </button>
            <ol class="sheet-tracklist">
              {track.tracklist?.map((ch) => (
                <li>
                  <button
                    aria-current={chapter?.at === ch.at ? "true" : undefined}
                    onClick={() => seek(ch.at)}
                  >
                    {time(ch.at)} · {ch.artist} — {ch.title}
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </dialog>
      <div
        class={`player capsule ${showLoading ? "is-slow-loading" : ""} ${collapsed ? "is-collapsed" : ""} ${state.playing ? "is-playing" : ""} ${state.pending ? "is-pending" : ""}`}
        data-stage-exclude
        data-phase={state.phase}
        style={{
          "--player-progress": `${duration ? (shown / duration) * 100 : 0}%`,
        }}
        onPointerEnter={() => {
          touched.current = performance.now();
          setCollapsed(false);
        }}
        onFocus={() => {
          touched.current = performance.now();
          setCollapsed(false);
        }}
        onPointerDown={() => {
          touched.current = performance.now();
          setCollapsed(false);
        }}
        ref={ref}
        aria-label="Audio player"
        inert={playMode}
      >
        {collapsed && (
          <button
            class="capsule-expand"
            aria-label="Expand player"
            onClick={() => setCollapsed(false)}
          />
        )}
        <div
          class="player-meta"
          onClick={(e) => {
            if (innerWidth < 768) {
              e.preventDefault();
              setSheetOpen(true);
            }
          }}
        >
          <a
            href={track.href}
            class="player-art"
            tabIndex={-1}
            aria-hidden="true"
          >
            {track.artwork && <Artwork src={track.artwork} />}
          </a>
          <a
            href={track.href}
            class="player-text"
            aria-haspopup={
              typeof window !== "undefined" && innerWidth < 768
                ? "dialog"
                : undefined
            }
            onKeyDown={(e) => {
              if (
                innerWidth < 768 &&
                (e.key === "Enter" || e.code === "Space")
              ) {
                e.preventDefault();
                setSheetOpen(true);
              }
            }}
          >
            <span class="player-title title-roll" key={track.id}>
              <Bars playing={state.playing} />
              {track.title}
            </span>
            <span
              class="player-artist chapter-roll"
              key={`${track.id}:${chapter?.at}`}
              aria-live="polite"
              aria-atomic="true"
            >
              {chapter
                ? `now: ${chapter.artist} — ${chapter.title}`
                : track.artist}
            </span>
          </a>
        </div>
        <div class="transport">
          {track.kind === "track" && (
            <button
              class="icon-btn"
              onClick={() => next(-1)}
              aria-label="Previous track"
            >
              <PrevIcon />
            </button>
          )}
          <button
            class="play-btn play-toggle"
            onClick={toggle}
            aria-label={
              state.pending
                ? "Cancel playback"
                : state.playing
                  ? "Pause"
                  : "Play"
            }
          >
            {state.playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          {track.kind === "track" && (
            <button
              class="icon-btn"
              onClick={() => next(1)}
              aria-label="Next track"
            >
              <NextIcon />
            </button>
          )}
        </div>
        <div class="player-progress" data-long-duration={duration >= 3600 ? "true" : undefined}>
          <span class="t">{time(shown)}</span>
          <Progress
            value={shown}
            max={duration}
            chapters={track.tracklist}
            onPreview={setPreview}
            onCommit={seek}
          />
          <span class="t t-end">{time(duration)}</span>
        </div>
        <div class="player-tools">
          <div
            class={`volume-control ${volumeOpen ? "is-open" : ""}`}
            onMouseEnter={() => setVolumeOpen(true)}
            onMouseLeave={(e) => {
              if (!e.currentTarget.contains(document.activeElement))
                setVolumeOpen(false);
            }}
            onFocus={() => setVolumeOpen(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                setVolumeOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setVolumeOpen(false);
            }}
          >
            <button
              class="icon-btn"
              aria-label={state.muted ? "Unmute" : "Mute"}
              aria-expanded={volumeOpen}
              onClick={mute}
            >
              <VolumeIcon level={state.volume} muted={state.muted} />
            </button>
            <div class="volume-pop">
              <input
                class="player-volume"
                aria-label="Volume level"
                type="range"
                min="0"
                max="1"
                step=".01"
                value={state.volume}
                style={
                  { "--v": `${state.volume * 100}%` } as Record<string, string>
                }
                onInput={(e) => volume(Number(e.currentTarget.value))}
              />
            </div>
          </div>
          <button
            class="icon-btn focus-btn"
            onClick={togglePlayMode}
            aria-label="Expand visuals"
            title="Focus mode · F"
            aria-expanded={playMode}
            aria-controls="focus-mode"
          >
            <ExpandIcon />
          </button>
        </div>
      </div>
    </>
  );
}
