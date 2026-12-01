import { createAlbumPreloader, albumPreloadTarget, nextStoryURL } from "./album-story-preload";
import { chapterAt, type Chapter } from "./tracklist.mjs";
import { bindArtworkPreload, preloadArtwork } from "./artwork";
import { toast } from "./toast";
import { time } from "./format";
import { atom } from "nanostores";
import initialTracks from "../fixtures/playable-tracks.json";
import { albumVersions, albumQueue, type AlbumMembership } from "./album-playback";
import { bindStageBridge, stageWriter } from "./stage-bridge";
import { pickShuffle, rollFace } from "./shuffle";
export interface MediaItem {
  album?:string;year?:string;
  storyboardUrl?:string;
  experience?: "audio" | "audiovisual";
  builds?: { start:number; end:number; label:string }[];
  albums?: AlbumMembership[];
  tracklist?: Chapter[];
  peaksUrl?: string | null;
  scoreUrl?: string | null;
  boundariesSec?: number[];
  /** Where boundariesSec came from in the feed ("manual" | "detected"). */
  boundariesSource?: string | null;
  bpm?: number | null;
  beatStartAtSec?: number | null;
  id: string;
  kind: "track" | "mix";
  title: string;
  artist: string;
  src: string;
  duration: number;
  artwork: string;
  href: string;
}
const media = new Map<string, MediaItem>(
  initialTracks.map((t) => [t.id, { ...t, kind: "track" } as MediaItem]),
);
const versions = albumVersions<MediaItem>([...media.values()]);
let activeAlbumHref = "";
const resolveMedia = (id: string, href = activeAlbumHref) => versions.get(`${id}|${href}`) || media.get(id);
export const $player = atom({
  id: "",
  phase: "idle" as import("./stage-bridge").PlaybackPhase,
  playing: false,
  pending: false,
  time: 0,
  duration: 0,
  error: "",
  volume: 1,
  muted: false,
});
let audio: HTMLAudioElement | undefined;
let generation = 0,
  operation = 0,
  intent = false,
  confirmed = false,
  pendingSeek: number | null = null;
let listeners: AbortController | undefined,
  bound = false;
