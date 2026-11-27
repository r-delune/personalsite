# Music-driven planet visuals: architecture, intent, and next decisions

Prepared 3 November 2026. This describes the current local working tree, including an experimental surface-effects revision. It is a handoff for investigation and adaptation, not a claim that the artistic direction or device performance is finished. Nothing from this chat has been deployed.

## 1. What Brian is trying to achieve

The site is a personal home for music, mixes, software work and biography. Listening should feel like entering a coherent, living world. The central moon/planet is the visual anchor. Its changes should make musical structure perceptible without demanding attention away from the music or obscuring the site.

Brian's latest direction takes precedence over the initial implementation:

- Section and camera changes already happen, but need a visible approach and landing so they feel motivated.
- The everyday response should be **more glowing particles across the surface**, with texture and depth.
- A broad amber wash feels too heavy as a permanent response. Reserve it for **later passages and breaks**.
- Occasionally let particle cohorts adopt **colours complementary to the major existing colours**. A colour change can itself mark a break.
- Let **Earth mode appear occasionally**, if its cost is acceptable. Particle placement/colour should reinforce its geography and overall composition.
- Investigate per-particle versus batch/cohort colour as an expressive tool. Subtle relationships and spatial depth matter more than constant variety.
- Reuse the overall music level where possible. Avoid expensive new live analysis merely to drive a glow.

Interpretation: continuous surface life supplies presence; anticipation explains an approaching change; occasional larger changes give a passage meaning. Amber and Earth should remain valuable because they are selective. These are design principles to test while listening, not a requirement to trigger something every fixed number of seconds.

## 2. System map

```text
Music / mix sources and metadata
          |
          +--> offline analysis --> 4 Hz energy/band scores
          |                    --> sections, markers, onsets, storyboards
          |
Native HTML audio player --> authoritative playback position and phase
          |                               |
          +--------------------> stage-bridge.ts
                                     |
                     runtime.ts: reads clock and musical data
                                     |
             director / hits / journey / layers / inscriptions
                         + experimental surface moments
                                     |
                    smoothed shader uniforms and quality tier
                                     |
                 scene.ts: one Three.js/WebGL composition
                    body + particles + atmosphere + lens
```

The application is Astro with Preact islands, nanostores for application state and a persistent native audio player. Content/catalogue preparation and offline audio analysis feed local JSON. Music streams separately; the PWA does not cache audio as offline site content.

`SPEC.md` is the general product brief. `README.md`, `ROADMAP.md`, `docs/archive/EXPERIENCE-REVIEW.md`, `CODEX-VISUAL-DIRECTOR.md` and `DECISIONS.md` supply useful context. Some historical prose describes earlier revisions; verify contracts against current code. The repository already contains substantial uncommitted work unrelated to this handoff. Preserve it.

## 3. Audio and timing contract

| Source | Meaning | Main code |
|---|---|---|
| Native player position | Actual media clock; visual timing follows this | `src/lib/player.ts` |
| Stage snapshot | Playback phase, item, position, duration, route, UI/motion preferences | `src/lib/stage-bridge.ts` |
| Score | Validated 4 Hz byte arrays: energy, low, mid, high; optional exact onsets and detected boundaries | `src/lib/visual-score.ts` |
| Storyboard | Section times, shots, palette, musical markers, optional hits/journey/signature/mood | `src/components/stage/storyboard.ts` |
| Instrument layers | Optional richer timbral/beat information, not a mandatory dependency of the surface glow | `src/components/stage/layers.ts` |

The renderer should use the bridge rather than importing player internals. Its readers return reused objects/windows; consume them without mutating them or retaining them as historical snapshots. Keep frame-rate visual values out of application stores.

`getFeatures().energy` is **precomputed, normalised musical energy**, interpolated at the current playback position and smoothed. It is not measured speaker loudness, the player volume slider, or an acoustic microphone level. Muting playback does not change that musical score. The first implementation interpreted “overall volume” as this available energy envelope; Brian has not explicitly chosen between musical energy and output-volume scaling.

