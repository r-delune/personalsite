# Plan 50 — cleanup implementation and verification

Started 30 November 2026 after plan 51 (`05e1232`). The latest checkpoint at the end supersedes earlier size and pending-implementation notes. Cleanup implementation is complete with the scope exceptions and validation limits recorded below. No push or deployment.

## Baseline

Repository: 26,770,800 KiB; `.git`: 1,798,484 KiB. Files: 205 under `src/`, 279 under `scripts/`, 72 at the root. Public runtime: 853,500 bytes raw / 226,796 bytes gzip.

The working Mac suite passed 402 tests. A separate clean `git archive` checkout, without local configuration or private media, ran 402 tests: 399 passed, two audio integration tests failed because default Python loaded incompatible NumPy binaries, one private Vũ test skipped. This supersedes the older plan's report of 15 failing files for this checkout. This is a clean-checkout test on macOS, not a Linux CI run.

## Part A — documentation

Archived completed root plan/report documents and the four old specifications in `docs/history/`, preserving their bytes. `docs/ARCHITECTURE.md` describes the current camera, live handoff, title path, calm audio, Vũ director, PWA and release flow, and identifies superseded behavior. Added an area index to DECISIONS and marked D-176/D-190 superseded by their explicit replacements.

Exceptions: NEXT and plans 50–55 remain at the root because Brian explicitly requires re-reading those paths in sequence and Claude maintains NEXT there. The current plan 51 report also remains at its requested root path. Remote branch deletion is omitted because the current instruction says no push. No external service was modified.

The existing landing-page and catalogue changes made concurrently are preserved. Listening notes and protected private/media folders are untouched.

## Remaining

- Part A completed: documentation archived, merged local branches removed; deploy helper and sibling temporary folder archived.
- Part B completed with documented active-cache exceptions: paths archived, captures untracked, history measured, personal-site GC completed.
- Part C completed: explicit local suite, built-worker/visual guards and clean-checkout tests. Scratch TypeScript exclusions landed with plan 51.
- Part D: uniform/state audit, unused path removal, runtime responsibility split and development-only bundle extraction. Target remains below 500 KB raw.
- Part E: audit linked labs and script dependencies before archiving; no new review surfaces.
- Parts F/G: read-only business/neighbor inventory and permitted local archive work; remote changes remain excluded by no-push instruction.
- Capture complete before/after evidence and run final test/check/build/privacy gates. No claims of unchanged pixels or device GPU budgets yet.

### Documentation moves

