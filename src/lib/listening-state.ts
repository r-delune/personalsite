/** Browser-independent rules used by sky navigation and storyboard. */
export function shouldEnterAV(playing: boolean, started: boolean, switched: boolean, focused: boolean, experience?: string) {
  return playing && !focused && experience === 'audiovisual' && (started || switched);
}
export const SKY_EXCLUSIONS =
  "a,button,input,select,textarea,label,summary,dialog,video,audio,img,svg,figure,p,h1,h2,h3,h4,li,dt,dd,table,pre,code,blockquote,[role=slider],[role=button],[contenteditable],[data-stage-exclude],[data-no-sky],.player,.play-hud,.topbar,.site-footer,.toast-host";
export function parentRoute(path: string): string | null {
  const parts = path.replace(/\/+$/, "").split("/").filter(Boolean);
  if (!["music", "mixes", "writing", "work"].includes(parts[0])) return null;
  return parts.length === 1 ? "/" : parts.length === 2 ? `/${parts[0]}` : null;
}
export function skyGesture(input: {
  excluded: boolean;
  ownText?: boolean;
  button: number;
  modified: boolean;
  distance: number;
  selected: boolean;
}) {
  return (
    !input.excluded &&
    !input.ownText &&
    input.button === 0 &&
    !input.modified &&
    input.distance < 6 &&
    !input.selected
  );
}
export function canAutoStoryboard(input: {
  home: boolean;
  playing: boolean;
  focused: boolean;
  reduced: boolean;
  overlay: boolean;
  contentFocused: boolean;
  hasForm: boolean;
  idleMs: number;
  sinceExitMs: number;
}) {
  return (
    input.home &&
    input.playing &&
    input.focused &&
    !input.reduced &&
    !input.overlay &&
    !input.contentFocused &&
    !input.hasForm &&
    input.idleMs >= 10000 &&
    input.sinceExitMs >= 60000
  );
}
export interface ToastEntry {
  id: string;
  text: string;
  tone?: "info" | "error";
  action?: { label: string; run: () => void };
}
/** Repeats replace in place; two messages fit above the capsule. */
export function enqueueToast(
  queue: ToastEntry[],
  entry: ToastEntry,
): ToastEntry[] {
  const next = [...queue.filter((item) => item.id !== entry.id), entry];
  return next.filter(
    (item, i) => item.tone === "error" || i >= next.length - 2,
  );
}
