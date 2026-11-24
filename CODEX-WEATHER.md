# Rain and outflow lab

Status: **PROPOSED — stopped for Brian’s review.** This weather change alters no song, storyboard, feed or public route and has not been published or deployed. Concurrent first-impression/catalogue work is outside this report. Existing uncommitted face-gallery work was preserved; its shared analytic 3D/4D simplex file is reused as a dependency.

Start the normal local dev server and open `/lab/weather?look=1`. Pick a line mode and a rain mode; mist can be combined with either. Sliders update live. The Sky transport plays public tracks; the local-recording picker uses the existing private catalogue and offline score bands. Select **Real track** to follow native playback time, including pause and seeks. **Tap arrival** sends one slow light wave; taps within three seconds do not retrigger it. The 390 px toggle reloads with a narrow canvas and the actual mobile tier. **H** hides the panels.

Save preset writes named settings to ignored `inputs/weather-presets.json`; reload restores saved choices from the dropdown. Saves require same-origin JSON and direct loopback. The page/API reject forwarded, phone-gateway and non-loopback-host requests; the authenticated phone gateway separately blocks both paths. Production route injection never registers this page or API.

## Controls correction

The weather page no longer exposes Sky’s old 12-second particle-signature buttons. Its Rain and Outflow buttons select the actual analytic weather, stay active until changed, and show the selected combination. Choosing a preset restores its visibility controls if amount/layers were previously zero, while preserving the other effect, palette and drive. Sections modulate music drive; they do not automatically select new weather presets.

[Browser control verification](artifacts/weather/controls-2026-11-20/summary.json): all 28 off/preset selections across desktop and phone at quality .125 reached the intended renderer mode; every non-off selection changed the rendered frame. Tests used reduced motion to compare still frames. No browser/shader errors.

## Visual evidence

The gallery has **48 stills and 48 silent 10 s clips**, covering all 12 included presets on Outhere and Sometimes Rain++ roles, desktop 1280×720 and phone 390×844, DPR 1. Four contact sheets are below. Clips are **6 fps** for manageable local review; they are not evidence of smooth 60 fps motion or temporal safety. The two final-minute combinations use native scores and include the selected local recordings’ audio. No audio is versioned.

[Capture manifest](artifacts/weather/review-2026-11-20T00-56-28-339Z/summary.json). Palette picker: Outhere roles from the local reviewed source; Sometimes Rain++ from its public cover roles; Sa Pa uses the currently available private storyboard palette. Roundy DN is an explicit neutral preview. Local Sa Pa/Roundy source palettes currently share a purple fallback, so they should not be treated as verified distinct cover extractions.

![Outhere · desktop](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-sheet.png)

![Outhere · phone](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-sheet.png)

![Sometimes Rain++ · desktop](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-sheet.png)

![Sometimes Rain++ · phone](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-sheet.png)

