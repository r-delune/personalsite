# Vũ variety — Plan 39

## Part A — baseline, before devices

Captured from the Plan 38 Kohnut selection (236.07 s, eleven sections), with the current catalogue order. Native canvas frames exclude UI overlays. Distance combines linear-light mean luminance, mean RGB and spatial edge differences.

Calibration: {"clearest":{"from":15,"to":16,"luminance":0.020187121118132312,"palette":0.05001734068627765,"structure":0.029463303023140677,"distance":0.09411892937029695,"track":"Sa Pa"},"threshold":0.01694140728665345,"rule":"linear mean luminance delta + .3 × mean RGB delta + 2 × mean edge-map delta; threshold max(.003, 18% of clearest album change)"}

| Track | Minimum neighbour distance | Average | Below threshold | Repeated stage pairs |
| --- | --- | --- | --- | --- |
| Outhere | 0.06873 | 0.07233 | none | 0 |
| Kohnut Charm | 0.01170 | 0.03339 | 1–2, 2–3, 3–4, 5–6 | 4 |
| Sometimes Rain++ | 0.01894 | 0.03676 | none | 1 |
| Cloud Again | 0.01636 | 0.02131 | 4–5 | 1 |
| Roundy DN | 0.01259 | 0.03431 | 1–2, 2–3 | 4 |
| Eve | single section | — | none | 0 |
| Atlya | 0.01226 | 0.03696 | 8–9, 9–10, 13–14 | 6 |
| AiMB | 0.01542 | 0.04628 | 2–3 | 0 |
| Sa Pa | 0.03572 | 0.05420 | none | 10 |

Kohnut channels at each boundary:

| Locator | Stage | Changed channels |
| --- | --- | --- |
| BUILD | 1 | opening |
| peak: arp arrives | 2 | surfaceColour, face |
| beauty bell arrives | 2 | camera, face, mist |
| break ~ gets easier | 2 | camera, face, mist |
| drums leave BREAK weird interlude | 2 | surfaceColour, face |
| DROP heavy jungle breaks | 3 | face |
| DROP electro drums come in | 4 | camera, surfaceColour, face |
| return to original beauty | 4 | face, mist |
| BEAUTY | 5 | camera, face, mist |
| PEAK | 6 | camera, surfaceColour, face |
| FADEOUT | 1 | camera, surfaceColour, face, lines, mist |

Repeated stages across the album:

- Outhere: none.
- Kohnut Charm: 2→3 (beauty bell arrives); 3→4 (break ~ gets easier); 4→5 (drums leave BREAK weird interlude); 7→8 (return to original beauty).
- Sometimes Rain++: 1→2 (vox now, still moody, squealchy noise).
- Cloud Again: 5→6 (5).
- Roundy DN: 2→3 (swirls coming in); 3→4 (breathy  slow entry); 5→6 (basss); 6→7 (333).
- Eve: none.
- Atlya: 1→2 (DRUMS); 2→3 (BREAK); 4→5 (BREAK1); 5→6 (FLOATER); 6→7 (44); 14→15 (43434).
- AiMB: none.
- Sa Pa: 1→2 (bell enteres, arping, pulsing increaisng); 2→3 (bells alone now); 3→4 (break); 5→6 (tensions); 6→7 (bass comes in,); 8→9 (its a wall of noise, unsure where its gonna go); 9→10 (rain comes in, first sign of vupad); 10→11 (theme vuepad bass arrvies, mystery intensifies); 12→13 (its getting louder); 13→14 (basss arrives).

Why: discrete shape targets repeat where there are more locators than available stages; slow-build and dive-hold intentionally hold stages, and long codas contract to a limited set. Plan 35 alternates secondary look channels on repeated stages, which does not guarantee a visibly new picture. The old “the sun arrives / blurry lights” pair belonged to Kohnut’s previous set/render; the current first two labels are BUILD and peak: arp arrives.

Baseline performance: desktop 1280×720, DPR 1, full requested quality, eleven section midpoints, 60 native-time rendered frames each. GPU median 4.308 ms, p95 5.290 ms; CPU median 0.100 ms, p95 6.100 ms; draw calls 6/7. Raw query samples and frames remain in artifacts/variety/.

Device, colour, safety and final evidence will follow in the subsequent part commits.

## Part B1 — accidental black disc, reproduced and fixed separately

The look treatment could be enabled before asynchronous storyboard data arrived, while all four `uLookRoles` vectors still contained zero. Its opaque body shader then drew a black disc; the independent dust/rim systems remained visible. Delaying the storyboard request reproduced this exact mechanism with every role component zero (`artifacts/devices/startup-before.png` and JSON). This is a concrete normal-startup bug; the historical frame itself was not recorded, so it cannot be identified uniquely.

The fix seeds these uniforms from the existing cover-role calculation before any data arrives. The same delayed-data test now has finite, nonzero body/key colours and a visible planet (`startup-fixed.png`). It does not brighten authored dark sections after their data loads. The deliberate void below will have its own explicit body fade and ring.

## Part B — device renderer

