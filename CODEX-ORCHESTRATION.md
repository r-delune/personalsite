# Vũ orchestration — implementation checkpoint

## Plan 32 checkpoint — 27 November 2026

Part 1 is complete per Brian's handoff: commits 7238cbe and cd75e3a (amended), checks passed. The current checkout records the amended visibility/Part A commit as 04b8937. Do not repeat the backlog work. Plans 29 and 30 are closed at this checkpoint; their historical visual-review limitations remain recorded below and in their archived plans.

Parts 2–3 are implemented. Brian authorized Codex to run checks directly on 27 November, superseding the manual-check restriction. Use `MIX_PYTHON=/usr/local/bin/python3.11 npm test && npm run check && npm run build`. The full 296-test suite, Astro check and production build passed; a production CSS leak found during artifact inspection was then corrected and the checks rerun before committing. The shared dev bar, worksheet album/checklist links, temporary legacy redirects, link repairs and regression tests are in place. The unused `src/lab/projects/index.astro` had no imports or route registrations and was removed; its image was retained. Retired editor files remain for at least a week after the redirects are introduced. Fourteen plans (16–30; no plan 23 file exists) and eight reports moved to `docs/codex-plans/` and `docs/archive/`; references and report writers follow the new locations. HOW-TO-USE.md explains the tools.

The existing `inputs/catalogue-edits.json` change is Brian's and remains outside this work. No authoring cards, Ableton sets or audio files were changed. Nothing was published or deployed. Part 2 is committed as 42bc30a and Part 3 as 0538807. Production output contains no dev-bar styles, markup or script.

Plan 32 Part 4 has reached its review stop. Part B is abff9a7, the Part C review checkpoint is 311237e, and the concurrent 5fc10e3 checkpoint contains the initial Part D implementation. The final follow-up closes the compact-support wind continuity and sampled GPU gates. Full final checks: 304/304 tests, Astro zero errors/warnings (29 hints), production build passed. Ten production-shader continuity cases (8,100 frames) have zero teleport/velocity flags; five safety screens pass. Fourteen matched-audio clips verify at 30 fps. All seven protected cards retain their fingerprints. See CODEX-RAIN.md for final paired GPU numbers, raw evidence, historical/physical-phone limits and the empty review table. Cloud Again's particle rain remains opt-in until Brian reviews it. Stop here; deploy nothing.

Updated 22 November 2026. Private draft work only; nothing published or deployed. This is an incomplete verification checkpoint, not approval of the visual result.

## Selected recordings

Brian chose the existing 5:07 Cloud Again and explicitly requested the 56-second Outhere_DN2x_SAFECM261 render with a separate timing proposal. Kohnut Charm was relinked to the matching `_cm26..als` set and the newer 5:07 render. Kohnut and Outhere analysis completed during implementation (logs in artifacts/orchestration). Audio files and Ableton sets were not edited.

Original 1:44 Outhere document fingerprint matches the preserved source: **true**. Its seven reviewed cards remain in the original document; the short-render draft is separate.

## Section counts

| Track | Before | Current draft | Plan target | Notes |
| --- | ---: | ---: | ---: | --- |
| Outhere | 7 | 4 | 7 | Locator boundaries retained; long gaps split from existing score |
| Kohnut Charm | 4 | 10 | 7 | Locator boundaries retained; long gaps split from existing score |
| Cloud Again | 4 | 9 | 7 | Locator boundaries retained; long gaps split from existing score |
| Sometimes Rain++ | 5 | 8 | 6 | Tempo automation requires upstream seconds import |
| Roundy DN | 3 | 11 | 6 | Locator boundaries retained; long gaps split from existing score |
| Eve | 5 | 8 | 9 | Locator boundaries retained; long gaps split from existing score |
| Atlya | 5 | 10 | 10 | Locator boundaries retained; long gaps split from existing score |
| AiMB | 4 | 7 | 6 | Locator boundaries retained; long gaps split from existing score |
| Sa Pa | 3 | 19 | 11 | Locator boundaries retained; long gaps split from existing score |

The plan targets total 69 source rows; the selected recordings currently produce 86 sections. Strong locator boundaries were retained rather than removed to hit a target. Outhere’s shorter approved selection cannot retain the original seven timings. Sometimes Rain++ has tempo automation; its locator timing remains blocked pending an upstream seconds import, so its detected timing is subdivided instead.

