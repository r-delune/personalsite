import {canAutoVisuals} from './visuals-idle';
import {canManualVisuals} from './manual-visuals';
import { atom } from "nanostores";
import { bindReducedStoryCaptions } from "./reduced-story-captions";
import { navigate } from "astro:transitions/client";
import {
  routePose,
  stageWriter,
  refreshExclusions,
  type UIMode,
} from "./stage-bridge";
import { albumFocusKey } from "./album-story";
import { $player, currentTrack, toggle, next } from "./player";
import initialTracks from "../fixtures/playable-tracks.json";
import {
  SKY_EXCLUSIONS,
  parentRoute,
  skyGesture,
  shouldEnterAV,
} from "./listening-state";
export const $ui = atom<UIMode>("browse");
export const $playMode = atom(false);
export const $hudAwake = atom(false);
// Authored audiovisual albums open in focus; ordinary albums keep browsing.
export const FOCUS_MODE_ENABLED = true;
export const STORYBOARD_AUTO = false;
const FORM_FIELDS =
  "main input:not([type=range]):not([type=button]):not([type=hidden]),main textarea,main select";
export const STORY_SHOTS = [
  "storyboard-0",
  "storyboard-1",
  "storyboard-2",
] as const;
let bound = false,
  sleepTimer = 0;
