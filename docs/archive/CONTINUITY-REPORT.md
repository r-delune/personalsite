# Plan E — continuity and authoring report

5 November 2026. Scope: [Plan E](../../claude/codex-12-continuity.md), using the existing working tree rather than resetting to the baseline commit. No new visual families, default-playthrough implementation, effect registry, catalogue reanalysis, publication or deployment.

## Result and evidence

### Follow-up: stretched planet reported during implementation

Brian's screenshots from 00:18–00:19 show an unintended rendering regression: a flattened globe with radial wedges and excessive haze. Forcing `uAspect = 1` and `uViewport = (1, 1)` in the current diagnostic scene reproduces that distinctive appearance. The compositor's initial control snapshots could overwrite renderer dimensions during implementation. The delivered code excludes aspect, viewport and DPR from those snapshots, retaining renderer ownership through ordinary composition and outgoing handoffs. This was not an authored look or an approved aesthetic change.

The current scene was checked on the homepage and with Doing The 66's real score/storyboard at 145 s. Both show a round planet. A regression test now exercises initial sizing and subsequent desktop/phone resizes through both composition copies. Six continuity tests pass. Local comparison images: [forced stale dimensions](../../artifacts/continuity/viewport-regression/forced-stale-viewport.png), [current playback](../../artifacts/continuity/viewport-regression/current-doing-the-66-145s.png), [current homepage](../../artifacts/continuity/viewport-regression/current-home.png). The forced diagnostic capture is a reproduction, not a historical screenshot of the intermediate code.

The final GPU matrix reports **zero detected visible teleports in 152 configurations**, sampling 2,000 stable particle IDs at modelled 30 and 60 Hz. Twelve injected 100/400 ms stalls are reported separately. Additional camera-compensated lifecycle checks cover resize, delayed changed plans and item changes on both trials and the synthetic fixture.

| Input | Final matrix configurations | Teleport flags | Injected stalls | Raw summary |
|---|---:|---:|---:|---|
| Synthetic fixture | 46 | 0 | 4 | [accepted synthetic](../../artifacts/continuity/accepted-2026-11-05T01-20-36-927Z/summary.json) |
| Electro | 44 | 0 | 4 | [accepted Electro](../../artifacts/continuity/accepted-2026-11-05T01-20-40-803Z/summary.json) |
| Monica3 | 62 | 0 | 4 | [accepted Monica3](../../artifacts/continuity/accepted-2026-11-05T01-20-44-690Z/summary.json) |

The matrix includes streams 0/.2/.4/.65/.85/1, a continuous sweep/reversal, every section boundary, authored hits, actual glyph assembly/release, exclusion edges, debris-ring motion, storm/rain/river, pause, buffering, repeated seeks and quality changes down/up. This includes Electro’s LIGHTS OFF/CRESCENDO and Monica3’s exact 277.280143/317.793103 s boundaries.

[Trial lifecycle evidence](../../artifacts/continuity/lifecycle-2026-11-05T01-11-28-623Z/summary.json) and [synthetic lifecycle evidence](../../artifacts/continuity/lifecycle-2026-11-05T01-14-59-875Z/summary.json) report zero teleport flags in their 18 configurations. Repeated settled seeks to 100 s from different starting positions produced exactly equal sampled screen coordinates, opacity and luminance. The JSON retains velocity-stop flags during interruptions; these are not relabelled as teleports.

### Baseline

Original source and working-tree diff were preserved privately under `.local-tracks/continuity-baseline/`. The original GPU runs remain under these timestamped directories:

- `before-final-2026-11-04T17-10-05-250Z` — Electro.
- `before-final-2026-11-04T17-10-14-993Z` — Monica3.
- `before-final-2026-11-04T17-10-21-949Z` — synthetic.

Re-evaluating their held-stream positions with the final displacement detector gives **567 / 547 / 559 flags**, respectively: 1,673 total. Stream-off cases have zero flags. Visibility is deliberately conservative before opaque-body occlusion, so this is a count of GPU diagnostic flags, not a claim that a listener saw 1,673 separate jumps. See [the baseline reanalysis](../../artifacts/continuity/comparison-1793840464439.json).