## Implemented

- Proposed plain-name locator grammar, shared fixture updates, nearby-label coalescing, numeric-name-safe normalization, and public field allow-listing. Out-of-render markers are reported; near-end markers cannot create zero-length sections.
- Existing-band split pass, bar snapping, act labels, manual Split here / Merge, atomic authoring writes and last-good copies. Later changed locators replace manual subdivisions.
- Exact nine-track table and 69 source score rows in inputs/vu-orchestration.json, with eight handover descriptions. Private album orchestration block and draft looks applied to 86 selected-render sections. Reviewed/redo cards are skipped.
- Revision-bound dry run and apply in the workbench and board; amber same-as-previous and rules 8–10. Split inheritance changes mist/lead rather than silently cloning an identical look.
- Private weather/face timeline projection, bounded arrival/build markers, compact weather/marker transport, public stripping, and 6 KiB preflight. Latest captured private payload audit validates all nine.
- Watch the album uses score-bearing URLs; handover mode queues 20-second tails and 24-second heads with four-second overlap (40 seconds per join). This implementation has not been verified by completed native playback.

## Warnings and substitutions

- Kohnut Charm: Develop 1 lands 15.0s from its expected time
- Kohnut Charm: Reveal 1 lands 12.9s from its expected time
- Eve: Develop 3 lands 12.0s from its expected time
- Eve: Build lands 17.0s from its expected time
- Eve: PEAK lands 15.0s from its expected time
- AiMB: Develop lands 11.3s from its expected time
- AiMB: Build lands 12.9s from its expected time
- Sa Pa: Return lands 18.4s from its expected time
- Eve: rule 10: Weather handover differs by more than one step

No reviewed killed-effect choices were supplied; no killed-effect substitutions were applied. The substitution mechanism reports replacements when explicit kept-neighbour mappings exist. Surface hits are unavailable. W0–W5 and Julia/Mandelbrot remain score instructions; the Plan 25 performance gate is not passed or implied by this work. Source cards are not approval for new effects.

## Verification and unfinished work

- During implementation: the 272-test prerequisite suite passed, focused authoring/section/orchestration tests passed, and Astro check reported zero errors/warnings. These observations predate the final changes and do not establish that the final working tree passes.
- Final attempts: npm unavailable in the current runtime. Direct equivalents `node scripts/test.mjs`, `node scripts/astro.mjs check`, and `node scripts/build.mjs` were attempted. Sharp fails native library Team-ID validation; Rolldown cannot load its native binding. The build removed dist as designed. Logs: artifacts/orchestration/final-{tests,check,build}.log.
- The independent pure section-plan regression tests were rerun with the current Node runtime; see artifacts/orchestration/final-section-tests.log.
- The first rendering harness failed because the shared local server stopped (ERR_CONNECTION_REFUSED). Starting an isolated server was rejected by automatic approval review because its usage limit was reached. No completed album sheet or stillness result is claimed.
- Remaining: rendered stillness screen across all nine tracks, the album contact sheet, all eight 40-second clips with audio, isolated per-track heaviest-section GPU measurements, Roundy/Sa Pa peak photosensitivity screens, mobile interaction review, and an end-to-end album listen.
- Remaining implementation limits: full wave-stage/fractal renderer, deeper musical gestures (fractal zoom, cardioid steps and inhale choreography), approved killed-effect choices, precise tempo-automated locator seconds, and visual review of the separate short Outhere timing proposal.
- No new Plan 26 commit was made because the final required tests/check/build could not pass in this runtime. The prerequisite workbench checkpoint exists as a0046cf. Unrelated concurrent working-tree changes were retained.

## Brian’s review

| Track | Keep / tweak / redo | Notes |
| --- | --- | --- |
| Outhere | | |
| Kohnut Charm | | |
| Cloud Again | | |
| Sometimes Rain++ | | |
| Roundy DN | | |
| Eve | | |
| Atlya | | |
| AiMB | | |
| Sa Pa | | |

Review stop: do not promote these draft looks to production.

## Outhere playback regression — 22 November

Brian reported almost no visible progression. Investigation found that all seven Outhere source score rows had `at: 0`. Nearest-time score application consequently assigned the opening row to all four sections of the selected 56.0065-second draft. The two-difference heuristic then alternated mist/lead, masking the repeated assignment in validation without implementing the intended progression.