| Preset | What is visible | Desktop clip | Phone clip |
| --- | --- | --- | --- |
| exhale | A dark eclipse silhouette; contour light surrounds the limb and runs outward. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-exhale.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-exhale.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-exhale.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-exhale.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-exhale.mp4) |
| wake | The contour field is concentrated on the right, as a current behind the planet. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-wake.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-wake.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-wake.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-wake.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-wake.mp4) |
| rivers | Downward contour tendrils, joined visually by limb glow. Surface river paths are not geometrically matched. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-rivers.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-rivers.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-rivers.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-rivers.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-rivers.mp4) |
| prism | Deep/key/air contours separate into narrow colour fringes. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-prism.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-prism.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-prism.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-prism.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-prism.mp4) |
| interference | A second scalar family crosses the first for shimmer. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-interference.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-interference.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-interference.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-interference.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-interference.mp4) |
| veil | Fine rain behind the disc, most visible near its lit rim. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-veil.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-veil.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-veil.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-veil.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-veil.mp4) |
| weeping | A narrow curtain below the lower limb. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-weeping.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-weeping.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-weeping.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-weeping.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-weeping.mp4) |
| falling-in | Locally gravity-directed segments bend toward the planet with tangential drift. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-falling-in.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-falling-in.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-falling-in.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-falling-in.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-falling-in.mp4) |
| lens-drops | A handful of sliding lens ellipses refract and slightly magnify the scene, with faint rims/trails. Phone tier keeps rims and skips refraction. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-lens-drops.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-lens-drops.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-lens-drops.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-lens-drops.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-lens-drops.mp4) |
| storm-wall | A narrow moving curtain darkens the scene, with a slow local cloud-light swell. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-storm-wall.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-storm-wall.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-storm-wall.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-storm-wall.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-storm-wall.mp4) |
| ash | Warm key-role specks drift upward. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-ash.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-ash.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-ash.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-ash.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-ash.mp4) |
| after-rain | Rain stops; a soft simplex mist rises outside the limb. [Still](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-after-rain.png) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-desktop-after-rain.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-desktop-after-rain.mp4) | [Outhere](artifacts/weather/review-2026-11-20T00-56-28-339Z/outhere-phone-after-rain.mp4) · [Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-phone-after-rain.mp4) |

Veil + Exhale + mist over the final 60 s: [Sa Pa](artifacts/weather/review-2026-11-20T00-56-28-339Z/sa-pa-last-minute.mp4) · [Sometimes Rain++](artifacts/weather/review-2026-11-20T00-56-28-339Z/sometimes-rain-last-minute.mp4).

Surface hits were omitted: matching rain impacts to the point surface would add point-shader work and a cross-pass contact model. The existing plan 21 ripples remain separate. Rain layers now have distinct depth-scaled velocities, speed-stretched lengths and .04/.12/.35 parallax weights. The real beat adds a bounded 12% lift to rain lighting. Rivers uses a downward screen-space field and limb glow to suggest the join; it does not continue an actual traced river across passes. Falling-in is an analytic local velocity field, not particle integration. Storm lightning is a bounded smooth cloud swell rather than a sharp full-screen flash.

## GPU measurements

[Raw paired samples](artifacts/weather/cost-2026-11-20T02-00-27-005Z/summary.json). Three paired interleaved off/on rounds, same context, fixed seed/camera/quality/native time, 1527×851 CSS DPR2. Each block 2 s, first .5 s discarded. Renderer disjoint-safe GPU timer. No screenshot capture runs concurrently.

Device: `{'renderer': 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'dpr': 2, 'canvas': [3054, 1702]}`. Measurements include the complete renderer. Negative deltas do not establish an optimisation; lighting changes and GPU variance can affect totals. Individual pairs and changing off baselines are retained. The earlier pre-final measurements remain separately in artifacts/weather/cost-2026-11-20T01-06-30-336Z; the table below uses the final renderer. No effect is approved for integration by this table.

| Preset | Off ms | On ms | Median paired Δ ms | Individual paired Δ ms | Budget ms | Result |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| exhale | 8.178 | 13.724 | 5.448 | 5.448, 6.185, 5.229 | +0.8 | OVER |
| wake | 9.161 | 16.383 | 7.144 | 8.118, 7.144, 5.471 | +0.8 | OVER |
| rivers | 9.978 | 16.729 | 5.777 | 5.777, 4.265, 9.373 | +0.8 | OVER |
| prism | 9.000 | 14.189 | 5.158 | 5.158, 5.116, 5.867 | +0.8 | OVER |
| interference | 9.082 | 13.687 | 5.056 | 5.056, 3.560, 5.086 | +0.8 | OVER |
| veil | 9.145 | 19.086 | 4.414 | 4.414, 3.054, 10.338 | +0.6 | OVER |
| weeping | 8.751 | 17.890 | 8.888 | 8.888, 9.139, 8.746 | +0.6 | OVER |
| falling-in | 8.416 | 12.104 | 3.688 | 7.688, 2.982, 3.688 | +0.6 | OVER |
| lens-drops | 9.161 | 11.238 | 2.077 | 2.467, 0.688, 2.077 | +0.6 | OVER |
| storm-wall | 9.623 | 11.883 | 2.256 | 3.121, 2.256, 2.046 | +0.6 | OVER |
| ash | 9.351 | 10.360 | 2.041 | 2.041, 2.061, -0.772 | +0.6 | OVER |
| after-rain | 10.180 | 16.196 | 6.115 | 6.016, 6.345, 6.115 | +0.6 | OVER |
| veil-exhale-mist | 9.659 | 25.060 | 14.931 | 14.931, 14.088, 17.747 | +1.2 | OVER |
| storm-interference-mist | 8.766 | 20.511 | 11.430 | 10.950, 11.430, 12.569 | +1.2 | OVER |