A later synthetic run exposed one additional surface step at 51.133333 s: a hit pressure ripple was removed at settle expiry while its displacement was nonzero. Its [failing run](../../artifacts/continuity/final-2026-11-05T00-54-33-919Z/summary.json), [targeted C1 repair verification](../../artifacts/continuity/hit-tail-c1-2026-11-05T01-03-52-579Z/summary.json), and final zero-flag matrix are all retained.

### What the probe measures

`probe-continuity.mjs` runs the production particle vertex shader on the GPU, then writes one RGBA32F texel per sampled ID: CSS x/y, point-centre fragment opacity and luminance. It does not calculate particle positions on the CPU. The cohort stratifies seeds across surface, far/mid/near dust and ring, including stream thresholds and inscription indices. Additional scenarios install actual exclusion fields and prepared glyph textures.

The detector uses each ID’s preceding velocity and a declared acceleration envelope, scaled by viewport height. The ordinary bound stays at 12 scene units/s². Hit and rapid signature-spread bounds come from their configured displacement and smoothstep duration, not fitted pixel distances. Float readback roundoff is accounted for. Displacement violations and velocity violations are retained separately; `dt > 50 ms` is separately a stall.

Lifecycle runs add a second GPU sample at a constant reference camera/viewport. Only opacity early-returns are disabled in that reference shader so offscreen coordinates remain available; actual visibility comes from the untouched production sample. This prevents camera changes or hidden-coordinate sentinels from becoming false particle jumps.

Point opacity is measured before opaque-body occlusion, bloom and lens processing. This over-includes potentially hidden far grains. The probe is a representative shader-motion diagnostic, not whole-frame optical flow or proof about every seed.

## Repairs and shader audit

| Site/source | Before | Repair/status and evidence |
|---|---|---|
| Section stream `fract` | Mixed a wrapped target with an orbit; partial coverage survived the relocation | Fixed seed membership, .08 band, zero-light handoff. Full stream path or full orbit; no intermediate position. End fades multiply complete coverage, including halo/sparkle/bloom input. All held-stream cases pass. |
| Storm/rain/river `fract` | Same partially mixed wrap representation | Full-path membership and complete endpoint masks. .48 handoff band covers the faster 2.4/s climax ramp with at least 40 ms of exact zero. Signature cases pass at both rates. |
| Hit pressure ripple | Event branch ended before the ripple’s lifetime | Ripple strength now follows a C1 strike/settle tail, including a smooth saturation. The previously flagged surface step passes unchanged detector settings. |
| Positional clocks | Drift/spin/flow/life/pulse/orbit depended on elapsed frame history | Selected-track phases reconstruct from native time and prepared integrals. Source-feature envelopes are prepared on the same native grid. The established slow folded-tempo two-bar breath is retained. Idle alone keeps ambient integration. |
| Item seed / plan changes | Visible paths could acquire a different seed/plan | Static selected-item seed; seek/item/late-plan/transport handoff retains the old grain state, renders exact zero, then reveals the new state. Normal handoff is about .5 s; an injected stall can delay presentation of the required zero frame. The opaque globe remains and its camera glides. |
| Glyph cohort / target ownership | Entering `writing` skipped stream motion immediately; cancellation/texture replacement could reassign visible grains | Glyph ownership also crosses zero contribution. Cue age uses native time. Cancellation renders zero before release; active target textures survive preparation of the next cue. Actual assembly/release is checked, with a failure if the scenario only falls back to captions. |
| Curl/exclusion branch thresholds | Tiny nonzero displacement could begin at a hard gate | Wind/exclusion gates now start with a C1 ramp while retaining the existing early-out for inactive work. |
| Quality prefixes / density / horizon | Existing D-077 lifecycle | Retained: soft masks; quality reaches zero, renders it, then cuts the range; recovery extends at zero. No geometry reseeding. Down/up scenarios pass. |
| Ring `sin(a)` side flag | Continuous orbit, side-dependent light/occlusion | No position selector or wrap; stable identity. Ring motion passes. |
| Onset, shower, complement and palette cohorts | Fixed seed selectors; changing envelopes/tints | Onsets illuminate rather than reposition; shower displacement has a bounded envelope. Complement/palette selection does not change particle paths. Dynamic plan/resource changes use the handoff/gates. |
| Life hashes, angular ripple `mod`, Earth UV wrapping, contour/grain `fract` | Seed constants, periodic field coordinates or light-only operations | No particle relocation selector. Life/field phases use native time; Earth remains resource-gated. No new texture/material is introduced. |

