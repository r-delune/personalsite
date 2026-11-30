# Codex plan 56: Cloud Again in snow, and four late-section reveals

_Written by Claude, 2026-11-30, from Brian's notes. Needs plan 52 (particle core) and plan 53 (worlds). Report: `CODEX-SNOW-AND-REVEALS.md`._

## Brian's direction

- **Snow** is a new world, and it may be the theme for all of Cloud Again. When the song starts we see the globe alone in space, with a second, distant globe behind it. Then it starts snowing: the first flakes fall one at a time, then the rest follow, organic and realistic. Reference: https://p5js.org/examples/Classes-And-Objects-Snowflakes/ (each flake sways around its own axis as it falls, bigger flakes fall faster).
- In Cloud Again, the **second locator brings in a 4/4 drum that continues for most of the song, except in the breaks**. That is the clue for the visuals: a pulse.
- **Techniques to use in late sections**, either for the whole outside or the whole inside of the globe:
  - Slime mould: https://p5js.org/sketches/2213463/ (Patt Vira, a Physarum agent simulation)
  - Recursive tree: https://p5js.org/examples/Repetition-Recursive-Tree/
  - Mandelbrot: https://p5js.org/examples/Math-And-Physics-Mandelbrot/

## A. The Snow world

- **Sky:** black with sparse stars, plus a **second globe far behind** the main one. It is small (about 18 % of the main radius), dim, offset up and to the side, and its parallax is slower. It's the same face shader at low detail with a cold ramp. It never competes with the main globe.
- **Flakes** (particle core preset `snow`):
  - **Size** has a long tail: most are tiny, and a few large near ones are soft and slightly out of focus.
  - **Fall speed** scales with the square root of size. Each flake **sways** sideways on its own sine (amplitude and period from its seed, as in the p5 example), with slow rotation shown as a slight shimmer in brightness.
  - **Depth:** about 60 % of flakes are behind the globe and hidden by it, the rest in front. Near flakes have very light motion blur.
  - **Wind:** a slow curl-noise drift that is shared by nearby flakes, so they move in loose groups rather than independently.
  - **Settling** (optional, report it): flakes that touch the upper limb of the globe fade over 2 s, like snow landing.
- **Ramp:** blue-grey, white, and a faint warm highlight for the beauty section.
- **First snow:** the count follows a deliberate **onset curve**, not a fade. 1 flake, then another 1.5 s later, then a few, and the gaps shrink until the full fall. The first ten flakes start from visible positions near the top centre, so the viewer sees them begin. Authored as `snowOnset: [startTime, secondsToFull]` per track.

## B. Cloud Again map (122 bpm, sections from the current locators)

| Time | Locator | Picture |
|---|---|---|
| 0:00 to 0:31 | intro | The globe alone, the far globe behind it, stars. Snow begins with the onset curve at about 0:04 and reaches a light fall by 0:31. |
| 0:31 to 1:19 | drums enter, "I need a pulse" (build) | **The pulse starts.** It follows the 4/4 kick on the beat grid (see C). Snow density grows across the build. |
| 1:19 to 1:34 | cymbal comes in (drop) | Snow thickens with a wind gust. Hats make glints on flakes (a few per beat, never strobing). |
| 1:34 to 2:06 | vocals enter (break) | **The pulse stops.** Flakes slow to a float and the sky darkens slightly. |
| 2:06 to 2:37 | interlude, main pad leaves (shift) | **Snow hangs still in the air** (velocity eases to zero over 2 s, sway keeps a tiny drift). Time feels suspended. |
| 2:37 to 3:08 | beauty | Warm highlight on the ramp. **Frost reveal** (D2) grows across the globe's face. |
| 3:08 to 3:25 | break | No pulse. The frost holds and slowly fades. |
| 3:25 to 3:41 | cymbal back | The pulse returns and the snow falls again. |
| 3:41 to 4:04 | back into it | Full snow, wind, pulse. |
| 4:04 to 4:20 | peak | The signature moment: a **blizzard swirl** (curl strength ×3, density ×1.8 for 8 s), then calm. Optionally the **fractal reveal** (D4) inside the globe under the blizzard. |
| 4:20 to 4:43 | fadeout | Snow thins to single flakes, the last one falls alone, and the globe is alone again. |

