# Codex plan 50: v1 cleanup (no new features)

_Written by Claude, 2026-11-30. Runs after v1 is deployed and tagged, and after plan 51 (which deletes the public shuffle). Report: `CODEX-CLEANUP.md`._

## Why

The site is v1. Each plan from 40 to 48 added a system on top of the last one without removing what it replaced. Old paths stayed alive and fixes kept getting undone. Example: the plan 47 frozen snapshot blend outlived its replacement, and plan 47 reverted plan 46 title rules. The test suite doesn't run clean, so these regressions went unnoticed. The repo is 26 GB, and most of that is review output.

The goal is a smaller, clearer codebase that looks and behaves **exactly** as it does now. Nothing visible changes in this plan. Variety and new visuals are a separate plan, written later in chat with Brian.

## Ground rules

- **No behaviour change.** Before any code change, capture reference clips and stills of: home load, browse, play a public track (e.g. PdaScaLgg122), enter and leave visuals, next/previous, a Vũ track at a locator, a mix with chapters, mobile width. Capture them again after every part. Any visible difference is a bug unless this plan asks for it.
- **Nothing is deleted from disk outside git-tracked code.** Large data is *moved* to `~/Desktop/Code/rdelune/_archive/2026-11-30/` (same volume, instant), keeping relative paths. Brian decides later whether that goes to the external drive or the bin. List every move in the report with sizes.
- Small commits, one per part, each with the tests passing. Author `Brian Diolún <bdillon@live.ie>`.
- Don't touch: `inputs/catalogue-edits.json`, `.local-tracks/`, `.photo-pipeline/`, `public/photos`, `src/content/posts`, anything under R2.
- Keep fix 49 behaviour (Project doc `claude/fix-49-stale-build-load-jump-haze.md`): the SW update path, first-frame camera snap, rare public cloud swell, title-only particle inscription, dock "artist · year".

## Part A. Repo hygiene (personalsite)

1. Delete local branches `codex/phase2` and `codex/visual` (both fully merged into `main`) and the remote `codex/visual`.
2. Move to `docs/history/`: all 37 `claude-prompt-codex-*.md` and `CODEX-*.md` files at the root, plus `claude-prompt-codex-NEXT.md`. Keep at the root only: `README.md`, `DECISIONS.md`, `LAUNCH.md`, `HOW-TO-USE.md`, `TODO.md`. Merge `SPEC.md`, `VISUAL-SYSTEM-SPEC.md`, `ROADMAP.md` and `STUDIO-VERSIONS.md` into one `docs/ARCHITECTURE.md` that describes the system **as it is now** (camera, handoff, titles, public shuffle, Vũ director, PWA, publishing). Point out anything in the old specs that no longer exists rather than carrying it over.
3. `DECISIONS.md` is 95 KB. Keep it as is, but add an index at the top grouped by area (stage, titles, transitions, player, PWA, publishing, lab). Mark superseded decisions `(superseded by D-xxx)` in place.
4. Remove the deploy helper `deploy-fix49.command` and the empty `_tmp_*` folder next to the repo.

## Part B. Space (personalsite, about 25 GB)

Move to the archive folder (see ground rules), then make sure nothing in the build, tests or labs reads them:

| Path | Size | Notes |
|---|---|---|
| `artifacts/*` except `artifacts/deployments/` | 12 GB | 518 MB of it is tracked in git. Untrack it (`git rm -r --cached`) and add to `.gitignore`. Review captures from now on go to `artifacts/`, which stays ignored. |
| `.mix-ingest/review` | 11 GB | Mix review audio. Masters are in Roam2/ROAM3 and on R2. Check that `scripts/mixes` and the mix tests don't need it. If one does, point it at a small fixture instead. |
| `.wip-backups/` | 685 MB | Superseded 23 Nov WIP. |
| `_to_delete/`, `output/`, `review/` | 70 MB | Old dist copies and scratch. |
| `.cache/` except `.cache/site-publish/` | 870 MB | Build and review caches. These regenerate. |

Then run `git gc --prune=now` (the repo has 1.7 GB of loose objects). The repo is **public** and the tracked artifacts are still in history. Don't rewrite history. Report the size of the artifacts in history so Brian can decide.

## Part C. Make the test suite trustworthy

On a clean Linux checkout, 15 test files fail: sharp, scipy, fixture paths, local media and network. They likely fail in CI too.