Over-budget options for review: restrict noise evaluation to a shorter limb annulus; skip domain warp or the second family on the cheaper tier; reduce analytic rain depth layers; reuse the existing noise volume for a separately reviewed cheaper field. Lowering contour density alone does not remove the per-pixel simplex cost. Rendering weather at lower resolution would require a new target/pass and is outside this plan. Keep the effects lab-only until Brian chooses what is worth pursuing.

## Photosensitivity and reduced motion

[Sampled luminance screening](artifacts/weather/safety-2026-11-20T01-20-31-202Z/summary.json). 12 s at 30 Hz; all exposed numeric controls at their maxima, except explicit per-test overrides. Final rendered sRGB converted to linear Rec.709 Y. Full-resolution 1280×720 readback via 2D canvas. Compare each frame with all preceding 10 frames (≤ 1/3 s); report maximum frame area changing Y > .10. Conservative sampled-area screening, not clinical certification or an exhaustive slider/track proof.

| Test | Maximum area changing linear Y > .10 within 1/3 s | Area screen |
| --- | ---: | --- |
| storm-wall-max | 0.0208% | passed |
| line-pulses-max | 0.0082% | passed |
| combination-max | 0.0920% | passed |

The initial broad-glow version failed the area screen (37.13% for line pulses and 43.34% combined). Broad moving line radiance is now bounded at .025 per channel with hue-preserving scaling; bloom-strength light is confined to a thin screen-space limb band. The final maximum-control measurements above supersede the initial failed run, retained in `artifacts/weather/safety-2026-11-20T01-09-43-867Z/summary.json`.

Lightning rate is capped at .4 Hz; arrival waves cannot retrigger faster than once per three seconds. Reduced motion fixes the weather clock and music-driven amplitude, disables arrival waves, and leaves still rain/contours/refraction. The regression test includes a beat tap and changed transport/bands while reduced motion remains active. Existing text exclusions, the exposure path and the final composite text-luminance bound remain in their original order. This sampled screen is not an exhaustive guarantee over every slider combination, track or display.

## Verification

- `MIX_PYTHON=/usr/local/bin/python3.11 npm test`: 266 tests passed after fixing the reduced-motion arrival clock. The first sandboxed run could not bind the phone test’s loopback socket; the network-authorized runs exercised it successfully.
- `npm run check`: passed with zero errors and zero warnings; existing informational hints remain.
- `npm run build`: passed, including production-copy, metadata/CSP/link/accessibility basics and PWA checks across 33 HTML pages. No `/lab/weather` output exists.
- Browser checks exercised actual preset save/reload/restore, cross-origin rejection, forwarded/gateway rejection and the actual phone tier. Verification restored any pre-existing preset file afterward.
- Weather-off shader sources match the controlled baseline byte-for-byte in four desktop/mobile and look-off/look-on cases. The baseline contains the pre-task working-tree scene plus the separately committed ring guard from ce30ba5, so that concurrent first-impression change is held equal. [Verification result](artifacts/weather/verification-2026-11-20T01-24-24-403Z/summary.json). Fresh native pixel renders were **not byte-identical**: 229–791 channel bytes differed in the measured run, while repeating the unchanged baseline differed in 243–749 bytes. This is retained as a verification limit; exact final-frame byte equality is not claimed.
- No new passes, framebuffers or draw calls; the same six desktop calls and existing point geometry are retained. Weather settings use packed arrays plus the shared clock. The weather GLSL is injected only for the local weather lab/evidence harness.

