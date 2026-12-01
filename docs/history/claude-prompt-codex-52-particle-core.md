# Codex plan 52: particle core (GPU simulation, density, size, per-particle colour)

_Written by Claude, 2026-11-30. Runs after plans 51 and 50. Report: `CODEX-PARTICLE-CORE.md`. Reference demo: `docs/demos/worlds.html` (open it in a browser and use its sliders)._

## Why

Brian: "Particles should move more. There is so much we can do with them and noise." Today the free grains are **stateless**: each frame the vertex shader computes a position from a seed, a clock and a state target. Grains can't have momentum, can't flow, can't trail, and every new effect is another formula on top of the last. That's why movement looks placed rather than alive, and why the debris rings looked fake.

The demo shows the target feel in plain canvas: a curl-noise current, grains passing behind and in front of the planet, a slow swirl at the limb, subtle colour gradients across the field, and sliders for density, size and colour spread. This plan builds that properly on the GPU, as the base every Vũ world (plan 53) uses.

## A. Simulation

- New module `src/components/stage/particles/` with a GPGPU ping-pong: position and velocity in float render targets (RGBA16F, or RGBA32F where needed for precision). Desktop 256×256 (65 536 grains), phone 128×128 (16 384), each tier picked by the existing quality ladder. If float render targets are not supported, keep the current stateless path.
- Per grain (packed in the textures plus a static attribute texture): position (x, y in sky space), depth 0..1, velocity, age/life, seed.
- An update pass each frame (one full-screen quad):
  - **Curl noise** (3D, time as the third axis). Scale and speed are uniforms.
  - **Planet swirl:** a tangential force only, strongest at the limb, falling off with distance. **No radial push.** In the demo a push piled the grains into a ring. Far grains (depth < 0.62) pass behind the planet and are hidden by it, near grains pass in front.
  - **Music:** a kick gives a short radial impulse, bass and pads scale the flow, hats add fine jitter. Read from the existing modulation bus and analysis frames, never from wall-clock time, so pause and seek stay exact.
  - **Preset forces:** gravity or buoyancy, a wind vector, spawn regions (whole sky, top edge, bottom edge, limb), and life/respawn rules.
  - **Damping** so velocity eases toward the field (the demo uses `v += (target - v) * min(1, dt * 2.5)`).
- Determinism: seek reconstructs by fast-forwarding at most 2 s from a re-seeded state, so a seek never shows a jump or an empty sky.

## B. Drawing

- The points pass reads position from the simulation texture in the vertex shader. Two draws: **behind** the body (depth < 0.62, with occlusion inside the disc) and **in front** of it.
- **Density:** the active count (draw range) = base × density, from 0.2 to 2.5. Changing it fades grains in and out over 1 s, never popping.
- **Size:** a size multiplier × (0.6 + 1.5 × depth). Alpha also scales with depth.
- **Per-particle colour (Brian: "moody, subtle gradient effects by changing the colour of each particle"):**
  - Each world or section supplies a **three-tone ramp** as a 256×1 texture: low tone, main tone, highlight.
  - A grain's position on the ramp is `t = 0.42 + spread × ((seed − .5) + 0.7 × (screenY − .5) + 0.35 × (depth − .5)) + lifeShift`, clamped. Neighbouring grains get similar values, so the field reads as soft gradients.
  - This costs one texture lookup per vertex. Section changes crossfade between two ramps over 2 to 4 s.
- Keep the inscription (title) grains on their current path: they are not simulated.

## C. Presets from the existing particle states

Map `PARTICLE_STATES` (`halo, rain, still, smoke, void, swarm, burst, embers`) onto force presets, so the current Vũ storyboards keep working:

| State | Preset |
|---|---|
| halo | drift: slow curl, gentle limb swirl |
| rain | streaks: fast fall, wind, 70 % of drops behind the planet (see plan 53) |
| still | very low flow, twinkle only |
| smoke | slow, large soft grains, wide curl |
| void | few grains, dark ramp |
| swarm | turbulent curl, faster |
| burst | **disabled for now** (Brian disliked the burst in the demo). Map it to swarm. |
| embers | buoyant sparks, life fades to ash |

State changes blend the preset parameters over 2 to 4 s. Grains are never repositioned on a change.

## D. Tuning in the storyboard lab

- Add sliders per section in `/lab/storyboard`: **density, size, colour spread, flow speed, curl scale**, plus a ramp picker. Use the demo's ranges: density 0.2–2.5, size 0.4–3, spread 0–1.
- Save them in the storyboard particle cues. Extend the cue tuple, or add a `particleTuning` array per section with validation in `storyboard.ts`. Missing values fall back to the preset defaults.
- Live preview while dragging, at the current playhead.

## E. Budget and checks

- 60 fps on Brian's M1 at 65k grains with the body and bloom on. 30 fps or better on a mid phone at 16k. Report GPU frame time before and after.
- Pixel tests:
  - no ring: the radial grain histogram around the limb has no peak more than 1.5× its neighbours
  - no empty frame after a seek
  - a state change moves no grain more than 3 px in one frame
- Clips: Outhere and Kohnut Charm, 30 s each, before and after.

## Not in this plan

Worlds and their signature moments (plan 53), the face (plan 55), album flow (plan 54).