- `CODEX-ALBUM-ARC.md` → `docs/history/CODEX-ALBUM-ARC.md` (7,783 bytes).
- `CODEX-CLEAN-ARRIVALS.md` → `docs/history/CODEX-CLEAN-ARRIVALS.md` (8,288 bytes).
- `CODEX-FRAMING-COLOUR-TITLES.md` → `docs/history/CODEX-FRAMING-COLOUR-TITLES.md` (13,474 bytes).
- `CODEX-LOCATORS.md` → `docs/history/CODEX-LOCATORS.md` (22,922 bytes).
- `CODEX-MUSIC-IN-THE-PICTURE.md` → `docs/history/CODEX-MUSIC-IN-THE-PICTURE.md` (9,793 bytes).
- `CODEX-ORCHESTRATION.md` → `docs/history/CODEX-ORCHESTRATION.md` (28,594 bytes).
- `CODEX-PARTICLE-STATES.md` → `docs/history/CODEX-PARTICLE-STATES.md` (12,277 bytes).
- `CODEX-PROGRESSIONS.md` → `docs/history/CODEX-PROGRESSIONS.md` (26,805 bytes).
- `CODEX-RAIN.md` → `docs/history/CODEX-RAIN.md` (10,127 bytes).
- `CODEX-REVIEW-SCREEN.md` → `docs/history/CODEX-REVIEW-SCREEN.md` (20,191 bytes).
- `CODEX-SMOOTH.md` → `docs/history/CODEX-SMOOTH.md` (7,174 bytes).
- `CODEX-SOFT-SURFACES.md` → `docs/history/CODEX-SOFT-SURFACES.md` (4,166 bytes).
- `CODEX-SURFACES.md` → `docs/history/CODEX-SURFACES.md` (3,569 bytes).
- `CODEX-THEMES.md` → `docs/history/CODEX-THEMES.md` (6,635 bytes).
- `CODEX-TOOLS.md` → `docs/history/CODEX-TOOLS.md` (8,517 bytes).
- `CODEX-VARIETY.md` → `docs/history/CODEX-VARIETY.md` (10,351 bytes).
- `CODEX-WAVES.md` → `docs/history/CODEX-WAVES.md` (6,656 bytes).
- `CODEX-WEATHER.md` → `docs/history/CODEX-WEATHER.md` (20,806 bytes).
- `ROADMAP.md` → `docs/history/ROADMAP.md` (11,539 bytes).
- `SPEC.md` → `docs/history/SPEC.md` (65,251 bytes).
- `STUDIO-VERSIONS.md` → `docs/history/STUDIO-VERSIONS.md` (13,292 bytes).
- `VISUAL-SYSTEM-SPEC.md` → `docs/history/VISUAL-SYSTEM-SPEC.md` (23,278 bytes).
- `claude-prompt-codex-31-particle-rain-and-quiet-skies.md` → `docs/history/claude-prompt-codex-31-particle-rain-and-quiet-skies.md` (12,845 bytes).
- `claude-prompt-codex-32-tidy-and-rain.md` → `docs/history/claude-prompt-codex-32-tidy-and-rain.md` (8,440 bytes).
- `claude-prompt-codex-33-locators-and-timing.md` → `docs/history/claude-prompt-codex-33-locators-and-timing.md` (7,302 bytes).
- `claude-prompt-codex-34-relaunch.md` → `docs/history/claude-prompt-codex-34-relaunch.md` (7,536 bytes).
- `claude-prompt-codex-35-progressions.md` → `docs/history/claude-prompt-codex-35-progressions.md` (15,791 bytes).
- `claude-prompt-codex-36-album-arc.md` → `docs/history/claude-prompt-codex-36-album-arc.md` (11,577 bytes).
- `claude-prompt-codex-37-tools-tidy.md` → `docs/history/claude-prompt-codex-37-tools-tidy.md` (7,086 bytes).
- `claude-prompt-codex-38-kohnut-first.md` → `docs/history/claude-prompt-codex-38-kohnut-first.md` (11,364 bytes).
- `claude-prompt-codex-39-devices-and-variety.md` → `docs/history/claude-prompt-codex-39-devices-and-variety.md` (11,038 bytes).
- `claude-prompt-codex-40-surfaces-and-immersion.md` → `docs/history/claude-prompt-codex-40-surfaces-and-immersion.md` (11,614 bytes).
- `claude-prompt-codex-41-rain-backdrop.md` → `docs/history/claude-prompt-codex-41-rain-backdrop.md` (8,319 bytes).
- `claude-prompt-codex-42-themes-and-navigation.md` → `docs/history/claude-prompt-codex-42-themes-and-navigation.md` (7,317 bytes).
- `claude-prompt-codex-43-particle-states-and-rain.md` → `docs/history/claude-prompt-codex-43-particle-states-and-rain.md` (13,278 bytes).
- `claude-prompt-codex-44-music-in-the-picture.md` → `docs/history/claude-prompt-codex-44-music-in-the-picture.md` (6,926 bytes).
- `claude-prompt-codex-45-soft-generative-surfaces.md` → `docs/history/claude-prompt-codex-45-soft-generative-surfaces.md` (5,360 bytes).
- `claude-prompt-codex-46-smooth-camera-titles-and-touch.md` → `docs/history/claude-prompt-codex-46-smooth-camera-titles-and-touch.md` (6,397 bytes).
- `claude-prompt-codex-47-framing-colour-titles.md` → `docs/history/claude-prompt-codex-47-framing-colour-titles.md` (11,111 bytes).
- `claude-prompt-codex-48-clean-title-arrivals.md` → `docs/history/claude-prompt-codex-48-clean-title-arrivals.md` (17,819 bytes).

## Part B — archive checkpoint

Moved 82 paths, 24,434,012,160 allocated bytes (22.76 GiB), to the dated sibling archive. The exact path/size manifest is [archive-2026-11-30.json](docs/history/archive-2026-11-30.json). Every destination preserves the repo-relative path under `personalsite/`. Nothing was discarded. Deployment records, new plan 50/51 evidence, publishing state and files modified during the concurrent landing work are retained; the manifest names every exception.

