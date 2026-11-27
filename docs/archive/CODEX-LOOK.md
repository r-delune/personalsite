# Plan G — look pass and review

7 November 2026. **The new look is a review candidate, enabled only by `?look=1`.** With no flag or `?look=0`, the existing look remains. No deployment, publication, Roam resync, Ableton edit, audio replacement or source-authoring change was made.

The implementation and generated review evidence are described below. Brian's visual approval is still needed. Passing engineering measurements does not establish that a frame looks better.

## What changed

- **Rings:** one shared axial tilt (.38 radians) and squash (.28), radii 1.32 / 1.47 / 1.62. Both body lines and particle colour masks use this plane. Journey now changes ring light rather than expanding the radii. Back arcs are hidden by the disc and dimmed outside; front arcs over the disc have .35 of outside contribution, with a wider translucent line. Stable low-frequency texture breaks up the hairlines.
- **Playhead route:** retained the interactive SVG/CSS playhead, using the runtime's matching plane and outer radius 1.79. Pointer seeking inverts that affine projection; the keyboard/screen-reader range remains. Local storyboards now supply their real locator ticks through the explicit storyboard URL. This route preserves D-086 interaction; it does not turn the HTML playhead into an occluded 3D object.
- **Light:** one seeded release key direction, 20–50 degrees from the view axis. Narrower terminator, stronger terrain relief using finite screen-pixel derivatives of the existing five-octave terrain, and approximately 8% eligible surface glints against dimmer grains. No additional terrain-FBM samples, render pass, framebuffer or draw call.
- **Colour:** cached OKLab deep/body/key/air roles from the authored section palette when present, otherwise the cover palette. Role lightness is .08–.10 / .45 / .87 / .69. Hue-preserving gamut mapping and separation/chroma limitations are reported. Minor cues alternate the highlight-role contribution, leaving body/deep unchanged. `colour=alternate` exchanges which source tone fills key/air for review.
- **Atmosphere:** replaced the regular 13-lobe curtain field with a seam-free quasiperiodic field on the unit circle. Reused the organic background behind the globe in the deep role; authored background amounts remain unchanged. Halo width follows the eased major rung. The globe remains the subject.
- **Exposure:** retained the existing ACES/lens path, bloom and text ceiling. Diffuse body lighting uses the existing arc light cubed. Ridge highlights use `7.5 × smoothstep(3,5,easedRung)^2 × (.75 + .25×arcLight)`. The lens remains `params.exposure × (.5 + .5×arcLight)`, including its existing bounded transient terms. A track without an arc uses the authored/legacy full-light treatment; no PEAK was invented for Outhere.
- **Composition:** only unowned focus poses receive .75 / .75 / 1 / 1.12 / 1.2 scaling and a release-seeded thirds offset at low rungs, eased through existing three-second major entries. Phones stay centred. Reduced motion cuts between section framings. Authored/reviewed poses retain ownership; a 1.25 peak push was not added. `framing=centre` is the comparison variant. Camera resolution remains in the compositor.

The rendering controls do not change locator parsing, musical section assignments, the ladder's musical rules, project association or the authored build ramp.

## Part 0a — stale paused/re-entry frames

The saved pre-fix runtime was replayed against the **actual app player**, using its timestamped Vite module URL. Importing a bare second copy of the module had invalidated some early diagnostic attempts; those runs are not acceptance evidence.

In reduced motion, the animation loop is intentionally off. A seek within the same section updated transport/build sampling but did not request a replacement still. The caption timer only redrew when the section key changed. In the valid original-runtime reproduction, seeking to 4 seconds retained a displayed glow of .031 rather than the expected .24.

The fix explicitly redraws stills on seek, data load, phase and UI re-entry; a generation guard discards superseded follow-up still callbacks. Paused reconstruction restores the requested pose. UI interruptions use the existing zero-contribution handoff. Ordinary motion still takes its deliberate half-second interruption handoff; its held-old frame is now identified in diagnostics instead of being mistaken for the sampled new frame.

