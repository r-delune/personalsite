# Codex prompt: landing page polish and jump-free motion

Written by Claude on 2026-11-01 for Brian. Paste everything below the line into Codex (the main window, after its current task is committed).

---

Brian reviewed the new sky home (screenshot: 1440p, Damit playing). His words: "We are nearly there with the landing page, it's still a bit off. I don't like the heading text and the duplicate player, and the transitions are sometimes jumpy." Record each change as a D-row citing this, and say which earlier rows it supersedes.

## What's wrong on the current home
1. **The sentence** "Brían Diolún makes music, mixes as Roam, and builds software at rdelune ↗" sits in the middle of the screen over the planet. It competes with the scene and repeats the name already in the header.
2. **Two players.** The centred "Pause · Damit" control with its progress line duplicates the player bar at the bottom.
3. **"Framing: fixed"** shows in the footer: a debug label leaking into the public page.
4. **Jumps**: sometimes the scene changes abruptly instead of gliding.

## Task 1: one quiet home (commit 1)
- Remove the centred sentence from home. Put a short descriptor beside the name in the header instead, small and dim, for example "Brían Diolún — music, mixes, software", with rdelune staying as the header link on the right. On phones, keep just the name. Keep the full sentence in the page's meta description and on About.
- Remove the centred Listen/Pause control. **The player bar is the only player.** On home with nothing loaded, the bar shows the featured release in a ready state (cover, title, "Listen" play button, no progress). Pressing play starts it, and the bar behaves exactly as on every other page. Make sure nothing else on home starts or shows playback.
- With nothing in the middle, the planet is the composition: check the `home` pose centres it optically with the header, menu and bar in place, at 1440×900, 1920×1080, 1280×720 and 375×812, so it isn't covered by the bar or cropped oddly.
- The storyboard captions (title on entry, section marker) may stay, but small and low, above the bar, fading after 4 s, and never in the same place as the bar's title.
- Remove "Framing: fixed" and any other debug or dev-only text from public pages; dev-only readouts belong in `/sky` and `/cues`. Add a test that fails if public HTML contains known debug strings ("Framing:", "fps", "GPU", "DPR").
- The "Sky" menu item must stay dev only (check that a production build doesn't have it).

## Task 2: no jumps (commit 2)
First **find** them, then fix the causes.
- Write `scripts/detect-jumps.mjs`: a Playwright script that plays through a song and the mix on home, `/music`, `/mixes` and back. It also seeks twice, pauses and resumes, changes track, resizes, and toggles play mode (F). Meanwhile it captures the canvas at 30 fps and flags any frame whose mean pixel difference from the previous frame is far above the running median (start at 4×; tune it so normal motion doesn't trigger it). For each flag, log the time, what happened just before (route change, shot change, marker, quality step, DPR change, palette load, caption, seek, resize, poster swap) and save the before/after frames to `artifacts/jumps/`.
- Fix the root causes. Likely candidates to check:
  - camera pose or storyboard shot changes that snap instead of gliding;
  - uniforms set directly instead of eased: colour amount, density, journey, layers;
  - quality tier or DPR changes that resize the canvas mid-playback;
  - the poster-to-canvas swap;
  - route changes during Astro view transitions;
  - storyboard or palette data arriving after playback starts;
  - restoring state after a seek.
- Rules after the fix:
  - Every continuous visual value goes through one shared smoothing helper (critically damped spring or time-based exponential ease) with a per-parameter time constant. Nothing writes a target straight into a uniform.
  - Camera moves use the existing glide, with eased start and end.
  - A seek may change state immediately only behind a brief cross-dissolve (about 300 ms) or a quick settling glide, never as a hard cut.
  - The canvas never resizes during playback for quality reasons. Change point counts by fading (as in the organic task) and leave DPR changes for pauses or page loads.
  - The poster cross-fades into the live canvas.
  - Late-arriving data eases in from the current state.
- Re-run the detector until it reports no flags apart from intended events, and list any flags that remain with the reason each is acceptable. Add the detector to the scripts listed in your report so Brian can rerun it.

## Checks
- `node scripts/test.mjs`, `pnpm check` and `pnpm build` pass; the eager JS on home doesn't grow; frame rates stay within D-072.
- Screenshots of home idle and playing at the four sizes above, under `artifacts/landing-polish/`, plus the detector's before/after summary.
- Report in `CODEX-LANDING-POLISH.md`, listing anything Brian needs to decide (for example the exact header descriptor wording).