Reduced motion uses two static updates through zero contribution rather than leaving a pending fade indefinitely. Its browser check retained visible particles and found zero position change when the playhead advanced. `J` and the button produced a downloadable journal with a screenshot pair and all 12 channel-winner fields. See the `ui-*.json` evidence.

## Control ownership

`compositor.ts` commits once per rendered frame. Persistent state, continuous phases and bounded transients have separate typed inputs. Director/hit adapters now supply contributions for shared channels rather than competing writes to the rendered uniforms. Renderer resource and visibility uniforms retain their explicit renderer ownership.

| Channel | Before | Declared combination now |
|---|---|---|
| Palette | Fixed/story/look/mood writes | Reviewed section palette wins its channel; defaults fill unowned values. |
| Displacement | Legacy marker, director, hit and text mutations | Section-look owns path membership; director contributes bounded offsets; marker/gust contributions combine by max; text ceilings apply last. |
| Camera | Route/journey/marker scaling/director/hit/final filter | Camera owner combines framing factors; fixed preview overrides; interruption transform glides separately from grain relocation. |
| Light | Base/director/rhythm/surface/hit caps at different sites | Explicit bounded add/product and shared continuous headroom; existing hit exception remains, with its event tail. |
| Background / surface | Section look and passage world/resource state | Independent declared owners; no unrelated family clears an opted-in wash. World selectors change through contribution fades. |
| Text | Inscription plus earlier gesture attenuation | Inscription owns target/lifetime; final text ceiling also covers hit contributions. |
| Phases / events | Integrated phases beside native envelopes | Native positional phases; bounded native events with seek replay suppression. |
| Visibility / resources | Renderer lifecycle plus runtime targets | Renderer owns soft masks, ranges and resource readiness; compositor supplies resolved targets. |

The [complete 96-entry inventory](../../artifacts/continuity/ownership.csv) lists stage and lens uniforms, writers, clocks and rules. The sky overlay reports the current source winner per channel; the journal records those winners beside final renderer values. Dev preview toggles and phase-parameter edits also enter an explicit handoff.

## Protected authoring

Private recovered files:

- `.local-tracks/authoring/electrocratloe10_cm26.json`: six named locators, seven looks and six reviewed markers.
- `.local-tracks/authoring/monica3.json`: sixteen exact locators/looks, six selected gestures, and the breakdown `background: .22` / glow `.35` choice.

Both contain source identities, current master/ALS hashes, musical quarter-note positions, exact seconds, BPM, export origin/status, stable anchor IDs, poses and explicit opt-outs. Bar-1 origin still needs listening confirmation. Private source paths occur only in these ignored local files.

The [versioned schema](../../schemas/track-authoring-v1.schema.json) and [synthetic example](../../tests/fixtures/track-authoring.json) are shareable. The shared storyboard compiler merges reviewed channels over analysis and refuses stale, invalid or oversized output. It never drops required sections to meet 6 KiB. Measured compact sizes are **Electro 2,805 bytes; Monica3 4,912 bytes** (the earlier spec’s 4,907-byte figure was stale).

`local:analyze` discovers authoring by track identity, verifies master/ALS hashes before using it, and preserves authored opt-outs. Complete immutable bundles are written before the manifest is atomically switched. A missing previously declared authoring file also refuses replacement.

`reimport-track-authoring.mjs` produces a separate proposal, preserves looks by stable ID, and reports moved/deleted/ambiguous anchors. Duplicate names are not silently treated as unique IDs. Added/deleted/ambiguous anchors leave the last-good mapping intact for review.

`verify-trial-authoring.mjs` ran real reanalysis/compilation on copies of both caches: all storyboard values stayed exactly equal. A stale master hash failed while retaining the last-good entry. Unit tests cover stale ALS, immutable bundle collisions, exact boundaries, oversized required data and stable-ID reimport. The original trial caches were not reanalysed.

## Section comparisons and performance

[Open the section gallery](../../artifacts/continuity/review.html). All seven Electro and sixteen Monica3 sections have before/after images. The original whole-runtime baseline is retained with its lab overlay; it used the lab score, so its lighting/density comparison is limited. A second canvas-only A/B isolates original versus repaired particle shaders under identical controls and matching analysis.