let shot = 0;
let restoreFocus: HTMLElement | null = null;
let browseURL = '';
let automaticFocus=false,manualLeft=false;
const rememberManualExit=()=>{manualLeft=true;try{sessionStorage.setItem('visuals-manual-exit','1');}catch{}};
export const featuredTrackId = () => initialTracks[0]?.id;
function setMode(mode: UIMode) {
  $ui.set(mode);
  document.documentElement.dataset.ui = mode;
  stageWriter.ui(mode);
  stageWriter.route(
    mode === "storyboard"
      ? STORY_SHOTS[shot]
      : mode === "listen"
        ? "home"
        : routePose(location.pathname),
  );
  refreshExclusions();
}
function syncMode() {
  if (!$playMode.get())
    setMode(
      location.pathname === "/" && !!currentTrack() ? "listen" : "browse",
    );
}
export function wakeHud() {
  $hudAwake.set(true);
  document.documentElement.classList.remove("hud-asleep");
  clearTimeout(sleepTimer);
  sleepTimer = window.setTimeout(() => {
    if (
      document.activeElement?.closest(".play-hud-controls,.play-hud-exit,.play-hud-sky-title,.progress-hud,.focus-progress,.album-progress")
    )
      return wakeHud();
    $hudAwake.set(false);
    document.documentElement.classList.add("hud-asleep");
  }, 3000);
}
export function enterPlayMode() {
  if (
    !FOCUS_MODE_ENABLED ||
    !canManualVisuals(currentTrack()) ||
    $playMode.get() ||
    document.querySelector("dialog[open]")
  )
    return;
  const active = document.activeElement as HTMLElement | null;
  const url = new URL(location.href);
  const requested = url.searchParams.get('returnTo');
  const requestedURL = requested ? new URL(requested, location.origin) : null;
  url.searchParams.delete('demo'); url.searchParams.delete('returnTo');
  browseURL = requested?.startsWith('/') && requestedURL?.origin === location.origin
    ? requestedURL.pathname + requestedURL.search + requestedURL.hash : url.pathname === '/' ? (currentTrack()?.href || '/music') : url.pathname + url.search + url.hash;
  restoreFocus = active && active !== document.body ? active : null;
  active?.blur();
  $playMode.set(true);
  shot = 0;
  setMode("storyboard");
  wakeHud();
  document
    .querySelectorAll<HTMLElement>("main,.rail,.topbar,.site-footer")
    .forEach((el) => (el.inert = true));
  queueMicrotask(() =>
    document
      .querySelector<HTMLElement>(".play-hud")
      ?.focus({ preventScroll: true }),
  );

}
export function exitPlayMode(manual=true) {
  if (!$playMode.get()) return;
  if(manual)rememberManualExit();automaticFocus=false;document.documentElement.classList.remove('visuals-drifting');
  clearTimeout(sleepTimer);
  document.documentElement.classList.remove("hud-asleep");
  $playMode.set(false);
  $hudAwake.set(false);
  document
    .querySelectorAll<HTMLElement>("main,.rail,.topbar,.site-footer")
    .forEach((el) => (el.inert = false));
  syncMode();
  const target=restoreFocus;
  restoreFocus = null;
  queueMicrotask(()=>{if(target?.isConnected)target.focus({preventScroll:true});});
}
export function togglePlayMode() {
  if ($playMode.get()) exitPlayMode();
  else enterPlayMode();
}
export function backToTrackList() {
  const destination = browseURL || currentTrack()?.href || '/music';
  exitPlayMode();
  if (location.pathname + location.search + location.hash !== destination) void navigate(destination);
}
export function playModeToggle() {
  toggle();
}
function isSky(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return (
    !target.closest(SKY_EXCLUSIONS) &&
    !Array.from(target.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
    )
  );
}
function closeOverlay() {
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (dialog) {
    dialog
      .querySelector<HTMLButtonElement>(".menu-close,[data-sheet-close]")
      ?.click();
    if (dialog.open) dialog.close();
    return true;
  }
  const volume = document.querySelector<HTMLElement>(".volume-control.is-open");
  if (volume) {
    volume.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    return true;
  }
  return false;
}
function goUp() {
  if (closeOverlay()) return;
  if ($playMode.get()) return exitPlayMode();
  const parent = parentRoute(location.pathname);
  if (parent) {
    if (history.state?.skyPrevious === parent) history.back();
    else void navigate(parent);
  } else if (location.pathname === "/" && $player.get().playing)
    enterPlayMode();
}
export function bindPlayMode() {
  if (bound) return;
  bound = true;
  bindReducedStoryCaptions();
  syncMode();
  let down: { x: number; y: number; button: number; touch: boolean; hudAsleep: boolean; dockExpanded:boolean } | null = null;
  document.addEventListener(
    "pointerdown",
    (e) => {
      down = { x: e.clientX, y: e.clientY, button: e.button, touch: e.pointerType === "touch", hudAsleep:$playMode.get()&&!$hudAwake.get(),dockExpanded:!!document.querySelector('.player-dock[data-expanded="true"]') };
    },
    { capture: true, passive: true },
  );
  document.addEventListener("click", (e) => {
    const start = down;
    down = null;
    const target = e.target as Element;
    // The navigation handler owns this control, regardless of listener order.
    if(target.closest(".menu-trigger"))return;
    const dialog = document.querySelector("dialog[open]");
    const volume = document.querySelector(".volume-control.is-open");
    if (
      (dialog && dialog.id!=="mobile-menu" && (target === dialog || !dialog.contains(target))) ||
      (volume && !volume.contains(target))
    ) {
      closeOverlay();
      return;
    }
    // An outside tap dismisses the dock; it must not also become a sky
    // navigation gesture. Ordinary links and controls retain their action.
    if(start?.dockExpanded&&!target.closest('.player-dock'))return;
    if (e.defaultPrevented || !(e.target instanceof Element)) return;
    if (
      $playMode.get() &&
      e.target.closest(".play-hud-controls,.play-hud button,.progress")
    )
      return;
    const valid = skyGesture({
      excluded: !isSky(e.target),
      button: start?.button ?? e.button,
      modified: e.metaKey || e.ctrlKey || e.shiftKey || e.altKey,
      distance: start
        ? Math.hypot(e.clientX - start.x, e.clientY - start.y)
        : 0,
      selected: !!String(getSelection() || ""),
    });
    if (valid) {
      // In the visuals a sky click only wakes the controls. Leaving is Back to list, Esc or F,
      // so an album plays through as a story without a stray click ending it.
      if($playMode.get())wakeHud();
      else if(!$playMode.get()&&$player.get().playing)enterPlayMode();
      else goUp();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.target as Element)?.closest?.("textarea,select,input:not([type=range]),[contenteditable]:not([contenteditable=false])")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if(closeOverlay())return;
      if($playMode.get())backToTrackList();
      else if(parentRoute(location.pathname))goUp();
      return;
    }
    if (
      (e.target as Element).closest?.("input,textarea,select,[contenteditable]")
    )
      return;
    if ($playMode.get()) {
      const action = albumFocusKey(e, !!(e.target as Element)?.closest?.('input,textarea,select,button,a,[role=slider],[contenteditable]:not([contenteditable=false])') || !!document.querySelector('dialog[open]'));
      if (action) {
        e.preventDefault();
        if (action === 'toggle') toggle();
        else next(action === 'previous' ? -1 : 1);
        wakeHud();
        return;
      }
      if (FOCUS_MODE_ENABLED && e.key.toLowerCase() === "f" && !e.repeat) {
        e.preventDefault();
        exitPlayMode();
      } else wakeHud();
      return;
    }
    if (FOCUS_MODE_ENABLED && e.key.toLowerCase() === "f" && !e.repeat) {
      e.preventDefault();
      enterPlayMode();
    }
  });
  // Moving a pointer or using touch reveals the controls; focus mode only
  // ends through its exit control, Escape/F, navigation or a sky click.
  window.addEventListener("pointermove", () => {
    document.documentElement.classList.remove("home-asleep");
    if($playMode.get())wakeHud();
  }, {passive:true});
  for(const name of ["wheel","touchstart"] as const)
    window.addEventListener(name,()=>{
      if($playMode.get())wakeHud();
    },{passive:true});
  let previous = location.pathname;
  document.addEventListener("astro:before-preparation", ((
    e: Event & { navigationType?: string },
  ) => {
    previous = location.pathname;
    if (e.navigationType !== "traverse") pendingPrevious = previous;
    else pendingPrevious = null;
    exitPlayMode(false);
  }) as EventListener);
  let pendingPrevious: string | null = null;
  document.addEventListener("astro:page-load", () => {
    if (pendingPrevious !== null)
      history.replaceState(
        { ...history.state, skyPrevious: pendingPrevious },
        "",
      );
    pendingPrevious = null;
    syncMode();
  });
  let wasPlaying = false, previousContext = "";
  $player.subscribe((s) => {
    const started = s.playing && !wasPlaying;
    wasPlaying = s.playing;
    if ($playMode.get() && !canManualVisuals(currentTrack())) exitPlayMode(false);
    syncMode();
    const context=`${currentTrack()?.href}|${currentTrack()?.experience}`;
    const switched = context!==previousContext;
    // Transport changes preserve an explicitly chosen focus mode across releases.
    previousContext=context;
    // Enter on a fresh start, or when an already-playing player switches into an AV album.
    if (shouldEnterAV(s.playing, started, switched, $playMode.get(), currentTrack()?.experience) && !document.hidden && !document.querySelector(`${FORM_FIELDS},[data-audio-preview]`)) enterPlayMode();
    if($playMode.get()&&!s.playing&&!s.pending)wakeHud();
  });
  bindVisualDiscovery();
  // Keep the default menu visible throughout playback.
  document.documentElement.classList.remove("home-asleep");
  bindSkyHint();
}
function bindSkyHint() {
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const hint = document.createElement("div");
  hint.className = "sky-hint micro";
  hint.ariaHidden = "true";
  document.body.append(hint);
  let timer = 0;
  const hide = () => {
    clearTimeout(timer);
    hint.classList.remove("is-on");
    document.documentElement.classList.remove("over-sky");
  };
  addEventListener(
    "pointermove",
    (e) => {
      hide();
      if ($playMode.get() || location.pathname === "/" || !isSky(e.target)) return;
      const parent = parentRoute(location.pathname);
      if (!parent && !(location.pathname === "/" && $player.get().playing))
        return;
      hint.textContent =
        parent === "/"
          ? "← Home"
          : parent
            ? `← ${parent.slice(1).replace(/^./, (c) => c.toUpperCase())}`
            : "Focus · F";
      hint.style.transform = `translate(${Math.min(innerWidth - 110, e.clientX + 14)}px, ${Math.min(innerHeight - 40, e.clientY + 16)}px)`;
      timer = window.setTimeout(() => {
        hint.classList.add("is-on");
        document.documentElement.classList.add("over-sky");
      }, 400);
    },
    { passive: true },
  );
  document.addEventListener("pointerdown", hide, true);
  document.addEventListener("astro:after-swap", () => {
    document.body.append(hint);
    hide();
  });
}

