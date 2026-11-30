# Plan 50 — cleanup progress

Started 30 November 2026 after plan 51 (`05e1232`). This report is a work log; unfinished parts below are not claimed complete. No push or deployment.

## Baseline

Repository: 26,770,800 KiB; `.git`: 1,798,484 KiB. Files: 205 under `src/`, 279 under `scripts/`, 72 at the root. Public runtime: 853,500 bytes raw / 226,796 bytes gzip.

The working Mac suite passed 402 tests. A separate clean `git archive` checkout, without local configuration or private media, ran 402 tests: 399 passed, two audio integration tests failed because default Python loaded incompatible NumPy binaries, one private Vũ test skipped. This supersedes the older plan's report of 15 failing files for this checkout. This is a clean-checkout test on macOS, not a Linux CI run.

## Part A — documentation

Archived completed root plan/report documents and the four old specifications in `docs/history/`, preserving their bytes. `docs/ARCHITECTURE.md` describes the current camera, live handoff, title path, calm audio, Vũ director, PWA and release flow, and identifies superseded behavior. Added an area index to DECISIONS and marked D-176/D-190 superseded by their explicit replacements.

Exceptions: NEXT and plans 50–55 remain at the root because Brian explicitly requires re-reading those paths in sequence and Claude maintains NEXT there. The current plan 51 report also remains at its requested root path. Remote branch deletion is omitted because the current instruction says no push. No external service was modified.

The existing landing-page and catalogue changes made concurrently are preserved. Listening notes and protected private/media folders are untouched.

## Remaining

- Part A: archive the untracked deploy helper (local merged branches `codex/phase2` and `codex/visual` removed safely).
- Part B: archive large review/cache directories with a size manifest, untrack historical captures, collect Git history size and run local GC.
- Part C: separate explicit local prerequisites, add built-worker and visual regression guards, rerun clean-checkout tests. Scratch TypeScript exclusions landed with plan 51.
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
