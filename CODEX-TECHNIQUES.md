# Technique catalogue

Plan 59 D, plan 58 implementation complete. Browser certification pending. The registry restores explicit sky branches without making them permanent. Actual drivers are recorded below. IDs and numeric codes are append-only. Nothing is retired.

Historical comparison: cf861a8 removed the permanent nebula and shafts and disabled horizon/deep branches. The new catalogue restores these as explicit selections. History feedback was removed in 85f450f after it had already been globally disabled. Its new optional sky-only render targets allocate only when selected, reset on native seeks and exclude the main globe and title. Surface feedback remains a separate procedural technique.

Starting policy keeps rings, history, burst and contours off but previewable. Existing authored devices and faces remain intact. Registry world entries are available choices, not six simultaneous default worlds.

## Registry

| Code | ID | Family | Status | Improv | Driver |
|---|---|---|---|---|---|
| 1 | sky-nebula | Sky | available | false | atmosphere-glsl.ts / catalogue sky 1 |
| 2 | sky-mist | Sky | moment | true | atmosphere-glsl.ts / catalogue sky 2 |
| 3 | sky-glow | Sky | moment | true | atmosphere-glsl.ts / catalogue sky 3 |
| 4 | sky-aurora | Sky | peak | true | atmosphere-glsl.ts / catalogue sky 4 |
| 5 | sky-shafts | Sky | available | false | atmosphere-glsl.ts / catalogue sky 5 |
| 6 | sky-glints | Sky | on | true | atmosphere-glsl.ts / catalogue glints |
| 7 | sky-horizon | Sky | available | false | atmosphere-glsl.ts / catalogue sky 6 |
| 8 | sky-deep | Sky | available | false | atmosphere-glsl.ts / catalogue sky 7 |
| 9 | sky-organic | Sky | available | false | body.ts / uOrganic |
| 10 | sky-void | Sky | available | false | atmosphere-glsl.ts / uAtmosphere.z |
| 20 | weather-rain | Weather | on | true | atmosphere-glsl.ts / uBackdrop |
| 21 | weather-snow | Weather | on | true | atmosphere-glsl.ts / uBackdrop |
| 22 | weather-downpour | Weather | available | false | atmosphere-glsl.ts / uBackdrop |
| 30 | particle-halo | Particle states | available | false | points-main.ts / uParticleState 0 |
| 31 | particle-rain | Particle states | available | false | points-main.ts / uParticleState 1 |
| 32 | particle-still | Particle states | available | false | points-main.ts / uParticleState 2 |
| 33 | particle-smoke | Particle states | available | false | points-main.ts / uParticleState 3 |
| 34 | particle-void | Particle states | available | false | points-main.ts / uParticleState 4 |
| 35 | particle-swarm | Particle states | available | false | points-main.ts / uParticleState 5 |
| 36 | particle-burst | Particle states | off | false | points-main.ts / uParticleState 6 |
| 37 | particle-embers | Particle states | available | false | points-main.ts / uParticleState 7 |
| 40 | texture-shafts | Particle textures | available | false | points-main.ts / uAtmosphere.x 0 |
| 41 | texture-fog | Particle textures | available | false | points-main.ts / uAtmosphere.x 1 |
| 42 | texture-aurora | Particle textures | available | false | points-main.ts / uAtmosphere.x 2 |
| 43 | texture-ink | Particle textures | available | false | points-main.ts / uAtmosphere.x 3 |
| 44 | texture-bokeh | Particle textures | available | false | points-main.ts / uAtmosphere.x 4 |
| 45 | texture-film | Particle textures | available | false | points-main.ts / uAtmosphere.x 5 |
| 46 | texture-warp | Particle textures | available | false | points-main.ts / uAtmosphere.x 6 |
| 50 | dust-depths | Legacy dust | on | false | points-main.ts / uCullDustDensity |
| 60 | world-drift | GPU worlds | on | true | particle-runtime.ts / worldSection drift |
| 61 | world-rain | GPU worlds | on | true | particle-runtime.ts / worldSection rain |
| 62 | world-storm | GPU worlds | on | true | particle-runtime.ts / worldSection storm |
| 63 | world-ocean | GPU worlds | on | true | particle-runtime.ts / worldSection ocean |
| 64 | world-ember | GPU worlds | on | true | particle-runtime.ts / worldSection ember |
| 65 | world-snow | GPU worlds | on | true | particle-runtime.ts / worldSection snow |
| 70 | surface-nebula | Surface layers | available | false | surface-synth.ts / uSynth 0 |
| 71 | surface-feedback | Surface layers | available | false | surface-synth.ts / uSynth 1 |
| 72 | surface-warm-digital | Surface layers | available | false | surface-synth.ts / uSynth 2 |
| 73 | surface-ink | Surface layers | available | false | surface-synth.ts / uSynth 3 |
| 74 | surface-heat | Surface layers | available | false | surface-synth.ts / uSynth 4 |
| 75 | surface-cloud | Surface layers | available | false | surface-synth.ts / uSynth 5 |
| 76 | surface-growth | Surface layers | available | false | surface-synth.ts / uSynth 6 |
| 77 | surface-marble | Surface layers | available | false | surface-synth.ts / uSynth 7 |
| 90 | face-terrain | Faces | available | false | faces.ts / uFace 0 |
| 91 | face-veins | Faces | available | false | faces.ts / uFace 1 |
| 92 | face-night-lights | Faces | available | false | faces.ts / uFace 2 |
| 93 | face-bands | Faces | available | false | faces.ts / uFace 3 |
| 94 | face-contours | Faces | off | false | faces.ts / uFace 4 |
| 95 | face-cells | Faces | available | false | faces.ts / uFace 5 |
| 96 | face-ripples | Faces | available | false | faces.ts / uFace 6 |
| 97 | face-vortex | Faces | available | false | faces.ts / uFace 7 |
| 98 | face-iridescence | Faces | available | false | faces.ts / uFace 8 |
| 99 | face-x-ray | Faces | available | false | faces.ts / uFace 9 |
| 100 | face-digital | Faces | available | false | faces.ts / uFace 10 |
| 110 | device-rising | Devices | available | false | devices.ts / uDevice 1 |
| 111 | device-downpour | Devices | available | false | devices.ts / uDevice 2 |
| 112 | device-void | Devices | available | false | devices.ts / uDevice 3 |
| 113 | device-snowfall | Devices | available | false | devices.ts / uDevice 4 |
| 114 | device-orbit | Devices | available | false | devices.ts / uDevice 5 |
| 115 | device-vortex | Devices | available | false | devices.ts / uDevice 6 |
| 116 | device-backlight | Devices | available | false | devices.ts / uDevice 7 |
| 117 | device-flip | Devices | available | false | devices.ts / uDevice 8 |
| 118 | device-closeup | Devices | available | false | devices.ts / uDevice 9 |
| 119 | device-tiny | Devices | available | false | devices.ts / uDevice 10 |
| 120 | device-digital | Devices | available | false | devices.ts / uDevice 11 |
| 121 | device-particles | Devices | available | false | devices.ts / uDevice 12 |
| 130 | theme-ember | Theme washes | available | false | themes.ts / uTheme 1 |
| 131 | theme-aurora | Theme washes | available | false | themes.ts / uTheme 2 |
| 132 | theme-gold-rain | Theme washes | available | false | themes.ts / uTheme 3 |
| 140 | light-flares | Globe and light | on | false | body.ts / uFlareA |
| 141 | light-eclipse | Globe and light | on | false | body.ts / uEclipse |
| 142 | light-ember | Globe and light | on | false | body.ts / uEmber |
| 143 | light-moon | Globe and light | on | false | body.ts / uSurfaceMood |
| 144 | light-rim | Globe and light | on | false | body.ts / blendRimColour |
| 145 | light-colour | Globe and light | on | false | points-main.ts / uColourMoment |
| 150 | motion-camera | Motion | moment | true | technique-runtime.ts / uCenter and uRadius |
| 151 | motion-rare | Motion | moment | true | technique-runtime.ts / uRadius |
| 152 | motion-outflow | Motion | available | false | weather-glsl.ts / uOutflow |
| 160 | reveal-veins-inside | Reveals | available | false | reveal-runtime.ts / uReveal 1 |
| 161 | reveal-veins-sky | Reveals | available | false | reveal-runtime.ts / uReveal 2 |
| 162 | reveal-frost-inside | Reveals | available | false | reveal-runtime.ts / uReveal 3 |
| 163 | reveal-branches-sky | Reveals | available | false | reveal-runtime.ts / uReveal 4 |
| 164 | reveal-fractal-inside | Reveals | available | false | reveal-runtime.ts / uReveal 5 |
| 165 | reveal-fractal-sky | Reveals | available | false | reveal-runtime.ts / uReveal 6 |
| 180 | ring-shockwave | Off for good reason | off | false | body.ts and points-main.ts / uShock |
| 181 | ring-debris | Off for good reason | off | false | points-main.ts / uRingAlpha |
| 182 | history-feedback | Off for good reason | off | false | history-feedback.ts / uTechniqueHistory |
| 200 | face-soft-cloud | Faces | available | false | living-face-glsl.ts / uWorldFace 1 |
| 201 | face-wet | Faces | available | false | living-face-glsl.ts / uWorldFace 2 |
| 202 | face-living-bands | Faces | available | false | living-face-glsl.ts / uWorldFace 3 |
| 203 | face-deep-glass | Faces | available | false | living-face-glsl.ts / uWorldFace 4 |
| 204 | face-cracks | Faces | available | false | living-face-glsl.ts / uWorldFace 5 |

