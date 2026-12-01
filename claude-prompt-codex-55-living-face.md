# Codex plan 55: a face that lives

_Written by Claude, 2026-11-30. Runs after plan 53 (worlds). Report: `CODEX-LIVING-FACE.md`. Reference demo: `docs/demos/worlds.html` (the face code is in `drawFace()`)._

## What Brian saw

"The globe looks static without texture. Its face is not moving much at all." He wants fuzzy, warm, organic, generative textures, never crisp lines or grids. `cf861a8` made the synth pattern turn with the sphere and removed the contour lines. This plan replaces the face with per-world families built for movement.

## Amendment, 1 Dec (Brian): add, don't replace

The five families are **added** to the plan 58 catalogue as face techniques. The existing faces stay and stay selectable. A world suggests its family as the default only after Brian has chosen it in the storyboard. Until then each track keeps its current face. Run this plan after plan 58.

## A. One face shader, five families

In `BODY_FRAGMENT`, for Vũ tracks with a world, the face is:

- **Sphere-space noise:** fbm sampled at the rotated surface normal, so it turns with the planet.
- **Differential rotation:** longitude offset = spin × (1 + diff × sin(3 × latitude)), so bands drift at different speeds (strongest in Storm).
- **Domain warp:** a slow second noise field offsets the first (warp amount per family).
- **Moving terminator:** the light direction drifts slowly across a track, so day and night move over the face. The night side stays truly dark (about 6 % brightness).

| Family | World | Character |
|---|---|---|
| Soft cloud | Drift | Smooth fbm, warm and cool patches |
| Wet | Rain | Darker, small specular glints on the lit side |
| Bands | Storm | Stretched latitude, strong differential, churning |
| Deep glass | Ocean | Low frequency, a soft highlight, nearly no texture |
| Cracks | Ember | Ridged noise glowing through the dark side, brighter on bass |

## B. Music

- Bass breathes the contrast between bands (±15 %), never the brightness of the whole face.
- Section changes shift the palette along the world's ramp over 3 s.
- The signature moment can transform the face once: Drift clouds part, Rain darkens and gleams, Storm bands speed up, Ember cracks flare. It returns over 6 s.

## C. Rules

- No contour lines, grids or crisp edges. Fuzzy and organic only.
- The face colours come from the world ramp, so face and particles always match.
- Keep the existing grain shell on the limb (it is the planet's edge).

## D. Budget and checks

- The face costs at most 1.5 ms on the M1 at full resolution. Report it.
- Clips: each family for 20 s, and a contact sheet of the terminator at 0, 30, 60 and 90 s.
