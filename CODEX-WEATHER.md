# Rain and outflow lab

Status: **PROPOSED — stopped for Brian’s review.** No song, storyboard, feed, public route, publication or deployment was changed. Existing uncommitted face-gallery work was preserved; its shared analytic 3D/4D simplex file is reused as a dependency.

Start the normal local dev server and open `/lab/weather?look=1`. Pick a line mode and a rain mode; mist can be combined with either. Sliders update live. The Sky transport plays public tracks; the local-recording picker uses the existing private catalogue and offline score bands. Select **Real track** to follow native playback time, including pause and seeks. **Tap arrival** sends one slow light wave; taps within three seconds do not retrigger it. The 390 px toggle reloads with a narrow canvas and the actual mobile tier. **H** hides the panels.

Save preset writes named settings to ignored `inputs/weather-presets.json`; reload restores saved choices from the dropdown. Saves require same-origin JSON and direct loopback. The page/API reject forwarded, phone-gateway and non-loopback-host requests; the authenticated phone gateway separately blocks both paths. Production route injection never registers this page or API.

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

Surface hits were omitted: matching rain impacts to the point surface would add point-shader work and a cross-pass contact model. The existing plan 21 ripples remain separate. Rivers uses a downward screen-space field and limb glow to suggest the join; it does not continue an actual traced river across passes. Falling-in is an analytic local velocity field, not particle integration. Storm lightning is a bounded smooth cloud swell rather than a sharp full-screen flash.

## GPU measurements

[Raw paired samples](artifacts/weather/cost-2026-11-20T01-06-30-336Z/summary.json). Three paired interleaved off/on rounds, same context, fixed seed/camera/quality/native time, 1527×851 CSS DPR2. Each block 2 s, first .5 s discarded. Renderer disjoint-safe GPU timer. No screenshot capture runs concurrently.

Device: `{'renderer': 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'dpr': 2, 'canvas': [3054, 1702]}`. Measurements include the complete renderer. Negative deltas do not establish an optimisation; lighting changes and GPU variance can affect totals. The first Exhale pair and the changing off baseline are retained. No effect is approved for integration by this table.

| Preset | Off ms | On ms | Median paired Δ ms | Individual paired Δ ms | Budget ms | Result |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| exhale | 15.486 | 15.353 | -0.133 | 6.181, -0.133, -0.137 | +0.8 | variable; not qualified |
| wake | 21.806 | 33.994 | 9.376 | 18.291, 9.376, 8.053 | +0.8 | OVER |
| rivers | 21.974 | 35.217 | 11.999 | 13.243, 10.417, 11.999 | +0.8 | OVER |
| prism | 7.899 | 14.615 | 6.739 | 7.879, 6.739, 5.727 | +0.8 | OVER |
| interference | 8.140 | 13.619 | 5.412 | 5.638, 5.412, 5.193 | +0.8 | OVER |
| veil | 8.262 | 12.095 | 4.319 | 4.319, 3.554, 5.646 | +0.6 | OVER |
| weeping | 8.259 | 14.186 | 5.790 | 5.790, 4.465, 5.927 | +0.6 | OVER |
| falling-in | 7.960 | 12.284 | 4.186 | 4.186, 6.128, 3.711 | +0.6 | OVER |
| lens-drops | 7.899 | 10.118 | 2.220 | 2.119, 2.220, 2.833 | +0.6 | OVER |
| storm-wall | 8.356 | 11.762 | 3.475 | 3.765, 3.405, 3.475 | +0.6 | OVER |
| ash | 8.662 | 9.667 | 1.023 | 0.774, 1.136, 1.023 | +0.6 | OVER |
| after-rain | 11.710 | 17.904 | 6.194 | 7.108, 6.194, 5.433 | +0.6 | OVER |
| veil-exhale-mist | 14.412 | 31.304 | 15.965 | 14.270, 27.992, 15.965 | +1.2 | OVER |
| storm-interference-mist | 13.138 | 30.881 | 17.743 | 7.862, 17.743, 21.909 | +1.2 | OVER |

Over-budget options for review: restrict noise evaluation to a shorter limb annulus; skip domain warp or the second family on the cheaper tier; reduce analytic rain depth layers; reuse the existing noise volume for a separately reviewed cheaper field. Lowering contour density alone does not remove the per-pixel simplex cost. Rendering weather at lower resolution would require a new target/pass and is outside this plan. Keep the effects lab-only until Brian chooses what is worth pursuing.

## Photosensitivity and reduced motion

The final rendered 30 Hz luminance screen completed on 20 November 2026.
Maximum frame areas changing linear luminance by more than .10 within 1/3 s:
storm-wall .00423%, line pulses .00987%, combined .03613%, all below 25%.
Raw report: `artifacts/weather/safety-2026-11-20T01-15-04-521Z/summary.json`.
This is a sampled screen at maximum controls, not an exhaustive certification.

Lightning rate is capped at .4 Hz; arrival waves cannot retrigger faster than once per three seconds. Reduced motion fixes the weather clock and music-driven amplitude, disables arrival waves, and leaves still rain/contours/refraction. The regression test includes a beat tap and changed transport/bands while reduced motion remains active. Existing text exclusions, the exposure path and the final composite text-luminance bound remain in their original order. This sampled screen is not an exhaustive guarantee over every slider combination, track or display.

## Verification

- `MIX_PYTHON=/usr/local/bin/python3.11 npm test`: 262 tests passed after fixing the reduced-motion arrival clock. The first sandboxed run could not bind the phone test’s loopback socket; the network-authorized runs exercised it successfully.
- `npm run check`: passed with zero errors and zero warnings; existing informational hints remain.
- `npm run build`: passed, including production-copy, metadata/CSP/link/accessibility basics and PWA checks across 54 HTML pages. No `/lab/weather` output exists.
- Browser checks exercised actual preset save/reload/restore, cross-origin rejection, forwarded/gateway rejection and the actual phone tier. Verification restored any pre-existing preset file afterward.
- Weather-off shader sources match the pre-task working-tree sources byte-for-byte, in four desktop/mobile and look-off/look-on cases. Fresh native pixel renders were **not byte-identical**: 207–700 channel bytes differed in the measured run, while repeating the unchanged baseline differed in 239–762 bytes. This is retained as a verification limit; exact final-frame byte equality is not claimed.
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
