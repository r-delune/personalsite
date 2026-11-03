/** The disclosure clock is independent of audio and rendering clocks. */
export function playerDisclosure(
  change: (expanded: boolean) => void,
  clock = { set: (fn: () => void, ms: number) => setTimeout(fn, ms), clear: (id: ReturnType<typeof setTimeout>) => clearTimeout(id) },
) {
  let expanded = false, hovered = false, focused = false, scrubbing = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => { if (timer !== undefined) clock.clear(timer); timer = undefined; };
  const set = (value: boolean) => { expanded = value; change(value); };
  const open = () => { cancel(); set(true); };
  const leave = () => {
    cancel();
    timer = clock.set(() => { if (!hovered && !focused && !scrubbing) set(false); }, 1500);
  };
  return {
    hover(value: boolean) { hovered = value; value ? open() : leave(); },
    focus(value: boolean, reveal = true) { focused = value; if (value) { cancel(); if (reveal) open(); } else leave(); },
    scrub(value: boolean) { scrubbing = value; value ? open() : leave(); },
    toggle() { cancel(); set(!expanded); },
    close() { cancel(); set(false); },
    dismiss() {
      if(scrubbing)return;
      cancel();hovered=false;focused=false;set(false);
    },
    dispose: cancel,
  };
}
