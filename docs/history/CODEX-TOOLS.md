# Local tools audit — Plan 37

Audit completed before any removal on 29 November 2026. This run preserves all inputs, authoring documents, notes, saved looks, local databases, selected recordings and sets, and rendered artifacts. No deployment or push.

| Tool | Purpose and data read | Writes | Dependencies and current coverage | Decision |
| --- | --- | --- | --- | --- |
| Worksheet `/worksheet` | Tune checklist, album order/publication, render and set details; studio library, quality and catalogue edits | Private library/checklists and explicit publishing actions | `scripts/studio-worksheet.mjs`, `catalogue-edits.mjs`, `studio-quality.mjs`, worksheet/catalogue tests; HOW-TO-USE and Plan 32. Storyboard covers visual review, not production management | Keep in top bar; change only its Storyboard deep links |
| Storyboard `/lab/storyboard` | Selected Vũ renders, ALS locators, private authoring, progressions, weather, notes/statuses | Revision-checked card edits, overrides and explicitly requested rebuilds | `album-storyboard.mjs`, `local-tracks.mjs`, `weather-workbench.mjs`, Plan 33 timing and Plan 35 controls/tests. Worksheet does not review individual locator looks | Keep in top bar; redesign as one-track review |
| Weather `/lab/weather` | Fine control of existing weather/particle looks; private weather presets and song cards | Explicit saved looks/particle/card overrides; presets | `weather-server.mjs`, `weather-authoring.mjs`, `weather-workbench.ts`, weather tests and probes, Plans 22/25/31. Storyboard exposes saved looks but not all tuning controls | Keep under Tools |
| Sky `/sky` | Lightweight song player, parameter tuning, rung overlay | Local viewer settings; no authoring deletion | `sky.ts`, stage runtime/bridge; visual review scripts and HOW-TO-USE. Worksheet/storyboard do not replace its parameter viewer | Keep under Tools |
| Writing `/writing`, `/writing/desk`, `/writing/preview/*`, published writing | Blog drafts, preview and publication through writing desk | Writing drafts and explicitly requested publication | `writing-desk.mjs`, `development-sections.mjs`, writing routes/tests, existing writing documentation. Neither music tool covers it | Keep in top bar, including child routes |
| Cues `/cues` | Song/mix cue editor; mix chapter suggestions, beat snapping, surface/signature/layer choices. Reads public cues/layers, mix fixtures and suggestion files | Explicit cue/layer saves and mix chapter confirmations through shared lab endpoints | `cues.ts` imports mixes and calls `/__lab/mix-chapters`; `scripts/mixes/review.mjs`, `mix:evaluate-cues`, `build-storyboards.mjs`, cue/layer/mix tests and Plan F precedence. Vũ's private board passes locators/cards rather than a cues input, but public tracks/mixes still consume reviewed cues | **Keep under Tools: unique mix chapter/cue editing.** Keep reviewed cue precedence and shared endpoints/scripts |
| Stage lab `/lab` | Deterministic mock/native clock, shader controls, seed/quality/readback and renderer instrumentation | Viewer state and explicitly requested diagnostic evidence; no authoring deletion | `lab.ts`, `lab.css`, `director-panel.ts`, `analyse.ts`; `look-support.mjs`, `check-progression-flip.mjs`, progression/contact-sheet capture, continuity/GPU/bridge scripts and historical plan references use `window.__lab`. Sky/storyboard do not provide deterministic simulation/readback | **Keep under Tools: unique renderer test harness.** Removing it would break required contact-sheet and regression tooling |
| Faces `/lab/faces` | Face reference gallery and comparison controls | Viewer-only state | `faces.astro`, shared face shader, Plan 21 and face reference docs; source shaders also used by storyboard | Keep under Tools |
| Photo review `/photo-review` | Review image suggestions from the active photo pipeline | Suggestion approval/rejection in `.photo-pipeline/`; publication remains separate | `photo-integration.mjs`, `photo-pipeline.mjs`, Python pipeline/tests, npm photos:* commands. Neither worksheet nor storyboard approves photo suggestions | Keep under Tools; pipeline remains in use |
| Studio versions `/studio` | Audition alternate local recordings, choose a replacement, restore published, export version resync history | Explicit selection/restore history; private resync export | `studio-versions.mjs`, `local-tracks.mjs` studio/token/export endpoints, `studio-versions.test.mjs`, STUDIO-VERSIONS.md. Worksheet shows render/set details but has no replacement-recording picker, Restore published or resync export | **Keep under Tools: unique selection/restore/export.** Keep all shared studio scripts and tests |
| Old album editor `src/lab/albums.astro` | Retired album ordering/publication UI; reads catalogue and studio library | Its now-unreachable UI called shared album/catalogue endpoints | Registered in `scripts/catalogue-edits.mjs`, but `/albums` is already intercepted by `developmentSections` and redirected to Worksheet. All operations are covered by Worksheet; shared backend/tests remain needed | Remove page and route registration only, in its own commit; retain `/albums` redirect and shared catalogue code/data |
| Old local list `src/lab/local-tracks.astro` | Retired local-recording list/player | Local playback only | Registered in `scripts/local-tracks.mjs`, but `/unreleased` redirects to Worksheet. Local indexing/audio serving and studio/worksheet endpoints remain shared; standalone page has no other import | Remove page and registration only, in its own commit; retain `/unreleased` redirect and local-track code/data |

