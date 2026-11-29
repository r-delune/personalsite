# Codex plan 44: the music inside every section, a bigger particle repertoire, and beyond the globe

_Written by Claude, 2026-11-29, for Brian. Run after plan 43 (particle states and rain). Rain comes first: Brian wants the rain perfected before this. Plan 42 (themes, navigation) can run before or after this one._

Brian: "A major problem we're having is that each section doesn't have much modulation related to the rhythm while sections are playing. … The surface of the earth looks great, but still seems separate from the music. … I would lean on particles more than anything because they have a specific ambient moody effect, and we can use them in a lot of different ways. Textures is another one. Perhaps in the later stages, the globe isn't even necessarily important. We can move to other things. One thing I really like is the rising particles at different times. That's a very emotive technique. … Perfect the rain first, then try dramatic noise kinds of things. What I'm going for is a very atmospheric, deep, spacey, explorative aesthetic: organic, not sharp-edged."

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree, commit per part. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes; per-beat modulation is small in area or small in amplitude. Frame budget: the whole stage under 6 ms per frame on Brian's MacBook Pro and under 10 ms on the phone profile. **Everything here is Vũ only** (gated on the private Vũ story) unless Brian approves it for other albums: the public site keeps its current look. Run `npm test`, `npm run check`, `npm run build` at the end.

## Part A: a modulation bus from the analysis we already have

A1. Every render is already analysed (score at 4 Hz: energy and sections; layers at 10 Hz where present: beat grid, drums, bass, pads, lead). Check coverage for all nine Vũ renders and fill gaps. If useful, add onsets for kick and hats and a brightness (spectral centroid) curve to the analysis, at 20 to 50 Hz, stored privately with the Vũ story or a sidecar fetched with it. Precomputed beats the live analyser: it works on phones, ignores volume, and can be shifted by the measured output latency (plan 43 E4).
A2. A per-frame bus with smooth envelopes (attack 20 to 60 ms, release 250 to 900 ms): `kick`, `bass`, `hats`, `pads`, `lead`, `bright`, `energy`, `beatPhase`, `barPhase`. Brian does not need to mark which sections are playing what. The bus finds it. His locator descriptions ("pulse", "still", "wall of noise") act as hints (plan 43 Part B) that raise or lower modulation depth.
A3. **Depth per section**: modulation depth comes from the section's role and energy: breaks and BEAUTY low and slow (pads and lead lead), builds rising, drops and PEAK high (kick and bass lead), FADEOUT falling. Within a section the depth follows the energy curve, so a section grows as it plays.
A4. Debug overlay in the storyboard (dev only): small live meters for the bus and the current depth.

## Part B: the planet breathes with the music

B1. Surface: cloud drift and density breathe with `pads`; a very small height/normal swell with `bass` (the terrain flexes, it never jumps); the terminator and rim light lift slightly on `kick`; night-side city lights and water glints shimmer with `hats`; colour temperature leans warmer with `bright`.
B2. Atmosphere: the rim glow thickens with `energy` and pulses gently with `kick` in drops.
B3. Keep it subtle at rest: a viewer should feel the planet is alive with the track, not see it twitch. Side-by-side clips (modulation off vs on) for Kohnut Charm's drop and a break.

## Part C: the particle repertoire (particles first)

Build on plan 43's states. New behaviours, all driven by the bus:
- C1. **Rising particles**, Brian's favourite: a slow column or veil of particles lifting from below the planet or from its limb, at chosen moments only (BEAUTY, a melodic entry found by `lead`, the last sections of a track, THEME moments). Two or three variations (gentle drift, rising sheet, sparks). Rare, so they stay emotive: at most twice per track.
- C2. **Breath**: the whole field inhales (draws in, dims) through a build and exhales (expands, brightens) on the drop.
- C3. **Flow fields**: particles follow a slowly evolving curl-noise field; `bass` bends it, `hats` add fine jitter to the smallest particles only.
- C4. **Long exposure**: trails on a share of particles (history-buffer fade, not per-particle geometry) for dreamy sections.
- C5. **Sediment / ash**: slow falling, tumbling soft particles (not rain), for fadeouts and aftermath tracks (Atlya).
- C6. **Constellations of light**: particles lighting the fog around them (particle-lit haze), and depth of field (far particles as soft bokeh).
- C7. **Shapes, suggested**: particles briefly forming a ring, a spiral or a nebula cloud, never a crisp figure.
- C8. Kick → small radial push and size swell; bass → orbit speed; pads → density; lead → brightness of the nearest particles.

## Part D: texture and dramatic noise (after the rain is right)

D1. Domain-warped noise nebulae behind everything: slow, deep, dark, two colours from the track's world, drifting with `pads`.
D2. **Wall of noise**: a full-frame turbulent noise field that swells with the music, particles caught and tossed in it, grain up, edges soft. For Sa Pa's "its a wall of noise", AiMB's darker sections and similar. Builds over seconds, never flashes.
D3. Grain, dust, film texture and soft vignette as a constant base layer whose amount follows `energy` (plan 43 A5).

## Part E: beyond the globe

E1. In the later tracks (album escalation, tracks 6 to 9) whole sections may leave the globe. Scenes, all particle and texture led:
- **Deep field**: no planet, a slow drift through a nebula and dust, stars parallaxing.
- **Inside the cloud**: flying through fog layers with rain streaks passing, lightning glowing inside the fog.
- **Horizon**: a dark curved horizon at the bottom of the frame, aurora or rising particles above it.
- **The planet far away**: the globe as a small distant light while particles fill the frame.
E2. Transitions in and out of these scenes take 4 to 8 s through fog or noise, never a cut. The globe returns for the album's ending.
E3. At most one globe-less scene per track before track 6; Sa Pa may spend most of its finale away from the globe.

## Part F: check it

F1. Clips (10 s each) for: a drop with modulation off vs on; rising particles; breath across a build into a drop; wall of noise; each globe-less scene. Save to `.cache/plan44/`.
F2. A per-track table: which sections use which particle behaviours, modulation depth, and where the globe leaves.
F3. Frame times per behaviour, desktop and phone.

## Report

Write `CODEX-MUSIC-IN-THE-PICTURE.md`.
