# Codex plan 57: improv storyboards for every other track

_Written by Claude, 2026-11-30. Runs after plans 53 and 56: it only reuses their worlds, reveals and signature moments. Report: `CODEX-IMPROV.md`._

## Brian's direction

Vũ keeps its own authored storyboards, which are the main work. But when someone plays any other track, the visuals should feel like a considered **improvisation** with the same vocabulary, not random. Plan 51 turned the old public shuffle off because it was random per section. This brings visuals back for other tracks, done properly.

## A. What an improv storyboard is

It is generated automatically for a non-Vũ track from data that already exists for every published track: sections from the automatic storyboards in `public/data/storyboards/<id>.json`, plus the 4 Hz score in `public/data/tracks/<id>.score.json`. It follows the same rules as Vũ, so it reads as designed:

- **One world for the whole track**, chosen from the analysis with the same mapping as plan 53's default (calm and sparse → Drift, high-band shimmer → Rain, busy and bright → Storm, low and slow → Ocean, punchy mid → Ember, cold and sparse with a long intro → Snow). The choice is seeded by the track id, so a track always gets the same world.
- **Sections change intensity inside the world** with the same mapping as Vũ's locator words: builds rise, breakdowns thin to stars, the loudest section is the peak.
- **At most one reveal**, at the peak or in the last third, picked from the reveals in plan 56 and never `fractal-sky` (that one belongs to Vũ's finale).
- **One signature moment** at the peak.
- **A pulse** (plan 56 C) only when the analysis finds a steady four-on-the-floor kick for at least 30 s. It stops in breakdowns.
- **An opening and an ending** as in plan 54 (build from black, wind down).

## B. Variety across a listening session

- The previous two tracks' worlds and reveals are remembered in session storage. If the analysis choice matches the previous track, take its second-best world. The same goes for reveals.
- On an album page, keep the plan 53 F rules (no neighbouring repeats) across that album's order.
- Never the same signature twice in a row.

## C. Where it shows

- The dock's Visuals button and the `F` key come back for non-AV tracks, opening the improv storyboard. There is no idle auto-entry for them: auto-entry stays Vũ only.
- Browse pages keep the calm stage. The improv only runs in the full-screen visuals.
- Vũ is unchanged and always uses its authored storyboard.

## D. Authoring hook

In the storyboard lab, any track can be opened read-only to preview its improv. There's a single **"Fix this world"** action that stores the chosen world (and reveal) for that track, so Brian can lock in improvs he likes without authoring a full storyboard. Store these in the catalogue edits, not in the Vũ files.

## E. Checks

- 10 random non-Vũ tracks, each with a contact sheet of opening, peak and ending. Report the world, reveal and pulse chosen and why (the analysis numbers).
- A 5-track session: no world or reveal repeats on neighbours.
- A seeded choice is stable across reloads.
- Budget: the same as Vũ.