Restored source timings from the original document's seven Ableton anchors (0, 8, 16, 39.95674793956044, 64, 80, 96 seconds). Score planning now resolves matching selected-render locator names before falling back to proportional source timing. Reapplied only Outhere's separate short-render draft and synchronized its library cards and stale flag. Its four existing sections now receive Out there / growing / sun beauty / voicebutsame at 0 / 1 / 17 / 41 seconds. Original reviewed Outhere document fingerprint remained unchanged. Mist-only-at-ending instructions no longer turn on mist during preceding sections or through the difference heuristic.

This is a score-assignment repair, not a completed visual implementation. W0–W5 and Julia/Mandelbrot remain unimplemented; the current renderer receives different line density/flow/glow values, with the same exhale family and terrain face. The selected recording has four locator sections; no missing original sections or renderer effects were invented. No deployment or publication occurred.

Verification: seven focused orchestration tests passed, including both seven-section source and four-section selected-render regressions. The real private payload validates at 2,616 bytes, and replanning produces no changes. Astro check completed with zero errors, zero warnings and 27 hints. Full suite: 279 passed, three failed (two Python NumPy architecture mismatches in mix ingestion; one sandbox `listen EPERM` in the phone gateway test). Native playback was not verified: the localhost:4357 server could not be reached from this session. Evidence: `artifacts/orchestration/outhere-timing-fix/`.

## Plan 28 — implemented, terminal checks and Brian's review pending

Cloud Again cards 0 and 4 now use veil amount .6 / .4 and lit .2. Opening mist is retained. Develop 1 keeps rain off at 62.95s; the existing four-second weather crossfade remains. Orphan cards at 22, 124 and 190s remain: their placement records are active, but they do not coincide with compiled section starts and create no weather segment. Existing revision-checked authoring saves and the workbench rebuild were used, with last-good copies. The rebuilt Cloud Again has nine sections, weatherStale=false in its document and manifest, and a valid 6,060-byte private payload. Only the two requested cards changed; all protected cards/source documents match the saved fingerprints.

Rung 1/2 light changed from .32/.48 to .50/.62; exposure now uses .75+.25×arc light. Rungs 3–5, energy modulation, chroma and the composite text ceiling were unchanged in this plan. Nothing committed, published or deployed.

Full-frame linear Rec.709 means over every framebuffer pixel at each integer song second, 1527×851 CSS at DPR 2, fixed camera and seed 26. These are independent per-track minima; the minimum can move to a different second. They measure brightness, not artistic quality.

| Track | Before minimum | After minimum | Change |
| --- | --- | --- | --- |
| Outhere | 0.000965 at 1s | 0.001955 at 1s | +102.6% |
| Kohnut Charm | 0.000965 at 122s | 0.001181 at 122s | +22.3% |
| Cloud Again | 0.001117 at 0s | 0.001927 at 251s | +72.6% |
| Sometimes Rain++ | 0.001266 at 93s | 0.001519 at 93s | +20.0% |
| Roundy DN | 0.001070 at 47s | 0.001496 at 47s | +39.8% |
| Eve | 0.000838 at 134s | 0.001134 at 135s | +35.4% |
| Atlya | 0.000754 at 49s | 0.001541 at 133s | +104.4% |
| AiMB | 0.000903 at 250s | 0.001151 at 250s | +27.5% |
| Sa Pa | 0.000915 at 129s | 0.001157 at 131s | +26.5% |

Before/after captures cover all nine minima, Cloud Again 5/20/45s, and Atlya 64s. Contact sheet: artifacts/plan28/comparison.png. Home UI captures include Cloud Again 20s and Atlya 64s. The measured canvas behind sampled text remains below the unchanged .14 display-channel ceiling (plus dither); conservative CSS foreground/background contrast estimates were at least 6.17:1. The home index and dock remain readable in inspected captures. This was a desktop check, not a physical-phone review.

Roundy and Sa Pa peak screens were repeated at 1280×720 DPR 1 over 12s at 30Hz, comparing each frame with its preceding ten. Maximum changed globe area at Δ linear Y > .10: Roundy 6.385%, Sa Pa 0.601%, below the 25% screen threshold. This is sampled screening, not exhaustive certification. At identical Atlya 64s timing/palette, forced rung 5 mean luminance is 8.95× rung 2. Browser/shader capture errors: zero in completed runs; one initial peak attempt failed connecting to port 4357 and was rerun successfully.