**Album link:** in the current order Sometimes Rain++ comes **before** Cloud Again. Its rain clears over its last 15 s, so Cloud Again opens on the globe alone, and then the first flakes fall. If Brian later moves Cloud Again before Sometimes Rain++, the snow turns to sleet in its last 15 s instead. Pick the handover from the actual neighbour, not a fixed rule.

## C. The pulse (the 4/4 drum)

- Use the **beat grid** (bpm 122, phase from the drum layer or analysed onsets in `public/data/layers` or the score), not live audio detection, so pause, seek and the storyboard preview stay exact.
- Active from the "drums enter" locator to the end, **except in sections marked `break` or the pad-less `shift`**. Store this as a per-section `pulse: on|off` that is auto-filled from those words and can be overridden in the storyboard lab.
- **What a beat does:**
  - a soft radial breath in the flake field (flakes within 1.5 radii nudged outward a few pixels, easing back)
  - a rim brightness lift of 6 to 10 %
  - a tiny globe scale breath (≤1 %)
  - **nothing full-screen**: photosensitivity rule, no large-area flash.
- The kick on beat 1 of each bar is about 30 % stronger than beats 2 to 4.

## D. Late-section reveals (reusable on any Vũ track)

A **reveal** is a technique that grows into one section and then leaves. It takes **either the inside of the globe (its face) or the whole outside (the sky)**, never both at once, and appears at most once or twice per song, in later sections. Add a per-section `reveal` field (`none | veins-inside | veins-sky | frost-inside | branches-sky | fractal-inside | fractal-sky`) with a dropdown in the storyboard lab. Each reveal grows in over 8 to 12 s and leaves over 6 s.

1. **Veins (slime mould, Physarum).** A GPU agent simulation: agents in a float texture sense the trail ahead-left, ahead and ahead-right, turn toward the strongest, move and deposit. The trail map diffuses and decays each frame. Inside: on the face texture in sphere space, veins spread over the surface. Outside: a network spreading through the sky behind the globe. Kick (with the pulse) briefly raises the deposit. Colour from the world ramp, soft glow, no hard lines (blur the trail map). Kohnut Charm already has a "Veins grow" card, so try it there first (`veins-inside`). Roundy DN uses `veins-sky`.
2. **Frost and branches (recursive tree).** `branches-sky` is the same growth outward from the limb into the sky, like a tree of light (Eve's default). `frost-inside` is described here: Branching growth from a few seed points, drawn as grains along each branch so it reads as crystals, not vector lines. Branch angle from the music (mid band), depth 6 to 8. It grows outward from the limb across the face, like frost on glass. Cloud Again's beauty section.
3. **Fractal inside (Mandelbrot or Julia).** In the body shader, the face becomes a slow zoom into a Mandelbrot or Julia set, mapped onto the sphere. The colour comes from smooth iteration count through the world ramp, kept dark and low-contrast, with fine detail softened. The Julia constant drifts slowly with pads, and bass breathes the zoom. Iterations capped (desktop 96, phone 48). Peak sections only.
4. **Fractal sky.** The same, as the whole background behind the globe at very low brightness, as if the globe floats in front of an infinite structure. Use once in the album at most.

**Budget:** each reveal costs at most 2 ms on the M1, and the Physarum sim runs at half resolution. Report every cost.

The default spread across the album is in plan 53 F.

## E. Lab and checks

- In the storyboard: the `reveal` and `pulse` controls per section, snow onset settings for the track, and the far globe on/off.
- A contact sheet of Cloud Again, plus clips: 0:00 to 0:40 (first snow), 0:28 to 0:40 (pulse arrives), 2:00 to 2:20 (snow freezes), 2:37 to 3:00 (frost), 4:04 to 4:20 (blizzard).
- Tests: the pulse follows the beat grid, stays silent in break sections and survives a seek. The snow onset is deterministic for a given start time.
- Brian reviews in `/lab/storyboard?album=vu` and leaves notes with N. Read `.local-tracks/authoring/listening-notes-vu.json` before changing anything he has commented on.
