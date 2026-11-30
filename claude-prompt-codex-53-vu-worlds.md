# Codex plan 53: worlds as building blocks of the Vũ storyboard

_Written by Claude, 2026-11-30. Needs plan 52 (particle core). Report: `CODEX-VU-WORLDS.md`. Reference demo: `docs/demos/worlds.html`._

## Idea

A **world** is a small bundle that holds for a whole track: particle preset, colour ramp, face family (plan 55), sky layers and one signature moment. Sections change the **intensity** inside the world, so each song reads as one designed place. Today every section picks its own surface, particle state and sky technique, which reads as random.

Brian approved the look of five worlds in the demo, with notes: rain heavier behind the globe, play with density, size and per-particle colour, and drop the particle-storm burst for now.

## A. The worlds

| World | Sky | Particles (plan 52 preset) | Ramp (low, main, highlight) | Signature moment |
|---|---|---|---|---|
| Drift | Stars, sparse soft bokeh | halo: slow curl, limb swirl | violet, cool blue, warm peach | Grains lift off the upper limb, glow and rise (about 6 s) |
| Rain | Few stars | rain: streaks, **70 % behind the planet** (depth = random^1.9), wind gusts, sparse front drops | deep teal, mint, pale blue | Downpour: density ×2, faster, wind gust, then clears over 4 s |
| Storm | Stars, lightning far behind the globe | swarm: fast turbulent stream with a drift to one side, streaks stretched by speed | violet grey, pale lilac, warm white | Lightning builds and the stream speeds up. **No burst.** |
| Ocean | No stars | a swell field of grains below the globe, in perspective rows with jitter (no visible grid) | navy, blue, cyan | The swell rises around the planet, then falls |
| Ember | Warm dark | embers: buoyant sparks, life fades to grey ash | deep red, orange, gold | Sparks burst outward from the limb on the drop, then ash drifts down |

- Bokeh is a few large soft shapes, never a veil. No permanent mist, aurora, nebula or cloud wash in any world (Brian, 30 Nov).
- All five keep the globe centred (the current framing rule).

## B. Rain in detail (Brian's main note)

- Two depth layers. About 70 % of drops fall **behind** the planet and are hidden by the disc, and the rest pass in front. The far layer is thinner and dimmer per drop, but it is the mass of the rain.
- Drops hitting the top of the far side disappear behind the limb. Near drops never splash on the face.
- Energy raises the active drop count (0.3 → 1.0 of the world's density). Wind gusts every 8 to 15 s (slant changes smoothly).
- Rain may also sit under the other worlds as a layer (Cloud Again → Sometimes Rain++ is the album's rain arc).

## C. Storyboard integration (Vũ only)

- Each Vũ track gets `world` in its storyboard (a validated field). The storyboard lab gets a world picker per track, plus an optional second world for a track that changes once (e.g. Cloud Again: Drift → Rain at a chosen section). There is no other mid-track world change.
- **Defaults** when no world is set come from the track's analysis (calm and sparse → Drift, high-band shimmer → Rain, busy and bright → Storm, low and slow → Ocean, punchy mid → Ember). Brian sets the real choices himself in the lab.
- Locator words drive intensity inside the world:
  - **build:** density and flow rise across the section
  - **drop / peak:** the signature moment (once per track, at the first peak, or the loudest section when there is no peak)
  - **break:** grains thin out toward stars only, and the ramp darkens
  - **beauty:** the ramp warms and the size grows slightly
  - **fadeout:** everything slows and thins
  - **~:** a small accent only (a kick impulse ×2)
- The per-section tuning from plan 52 D overrides the world's defaults.
- The existing album arc still scales overall intensity across the 9 tracks.

## D. Retire what the worlds replace (Vũ)

Remove the per-section random surface recipes, sky techniques 1 to 6, theme washes, the `uOrganic` background field and the history feedback for Vũ, once each track has a world. Check each one with a clip before deleting it.

## E. Lab and checks

- `/lab/storyboard`: world picker, "play signature" button, a section scrubber, and a contact sheet per track (6 frames: opening, each locator, signature, ending).
- An album contact sheet with one row per track.
- Tests: worlds validate, a missing world falls back to the analysis default, and the signature fires once per track and never during a seek.
- Budget as in plan 52.