Historical artifacts occupy 1,251,497,559 uncompressed bytes across 1,561 unique Git blob objects. Untracking them does not remove that history. No history rewrite is planned.

## Part C — portable tests

`npm test` now runs 401 portable tests without Python, FFmpeg or private media. Two native audio integration tests moved to `tests/local/mix-audio.test.ts`; the selected-Vũ reconstruction test moved to `tests/local/vu-native-channels.test.mjs` and fails explicitly when its private prerequisites are missing. Shared synthetic mix setup lives in `tests/helpers/mix-fixture.ts`. `npm run test:local` reports its requirements; all three local tests passed on this Mac. The isolated checkout runs 401 tests, all passing, zero skips. A Linux workflow run was not triggered (no push/deployment).

Added regressions for one live PathHandoff, absence of old frame snapshot targets and title-only track inscriptions. Plan 51 already tests that ordinary audio resets atmosphere/backdrop/particle channels to zero on every frame, which is stricter than the old 15-second public-sky limit. The PWA build check now requires SKIP_WAITING and skipWaiting in the built worker.

## Business and neighboring folders

Archived 222,695,424 bytes of regenerable business build output and the zero-byte sibling temporary tree (its one nested placeholder made it nonempty). The manifest lists all destinations. All 11 local branches were verified merged into main and removed. `perf/lighthouse-fixes` needed local forced-ref removal because its upstream ref lagged main; merge-base verified its commits remained in main. No remote refs were changed.

Left the business files `2026-12-02-article-50.png`, `favicon-v3.svg` and `original.svg` untouched. Automatic approval review rejected business `git gc --prune=now` as outside the personal-site authorization and potentially destructive to unreachable objects. That operation remains pending explicit approval.

Report only: sibling `rdelune` is 1,617,292 KiB (latest commit 80dbc71, 18 April 2024); `rdelune-productions` is 1,109,080 KiB (0b49125, 26 October 2026); `personalsite-upload.zip` is 6,316 KiB. None was moved.

### C verification checkpoint

Working and clean-checkout portable suites: 401 passed, zero skipped. Local suite: three passed. Astro check: zero errors/warnings (55 hints). Production build, built PWA activation checks and private-note scan all passed. Personal-site GC completed without history rewriting; `.git` is now 1,248,848 KiB (baseline 1,798,484 KiB).

## Part D — renderer checkpoint (runtime split still pending)

Moved shader vocabulary, particle vertex/fragment shaders, body shader and postprocessing shaders into `src/components/stage/shaders/`. `scene.ts` fell from 103,977 to under 32,000 bytes; every new shader module is below 40 KB. Before dead-code removal, all six expanded shader strings matched byte-for-byte in development and both production AV configurations (18 comparisons). Hashes are recorded in [plan50-shader-equivalence.json](docs/history/plan50-shader-equivalence.json).

`scripts/audit-stage-uniforms.mjs` expands generated weather variants and audits all 170 bound uniforms. [stage-uniform-audit.json](docs/history/stage-uniform-audit.json) lists every binding, GLSL declaration/read count and CPU references. Retained `uBandTint`, `uDensity`, `uExcl`, `uExclCount` and `uSpace`: these drive CPU adapters or renderer clear colour even though GLSL does not read them. Retained generated second-weather uniforms, active inscription-phase CSS, layers, analysis, look-review and director-panel modules: current weather/title paths, Cues and linked QA tools still use them. SoftChoice is already absent.

Removed dead paths:

- `uWaveRect`: never read by any expanded shader or CPU consumer; removed its binding, setter and both GLSL declarations. The actual wave-target scissor remains.
- `historyA/historyB`, history read/write swaps, ready/time/seed bookkeeping, resize/dispose work and conditional render: guarded by literal `false`, so never contributed to a frame.
- `tHistory/uHistoryMix` and the compositor feedback branch: mix was permanently zero; removes two quarter-resolution RGBA8 buffers.
- Unused GLSL declarations for CPU-only band tint, density and exclusion snapshot controls; the CPU state remains.

`runtime.ts` remains 138 KB; moving its stateful responsibilities and development-only controls is **not completed**, and the public runtime target below 500 KB is not met. No GPU momentum, worlds or new face behavior was introduced during cleanup.

