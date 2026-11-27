# Codex plan 24: First impression — no rings, never still, Outhere as the hook

_Written by Claude, 2026-11-20, from Brian's screenshot of Outhere in focus mode: "I don't like the circle around it, or the orbit bars that make no sense. When someone arrives on the site, this is probably the first song they will play, and there are almost no changes for 20 seconds."_

**Priority: ahead of plan 21 Phase 2.** Codex is mid plan 22 (weather lab) with uncommitted changes in `scene.ts` and `runtime.ts`: finish and commit the current plan 22 part first, then do this.

## What's on screen now (from code)

- **The circle** is the D-086 orbit playhead: `.orbit` in `src/components/player/player.css` (track, fill, glowing dot), drawn round the moon as the progress bar.
- **The bars** are `.orbit-hit` ticks: section hits marked across the ring. To a visitor they're unexplained scratches.
- **The faint ellipses** are the shader rings (`uLook.y`, ring variant, `?rings=`), still at mismatched tilts.
- **Outhere** (1:44, 120 bpm) has authored sections at 0, 8, 16, 40, 64, 80 and 96 s. The third section, "whistles", runs **24 s with nothing new**. Plan 18 also gave Outhere the role "overture: hold back" (plateau, no peak, cap 3). That was the wrong call for the song most visitors hear first.
- Below rung 3 the ladder damps glints, light and chroma, so the quiet opening of almost every song is also the least responsive part.

## Part A — Take the rings away

1. Remove the orbit playhead from focus mode: ring, fill, dot and `.orbit-hit` ticks. Delete the drawing; keep any time/progress state the runtime still needs.
2. Progress and seeking without decoration on the planet:
   - a hairline progress bar at the bottom edge of the frame (1 px, ~25% white, wider and brighter on hover/tap), and
   - the existing straight scrubber (`.progress-hud`, currently keyboard-only) shown on hover/tap near the bottom, hidden again after 2.5 s idle.
   Keep keyboard and screen-reader seeking exactly as now. Section marks may appear as tiny ticks on the hairline only while it's hovered.
3. Shader rings off by default. Keep `?rings=a|b|c` for comparison only.
4. Record the D-086 change in DECISIONS (superseded in part by Brian's call).

## Part B — Never still for long (every track)

Make "bland" measurable, then fix it with cheap continuous movement that works even at rung 1.

1. **Stillness probe**, `npm run probe:stillness -- <track> [--seconds 60]`: headless, clock-driven render; every 0.5 s compute the mean absolute luminance difference against the frame 2 s earlier (desktop framing, D-107 exposure). Flag any window longer than **8 s in the first 60 s** (12 s after that) below a threshold Codex calibrates on today's Outhere 16–40 s, where Brian says nothing happens. Output a strip chart PNG per track plus `summary.json`.
2. **A floor of life at low rungs** (no new passes, existing channels):
   - **Terminator sweep**: the key light direction drifts slowly over each section (≈10–20° per section, seeded, eased), so the day/night line travels across the face. Cheap and very visible on a lit planet.
   - **Slow rotation**: the surface turns perceptibly over ~60 s even at rest (check `uSpin`; tune, don't add).
   - **Beat response floor**: drum/kick onsets give a visible glint or limb breath from the first bar, at every rung (rung only scales it, never zeroes it). Within the photosensitivity limit (no large-area luminance change >10% faster than 3 Hz).
   - **Weather clock**: if plan 19 isn't in yet, the minimum here is that the cloud/shadow field always drifts.
3. **Inferred minors in long sections**: any section longer than 12 s without a minor gets synthetic minors where the score shows a change (band balance shift or onset density change over a 4 s window), at most one per 8 s, committed on a bar line, through the existing minor path (palette-role rotation). Stored like other minors, `source: inferred`; authored minors always win.
4. Acceptance for Part B: run the probe over the first 60 s of 12 tracks (the 9 Vũ tracks plus 3 ambient ones). After the change, no flagged window in the first 60 s on any of them, and ambient tracks stay within codex-14's quiet-light ceiling.

## Part C — Outhere as the hook (behind `?opener=1` until Brian approves)

Outhere's authored cards are marked looks-right, so don't overwrite them. Build the opener as an alternative card set and A/B it.

Proposed shape, 104 s, anchored to its locators:

| Locator | Time | Opener proposal |
|---|---|---|
| Out there | 0 | Planet in near-eclipse: dark disc, glowing limb, slow veil of far dust. Something moves within the first 2 s. |
| growing | 8 | Light rises; the terminator sweeps onto the face; first beat glints. |
| whistles | 16 | High band drives fine iridescent glints and night-side lights. An inferred minor at about 28 s (or the first strong score change) brings the first face change, glowing veins at low strength. |
| sun beauty | 40 | Full warm light (its authored palette), camera eases closer. |
| bass | 64 | **The peak**: rung 5, signature fires, the strongest face available. |
| voicebutsame | 80 | Callback: the 64 s face returns one step wilder. |
| volumnedown | 96 | Ending move: if the weather lab's Exhale is kept, light pours from behind the darkening planet. Otherwise a slow dim to the limb glow. |

- Use only what exists or what Brian has kept from the lab (faces, weather, Exhale). Anything not yet approved falls back to existing effects, and the report says which.
- Album file: propose Outhere's role change from "overture: hold back" to "opener: hook". Peak `soft` at `bass` (rung 4, signature at reduced strength) keeps the album rule of three full peaks. Write it as a PROPOSED override with a reason; don't apply it without Brian.

## Part D — Which song do visitors actually hear first?

Report which track the home page's Listen starts, and what the first track is on /music and in the Vũ album view. If it isn't Outhere, say so: the opener work should go to whichever track it is.

## Evidence

- Stillness strip charts before/after (Part B acceptance set).
- Outhere: 30 s clips of 0–30 s and 50–104 s, desktop and 390 px phone, current vs `?opener=1`.
- Stills of focus mode before/after Part A at 0, 20 and 60 s.
- GPU before/after for Part B (paired, interleaved): target ≤ +0.3 ms.
- `npm test` (MIX_PYTHON=/usr/local/bin/python3.11), `npm run check`, `npm run build`. Don't claim a command passed unless you ran it and saw it pass. Report in docs/archive/CODEX-FIRST-IMPRESSION.md with DECISIONS entries, PROPOSED first.

## Prompt

```
Read docs/codex-plans/claude-prompt-codex-24-first-impression.md (this plan is the spec), SPEC.md, DECISIONS.md (D-086 and
D-105 onward), docs/archive/CODEX-LOOK.md, docs/archive/CODEX-STORYBOARD.md, docs/archive/CODEX-FACES.md, src/components/player/player.css and the
player/HUD code that renders .orbit, src/components/stage/{runtime,scene,arc-ladder,storyboard,section-hits,
layers,params}.ts, scripts/build-storyboards.mjs, .local-tracks/authoring/outhere-dn2-relinked.json and
album-vu.json. First finish and commit the current plan 22 part you're on. Build on the working tree; don't
revert or reformat unrelated changes. Additive where possible; Part A deliberately removes the orbit ring.
Never overwrite looks-right cards: Part C is an alternative set behind ?opener=1. Record decisions as the next
D-1xx entries. Commit after each part that passes `npm test` and `npm run check`. Publish and deploy nothing.
Do Parts A, B, C, D in order, then the evidence and report. Stop after the report for Brian's review.
```

## Brian's part

1. Look at focus mode without the rings. Say if the hairline progress is enough.
2. Watch Outhere's first 30 s, current vs `?opener=1`, and pick.
3. Approve or change Outhere's role (hook, soft peak at bass).