The main captures used port 4357. Brian subsequently specified port 4358; all four renderer modules and all nine private storyboards were byte-identical between servers, and final home UI captures were repeated directly at 4358. Evidence: artifacts/plan28/server-verification.json.

Rain is more visible but remains subtle at overview scale in the inspected Cloud Again comparisons. If Brian still finds it too faint, the smallest proposed shader experiment is a floor on the limb-light input at the background-only WEATHER_BODY wetRain call (for example max(.35, current limb light)). No shader edit was made; the shared .16 base and front/lens rain remain unchanged. At lit=.2 the expected gain from this particular floor is modest, so it needs an isolated comparison rather than an assumed improvement.

Brian's current terminal check result: **not supplied**. Per plans 28/29, request npm test && npm run check && npm run build before any commit. The earlier 279/282 suite result in the Outhere section predates this plan and is not its check result. Native full-track listening, Brian's visual approval and commits remain pending. Plan 29 continues separately from this recorded plan-28 evidence.

## Plan 29 — controlled review pack complete; live checks pending

The same-purple/stale-compiled diagnosis is confirmed, with one distinction: development runtime already attempts a private current-draft overlay, so successful API playback can have more sections than its stale compiled fallback. All nine baseline compiled palettes were #7361d1 / #7061d1. Cloud Again was already rebuilt to nine sections by Plan 28. The remaining stale bundles had not been rebuilt after the earlier failed-build checkpoint.

A further compiler bug was found: the workbench rebuild omitted the locator structure needed to apply named shot cards. Draft cards were also absent from the board's makeStoryboard authoring argument. Both paths now compile draft palettes, textures and existing surface worlds. The rebuild passes the current sectionPlan and locator structure; generic card-only compilation can recover locator labels from sectionPlan.

Atlya's saved plan had ten rows while current locator projection required seventeen. Its draft cards were reconciled to those seventeen sections. Two ambiguous BREAK locator names now use exact selected-render fallback seconds (58.18 and 305.45) on draft cards only. No reviewed/source card was changed.

| Track | Compiled sections before → after | Sections setting surface before → after | Private bytes |
| --- | --- | --- | --- |
| Outhere | 3 → 4 | 1 → 4 | 2798 |
| Kohnut Charm | 4 → 10 | 0 → 10 | 6039 |
| Cloud Again | 9 → 9 | 3 → 9 | 6039 |
| Sometimes Rain++ | 5 → 8 | 2 → 8 | 5726 |
| Roundy DN | 3 → 11 | 1 → 11 | 5390 |
| Eve | 5 → 8 | 2 → 8 | 6100 |
| Atlya | 5 → 17 | 2 → 17 | 5708 |
| AiMB | 4 → 7 | 2 → 7 | 6021 |
| Sa Pa | 3 → 19 | 1 → 19 | 6122 |

Per-track palette proposals and musical-role rationales are recorded in inputs/vu-palettes.json, copied as palette/paletteStatus=draft into each private authoring document. Each active draft card stores a section palette, texture recipe and existing surface world. Adjacent palettes differ; adjacent world/texture combinations differ. selectWorlds retains its 35% coverage cap, one Earth passage per track and adjacent-world rule. Requested repeated worlds are substituted with existing complement/amber worlds and listed in artifacts/plan29/proposal.json. Surface passages remain bounded, rather than claiming a continuous new shader effect in every section.

Rung 1/2 chroma is .65/.85. Palette and texture sampling settles the destination section after a seek through the existing interruption handoff; native continuous transitions remain, and reviewed full-section build ramps keep their original time-dependent progress. Audio still previews during a drag and commits on release.

Every local bundle and private payload validates under 6 KiB. Large timelines use lossless indexed section controls (including palette, texture, surface and disabled-signature ownership) rather than deleting authored controls. The runtime expands that private transport before sampling. All nine manifests and authoring documents have their stale flags cleared. Protected card/source fingerprints match the Plan 28 baseline. Thirty focused Node regression tests passed, covering the new compilation path, compact control round-trip and seek behavior alongside existing authoring/weather tests. The full npm test/check/build routine is still pending Brian.

