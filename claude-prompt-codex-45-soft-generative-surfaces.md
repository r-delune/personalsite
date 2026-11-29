# Codex plan 45: soft, generative surfaces (noise, glow, blur, moshing) and a public visual shuffle

_Written by Claude, 2026-11-29, for Brian. Run after plan 44._

Brian, looking at the `digital` face (a crisp white lat/long grid with lit tiles over the planet): "I really like that there is some variety on the globe and it is really cool to see something different. But the aesthetic of the clear lines is a bit weird and goes against what we're trying to do. Think of noise, glow, ambience, blur, organic textures, moshing, digital noise, things that are a little less defined but provide a fuzzy, warm feeling. We should have a wide range of these. Perhaps they could even be generative." And: "I'm open to someone randomly clicking tunes and then having the option to see a visualizer with a random player, maybe an assortment of the techniques we've done so far."

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, commit per part, no deploy, no push, next D-0xx entries. Photosensitivity rules as before. Frame budget: surfaces and post layers together under 3 ms on Brian's MacBook Pro, under 5 ms on the phone profile. Vũ-only unless stated (Part D is the exception, behind a flag).

## Part A: a softness rule for everything on screen

A1. No hard edges: every procedural line, grid, tile, contour or cell boundary in the stage shaders has a minimum edge width of about 3 px at 1080p (wider at the planet's limb), or is replaced. Audit `src/components/stage/faces.ts` (`contours`, `cells`, `x-ray`, `digital`, `bands`, `veins`) and the weather lines, and list each with before/after stills.
A2. Retire or rebuild the crisp faces: `digital` (grid and tiles), `x-ray` and `contours` become soft versions under Part B or are removed from the Vũ pools. Keep their ids working in saved overrides by mapping them to their soft successors.

## Part B: a generative surface synth

B1. Replace one-off faces with a small synth that mixes soft layers, each with a few parameters, chosen per section from a seed (track id + section index, so a track looks the same every time it plays; Brian can re-roll a section's seed in the storyboard and the seed is saved on the card):
- **Domain-warped noise** (fbm warped by fbm): nebula, smoke, marble, cloud.
- **Moshing / feedback**: the previous frame (low-res buffer) displaced by a flow field and blended back, giving datamosh smears and trails; strength follows `bass` and energy (plan 44 bus).
- **Digital noise, softened**: blocky compression artefacts, dithering and pixel-sort streaks, rendered low-res then blurred and glowed, so they read as warm fuzz, not as UI.
- **Glow and bloom**: soft emission from bright areas, light bleeding past the limb.
- **Blur and soft focus**: depth-of-field on the surface and particles, focus breathing.
- **Organic patterns**: reaction-diffusion or cellular growth blurred into soft blotches; ink spreading in water; heat haze shimmer.
- **Chromatic bleed**: very slight colour fringing at the edges of bright areas, never a sharp RGB split.
- **Grain and film**: constant base (plan 43 A5).
B2. Each section gets one main layer and up to two support layers, with colours from the track's world (plan 40 H) and the BEAUTY / PEAK / THEME palettes on top. Same variety rules as plan 43 (no main layer above 40 % of a track, no repeats in adjacent sections).
B3. The synth also drives the full-frame layers (fog, nebula, wall of noise from plan 44 D), so the planet and the space around it share one texture language.
B4. Lab page `/lab/surfaces` (dev only): every layer with sliders, a seed box, a "random" button and a "save as preset" button that writes to `inputs/surface-presets.json`. Brian can make presets there and pin them to sections.

## Part C: check it

C1. Contact sheet: 24 random seeds of the synth on two tracks (Kohnut Charm, Eve), plus the old `digital` face beside its soft successor.
C2. Frame times per layer, desktop and phone.

## Part D: a visual shuffle for the rest of the catalogue (behind a flag)

D1. Today every published non-Vũ track already plays with the general visuals (planet, particles, weather from its analysed sections). Add an option, `publicVisuals: 'classic' | 'shuffle'` in `inputs/catalogue-edits.json`, default `'classic'`.
D2. In `'shuffle'`, a track's visuals are assembled from a curated public subset: the surface synth (Part B), the particle states from plan 43 that are not Vũ signatures (`halo`, `still`, `smoke`, `swarm`, `burst`, `rain` at modest amounts) and the plan 44 modulation bus. Seeded by the track id, with an optional "new visuals" button in focus mode that re-rolls the seed for that listen.
D3. Vũ signatures stay Vũ-only: progressions, devices, themes, the void, rising particles, embers, beyond-the-globe scenes, the wall of noise. Vũ should still feel like the special one.
D4. Must pass the coming-soon check (`scripts/check-coming-soon.mjs`) and the private-renderer check: no Vũ story data, audio URLs or private renderer in the public bundle. If the synth needs shader code shared with Vũ, split the public part into its own module.
D5. Leave the flag on `'classic'`; Brian switches it after review.

## Report

Write `CODEX-SOFT-SURFACES.md`: before/after stills, the layer list with parameters, contact sheets, frame times, the public subset, decisions.
