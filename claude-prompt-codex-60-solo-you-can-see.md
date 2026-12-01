# Codex plan 60: Solo you can actually see

_Written by Claude, 2026-12-01 14:20, after testing plan 59 in Chrome on the dev server. Report: `CODEX-SOLO-VISIBLE.md`. Read `AGENTS.md` first. All its hard rules apply._

## What Claude saw (Outhere, Drift world, sun beauty section, 1365 px wide window)

- **Works well:** Solo on aurora and glow wash (clearly visible on the real stage), the catalogue groups and statuses, the improv route (Ehten, Storm, looks great at the peak). No console errors.
- **New faces barely change anything.** Solo Cracks and Living bands: only a faint change to the surface pattern. You would not notice it at storyboard size.
- **Reveals don't show.** Solo fractal-inside: nothing visible. Solo frost-inside: the globe only got darker. The host dataset confirmed the Solo was applied (`techniqueSolo=reveal-fractal-inside`, `reveal=5`).
- Likely causes, check each:
  1. The storyboard renders at `dpr=0.65` and `drawQuality=0.24` (`frame-render.ts`: `if(input.story?.particleCues&&!input.mobile)input.built.setQuality(Math.min(input.governor.quality,.24))`). Fine detail like cracks, frost and fractals gets lost at that resolution.
  2. A reveal's `amount`/`growth` follow the section age. A Solo started mid-section, or while paused, may stay at zero or near zero growth.
  3. The face families may be mixed too weakly over the existing face.
- **The catalogue panel covers the stage.** After pressing Solo you have to close Tools to see the result.

## A. Solo shows the technique clearly

1. While a Solo is active, render the stage at full review quality (native dpr up to 2, quality 1). Restore the normal storyboard quality when Solo stops. Note the measured cost in the report.
2. A soloed reveal starts its own clock from the moment Solo is pressed and grows to full within 4 s, playing or paused. A soloed face or sky effect is at full strength within 1 s.
3. A soloed face family replaces the face fully while soloed (not mixed in), so Brian sees exactly what it is. Normal section picks keep their authored blend.
4. Add a small **strength** slider next to Stop Solo (0.5× to 3×, preview only, never saved), so a subtle effect can be judged, like the earlier sky demo.
5. Verify in a real browser, all of: the five living faces, the six reveals, nebula, light shafts, horizon band, deep wash, organic haze, void. Save a contact sheet (one frame each, real canvas) to `artifacts/plan60/`. Every frame must show a visible difference from Stop Solo. If one doesn't, fix it before moving on.

## B. Keep the stage in view

The catalogue is a side panel next to the stage, not a popover over it. On narrow windows it goes under the stage. The stage stays visible and playable while the catalogue is open. Solo state is shown on the stage itself as a small label ("Solo: Aurora", with an × to stop).

## C. Browser checks Codex skipped in plan 59

Do these in a real browser and record what you saw (screenshots in `artifacts/plan60/`):

- Section techniques: tick one, it previews, Save section techniques, reload, still there.
- Status change saves to `technique-status.json` and survives reload.
- Download catalogue contact sheet produces a sheet.
- Rim colour before and after on two different worlds.
- Snow on Cloud Again: save and redraw, distant globe.
- An ordinary track on the main site: Visuals and F open the improv visuals, Escape returns to the calm stage.

If browser tools are unavailable, stop and say so. Don't mark anything as checked without seeing it.

## C2. Two things Claude saw on the main site

- On True Blue (an ordinary track, playing), pressing **F** did not open the visuals. The "Show the visuals full screen" button did. Make F work whenever a track is playing and focus is not in a text field.
- On True Blue's improv visuals, a faint **second globe** sat in the top right. That looks like the plan 56 distant globe leaking outside Cloud Again's Snow story. It should only appear where its narrative asks for it.

## D. Finish

Run `npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`. Commit each part by name. No push, no deploy. Report what you saw, with the contact sheet path, and tell Brian it's ready to review.