Ten presets reuse the existing dust/rain/stream buffer, faces, eclipse light, flip uniform and camera. Downpour expands only the existing foreground cohort, with larger, longer, faster streaks; snowfall uses soft, slow flakes; rising reverses the integrated clock. No render pass, draw, geometry or per-particle CPU loop is added. Device state and signed motion clocks reconstruct from native time; transition state is preallocated. Void eases over two seconds on either side; flip retains a slow transition; reduced motion uses static pictures with cuts at locators.

Void explicitly blacks the opaque body and surface grains while retaining a thin ring, excludes dust from the disc and adds slight inward drift. Closeup uses an analytic 2D sphere radius of 2.4 NDC units, centre (-.45, -1.4), so there is no camera near-plane to cross; tiny uses radius .22. All ten desktop stills are in artifacts/devices/. Final cost measurements follow after assignment and colour work.

## Part C — locator-relative assignment and overrides

Device pools rotate on explicit DROP markers and sections following BREAK. Eligible unused devices are consumed in order; exhausted pools restart with the opposite camera. BREAK alternates void/quiet where that progression’s pool includes void. BUILD is a deliberate 20% preview of its following device (the exception to the otherwise prohibited adjacent full-device repeat). PEAK retains its existing signature and adds the first eligible pool device; a neighbouring track’s peak causes rotation to the next eligible device.

Every section receives a far/mid/close camera target unless its device sets tiny/closeup. All current album crossings change camera or device; two gently alternating secondary controls (rim and atmosphere) supplement the existing progression variations. Device and particle-colour-mode overrides are stored on cards, pass revision checks and follow named locator reattachment. They do not delete notes or replace source selections.

The private playback payload adds compact device tuples and a continuous, signed album device clock. Core section packing is lossless and keeps all nine stories below the existing 6 KiB cap. Authoring remains readable and unchanged by automatic assignment. B’s specified pool intentionally has no automatic void; it is available as an explicit override for a Kohnut interlude.

## Part D — warm BEAUTY surface

BEAUTY now applies a luminance-preserving warm tint at strength .7 to the solid surface and its surface grains, with matching atmosphere/particles. Warm cover tones are preferred; when the cover has none, gold and rose are used. Subsequent BEAUTY sections alternate tones. Native-time envelopes place 70% of the tint at the locator, settle over two seconds, and fade out over three seconds; reduced motion cuts. Void/tiny retain their picture, with warmth on the ring/particles rather than their body.

The real Kohnut surface-centre comparison at 194.85 s changes mean display RGB from (59.44, 76.12, 67.81) to (77.38, 72.95, 51.68), with the same camera and timing. `uBeautyBody` is .7. Evidence: artifacts/devices/beauty-before.png, beauty-warm.png and beauty-check.json; no shader/page errors.

## Part D2 — individual particle colour evolution

Existing index/seed attributes supply stable per-particle shades; no attribute buffer is added. Seed-space radial, side, top and random ranks rotate across changes. A wave has reached 20% at the locator and reaches 100% after min(6 s, a quarter section); reduced motion switches at the locator. Related shades vary in spread/depth/height/age modes, chosen by device or the card override. Slow anticipation uses at most 20% of grains (below the 25% safety ceiling), carrying the same cohort continuously into the next section’s spread. The final section’s 20% matches the next track’s first 20%. The global source/phase index and signed clock continue across the album; the next track’s real first-card colours arrive through the outgoing field.

A fixed maximum 3% dust cohort changes to the accent on hits and fades within .5 s. Colour changes preserve linear luminance; shade variation is stable rather than flickering. All per-particle work is in the existing vertex shader. CPU work is limited to preallocated uniform colours and scalar native-time sampling—no particle loop or per-frame allocation is introduced.

Four controlled demonstrations from a cover-derived cool palette to the permitted gold/rose fallback, each 5 seconds at 24 fps, are in artifacts/devices/colour-spread.mp4, colour-depth.mp4, colour-height.mp4 and colour-age.mp4. The first-frame shader progress assertion is .2; the last frame reaches 1. The clips show a controlled change, not an edit to Kohnut’s saved authoring. Colour and device tests, real shader checks and the full suite pass; final performance follows below.

## Part E — album constraints

The current nine-track audit passes all 71 section crossings, distinct neighbouring opening device/camera targets, distinct neighbouring peak devices and the 6 KiB payload cap. Opening targets differ while the inherited first sample still honors Plan 36’s smooth handover. Automatic downpour is eligible only at wetness ≥.4 and fades in between .4 and .5; explicit overrides and F’s ash interpretation bypass the water gate. Rising and snowfall remain available anywhere.

The signed stream clock meets exactly at each selected render’s actual endpoint; using rounded storyboard ends had introduced 0.45–3.9 ms seams, which is now corrected. Camera transitions precompute their incoming pose, so closely spaced locators cannot jump from an unfinished blend to a fully settled old target. All of this is native-time reconstructible and allocation-free in the frame loop. Detailed audit: artifacts/variety/album-checks.json.