The frame journal/dataset pairs requested time and section/build with rendered time, handoff alpha/held-old state, and pause/buffering hold state. The final actual-player matrix covers 0, 4, 8, 16, 39.956748, 64, 80 and 96 seconds, paused and playing, on desktop/phone with and without reduced motion, plus list re-entry, resize and quality changes: **68 cases, zero assertion/browser errors**. Under reduced motion the already-active renderer updates stills; a fresh ordinary reduced-motion visit still respects the existing poster-first loader.

Evidence: [original app reproduction](../../artifacts/look/seek-original-app-2026-11-07T07-35-52-470Z/summary.json), [fixed actual-player matrix](../../artifacts/look/seek-app-final-2026-11-07T07-37-26-457Z/summary.json). The captures and final rendered-uniform assertions are retained beside those summaries.



<!-- LOOK_REVIEW_RESULTS_START -->
## Review pack and measured results

[Open the local review index](../../artifacts/look/review/index.html) · [empty rating table](../../artifacts/look/review/review-final-2026-11-07T07-49-16-154Z/review.md) · [paired metric JSON](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/summary.json) · [colour roles and fallback table](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/colour-roles.md).

The pack contains **48 distinct eight-second clips**, all with matched audio, arranged in **80 review rows** for Parts 1, 3 and 6. Visual capture is 6 fps at native musical duration; use the 30/60 Hz probes for continuity evidence. The index loads only the selected track/part and can export your notes. Outhere's late listening window is a review interval, not a newly authored PEAK.

Rings: A = three shared-plane bands; B = one band plus playhead; C = bands gated by the eased third rung. Outhere currently has no rung plan, so its gated variant stays visible; its authored pose also intentionally prevents the composition comparison from reframing it.

### Matched stills, contrast and limb metric

There are **130 matched desktop/phone frames**, including every authored section. The 10–16 harmonic figure below is aggregate absolute band energy across matched frames for each track. It includes lighting/framing/ring changes, not an isolated causal measurement of the aurora. **The ≥60% reduction target is not met on every reference**; failures are retained explicitly.

| Track / matched frames | Lowest frame figure/ground | Limb energy reduction | ≥60% target | Before / after |
|---|---:|---:|---|---|
| electrocratloe10_cm26 / 24 | 21.34:1 | 92.90% | pass | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/electrocratloe10_cm26-before-after.png) |
| monica3 / 42 | 19.38:1 | 47.41% | NOT MET | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/monica3-before-after.png) |
| ehten / 10 | 195.40:1 | -0.65% | NOT MET | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/ehten-before-after.png) |
| rathmore-lawn / 10 | 10.98:1 | 65.59% | pass | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/rathmore-lawn-before-after.png) |
| robitussen / 10 | 18.20:1 | 81.40% | pass | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/robitussen-before-after.png) |
| sports-day / 10 | 9.73:1 | 53.37% | NOT MET | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/sports-day-before-after.png) |
| roundy-dn / 10 | 7.88:1 | 59.97% | NOT MET | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/roundy-dn-before-after.png) |
| outhere / 14 | 136.83:1 | 86.10% | pass | [sheet](../../artifacts/look/review/comparison-2026-11-07T08-04-58-710Z/outhere-before-after.png) |

### Peak frames

All seven references with a defined peak meet p99.5 ≥ .85 and .3–2% of pixels above .85 in the sampled desktop and phone peak frames. Outhere has no peak in its current cached authoring; see its seven section comparisons instead. These are sampled frames, not a promise about every instant of the peak interval.