function bindVisualDiscovery(){
  let lastInput=performance.now(),cueTimer=0,returnTimer=0,lastCueTrack='',returnAt=-Infinity;
  try{manualLeft=sessionStorage.getItem('visuals-manual-exit')==='1';}catch{}
  const input=(event:Event)=>{
    lastInput=performance.now();
    if(automaticFocus){automaticFocus=false;returnAt=lastInput;document.documentElement.classList.remove('visuals-drifting');document.documentElement.classList.add('visuals-returning');exitPlayMode(false);clearTimeout(returnTimer);returnTimer=window.setTimeout(()=>document.documentElement.classList.remove('visuals-returning'),650);if(event instanceof KeyboardEvent){event.preventDefault();event.stopImmediatePropagation();}}
  };
  for(const name of ['pointermove','pointerdown','keydown','wheel','scroll','touchstart'])window.addEventListener(name,input,{capture:true,passive:name!=='keydown'});
  document.addEventListener('click',event=>{if(performance.now()-returnAt<650){event.preventDefault();event.stopImmediatePropagation();}},{capture:true});
  document.addEventListener('visibilitychange',()=>{lastInput=performance.now();if(document.hidden&&automaticFocus)input(new Event('visibilitychange'));});
  $player.subscribe(state=>{
    if(currentTrack()?.experience !== 'audiovisual'){document.documentElement.classList.remove('visuals-cue');clearTimeout(cueTimer);return;}
    if(!state.playing||$playMode.get()||!state.id||state.id===lastCueTrack)return;
    lastCueTrack=state.id;let seen=false;try{seen=sessionStorage.getItem('visuals-cue-seen')==='1';sessionStorage.setItem('visuals-cue-seen','1');}catch{}
    if(!seen||manualLeft){document.documentElement.classList.add('visuals-cue');clearTimeout(cueTimer);cueTimer=window.setTimeout(()=>document.documentElement.classList.remove('visuals-cue'),6000);}
    lastInput=performance.now();
  });
  window.setInterval(()=>{
    const formOpen=Array.from(document.querySelectorAll<HTMLElement>(FORM_FIELDS)).some(el=>el.getClientRects().length>0&&!el.closest('[hidden],[inert]'));
    const blocked=formOpen||!!document.querySelector('dialog[open],[aria-expanded="true"],.volume-control.is-open')||!!document.activeElement?.closest('input,textarea,select,[contenteditable=true]')||/^\/(?:lab|worksheet|local|unreleased|sky|albums|writing-desk)(?:\/|$)/.test(location.pathname);
    if(performance.now()-lastInput>=20000&&canAutoVisuals({experience:currentTrack()?.experience,desktop:innerWidth>=1024&&matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(any-pointer:coarse)').matches,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,hidden:document.hidden,playing:$player.get().playing,focused:$playMode.get(),blocked,manualLeft})){
      document.documentElement.classList.add('visuals-drifting');automaticFocus=true;enterPlayMode();if(!$playMode.get()){automaticFocus=false;document.documentElement.classList.remove('visuals-drifting');}
    }
  },500);
}
