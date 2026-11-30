# Plan 53 report: Vũ worlds (done by Claude, 30 Nov 2026)

## What's in
- **Six worlds** (`src/components/stage/worlds.ts`): Drift, Rain, Storm, Ocean, Ember, Snow. Each sets particle presets for ordinary, quiet and peak sections, base tuning, and a three-tone ramp. The ramp's main and highlight tones are tinted by each section's own palette, so colour changes at locators stay.
- **New particle presets** in the GPU core: `snow` (slow fall from the top, per-flake sway, 60 % behind the planet) and `ocean` (a swell field pulled into a band below the globe, with a waving, thinning horizon). New forces `sway` and `swell`.
- **Intensity inside the world** from each section's role: break (density ×0.45, slower), build (×1.15), peak (×1.35, faster, slightly larger), fadeout (×0.5). Per-section tuning saved in the storyboard always wins.
- **Signature moment:** once per track, for 8 s at the first peak, unless Brian tuned that section himself. There's a per-world boost (downpour, blizzard, swell, spark burst, faster storm).
- **Default spread** (plan 53 F), applied whenever a track has no choice: Outhere Drift, Kohnut Charm Ember + veins inside, Sometimes Rain++ Rain, Cloud Again Snow + frost inside, Roundy DN Ocean + veins sky, Eve Drift + branches sky, Atlya Storm + fractal inside, AiMB Ember, Sa Pa Rain + fractal sky.
- **Storyboard:** World and Late reveal pickers per track (top of the right panel), and an album row of world chips under the section strip, with variety warnings: neighbours sharing a world or reveal, a reveal used more than twice, a second fractal sky. Choosing the default clears the override. The stage switches live.
- **Storage:** `.local-tracks/authoring/worlds-vu.json` (only Brian's overrides), served through `/__local-tracks/worlds`. The private story carries `worldKind` and `reveal` (the existing `world` field is Codex's colour pair and is untouched).

## Not yet
- Reveals are chosen and stored, but not drawn yet: that's plan 56 D.
- Plan 53 D (retire the old per-section surface recipes, sky techniques and theme washes for Vũ) is not done. Do it after Brian has watched the worlds, with a clip per removal.
- The Snow opening (first flakes one by one), the far globe and the pulse are plan 56.

## Checks
- Storyboard: Cloud Again shows `snow` on the stage and falls. Roundy DN shows `ocean`, a band forming below the globe. Switching Cloud Again to Rain warned about Sometimes Rain++ and switched the stage live, and switching back cleared the file.
- Tests: `tests/worlds.test.ts` (spread, presets, ramps, variety check, store), all passing. Full suite: no new failures.
