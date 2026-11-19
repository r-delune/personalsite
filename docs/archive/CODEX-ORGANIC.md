# Organic particles — 31 October 2026

Implemented Brian’s request for organic particle visibility and individual colour/shade changes. Decision: **D-077**. Changes are local and uncommitted; the existing unrelated PWA, Astro, player CSS and other workspace work was left alone.

## What changed

- Surface density, dust density, text exclusion and physical horizon/ring occlusion now use a soft band of .08. Coverage attenuates both alpha and size; particles are hidden only at effectively zero opacity. Density thresholds advance at a bounded rate per rendered frame. Exclusion fields crossfade their seeded masks, including when rectangles appear, disappear or move. The final text highlight ceiling still applies immediately.
- Each particle has a seed-selected 4–12-second lifecycle and phase offset. Mixed seed components keep those phases and periods independent of the density mask, so the visible subset does not brighten together. Dust’s old faster opacity oscillation is replaced by this slow cycle; surface/ring grains use the same clock for their luminance. The multiplier has mean one, preserving average lifecycle brightness. Existing rare glints remain.
- Quality changes use a 1.5-second fade of the affected random cohort. Shrinking waits for a rendered zero-opacity frame before cutting the draw range. Growing extends the range with that cohort at zero, then fades it in. Mid-transition requests queue safely. `aOrder` identifies the immutable random buffer order; geometry is not rebuilt or reallocated.
- A colour front travels from the projected planet limb through the dust. The global value sets its reach. Seed offsets and individual .6–1.2-second temporal kernels determine each grain’s transition, including reversal. A fixed 16-sample control history is shared by the GPU; no per-particle CPU state or frame work was introduced.
- Five stable tone choices derive from the two cover hues: a light and dark version of each, plus neutral. Each seed keeps its choice. Surface colour is restricted to the sunlit limb, with darker albedo in terrain hollows. Browse mode retains its fixed neutral palette.
- Arrivals push the colour front outward, drops withdraw it, and shifts introduce local tint only near the entering band’s projected orbit. Band tint drains with the journey/playback envelope. Seeks restore the front history without replaying arrival or peak waves. Reduced motion retains its poster/still path.

No dependencies or render passes were added. The only new particle attribute is the preallocated draw-order scalar. Sun direction, transport, score format, player bar and PWA behaviour are unchanged by this work.

## Recordings

Open [the comparison viewer](artifacts/organic/index.html). It includes side-by-side views (before left, after right) and full-size originals:

| Scenario | Before | After | Comparison |
| --- | --- | --- | --- |
| Quality down/up | [Before](artifacts/organic/before-quality.mp4) | [After](artifacts/organic/after-quality.mp4) | [Side by side](artifacts/organic/quality-comparison.mp4) |
| Colour arrival | [Before](artifacts/organic/before-arrival.mp4) | [After](artifacts/organic/after-arrival.mp4) | [Side by side](artifacts/organic/arrival-comparison.mp4) |

These are ten-second controlled recordings with the same seed, camera, sun, two source colours and control requests. They isolate the actual scene renderer without audio/network timing variation. Quality drops to half at 2s and returns at 6s. The colour request advances from 2–5s. The after version derives its five tones using the same code as the runtime. Original baseline recordings were captured before editing the scene.

`before-recordings.json` and `after-recordings.json` retain the sampled control/fade timelines and shader errors. The comparison script also asserts that draw quality stays full during the fade out, reaches half afterwards, and extends to full while fading in.

## Verification

- **74 tests pass.** New coverage includes extreme density/exclusion threshold changes across seeds and terrain factors, combined alpha/size continuity, quality ordering and queued requests, odd-count boundary particles, lifecycle period/mean, front ordering/reversal/snap, and band-local tint/drain.
- Threshold-only tests hold motion, lighting and lifecycle inputs fixed. The bounded controls reserve headroom for alpha, size and exclusion attenuation; the conservative per-render bound is .098, below the requested .1. This is a bound for an individual particle’s opacity, not the sum of overlapping particles in a rendered pixel.
- `pnpm check`: zero errors, zero warnings; six existing hints. Preview build passes.
- Controlled recordings and native-audio integration checks report no browser or shader errors. Home/fullscreen scene activation, neutral browse and reduced-motion poster/captions pass.
- Apple M1 / ANGLE Metal samples retain approximately **60 fps** at native 2560×1440 and 1440×900 at DPR 2, with full particle quality. GPU samples are approximately 6–7 ms native and 8–9 ms Retina. `artifacts/organic/runtime-check.json` contains the final measurements. These are short local samples rather than a physical-phone or sustained-load claim.

The runtime verifier accepts `VISUAL_ARTIFACT_DIR` so this task’s measurements remain under `artifacts/organic/`; the prior minimal-home evidence is preserved.

## Reproduce

Run the dev server and set `LAB_URL` to its printed URL. `scripts/record-organic.mjs after` records the current scene; `scripts/compare-organic.mjs` assembles the saved before/after clips and viewer. `VISUAL_ARTIFACT_DIR=artifacts/organic node scripts/verify-journey-runtime.mjs` checks native playback, performance and reduced motion.

Recordings use the installed FFmpeg. This session supplied Playwright’s FFmpeg executable through the temporary `PLAYWRIGHT_BROWSERS_PATH=/tmp/organic-pw` runtime path; no dependency or system-wide installation was added. The historical before clips should be kept when re-recording the current scene.
