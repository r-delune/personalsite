/** Album navigation uses the selected release's queue, never catalogue IDs. */
export type StoryTrack = { id: string; title: string; href: string; duration: number };
export function albumSegments<T extends StoryTrack>(queue: T[], id: string, time: number, duration: number) {
  const current = queue.findIndex(track => track.id === id);
  return queue.map((track, index) => ({
    track, index,
    state: index < current ? 'played' : index === current ? 'current' : 'upcoming',
    fraction: index < current ? 1 : index === current && duration > 0 ? Math.max(0, Math.min(1, time / duration)) : 0,
    // Explicit zero avoids playTrack's same-track toggle/resume contract.
    target: { id: track.id, position: 0, href: track.href },
  }));
}
export function albumFocusKey(event: {key:string;code?:string;repeat?:boolean;defaultPrevented?:boolean;altKey?:boolean;ctrlKey?:boolean;metaKey?:boolean;shiftKey?:boolean}, blocked: boolean) {
  if (blocked || event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  if (event.key === 'ArrowLeft') return 'previous';
  if (event.key === 'ArrowRight') return 'next';
  if (event.key === ' ' || event.code === 'Space') return 'toggle';
  return null;
}
