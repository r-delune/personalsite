# Visual depth handoff — 31 October 2026

Local review: http://127.0.0.1:4357/sky. These changes have not been deployed.

## Delivered

Claude's ambient texture and dev viewer were committed first as `380735a` (`feat(stage): ambient texture layer and dev /sky viewer`). The three requested tasks are separate commits: playing state `804915f`, storyboards `02af14c`, and the depth/resolution commit containing this report.

**D-070 — Playing state.** The approved drift/rim/sparkle/density/atmosphere limits replace §8.4's older limits. A travelling bar-length limb pulse and softer low-band beat pulse use the native audio clock, authored BPM/beat origin, or the 120 BPM fallback. Presence enters over 1.5 seconds; three analytic spectral orbits enter over two seconds in the existing body pass. Section changes send an energy-weighted dust ripple. Seeks cancel the ripple and gate the pulse while it eases back. Idle baselines, fixed sun, exclusions and still frames remain.

**D-071 — Per-item storyboards.** `pnpm storyboards` and fixture preparation generate 30 deterministic JSON files from local scores, section metadata and cover artwork. Current files are under 2 KiB each; the generator enforces a 4 KiB ceiling. Five poses are selected by section energy and dominant band without adjacent repeats. Known BPM aligns camera changes to bar lines. Two cover colours are clamped to subdued HSL values, with quantisation headroom inside the requested saturation/lightness bounds. Only storyboard mode uses them, eased toward at most 60% tint; browse/listen keep the original accents. Title/artist and section markers show for four seconds. The fixed 26-second camera timer is removed.

Tracks currently use metadata/tempo fallback because no per-song score files exist. The mix exercises the scored path. “Analyse songs” in `/sky` retains Claude's score format; after analysis the dev endpoint regenerates storyboards. Reload the viewer to pick up freshly generated data already cached in the current session.

**D-072 — Depth and resolution.** The body now has five-octave terrain relief, derivative normals and a soft fixed-sun terminator. Dust streams through an analytic 3D curl field layered over its orbit. Desktop capacity is 160,000 surface points +80,000 dust points, with a further 7,000 variant-B ring points allocated (hidden in A). Mobile is 24,000 surface +7,350 dust +2,400 ring, within 1.5× prior counts. Buffers are allocated once; draw ranges step down under sustained pressure.

Desktop glow uses a thresholded half-resolution separable blur. Terrain remains below the glow threshold. Mobile and reduced motion skip the glow passes. Where supported, a positive-only R11G11B10 HDR target preserves dark detail at half the bandwidth of RGBA16F; the previous float/byte fallback remains. No runtime dependencies were added.

Quality tiers are session-latched `1 → .75 → .5 → .25 → .125`. Counts drop before DPR; only sustained pressure at the lowest tier permits resolution reduction. DPR starts at `min(devicePixelRatio, 2)` on desktop and 1.5 on mobile. Idle remains capped at approximately 30 fps desktop /20 mobile. The eight route posters were regenerated from the still scene.

## Accessibility and integration

The final composite still bounds highlights behind text at 0.14 sRGB with the existing exclusion falloff. `/`, `/music`, `/mixes`, `/about` were captured at 1440×900 and 375×812; all eight checks reported no horizontal overflow.

Reduced motion was verified both in `/sky` and on the real homepage. The lab's canvas pixels remain identical while audio plays. Seeking across a section updates the caption to `02 / 02` with the frame counter unchanged (`1 → 1`). The public homepage retains its poster and does not load the Three.js runtime, while a lightweight caption-only path still shows the track title in manually entered play mode. Captions reattach after Astro body swaps.

The `/sky` client previously imported server-only `astro:content` through the catalogue. Its mix projection is now client-safe. Player controls and PWA cache policy were not changed. The build-only PWA guard now matches the scene `runtime.*.js` filename exactly; its previous word-boundary regex also matched the harmless `rolldown-runtime` bundler helper. The production dependency graph confirms the scene and Three.js remain lazy.

## Measured performance

Chrome on this Mac, **Apple M1 via ANGLE Metal**, real native audio. Results are five-second samples after warmup, not guarantees for every device. GPU time comes from asynchronous disjoint timer queries, not JavaScript submission time.

| Case | Measured fps | GPU time | DPR / point tier |
| --- | ---: | ---: | --- |
| Native 2560×1440 pixels, playing | 60.04 | 6.04 ms at sample end | 1 / full |
| 1440×900 CSS, Ehten browse / storyboard | 60.02 /59.85 | median 7.46 /7.72 ms | 2 / full |
| 1440×900 CSS, Enrose browse / storyboard | 60.02 /60.06 | median 7.77 /7.85 ms | 2 / full |
| 1440×900 CSS, 26' browse / storyboard | 59.91 /59.86 | median 7.39 /7.46 ms | 2 / full |
| Idle desktop | 30.05 | median 8.85 ms | 2 / full |
| 2560×1440 **CSS at DPR 2**, 5K stress case | 60.03 | 8.38 ms at sample end | adapted to 1.5 /one-eighth |

The requested native 1440p playing target is met in this measurement. Full Retina rendering at 1440×900 also meets the playing target at full particle capacity. The 8 ms GPU target is not met in the idle sample or the extra 5K stress case; the latter retains frame rate by lowering counts and then DPR. These limits are retained explicitly rather than reporting every configuration as passing. Mobile screenshots are viewport checks on this Mac, not a physical-phone performance claim.

## Verification and captures

- `node scripts/test.mjs`: 48 tests pass, including caps, finite presence timing, seek gating, tempo fallback, deterministic sections/palettes/shots, bar alignment, browse tint isolation and monotonic GPU-aware quality steps.
- `pnpm check`: zero errors, zero warnings; six deprecation hints.
- Full browser pass: no page/console errors. Both unscored songs and the scored mix played; browse palette stayed fixed and storyboard palette/poses changed by item.
- `pnpm build`: passes after poster generation; 11 HTML pages, 10 precached pages, 62 assets, 846,404-byte cache, no renderer/Three.js in the eager dependency graph. See `artifacts/visual-depth/build.log`.

Repeat the depth measurements with `node scripts/profile-visual-depth.mjs`, then `node scripts/profile-visual-depth-native.mjs` for the native pixel check and section-caption proof. The existing listening-room profiler is preserved unchanged.

Machine-readable results: `artifacts/visual-depth/performance.json`, `native-check.json`, `public-reduced-check.json`. Captures are in the same folder:

- `sky-idle.png`; `sky-{ehten,enrose,mix}-{playing,paused,storyboard}.png`.
- `route-{home,music,mixes,about}-{1440,375}.png`.
- `sky-reduced-motion.png`, `reduced-section-caption.jpg`, `public-reduced-caption.jpg`.
- `storyboard-preview.jpg` shows the playing scene; `final-preview.png` shows the final title typography during entry.

Large PNG captures remain local review artifacts. The compact preview and result JSON are included with the depth commit.

## Remaining creative review

Try Ehten and Enrose to compare tempo-only character, then 26' for scored bands. In `/sky`, Camera switches home/storyboard; H hides the panel. On the site, F enters play mode. The useful next decision is whether the pulse/orbit strength and energy-selected framing feel right across a full listening session. No further approval is required to use the implementation locally.

Unrelated pre-existing changes remain uncommitted: Astro/PWA configuration and checks, earlier deployment/verification artifacts, the PWA release handoff, other listening scripts, the Claude prompt and loose images. They were not swept into these commits. Production was not changed.
