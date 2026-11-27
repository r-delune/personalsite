Part 1 is done: commits 7238cbe and cd75e3a (amended), checks passed. Start at Part 2.

Execution update from Brian, 27 November: Codex runs tests, check and build itself from now on; this supersedes the manual-check instructions below. Use MIX_PYTHON=/usr/local/bin/python3.11 for the suite on this Mac.

# Codex plan 32: Tidy up the dev tools, commit the backlog, then finish plan 31's rain

_Written by Claude, 2026-11-26, for Brian. He asked: is /sky still working, do we still need /albums now the worksheet does everything, where should links point, what can be cleaned up, and what's next for Codex._

## What Claude found (read-only, nothing changed)

**/sky works.** On 4357 it loads, plays (Outhere, 60 fps, GPU about 5 ms) and the director panel responds. The only console error is Chrome's own storage (`.ldb` IO error), not the site.

**The tree is a backlog, not a checkpoint.** 26 modified files and 15 untracked paths since `471f5e2`, mixing three unrelated jobs:
1. Plan 30 visibility (params, rungs, `WEATHER_VISIBLE` on everywhere). Brian's checks gave 285/287 tests (the 2 SciPy mix-ingest exceptions) and a clean `astro check`, but the build output was cut off, so nothing was committed.
2. Plan 31 Part A only: `quiet-skies.ts` (late lines gate and growth), `particle-weather.ts` (just the `rain` card type and validator), the migration in `artifacts/plan31/part-a-migration.json`, and runtime now forcing streak rain off outside the weather lab. **Part B (continuous particle rain) was never built**, so songs that had rain, Cloud Again included, now have none. Parts C and D are not started, and there is no CODEX-RAIN.md.
3. A separate projects/about page rework: `projects/index.astro` (-187 lines), `ProjectRow.astro`, `professional.json`, `wagerr.md`, `personal-brain.md` deleted, `about.astro`, `mobile.css`.

**/albums is redundant.** Everything it does (reorder, add/remove tunes, publish box, preview on Music, undo) is on /worksheet. Two pages still send people there: the storyboard header (`Worksheet · Albums`) and nothing else that matters. The worksheet has no way to open straight onto an album from a link (it reads only `?play=`).

**Too many dev pages, no shared navigation.** 13 dev-only routes, each linking to one or two others, and `/sky`'s "← site" goes to the home page:

| Route | What it is | Last changed | Keep? |
|---|---|---|---|
| /worksheet | Session desk: tunes, checks, albums, publishing | 21 Nov | **Hub** |
| /lab/storyboard | Vũ album board, watch album/handovers, album score | 24 Nov | Keep |
| /lab/weather | Per-song look workbench | 23 Nov | Keep |
| /sky | Song picker + visual director preview | 2 Nov | Keep (quick preview) |
| /writing, /writing/desk | Writing desk | — | Keep |
| /studio | Choose replacement recordings | 5 Nov | Keep, linked from worksheet only |
| /albums | Old album editor | 19 Nov | **Retire** (redirect) |
| /unreleased | Old local-recordings list | 16 Nov | **Retire** (worksheet plays everything) |
| /cues | Old marker editor, before locators | 1 Nov | Retire to Old tools |
| /lab | Stage lab | 30 Oct | Retire to Old tools |
| /lab/faces | Face gallery prototype | 19 Nov | Retire to Old tools |
| /photo-review | Photo & place review | 1 Nov | Retire to Old tools |
| `src/lab/projects/index.astro` | Not routed anywhere | — | Delete candidate |

**Duplicate Outhere.** Two playable Outheres: the 1:44 one on Vũ, and a **56-second** one (`9708621938833`) that is live on Dream Returner and Suas Anseo. That is probably a clip. Brian to say whether it should be Not published.

**Docs sprawl.** Repo root has 15 `claude-prompt-codex-*.md` plans, 8 `CODEX-*.md` reports, plus SPEC, VISUAL-SYSTEM-SPEC, ROADMAP, REVIEW, EXPERIENCE-REVIEW, CONTINUITY-REPORT, LAUNCH, STUDIO-VERSIONS and DECISIONS. Plans 16–29 are done or stopped. `_to_delete/` holds old dist folders and posts.

## Part 1: Commit the backlog (no new behaviour)

1. Brian runs `npm test && npm run check && npm run build` and pastes the full result, including the end of the build.
2. If it passes, commit in this order, each on its own:
   - Plan 30 visibility (params, CAPS, rungs, exposure, `WEATHER_VISIBLE` on, playback UI follow-up, updated tests).
   - Plan 31 Part A (late lines, streak rain lab-only, migration, `quiet-skies` tests). Message must say Part B is not built yet.
   - Projects/about rework, as its own commit. Don't touch it otherwise.
