# Codex plan 51: Vũ is the only visual album (other tracks stay calm)

_Written by Claude, 2026-11-30. Run this **before** plan 50 (cleanup), because it deletes code that plan 50 would otherwise reorganise. Report: `CODEX-VU-ONLY.md`._

## Decision (Brian, 30 Nov)

The main focus is the Vũ "view album" storyboard. Every other track's visuals (the public shuffle of random surfaces, particle states and sky techniques per section) look random and keep causing bugs. For now:

- **Vũ** is the only track set with the full-screen visual experience.
- **Every other track** plays with the calm stage that the browse pages already use: centred globe, stars, slow dust, the existing gentle music response (modulation bus, rim colour). No section events, no shuffle, no full-screen visuals.
- A generative mode for other tracks comes back later, built from the Vũ worlds (plans 52 to 55), not from the old shuffle.

## A. Remove the public shuffle

- Delete the `data-public-visuals="shuffle"` path in `runtime.ts` (publicVisualCue, publicReroll, publicParticleRows, `stage:reroll-public`), the `haze` cue, and `publicVisualCue` / `PUBLIC_PARTICLE_STATES` in `surface-synth.ts` if nothing else uses them. Keep `surfaceRecipe` only if Vũ uses it.
- Delete the matching test lines in `tests/surface-synth*.test.*` and replace them with a test that a non-AV track never sets `uPrivateStage`, `uParticleState`, `uBackdrop` or `uAtmosphere.x` away from their calm defaults.
- Remove the `.play-hud-reroll` CSS.

## B. No full-screen visuals for non-AV tracks

- The dock's **Visuals** button and the `F` key only appear for tracks whose `experience === "audiovisual"`.
- The idle auto-entry (`bindVisualDiscovery`, 20 s) only runs for audiovisual tracks. Remove the `visuals-cue` glow for other tracks.
- `shouldEnterAV` stays as it is (Vũ enters the visuals when its album starts).
- If a non-AV track is playing while the visuals are open (e.g. an album that mixes both), leave the visuals and show the dock.

## C. Vũ entry points

- The Vũ release page gets one clear primary button, "Watch the album", which starts track 1 in the visuals with the album arc. It reuses the existing play-release path with `releaseHref`.
- On the /music grid, clicking Vũ does the same (it already does). Every other release opens its page as now.

## D. Checks

- Play three non-Vũ tracks from /music and from their release pages: no Visuals button, no auto-entry after 20 s idle, the background stays calm (contact sheet at 0, 30 and 60 s).
- Vũ: "Watch the album" opens Outhere in the visuals. Next goes to Kohnut Charm. Shuffle never changes the order.
- Tests pass on the Mac. Run `npm run check`.

## Report

The list of deleted files, functions and CSS, the size change of the runtime chunk, and the contact sheets.