There is no new Web Audio analyser in this work. Reusing energy avoids adding one; it does not establish a measured CPU saving over the existing site. Extra surface shading still has a GPU cost.

Seeks, late-loaded data, buffering, pause, end/error and motion preferences are first-class states. Effects already underway are suppressed after a seek. Buffering holds the visual response; pause releases it. Reduced-motion startup can retain the static poster without allocating the scene.

## 4. How the existing visual language is organised

`runtime.ts` coordinates lifecycle, bridge events, route/listening poses, data loading, musical envelopes, output smoothing, exclusions and performance tiers. `loader.ts` defers WebGL startup and respects motion/data preferences.

The director prepares a plan once per storyboard. `directorAt` fills reusable texture/gesture channels from the audio clock. Characters include still, flowing, driving, bright and deep. Gestures include glint, swell, ribbon, gather, release, settle, cut and climax. The adapter in `director-apply.ts` maps them onto shader uniforms.

Other layers have distinct responsibilities:

- `section-hits.ts`: brief anticipation/strike/settle and timed commitment to a new section.
- `journey.ts`: larger musical arc, reveal/framing and ending.
- `rhythm.ts` and `layers.ts`: finer musical accents and timbre.
- `inscription-player.ts` / `inscriptions.ts`: titles/text assembled from existing particle cohorts.
- `signatures.ts`: selected larger gestures.
- `smoothing.ts`: time-based filters to avoid abrupt amplitude and camera changes.
- `coupling.ts` / `params.ts`: shared envelopes, poses, quality policy and response caps.

The director already manages overlaps and ducks some effects during inscription assembly. New surface effects currently sit alongside that system; consolidating their scheduling and budget is a priority, rather than building a second independent visual director.

## 5. Rendering and particle architecture

`scene.ts` creates particle buffers once. Stable seeds drive shader-side variation. There is no frame-by-frame JavaScript loop uploading individual particle colours or positions.

At full allocation, desktop has 160,000 surface points, 45,000 mid dust, 10,000 near dust, 25,000 far dust and 7,000 ring points. Phone allocations are 24,000 / 3,900 / 1,050 / 2,400 / 2,400. Rendering uses quality-controlled prefixes of shuffled buffers, with fading between tiers. Allocated count, submitted count, visible count and pixel overdraw are different costs.

The surface is a projected rotating sphere. Front/back visibility, a sun direction and lunar-phase lighting give it form. Analytic particle terrain and a separate body shader create texture. The body uses five-octave procedural relief. Dust has multiple depths, sizes and softness. The composition includes atmosphere and a lens/composite; bloom is optional and disabled on mobile. Content exclusion fields keep highlights subdued behind text and controls.

Existing colour infrastructure already supports a five-entry particle palette, stable seed assignment, temperature variation and a temporal colour-front history. Extending this is preferable to adding a separate particle system. “Per particle” need not mean CPU work: a shader can combine seed, surface position, cohort and a few shared uniforms.

## 6. What changed in this conversation

### First pass, now superseded artistically

Added a terrain-textured amber body glow following overall energy, plus a gradual cue around section boundaries. Brian found the broad amber treatment too heavy as an everyday effect. The later revision removes the always-on amber contribution; do not restore it as the default without discussion.

### Current experimental revision

| Feature | Current behaviour | Implementation |
|---|---|---|
| Ordinary surface life | Reveals more existing near-face grains; small glints follow energy and section approach | Surface branch of `POINTS_VERTEX` |
| Section cue | 2.8-second approach and 4.2-second release; contributes to surface particle light | `sectionGlow` in `moon-glow.ts` |
| Amber wash | Selected quieter transitions, later sections and non-minor drop markers | `surfaceMoment` + body shader |
| Complementary colour | A sparse stable seed cohort blends toward a complement of the storyboard's first palette colour | `uComplement`, `uSurfaceMood.z` |
| Earth appearance | Crossfade toward blue ocean / green land, textured particles and sparse warm night-side grains | Shared land-mask lookup in body/point shaders |
| Cost fallback | Earth target fades out at low quality; stricter phone gate | Runtime quality multiplier |

