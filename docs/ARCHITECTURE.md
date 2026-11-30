# Personal site architecture

Current implementation, 30 November 2026, after plan 51. Older specifications are preserved in `docs/history/`; they describe earlier milestones and proposals, not additional runtime requirements. `claude-prompt-codex-NEXT.md` at the root controls the remaining local work. Decisions and release operations remain in `DECISIONS.md` and `LAUNCH.md`.

## Application and content

Astro builds static pages. Preact owns the persistent native-audio player; Nanostores exposes playback and UI state. Internal navigation retains the player and one Three.js stage through Astro transitions. Music comes from the checked-in showcase snapshot plus explicit catalogue edits. Mix metadata and confirmed chapters belong to this repository. Audio streams separately and is never bundled into offline browsing.

`src/lib/player.ts` owns audio intent, generation guards, seeking, ordered release context, next/previous and shuffle. Audiovisual tracks keep their album order even when public audio shuffle is enabled. A release action supplies `releaseHref` so tracks shared by multiple releases resolve in the intended album.

## One scene and one camera

`src/components/stage/loader.ts` lazily launches `runtime.ts`; `scene.ts` constructs the body, seeded particle geometry and postprocessing. The app communicates with the stage through `src/lib/stage-bridge.ts`: native playback position, analysis windows, route/UI state, metadata and exclusion rectangles. The renderer does not own the audio clock.

The runtime composes contributions, then applies `CameraRig` and `boundedFraming`. Framing keeps the globe inside the viewport and reserves navigation/caption space. It starts at the correct first-frame pose, retains velocity through target changes and respects reduced motion. Route-specific posters cover initial loading. Text and controls contribute small measured exclusion rectangles; contained storyboard previews do not inherit page-wide masks.

`PathHandoff` and the runtime's `requestHandoff()` carry live scene paths. There is one globe. Previous-frame snapshot/crossfade render targets have been removed. Title grains are drawn independently after postprocessing, so scene handoffs do not freeze text or introduce a second planet.

## Calm audio and Vũ

Plan 51 removed public visual shuffle. Ordinary tracks keep the calm centred globe, stars, slow dust and gentle score modulation. They cannot enter focus mode through the dock, F or idle discovery; non-AV playback leaves focus mode. The old `data-public-visuals` setting no longer selects a runtime branch.

Vũ is the only audiovisual album. The music-grid cover and **Watch the album** release button start its first track with ordered release context. Private album stories drive section looks, the director, devices, particles, weather, modulation and the album arc. Runtime loading validates the story and accepts only album-arc stories as visual directors. Development preview controls remain available for authoring.

Plans 52–55 (GPU particle momentum, track worlds, album story and living faces) are pending. The current free-grain path is stateless; do not describe the reference demo or those proposals as shipped behavior.

## Titles and controls

`inscription-player.ts`, `inscriptions.ts` and title layout/session modules own particle titles. A track inscription contains its name only and forms once per track in the session. Focus gates the glyph contribution; DOM captions remain the accessible fallback. The lower-left transport wakes on sky interaction. Back to list, Escape and F leave focus. A dock caption swaps text after its outgoing fade, keeping one mounted title.

## Local authoring

Development-only integrations inject Worksheet, Storyboard, Writing, Cues, surfaces, weather and photo review routes. The storyboard at `/lab/storyboard?album=vu` is the single Vũ review surface. Its listening notes live in `.local-tracks/authoring/listening-notes-vu.json`, handled by `src/lab/listening-notes.ts` and `scripts/listening-notes.mjs`. They must not be edited by automated visual work or exposed in `dist/`.

The private studio library tracks recordings, chosen versions and album order. Worksheet publication is explicit. Working files and local authoring do not automatically become public content. `docs/history/STUDIO-VERSIONS.md` retains the detailed historical workflow; `HOW-TO-USE.md` describes current tools.

## PWA and publishing

`src/pwa/worker.ts` uses Workbox with a bounded precache and explicit exclusions for audio, private/local routes and optional scene runtime. Updates accept `SKIP_WAITING`; the app update path activates new builds promptly. Offline navigation uses the shared route policy. `scripts/check-pwa.mjs` verifies the built worker, manifest, headers, icons and cache budget.

The build prepares public fixtures and generated public content, verifies media provenance and then builds Astro. Post-build checks cover private-data exclusions, coming-soon behavior, copy, metadata, links, CSP and PWA output. The GitHub workflow runs checks/tests before an explicitly dispatched deployment; local work here does not push or deploy. Existing publication scripts remain the release mechanism.

## Superseded specifications

- The original v1 non-goals excluded immersive playback, beat response and mix ingest; these are now implemented.
- Public section shuffle, reroll/haze selection and focus on ordinary audio have been retired by plan 51.
- Frozen arrivals and snapshot blending were removed in plan 48; no old specification authorizes restoring them.
- A separately implemented visual system, unfinished phase-2 milestones and old editor routes in the roadmap are historical context. Current runtime and explicit decisions take precedence.
- GPU momentum, worlds and per-world face families remain planned work, not existing features.
