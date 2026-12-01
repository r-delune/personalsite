# Personal site architecture

Current local implementation, 1 December 2026, after the plan-56 checkpoint. These local commits have not been pushed or deployed. Older specifications are preserved in `docs/history/`; they describe earlier milestones and proposals, not additional runtime requirements. `claude-prompt-codex-NEXT.md` at the root controls the remaining local work. Decisions and release operations remain in `DECISIONS.md` and `LAUNCH.md`.

## Application and content

Astro builds static pages. Preact owns the persistent native-audio player; Nanostores exposes playback and UI state. Internal navigation retains the player and one Three.js stage through Astro transitions. Music comes from the checked-in showcase snapshot plus explicit catalogue edits. Mix metadata and confirmed chapters belong to this repository. Audio streams separately and is never bundled into offline browsing.

`src/lib/player.ts` owns audio intent, generation guards, seeking, ordered release context, next/previous and shuffle. Audiovisual tracks keep their album order even when public audio shuffle is enabled. A release action supplies `releaseHref` so tracks shared by multiple releases resolve in the intended album.

## One scene and one camera

`src/components/stage/loader.ts` lazily launches `runtime.ts`; `scene.ts` constructs the body, seeded particle geometry and postprocessing. The app communicates with the stage through `src/lib/stage-bridge.ts`: native playback position, analysis windows, route/UI state, metadata and exclusion rectangles. The renderer does not own the audio clock.

The runtime composes contributions, then applies `CameraRig` and `boundedFraming`. Framing keeps the globe inside the viewport and reserves navigation/caption space. It starts at the correct first-frame pose, retains velocity through target changes and respects reduced motion. Route-specific posters cover initial loading. Text and controls contribute small measured exclusion rectangles; contained storyboard previews do not inherit page-wide masks.

`PathHandoff` and the runtime's `requestHandoff()` carry live scene paths around one main globe. Adjacent Vũ tracks can retain GPU particle position/velocity textures and the last picture level. Snow adds an intentional small, dim distant globe masked against the main disc. Title grains remain independent of scene handoffs. The live handoff does not use a previous-frame snapshot.

## Calm audio and Vũ

Browse views and mixes keep the calm centred globe, stars, slow dust and gentle score modulation. Plan 57 restores explicit Visuals and F entry for ordinary songs, using seeded single-world improvs with session contrast. Idle auto-entry stays audiovisual-only. The old public section shuffle is not used.

Vũ is the only audiovisual album. The music-grid cover and **Watch the album** release button start its first track with ordered release context. Private album stories drive section looks, the director, devices, particles, weather, modulation and the album arc. Runtime loading validates authored album stories and explicit ordinary-song improvs. Ordinary improvs run only in storyboard focus. Development preview controls remain available for authoring.

Plan 52 supplies GPU momentum through `particle-runtime.ts` and `particles/*`. Plan 53 adds six track worlds and section intensity. Plan 54 adds album controls, preloading, timed openings/endings, a carried particle state and an ordinal intensity arc. Preloading is not sample-accurate gapless audio. Plan 56 adds counted Snow births, a native-grid pulse and six late reveals. Existing face techniques remain. The technique catalogue and optional new living-face families are the remaining plan-59 work, and no existing technique may be deleted or retired.

## Titles and controls

`inscription-player.ts`, `inscriptions.ts` and title layout/session modules own particle titles. A track inscription contains its name only and forms once per track in the session. Focus gates the glyph contribution; DOM captions remain the accessible fallback. The lower-left transport wakes on sky interaction. Back to list, Escape and F leave focus. A dock caption swaps text after its outgoing fade, keeping one mounted title.

## Local authoring

Development-only integrations inject Worksheet, Storyboard, Writing, Cues, surfaces, weather and photo review routes. The storyboard at `/lab/storyboard?album=vu` is the single Vũ review surface. Its listening notes live in `.local-tracks/authoring/listening-notes-vu.json`, handled by `src/lab/listening-notes.ts` and `scripts/listening-notes.mjs`. They must not be edited by automated visual work or exposed in `dist/`. The same no-write rule protects `worlds-vu.json` and `inputs/catalogue-edits.json`. Improv locks use `inputs/improv-worlds.json`. Snow/pulse/reveal controls use the separate private `narrative-vu.json` store. All private stories remain below 8 KiB.

The private studio library tracks recordings, chosen versions and album order. Worksheet publication is explicit. Working files and local authoring do not automatically become public content. `docs/history/STUDIO-VERSIONS.md` retains the detailed historical workflow; `HOW-TO-USE.md` describes current tools.

## PWA and publishing

`src/pwa/worker.ts` uses Workbox with a bounded precache and explicit exclusions for audio, private/local routes and optional scene runtime. Updates accept `SKIP_WAITING`; the app update path activates new builds promptly. Offline navigation uses the shared route policy. `scripts/check-pwa.mjs` verifies the built worker, manifest, headers, icons and cache budget.

The build prepares public fixtures and generated public content, verifies media provenance and then builds Astro. Post-build checks cover private-data exclusions, coming-soon behavior, copy, metadata, links, CSP and PWA output. The GitHub workflow runs checks/tests before an explicitly dispatched deployment; local work here does not push or deploy. Existing publication scripts remain the release mechanism.

## Superseded specifications

- The original v1 non-goals excluded immersive playback, beat response and mix ingest; these are now implemented.
- Plan 51 disabled public section shuffle. Plan 57 later restored explicit focus entry through considered improvs. Existing techniques remain in code when they are not scheduled.
- The live handoff no longer relies on frozen arrivals or snapshot blending. Current instructions require retaining visual techniques and treating off as not scheduled.
- A separately implemented visual system, unfinished phase-2 milestones and old editor routes in the roadmap are historical context. Current runtime and explicit decisions take precedence.
- GPU momentum, worlds, narrative boundaries and reveals are implemented locally. The additive face families await plan 59 E and Brian's selection.

Plan 59 adds `techniques.ts` as the stable catalogue and executable driver registry, `technique-plan.ts` for seeded native-time moments and `technique-runtime.ts` for explicit section/Solo overlays. The existing storyboard owns the catalogue and export controls. Only `technique-status.json` and `techniques-vu.json` store its choices. `living-face.ts` and `living-face-glsl.ts` add five optional face families without changing existing defaults. Off techniques stay selectable. Full browser/cost certification is recorded separately in `CODEX-ONE-PASS.md`.