## Verification

Registry checkpoint validation preceded the controls and scheduling described below. Browser control is unavailable, so no new effects or history feedback have been visually certified. Four portable gates are run for this checkpoint.

## Storyboard controls (plan 58 C)

The existing Vũ storyboard now contains the grouped catalogue in Tools, with search, Solo, statuses and improv checkboxes. Section techniques are in the selected-section card. Checkbox changes preview immediately. Save section techniques writes only `techniques-vu.json`. Status saves write only `technique-status.json`. Saves are serialized, validate IDs and current locator times, reject conflicting exclusive families and enforce the compiled 8 KiB limit before writing. A world selection is applied as a track foundation. Original authored face/device settings remain unchanged until explicitly overlaid.

Notes suggestions read the current listening-note draft and offer an ID chip. Clicking a chip edits only the textarea. This implementation never posts to the notes endpoint or changes its existing save handlers.

The catalogue contact-sheet button captures every Solo from the existing real canvas, with particles and palette, and downloads one labelled sheet. It does not create another review page. **The button and the final Solo/Save flows have not been exercised in a browser** because computer-use tools are unavailable. No catalogue sheet is claimed as captured. Full checks pass with 454 portable tests. All nine current private stories remain under 8 KiB (largest 8000 bytes). This checkpoint adds persistence and preview, while automatic catalogue scheduling is the next part.

