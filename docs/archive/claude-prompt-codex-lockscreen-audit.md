# Codex prompt: lock-screen and installed-app audit (small)

_Written by Claude, 2026-11-01, for Brian._

## Why

Most of this is already built: native audio without Web Audio binding (D-032/D-043), Media Session metadata with mix chapters, play/pause/prev/next/seekto handlers, a Workbox service worker that excludes audio (`src/pwa/policy.mjs`), and the render loop pausing on `visibilitychange`. This pass closes the remaining gaps and proves the result on real phones.

## Prompt

```
Read SPEC.md (§ player, PWA), DECISIONS.md, src/lib/player.ts, src/pwa/*, src/lib/pwa.ts and
src/components/stage/runtime.ts (visibility handling) first. Record decisions as the next D-0xx entries.

1. Media Session gaps:
   - Artwork: provide 96, 192 and 512 px square sizes with type, generated at build from the existing cover
     pipeline, instead of one unsized src.
   - setPositionState: on load, play, pause, seek and rate change, and at most every 5 s while playing.
     Never per frame. Guard NaN/Infinity durations. Clear it when nothing is active.
   - seekbackward/seekforward handlers: 10 s for tracks, 30 s for mixes; respect details.seekOffset.
   - Check what previoustrack/nexttrack do in a mix. With confirmed chapters, they should go to the
     previous/next chapter (previous restarts the current chapter if more than 3 s in). Otherwise they move
     through the queue. Unconfirmed suggested cue times never count as chapters.
   - Metadata update at chapter changes stays debounced (existing metadataKey logic).
2. Hidden page: confirm the stage stops rendering when hidden and resumes in sync with the native clock with
   no catch-up animation, and that audio is unaffected. Add a test if one doesn't exist.
3. Installed app: confirm the manifest has maskable icons, a standalone display, theme colours for light and
   dark, and a "Play featured" shortcut. Add whatever is missing. iOS: apple-touch-icon and status-bar style.
4. Real-device checklist. Brian runs it, so write it as a checklist in LAUNCH.md: iPhone Safari and installed
   app, Android Chrome and installed app. Lock the screen for 10 minutes during a mix; check headphone
   play/pause and next/previous, lock-screen scrubbing, chapter title on the lock screen, the silent switch
   on iPhone, and that the PWA update does not interrupt playback.
5. Fix README.md's stale statement that Media Session and mix import are outstanding.
`node scripts/test.mjs`, `pnpm check` and `pnpm build` (including check-pwa) must pass.
```