## Removal and implementation record

The audit was committed before removals (`ca8c058`), after Plan 35 passed its required checks and was committed as `4a4a812`.

- `5242aeb`: remove the redirected album page and its registration; retain catalogue APIs, data and `/albums` redirect.
- `444dbc1`: remove the redirected recording list and its registration; retain local indexing/audio APIs, data and `/unreleased` redirect.

Each removal has its own regression coverage and can be reverted independently. No authoring/data directory was removed.

The top bar now contains **Worksheet · Storyboard · Writing**. **Tools ▾** contains Weather, Sky, Faces, Photo review, Cues, Stage lab and Studio versions. The three audit exceptions preserve unique mix editing, deterministic rendering QA and recording selection/restore/export capabilities.

The review page shows one track, the real contained stage, a proportional locator strip and the selected card. URL and remembered selection work; short/missing exports are flagged and skipped as defaults. Clicking a section seeks and plays. Notes, statuses and overrides use revision-checked saves; orphan reattachment retains original indices. Ticks default off. Timing results, rebuilds, settings and Plan 36’s album lanes live inside the closed Tools drawer. Worksheet deep links identify the track.

## Screenshots

![Kohnut Charm desktop](artifacts/tools-tidy/kohnut-desktop.png)

![Kohnut Charm narrow](artifacts/tools-tidy/kohnut-narrow.png)

## Validation

- 336 tests pass; Astro check: zero errors/warnings; production build passes.
- Real-browser checks cover navigation, retired 404s and redirects, URL/remembered/default selection, native playback and click seeking, keyboard controls, note save/reload/restore, statuses and override apply/clear, and narrow layout without horizontal overflow.
- Orphan UI sends original index/revision/anchor; the browser check simulates occupied-locator rejection without moving private cards. Backend tests cover actual reattachment and conflict handling.
- Privacy scan passes for 63 private descriptions against public storyboards and dist.
- Preservation check: 123 original notes and seven protected cards retained, selected recordings and sets unchanged, changed authoring files have last-good backups.
- Locator timing and album rendering evidence are recorded in `CODEX-ALBUM-ARC.md`.

Decisions D-144–D-148. No push or deployment.

## Plan 38 follow-up

The one-track layout now places the picker, Previous/Next and Tools drawer in the header, with transport below the picture. Kohnut uses the newest `cm26SAFE.1` set/render and eleven locator sections. Update actions, uppercase-only grammar, scan freshness, measured latency and current screenshots are documented in [CODEX-REVIEW-SCREEN.md](CODEX-REVIEW-SCREEN.md). Tool retention and removal decisions above are unchanged. The follow-up full suite passes 342 tests.
