# Plan H — Flow review stop

Implemented Technique 0 only. Flow stays opt-in with `?look=1&flow=1`.
Flares, ring dust, figures and feedback have not been started. Eclipse remains rejected.

## Review

Open Outhere:

http://127.0.0.1:4357/unreleased?track=local%3Aeeb750dab338fee5a8bb3da9&demo=1&look=1&flow=1&ember=1

Three 15-second comparisons, baseline on the left and Flow on the right, with matching source audio:

- `.local-tracks/flow-review/outhere-0-comparison.mp4` — 0–15 seconds.
- `.local-tracks/flow-review/outhere-60-comparison.mp4` — 60–75 seconds.
- `.local-tracks/flow-review/rathmore-lawn-30-comparison.mp4` — 30–45 seconds.

These are deterministic browser captures at 12 fps with 60 Hz native-time simulation,
not real-time performance recordings. Artistic direction awaits Brian's review.

## Implementation

- `flow.ts` precomputes the native-time integral at 20 Hz from Ember's existing
  normalised level curve and the section rung. Three-second rung transitions match
  the look pass. Tracks without an arc use rung 5; missing scores retain slow drift.
- Browse halves F; reduced motion sets F and its rate to zero. Pauses and buffering
  retain the native-time state. The existing zero-contribution handoff owns seeks
  and data/route changes.
- Existing body, grain and composite materials share `uFlow` and `uFlowRate`.
  Latitude bands shear in opposite directions; surface grains sample their new
  material coordinates for terrain/geography and light. Existing dust gains a
  bounded two-octave curl current; far dust drifts more slowly and twinkles on F.
  The debris ring retains its original radial bands.
- A periodic 64³ RG8 volume (512 KiB) stores five-octave desktop and three-octave
  phone weather. The q→r→cloud domain warp is baked once. Runtime advection and
  differential rotation evolve that volume; the two internal warps are not
  independently recomputed at every frame. This is the deliberate performance
  tradeoff from the literal specification. No render target, pass or draw call
  was added. Unflagged scenes allocate only a two-byte placeholder.
- Weather uses existing palette roles, respects text exclusions, and lights its
  undersides with Ember. Authored palettes/poses retain their existing ownership.
  Phone/low tiers select the three-octave channel; only a stable half of phone dust
  receives the extra current. The texture is disposed with the scene.

## Verification

- 32 targeted tests pass: Flow, Ember, continuity, moon glow and look pass.
- Astro check: zero errors and warnings; 13 existing hints.
- Actual production-vertex GPU readback over all 104 seconds of Outhere at 60 Hz:
  6,241 samples each with and without Flow; 2,000 stratified grain IDs per sample;
  zero position discontinuities and zero velocity discontinuities in both runs.
- Ring projection stayed inside 1.365–1.665 globe radii, including the existing
  vertical thickness. No radial cohort reassignment.
- Phone shader and reduced-motion checks pass; all Flow positional phases and
  clocks remain zero under reduced motion.
- Apple M1, Chrome/ANGLE Metal, 1527×851 CSS at DPR 2, fixed camera/quality/time:
  four interleaved GPU timer pairs measured +0.092, +0.143, +0.163 and +0.187 ms.
  Median overhead +0.153 ms, below the +0.6 ms limit. Six draw calls in both modes.
  The first per-pixel fractal implementation exceeded the budget and was replaced
  by the baked volume before the final review clips.
- The broader test run exposed unrelated Python/NumPy architecture failures,
  a sandboxed loopback-listener failure and stale beat-grid expectations from
  Ember's earlier `barIndex` addition. The changed surface-coordinate assertion
  was updated and its full targeted suite passes.

Raw evidence: `.local-tracks/flow-review/report.json`, with phone/reduced stills.
Reproduce with `node scripts/review-flow.mjs --verify`, `--cost`, or `--clips`.
`--reuse-baseline` retains unchanged baseline clips while replacing Flow footage.

Stop here for Brian's motion review. Do not wire Flow or other techniques into the
default ladder or begin Flares until the direction is accepted.

## Rathmore visibility correction — 8 November

Brian correctly flagged the original Rathmore comparison as almost black. Both
halves suffered from Plan G's cubic diffuse-light scaling at rung 1, compounded by
the existing arc exposure and particle-opacity reductions. The review should have
caught this before delivery.

The body now has a readable diffuse floor, with compensation at the first two
rungs that eases out by rung 3. Peak specular gating stays separate; the no-arc
Outhere treatment remains the same. This fixes the rendered scene, not just video
exposure. Verified Rathmore's actual rendered disc at 37 seconds: mean linear
luminance 0.01032. The clip exporter now rejects Rathmore renders below 0.008 and
records the measurements for both variants. Its 30–45 second comparison was
regenerated with the corrected body lighting.

## Rathmore audio identity — awaiting confirmation

Brian also reports that the soundtrack does not sound like Rathmore Lawn. The
export was compared against the catalogue source: the 15-second clip correlates
at 0.999708 with its decoded 30–45 second excerpt. Published source and local
`Roam2/ROAM-ARCHIVE/previews/Rathmore Lawn.mp3` are byte-identical (SHA-256
`01748ab4e50b5dbd3534bf4ae62d79c0f22287adc8c3185f638df471b13f59c6`).

Both Roam song 950 and site render 188470585 associate that audio with
`bleurgh1154dsddSDSdd.mp3`. These catalogue associations do not establish that it
is the song Brian means. A separate `RathmoreARR.als` project exists, without a
registered audio render; it must not be substituted on name alone. The intended
recording needs Brian's identification. Keep the site's associations unchanged
until then. Rathmore's musical alignment and artistic review remain unverified;
the exporter now blocks another labelled Rathmore clip while this dispute is open.