Observed changes: full-path stream members replace partly displaced orbit grains, so dust distribution and apparent density differ. Glyph assembly/release now fades ownership instead of flying through an orbit/target mixture. Clock reconstruction changes historical phase offsets. The palettes, flow signs, face-glow settings, globe focal point, restrained breakdown wash and chorus return remain. These stills and schema checks establish preservation of choices, not artistic approval.

[Paired GPU raw data](../../artifacts/continuity/cost-2026-11-05T01-06-24-701Z.json) and [standard-median analysis](../../artifacts/continuity/cost-analysis.json): Apple M1/ANGLE Metal, 1200×900, DPR 1, six interleaved original/repaired shader pairs, 2 s blocks with .5 s discarded. Each condition retains **6 draw calls and 247,000 submitted points**. Observed median paired GPU change: **+0.737 ms**; paired p95 change: **+1.047 ms**; median-pair range **−1.597 to +2.145 ms**. This is noisy workstation evidence, not a no-cost claim or phone certification. An earlier contended GPU capture is separately retained and not used for this result.

Production adds no draw pass. Native tables prepare at data load; compositor/journal storage and copy operations prepare once. The new production sampling/composition path has no recurring allocations by source inspection. No heap-allocation profile was recorded. GPU diagnostic targets and screenshot copies are opt-in and excluded from the paired cost path.

## Checks and retained limitations

- Targeted continuity/authoring/storyboard suite: **58 passed**.
- `npm run check`: **0 errors, 0 warnings**; existing hints remain.
- `npm run build`: **passed**, including publication/PWA checks across 46 HTML pages.
- Full `npm test`: **180 passed / 3 environment failures**: two Python audio tests encounter an x86_64 NumPy/ARM interpreter mismatch; the phone-gateway test is denied loopback listening in the sandbox. These are not visual results.
- The first unprivileged preview listener was also denied; real-browser runs used the permitted loopback preview.

Early harness sweeps reversed velocity instantly and early pause cases advanced paused time; their raw files remain but are excluded from causal claims. A camera-reference prototype also emitted hidden-coordinate sentinels; that was corrected before the cited lifecycle runs. Disk exhaustion interrupted some superseded captures. Their partial files are not acceptance evidence.

Raw runs are retained under timestamped directories. Large JSON logs are losslessly gzip-compressed; decompressed SHA-256 was verified before removing redundant uncompressed copies. The `compression-*.json` index identifies the interrupted invalid JSON. Capture directories are ignored to keep multi-gigabyte evidence out of Git; summaries, comparison sheets and this report remain reviewable locally. No earlier run was overwritten by a later measurement.

Not verified: every particle/seed, full-length audible real-time playthroughs, physical-phone frame rate/battery, all possible future effect combinations, arbitrary sub-frame authored sections, or Brian’s listening alignment/taste approval. Existing optional instrument attack/release filters remain presentation contributors. The tested shader snapshots model 30/60 Hz native-time steps; they do not certify hardware sustaining those rates. No universal “jump-free” claim is made from this representative cohort.

## Next-plan proposal only

Build a conservative default from source palette, slow analysis and supported structure; label a duration-based fallback when analysis is unavailable. Reviewed authoring overrides only owned channels. Keep character/intensity separate from effect choice, and never infer drums from BPM alone.

A small future contract could be:

```ts
interface SketchV1 {
  type: string; version: 1;
  interval: [number, number]; seed: number;
  owns: Channel[]; contributes: Channel[];
  limits: { speed: number; acceleration: number; resources: ResourceBudget };
  prepare(context: PrepareContext): PreparedSketch;
  sample(nativeTime: number, out: SketchFrame): void;
  apply(frame: SketchFrame, out: Contributions): void;
  dispose(): void;
}
```

Persistent section state, phase integrals and transient envelopes stay separate. Validate bounds/ownership, resource readiness, quality/reduced-motion fallback, selector fades and seek reconstruction before accepting a sketch. Preserve last-good authored data on unsupported types. Implement the default and registry only in a later plan after Brian reviews the repaired trials.

Decisions: D-101/D-100 are proposed first; D-099 through D-096 record implementation and evidence in [DECISIONS.md](../../DECISIONS.md).
