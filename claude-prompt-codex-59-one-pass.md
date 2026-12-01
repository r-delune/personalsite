# Codex plan 59: one pass to finish everything open

_Written by Claude, 2026-12-01 09:55. This is the single plan to run now. It replaces the order in `claude-prompt-codex-NEXT.md` section 2 until it is done. Report: `CODEX-ONE-PASS.md`, with one section per part._

## 0. Bearings

1. Read `claude-prompt-codex-NEXT.md` (rules in section 3 apply to everything here).
2. Run `git status` and `git log --oneline -15`. The last commits should be `6ba9801` (plan 58 written), `79eee3c` (plan 54 B to D), `9419bca` (plan 57).
3. Brian's direction (1 Dec): **keep the work we've done.** Nothing visual is deleted or retired. "Off" means not scheduled. The storyboard is where Brian decides what plays. Plan 53 part D is cancelled.
4. Antigravity was going to finish plan 56 and tidy up, but stopped before doing either. Nothing of its work is committed.

## Hard rules (all parts)

- Never write `.local-tracks/authoring/listening-notes-vu.json`, `.local-tracks/authoring/worlds-vu.json` or `inputs/catalogue-edits.json`. `inputs/catalogue-edits.json` and `src/fixtures/playable-tracks.json` already have Brian's own uncommitted changes: keep them out of every commit.
- Commit only your own files, by name: `git add <new files>` then `git commit -- <paths>`. Never `git add -A` or `git commit -a`.
- No push, no deploy.
- **Never delete or retire a visual technique** unless Brian names that exact technique and says remove it.
- Commit at the end of each part, so a stop midway loses at most one part.
- Site copy: no semicolons, no em dashes.

## A. Finish plan 56 (Cloud Again snow and the reveals)

Plan: `claude-prompt-codex-56-cloud-again-snow-and-reveals.md`. Most of it is written but **uncommitted** in the working tree:

- Modified: `scripts/album-storyboard.mjs`, `scripts/local-tracks.mjs`, `scripts/storyboard-review.mjs`, `scripts/test.mjs`, `scripts/weather-workbench.mjs`, `src/components/stage/{album-narrative,frame-render,orchestration,particle-runtime,runtime-controller,runtime-types,scene,storyboard,worlds}.ts`, `src/components/stage/particles/{index,model,shaders}.ts`, `src/components/stage/shaders/{body,post}.ts`, `src/lab/storyboard-review.{css,ts}`, `src/lab/storyboard.astro`.
- New: `scripts/narrative-store.mjs`, `scripts/narrative-vu.mjs`, `src/components/stage/{far-globe,gpu-cost,physarum,reveal-cost,reveal-glsl,reveal-plan,reveal-runtime,reveal-texture,snow-story}.ts`, `src/lab/narrative-controls.ts`, `tests/narrative-store.test.mjs`, `tests/snow-reveals.test.ts`.
- Evidence so far in `artifacts/plan56/`: opening, snow freeze, frost and blizzard captures, `focused.log` (7 tests passing), and a first veins-inside timing.

Where it stopped: the isolated 2 ms GPU budget per reveal (`reveal-cost.ts`). Veins-inside was over budget, then tuned to fewer agents at 30 Hz, but not yet re-measured.

To finish:
1. Read the diff first and make sure it only adds. If anything removes an existing effect, restore it.
2. Re-measure every reveal (veins inside and sky, frost inside, branches sky, fractal inside and sky) in isolation. Any reveal over 2 ms on desktop: lower its resolution or rate until it fits, and note the trade.
3. Capture the remaining reveal clips and one contact sheet.
4. Full `npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`. All nine private stories stay under 8 KiB.
5. Write `CODEX-SNOW-AND-REVEALS.md` and the next `DECISIONS.md` entry. Commit plan 56 by name.

## B. Tidy the repo for agents (no behaviour change)

1. `AGENTS.md` at the root, under 150 lines, with `CLAUDE.md` as a symlink to it:
   - The active stage entry points: `runtime.ts`, `scene.ts`, `frame-render.ts`, `frame-visuals.ts`, `particle-runtime.ts`, `particles/*`, `worlds.ts`, `improv*.ts`, the reveal files, and (after part D) `techniques.ts`.
   - Verification gates: `npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, and `npm run test:local` on Brian's Mac only.
   - The hard rules above, word for word.
   - "Current status and order: see `claude-prompt-codex-NEXT.md`." Don't duplicate it.
2. Delete the seven zero-byte `_tmp_78_*` files in the root.
3. Add `.rgignore` excluding `docs/history/`, `docs/archive/`, `scripts/archive/`, `.local-tracks/`, `.cache/`.
4. Move finished plans and reports into `docs/history/`: `claude-prompt-codex-50*`, `-51*`, `-52*`, `CODEX-CLEANUP.md`, `CODEX-VU-ONLY.md`, `CODEX-PARTICLE-CORE.md`. Leave 53 to 59 where they are.
5. Move `DECISIONS.md` entries D-001 to D-150 into `docs/history/DECISIONS-ARCHIVE.md`, with a one-line pointer at the top of `DECISIONS.md`.
6. Update `docs/ARCHITECTURE.md` so it no longer says plans 52 to 55 are pending.
7. Don't regroup `src/components/stage/` or `scripts/` into folders, and don't rewrite git history. Those wait.

Commit.

## C. Rim colour check (`src/components/stage/shaders/body.ts`)

An outside review says line 179 builds the rim atmosphere from the track and section colours, and line 180 immediately overwrites it with fixed `uRimColour` and `uRimColour2`. Check it. If true, blend the two so the world and section palettes colour the rim again, without changing the rim's brightness. Before and after screenshots on two Vũ tracks with different worlds. Commit.

## D. Plan 58: the technique catalogue

Plan: `claude-prompt-codex-58-technique-catalogue.md`. Do all of it: the registry in `techniques.ts` with statuses, the storyboard catalogue panel with Solo and status, the per-section picker, technique names as chips in the notes, the catalogue contact sheet in the real renderer, and improv drawing only from techniques ticked for improv.

Brian's starting choices (already in plan 58 section B): glow wash comes back as moments in later sections; mist at most two short swells per track; rings and the particle storm burst off; star glints on; camera shifting as occasional moments in later sections; everything else available.

The reveals from part A join the catalogue. Commit per section of plan 58 (A, C, D).

## E. Plan 55: living faces, added not replacing

Plan: `claude-prompt-codex-55-living-face.md`, read its 1 Dec amendment first. The five families join the catalogue as face techniques. Existing faces stay and stay selectable. A track keeps its current face until Brian picks a family in the storyboard. Budget 1.5 ms. Commit.

## F. Hand back to Brian

1. Run the four gates once more.
2. In `CODEX-ONE-PASS.md`: what was done per part with commit hashes, what was not verified (phone performance, gapless audio), and where Brian reviews:
   - `/lab/storyboard?album=vu` for Vũ, the catalogue panel, and the reveals.
   - `/lab/storyboard?improv=1` for ordinary tracks.
3. Update `claude-prompt-codex-NEXT.md` section 2 to say plan 59 is done.
4. Tell Brian it's ready to review before he pushes (`bash scripts/deploy-live.sh`). Don't push.

If you run out of time or hit a limit, stop at the end of a part, commit, and write in the report exactly where you stopped.
