import initialTracks from "../../fixtures/playable-tracks.json";
import { useStore } from "@nanostores/preact";
import { $player, currentTrack, next, toggle, seek } from "../../lib/player";
import { time } from "../../lib/format";
import { chapterAt } from "../../lib/tracklist.mjs";
import { Progress } from "./Player";
import MixScrubber from "./MixScrubber";
export default function RoomNow() {
  const state = useStore($player),
    item = currentTrack();
  if (!item) return <div class="room-now" />;
  const queue = initialTracks.filter((track) => track.href === item.href);
  const successor = queue[queue.findIndex((track) => track.id === item.id) + 1];
  const chapter = chapterAt(item.tracklist || [], state.time);
  return (
    <section class="room-now" data-stage-exclude aria-label="Now playing">
      <a href={item.href}>
        <img
          src={item.artwork}
          width="160"
          height="160"
          alt={`${item.title} artwork`}
        />
      </a>
      <h2>{item.title}</h2>
      <p>{item.artist}</p>
      {chapter && (
        <p key={chapter.at} class="chapter-roll">
          {chapter.artist} — {chapter.title}
        </p>
      )}
      {item.kind === "mix" ? (
        <MixScrubber
          id={item.id}
          src={item.src}
          duration={item.duration}
          peaks={item.peaksUrl || null}
          tracklist={item.tracklist}
        />
      ) : (
        <div class="room-controls">
          <button
            class="icon-btn"
            onClick={() => next(-1)}
            aria-label="Previous track"
          >
            ‹
          </button>
          <button
            class="play-btn"
            onClick={toggle}
            aria-label={state.playing ? "Pause" : "Play"}
          >
            {state.playing ? "Ⅱ" : "▶"}
          </button>
          <button
            class="icon-btn"
            onClick={() => next(1)}
            aria-label="Next track"
          >
            ›
          </button>
          <Progress
            value={state.time}
            max={state.duration || item.duration}
            onPreview={() => {}}
            onCommit={seek}
          />
          <span class="micro">{time(state.time)}</span>
        </div>
      )}
      <p class="room-next">
        {item.kind === "mix" ? (
          <a href="/mixes">More mixes →</a>
        ) : successor ? (
          <span>Up next · {successor.title}</span>
        ) : (
          <a href="/music">More music →</a>
        )}
      </p>
    </section>
  );
}