D renderer checkpoint validation: 401 portable tests passed; production build and PWA checks passed. Browser Outhere playback rendered one globe after the split, with no captured console errors; evidence: `artifacts/plan50/vu-after-shader-cleanup.jpg`. This is a sampled still, not the complete before/after clip matrix. The public runtime is 853,500 bytes raw / 226,794 bytes gzip; the extraction target remains open.

## Part E — scripts and live lab dependencies

Archived 22 one-off capture/finished-plan commands after conservative reachability checks from current source, tests, workflows, package commands and retained scripts. [script-archive-2026-11-30.json](docs/history/script-archive-2026-11-30.json) records every move and byte size. Archived commands are historical source, not runnable at their relocated paths. Added one-line purpose headers to 188 retained scripts that lacked them. TypeScript excludes archived scripts.

No lab route was removed: Sky/Faces/Stage lab remain in DevBar, `/sky` is exercised by `check-album-browser.mjs`, `/lab` is used by `measure-inscriptions.mjs` and `measure-visual.mjs`, and look-review is imported by shared look-support. Layers is imported by Cues; Sky imports analysis and director-panel. Sky last changed 29 November (`d9c3a85`), so these are live dependencies, not safely dead files. Removing those routes requires migrating the retained calibration tools first. The storyboard and its listening notes remain the single authoring review surface.

## Current size checkpoint

| Measure | Before | Current |
| --- | ---: | ---: |
| Repo folder (KiB) | 26,770,800 | 2,351,572 |
| .git (KiB) | 1,798,484 | 1,249,104 |
| src files | 205 | 210 |
| scripts files including archive | 279 | 281 |
| Root files | 72 | 32 |

Current active script count (excluding archive): 258. Shader extraction adds five small source modules. No file-size improvement is claimed for shader text itself; its duplication was avoided and generated text was verified before dead-path removal.

## Resume point

Plan 51 is implemented. Plan 50 remains **in progress** at the runtime responsibility split/dev-only extraction and full visual evidence matrix. Active-lab route retirement also needs replacement of the verified calibration dependencies. Do not start plans 52–55 until this cleanup is finished or NEXT is explicitly revised. No GPU performance certification or complete no-visible-change matrix has been claimed. Business GC remains awaiting approval after automatic review rejected it; it does not block the personal-site work.

Final checkpoint gates: 401 portable tests passed (zero skips), three local integration tests passed, clean-checkout portable tests passed, Astro check zero errors/warnings (47 hints), production build passed, private-note scan passed. Logs are retained under ignored `artifacts/plan50/`. All implemented parts are local commits authored Brian Diolún <bdillon@live.ie>; concurrent catalogue/fixture edits remain unstaged. Nothing was pushed or deployed.


## Runtime extraction checkpoint — continued 30 November

Opened the checkout and dated archive in Finder for Brian's review. The business-repo GC remains unexecuted; no approval has been received and it does not block personal-site work.

Extracted live responsibilities without changing their equations:

- `camera-drive.ts`: persistent camera rig, target selection, section rim interpolation and pointer response. The original rig remains accessible to seek/steering handlers; live getters follow new stories without resetting velocity.
- `handoff.ts`: outgoing control capture, rendered-time/plan bookkeeping and one `PathHandoff`; retains the opaque planet while relocating paths. Added a regression that verifies the outgoing time/control hold, zero-contribution relocation, single reveal callback and final target.
- `vu-director.ts`: authored device/particle/modulation contributions and album lighting, sharing the existing prepared plans and frames.
- `exclusions.ts`: full-page/contained exclusion updates.
- `renderer.ts`: lazy renderer construction with the original colour space, tone mapping and framebuffer options.
- `dev/controls.ts`: 17 preview, inspection and continuity-probe methods, dynamically imported only in development. Live typed getters/setters preserve the running session. Production keeps the prior no-op/throw fallbacks.

The production module report contains no `stage/dev/` modules. `STAGE_BUNDLE_REPORT=1 npm run build` saves ownership metadata in ignored `artifacts/plan50/bundle-modules.json`. Three.js was the dominant runtime contributor, so it now has an independently cached lazy vendor chunk. `scripts/check-stage-bundle.mjs` is a build gate for the 500 KB runtime ceiling and absence of the development continuity-probe implementation. PWA checks now keep runtime, scene, renderer and vendor chunks outside the precache.

