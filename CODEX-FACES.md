# Faces and depth — Phase 1 work in progress

Nothing is published or deployed. The gallery is development-only at
`/lab/faces?look=1&face=veins`. `/sky?look=1&face=cells&depth=.6` shares the same
prototype. Normal playback retains the existing shader treatment. Gallery
requests through the phone gateway, non-loopback hosts and forwarded hosts
are rejected.

## Implemented prototype

- Shared 3D/4D simplex gradient-noise chunk with analytic derivatives, fractal,
  ridged, billow and turbulence helpers, and curl from three scalar potentials.
- Explicit `noise=1` terrain and `curl=1` motion comparisons; `curl=0` preserves
  the original field. Terrain replacement currently affects body height only.
- Ten selectable face **candidates**, two evaluated during a spatial noise-mask
  transition, with strength, scale, speed, warp, glow and mandala controls.
- OKLab role interpolation; no new render passes, framebuffers or geometry.
- Live gallery edits retain the selected recording. Depth is a reserved input,
  not the Phase 2 director. Existing authored storyboards are not regenerated.
- A one-line worksheet type guard fixes a possibly undefined catalogue match
  that prevented the repository check from passing.

## Evidence and limitations

`npm test` with `MIX_PYTHON=/usr/local/bin/python3.11`: 258 tests passed after the
phone-access regression additions. `npm run check`: zero errors and warnings,
19 hints, after the initial implementation. Later shader revisions are separately compiled and type-checked at the latest checkpoint.

The production-shader curl smoke probe sampled synthetic held motion at 30 Hz:
zero detector flags, zero stalls. This is **not** the full Plan E matrix.
See `artifacts/continuity/faces-curl-smoke-2026-11-19T13-27-39-668Z/summary.json`.

Valid first-pass contact sheets: `artifacts/faces/2026-11-19T13-28-37-591Z/`.
Each of Outhere, Roundy DN and Sometimes Rain++ has desktop and 390px sheets,
with each candidate at .4 and 1. Earlier sheets under `13-24-01` are invalid:
the diagnostic's uniform overrides were replaced by normal control composition.
The corresponding first timing run is invalid too. Retained for audit only.

Corrected timings in `artifacts/faces/cost-2026-11-19T13-28-59-460Z/summary.json`
showed +1.9–2.35 ms for most candidates and +3.79 ms for Cells at 1280×720 DPR1.
These exceed the +1 ms target. A reduced-octave candidate is being measured;
that is not an accepted performance fix. No `aNoise` attribute has been added.

Reproduce sheets with `LAB_URL=http://127.0.0.1:4390 node
--experimental-strip-types scripts/review-faces.mjs`; `--clips` produces silent
8-second, 3fps taste-review clips. These are not continuity certification.
`probe-faces-cost.mjs` measures short interleaved GPU windows. A final isolated
M1 run and device identification are still required.

## Still required before Phase 1 is complete

- Meet the GPU budget and recapture the final implementation, including all
  modifiers and before/after terrain/curl clips.
- Replace the remaining sine-based terrain/weather fields, music-smooth the
  noise controls, and verify analytic derivatives numerically.
- Finish night-light onset response, companion hue drift, phase-only pulse and
  organic envelopes. Review and validate the desktop X-ray back-hemisphere/core
  prototype against the final continuity and text-calm matrix.
- Phone quality fallbacks; bounded reduced-motion section fades; full continuity,
  text-calm and photosensitivity measurements. Bloom remains disabled.
- Complete the requested 20-second curl-flow comparisons and final tests, then
  commit Phase 1. No phase is committed as complete yet.

## Local sketch references

The adjacent `rdelune/src/sketches/utility/particles.js` contains an evolving
noise-angle particle flow. A proposed **eddy halo** could reuse the existing
far-dust cohort, with zero-alpha respawn and no new particle buffers. Its current
random edge resets must not be copied. This is a proposal from the local p5
source, not a verified identification of the Luminous Bazaar GitHub repository.

## Brian's review table

Leave these empty until the final clips and gallery are ready.

| Candidate | Keep / tweak / kill | Notes |
| --- | --- | --- |
| Terrain | | |
| Veins | | |
| Night lights | | |
| Bands | | |
| Contours | | |
| Cells | | |
| Ripples | | |
| Vortex | | |
| Iridescence | | |
| X-ray | | |
| Mandala | | |
| Glow | | |

Phase 2 (depth/director/ladder), Phase 3 controls and Phase 4 evidence have not
started. The plan's review gate still applies after Phase 1 is complete.

## Latest checkpoint

All 258 regression tests pass. The latest `npm run check` reports zero errors,
zero warnings and 19 hints. Chrome compiled all captured candidate faces.

The current renderer uses one evolving 4D octave plus one warp for the point
canvas and reuses existing terrain height for body patterns. The body has no
second 4D-noise evaluation. Cells now use twelve spherical Voronoi sites. X-ray
reveals faint back-hemisphere grains and a subdued core on desktop; mobile
retains the ordinary opaque body. This is still a prototype needing visual
review and a full continuity matrix.

Current sheets: `artifacts/faces/2026-11-19T13-40-51-302Z/`.
The intermediate point-only sheets at `13-39-03` were too subtle and are not the
current look. Full clip capture was interrupted when the implementation changed;
no complete final clip pack exists yet.

Latest GPU renderer identification: ANGLE Metal Renderer, Apple M1. These short
1280×720 DPR1 tests do not certify the requested high-DPR desktop budget.

| Face | Median paired GPU delta (ms) |
| --- | --- |
| bands | 0.737 |
| cells | 0.551 |
| contours | 0.586 |
| iridescence | 0.307 |
| night-lights | 0.620 |
| ripples | 0.227 |
| veins | 0.555 |
| vortex | 0.866 |
| x-ray | 0.823 |

Raw timing report: `artifacts/faces/cost-2026-11-19T13-41-20-339Z/summary.json`. Browser/shader errors: 0.
