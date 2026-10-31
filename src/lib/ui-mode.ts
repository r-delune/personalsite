import { atom } from "nanostores";
import { navigate } from "astro:transitions/client";
import {
  routePose,
  stageWriter,
  refreshExclusions,
  type UIMode,
} from "./stage-bridge";
import { $player, currentTrack, playTrack } from "./player";
import initialTracks from "../fixtures/playable-tracks.json";
import {
  SKY_EXCLUSIONS,
  parentRoute,
  skyGesture,
  canAutoStoryboard,
} from "./listening-state";
export const $ui = atom<UIMode>("browse");
export const $playMode = atom(false);
export const $hudAwake = atom(false);
export const STORYBOARD_AUTO = true;
const FORM_FIELDS =
  "main input:not([type=range]):not([type=button]):not([type=hidden]),main textarea,main select";
export const STORY_SHOTS = [
  "storyboard-0",
  "storyboard-1",
  "storyboard-2",
] as const;
let bound = false,
  sleepTimer = 0,
  shotTimer = 0,
  pauseTimer = 0;
let lastInput = 0,
  lastExit = -Infinity,
  shot = 0;
let restoreFocus: HTMLElement | null = null;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const featuredTrackId = () => initialTracks[0]?.id;
let modeAnimations: Animation[] = [];
function setMode(mode: UIMode) {
  const changed = $ui.get() !== mode;
  const previousArt =
    changed && mode === "listen"
      ? document.querySelector(".room-cover img")?.getBoundingClientRect()
      : null;
  const previousShelf =
    changed && mode === "listen"
      ? document.querySelector(".room-shelf")?.getBoundingClientRect()
      : null;
  if (changed) {
    modeAnimations.forEach((animation) => animation.cancel());
    modeAnimations = [];
  }
  if (changed && mode === "listen") {
    const active = document.activeElement as HTMLElement | null;
    if (active?.closest(".room-featured")) {
      const keyboard = active.matches(":focus-visible");
      active.blur();
      if (keyboard)
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>(".room-now button")
            ?.focus({ preventScroll: true }),
        );
    }
  }
  $ui.set(mode);
  document.documentElement.dataset.ui = mode;
  stageWriter.ui(mode);
  stageWriter.route(
    mode === "storyboard"
      ? STORY_SHOTS[shot]
      : mode === "listen"
        ? "listen"
        : routePose(location.pathname),
  );
  refreshExclusions();
  if (changed && mode === "listen" && !reduced())
    requestAnimationFrame(() => {
      if ($ui.get() !== "listen") return;
      const art = document.querySelector<HTMLElement>(".room-now img");
      if (art && previousArt) {
        const rect = art.getBoundingClientRect();
        if (rect.width && rect.height)
          modeAnimations.push(
            art.animate(
              [
                {
                  transformOrigin: "top left",
                  transform: `translate(${previousArt.left - rect.left}px,${previousArt.top - rect.top}px) scale(${previousArt.width / rect.width},${previousArt.height / rect.height})`,
                },
                { transformOrigin: "top left", transform: "none" },
              ],
              { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" },
            ),
          );
      }
      const shelf = document.querySelector<HTMLElement>(".room-shelf");
      if (shelf && previousShelf)
        modeAnimations.push(
          shelf.animate(
            [
              {
                transform: `translateY(${previousShelf.top - shelf.getBoundingClientRect().top}px)`,
              },
              { transform: "none" },
            ],
            { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" },
          ),
        );
    });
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
      document
        .querySelector(".play-hud-controls")
        ?.contains(document.activeElement)
    )
      return wakeHud();
    $hudAwake.set(false);
    document.documentElement.classList.add("hud-asleep");
  }, 3000);
}
export function enterPlayMode() {
  if (
    $playMode.get() ||
    document.querySelector("dialog[open]") ||
    document.querySelector(FORM_FIELDS)
  )
    return;
  const active = document.activeElement as HTMLElement | null;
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
  if (!reduced())
    shotTimer = window.setInterval(() => {
      if (!document.hidden && $player.get().playing) {
        shot = (shot + 1) % STORY_SHOTS.length;
        stageWriter.route(STORY_SHOTS[shot]);
      }
    }, 26000);
}
export function exitPlayMode() {
  if (!$playMode.get()) return;
  clearInterval(shotTimer);
  clearTimeout(sleepTimer);
  clearTimeout(pauseTimer);
  document.documentElement.classList.remove("hud-asleep");
  $playMode.set(false);
  $hudAwake.set(false);
  lastExit = performance.now();
  lastInput = lastExit;
  document
    .querySelectorAll<HTMLElement>("main,.rail,.topbar,.site-footer")
    .forEach((el) => (el.inert = false));
  syncMode();
  if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true });
  restoreFocus = null;
}
export function togglePlayMode() {
  if ($playMode.get()) exitPlayMode();
  else enterPlayMode();
}
export function playModeToggle() {
  const id = currentTrack()?.id ?? featuredTrackId();
  if (id) void playTrack(id);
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
  lastInput = performance.now();
  syncMode();
  let down: { x: number; y: number; button: number } | null = null;
  document.addEventListener(
    "pointerdown",
    (e) => {
      lastInput = performance.now();
      down = { x: e.clientX, y: e.clientY, button: e.button };
    },
    { capture: true, passive: true },
  );
  document.addEventListener("click", (e) => {
    const start = down;
    down = null;
    const target = e.target as Element;
    const dialog = document.querySelector("dialog[open]");
    const volume = document.querySelector(".volume-control.is-open");
    if (
      (dialog && (target === dialog || !dialog.contains(target))) ||
      (volume && !volume.contains(target))
    ) {
      closeOverlay();
      return;
    }
    if (e.defaultPrevented || !(e.target instanceof Element)) return;
    if (
      $playMode.get() &&
      e.target.closest(".play-hud-controls,.play-hud button,.progress")
    )
      return;
    const valid = skyGesture({
      excluded: $playMode.get() ? false : !isSky(e.target),
      button: start?.button ?? e.button,
      modified: e.metaKey || e.ctrlKey || e.shiftKey || e.altKey,
      distance: start
        ? Math.hypot(e.clientX - start.x, e.clientY - start.y)
        : 0,
      selected: !!String(getSelection() || ""),
    });
    if (valid) goUp();
  });
  document.addEventListener("keydown", (e) => {
    lastInput = performance.now();
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") {
      e.preventDefault();
      goUp();
      return;
    }
    if (
      (e.target as Element).closest?.("input,textarea,select,[contenteditable]")
    )
      return;
    if ($playMode.get()) {
      if (e.code === "Space" && !currentTrack()) playModeToggle();
      if (
        e.key === "Tab" ||
        e.code === "Space" ||
        e.key.startsWith("Arrow") ||
        "jlm".includes(e.key.toLowerCase())
      )
        wakeHud();
      else exitPlayMode();
      return;
    }
    if (e.key.toLowerCase() === "f" && !e.repeat) {
      e.preventDefault();
      enterPlayMode();
    }
  });
  let anchor = { x: 0, y: 0 };
  $playMode.subscribe((on) => {
    if (on) anchor = lastPointer;
  });
  let lastPointer = { x: 0, y: 0 };
  window.addEventListener(
    "pointermove",
    (e) => {
      lastPointer = { x: e.clientX, y: e.clientY };
      lastInput = performance.now();
      if (
        $playMode.get() &&
        Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) > 10
      )
        exitPlayMode();
    },
    { passive: true },
  );
  for (const name of ["wheel", "touchstart"] as const)
    window.addEventListener(
      name,
      () => {
        lastInput = performance.now();
        exitPlayMode();
      },
      { passive: true },
    );
  let previous = location.pathname;
  document.addEventListener("astro:before-preparation", ((
    e: Event & { navigationType?: string },
  ) => {
    previous = location.pathname;
    if (e.navigationType !== "traverse") pendingPrevious = previous;
    else pendingPrevious = null;
    exitPlayMode();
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
    lastInput = performance.now();
  });
  $player.subscribe((s) => {
    syncMode();
    clearTimeout(pauseTimer);
    if ($playMode.get() && !s.playing && !s.pending)
      pauseTimer = window.setTimeout(
        exitPlayMode,
        s.phase === "ended" ? 0 : 2000,
      );
  });
  window.setInterval(() => {
    if (!STORYBOARD_AUTO || $playMode.get()) return;
    const active = document.activeElement;
    if (
      canAutoStoryboard({
        home: location.pathname === "/",
        playing: $player.get().playing,
        focused: document.hasFocus() && !document.hidden,
        reduced: reduced(),
        overlay: !!document.querySelector(
          "dialog[open],.volume-control.is-open",
        ),
        contentFocused: !!active?.closest("main,.player,.rail,.topbar"),
        hasForm: !!document.querySelector(FORM_FIELDS),
        idleMs: performance.now() - lastInput,
        sinceExitMs: performance.now() - lastExit,
      })
    )
      enterPlayMode();
  }, 1000);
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
      if ($playMode.get() || !isSky(e.target)) return;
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