New uniforms: `uFaceGlow` carries energy/transition; `uSurfaceMood` carries amber/Earth/complement/presence; `uComplement` is a derived colour; `uEarthMap` and readiness supply geography. Filters smooth each appearance.

The 512×256 PNG land mask is about 24 KB on disk. It comes from Natural Earth's public-domain land outlines; attribution/source are in `public/textures/README.md`. A decoded RGBA texture costs about 0.5 MiB before mipmaps, which is distinct from download size. Geography uses the same local-sphere coordinates in body and particles. No new particle buffer, framebuffer or render pass was added. The active Earth branch adds texture sampling and arithmetic to existing passes.

**Current scheduling is a prototype.** Quieter sections use an energy drop greater than .12; later means a start beyond 55% of duration. Eligible section indices congruent to 2 modulo 3 can show Earth; every second non-minor drop marker can also show it. These are sparse heuristics, not a finished musical grammar. Warm/colour/Earth moments can overlap. The map currently loads with scene creation even when Earth will never be selected.

Development-only visual comparisons are available as `surface-preview=earth`, `surface-preview=amber`, or `surface-preview=colour` on the lab URL. They force appearance for inspection while listening mode is active, but retain the quality gate. They do not alter production scheduling.

## 7. Evidence and limits

- 36 targeted tests passed across surface timing, seeks, existing visual behaviour and section hits.
- Astro check passed with zero errors; existing informational hints remain.
- The completed multi-mode browser smoke test passed with no captured runtime/shader errors: particle, Earth, amber and complementary-colour modes on desktop; Earth at phone width; and Earth suppression at phone quality .25. It also checked buffering hold and reduced-motion settling. Early attempts were interrupted by dev-server refresh/termination before a stable foreground run completed.
- Exploratory median GPU samples at 1440×900, DPR 1, fixed quality 1: particles 3.25 ms, Earth 5.01 ms, amber 8.89 ms, complementary colour 4.16 ms. At 390×844: Earth 4.66 ms; Earth-disabled quality .25 0.62 ms. These use separate browser pages/contexts and are **not reliable incremental-cost measurements**. In particular, the unusually high amber sample needs an isolated paired probe before attributing it to the effect. They do not establish physical-phone affordability.
- Visual inspection caught an east/west mirror in the initial Earth UV mapping; the shared lookup was corrected afterward. Inspect the final Earth still for orientation as well as body/particle alignment.
- The earlier pass verified energy response, buffering hold, pause release and reduced-motion settling. Recheck them after any scheduling or shader changes.
- `scripts/verify-surface.mjs` captures the modes and checks quality fallback. It substitutes a real song storyboard into the silent mix lab: useful renderer QA, but not evidence that the substituted score/storyboard pair represents the same audio.
- No production build, real-phone thermal/battery assessment, long listening evaluation or deployment has been completed for this revision.

Artifacts: `artifacts/surface-effects/`, including `verification.json` and individual mode stills. Open the final Earth screenshot alongside the ordinary-particle screenshot when discussing the direction. Do not treat older director GPU figures as certification of the new effects or compare differing DPR/quality tiers as an effect cost.

## 8. Feedback and investigation priorities

