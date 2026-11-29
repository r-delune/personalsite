# Codex: what to do next (kept current by Claude)

_Last updated by Claude, 2026-11-29. Read this first whenever you are asked to continue the Vũ work. Claude keeps this file current, so trust it over older instructions._

## 1. Get your bearings (don't redo finished work)

1. Run `git status` and `git log --oneline -40`.
2. Plans 35 to 40 are **done**. Claude implemented the rest of plan 39 and all of plan 40 itself (see `CODEX-SURFACES.md`, commits "Add the digital surface, the particle planet and phone tilt", "Give each Vũ track its own colour world…", "Send a shockwave ring…", "Read HIT, SHIFT and THEME1-3 locator words"). Claude also changed locator parsing, Update Vũ and BEAUTY/PEAK colours (D-152 to D-154).
3. If you have uncommitted work from plan 39 or 40, compare it with what is committed. Keep anything that is not already there and commit it. Drop anything that duplicates committed work. Never overwrite Claude's commits.
4. Plan 41 (rain backdrop) is **not** a separate run: it is Part C of plan 43.

## 2. Run these plans, in order, one report each

1. `claude-prompt-codex-43-particle-states-and-rain.md` (includes 41; its Part E overrides anything earlier). Report: `CODEX-PARTICLE-STATES.md`.
2. `claude-prompt-codex-44-music-in-the-picture.md`. Report: `CODEX-MUSIC-IN-THE-PICTURE.md`.
3. `claude-prompt-codex-45-soft-generative-surfaces.md`. Report: `CODEX-SOFT-SURFACES.md`.
4. `claude-prompt-codex-42-themes-and-navigation.md`. Report: `CODEX-THEMES.md`.

If a plan file changed since you last read it, re-read it before starting that plan. Before each plan, re-read this file in case Claude has changed the order.

## 3. Rules for every plan

- Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`. Commit per part. No deploy, no push.
- Record decisions as the next D-0xx entries in `DECISIONS.md` (check the latest number first).
- Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes.
- Respect each plan's frame budget. Vũ-only work stays behind the private Vũ story; the public site keeps its current look unless a plan says otherwise behind a flag.
- Private notes and Vũ data never go into `dist/`. Run `npm test`, `npm run check`, `npm run build` and `node scripts/check-locator-privacy.mjs` at the end of each plan.
- Aesthetic: atmospheric, deep, spacey, explorative, organic. Noise, glow, blur, grain, soft edges. No crisp lines, grids or UI-looking graphics on the stage.
- If something in a plan is impossible or clearly worse than an alternative, do the better thing and say why in the report.