The existing port-4358 process cached its old server-side imports. Its old rebuild endpoint initially rejected the palette fields. Rebuilds were completed through the same authoring handler in a fresh Node process; this is recorded in artifacts/plan29/rebuild-results.json. The user must restart that dev server for its private API to use the new helpers. Controlled after captures intercept the private payload with freshly compiled data and are labeled accordingly; they are not proof that the running API has reloaded. Earlier partial after captures made before this interception are invalid and retained in artifacts/plan29/invalid-before-server-reload/.

Nothing committed, published or deployed. Remaining: live server verification after restart; Brian's terminal checks and keep/tweak/redo review.

### Plan 29 rendered section pack

Completed 93 section stills across nine contact sheets, with zero captured browser/shader errors. The nine-track strip is artifacts/plan29/album-strip.png. Every section's rendered HSV hue/saturation is listed in artifacts/plan29/comparison.json (256×144 image sample, omit near-black/near-neutral pixels; circular saturation-weighted hue). Hue alone does not measure a texture, lighting or saturation change; inspect the full sheets. Artist approval is still pending.

GPU values below are full-scene absolute milliseconds at 1527×851 DPR 2, including saved weather, rather than an isolated colour-only cost. Each section was sampled for 650ms, dropping the first 250ms; the heaviest observed section then ran in three one-second windows, again dropping the first 250ms. Before/after maxima can occur in different sections, so their difference is not a paired causal estimate. No screenshot/video capture ran during GPU sampling.

| Track | Before heavy GPU ms | After heavy GPU ms | Difference ms |
| --- | --- | --- | --- |
| Outhere | 11.549 | 10.666 | -0.883 |
| Kohnut Charm | 16.178 | 18.458 | +2.280 |
| Cloud Again | 22.052 | 22.242 | +0.190 |
| Sometimes Rain++ | 14.256 | 18.326 | +4.070 |
| Roundy DN | 26.465 | 26.097 | -0.368 |
| Eve | 22.394 | 22.572 | +0.177 |
| Atlya | 14.168 | 25.666 | +11.497 |
| AiMB | 17.138 | 16.783 | -0.355 |
| Sa Pa | 22.258 | 25.209 | +2.952 |

Atlya's new Earth-world section is materially heavier than the old draft's heaviest section. These readings do not establish an accepted performance budget or a better-looking result. Raw samples and section indices: artifacts/plan29/{before,after}/summary.json.

### Plan 29 scrub verification and handoff

All nine scrub MP4s are complete at exactly 30 seconds. The source viewport was 1527×851 CSS at DPR 2; the recorder rounds to an even 1526×850 H.264 yuv420p output. Sub-frame missing tails were padded with the final frame; raw sources are retained. These are successive real dock pointer drags, with audio paused/muted and the ordinary preview/commit contract intact. All 111 committed destination checks passed after 900ms (maximum observed sample loop 923.2ms); no browser errors were captured.

A separate exact-boundary probe checked all 93 section starts +.01s. At 900ms reconstruction time, every sampled destination palette matched the native-time arc sampler exactly and the outgoing frame was no longer held. This exercises the first second of each section, in addition to the interior positions in the recordings. Details: artifacts/plan29/boundary-seeks.json and artifacts/plan29/scrub/summary.json.

Review index: artifacts/plan29/review.md. Keep/tweak/redo cells are deliberately empty. Final port-4358 live API check: still cached old backend; new palette not loaded. The controlled captures do not replace the required live recheck after restarting the dev server. Restart the existing server on 4358, then run npm test && npm run check && npm run build and supply the result before commits. No current full-suite/build pass is claimed. Thirty focused regressions passed; no commit, publish or deployment occurred.

### Live server follow-up — 23 November 2026

Brian reported the restart/check steps were done, with the terminal result still unconfirmed. The updated server is on **4357**, while 4358 still serves the cached purple payload. Verified all nine private storyboards directly on 4357: every payload exactly matches the saved draft, validates under 6 KiB, and contains every section's authored palette, surface and texture. Details: artifacts/plan29/live-api-verification.json. The server-restart blocker is resolved by using 4357; no additional restart is required.

Next: Brian reviews the selected drafts on 4357 and marks keep/tweak/redo. Confirm the terminal test/check/build result before committing; “done I think” is not recorded as a passing check. Nothing committed, published or deployed.

## Plan 29 stop / Plan 30 handoff — 23 November 2026

