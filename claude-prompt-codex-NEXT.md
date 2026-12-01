# Codex: what to do next (kept current by Claude)

_Last updated by Claude, 2026-12-01 17:00. Read this first whenever you are asked to continue the Vũ work. Claude keeps this file current, so trust it over older instructions._

## 1. Get your bearings (don't redo finished work)

1. Run `git status` and `git log --oneline -40`.
2. Plan 48 is **done**, plus Claude's fixes after it:
   - `af5f6e3`: prompt service-worker updates, first-frame camera, rare cloud swell, title-only particle name, dock "artist · year".
   - `cf861a8`: centred globe, no mist, no rings, no headphones card, no "New visuals" button, album order kept, sky click wakes the controls, transport at the lower left.
   - Both are live on me.rdelune.dev. Don't undo them. The Project doc `claude/fix-49-stale-build-load-jump-haze.md` has the details.
3. Brian's direction (30 Nov): **the Vũ "view album" storyboard is the main focus.** Every other track stays calm, with no full-screen visuals for now.
4. The look to aim for is the demo in `docs/demos/worlds.html`. Open it in a browser.
5. The storyboard (`/lab/storyboard?album=vu`) is Brian's one review surface. Its listening notes (`src/lab/listening-notes.ts`, `scripts/listening-notes.mjs`, data in `.local-tracks/authoring/listening-notes-vu.json`) are how he tells us what each section needs. Never remove them, never write to that file, and don't add new review pages.

## 2. Run these plans, in order, one report each

**Plan 59 implementation is done and committed for review (Codex, 1 Dec).** Parts A–F are delivered, including 56, the tidy-up, rim fix, 58 and additive 55. See `CODEX-ONE-PASS.md` for the commit table and local review links. Final checks: 464 tests pass, check/build/privacy pass. Nothing pushed or deployed.

**Verification remains open:** browser controls became unavailable. Final Snow/rim rechecks, catalogue flows/contact sheet, living-face full-resolution M1 timing and clips/sheet, physical-phone performance and gapless audio are not certified. Do not redo the implementation or describe those checks as complete. The review controls are on the existing storyboard. Plan 53 D stays cancelled.

The priorities below are historical background. Their references to uncommitted plan 56 or pending plan 58/55 are superseded by this checkpoint.

**Priority as of 1 Dec 17:00 (Brian): plan 59 is done. Run `claude-prompt-codex-60-solo-you-can-see.md`, then `claude-prompt-codex-61-musical-pass.md`.** Use the dev server on 127.0.0.1:4357 (`npm run dev`), never 4359. Brian's notes get replies (plan 61 part A).

**Priority as of 1 Dec 09:45 (Brian):**
- Done: 57 (`9419bca`), 54 B to D (`79eee3c`). Brian reviews both before any push.
- 56 is being finished by another agent this morning. Don't touch its uncommitted files.
- Next: **plan 58** (`claude-prompt-codex-58-technique-catalogue.md`), then **plan 55** as amended (add faces, replace nothing).
- **Plan 53 part D is cancelled.** Nothing is retired.
- **Never delete or retire a visual technique** unless Brian names that exact technique and says remove it. "Off" means not scheduled, never deleted. "No mist" on 30 Nov removed five different effects by mistake, which is what plan 58 fixes.


**Priority as of 30 Nov 19:40 (Brian):** run **plan 57 (improv storyboards) first**. Plan 51 removed full-screen visuals from ordinary tracks, and Vũ is still "coming soon" live, so the site can't go live again until other tracks have visuals. Build 57 with the worlds from plan 53 and skip reveals until 56 exists. Then: 54 B to D, 56, 55, 53 D. When 57 is done and checked, tell Brian it is ready to review before he pushes (`bash scripts/deploy-live.sh`).


1. `docs/history/claude-prompt-codex-51-vu-only-visuals.md` (small). Report: `docs/history/CODEX-VU-ONLY.md`.
2. `docs/history/claude-prompt-codex-50-v1-cleanup.md` (no behaviour change). Report: `docs/history/CODEX-CLEANUP.md`.
3. `docs/history/claude-prompt-codex-52-particle-core.md`. Report: `docs/history/CODEX-PARTICLE-CORE.md`. **Done 30 Nov 19:30** (Claude finished it): the GPU core drives the Vũ stage, the storyboard has per-section tuning, saves keep only non-default values, and an 8 KiB guard is in place. Codex's temporary worktrees `../personalsite-particle-core` and `../personalsite-album-story` and their branches are already merged, so leave them for Brian to delete.
4. `claude-prompt-codex-53-vu-worlds.md`. Report: `CODEX-VU-WORLDS.md`. **Mostly done 30 Nov 20:00** (Claude): worlds, presets, default spread, picker and variety check are in. Part D (retire the old Vũ sky techniques) is still open, so do it only after Brian has watched the worlds. Read the report.
5. `claude-prompt-codex-54-album-as-a-story.md`. UI and preloading are done (`edf8452`, `bc0c5bc`). Openings and endings (B, C) and the arc tuning (D) are still open: do them after 53. Report: `CODEX-ALBUM-STORY.md`.
6. `claude-prompt-codex-55-living-face.md`. Report: `CODEX-LIVING-FACE.md`.
7. `claude-prompt-codex-56-cloud-again-snow-and-reveals.md`: the Snow world and Cloud Again's map with its 4/4 pulse, plus reusable late-section reveals (veins, frost, fractal inside and sky). Report: `CODEX-SNOW-AND-REVEALS.md`.
8. `claude-prompt-codex-57-improv-storyboards.md`: non-Vũ tracks get an automatic "improv" storyboard built from the same worlds, reveals and rules. Vũ stays authored. Report: `CODEX-IMPROV.md`.

If a plan file changed since you last read it, re-read it before starting that plan. Before each plan, re-read this file in case Claude has changed the order.

## 3. Rules for every plan

- Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`. Commit per part. No deploy, no push.
- Record decisions as the next D-0xx entries in `DECISIONS.md` (check the latest number first).
- Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes.
- Respect each plan's frame budget. Vũ is the only audiovisual album. Other tracks keep the calm stage (plan 51).
- Private notes and Vũ data never go into `dist/`. Run `npm test`, `npm run check`, `npm run build` and `node scripts/check-locator-privacy.mjs` at the end of each plan.
- Aesthetic: atmospheric, deep, spacey, explorative, organic. Noise, glow, blur, grain, soft edges. No crisp lines, grids or UI-looking graphics on the stage.
- If something in a plan is impossible or clearly worse than an alternative, do the better thing and say why in the report.