Evidence scripts: `scripts/review-weather.mjs`, `scripts/probe-weather-cost.mjs`, `scripts/probe-weather-safety.mjs`, `scripts/verify-weather.mjs`. Use `LAB_URL` to select the loopback dev server and `WEATHER_OUT` for a unique output directory. The pixel verifier accepts `WEATHER_BASELINE` pointing to a pre-task scene copy; generated evidence and saved choices remain private/ignored.

## Brian’s review

| Preset | Keep / tweak / kill | Notes |
| --- | --- | --- |
| exhale | | |
| wake | | |
| rivers | | |
| prism | | |
| interference | | |
| veil | | |
| weeping | | |
| falling-in | | |
| lens-drops | | |
| storm-wall | | |
| ash | | |
| after-rain | | |
| Veil + Exhale + mist | | |

Ending move for Vũ’s closer: ____________________

Review stop: no automatic weather states, ending moves, album rules or storyboard pins have been installed.

## Plan 29 stop / Plan 30 handoff — 23 November 2026

Brian explicitly stopped Plan 29 after the active weather visibility measurement. The workbench Position path was reproduced directly (Cloud Again 20/45/198s): authored look was disabled, saved face/weather playback was disabled, and section clicks selected a four-second lead-in then weather-only manual mode. The implementation now enables the authored look, follows saved section colour/face/weather on Position and section clicks, seeks the section itself and preserves paused playback. Manual weather controls remain an unsaved audition of weather over the selected face. Unsupported W-stage card badges and the dead surface-hits sentence were removed. Save now requests an automatic rebuild, with explicit failure feedback and Retry rebuild recovery. That automatic-save flow has **not** yet received its final browser save/rebuild verification; no new Plan 29 work is to start.

The direct after reproduction showed the selected sections 0/5/1 at 20/198/45s, saved playback enabled, authored rendering enabled and the requested native time rendered while paused. Evidence: artifacts/plan29/workbench-regression/. Fourteen focused timeline/orchestration tests passed immediately after the sampler additions; the subsequent weather-focused run completed with 20 passed and 0 failed (artifacts/plan29/workbench-regression/focused-tests.log). This is not the requested full test/check/build result.

The active preset step completed: all six line selections and eight rain selections were measured at Cloud Again 20s and its 190s private peak, on Apple M1 at 1527×851 CSS DPR2. Full-frame on-minus-off luminance was split inside/outside the globe; each phase has 28 stills and two preset grids. The candidate's heaviest observed preset was line-exhale; paired median GPU delta was +2.809 ms against its 0.8 ms budget: **not met**. The baseline's heaviest observed preset was line-prism, +0.223 ms. These are different observed heavy presets, not an isolated paired before/after estimate. Capture errors in the completed candidate run: 0. Visibility measurements do not themselves establish clear/distinct artistic results or photosensitivity safety.

No visibility reduction was applied after the failed budget. During this step Claude supplied the Plan 30 base/CAPS/rung/exposure changes and enabled WEATHER_VISIBLE throughout development. Those working-tree edits are retained. The completed Plan 29 capture is not Plan 30's matched old-params/new-params comparison, and its runtime/params provenance was not isolated against the concurrent edits. The weather patch file was not applied.

Current status: Plan 29 stopped; Plan 30 step 1 awaits Brian's npm test && npm run check && npm run build output. Nothing committed, published or deployed. Plan 30 comparison, peak/text gates, floor tests and hard-coded-value test updates have not begun. The two specified NumPy mix-ingest failures are environment exceptions; do not silently waive other failures. D-133 records the superseding values.