| Track | Desktop p99.5 / highlight share | Phone p99.5 / highlight share |
|---|---:|---:|
| electrocratloe10_cm26 | 0.860 / 0.56% | 0.878 / 0.75% |
| monica3 | 0.884 / 0.65% | 0.923 / 1.02% |
| ehten | 0.880 / 0.73% | 0.903 / 1.09% |
| rathmore-lawn | 0.916 / 0.96% | 0.943 / 1.47% |
| robitussen | 0.876 / 0.68% | 0.895 / 0.93% |
| sports-day | 0.879 / 0.68% | 0.910 / 0.99% |
| roundy-dn | 0.899 / 0.90% | 0.916 / 1.33% |
| outhere | not applicable | not applicable |

### Final rung photometry

[Raw eight-sample measurements](../../artifacts/look/review/final-rungs-2026-11-07T07-55-00-648Z/summary.json). Mean linear sRGB Rec.709 over the final canvas at 640×480, fixed camera/quality/seed, matched native positions. Forced-rung diagnostic copies add an in-memory arc when a board lacks one; no source storyboard is edited. Normal playback still uses its actual authored/inferred structure.

| Track | R1 | R2 | R3 | R4 | R5 | R5/R1 | R3 figure/ground |
|---|---:|---:|---:|---:|---:|---:|---:|
| electrocratloe10_cm26 | 0.000843 | 0.001326 | 0.002182 | 0.012172 | 0.028665 | 33.99× | 22.33:1 |
| monica3 | 0.000962 | 0.001460 | 0.002289 | 0.010924 | 0.026206 | 27.25× | 21.52:1 |
| ehten | 0.000241 | 0.000484 | 0.000989 | 0.009015 | 0.023782 | 98.70× | 5.41:1 |
| rathmore-lawn | 0.000229 | 0.000485 | 0.001010 | 0.008803 | 0.023127 | 101.12× | 5.20:1 |
| robitussen | 0.000226 | 0.000456 | 0.000939 | 0.008444 | 0.022435 | 99.41× | 10.14:1 |
| sports-day | 0.000141 | 0.000276 | 0.000535 | 0.006784 | 0.019836 | 140.98× | 3.58:1 |
| roundy-dn | 0.000177 | 0.000358 | 0.000717 | 0.008676 | 0.023770 | 134.38× | 5.17:1 |
| outhere | 0.000975 | 0.001570 | 0.002605 | 0.014015 | 0.031187 | 31.98× | 13.88:1 |

Every controlled R3 contrast exceeds 3:1 and every R5/R1 mean ratio exceeds 3×. R1 highlight share is below .1% on all references. Robitussen R1–3 range 0.000226–0.000939, below the historical F2 off baseline .008029 (see docs/archive/CODEX-ARCS.md; that earlier baseline used its documented harness).

### Final GPU confirmation

[Final six-pair M1 result](../../artifacts/look/cost-2026-11-07T07-59-29-147Z/summary.json): conservative upper paired median **+0.32 ms**, range 0.002–0.493 ms, same 6 draw calls / 247,000 submitted points. Final peak gain and render path are included.

[Actual playhead interaction](../../artifacts/look/playhead-2026-11-07T07-58-04-232Z/summary.json): native quarter-turn click reached 26.004889 s against expected 26.0048875 s, with six internal Outhere locator ticks. Pointer conversion uses the browser's complete SVG screen matrix, including projection, containing blocks and zoom.

<!-- LOOK_REVIEW_RESULTS_END -->

## Engineering evidence