1. **Agree on the vocabulary first.** Decide what a glint, amber wash, complementary shift and Earth reveal mean musically. A break could be a hush, a change of register, a release or a new world; those are different experiences. Keep ordinary passages visibly alive without exhausting the dramatic range.
2. **Unify event ownership.** Move selected surface events into the prepared director plan, or give them a clearly bounded adapter. Establish which effect owns a section landing and how camera, inscriptions, hits, colour and Earth duck one another. The new light/alpha additions are not yet proven to fit the aggregate brightness/overlap budget.
3. **Replace modulo selection with evidence or authoring.** Inspect real sections/markers, confidence, density, acts and duration. Consider an optional authored surface-event field with timing, kind, strength, lead, hold and release; retain a conservative automatic fallback. This is a proposal, not an implemented schema.
4. **Audit score coverage.** Some mixes have one broad storyboard section. A section-only approach will miss their internal changes. Review markers/chapters and manual boundaries without inventing confirmed structure or instrument identities from uncertain detection.
5. **Design colour spatially.** Compare seed cohorts, terrain/coast bands and broad geographic patches. Avoid uncorrelated rainbow noise. Derive companions from both major palette colours, check saturation/luminance, and reserve stronger shifts for selected moments. The current complement uses only the first palette colour and is intentionally a starting point.
6. **Judge the Earth transition itself.** Test whether geography should emerge through points before the body, whether warm night grains should be coastal, and whether clouds/atmosphere need a quieter treatment. Current night grains are land-masked random seeds, not real city data; current clouds are procedural relief variation, not weather data.
7. **Measure the full composition.** Use paired, repeated same-context probes with fixed dimensions, DPR, quality, pose, music position and exclusions. Compare ordinary surface, complementary cohorts, amber and Earth independently; then worst overlaps with hits/inscriptions. Record median/p95 GPU and CPU timing, draw calls, visible count and overdraw. Emulated phone width is not a physical-phone result.
8. **Separate persistent state from transient events.** Decide whether seeking into an Earth passage should reconstruct that world while suppressing only its entrance flourish. The prototype suppresses already-started Earth/amber moments after seek, following the transient policy; this may not be the final desired meaning.
9. **Keep the inexpensive path intact.** Reuse seeds/palettes and existing terrain. Consider lazy-loading the map, tighter halo cohorts, shader branches and cheaper Earth shading before increasing point counts. Texture upload readiness, failure behaviour, disposal/context restoration and mobile sampling need review.
10. **Review with music and UI visible.** Select several representative tracks and mixes. Listen through full approaches/landings, quiet passages, breaks and late sections. Check text contrast, orbit/playhead alignment and attention fatigue. Silent stills cannot decide whether the experience feels musical.

## 9. Suggested prompt for Claude

> Read this handoff, then inspect the named files and current working-tree changes before proposing edits. Brian wants a subtle, music-driven planet: glowing surface particles as the ordinary response; occasional complementary cohort colours; heavier amber mainly at breaks/later passages; occasional affordable Earth appearances whose particles reinforce geography and depth.
>
> Explain the current architecture in your own words and identify any discrepancy between this document and the code. Separate implemented behaviour, measured evidence, hypotheses and proposals. Evaluate whether the new surface moments belong inside the existing director, and whether transient versus persistent state is handled correctly across seeks, pause, buffering and late data.
>
> Propose a focused revision with a clear musical vocabulary, event selection/authoring approach, spatial colour strategy, overlap rules and performance acceptance criteria. Prefer existing shader seeds/palettes/passes. Challenge arbitrary timing or modulo rules. Clarify whether “volume” should mean precomputed musical energy, output-volume scaling or measured loudness before changing that contract.
>
> Include a small listening-review matrix and concrete experiments comparing per-particle/cohort colour, Earth reveal order and aggregate GPU cost. Preserve unrelated working-tree changes. Do not claim Earth is affordable, the art direction is approved, or device acceptance is complete without evidence. Keep this exploratory until the plan is adapted and reviewed.

## 10. Useful commands and entry points

```sh
node --experimental-strip-types --test tests/moon-glow.test.ts tests/visual.test.ts tests/section-hits.test.ts
node scripts/astro.mjs check
node scripts/astro.mjs dev --host 127.0.0.1 --port 4377 --ignore-lock
LAB_URL=http://127.0.0.1:4377 node scripts/verify-surface.mjs
```

Use the actual printed server URL if the requested port is unavailable. `--ignore-lock` makes this one-off Astro dev server run in the foreground; stop only the server you started. Do not run a checker that regenerates watched files during a timed browser capture. For full project commands and runtime prerequisites, follow `README.md`.
