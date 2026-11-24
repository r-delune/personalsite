import {
  $player,
  playTrack,
  pause,
  registerDevMedia,
  devAudioElement,
  type MediaItem,
} from "./player";

let stopWatch: (() => void) | undefined;
export function stopAlbumWatch() {
  stopWatch?.();
}

export async function watchAlbum(tracks: MediaItem[], crossfadeSeconds = 4, windows?: {start:number;end:number;fade?:number}[]) {
  if (!import.meta.env.DEV || !tracks.length) return;
  stopAlbumWatch();
  tracks.forEach(registerDevMedia);
  const audio = devAudioElement();
  if (!audio) return;
  let armed = false,
    stopped = false,
    transition = false,
    index = 0,
    frame = 0,
    tail: HTMLAudioElement | undefined;
  let unsubscribe = () => {};
  const cleanup = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    tail?.pause();
    tail = undefined;
    audio.volume = $player.get().volume;
    unsubscribe();
    stopWatch = undefined;
  };
  const stop = () => {
    cleanup();
    pause();
  };
  unsubscribe = $player.subscribe((state) => {
    if (!armed || stopped || transition) return;
    if (
      (state.id && state.id !== tracks[index].id) ||
      state.phase === "paused" ||
      state.phase === "error"
    )
      cleanup();
  });
  stopWatch = stop;
  await playTrack(tracks[0].id, windows?.[0]?.start??0, tracks[0].href);
  if (stopped) return;
  armed = true;
  if (!$player.get().playing) {
    cleanup();
    throw Error($player.get().error || "Press Play to start the album.");
  }
  async function tick() {
    if (stopped) return;
    const remaining = (windows?.[index]?.end??audio!.duration) - audio!.currentTime;
    const fadeSeconds=windows?.[index]?.fade??crossfadeSeconds;
    if (index === tracks.length - 1 && (audio!.ended||remaining<=0)) {
      cleanup();
      pause();
      return;
    }
    if (
      !transition &&
      audio!.readyState >= 3 &&
      remaining > 0 &&
      remaining <= Math.max(.05,fadeSeconds) &&
      index + 1 < tracks.length
    ) {
      transition = true;
      if(fadeSeconds===0){index++;await playTrack(tracks[index].id,windows?.[index]?.start??0,tracks[index].href);transition=false;if(!stopped)frame=requestAnimationFrame(()=>void tick());return;}
      const previous = tracks[index],
        start = audio!.currentTime;
      tail = new Audio(previous.src);
      tail.preload = "auto";
      tail.volume = 0;
      tail.muted = $player.get().muted;
      try {
        tail.currentTime = start;
        await tail.play();
        if (stopped) {
          tail?.pause();
          return;
        }
        tail.volume = $player.get().volume;
        audio!.volume = 0;
        index++;
        await playTrack(tracks[index].id, windows?.[index]?.start??0, tracks[index].href);
        if (stopped) {
          tail?.pause();
          return;
        }
        if ($player.get().phase === "error") throw Error($player.get().error);
        const began = performance.now(),
          length = Math.max(
            0.25,
            Math.min(fadeSeconds, tail.duration - tail.currentTime),
          );
        await new Promise<void>((resolve) => {
          const fade = () => {
            if (stopped) {
              resolve();
              return;
            }
            const progress = Math.min(
                1,
                (performance.now() - began) / (length * 1000),
              ),
              state = $player.get();
            if (!state.playing || state.id !== tracks[index].id) {
              cleanup();
              resolve();
              return;
            }
            audio!.volume = state.volume * progress;
            if (tail) {
              tail.volume = state.volume * (1 - progress);
              tail.muted = state.muted;
            }
            if (progress < 1) frame = requestAnimationFrame(fade);
            else resolve();
          };
          fade();
        });
      } catch (error) {
        cleanup();
        pause();
        window.dispatchEvent(
          new CustomEvent("album-watch-error", {
            detail: error instanceof Error ? error.message : String(error),
          }),
        );
        return;
      }
      tail?.pause();
      tail = undefined;
      transition = false;
    }
    if (!stopped) frame = requestAnimationFrame(() => void tick());
  }
  frame = requestAnimationFrame(() => void tick());
}

/** 20s tail + 24s head - 4s overlap = 40s per join, then cut to next join. */
export function watchHandovers(tracks:MediaItem[]){
 const queue:MediaItem[]=[],windows:{start:number;end:number;fade:number}[]=[];
 for(let i=0;i<tracks.length-1;i++){
  queue.push(tracks[i],tracks[i+1]);
  windows.push({start:Math.max(0,tracks[i].duration-20),end:tracks[i].duration,fade:4},{start:0,end:Math.min(24,tracks[i+1].duration),fade:0});
 }
 return watchAlbum(queue,4,windows);
}