| Delivery group | Raw bytes | gzip bytes (Python) |
| --- | ---: | ---: |
| Previous runtime chunk | 853,500 | 226,794 |
| Current authored runtime | 118,261 | 44,414 |
| Current Three.js vendor | 532,494 | 130,110 |
| Current runtime + vendor | 650,755 | 174,524 |

Renderer/bootstrap and other shared/scene chunks remain additional dependencies. The build gate uses Node's gzip implementation and reports a slightly different compressed byte count. This table uses the same Python compression method as the earlier checkpoints.

The runtime chunk target is met. The source file is still 123,436 bytes; the remaining frame orchestration and session loading need further decomposition to meet the 40 KB source cap. The complete before/after clip matrix and device GPU budgets remain unverified. Plan 50 is still in progress; plans 52–55 have not been implemented here.

Validation: 402 portable tests passed, zero skips; Astro check has zero errors/warnings. Browser QA exercised the live surface scale control and Watch the album → Outhere → Kohnut Charm with no captured console errors. Saved `artifacts/plan50/dev-controls-after.jpg` and `vu-after-runtime-split.jpg`. Listening notes were not edited. No push or deploy.


## Final runtime source checkpoint — 30 November

The remaining responsibilities now live in `story-session.ts` (loading/preparation/captions), `frame-signals.ts` (native-time sampling), `frame-visuals.ts` (uniform contributions), `frame-render.ts` (composition/rendering), `frame-scheduler.ts` (RAF, stills, resize) and `runtime-controller.ts` (public controls and teardown). Public types are in `runtime-types.ts`. `RuntimeContext` owns the shared session state; initialization remains in dependency order before the first frame. Extracted functions use that same mutable state rather than copying primitive snapshots. Development jump diagnostics moved behind a DEV-only dynamic import.

`runtime.ts` is 39,719 bytes, down from 123,436 at the previous checkpoint. Every stage TypeScript source is below 40,000 bytes; the production build now enforces this alongside the authored runtime chunk ceiling. Latest production runtime is 148,901 bytes raw / 51,358 gzip (Python), plus unchanged Three.js 532,494 / 130,110. The session-state access costs more bundle bytes than the intermediate extraction, but remains well below the 500 KB target. No production `stage/dev/` module appears in the bundle ownership report.

`scripts/audit-stage-frame-equivalence.mjs` compares 14 executable frame/story/scheduler bodies with commit `d0a59dc`. It normalizes state-owner prefixes and object shorthand, then reinserts the extracted visual phase at its original call position. All statements, operators, literal values and order match. Hashes and the normalization limits are in `docs/history/plan50-frame-equivalence.json`. This verifies the transferred equations, not renderer output, performance or session initialization by itself.

Browser checks used the actual existing pages, with an isolated reference checkout at `d0a59dc` and the same current catalogue/fixture inputs and local library. Captures are in `artifacts/plan50/frame-split-contact-sheet.png` and its `*-before/after-frame-split.png` source images: home, music browse, ordinary Shangai To Phuket playback, Cloud Again's peak locator, and Outhere focus at 390 × 844. Watch the album, pause, seek to 60s, Next to Kohnut Charm, Previous to Outhere and Back to list were exercised. No captured current-page console errors. Ordinary audio had zero device/face channels and no Visuals control. Listening-note fields and save/status controls were never edited or activated.

The comparison is sampled visual evidence, not pixel-identical certification: native times and phase-smoothing histories differ between tabs. The source-body audit is the deterministic complement. The full requested clip matrix was not recorded retrospectively for every earlier cleanup part. AUTNOTE #6's page displayed its chapter tracklist and an external listening link, with no local playback control in the current catalogue; a live mix chapter handover was therefore not claimed. Existing mix regression tests pass. No Linux CI, real-phone or GPU budget certification is claimed.

Scope decisions retained: active NEXT/plans stay at Brian's requested root paths; linked calibration labs remain because their dependencies are live; no remote refs changed under the no-push instruction. Business GC remains unexecuted after the prior approval rejection. These are documented exceptions, not blockers to Vũ integration. Plans 52–55 remain separate work; isolated windows have now delivered bounded particle-core and album-UI commits for review/integration.

Validation after extraction: 402 portable tests pass, zero skips; Astro check zero errors/warnings, 47 existing hints; production build and all PWA/site/private-note gates pass. The 40 KB source gate and 14-body equivalence audit pass. Nothing pushed or deployed.
