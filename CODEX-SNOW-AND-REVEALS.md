# Plan 56 and plan 59 A: Snow and late reveals

Implemented and checked on 1 December 2026. No push or deployment. Final browser recheck of two fixes remains pending because computer-use tools became unavailable after the six reveal measurements.

## Additive audit

The existing faces, weather, particle states, surface shaders and director remain. No effect or renderer branch was deleted or retired. An early Snow-only block that disabled older precipitation/cloud layers was removed during the plan-59 audit. Snow choreography changes scheduling inside that world without removing the dust-assembly technique or other worlds. Plan 53 D is cancelled.

## Snow and the pulse

- Counted births begin at 4 seconds: one flake, another 1.5 seconds later, then shrinking gaps. The first ten seeded flakes begin near the top centre. Full count arrives over 27 seconds. Native seeking reproduces the onset.
- Size has a long tail, bigger flakes fall faster, individual sine sway shares a curl-noise field, and 60% of the seeded population remains behind the main globe. The existing soft point kernel blurs near flakes. Optional limb settling was not added.
- The current Cloud Again locator words choose builds, breaks, suspension and beauty. The pad-less shift eases velocity toward stillness over two seconds. Its ending thins to a solitary flake before clearing.
- The 122 bpm native beat grid, using the existing beat phase, drives a small local radial breath, an approximately 7% rim lift and a scale breath below 1%. Beat one is 30% stronger. Breaks, suspension and the outro suppress it. It never drives whole-picture exposure.
- The Snow signature boosts curl to 3 and peak density by 1.8 for eight seconds. Per-section Brian tuning remains authoritative.
- A deliberately small distant globe uses the existing body shader at low detail, cold colour, 18% radius and slower parallax. It is masked against the main disc. The final painter-order fix makes it survive the legacy full-sky body pass. That fix needs a browser recheck.
- The current album queue remains Sometimes Rain++ before Cloud Again. No catalogue or world-choice file was rewritten.

## Reveals

One reveal owns either the face or the sky at a time, with an 8–12-second growth and six-second exit. At most two late sections per song, one fractal sky across the album, and fractal inside confined to a peak. Defaults reuse the plan-53 spread. Kohnut Charm's named veins card is preferred when it matches a legal current section.

Veins are a real floating-texture agent simulation: forward/left/right sensing, turns, movement, point deposits, and a diffuse/decay trail. Frost and branches are seeded depth-eight trees rasterized into soft grains with per-grain birth depth. The Julia family uses smooth iteration colour, slow constant drift and bass zoom, capped at 96 iterations on desktop and 48 on phone. Colour comes from the world ramp. Unsupported float targets retain the existing world face rather than failing playback.

The initial vein prototype exceeded its budget. The final trade is **1,024 desktop agents, 256 phone agents, 30 Hz updates and a trail at one-quarter rendered width and height**. This is softer and less dense than the half-resolution prototype. It follows plan 59's instruction to lower resolution/rate until the budget fits. Seeks reconstruct a bounded two-second history, as in the particle core, rather than replaying the full song.

## M1 measurements

Local hardware was identified as Apple M1. The contained stage was 866×416 CSS pixels at DPR 0.65. These are measurements of that desktop rendering configuration, not physical-phone or full-resolution certification.

The existing lab's **Measure reveal cost** freezes normal drawing briefly at a paused native time. Eight alternating on/off pairs each batch twelve real body or post draws. Agent timing separately batches eight real simulation steps. Reported costs are the nonnegative median paired pass delta plus the simulation median. Raw samples are retained in `artifacts/plan56/cost-*.json`. Values below noise are reported as such, not as free rendering.

| Reveal | Estimated extra median ms | Simulation p95 ms |
| --- | ---: | ---: |
| Veins inside | 0.428 | 1.071 |
| Veins sky | 0.106 | 0.472 |
| Frost inside | Below measurement noise | Not applicable |
| Branches sky | Below measurement noise | Not applicable |
| Fractal inside | 0.143 | Not applicable |
| Fractal sky | 0.003 | Not applicable |

All six measured median estimates fit 2 ms. The raw sample spread is noisy. This does not certify every frame or every device below 2 ms.

## Authoring and evidence

The existing `/lab/storyboard?album=vu` contains section pulse/reveal selectors, track snow onset and far-globe controls, native precise seeking and the timing action in Tools. New settings go only to `.local-tracks/authoring/narrative-vu.json`. The endpoint validates current section times, late/peak placement, reveal counts and same-origin studio-token access. It never writes the three protected files. Test overrides were cleared to an empty store.

The read-only notes UI and existing save handlers remain. Paused native seeking now updates the selected section. A save-control test exposed stale device indices during a direct redraw. `renderNow()` now samples current native-time plans with zero elapsed time before drawing, with a regression test. Its final browser recheck is pending.

- [Six reveals in the real renderer](artifacts/plan56/reveals-sheet.png)
- Six final clips: [veins inside](artifacts/plan56/clip-veins-inside.mp4), [veins sky](artifacts/plan56/clip-veins-sky.mp4), [frost](artifacts/plan56/clip-frost-inside.mp4), [branches](artifacts/plan56/clip-branches-sky.mp4), [fractal inside](artifacts/plan56/clip-fractal-inside.mp4), [fractal sky](artifacts/plan56/clip-fractal-sky.mp4). Each is roughly six seconds of native 1× playback, captured at screenshot cadence rather than smooth 30/60 fps.
- Earlier Cloud Again captures: [first snow and pulse](artifacts/plan56/opening.mp4), [suspension](artifacts/plan56/snow-freeze.mp4), [frost growth](artifacts/plan56/snow-frost.mp4), [blizzard](artifacts/plan56/snow-blizzard.mp4). Their actual sampled spans are approximately 0.49–40.15, 124.02–140.66, 158.92–180.44 and 245.91–260.31 seconds. The opening capture includes gaps and partly scrolled frames. These are evidence, not a complete polished clip matrix.

References were viewed, not copied: [snowflakes](https://p5js.org/examples/Classes-And-Objects-Snowflakes/), [Patt Vira's slime mould](https://p5js.org/sketches/2213463/), [recursive tree](https://p5js.org/examples/Repetition-Recursive-Tree/), [Mandelbrot](https://p5js.org/examples/Math-And-Physics-Mandelbrot/). The repository's worlds demo was opened and its density, size and spread sliders exercised.

## Gates

- `npm test`: **450 passed**, no skips.
- `npm run check`: zero errors, zero warnings, 47 existing hints.
- `npm run build`: passed all production checks, 55 pages, coming-soon exclusions, 2.59 MiB offline cache and every stage source below 40 KB. Runtime 190,840 raw bytes / 67,332 gzip.
- `node scripts/check-locator-privacy.mjs`: passed. `git diff --check`: passed.
- All nine private stories fit 8 KiB. Largest: Sa Pa, 8,000 bytes. Size evidence is in `artifacts/plan56/private-story-sizes.json`.
- Protected-file SHA-256 and nanosecond modification times match the plan-59 baseline. Brian's catalogue/fixture changes are excluded from the commit.
- Physical-phone performance, the final two browser rechecks, and sample-accurate gapless audio remain unverified. No existing visual technique was removed.