- Full suite: **211 passed, 0 failed**, using `MIX_PYTHON=/usr/local/bin/python3.11 pnpm test`.
- Astro check: **0 errors, 0 warnings**, existing hints retained.
- Production build and publication/PWA checks: **46 pages passed**. Build is not deployment. Logs are in `artifacts/look/verification/`.
- All three private authoring JSON files retain their original SHA-256 hashes. No schema/storyboard/source audio/ALS edits were made for this pass.
- [Plan E matrix with the look enabled](../../artifacts/continuity/look-matrix-2026-11-07T07-28-08-913Z/summary.json): **156 configurations, zero detected teleports, no browser/shader errors**. The final light tuning does not change the particle path shader. This remains representative 2,000-ID GPU evidence, not exhaustive device/seed coverage.
- [Added framing checks](../../artifacts/look/framing-2026-11-07T07-45-50-181Z/summary.json): **16 first-major/peak windows at 30/60 Hz, zero detected teleports**, using actual track identities and a second GPU sample at a constant reference camera.
- [Optimised M1 paired benchmark](../../artifacts/look/cost-2026-11-07T07-39-22-108Z/summary.json): six interleaved pairs at 1527×851, DPR 2. Conservative upper median **+0.46 ms**, pair range **+0.36 to +0.68 ms**; 6 draw calls and 247,000 submitted points in both conditions. The earlier +2.05 ms candidate failed and was retained. Removing redundant legacy shading work and replacing extra noise/atan calculations brought the candidate within budget.

## Remaining acceptance limits

**Repeated seeks are not certified as byte-identical full frames.** The framing run's direct screenshot comparisons differed in a small fraction of RGB channels. Follow-up inspection found identical final numeric uniforms on Outhere and Ehten, but direct WebGL framebuffer captures also differed. Representative screenshot differences affected approximately .0006–.022% of RGB channels, with large isolated-channel differences on Outhere/Ehten and only one-level differences on Rathmore/Roundy. This is an open rendered-frame investigation; it is not relabelled as perfect determinism or explained as browser dithering without evidence.

The regular aurora source was identified and replaced. A separate below-limb dust-clump culprit at Brian's original Roundy screenshot time was not conclusively isolated; the exact original time was unavailable. The review frames and clips should be checked for that symptom rather than claiming every clump is solved.

Physical-phone frame rate, thermals and battery are not certified by a desktop viewport simulation. The SVG playhead keeps its original interaction model and projected plane, rather than full 3D depth occlusion. Palette fallbacks, per-frame metric outliers and the final artistic choices are for Brian to review. Peak targets apply to the seven references with a defined peak; Outhere has seven authored sections and no authored/inferred arc in its current cached board.

## Tools and ownership

Main implementation: `src/components/stage/look-pass.ts`, `runtime.ts`, `scene.ts`, `compositor.ts`; player `OrbitPlayhead.tsx`, `Player.tsx`, `player.css`; optional release-key metadata in `src/lib/player.ts` / `stage-bridge.ts`. New source-level tests are in `tests/look-pass.test.ts`.

Review tools: `scripts/look-sheet.mjs`, `look-metrics.mjs`, `look-support.mjs`, `review-look.mjs`, `probe-look-seeks.mjs`, `probe-look-cost.mjs`, `probe-look-framing.mjs`, `summarize-look.mjs`; the lab-only `src/lab/look-review.ts` mounts the real playhead. Existing continuity tools accept `--look=1`.

Example commands, using the server URL printed by the local Astro launcher:

```sh
LAB_URL=http://127.0.0.1:4370 node --experimental-strip-types scripts/look-sheet.mjs --label=my-review --look=1 --all-sections
LAB_URL=http://127.0.0.1:4370 node --experimental-strip-types scripts/review-look.mjs --label=my-variants --clips
LAB_URL=http://127.0.0.1:4370 node --experimental-strip-types scripts/probe-look-seeks.mjs --label=my-seeks --look=1
LAB_URL=http://127.0.0.1:4370 node --experimental-strip-types scripts/probe-look-cost.mjs
```

Each run receives a new timestamped directory. Superseded, interrupted and invalid setups are retained and excluded from final acceptance claims. Generated review assets are ignored under `artifacts/look/` because they include private recordings and large captures; this report and the tooling can be shared, but a clone alone does not contain the media/evidence. No source audio was uploaded by these tools.

Decisions: D-105–D-107 are **PROPOSED**, pending Brian's eye; D-108 records the paused-still correctness fix. See [DECISIONS.md](../../DECISIONS.md).
