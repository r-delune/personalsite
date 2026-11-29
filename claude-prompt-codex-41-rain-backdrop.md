# Codex plan 41: real rain (a full-screen rain backdrop that grows into a storm)

_Written by Claude, 2026-11-29, for Brian. Rain is a requirement for Vũ ("Vũ" means rain) and it is the weakest part today. Brian: "In Cloud Again, when the rain arrives, I'd expect raindrops falling from the top of the screen downwards, realistically, growing further and further into a storm. A backdrop to the other stuff that's going on." Run right after plan 38, before plans 39 and 40: plan 39's `downpour` and `snowfall` and plan 40's colour worlds build on this layer._

## What's there now (checked 29 Nov)

- Rain is particle rain (plans 31/32): a stable share of the existing dust particles falling in 3D around the planet, with a small foreground share on desktop only. Because it borrows from the dust, it can't get dense, it lives around the planet rather than across the screen, and it never reads as a storm.
- Cloud Again's continuous rain is still behind `?rain=particles` while under review.
- Plan 35 caps Cloud Again at stage 4 (first rain at 0.4) and treats storm rain as heavy particle rain plus the vortex face. Plan 36 adds an album wetness floor (`albumRainFloor` in `album-weather.ts`).

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree, commit per part. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes. Frame budget: the whole rain layer at storm strength under 1 ms per frame on Brian's MacBook Pro (desktop framing) and under 1.5 ms on the mid-range phone profile, with lower layers on phones. Report frame times at amounts 0.2, 0.6 and 1.0. No per-frame allocations.

## Part A: the rain layer

A1. A full-screen rain layer drawn as one screen-space pass (procedural streaks from a hashed column grid, no particles, no textures to download), composited with the scene. It falls from the top of the screen to the bottom, across the whole frame, independent of the planet's position.
A2. Three depth layers in that one pass:
- **Far:** fine, faint, dense, short streaks, slightly blurred, behind the planet (the planet occludes it, use the planet's screen-space disc and soft limb).
- **Mid:** medium streaks, behind the planet, the main body of the rain.
- **Near:** few, large, long, soft-focus streaks in front of the planet, sparse even in a storm (they sell depth, they must never hide the planet).
A3. Realism:
- Streak length from fall speed; a range of drop sizes and speeds per layer; slight random sway.
- Wind slant from the section's wind value (0 to about 20°), with slow gusts; layers slant slightly differently (parallax).
- Drops are lit by the scene: brighter and tinted where they pass in front of the lit limb, backlight or glow, nearly invisible against dark space, and take the accent colour of the track's world faintly (plan 40 Part H when present). Eve's rain should look like rain in neon light.
- Density, speed and slant change smoothly; never step on a locator.
A4. Amount 0 to 1 maps to: 0 nothing; 0.1 to 0.2 a few scattered large drops (the first drops); 0.3 to 0.5 steady rain; 0.6 to 0.8 heavy rain, mid layer dense, more near drops; 0.9 to 1 storm: dense, fast, strong wind slant, gusts sweeping through, a faint mist veil (existing mist) thickening behind.
A5. Music: rain density follows the mix energy within ±15% around the section's amount, gusts on `BUILD` sections, a short heavier burst on drops (ramped over 0.5 s, never a flash). Beats never flash the rain.
A6. Storm lightning (optional, storm only, amount ≥ 0.9): a soft, distant glow behind the clouds or the planet's limb, small area, at most one every 8 s, rising and falling over at least 0.4 s, luminance change within the photosensitivity rule. Off under reduced motion. Off by default; on for Sometimes Rain++'s peak if it passes the photosensitivity check.
A7. Reduced motion: slow, sparse rain (a third of the speed, a quarter of the density), no gusts, no lightning.
A8. Keep the particle rain from plans 31/32 for rain close to the planet (drops wrapping around it, the storm vortex). The new layer is the backdrop; the two together make the storm.

## Part B: how rain arrives and grows

B1. Rain amount is a continuous curve across the track, not a value per section. Sections set targets; the layer eases towards them over several seconds (arrival over about 8 to 12 s, growth over a section, departure over about 12 s, matching plan 31's drain).
B2. Arrival: the first drops are a handful of large, slow drops spread across the screen for a few seconds, then the far and mid layers fill in. Never a sudden full sheet.
B3. Locator words: a lowercase "rain" in a locator's label (e.g. Sa Pa's "rain comes in, first sign of vupad") marks where rain arrives if the progression hasn't started it already. Capital marker words still win.
B4. Album wetness (plan 36) is the floor; the progression's rain stages and plan 39's devices set the rest.

## Part C: rain across Vũ

Replace plan 35/36's rain amounts for these tracks with the following, as targets on the continuous curve:

| Track | Rain |
|---|---|
| Outhere, Kohnut Charm | none (dry start; Kohnut Charm may end with haze only) |
| Cloud Again | no rain for the opening sections while the clouds gather; first drops at its stage-4 section (or the first locator containing "rain"); then grows continuously to heavy rain (about 0.7) by the end of the track. Remove the stage-4 rain cap (0.4) from plan 35's Cloud Again settings for the backdrop; the particle rain can stay at its current amount |
| Sometimes Rain++ | starts at Cloud Again's ending amount (plan 36 handover), rain the whole way through, storm (1.0) at its PEAK, a `BREAK` thins it to a drizzle, then the storm returns |
| Roundy | light leftover rain early (0.2 to 0.3), clearing |
| Eve | steady night rain (0.4), lit by the neon colours |
| Atlya | drizzle at the start clearing to dry (aftermath) |
| AiMB | dry (heat) |
| Sa Pa | dry until the rain locator, then grows into the final storm at its PEAK (plan 40's finale), easing to a light drizzle in the exhale |

Plan 40's album escalation still applies: the storm in Sometimes Rain++ is heavy, but Sa Pa's final storm is denser and combined with the finale devices.

## Part D: links to plans 39 and 40

D1. If plan 39 is not yet in: build its `downpour` device as this layer at 0.9 to 1 with extra near drops, and `snowfall` as this layer in a snow mode (slow, large, soft flakes, sideways drift, no streaks). If plan 39 is already in, migrate both devices onto this layer and remove duplicate code.
D2. Plan 40 Part H colour worlds tint the drops through the accent colour when present; until then use the current palette's light colour.

## Part E: turn it on

E1. Remove the `?rain=particles` review flag: the new backdrop plus the existing particle rain are the default for Vũ. Keep a lab flag to compare old and new for one more review.
E2. The Weather workbench (Tools) gets controls for the backdrop: amount, wind, drop size, near-layer share, mode (rain or snow), lightning on or off.

## Part F: tests and report

F1. Tests: amount curve is continuous and eases (no steps on locators); arrival starts with a few large drops; planet occludes the far and mid layers and never the near layer more than a set share of the disc; wind slant and gusts bounded; music modulation within ±15%; no beat flashes; lightning rate and luminance within the photosensitivity rule; reduced motion; lowercase "rain" locator hint; Cloud Again grows to about 0.7 by its end and hands over to Sometimes Rain++; frame budget at 0.2, 0.6 and 1.0; private data stays out of `dist/`.
F2. `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, the plan 33 browser timing check, contact sheets for Cloud Again, Sometimes Rain++, Eve and Sa Pa.
F3. Report in `CODEX-RAIN-BACKDROP.md`: 10 s clips (desktop) of Cloud Again's first drops, Cloud Again's last minute, Sometimes Rain++'s peak storm and Eve's night rain in `artifacts/rain/`, plus one phone-profile clip; the rain curve for each track as a small chart; frame times; anything that fell back. No deploy, no push.
