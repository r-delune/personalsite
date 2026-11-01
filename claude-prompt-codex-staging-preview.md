# Codex prompt (second window): staging preview for phone testing

Written by Claude on 2026-11-01 for Brian. Runs alongside the main Codex window, which is changing the scene (`src/components/stage/`), the player and the home page. Paste everything below the line into a new Codex window.

---

You are working on Brian's personal site, `~/Desktop/Code/rdelune/personalsite`, **in parallel with another agent** that is editing the same checkout right now. Read `CODEX-PWA-RELEASE.md` first: it explains how the last release was built and deployed.

## Goal
Brian needs the current visual work on a real URL so he can try it on his phone: the minimal sky home, songs that build, cue reactions and the denser scene. Publish the **latest committed** state to a **staging** preview on Cloudflare Pages, check it properly, and hand him a checklist. **Never deploy to production** (`me.rdelune.dev`).

## Hard rules for working beside another agent
- **Do not edit, stage, commit, stash, reset or check out anything in the shared checkout.** It has uncommitted work from the other agent and from earlier sessions.
- Work only in a separate worktree: `git worktree add /tmp/personalsite-staging-$(date +%Y%m%d-%H%M) HEAD` (detached). Install, build and deploy from there. If you need a fix, make it in the worktree on a new branch `codex/staging-fixes` and list it in your report; do not merge it.
- Local media under `/__local-media` and dev-only routes (`/lab`, `/sky`, `/cues`) must not appear in the build; check that.

## Steps
1. **Build and check** in the worktree: install with the lockfile, then `node scripts/test.mjs`, `pnpm check`, `pnpm build`, and the existing content, PWA budget and dependency checks the release used. Confirm the scene runtime and three.js stay lazy (not in the eager graph), that `public/data/storyboards`, `public/data/tracks` and any `public/data/layers` / `public/data/cues` files are in the output, and that the precache budget still passes. If the extra data pushes the precache over budget, exclude those data files from precache (they load on demand) rather than raising the budget, and note it.
2. **Deploy to a staging preview** with the existing local Wrangler login to the `rdelune-personalsite` Pages project on a branch alias such as `staging` (a `*.pages.dev` preview URL). The preview must be `noindex` (check the alternate-host noindex behaviour from the release still applies).
3. **Verify the preview** with Playwright against the real URL:
   - every route returns 200 and the 404 page returns 404; no console errors on `/`, `/music`, a release page, `/mixes`, the 26' mix page, `/about`, `/writing`;
   - audio streams from `audio.rdelune.dev` with byte ranges, plays and advances on a song and the mix;
   - the scene initialises on desktop and in a mobile emulation (iPhone 15 and a mid-range Android profile), switches into the playing state, and the storyboard/journey data loads for the playing item (check the network log for `/data/storyboards/<id>.json` and `/data/tracks/<id>.score.json`);
   - reduced motion and Save-Data still get the poster and no WebGL;
   - frame rate in mobile emulation with 4× CPU throttling, idle and playing, for 20 s each (record the governor's tier and DPR changes: the new quality recovery should step back up after load settles);
   - screenshots at 375×812 and 1440×900: home idle, home playing at about 30% and at the peak of Enrose, the mix page, about.
4. **Service worker:** opening the preview must not interfere with the production install (different origin), and an update on the preview must not force-reload a playing tab.

## Report
Write `CODEX-STAGING-PREVIEW.md` in the **worktree**, then copy only that file and the `artifacts/staging-preview/` folder into the shared checkout (new files only; overwrite nothing). Include:
- the preview URL and the commit it was built from, and a QR code PNG for the URL in `artifacts/staging-preview/` so Brian can open it on his phone;
- every check with pass/fail and numbers, and anything you could not verify;
- a short **phone checklist for Brian**: what to try (home idle for a minute, Listen, a full song with the screen on, the mix, rotate, lock screen during playback, add to home screen) and what to look for (smoothness, heat, battery, text readability over the scene, whether colour and the build are visible on a phone screen);
- any fixes on `codex/staging-fixes`, not merged.

Then remove the worktree with `git worktree remove`, keeping the branch if it has commits.
