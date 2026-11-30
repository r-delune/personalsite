# Codex plan 48: clean title arrivals (fix regressions from plan 47)

_Written by Claude, 2026-11-30. Runs before anything else. Report: `CODEX-CLEAN-ARRIVALS.md`._

## What Brian sees

Screenshot (desktop Chrome, http://127.0.0.1:4357, browse page with INDEX sidebar and dock visible, Ehten at 0:04):

1. The particle title "Ehten / [artist] / [album] · 2014" is large, soft and ghosted in the middle-left of the page. It is **cut off by a hard vertical edge** on its left side (about x = 205 CSS px), so it reads "…hten / …am / …nna Doni · 2014".
2. It sits **on top of the browse page**, next to the INDEX column, while the dock is showing. A forming title belongs to focus mode only.
3. The dock caption shows **two titles drawn over each other** ("Ehten" mashed with the previous track's name), so it is unreadable.

It looks broken, not like a transition.

## Causes (from reading the code, confirm them first)

- **A. Arrival mask clips the new title.** `scene.ts` composite shader (~line 1423): during the 8 s arrival blend, `titleMask` lets the live frame through only inside `uArrivalRect`, which is the *previous* title's rect copied in `captureArrival()` (~line 1705). The new title assembles in a different rect, so any part of it outside the old rect is replaced by the half-resolution snapshot. The 18 px smoothstep gives the hard edge, and the half-res snapshot mixed over text gives the ghosting.
- **B. The snapshot contains text.** `captureArrival()` captures the full composite, including inscription particles, so the outgoing title is baked into the image that is held for 8 s.
- **C. Title shows outside focus.** The title is gated on `snap.ui==='storyboard'`, but the screenshot shows it with browse UI visible. Likely paths: the plan 47 G idle auto-entry (3 s fade into focus, any input returns over 0.6 s) or a manual exit while the title is forming, combined with the snapshot from B still being blended for up to 8 s. Placement also ignores the browse page: `prepare()` uses `{x:16,y:40,width:w-32,height:h-120}` and `obstacles()` doesn't include the INDEX nav or page column.
- **D. Dock crossfade.** `Dock.tsx` lines 67 to 69 render `.dock-outgoing` and `.dock-incoming` in the same spot. Both are near full opacity at once, so the letters overlap.

## Fix

### A + B. Title is never part of the arrival blend
- Render the inscription/title layer **after** the arrival mix, as an overlay on top of the composited scene. The arrival blend only acts on the scene underneath.
- `captureArrival()` captures the scene **without** the inscription layer (capture before the overlay pass).
- Delete `uArrivalRect` and `titleMask` entirely. There is no per-rect hole punching any more.
- The outgoing title fades out in place over 0.6 s as its own layer (already the plan 47 rule: old title fades before the new one assembles). It must never be frozen inside the snapshot.
- If the snapshot is still visibly soft (half-res) at the start of the blend, capture at full resolution on desktop or add a light blur so it reads as intentional depth rather than a low-res copy. Report which and the cost.

### C. Title only in focus, and only in clear space
- The GPU title (forming, holding, travelling, docked) is drawn only while `ui==='storyboard'` **and** the focus HUD is fully in. Tie its alpha to the same focus transition value the page fade uses: idle auto-entry (3 s in) and input return (0.6 s out) fade the title together with the page, never independently.
- If focus is left while the title is forming or holding, the title fades out in 0.6 s and is **not** redrawn in browse. When focus returns during the same track, the title appears straight away at its docked corner (no second assembly).
- Arrival on a track change while in browse: no particle title at all. The dock caption is enough there.
- Add the browse page to `obstacles()`: the INDEX/nav column, the page content column, the header, the dock and the footer links. Mark them with `data-stage-exclude` rather than adding more selectors.
- Never let any title glyph overlap an obstacle. If no clear rect fits, use the caption fallback.

### D. Dock title
- Make the swap sequential: outgoing fades out (0.25 s), then incoming fades in (0.35 s), or slide them vertically in a clipped box. At no moment are both above 15 % opacity in the same place.
- Remove `.dock-outgoing` from the DOM when its fade ends.

## Checks

Write `scripts/check-clean-arrivals.mjs` and run it on desktop and phone profiles. For each scenario, capture the canvas plus page every 0.25 s for 12 s:

1. Track change while in browse (shuffle and next from the dock).
2. Track change while in focus.
3. Idle auto-entry starting while a title is forming.
4. Leaving focus (key, pointer, Esc) while a title is forming, holding and travelling.
5. Seek during an arrival.

Assert:
- No title glyph pixels in browse frames (compare a frame with inscriptions on against `?inscriptions=0`, which already exists in dev).
- No glyph pixels inside any obstacle rect.
- No hard edge: for every frame, no vertical or horizontal line where luminance jumps across the whole length of a text block (column-difference test over the title bounding box).
- The arrival snapshot texture contains no title (render the snapshot to a debug canvas and diff it against the same frame with inscriptions off).
- Dock caption: at every sample, at most one title span is above 15 % opacity.

Save stills of the exact screenshot case (Ehten, browse, 0:00 to 0:08) before and after to `.cache/arrivals/`. Keep the plan 47 per-frame luminance and contribution tests passing.

## Rules
Same as `claude-prompt-codex-NEXT.md` section 3. Commit per part (A+B, C, D, checks). Record decisions as the next D-0xx entries. No push, no deploy.

## Part E status (Claude, 2026-11-30 09:40): E0 to E3 and E2b are DONE in commit 6ecbba0. Don't redo them.

- **E0 cause:** commit 319542f added `data-stage-exclude` to `<main>` and the topbar in `Shell.astro`. In browse, `<main>` covers the whole viewport, so the text-protection field (`exclusionFields` in `scene.ts`: particle cull, body and lens softening) covered the entire screen. Every star and particle went, and the planet blurred into one field of section colour. Fix: both marks removed. **Rule: never mark a full-page container as a stage exclusion.** Mark only real text blocks. Titles are focus-only, so the title obstacles don't need `<main>`.
- **E1:** desktop `.dock-mobile-secondary` now has `grid-area:2/1`.
- **E2/E2b/E3:** the expanded desktop dock is one row (‹ › time … Release ↗) above the scrub. The elapsed time is hidden while expanded, so it shows once. The scrub outline appears only on `:focus-visible`. The INDEX rail fades out while the dock is expanded and comes back on collapse.
- Checked in Chrome: browse and focus show crisp stars and planet, no title in browse, and a clean dock caption.

**What's left for you:** commit your in-progress work (`scene.ts`, `runtime.ts`, `inscription-player.ts`, `loader.ts`, `scripts/check-clean-arrivals.mjs`) after confirming it doesn't bring the blur back. Then do E4 as a check only: add a test that fails if any stage exclusion covers more than 50 % of the viewport, plus the stars-visible and arrival-completes assertions. Then run the full test suite on the Mac and write `CODEX-CLEAN-ARRIVALS.md`.

## Part E: still broken after A to D (added by Claude, 2026-11-30 09:05)

Brian's second screenshot, after commits dd42328, 319542f and e8c3796 (desktop Chrome, browse page, Opensesame at 0:52, dock expanded). **E0 first. Brian cannot see the visuals at all.** Then E1 to E4. Add every case to the checks script.

### E0. STOP: the stage is one big mess of colour (top priority, do this before anything else)
Brian can no longer see the visuals at all. The stage is a smeared, blurry field of dark olive-brown with soft blobs: no stars, no readable planet, just one big mess of colour. His 08:12 screenshot (before plan 48) still showed the planet and stars. The 08:59 one, taken after commits dd42328, 319542f, e8c3796 plus your **uncommitted** changes to `scene.ts`, `runtime.ts`, `inscription-player.ts` and `loader.ts`, shows the mess. So treat it as a plan 48 regression until proven otherwise.

A third screenshot (09:00) shows the same thing on a different, short track (0:34 of 0:56, browse page, dock expanded), this time dark green. A huge circular limb fills almost the whole window, its face is a soft blur of dark blobs, and there are no stars. So it isn't one song: on every track the planet ends up enormous and smeared, tinted by the section colour.

A fourth (09:01, while you were mid-run, 0:20 of 4:10, blue) has a planet back in view, but the whole stage is still soft and smeared. The face is dark blobs, the rim is a ring of fuzzy yellow beads, and the stars are barely visible. The 08:12 screenshot had crisp stars and a readable face. Sharpness has to come back to that level.

1. Commit or stash your in-progress work so nothing is lost.
2. Bisect: run the dev server at `7596bbb`, `dd42328`, `319542f`, `e8c3796` and your working tree. Play Opensesame from a browse page to 0:52, and also check a focus-mode track change. Note which state first shows the mess.
3. Likely suspects in that range: the moved title pass in the particle vertex shader (`uTextPass`/`owned` now hides only in the text pass, and the glyph check moved later), the title drawn as a separate overlay, the arrival snapshot (half-res texture blended at near full weight, or `uArrival` never reaching 1), and the history feedback buffer (`tHistory`/`uHistoryMix` .28) now accumulating something it didn't before.
4. Fix the cause. Don't paper over it. Then confirm with before/after stills of Opensesame at 0:52 in browse and in focus, plus Ehten at 0:04.

### E4. Guard the browse stage (after E0)
The whole stage behind the browse page is a smeared, dark olive-brown field with large soft blobs. A giant curved limb runs from the lower middle, there are no stars, and no planet sits on the right. It looks like an extreme close-up or a stale low-resolution image held over the scene. In browse, `boundedFraming(..., listening=false)` still caps the radius, so check what is actually drawing.
- Reproduce: play Opensesame from a browse page and let it run to about 0:52. Also try reaching it by shuffle while in browse, and after an idle drift into focus and back out. Log `inspect()` every second: camera radius and centre, `arrival`, active beyond-globe scene, surface world, face IDs, backdrop and rain.
- Find the cause and fix it at the source. Candidates: an arrival snapshot that never finishes (for example `uArrivalRunning` stuck at 0 after a pause or a browse transition), a full-screen surface or beyond-globe scene that ignores the framing cap, or the camera spring heading for an unbounded target.
- In browse the stage must always show the calm browse look: stars, and the planet in its usual place at or under the cap.
- Add this case to `check-clean-arrivals.mjs`. Assert stars are visible, the planet diameter is at or under 62 % of the shorter side, and the arrival blend reaches 1 within 8 s of playing time.

### E1. Dock title and artist drawn on top of each other (the real cause of D)
The dock still reads as two words mashed together, 52 s into the song, so it isn't the swap animation. In `player.css`, `.dock-title > span { grid-area: 1/1; }` puts every child span in the same grid cell. Plan 47's desktop sidebar dock (the `@media(min-width:768px) and (hover:hover)` block near the end of `player.css`) sets `.player-dock .dock-mobile-secondary { display:block; }`, so the artist line now sits right on top of the title. `mobile.css` gives it its own row on phones, but desktop has no such rule.
- Give the title and the secondary line their own rows on every layout: title in row 1, secondary in row 2. Keep the `grid-area:1/1` stacking only for the old/new title swap, if it's still needed at all.
- Check it with a real long title, a short one, a mix chapter, the error state and the loading state.

### E2. Expanded dock collides with the INDEX nav
With the dock expanded, the prev/next arrows, "0:52 / 2:25", "Release ↗" and the scrub land on top of nav items 07 About and 08 Sky. The 200 px sidebar column is shared with the nav, and the measured reservation only stops the dock from crossing into the page column.
- The expanded dock must never overlap the nav or the rail. Either reserve vertical space under the nav for the dock, both collapsed and expanded, or open the expanded controls upward into clear space, measured against the nav's real bottom edge. Use whichever looks calmer, and say which in the report.
- Lay the expanded row out deliberately: arrows, time and Release on one baseline, aligned with the dock's left edge. Nothing should hang outside the column (the "‹" currently sits left of the column).
- Add the nav and rail to `scripts/check-player-layout.mjs`. Assert no overlap with the dock collapsed or expanded, at 1280×720, 1440×900 and 2560×1440 (the screenshot is a short, wide window), and on pages with long nav lists.

### E2b. One tidy player block (Brian: "the play details are also confused")
The expanded dock currently shows the elapsed time twice ("0:20" at the bottom and "0:20 / 4:10" up by the nav). The arrows sit apart from everything, "Release ↗" floats on its own, and the title is mashed (E1). Rebuild the expanded desktop dock as one aligned block inside its column, top to bottom:
1. Title, then artist · album on the line below (E1).
2. Scrub line with section ticks.
3. One row: ‹ play/pause › on the left, "0:20 / 4:10" on the right. Show the time once only, never twice.
4. One row of small actions: Visuals, Shuffle, Release ↗, collapse ˅.
Everything shares one left edge, and nothing overlaps the nav (E2). Collapsed, it shows only the title row, play/pause and elapsed time. Add a screenshot of both states to the report.

### E3. White box around the scrub after a mouse click
`.dock-scrub:focus-within { outline: ... }` draws the hard white rectangle as soon as the range input is clicked. Show it for keyboard focus only (`:has(:focus-visible)`, or a class set when focus is `:focus-visible`). Keep keyboard focus clearly visible.

Commit E0 to E4 separately, then finish the checks and write the report.

## Part F: two planets during transitions, and a review of plan 47's transition changes (Claude, 2026-11-30 10:45)

Brian, after the fixes above: "Still seeing two globes during transitions. This is bad. The old version was way better, whatever it was doing. This new technique looks terrible." His screenshot (Tet, Role Pools, 0:04) shows the new planet with a gold rim and the previous one with a blue rim, offset, both visible at once.

**Cause:** plan 47 D (commit c94ea21) replaced `requestHandoff()` on `itemchange` with `built.captureArrival(); handoff.cut();`. That freezes a half-resolution image of the old frame and cross-fades it over the live new scene for 8 s. Whenever the camera or planet moves between tracks, both planets are on screen.

**Already done by Claude (commit d541de2):** `itemchange` calls `requestHandoff()` again, as before plan 47. Checked in Chrome: one planet moving smoothly through a track change.

### F1. Remove the snapshot machinery
Nothing calls `captureArrival()` now. Delete it all: `captureArrival`, the arrival read/write render targets, `tArrival`, `uArrival`, `uArrivalRunning`, the arrival branch in the composite shader, `arrivalProbe`, and the `__arrivalStage` hook in `loader.ts`. Rewrite the snapshot assertions in `check-clean-arrivals.mjs` as F4 below. Report the memory and GPU time saved.

### F2. Review every other plan 47 D transition against the pre-plan-47 look
Brian prefers the old behaviour. Plan 47 D also made surfaces, atmosphere techniques and body faces **fade through zero** (3 s out, swap, 3 s in) via `SoftChoice`. That gives a dull, empty dip in the middle of a change, where the old code blended or carried over.
- Record side-by-side 12 s clips, old (`9bec6bf`, end of plan 46) against now. Cover 3 track changes (Tet → Wevan, Eve → Atlya, Ehten → Enrose) and 3 section changes with a surface or face swap (one Kohnut Charm, one Cloud Again, one Eve). Put them in `.cache/transitions-review/` with an index.html showing the pairs.
- For each channel, keep the plan 47 version only if it's clearly better in the clips. Otherwise restore the pre-47 behaviour. Never fade to nothing and back, and never show two of the same object. List the decision per channel in the report.

### F3. Next/previous in visuals should stay in visuals
Calling the focus HUD's "Next track" button dropped the page back to browse (`data-ui` became `browse`). Check with a real pointer click and the keyboard. If it really exits, fix it: next, previous and shuffle in visuals keep you in visuals. Only Back to list, Esc and the idle-return path exit.

### F4. Tests that look at pixels, not channel numbers
Plan 47's per-frame contribution test passed while two planets were on screen, because it measured uniforms, not the picture. Add a track-change check in focus and browse:
- Sample the canvas every 0.25 s for 10 s after a track change.
- Fail if more than one planet limb is visible. Fit circles to the bright rim pixels, or compare against a render with the previous scene disabled.
- Fail if any frame's mean brightness drops more than 40 % below both the before and after levels (the dip from fading through zero).
- Fail if any stage exclusion covers more than 50 % of the viewport (the cause of the blur).
Save a contact sheet of every sampled frame for each scenario so Brian can scan it.

Run the whole suite on the Mac, then write `CODEX-CLEAN-ARRIVALS.md` covering A to F.
