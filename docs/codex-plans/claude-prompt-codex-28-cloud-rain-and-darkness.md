# Codex plan 28: Cloud Again opening rain, and stop quiet sections going too dark

_Written by Claude, 2026-11-22, for Brian. Brian watched the draft and said: Cloud Again needs rain in the background behind the globe at the beginning, and the visuals sometimes get too dark (e.g. Atlya around 1:04 on the home page: globe nearly black). This plan is small and separate from plan 27; it can run before or after it._

## What Claude found (read-only, nothing changed)

**Cloud Again opening rain** (`.local-tracks/authoring/site-188666117.json`):
- Card 0 (0:00, "begijnning keyboard riff") already has `rain: "veil"`, but `overrides.amount` is 0.25. In `wetStreak`, amount gates columns (`step(seed, amount)`), so only a quarter of the rain columns appear.
- Background rain is lit by the limb only. In `WEATHER_BODY`, `wetRain(...)` gets `lit = exp(-abs(r-1)*4)*litSide`, and `wetRain` uses `mix(.5, .08+.92*lit, uRainLab[2].z)` with the `lit` control at its default of 1. Away from the globe edge that falls to ~0.08, times the 0.16 base, so rain behind the globe is roughly 1% brightness: invisible.
- Card 4 (0:31, Motif 2) sets `rain: "off"`. Cards 1–3 (`fallbackT` 22, 124, 190) have no `weather` and no locator. They are leftovers that may switch weather off at 0:22.

**Too dark** (`src/components/stage/arc-ladder.ts`, `params.ts`, `runtime.ts`):
- `ARC_RUNGS` light is 0.32 / 0.48 / 0.65 / 0.82 / 1. `applyArcLight` multiplies surface, dust, rim and atmosphere by it, and `arcAt` multiplies light again by `0.75 + 0.25*energy`.
- `applyHit` then multiplies exposure by `0.5 + 0.5*arcFrame.light`.
- A quiet rung-2 passage therefore lands around a quarter to a third of normal brightness. Most Vũ draft sections are rung 2–3, so this happens often.

## Before giving this to Codex

Run the checks in iTerm and put the result into the prompt (Codex's runtime has no `npm`):

```
cd ~/Desktop/Code/rdelune/personalsite && npm test && npm run check && npm run build
```

Keep the dev server running (http://127.0.0.1:4357).

## Prompt

```
Read docs/codex-plans/claude-prompt-codex-28-cloud-rain-and-darkness.md (this plan), CODEX-ORCHESTRATION.md, CODEX-WEATHER.md
and DECISIONS.md (latest entries). Build on the working tree; there is a lot of uncommitted plan 26/27 work in
runtime.ts, arc-ladder.ts, compositor.ts, scene.ts and the scripts. Don't revert or reformat it. Never edit,
move or delete .als or audio files. Looks-right, redo and source cards stay byte-identical. Publish and deploy
nothing. Record decisions as the next D-1xx entries, PROPOSED first.

Your runtime can't run npm. Brian runs `npm test && npm run check && npm run build` in his own terminal and
gives you the result. When you need a check, say exactly which command to run and STOP until he replies.
Brian's dev server is running at http://127.0.0.1:4357: use it, don't start your own.

Brian's latest check result: [PASSED / paste the failure]

1. BEFORE EVIDENCE. With the running server, capture stills (desktop 1527×851 DPR 2, fixed seed/pose) of:
   Cloud Again at 0:05, 0:20 and 0:45; Atlya at 1:04; and the darkest moment of every Vũ track (measure
   mean display luminance once per second, pick each track's minimum). Record the luminance numbers.

2. CLOUD AGAIN OPENING RAIN (data only, through the authoring tools, keep a .last-good):
   a. Remove the three orphan cards with no weather and no locator (fallbackT 22, 124, 190) if they create or
      override a weather segment. If they don't, leave them and say so.
   b. Card 0 (0:00): keep rain "veil", set amount 0.6 and lit 0.2 so the rain is evenly lit behind the
      globe instead of only at the limb. Keep mist.
   c. Card 4 (0:31, Motif 2): rain "veil", amount 0.4, lit 0.2, so the rain thins out and ends at 1:03
      (Develop 1 stays rain off).
   d. Rebuild the weather/storyboard payload so weatherStale is false, and confirm the 6 KiB preflight
      still passes.
   e. If the rain is still hard to see behind the globe at amount 0.6 / lit 0.2, report it and propose the
      smallest shader change (e.g. a floor on the background-rain lighting in WEATHER_BODY only). Don't
      raise the 0.16 base globally, and don't touch the front/lens-drops rain.

3. DARKNESS FLOOR (code):
   a. In params.ts ARC_RUNGS, raise light for rung 1 from 0.32 to 0.50 and rung 2 from 0.48 to 0.62.
      Leave rungs 3–5, chroma, glints, stream and camera as they are.
   b. In runtime.ts applyHit, change the exposure arc factor from (0.5 + 0.5*light) to (0.75 + 0.25*light).
   c. Leave the energy factor in arcAt (0.75 + 0.25*energy) as it is for now.
   d. Keep the reduced-motion and text-legibility limits: the luminance bound behind text in the composite
      shader must still hold. Check the home page index text and the player dock still read clearly.
   e. The quiet → peak build must still be visible: rung 5 should still look clearly brighter than rung 2.

4. AFTER EVIDENCE. Same stills and luminance measurements as step 1. Report before/after side by side
   (contact sheet in artifacts/plan28/) and the per-track minimum luminance before/after. If any track's
   peak photosensitivity screen (Roundy, Sa Pa) changes, re-run it.

5. Ask Brian to run the checks. If they pass, commit in two commits (Cloud Again rain data; darkness floor).

6. Report in CODEX-ORCHESTRATION.md: what changed, the numbers, the checks Brian ran and their results, and
   anything not verified. Don't claim a command passed unless you or Brian ran it and saw it pass. Don't call
   anything better looking from metrics alone; Brian judges the look.
```

## Brian's part

1. Run the checks, paste the result into the prompt.
2. When Codex is done, play Cloud Again from the start: is the rain behind the globe visible but not busy for the first minute?
3. Play Atlya from 1:00 and a quiet stretch of Outhere: still atmospheric, but no longer black? If it's now too bright, tell Codex which rung feels wrong.