Brian explicitly stopped Plan 29 after the active weather visibility measurement. The workbench Position path was reproduced directly (Cloud Again 20/45/198s): authored look was disabled, saved face/weather playback was disabled, and section clicks selected a four-second lead-in then weather-only manual mode. The implementation now enables the authored look, follows saved section colour/face/weather on Position and section clicks, seeks the section itself and preserves paused playback. Manual weather controls remain an unsaved audition of weather over the selected face. Unsupported W-stage card badges and the dead surface-hits sentence were removed. Save now requests an automatic rebuild, with explicit failure feedback and Retry rebuild recovery. That automatic-save flow has **not** yet received its final browser save/rebuild verification; no new Plan 29 work is to start.

The direct after reproduction showed the selected sections 0/5/1 at 20/198/45s, saved playback enabled, authored rendering enabled and the requested native time rendered while paused. Evidence: artifacts/plan29/workbench-regression/. Fourteen focused timeline/orchestration tests passed immediately after the sampler additions; the subsequent weather-focused run completed with 20 passed and 0 failed (artifacts/plan29/workbench-regression/focused-tests.log). This is not the requested full test/check/build result.

The active preset step completed: all six line selections and eight rain selections were measured at Cloud Again 20s and its 190s private peak, on Apple M1 at 1527×851 CSS DPR2. Full-frame on-minus-off luminance was split inside/outside the globe; each phase has 28 stills and two preset grids. The candidate's heaviest observed preset was line-exhale; paired median GPU delta was +2.809 ms against its 0.8 ms budget: **not met**. The baseline's heaviest observed preset was line-prism, +0.223 ms. These are different observed heavy presets, not an isolated paired before/after estimate. Capture errors in the completed candidate run: 0. Visibility measurements do not themselves establish clear/distinct artistic results or photosensitivity safety.

No visibility reduction was applied after the failed budget. During this step Claude supplied the Plan 30 base/CAPS/rung/exposure changes and enabled WEATHER_VISIBLE throughout development. Those working-tree edits are retained. The completed Plan 29 capture is not Plan 30's matched old-params/new-params comparison, and its runtime/params provenance was not isolated against the concurrent edits. The weather patch file was not applied.

Current status: Plan 29 stopped; Plan 30 step 1 awaits Brian's npm test && npm run check && npm run build output. Nothing committed, published or deployed. Plan 30 comparison, peak/text gates, floor tests and hard-coded-value test updates have not begun. The two specified NumPy mix-ingest failures are environment exceptions; do not silently waive other failures. D-133 records the superseding values.

### Plan 30 initial check results — 24 November 2026

Brian's supplied terminal output confirms 285/287 tests passed. Both remaining failures are the same two mix-ingest tests, now due to missing SciPy; recorded as the specified Python environment exceptions. The updated assertions in tests/visual.test.ts (Plan 30 cap vector) and tests/director.test.ts (normal rim/sparkle headroom against current CAPS) pass. Astro check completed with zero errors, zero warnings and 28 hints across 349 files. The supplied build output ends at waveform/score provenance verification, before an exit or completion result. Build completion is still required before the initial logical commits; no build pass or commit is claimed. Details: artifacts/plan30/user-check-results.json.

### Playback UI follow-up — 24 November 2026

Brian reported that seeking still showed the same globe and the normal menu view lacked playback controls/visuals. His screenshot still displayed the previous workbench's W badges and four-second lead-in copy; a fresh page on 4357 serves the corrected workbench. Separately, the normal home URL left authored look rendering disabled unless look=1 was supplied. Runtime now enables saved section looks automatically in development, while respecting explicit overrides and retaining production gating. The desktop dock's expand button is now always visible. Workbench feedback captures the requested section label before asynchronous audio loading can reset the selection.

Browser verification on Brian's existing server: Kohnut Charm played on the plain home URL with data-look=1, the dock stayed present, seeking to 3:00 showed authored surface/weather, and the open navigation menu retained the moving visual behind it. Sometimes Rain++ changed from section 0 at 0:20 (palette 76a7bb/9aa9ca) to section 5 at 3:00 (6f9db8/94a8c6), with contours visible and correct Reveal 1 feedback. Screenshots: artifacts/plan30/playback-ui/home.jpg, sometimes-20.jpg, sometimes-180.jpg. Playback was paused after verification. Nineteen focused player/look/weather tests pass; git diff --check passes. These are targeted bug checks, not Plan 30's pending luminance/GPU/photosensitivity suite. No commit, build pass, publication or deployment is claimed.
