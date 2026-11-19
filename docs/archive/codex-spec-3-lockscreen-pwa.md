# Spec 3 — lock-screen playback and installable PWA

Implementation prompt for `personalsite`, prepared 1 November 2026. This is a
work specification, not a record of passing device tests.

## Start here: test iPhone playback first

Before changing the audio architecture or polishing install UI, test the current
site on a physical iPhone over HTTPS, both in Safari and after Add to Home Screen.
Start a track with a user gesture, lock the screen for at least two minutes, and
verify audible playback continues. Pause and resume using the lock screen and
headphone buttons. Repeat with a mix, including a chapter boundary while locked.
Record device, iOS version, browser/standalone mode and observed behavior.

Inspect the actual playback graph first. Routing an HTML audio element through
`createMediaElementSource()` and an `AudioContext` can expose playback to iOS
background suspension problems. Do not assume that suspending an analysis context
is safe when that context carries audible output. A historical WebKit issue
documents background AudioContext suspension; it is a risk to test, not proof of
the behavior of every current iPhone version.

This checkout currently uses one native `Audio` element in `src/lib/player.ts`.
Production visuals read precomputed data through the stage bridge; the
`OfflineAudioContext` uses found in `src/lab/` are separate analysis tools.
Preserve that native playback path. Do not introduce live audio analysis to meet
this spec. If a different checkout has an analysis graph, prioritize reliable
native playback and use existing score data for visuals.

If no physical iPhone is available, finish independent implementation and desktop
checks, but mark the iPhone gate **not tested**. Desktop WebKit, emulation and
synthetic Media Session events do not establish real lock-screen behavior. Do not
claim this spec is fully verified until device evidence exists.

## Existing code to inspect

- `src/lib/player.ts`: persistent audio, transport state, queue/chapter navigation,
  Media Session handlers and chapter metadata.
- `src/lib/tracklist.mjs`: chapter lookup and boundary behavior.
- `src/components/stage/runtime.ts` and `loader.ts`: rendering lifecycle,
  visibility, user motion preferences and route persistence.
- `src/lib/pwa.ts`, `src/pwa/worker.ts`, `src/pwa/policy.mjs` and
  `scripts/build-pwa.mjs`: install UI, worker generation and cache policy.
- `src/layouts/Shell.astro`, `public/icons/`, `tests/pwa.test.ts` and
  `scripts/check-pwa.mjs`: manifest integration, icons and existing checks.

Read repository instructions and inspect the working tree. Preserve unrelated
edits. Extend existing functionality rather than creating another player,
rendering loop or worker. Recheck these observations against the current code.

## Lock screen and headphone controls

1. Feature-detect Media Session capabilities. Bind supported actions once and
   tolerate unsupported actions individually. Route play, pause, previous, next,
   seek backward/forward and absolute seeking through existing player operations.
   Use existing queue/chapter semantics. Honor seek offsets, clamp positions and
   keep stale asynchronous play requests from restarting paused or replaced audio.
2. Keep `navigator.mediaSession.playbackState` aligned with actual transport
   events. A pending play promise must not falsely advertise confirmed playback.
   Handle native pauses, interruptions, errors and media end consistently.
3. Where supported, publish position state from the native media clock with a
   finite positive duration, valid playback rate and position within duration.
   Refresh on relevant transport/time/seek/duration events. Clear stale position
   state when no valid item exists. Do not add a high-frequency polling loop.
4. For a track, publish title, artist and artwork. In a mix, publish the current
   chapter's tune title and artist, with the mix title as album/context and mix
   artwork. Before a usable chapter, or with missing fields, use sensible mix
   metadata. Never display `undefined` or stale metadata from a prior item.
5. Update mix metadata on time events and forward/backward seeks, including while
   hidden. Resolve chapters from the audio clock, independently of the visual
   loop. Keep lock-screen duration and seek positions on the full mix timeline;
   changing the displayed tune must not reload audio or reset time.