1. Run `npm test` on the Mac first and list what fails there.
2. Every test must either pass on the Mac and in `.github/workflows/deploy.yml`, or be moved to an opt-in `npm run test:local` suite that says what it needs (local media, Roam Studio, scipy). No test fails silently by default.
3. Add these regression guards, from today's bugs:
   - the built `sw.js` handles `SKIP_WAITING`.
   - only one transition path exists (no snapshot or crossfade of a previous frame).
   - no full-sky atmosphere technique stays on for more than 15 s on a public track.
   - the particle inscription for a track title contains only the title.
4. `npm run check` (astro check) must pass, and `tsc` must ignore `output/` and other scratch.

## Part D. Dead code in the stage

`runtime.ts` is 140 KB with 69 `import.meta.env.DEV` branches. `scene.ts` is 103 KB. The built runtime chunk is 836 KB (228 KB gzipped).

1. **Unused uniforms and branches.** List every uniform in `makeUniforms` and every composite/body/points uniform. Remove those that are written but never read in GLSL, or read but never written. Same for TypeScript state that is set but never used. Plans 43 to 47 left several.
2. **One transition path.** `requestHandoff()` / `PathHandoff` is the only cross-track and cross-state path. Remove any remaining blend, snapshot or soft-choice leftovers (`soft-choice.ts` and its test, if unused), and their probes and scripts.
3. **One title path.** Particle title (name only, focus mode) plus the DOM captions. Remove unused caption variants, phases and CSS (e.g. `data-inscription-phase` rules that no longer apply).
4. **Dev-only code out of the public bundle.** Move director previews, surface/atmosphere/backdrop previews, particle previews, `inspect`, probes and readbacks into a `stage/dev/` module loaded with a dynamic `import()` only when `import.meta.env.DEV`. Target: public runtime chunk under 500 KB raw. Report before and after (raw and gzip).
5. **Split `runtime.ts`** by responsibility, without changing behaviour: `camera-drive.ts`, `handoff.ts`, `vu-director.ts`, `inscriptions` (already separate), `exclusions.ts`, `dev/`. `runtime.ts` stays as the wiring: no file over 40 KB.

## Part E. Labs and scripts

1. `src/lab` has 36 files. Brian uses: worksheet, cues, storyboard review, surfaces, weather workbench, photo review, writing desk. Check DevBar links and git history for the others (sky, faces, layers, look-review, lab.astro, director panel, analyse). Archive the unused ones to `docs/history/lab/`, delete their routes, and list them in the report so Brian can say if one should come back.
2. `scripts/` has 257 files. Keep what `package.json`, `scripts/build.mjs`, `site-publish.mjs`, the labs, the tests or the workflow call. Move one-off plan checks (`check-*` for finished plans, `review-plan*`, `capture-*`, `prepare-fixture` copies) to `scripts/archive/`. Each kept script gets a one-line header comment saying what it is for.

## Part F. rdelune-website (business site, light touch)

The site is live from `main` via Cloudflare's git integration, so **every push to main deploys**. Don't push copy or design changes in this plan.

1. Delete the 11 local branches (all merged into `main`): APRIL, agent-protocol-discovery, cleanup/code-hygiene, dev, dirty-cleanup-backup-20260430-112106, explorer-audio-events-kernels, feat/offer-pages-ui, feat/readiness-check, new-visual-kernels-quartet, occasional-artwork-mosh, perf/lighthouse-fixes. Delete matching remote branches except `main`.
2. Leave the three untracked root files (`2026-12-02-article-50.png`, `favicon-v3.svg`, `original.svg`) for Brian. List them in the report.
3. Move `.next-dev/`, `.next/` and `out/` build output (about 215 MB) to the archive folder. They regenerate.
4. Run `git gc --prune=now`.

## Part G. Old folders next to the repos

Report only, don't move: `~/Desktop/Code/rdelune/rdelune` (2024 site, 1.6 GB, last commit Apr 2024), `rdelune-productions` (1.1 GB, last commit Oct 2026), `personalsite-upload.zip`. Brian decides.

## Report (`CODEX-CLEANUP.md`)

- Before and after sizes: repo folder, `.git`, public runtime chunk (raw and gzip), number of files in `src/`, `scripts/` and the root.
- Every moved path with its size and archive location.
- Every removed uniform, function, file and route, one line each with why it was dead.
- Test results on the Mac and in the workflow, and which tests went to `test:local`.
- Reference clips/stills before and after (contact sheet), confirming no visible change.
- Anything that looked dead but you kept, and why.