3. If it fails, fix only what failed, then ask Brian to rerun. Mark plans 29 and 30 closed in CODEX-ORCHESTRATION.md.

## Part 2: One dev menu, worksheet as the hub

1. A small shared dev bar (dev only, never in the build) on every dev page: **Worksheet · Storyboard · Weather · Sky · Writing**, plus an "Old tools" dropdown with Cues, Stage lab, Faces, Photo review, Studio. Current page highlighted.
2. `/worksheet?album=<slug>` opens that album's view; `?tune=<id>` opens that tune's checklist. Keep `?play=`.
3. `/albums` and `/unreleased` redirect to `/worksheet` (with `?album=` when one was asked for). Remove their pages after the redirect has been there a week; for now keep the files.
4. Fix links: storyboard header "Albums" → `/worksheet?album=vu`; `/sky` "← site" becomes the dev bar; studio's "← Local recordings" → worksheet; worksheet's per-tune "Storyboard ↗" stays.
5. Delete the unrouted `src/lab/projects/index.astro` if nothing imports it (check first, report).
6. Tests for the redirects and the `?album=`/`?tune=` deep links. Commit.

## Part 3: Docs tidy

1. Move `claude-prompt-codex-16` … `-30` to `docs/codex-plans/`. Leave 31 and 32 at the root until finished.
2. Move finished reports (CODEX-ARCS, CODEX-FACES, CODEX-FIRST-IMPRESSION, CODEX-LOOK, CODEX-STORYBOARD, CONTINUITY-REPORT, EXPERIENCE-REVIEW, REVIEW) to `docs/archive/`. Keep at root: README, SPEC, DECISIONS, ROADMAP, LAUNCH, STUDIO-VERSIONS, VISUAL-SYSTEM-SPEC, CODEX-ORCHESTRATION, CODEX-WEATHER, CODEX-WAVES.
3. Fix any links or prompts that point at the moved files (grep first).
4. Add a short **HOW-TO-USE.md** at the root: which page for which job, in plain words, about 20 lines. For example "Working on a tune: Worksheet. Watching the album's visuals: Storyboard. Changing one song's look: Weather. Quick look at any song: Sky."
5. Don't touch `_to_delete/`; Brian empties it. Commit.

## Part 4: Resume plan 31 at Part B

Do plan 31 Parts B, C and D exactly as written in `claude-prompt-codex-31-particle-rain-and-quiet-skies.md` (continuous particle rain with depth, Perlin wind, arrival and leaving; Cloud Again behind `?rain=particles`; backlight, solar wind, particle rays). Wire the `rain: {amount, wind, arrive}` field that already exists in `particle-weather.ts`. Same budgets and evidence. Report in CODEX-RAIN.md with the empty review table, then STOP.

## Prompt

```
Read claude-prompt-codex-32-tidy-and-rain.md (this plan is the spec), claude-prompt-codex-31-particle-rain-and-
quiet-skies.md, CODEX-ORCHESTRATION.md, DECISIONS.md (D-114 onward), src/lab/integration.mjs,
scripts/development-sections.mjs, scripts/local-tracks.mjs, scripts/catalogue-edits.mjs, and every page in
src/lab. Build on the working tree; don't revert or reformat unrelated changes. Never edit, move or delete .als
or audio files. Looks-right, redo and source cards stay byte-identical. Publish and deploy nothing. Record
decisions as the next D-1xx entries, PROPOSED first. Brian's dev server is at http://127.0.0.1:4357: use it,
don't start your own. Your runtime can't run npm: when you need checks, tell Brian the exact command and STOP
until he replies. Don't claim a check passed unless Brian ran it and saw it pass.

Brian's latest check result: [PASSED / paste the full output, including the end of the build]

Do Part 1 (commit the backlog in three separate commits), Part 2 (shared dev bar, worksheet deep links,
/albums and /unreleased redirect to /worksheet, fix links), Part 3 (move finished plans and reports, add
HOW-TO-USE.md), committing after each once Brian's checks pass. Then Part 4: plan 31 Parts B, C and D as
written there, with its evidence, reporting in CODEX-RAIN.md. STOP after Part 3 and again after Part 4.
```

## Brian's part

1. Run the checks and paste the full output into the prompt.
2. Say whether the 56-second Outhere should come off Dream Returner and Suas Anseo (worksheet: press 0 on it).
3. After Part 4, watch Cloud Again's first 45 s with `?rain=particles`.