6. Verify actual lock-screen and headset behavior on devices. The operating
   system decides which controls appear; document unsupported actions and any
   delayed metadata updates caused by background execution limits.

## Battery: stop drawing while hidden

- On `document.hidden`, cancel scheduled animation frames and stop visual drawing
  and expensive visual computation. Audit secondary loops, timers, resize callbacks
  and bridge subscriptions that can draw outside the main loop.
- Do not pause playback, clear its source, suspend its output path, or stop
  chapter metadata/transport updates when hiding the page.
- On return, resume at most one rendering loop when motion preferences and other
  render conditions permit. Reset frame timing and sample the current audio clock
  and score. Do not replay missed animation frames or old cue bursts.
- Preserve manual animation pause and reduced-motion preferences across lock,
  unlock and route changes. Repeated visibility changes must not accumulate
  listeners or loops. Account for page restoration where applicable.
- Verify application render calls stop; browser throttling of animation frames
  alone is insufficient evidence. Do not promise a measured battery improvement
  without measuring it.

## Installable site and streaming policy

- Verify a valid linked manifest with a stable app identity, name/short name,
  start URL, scope, standalone display, theme/background colors and working app
  icons, including suitable maskable and Apple touch icons.
- Retain the existing HTTPS service-worker flow and supported install prompt.
  Show concise Share → Add to Home Screen guidance on iPhone when appropriate;
  hide installation UI when already installed. Preserve the site's visual style.
- Cache only the approved site shell/assets within the existing offline budget.
  Audio must never enter precache or runtime Cache Storage. Preserve network-only
  handling before broader routes for audio/video destinations, known media paths
  and every request carrying a `Range` header, including cross-origin media and
  extensionless audio requests identified by destination.
- Do not fetch entire audio files for offline use, synthesize partial responses,
  add a range-response cache plugin or proxy audio through cached responses.
  This policy concerns application/service-worker caching; it does not claim to
  disable the browser's native streaming buffer or HTTP cache.
- Verify the origin/CDN actually supports seeking: a range request must reach the
  server and return valid partial content with appropriate range headers. Cache
  exclusion alone does not guarantee seeking. Test an unbuffered seek with the
  worker controlling the page.
- Offline browsing should explain that music requires a connection. Worker
  updates must preserve the current listening session; retain the existing
  deferred activation policy without forced reloads.

## Verification and delivery

Add focused regression coverage for uncovered behavior: chapter metadata at
boundaries and after backward seeks, transport/position state, invalid duration,
unsupported Media Session actions, hidden rendering and media/range cache
exclusions. Reuse the established test harness. Run `pnpm test`, `pnpm check`,
the preview build and the relevant existing PWA checks. Use the repo's Node
launcher where required; verify how each check is invoked before running it.

Record the following manual matrix with pass/fail/not tested and evidence:

| Surface | Required checks |
| --- | --- |
| Physical iPhone Safari | Two-minute lock playback; headset and lock-screen pause/resume; mix chapter change; unlock without visual catch-up |
| Physical iPhone home-screen app | Same playback checks; install/launch; persisted motion preferences |
| Android Chrome, browser and installed | Playback controls, mix metadata, install/launch, seeking |
| Desktop supported browser | Transport and chapter regressions, repeated hide/show and navigation, one visual loop |
| Worker-controlled HTTPS build | No audio/range entries in app caches; unbuffered seek; offline shell/message; update without disrupting playback |

Use an HTTPS deployment or a device-accessible HTTPS test setup already authorized
for the project. Do not publish a new deployment solely because this spec exists.
Provide changed files, automated check results, device results and outstanding
limitations. Separate automated evidence from real hardware observations.

## Reference material

- [Media Session specification](https://www.w3.org/TR/mediasession/) — action,
  metadata, playback and position state contracts; platform UI remains optional.
- [WebKit background AudioContext issue](https://bugs.webkit.org/show_bug.cgi?id=237878)
  — historical regression evidence motivating the physical iPhone gate.
