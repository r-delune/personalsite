import { useEffect, useRef, useState } from "preact/hooks";
import { useStore } from "@nanostores/preact";
import {
  $player,
  currentTrack,
  playTrack,
  next,
  toggle,
  volume,
} from "../../lib/player";
import { time } from "../../lib/format";
import "./music-explorer.css";

export type WritingMusic = {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  href: string;
  duration: number;
  kind: "track" | "mix";
};
export default function MusicExplorer({
  items,
  onChoose,
}: {
  items: WritingMusic[];
  onChoose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"track" | "mix">("track");
  const [album, setAlbum] = useState("");
  const state = useStore($player);
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const playing = currentTrack();
  const albums = [
    ...new Set(
      items.filter((item) => item.kind === "track").map((item) => item.album),
    ),
  ];
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = items.filter(
    (item) =>
      item.kind === kind &&
      (kind === "mix" || !album || item.album === album) &&
      words.every((word) =>
        `${item.title} ${item.artist} ${item.album}`
          .toLocaleLowerCase()
          .includes(word),
      ),
  );
  useEffect(() => {
    if (!open) return;
    search.current?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  return (
    <div class="desk-music" ref={root}>
      <button
        ref={trigger}
        type="button"
        class="desk-music-trigger"
        aria-expanded={open}
        aria-controls="writing-music"
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">♫</span>
        <span>{playing ? playing.title : "Music"}</span>
        <span class="music-trigger-state">
          {state.pending
            ? "Loading"
            : state.phase === "error"
              ? "Retry"
              : state.playing
                ? "Playing"
                : playing
                  ? "Paused"
                  : "Explore"}
        </span>
      </button>
      {open && (
        <section
          id="writing-music"
          class="desk-music-panel"
          aria-label="Music explorer"
        >
          <header class="music-panel-heading">
            <div>
              <h2>Something to write to</h2>
              <p>Choose a track. Stay with your words.</p>
            </div>
            <button
              type="button"
              aria-label="Close music explorer"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              ×
            </button>
          </header>
          <input
            ref={search}
            type="search"
            aria-label="Search music"
            placeholder="Search tracks, albums, artists…"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <div class="music-filters" role="group" aria-label="Music type">
            <button
              type="button"
              aria-pressed={kind === "track"}
              onClick={() => {
                setKind("track");
                setQuery("");
              }}
            >
              Tracks
            </button>
            <button
              type="button"
              aria-pressed={kind === "mix"}
              onClick={() => {
                setKind("mix");
                setQuery("");
              }}
            >
              Mixes
            </button>
            <span>
              {results.length} {results.length === 1 ? "result" : "results"}
            </span>
          </div>
          {kind === "track" && (
            <select
              aria-label="Filter by album"
              value={album}
              onChange={(e) => setAlbum(e.currentTarget.value)}
            >
              <option value="">All albums</option>
              {albums.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
          <div class="music-results" role="list" aria-label="Available music">
            {results.map((item) => (
              <div role="listitem" key={`${item.id}|${item.href}`}>
                <button
                  class="music-result"
                  type="button"
                  aria-label={`Play ${item.title} from ${item.album}`}
                  aria-pressed={
                    state.id === item.id &&
                    playing?.href === item.href &&
                    state.playing
                  }
                  onClick={() => {
                    void playTrack(item.id, undefined, item.href);
                    setOpen(false);
                    onChoose();
                  }}
                >
                  <img
                    src={item.artwork}
                    alt=""
                    width="36"
                    height="36"
                    loading="lazy"
                  />
                  <span class="music-result-copy">
                    <strong>{item.title}</strong>
                    <small>
                      {item.album}
                      {item.artist ? ` · ${item.artist}` : ""}
                    </small>
                  </span>
                  <span class="music-result-time">{time(item.duration)}</span>
                  <span class="music-result-play" aria-hidden="true">
                    {state.id === item.id && state.playing ? "Ⅱ" : "▶"}
                  </span>
                </button>
              </div>
            ))}
            {!results.length && (
              <p class="music-empty">
                {query || album
                  ? "No matches. Try another search or album."
                  : "No recordings available here yet."}
              </p>
            )}
          </div>
          {playing && (
            <footer class="music-mini-player">
              <div class="music-now">
                <strong>{playing.title}</strong>
                <span>
                  {time(state.time)} / {time(state.duration)}
                </span>
              </div>
              <div class="music-transport">
                <button
                  type="button"
                  onClick={toggle}
                  disabled={state.pending}
                  aria-label={state.playing ? "Pause music" : "Resume music"}
                >
                  {state.pending
                    ? "Loading…"
                    : state.playing
                      ? "Pause"
                      : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => next(1)}
                  aria-label="Next track"
                >
                  Next →
                </button>
                <label>
                  Volume
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={state.muted ? 0 : state.volume}
                    aria-label="Music volume"
                    onInput={(e) => volume(Number(e.currentTarget.value))}
                  />
                </label>
              </div>
              {state.error && (
                <p class="music-empty" role="status">
                  {state.error}
                </p>
              )}
            </footer>
          )}
        </section>
      )}
    </div>
  );
}