## Automatic scheduling (plan 58 D)

Public improvs load only the catalogue policy, never Vũ selections or notes. The public index carries known technique IDs, statuses and improv booleans. Changing policy rebuilds that index for the next preview. Plans use only ticked entries whose status is on, moment or peak. A stable track-ID seed chooses at most two nonoverlapping 8–12 second sky moments and one late device/camera moment. The first third has no extra moments. Peak-only candidates must fit a peak. Mist is capped at two occurrences. Native seeks sample smooth envelopes directly. Short tracks omit moments that cannot fit. The GPU signature now has a separate native-time position in the final third, regardless of an earlier musical peak.

Vũ also uses the starting sky/camera policy while preserving authored faces and devices. Available choices add no automatic driver. Off burst/contours/rings remain in source and Solo-able. Catalogue metadata is appended after the existing compiler compaction so its overhead cannot discard any older visual data. Save checks reject over-budget additions instead.

Verification: 456 portable tests pass, check has no errors or warnings, build and privacy scan pass. Seeded policy tests cover 100 track IDs, eligibility, first-third silence, peak gating and moment caps. Browser playback, the contact-sheet download and GPU costs of restored effects remain unchecked.

## Additive living-face entries (plan 55)

Codes 200–204 add `face-soft-cloud`, `face-wet`, `face-living-bands`, `face-deep-glass` and `face-cracks`. Their driver is `living-face-glsl.ts / uWorldFace` 1–5. All are in Faces, status available, improv false. The existing face entries and short codes are unchanged. See `CODEX-LIVING-FACE.md` for the shader, native-time tests and unverified GPU/capture requirements.

## Final audit

`99ac6a0` closes policy gaps: worlds use the same checkbox/status eligibility as extra techniques, disabled session choices and world locks are filtered, and disabling all worlds retains the calm stage. The six world foundations start on with improv checked, one chosen per track. This preserves plan 57 while allowing Brian to disable individual worlds. Their on status does not schedule six worlds. Weather backdrops follow Rain/Snow, while indexed authored contributions and automatic reveals respect off status. Explicit section picks and Solo can still preview off effects. Catalogue reveal saves share late-section, peak and album caps with narrative controls. Status/section saves preserve the last valid file on validation failure.

The final four gates pass with 464 tests. The largest current private story is 8136 bytes. Real-browser Solo, status/section saving, contact-sheet export and restored-effect performance remain unchecked.
