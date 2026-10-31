# Minimal home and musical journey

Task 2b is committed as `d3f95a3`. Task 1 (D-074) replaces the home content with Brian’s exact intro and a single Listen/title/progress control, centred home framing and regenerated desktop/mobile posters. Home listening runs the marker/storyboard path with the menu visible; auto-fullscreen is removed. The overlay dims to .35 after 4s, while navigation stays at .65 and wakes on input.

Task 1 verification: 53 tests pass; `pnpm check` has no errors or warnings; preview build passes. Browser native-audio checks pass at 1440×900 and 375×812, including the exact intro spacing, no cover/shelf/hint, one main button, no overflow, dimming, home scene activation, and manual F/Escape. Eager home JavaScript fell from 96,001 to 89,247 bytes; scene/Three.js remain outside the eager graph. Evidence is under `artifacts/minimal-home/`.

Task 1 is committed as `03c59b2`. Task 2 (D-075) adds the continuous build, full palette and capped lighting/density progression on home and fullscreen. The 1 Hz samples are computed as arrays, quantised to 64 levels and deflated in JSON to meet the 6 KiB ceiling even for long mixes; they expand once at load. The largest storyboard is currently 5,551 bytes. The peak opens the camera to about 55% of the early moon radius; the final section settles to the home pose and grey. All peak effects are gated against seeks and replay. 58 tests and the type check pass. The initial full 12-image capture matrix passes with native playback and fixed labelled bridge seek positions, full particle quality and no shader/browser errors. Final captures and performance checks follow the governor fix in Task 3.

Manual item boundaries now win over feed boundaries, which win over score detections. The storyboard retains marker source, original time, bar-aligned reaction time, classification, energy-change strength and entering/leaving band. Eight-second means on either side determine arrival (>25% rise or entry from near-silence), drop (>25% fall), shift (dominant band changes) and turn. Equality at 25% is a turn unless dominance changes. Near-silence means energy below .04, followed by at least .04, on the score’s 0–1 scale.

Mix chapters are primary; analysis within them makes minor markers. The current 26' fixture has no validated published chapters, so it uses score markers until chapters are supplied. No tracklist was invented. Missing or mismatched scores produce unclassified gentle turns rather than invented energy events.

In storyboard mode, two bars of anticipation gather the dust and brighten the limb within D-070’s rim budget. Arrival releases the dust over six seconds, increases retained colour, adds aurora curtains and widens the camera/orbits. Layers accumulate up to four, reset at drops and drain in the last section. Drops hold a close, nearly grey, slower-dust state until arrival. Shifts retain the entering band’s bright orbit and fade the departing band, with a gentle camera angle change; turns use the ripple and angle change. Minor mix markers use a quarter-strength ripple, without changing persistent chapter layers. Camera scale and angle ease over two seconds alongside the existing shot glide. All effects use existing passes; no dependencies or per-particle CPU work were added.

Seek restores the persistent state and snaps the camera to its corresponding pose. It cancels the active bloom/ripple and suppresses anticipation of the next marker. Subsequent naturally crossed markers may react normally. Reduced motion retains the still-camera path, with no anticipation or bloom. Browse pages retain their original colour amount.

`/sky` now displays the next authored marker time, reaction kind, countdown to its aligned release, source, and minor status. Classification defaults and reaction strengths are ready for musical review there.

## Verification

- `node scripts/test.mjs`: 52 pass, including source priority, chapters, strict thresholds, eight-second windows, bar alignment, anticipation suppression and restored seek state.
- `pnpm check`: zero errors, zero warnings; six existing hints.
- `scripts/verify-section-markers.mjs`: browser integration test against the actual renderer, using a controlled bridge position clock and fixture storyboard. Checks anticipation, arrival bloom, held breakdown, band persistence, countdown and seek suppression. No browser or shader errors. Capture: `artifacts/section-markers/arrival.jpg`; measured uniforms and results: `artifacts/section-markers/verification.json`.
- Generated 30 storyboards; largest is 4,371 bytes, below the new 6 KiB ceiling.
- Native 2560×1440/DPR 1 browser sample measured about 30 fps and roughly 7 ms GPU time, with the existing governor reducing particles. This run does **not** establish the requested 55 fps target or a regression against D-072. It uses a controlled visual clock, not real-audio timing. Sustained foreground M1 performance and subjective musical threshold review remain to verify.

The full home/journey screenshot matrix requested for Tasks 1–3 is outside this Task 2b follow-up. The scoped browser capture verifies the new panel and visual integration.

## Existing workspace work preserved

Pre-existing tracked edits: `artifacts/visual-verification/real-audio.json`, `astro.config.mjs`, `scripts/build-pwa.mjs`, `scripts/check-site.mjs`, `src/pwa/policy.mjs`, `tests/launch.test.ts`, and `tests/pwa.test.ts`.

Other changes appeared during this session in `src/pages/index.astro` and `src/styles/listening.css`; they were left alone. Existing untracked PWA/deployment/listening-room/visual-depth artifacts, `CODEX-PWA-RELEASE.md`, Claude prompt files, listening/deployment helper scripts and the two loose seminar images were also left alone. This follow-up edits only storyboard generation/data, stage reaction code, the sky readout, its tests/verification artifacts, this report and D-073.
