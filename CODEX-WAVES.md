# Waves and fractals

Plan 25 implementation checkpoint. Nothing published or deployed.

## Part 0 — weather workbench

Implemented the single-panel Song / Look / Save / Watch workbench at `/lab/weather`. One searchable picker resolves explicit studio/public recording links, with Vũ first. Editing uses a stable preview framing; Watch restores the song camera. Phone controls are a bottom sheet with four tabs.

Per-section weather is stored on private shot cards as `{look, lines, rain, mist, overrides}`. Saves use optimistic revisions, serialized atomic writes and last-good copies. Fill-to-end skips existing looks and reviewed cards; replacing a reviewed section requires explicit confirmation. Clear removes weather. Named looks are snapshots reused across songs. Source cards are not regenerated.

Saved looks are reconstructed from native song time and crossfade over four seconds using two field configurations in the existing passes. Reduced motion uses a still instead. `/unreleased?weather-song=<id>` resolves the selected recording through the same private API. Different-duration recordings do not inherit a selected version’s timeline. Public storyboard generation explicitly strips weather; no public route or default wave director is enabled.

The board has weather badges and Lines/Rain/Mist editors; worksheet rows show the count of saved weather sections. The in-page guide uses [docs/weather-lab.md](docs/weather-lab.md).

### Evidence

- [Desktop/phone control and blend checks](artifacts/weather/workbench-2026-11-21/summary.json): fixture saves, clear, named look reuse, reviewed-card refusal/acceptance and a real two-field shader blend at 0.5; no browser/shader errors. These checks do not write to authored songs.
- [Authoring audit](artifacts/weather/workbench-2026-11-21/authoring-audit.json): seven reviewed cards fingerprinted; no songs have saved looks yet. No worked-example cards have been seeded before the performance gate.
- Five focused authoring/timeline tests passed, including atomic last-good/revision/stale behavior and round-trip compilation with public stripping.
- Full suite: 272 passed. Type checking: zero errors/warnings. Build: 33 pages, copy/metadata/CSP/link/accessibility/PWA checks passed. All 149 output storyboard JSON files were scanned: no weather fields.

Part 0 commit: `a0046cf`. Native audio playback was also checked: the saved exhale look reached its completed transition at 4.33 s of actual audio time, with panels hidden.

Part 1 failed its performance gate; implementation stops before Parts 2–6. W0–W5, Julia/Mandelbrot, musical events, worked-example data and the default director are not implemented or approved at this checkpoint.

## Review tables

The following stages and worked progression remain planned. Review cells stay empty until there is rendered evidence.

| Stage | Keep / tweak / kill | Notes |
| --- | --- | --- |
| W0 Ring | | |
| W1 Ripple | | |
| W2 Drift | | |
| W3 Current | | |
| W4 Petals | | |
| W5 Fractal | | |

| Outhere section | Keep / tweak / kill | Notes |
| --- | --- | --- |
| Out there | | |
| growing | | |
| whistles | | |
| sun beauty | | |
| bass | | |
| voicebutsame | | |
| volumnedown | | |

## Part 1 — measured, budget not met

One RG16F target uses quarter physical resolution on desktop and sixth on phone. A fixed framebuffer is scissored to the annulus bounding box; contours remain full resolution. R/G retain both section endpoints. The field updates every rendered frame, is included in GPU timers, and adds no draw when lines are off. The cached shader compiles out analytic wave noise. Phones omit prism splitting. Unsupported float targets retain the analytic path. `?wave-field=analytic` selects the comparison.

Three paired, interleaved rounds on Apple M1, 1527×851 CSS pixels, DPR 2 (3054×1702 framebuffer); fixed camera, seed, native time and quality. Each window lasted 2.5 s, discarding the first .75 s. Values below are medians of three paired GPU deltas against lines off. No captures ran during timing.

| Preset | Analytic +ms | Cached +ms | Budget +ms |
| --- | ---: | ---: | ---: |
| exhale | 6.957 | 1.708 | 0.8 |
| wake | 6.321 | 1.517 | 0.8 |
| rivers | 7.564 | 1.304 | 0.8 |
| prism | 8.730 | 1.471 | 0.8 |
| interference | 8.191 | 1.188 | 0.8 |
| interference-prism-max | 6.256 | 1.118 | 1.2 |
| storm-interference-mist | 14.116 | 9.731 | 1.2 |

All five ordinary wave presets miss +0.8 ms. The maximum-parameter interference test meets +1.2 ms, but that does not override the single-preset failures. The rain/mist combination also misses; rain was not moved into this field. Raw samples show timing variation, so these are review measurements, not a guarantee for other tracks or devices. [Final timings](artifacts/weather/field-cost-final-2026-11-21/summary.json). The earlier uniform-branch experiment was slower and is superseded.

The plan explicitly requires a stop here. W0–W5, Julia/Mandelbrot, musical events, worked examples and the default director remain unimplemented. No later-stage clips are claimed.

Possible next experiments: narrow the visible annulus and simplify full-resolution pulse/contour shading; test temporally amortized fields with careful seek/crossfade handling; or review a higher wave budget around +1.8 ms before considering fractals. Each needs new measurements; none is assumed approved.

The cached-path luminance screen passed all three 12-second, 30 Hz cases at 1280×720, comparing every frame with the preceding ten. Maximum changed area at Δ linear Y > .10: storm-wall-max 0.017%, line-pulses-max 0.011%, combination-max 0.101%. Limit: 25%. This is sampled screening, not exhaustive certification. [Safety evidence](artifacts/weather/field-safety-2026-11-21/summary.json).

Authoring audit: the seven original reviewed Outhere cards remain byte-identical. This task saved no song looks. Concurrent orchestration work has since added weather to nine private authoring files; those assignments are outside this implementation and were not changed here.

### Final verification attempt (22 November 2026)

The earlier Part 0 checks above passed before the environment changed. The final rerun could not validate the current working tree: `npm` is absent from PATH. Direct equivalents (`node scripts/test.mjs`, `node scripts/astro.mjs check`, `node scripts/astro.mjs build`) failed loading native dependencies (`sharp` code-signature/Team ID mismatch, and the rolldown binding). These are failed final checks, not passes. No dependency installation or signing changes were made. The measured field experiment remains proposed and is not performance-approved.