let lastSaved = 0;
export const currentTrack = () => resolveMedia($player.get().id);
export const activeReleaseQueue = () => {
  const item = currentTrack();
  return item?.kind === 'track' ? albumQueue(item, media, versions) : [];
};
const albumPreloader = createAlbumPreloader((item, signal) => {
  const preparedAudio = new Audio();
  preparedAudio.preload = 'auto';
  preparedAudio.src = item.src;
  preparedAudio.load(); // Never call play() on this speculative element.
  const story = fetch(nextStoryURL(item, import.meta.env.DEV), {signal, cache:import.meta.env.DEV?'no-store':'default'})
    .then(response => response.ok ? response.json() : null);
  return {story, cancel:()=>{preparedAudio.pause();preparedAudio.removeAttribute('src');preparedAudio.load();}};
}, value => document.dispatchEvent(new CustomEvent('album-story:prepared', {detail:value})));
/** Stage integration may consume this release-specific raw story after validation. */
export const preparedAlbumStory = () => albumPreloader.prepared();
function syncAlbumPreload() {
  const connection = (navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
  const s = $player.get(), item = currentTrack();
  const target = albumPreloadTarget(activeReleaseQueue(), item, s.time, s.duration, s.playing, {
    online:navigator.onLine !== false, hidden:document.hidden, ...connection && {saveData:connection.saveData,effectiveType:connection.effectiveType},
  });
  albumPreloader.update(target, `${generation}|${item?.href}|${item?.id}`);
}
let initialTrackId: string | undefined;
/** One random public song per visit, shared by the idle player and shortcuts. */
export function getInitialTrackId() {
  return initialTrackId ??= pickShuffle(initialTracks.filter(t=>!!t.src),undefined,[])?.id;
}
// ---- shuffle: whole-catalogue random play; ‹ retraces what you heard.
const readShuffle = () => { try { return localStorage.getItem("shuffle") === "on"; } catch { return false; } };
export const $shuffle = atom({ on: false, face: 4, rolls: 0 });
const heard: string[] = [];
let retracing = false;
export function setShuffle(on: boolean) {
  const s = $shuffle.get();
  $shuffle.set({ on, face: on ? rollFace(s.face) : s.face, rolls: s.rolls + (on ? 1 : 0) });
  try { localStorage.setItem("shuffle", on ? "on" : "off"); } catch {}
}
export function toggleShuffle() { setShuffle(!$shuffle.get().on); }
/** Play something random from the whole catalogue (turns shuffle on). */
export function shuffleAll() {
  if (!$shuffle.get().on) setShuffle(true);
  const pool = [...media.values()].filter((m) => m.kind === "track" && m.src);
  const item = pickShuffle(pool, currentTrack(), heard);
  if (!item) return;
  const s = $shuffle.get();
  $shuffle.set({ ...s, face: rollFace(s.face), rolls: s.rolls + 1 });
  void playTrack(item.id, 0, item.href);
}
export const getMedia = (id: string) => resolveMedia(id);
export function registerDevMedia(item: MediaItem) {
  if (import.meta.env.DEV) {
    media.set(item.id, item);
    for (const [key, version] of albumVersions([item])) versions.set(key, version);
  }
}
function clock() {
  return pendingSeek??(audio?.currentTime||0);
}
function duration() {
  return audio && Number.isFinite(audio.duration)
    ? audio.duration
    : currentTrack()?.duration || 0;
}
function publish(phase = $player.get().phase, error = "") {
  const d = duration();
  $player.set({
    ...$player.get(),
    phase,
    playing: phase === "playing",
    pending: phase === "loading" || phase === "buffering",
    time: clock(),
    duration: d,
    error,
  });
  stageWriter.transport(phase, clock(), d || null);
  syncMediaMetadata();
  syncAlbumPreload();
}
function saveMix() {
  const item = currentTrack();
  if (item?.kind !== "mix") return;
  try {
    localStorage.setItem(
      "mix-resume",
      JSON.stringify({ id: item.id, position: clock() }),
    );
  } catch {}
}
function ensureAudio() {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "metadata";
  audio.playbackRate=audio.defaultPlaybackRate=1;
  audio.preservesPitch=true;
  audio.addEventListener('ratechange',()=>{if(audio&&(audio.playbackRate!==1||audio.defaultPlaybackRate!==1)){console.warn('Playback rate changed; restoring 1×',audio.playbackRate,audio.defaultPlaybackRate);audio.playbackRate=audio.defaultPlaybackRate=1;}});
  stageWriter.position(clock);
  return audio;
}
function valid(token: number, item: MediaItem) {
  return (
    token === generation &&
    currentTrack()?.id === item.id &&
    (!audio?.currentSrc ||
      audio.currentSrc === new URL(item.src, location.href).href)
  );
}
function installMediaEvents(item: MediaItem, token: number) {
  const a = ensureAudio();
  listeners?.abort();
  listeners = new AbortController();
  const on = (name: string, callback: () => void) =>
    a.addEventListener(
      name,
      () => {
        if (valid(token, item)) callback();
      },
      { signal: listeners!.signal },
    );
  on("loadedmetadata", () => {
    if (pendingSeek !== null) {
      const requested = pendingSeek;
      pendingSeek = null;
      // A new source already starts at zero. Emitting a seek here consumes
      // the opening visual/title cues before the first playing event.
      if (requested !== 0) commitSeek(requested);
    }
    publish();
  });
  on("durationchange", () => publish());
  on("playing", () => {
    if (!intent) {
      a.pause();
      return;
    }
    confirmed = true;
    publish("playing");
  });
  on("waiting", () => {
    if (intent) publish(confirmed ? "buffering" : "loading");
  });
  on("stalled", () => {
    if (intent && a.readyState < 3)
      publish(confirmed ? "buffering" : "loading");
  });
  on("pause", () => {
    if (!a.ended && a.paused) {
      // Native pauses (including OS/lock-screen controls) cancel pending plays.
      intent = false;
      operation++;
      publish("paused");
      saveMix();
    }
  });
  on("timeupdate", () => {
    publish();
    if (performance.now() - lastSaved > 5000) {
      saveMix();
      lastSaved = performance.now();
    }
  });
  on("seeked", () => publish());
  on("ended", () => {
    intent = false;
    publish("ended");
    saveMix();
    if (item.kind === "track") next(1, true);
  });
  on("error", () => {
    intent = false;
    publish("error", "Media could not be loaded. Retry.");
  });
}
export async function playTrack(id: string, position?: number, albumHref?: string, options:{preloadOnly?:boolean}={}) {
  const item = resolveMedia(id, albumHref ?? activeAlbumHref);
  if (!item?.src) return;
  const changedItem = $player.get().id !== id || currentTrack()?.href !== item.href || currentTrack()?.src !== item.src;
  activeAlbumHref = item.href;
  if (!options.preloadOnly && item.kind === "track" && heard[heard.length - 1] !== item.id) {
    if (!retracing) heard.push(item.id);
    if (heard.length > 60) heard.shift();
  }
  retracing = false;
  const a = ensureAudio();
  preloadQueue(item);
  if (
    !changedItem && $player.get().id === id &&
    $player.get().phase === "ended" &&
    position === undefined
  )
    position = 0;
  if (
    !changedItem && $player.get().id === id &&
    (intent || $player.get().playing) &&
    $player.get().phase !== "error" &&
    position === undefined
  ) {
    pause();
    return;
  }
  if (changedItem) {
    albumPreloader.clear();
    saveMix();
    intent = false;
    a.pause();
    listeners?.abort();
    generation++;
    confirmed = false;
    $player.set({
      ...$player.get(),
      id,
      phase: "loading",
      playing: false,
      pending: true,
      time: 0,
      duration: item.duration,
      error: "",
    });
    stageWriter.item(id, item.kind, item.duration || null, {
      releaseHref:item.href,mediaSource:item.src,
      experience:item.experience,
      releaseKey:item.artwork||item.href||item.id,
      inscriptionItem: {id:item.id,kind:item.kind,title:item.title,artist:item.artist,album:item.album,year:item.year,tracklist:item.tracklist},
      itemId: id,
      itemKind: item.kind,
      durationSec: item.duration || null,
      peaksUrl: item.peaksUrl || null,
      scoreUrl: item.scoreUrl || null,
      storyboardUrl: item.storyboardUrl || null,
      boundariesSec: item.boundariesSec || [],
      bpm: item.bpm ?? null,
      beatStartAtSec: item.beatStartAtSec ?? null,
    });
    pendingSeek = position ?? null;
    installMediaEvents(item, generation);
    a.src = item.src;
    a.load();
  } else if ($player.get().phase === "error") {
    generation++;
    confirmed = false;
    pendingSeek = position ?? clock();
    installMediaEvents(item, generation);
    a.load();
  } else if (position !== undefined) {
    if (a.readyState >= 1) commitSeek(position);
    else pendingSeek = position;
  }
  if(options.preloadOnly){a.preload="auto";intent=false;publish("paused");return;}
  const token = generation,
    request = ++operation;
  intent = true;
  publish("loading");
  const session = navigator as Navigator & { audioSession?: { type: string } };
  try {
    if (session.audioSession) session.audioSession.type = "playback";
  } catch {
    // This optional platform hint must never prevent native playback.
  }
  try {
    // Issue play synchronously from the gesture, before the first await.
    await a.play();
    if (token === generation && request === operation) {
      if (!intent) a.pause();
      else if (confirmed && !a.paused && a.readyState >= 3) publish("playing");
    }
  } catch {
    if (token === generation && request === operation && intent) {
      intent = false;
      a.pause();
      publish("error", "Playback could not start. Retry.");
    }
  }
}
let metadataKey = "";
function syncMediaMetadata() {
  const item = currentTrack();
  if (
    !item ||
    !("mediaSession" in navigator) ||
    typeof MediaMetadata === "undefined"
  )
    return;
  const chapter =
    item.kind === "mix" ? chapterAt(item.tracklist || [], clock()) : null;
  const key = `${item.href}:${item.id}:${chapter?.at ?? ""}`;
  if (key === metadataKey) return;
  metadataKey = key;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: chapter?.title || item.title,
    artist: chapter?.artist || item.artist,
    album: chapter ? item.title : "",
    artwork: item.artwork
      ? [{ src: new URL(item.artwork, location.href).href }]
      : [],
  });
}
function preloadQueue(item: MediaItem) {
  preloadArtwork(item.artwork);
  if (item.kind !== "track") return;
  const queue = albumQueue(item, media, versions);
  preloadArtwork(queue[queue.findIndex((m) => m.id === item.id) + 1]?.artwork);
}
export function pause() {
  intent = false;
  operation++;
  audio?.pause();
  publish("paused");
  saveMix();
}
export function toggle() {
  const item = currentTrack() ?? getMedia(getInitialTrackId() || '');
  if (item) void playTrack(item.id);
}
function commitSeek(value: number) {
  if (!audio || !Number.isFinite(value)) return;
  const target = Math.max(0, Math.min(value, duration()));
  try {
    audio.currentTime = target;
    stageWriter.seek(target);
    publish();
  } catch {
    publish("error", "This recording cannot seek to that position.");
  }
}
export function seek(value: number) {
  if (!currentTrack() || !Number.isFinite(value)) return;
  if (!audio || audio.readyState < 1) {
    pendingSeek = Math.max(0,Math.min(value,duration()));
    stageWriter.seek(pendingSeek);publish();
    return;
  }
  commitSeek(value);
}
export function next(direction: number, automatic = false) {
  const item = currentTrack();
  if (!item || item.kind === "mix") return;
  // An audiovisual album is a story: it always plays in order, even with shuffle on.
  if ($shuffle.get().on && item.experience !== "audiovisual") {
    if (direction > 0) return shuffleAll();
    const back = heard.length > 1 ? heard[heard.length - 2] : undefined;
    const target = back ? media.get(back) : undefined;
    if (target) { heard.pop(); retracing = true; void playTrack(target.id, 0, target.href); }
    else seek(0);
    return;
  }
  const album = albumQueue(item, media, versions);
  const index = album.findIndex((m) => m.id === item.id);
  const target = album[index + direction];
  if (target) void playTrack(target.id, undefined, item.href);
  else if (!automatic) pause();
}
export function volume(value: number) {
  if (audio) audio.volume = value;
  $player.set({ ...$player.get(), volume: value });
}
export function mute() {
  if (audio) {
    audio.muted = !audio.muted;
    $player.set({ ...$player.get(), muted: audio.muted });
  }
}
function registerPageMedia() {
  const element = document.getElementById("media-catalogue");
  if (element) {
    try {
      for (const item of JSON.parse(element.textContent || "[]") as MediaItem[]) {
        media.set(item.id, item);
        for (const [key, version] of albumVersions([item])) versions.set(key, version);
        if (import.meta.env.DEV) registerDevMedia(item);
      }
    } catch {
      console.error("Page media catalogue is invalid");
    }
  }
  syncButtons();
  try {
    const saved = JSON.parse(localStorage.getItem("mix-resume") || "null");
    const item = saved && media.get(saved.id);
    if (
      item &&
      Number.isFinite(saved.position) &&
      saved.position > 30 &&
      saved.position < item.duration - 30 &&
      !sessionStorage.getItem(`resume-offered:${item.id}`)
    ) {
      sessionStorage.setItem(`resume-offered:${item.id}`, "true");
      toast(`Resume ${item.title} at ${time(saved.position)}`, {
        id: "resume",
        action: {
          label: "Resume",
          run: () => {
            void playTrack(item.id, saved.position);
          },
        },
      });
    }
  } catch {}
}
/** Locate an item on detail pages or its containing catalogue card/row. */
export function playingElement(): HTMLElement | undefined {
  const item = currentTrack();
  if (!item) return;
  return Array.from(document.querySelectorAll<HTMLElement>("[data-row]")).find(
    (row) =>
      row.dataset.trackId === item.id ||
      Array.from(row.querySelectorAll<HTMLElement>("[data-track-id]")).some(
        (button) => button.dataset.trackId === item.id,
      ) ||
      Array.from(row.querySelectorAll<HTMLAnchorElement>("a[href]")).some(
        (link) => link.pathname === item.href,
      ),
  );
}
function syncButtons() {
  const s = $player.get();
  document.documentElement.dataset.phase = s.phase;
  const item = currentTrack();
  document
    .querySelectorAll<HTMLElement>(".cover-link,.room-cover,.shelf-cover")
    .forEach((cover) => {
      cover.dataset.phase =
        item && cover.getAttribute("href") === item.href ? s.phase : "idle";
    });
  document
    .querySelectorAll<HTMLElement>("[data-track-id]")
    .forEach((button) => {
      const active = button.dataset.trackId === s.id;
      button.classList.toggle("is-playing", active && s.playing);
      button.dataset.phase = active ? s.phase : "idle";
      const container = button.closest<HTMLElement>(
        "[data-row],.release-card,.mix-row,.shelf-item",
      );
      if (container) {
        container.dataset.phase = active ? s.phase : "idle";
        container.style.setProperty(
          "--row-played",
          `${active && s.duration ? (s.time / s.duration) * 100 : 0}%`,
        );
      }
      button.setAttribute("aria-pressed", String(active && s.playing));
      const glyph = button.querySelector("[data-play-glyph]");
      if (glyph) {
        glyph.classList.toggle("signal-bars", active && s.playing);
        if (active && s.playing) {
          if (!glyph.querySelector("i"))
            glyph.innerHTML = "<i></i><i></i><i></i>";
        } else glyph.textContent = "▶";
      }
    });
}
export function bindPlayback() {
  if (bound) return;
  bound = true;
  if(import.meta.env.DEV&&location.pathname==='/unreleased'){
    const weatherSong=new URLSearchParams(location.search).get('weather-song');
    if(weatherSong)void fetch(`/__lab/weather-workbench?id=${encodeURIComponent(weatherSong)}`).then(async response=>{
      if(!response.ok)return;const {media}=await response.json();registerDevMedia(media);await playTrack(media.id,0);
    }).catch(()=>{});
  }
  if (readShuffle()) $shuffle.set({ ...$shuffle.get(), on: true });
  bindStageBridge();
  bindArtworkPreload();
  document.addEventListener("visibilitychange", syncAlbumPreload);
  addEventListener("offline", syncAlbumPreload);
  addEventListener("online", syncAlbumPreload);
  (navigator as Navigator & {connection?:EventTarget}).connection?.addEventListener("change", syncAlbumPreload);
  const fine = matchMedia("(hover:hover) and (pointer:fine)");
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  document.addEventListener(
    "pointermove",
    (event) => {
      if (!fine.matches || reduce.matches) return;
      const cover = (event.target as Element).closest<HTMLElement>(
        ".cover-link,.shelf-cover,.room-cover",
      );
      if (!cover) return;
      const r = cover.getBoundingClientRect(),
        x = (event.clientX - r.left) / r.width,
        y = (event.clientY - r.top) / r.height;
      cover.style.setProperty("--tilt-x", `${(y - 0.5) * -6}deg`);
      cover.style.setProperty("--tilt-y", `${(x - 0.5) * 6}deg`);
      cover.style.setProperty("--sheen-x", `${x * 100}%`);
      cover.style.setProperty("--sheen-y", `${y * 100}%`);
    },
    { passive: true },
  );
  document.addEventListener(
    "pointerout",
    (event) => {
      const cover = (event.target as Element).closest<HTMLElement>(
        ".cover-link,.shelf-cover,.room-cover",
      );
      if (cover && !cover.contains(event.relatedTarget as Node)) {
        cover.style.setProperty("--tilt-x", "0deg");
        cover.style.setProperty("--tilt-y", "0deg");
      }
    },
    { passive: true },
  );
  const waveCache = new Map<string, Promise<unknown>>();
  document.addEventListener(
    "pointerover",
    (event) => {
      const row = (event.target as Element).closest<HTMLElement>(
        "[data-row-peaks]",
      );
      if (!row || row.dataset.waveLoaded || !row.dataset.rowPeaks) return;
      row.dataset.waveLoaded = "true";
      const url = row.dataset.rowPeaks;
      if (!waveCache.has(url))
        waveCache.set(
          url,
          fetch(url)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        );
      void waveCache.get(url)!.then((value) => {
        const data = value as { peak?: number[] };
        if (!Array.isArray(data?.peak) || !data.peak.length) return;
        const points = Array.from({ length: 120 }, (_, i) => {
          const v = Number(
            data.peak![Math.floor((i / 120) * data.peak!.length)],
          );
          return `${(i / 119) * 240},${20 - Math.max(0, Math.min(1, v)) * 18}`;
        }).join(" ");
        row
          .querySelectorAll("polyline")
          .forEach((line) => line.setAttribute("points", points));
      });
    },
    { passive: true },
  );
  let baseTitle = document.title;
  const title = () => {
    const item = currentTrack(),
      playing = $player.get().playing;
    document.title =
      item && playing ? `▶ ${item.title} · Brían Diolún` : baseTitle;
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (favicon)
      favicon.href = playing ? "/favicon-playing.svg" : "/favicon.svg";
  };
  $player.subscribe(title);
  document.addEventListener("astro:page-load", () => {
    baseTitle = document.title;
    title();
  });
  registerPageMedia();
  addEventListener("offline", () =>
    toast("Offline. Playback will resume when you're back.", {
      id: "connection",
    }),
  );
  addEventListener("online", () => toast("Back online", { id: "connection" }));
  let lastSignal = 0;
  setInterval(() => {
    if (document.hidden) return;
    const s = $player.get(),
      item = currentTrack();
    const energy = stageWriter.bridge.getFeatures().energy;
    const bpm = item?.bpm || 80;
    const height = s.playing
      ? 25 +
        75 *
          (stageWriter.bridge.getSnapshot().scoreAvailable
            ? energy
            : 0.5 +
              0.5 *
                Math.sin((((performance.now() / 1000) * bpm) / 120) * Math.PI))
      : 15;
    document.documentElement.style.setProperty("--music-strength",String(height/100));
    if (Math.abs(height - lastSignal) > 1) {
      document.documentElement.style.setProperty("--bar-height", `${height}%`);
      lastSignal = height;
    }
    document.querySelectorAll<HTMLElement>(".rail a").forEach((link) => {
      if (
        item &&
        link.getAttribute("href") ===
          (item.kind === "mix" ? "/mixes" : "/music")
      )
        link.dataset.playingSection = "";
      else delete link.dataset.playingSection;
    });
  }, 100);
  // Capture AV cover gestures before Astro's delegated link navigation.
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const cover = event.target.closest<HTMLElement>('[data-av-cover]');
    if (cover?.dataset.avCover && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      event.preventDefault();
      void playTrack(cover.dataset.avCover, 0, cover.closest<HTMLElement>('[data-release-href]')?.dataset.releaseHref).then(async () => {
        if ($player.get().playing && $player.get().id === cover.dataset.avCover && currentTrack()?.experience === 'audiovisual') (await import('./ui-mode')).enterPlayMode();
      });
      return;
    }
  }, true);
  document.addEventListener("click", (event) => {
    const section = (event.target as Element).closest<HTMLAnchorElement>(
      ".rail a[data-playing-section]",
    );
    if (section && section.pathname === location.pathname) {
      const row = playingElement();
      if (row) {
        event.preventDefault();
        row.scrollIntoView({
          block: "center",
          behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
            ? "instant"
            : "smooth",
        });
        row.focus({ preventScroll: true });
      }
    }
    if ((event.target as Element).closest("[data-shuffle-all]")) {
      event.preventDefault();
      shuffleAll();
      return;
    }
    const button = (event.target as Element).closest<HTMLElement>(
      "[data-track-id]",
    );
    if (button?.dataset.trackId && !button.hasAttribute("disabled")) {
      // Choosing a release or track means "play this in order", so shuffle ends.
      if ($shuffle.get().on) setShuffle(false);
      const watchAlbum=button.hasAttribute('data-watch-album');
      void playTrack(button.dataset.trackId, watchAlbum ? 0 : undefined, button.closest<HTMLElement>("[data-release-href]")?.dataset.releaseHref).then(async()=>{
        if(watchAlbum && $player.get().playing && $player.get().id===button.dataset.trackId && currentTrack()?.experience==='audiovisual') (await import('./ui-mode')).enterPlayMode();
      });
    }
  });
  $player.subscribe(syncButtons);
  document.addEventListener("astro:page-load", registerPageMedia);
  document.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented || document.documentElement.dataset.ui === "storyboard" ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      (event.target as Element).closest(
        "input,textarea,select,button,a,[role=slider],[contenteditable]:not([contenteditable=false])",
      )
    )
      return;
    if (event.key.toLowerCase() === "s" && !event.shiftKey) {
      shuffleAll();
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      toggle();
      return;
    }
    if (!currentTrack()) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      if (event.shiftKey) next(direction);
      else seek(clock() + direction * 10);
    } else if (event.key.toLowerCase() === "j") seek(clock() - 15);
    else if (event.key.toLowerCase() === "l") seek(clock() + 15);
    else if (event.key.toLowerCase() === "m") mute();
  });
  if ("mediaSession" in navigator) {
    const handlers: Partial<
      Record<MediaSessionAction, MediaSessionActionHandler>
    > = {
      play: () => {
        const item = currentTrack();
        if (item && !$player.get().playing) void playTrack(item.id);
      },
      pause,
      previoustrack: () => next(-1),
      nexttrack: () => next(1),
      seekbackward: (d) => seek(clock() - (d.seekOffset || 15)),
      seekforward: (d) => seek(clock() + (d.seekOffset || 15)),
      seekto: (d) => {
        if (d.seekTime !== undefined) seek(d.seekTime);
      },
    };
    for (const [action, handler] of Object.entries(handlers))
      try {
        navigator.mediaSession.setActionHandler(
          action as MediaSessionAction,
          handler!,
        );
      } catch {}
  }
}

/** Local album review uses the existing transport and its authored visuals. */
export function devAudioElement() {
  return import.meta.env.DEV ? ensureAudio() : undefined;
}
