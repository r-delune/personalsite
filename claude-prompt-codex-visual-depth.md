# Codex prompt: visual depth, clear playing state, per-song storyboards

Written by Claude on 2026-10-31 for Brian. Paste everything below the line into Codex.

---

You are working in Brian's personal site (Astro, three.js background scene in `src/components/stage/`). Read `SPEC.md` §8 and the last 15 rows of `DECISIONS.md` before changing anything.

## Brian's brief (31 Oct 2026, his words, lightly cleaned)
- "I'm still not seeing a meaningful but subtle behaviour from the visual that indicates music is playing."
- "Some subdued colours would be nice… perhaps better off in some sort of storyboard, taken from the metadata of each song."
- "It's the right direction, but the visuals don't have the depth I'm looking for. The surface should look cooler. Think higher resolution."

He approved this plan: a clear playing state, a storyboard per song built from its data, and more depth and resolution. Record each change below in `DECISIONS.md` with the next free D-number, citing this brief. Where a change supersedes part of D-059 or the §8.4 caps, say so explicitly in the row.

## Before you start
1. `git status`. The uncommitted changes in `src/components/stage/`, `src/lab/` (`analyse.ts`, `sky.astro`, `sky.ts`, `integration.mjs`), `scripts/prepare-fixture.mjs`, `src/layouts/Shell.astro` and the D-069 row in `DECISIONS.md` are Claude's finished work. Commit them first as one commit: `feat(stage): ambient texture layer and dev /sky viewer`. Leave any other uncommitted files alone and mention them in your report.
2. Use `/sky` (dev only; there is a "Sky" item in the menu under `pnpm dev`) to judge everything. It shows the background full-screen with the real player and every song and mix, plus live meters of what the scene receives. H hides the panel, Space plays, ←/→ change track.
3. Per-song scores: songs gain a visual score (energy/low/mid/high at 4 Hz plus section points, same format as the mix) when Brian presses "Analyse songs" in `/sky`. They land in `public/data/tracks/<id>.score.json` and `scoreUrl` is linked in `src/fixtures/playable-tracks.json`. If none exist yet when you start, build against the mix score and the tempo-only fallback, and make sure both paths work. Do not edit `src/lab/analyse.ts`'s output format.

## Task 1: a clear playing state (commit 1)
The scene must read as "music is playing" within two seconds of pressing play, without turning into a club visualiser. At rest it stays the calm grey moon.
- **New caps.** Replace the playing-time caps in `params.ts` `CAPS` with: drift +60%, rim +40%, sparkle +35%, density +25%, atmosphere +35%. Keep idle values, reduced-motion still frame, and exclusion calm behind text unchanged. Update the cap tests.
- **Beat-locked limb pulse.** Use `bpm` and `beatStartAtSec` from the item meta (fall back to the tempo profile in `coupling.ts`). A soft brightening travels along the lit limb once per bar (every 4 beats), with a smaller one on each beat scaled by the `low` band when a score exists. Ease in over 1.5 s after play and out on pause; never on seek.
- **Band orbits.** Three very thin, faint orbit lines (low, mid, high) around the planet, only while playing, fading in over 2 s. Their brightness and thickness follow their band. They live in the existing points or body pass; no new draw calls if avoidable.
- **Section moments.** At each `boundariesSec` point, one slow ripple crosses the dust field (reuse the existing ripple), stronger when energy changes a lot across the boundary.
- Tests: the caps, ease-in/out timing, no pulse on seek, tempo fallback when `bpm` is null.

## Task 2: a storyboard for each song (commit 2)
Storyboard is the play mode (`stageWriter.ui("storyboard")`, `src/lib/ui-mode.ts`): page content fades out and the camera moves between shots. Today the shots are fixed and ignore the song.
- **Generator.** Add `scripts/build-storyboards.mjs` (run in `prepare-fixture` and as `pnpm storyboards`). For each track and mix it writes `public/data/storyboards/<id>.json` containing:
  - `sections`: from the score's boundaries (or `boundariesSec`, or 4 equal parts when none), each with `start`, `end`, mean `energy`, and dominant band.
  - `shots`: one camera pose per section, chosen from the existing three poses plus two new ones you design (for example a slow orbit past the terminator and a wide shot with the planet small in the lower third). Pick by section energy: calm sections get wide, still shots; dense sections get close, moving ones. Never the same pose twice in a row.
  - `palette`: two subdued colours from the cover art (`artwork` path; use `sharp`, already a dependency through Astro). Clamp saturation to at most 0.35 and lightness to 0.35–0.7 in OKLCH or HSL, and keep a fallback to the existing two accents.
  - `bpm`, `title`, `artist`.
  Output is deterministic and small (under 4 KB per item).
- **Runtime.** In storyboard mode only, load the item's storyboard, follow its shots with the existing glide, and tint the atmosphere, aurora and band orbits with the palette. The amount follows section energy, up to 60% of full colour. In browse mode the colours stay as they are now (the two fixed accents, D-059 still applies there). Shot changes land on the nearest bar line when `bpm` is known.
- **Captions.** In storyboard mode, show title and artist on entering a song, then a small "02 / 06" section marker at each section change, fading after 4 s. Respect reduced motion (no camera moves; captions only).
- Tests: generator determinism, palette clamps, shot selection never repeats, bar-aligned shot times, browse mode never tinted.

## Task 3: depth and resolution (commit 3)
- **A real surface.** Draw a shaded sphere under the surface particles: fbm noise heightfield in the fragment shader, normals from it, lit by the fixed sun with a soft terminator, very low albedo so the particles stay the main read. It must look like terrain catching light at 1440p, not a gradient.
- **Flowing dust.** Move dust through a 3D curl-noise field in the vertex shader (analytic or texture-sampled noise, no CPU per-particle work), layered on the existing orbit, so it streams and folds instead of circling.
- **More particles.** Desktop: surface 52k → up to 160k, dust 12.4k → up to 80k. Mobile: no more than 1.5× today. The `QualityGovernor` must step these down cleanly (draw-range, not reallocation) and never oscillate.
- **Glow.** A half-resolution soft bloom on the rim, glints and band orbits only (threshold well above the surface), with a cheap separable blur. Off on mobile and in reduced motion.
- **Resolution.** Hold DPR at min(devicePixelRatio, 2) on desktop; the governor lowers particle counts before it lowers DPR.
- **Budget.** On Brian's Mac at 1440p: playing ≥ 55 fps, idle ≤ 30 fps cap unchanged, GPU frame under 8 ms. Measure with the existing stats readout and `scripts/profile-listening.mjs`, and put the numbers in your report. If you cannot hit the budget, cut particle counts before cutting the surface or the flow.

## Rules
- Fixed sun direction and no flashing, strobing or camera shake. Text stays readable on every page: check `/`, `/music`, `/mixes`, `/about` at 1440×900 and 375×812 with the existing exclusion calm.
- No new runtime dependencies. Everything visual stays in shaders; the CPU work per frame must not grow with particle count.
- `node scripts/test.mjs` and `pnpm check` pass after each commit. Do not touch the player UI, the PWA files or `src/lab/sky.*` beyond what these tasks need.
- When you finish, write `CODEX-VISUAL-DEPTH.md`: what changed, the D-numbers, the frame-rate numbers, screenshots of `/sky` idle and playing (two songs and the mix) and in storyboard mode under `artifacts/visual-depth/`, and anything Brian needs to decide.
