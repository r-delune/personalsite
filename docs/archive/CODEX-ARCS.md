# Plan F — locator convention and arc ladder

Personalsite F2 is implemented. F1 (ableton_manager parser, full tempo automation, database migration, planner and R2 feed publication) is not implemented in this workspace; it requires the separate ableton_manager source repository. The JS grammar fixture is ready to copy upstream. No SQLite database, remote publication or deployment was changed.

## Structure and ownership

Reviewed cues > local authoring > feed structure > detected sections. Non-convention trial anchors retain their reviewed sections; their ladder is inferred. Convention minors/ignored names cannot create sections. Invalid supplied structure fails the build. See [convention](../locator-convention.md) and [shared grammar fixture](../../tests/fixtures/locator-grammar.json).

The additive v1 arc stores source, shape, exact peak, beat-committed minor times and two hexadecimal light curves (at most 96 samples each, 16 levels). Build-time energy normalisation uses .5s attack/3s release; spectral high/(low+mid+high) normalises per track and smooths over 2s. Runtime samples native time without another integrator or per-frame allocations. Volume/mute are not inputs.

Major entry streams ramp for 3s, hold until 5s and release over 4s, using Plan E's fixed membership/fade path. Only section markers/hits enter the ladder's motion plan. Score moments remain in source/editor metadata but do not schedule positional gestures. Continuous energy and minors own light/palette only. Minor shifts use the section-hit commit curve, four-second cooldown and two-second merge distance; cover-tone warmth is ordered by b−r.

Peak signatures start at PEAK, ramp over .75s and release by PEAK+8s. Seeking back cannot replay the same item's signature. Corona keeps the renderer's existing soft-storm fallback; no new effect was added. Reduced motion disables streams/signatures/camera motion. Legacy boards and ladder=0 retain the previous path.

## Provisional rung table

Values are centralised in src/components/stage/params.ts. D-102, D-103 and D-104 are PROPOSED pending Brian's listening review.

| Rung | Light | Chroma | Stream | Glints | Camera |
|---|---:|---:|---:|---:|---:|
| 1 | .32 | .40 | 0 | .35 | 1 |
| 2 | .48 | .70 | .22 | .50 | 1 |
| 3 | .65 | 1 | .45 | .70 | 1 |
| 4 | .82 | 1 | .70 | .85 | 1.025 |
| 5 | 1 | 1 | 1 | 1 | 1.045 |

Energy multiplies light by .75–1; lens exposure scales by .5 + .5 × light. Break: light .22, chroma .15, stream zero and existing dust hush .8 (wider/slower through a 3s major transition). Camera remains fixed in the comparison measurements. All gains stay within the previous light ceiling. Three distinct rungs are impossible with only two sections; explicit intensities/breaks can also constrain diversity. Those cases must be reported instead of changing authored structure.

## Rendered luminance

| Track | Off | Rung 1 | Rung 2 | Rung 3 | Rung 4 | Rung 5 | 5 / 1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| electrocratloe10_cm26 | 0.009815 | 0.002615 | 0.003933 | 0.005550 | 0.007448 | 0.009744 | 3.73× |
| monica3 | 0.011920 | 0.003020 | 0.004502 | 0.006413 | 0.008674 | 0.011435 | 3.79× |
| ehten | 0.008459 | 0.001730 | 0.002665 | 0.003870 | 0.005366 | 0.007216 | 4.17× |
| rathmore-lawn | 0.009263 | 0.001987 | 0.003140 | 0.004633 | 0.006487 | 0.008801 | 4.43× |
| robitussen | 0.008029 | 0.001726 | 0.002512 | 0.003514 | 0.004757 | 0.006219 | 3.60× |
| rona-jam | 0.010494 | 0.002081 | 0.003346 | 0.005056 | 0.007099 | 0.009667 | 4.65× |
| sports-day | 0.007311 | 0.001491 | 0.001902 | 0.002483 | 0.003286 | 0.004187 | 2.81× |

Linear sRGB Rec.709 mean across the 640×480 canvas, eight one-second native-clock samples per forced rung at matched track times. These are controlled eight-second comparisons, not exhaustive sliding-window measurements of every section. Ambient reference Robitussen rungs 1–3 must be no higher than its off baseline; refer to summary.json for the measured check. The rendered globe/body and dust are included; the result is not a uniform-gain proxy.

## Continuity and replay

- [arcs-breakdown-2026-11-06T14-43-16-772Z](../../artifacts/continuity/arcs-breakdown-2026-11-06T14-43-16-772Z/summary.json): 14 boundary/peak cases; 4320 GPU frames; 0 flags; 0 browser/shader errors.
- [arcs-ownership-2026-11-06T14-40-01-103Z](../../artifacts/continuity/arcs-ownership-2026-11-06T14-40-01-103Z/summary.json): 86 boundary/peak cases; 26460 GPU frames; 0 flags; 0 browser/shader errors.

The initial expanded run found abrupt build-gesture endings on Rathmore Lawn and Rona Jam; raw failed captures remain under artifacts/continuity/arcs-final-*. The ownership fix removes score-moment motion and prevents raw gather/bloom contributions bypassing the filter in ladder mode. The final runs sample 2,000 stable IDs using the production vertex shader at 30/60Hz with a fixed camera. They are evidence for these sampled cases, not exhaustive seed/device coverage.

[Runtime replay check](../../artifacts/arcs/runtime.json): before peak 0; first peak 0.7; seek replay 0. No new shader, geometry, render pass or draw call is introduced. This is a code-path check, not a new device performance certification.

## Listening artifacts and tools

114 paired 20s clips are indexed in [the empty listening table](../../artifacts/arcs/listening.md). Captured visuals use 3fps at original musical duration, with corresponding audio muxed where available. Low frame rate is for listening comparison, not continuity certification. Electro, Monica3, Ehten, Rathmore Lawn, Robitussen (ambient), Sports Day (clear .51→.15 energy breakdown at 36s), plus Rona Jam as the extra regression reference.

- npm run arcs:report — source, arc, rung timeline, peak, minor count and warnings. [Saved report](../../artifacts/arcs/arcs-report.txt).
- /sky?ladder=0 or 1 — A/B; rung strip, BREAK hatching, PEAK diamond, minor ticks and live rung/source readout.
- LAB_URL=http://127.0.0.1:PORT node scripts/review-arcs.mjs --resume — resumable clips and photometry.
- LAB_URL=http://127.0.0.1:PORT node scripts/probe-continuity.mjs --arcs --label=arcs-review --no-stills '--scenario=boundary|peak' — full reference probe.

## Verification

The complete test suite passes with MIX_PYTHON=/usr/local/bin/python3.11 npm test. Plain npm test originally failed two unrelated audio tests because default Python 3.13 loads an incompatible NumPy binary. npm run check and npm run build passed; final command logs are copied into artifacts/arcs/. 136 public storyboards, maximum 6142 bytes; old boards remain valid. [Machine-readable evidence](../../artifacts/arcs/summary.json).

Brian's artistic listening acceptance and the upstream F1 implementation remain open. Variable-tempo local authoring still needs an upstream seconds import/schema extension; the existing Plan E anchor schema validates constant-tempo quarter-note conversion.
