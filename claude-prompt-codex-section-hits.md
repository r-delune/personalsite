# Codex plan A0: Section hits (the "oomph" when a new section lands)

_Written by Claude, 2026-11-01, for Brian. Run **before** Plan A (`codex-6-visual-director.md`). Plan A's director should later absorb this as its "cut" gesture rather than replace it._

Read first: `CLAUDE.md`/`AGENTS.md` if present, `DECISIONS.md` (especially D-055, D-063, D-070, D-073, D-075, D-078, D-079), `SPEC.md`, `src/components/stage/{runtime,scene,storyboard,params,moods,journey,layers}.ts`, `scripts/build-storyboards.mjs`, `scripts/moments.mjs`, `tests/moments.test.ts`. The working tree has many uncommitted changes from earlier sessions. Build on them; do not revert or reformat them. Record decisions as the next D-0xx entries.

## Why this exists

Brian likes how flowy, unforced and colourful the scene is. What's missing is **impact when a new section hits**. Today a section change is a smoothstep crossfade over `sectionEaseSeconds` plus a pose drift (D-078), so the change is spread across seconds and never lands. Two likely causes, both addressed here:

1. **Timing.** Section times come from a 4 Hz score (250 ms resolution) and are rarely snapped to the downbeat. A hit that lands 150 ms late reads as mush, however good it looks.
2. **Shape.** Everything eases symmetrically. Impact needs an asymmetric envelope: a slight inhale, a fast attack exactly on the beat, then a long organic release.

Goal: on a meaningful section change, the same gentle world does **one thing sharply, at exactly the right moment**, then goes back to flowing. Size scales with how big the musical change is. Ambient tracks must not get busier.

## Part 0: Diagnostic first (do this before anything else)

- `/sky` gets `?ticks=1`: draws a thin flash and a click (WebAudio click on a separate muted-by-default toggle, never routed through the player's audio element) on every section boundary and moment, using the times the runtime actually uses.
- `npm run visuals:hits` (Part 1 output) prints per track: each boundary's original time, refined `hitAt`, shift in ms, magnitude, direction, confidence.
- Report the shift distribution for the catalogue in the final report (median and p90 |shift|). If most boundaries move by more than 80 ms, timing was a big part of the problem; say so.

## Part 1: Build time, precise hits (`scripts/build-storyboards.mjs` + a small analysis helper)

For every section boundary (not the first section's start):

1. **Refine the time.** Decode the public MP3 with the existing score pipeline's decode path. In a ±0.5 s window around the boundary, compute positive spectral flux at ~86 Hz (hop 256 @ 22.05 kHz mono), weighted toward low+high bands (kick and hats carry the downbeat). Pick the strongest onset, preferring the one closest to the original time when two are within 20% of each other.
   - If a beat grid exists (layers file) or a BPM is known (feed/storyboard), snap to the nearest beat when within 60 ms, and prefer bar starts (beat 1) when the grid has downbeats.
   - If no clear onset (peak below a threshold relative to the window median), keep the original time and mark `conf` low. Never move a boundary by more than 0.5 s.
   - Cache by track id + audio sha (reuse the existing analysis cache) so unchanged audio is never re-decoded.
2. **Measure the change.** From the score: mean energy and busyness (high-band onset density) over 4 s before vs 4 s after `hitAt`, plus the palette/pose difference between the two sections. Combine into `mag` 0–1, normalised by the track's own percentiles so quiet tracks still have relative contrast but cannot reach the top tier unless the absolute change is also real (cap ambient-classified tracks at 0.6).
   - `dir`: `up` (energy/busyness rises), `down` (falls clearly), `flat` (mostly a colour/timbre change).
3. **Inhale length.** If tempo is known, 2 beats (clamped 0.5–1.2 s). Otherwise 0.8 s. If a `build` moment's lead ends within 0.5 s of this boundary, the build becomes the inhale (use its `lead`, and do not also fire the build's own landing arrival: merge them).
4. **Storyboard field (additive):** each section after the first gets `hit: [at, mag, dirCode, conf, inhale]` (compact array, two decimals; dirCode 1 up / 0 flat / -1 down). Keep storyboards ≤ 6 KiB; the validator in `storyboard.ts` accepts files with or without it. Old storyboards keep current behaviour.

## Part 2: Runtime, the hit envelope (`src/components/stage/section-hits.ts`)

Pure, allocation-free, deterministic from the playback clock (same pattern Plan A specifies):

```ts
export interface HitFrame {            // preallocated, reused
  inhale: number;   // 0..1, rises over the inhale window, 0 at the hit
  strike: number;   // 0..1, attack ~80 ms, then decays
  settle: number;   // 0..1, long tail for the release
  commit: number;   // 0..1, how far the new section's palette/texture/pose has been adopted
  mag: number; dir: number;
}
export function prepareHits(story: Storyboard): HitPlan;           // sorted windows, once per item
export function hitAt(plan: HitPlan, t: number, reduced: boolean, out: HitFrame): HitFrame;
```

Envelope (tune in /sky; record final values in DECISIONS):

| phase | when | shape |
|---|---|---|
| inhale | `[at - inhale, at)` | ease-in (most of it in the last beat) |
| strike | `at` → `at + 0.08` attack, decay over ~0.6 s | exp decay |
| settle | `at` → `at + 2.5–3.5 s` | slow ease-out |
| commit | ~70% of the palette/texture change lands in the first 150 ms after `at`, remaining 30% eases over `sectionEaseSeconds` | replaces today's centred smoothstep crossfade for sections that have `hit` |

`runtime.ts` maps `HitFrame` to existing channels in **one** function (`applyHit(frame, u, caps)`). No new passes, no new buffers; one packed uniform (e.g. `uHit` vec4) is fine.

**Up hit** (`dir` 1), scaled by `mag × conf`:
- **Inhale:** dust draws slightly inward (radius −2–3%), exposure dips 6–10%, flow speed eases to ~85%. Subtle on its own; it is what makes the strike feel big.
- **Strike:** one pressure ring travelling outward from the moon through the dust (reuse the existing ripple path, made a single clean wavefront), short exposure/bloom lift, an outward radial velocity impulse in the dust, a 2–3% camera push that eases back over the settle.
- **Commit:** the new section's palette, texture and pose start on the beat (D-078 pose change begins at `at`, not before).

**Down hit** (`dir` -1), "the hush":
- No inhale build-up. At `at`, flow speed drops to ~40% within 150 ms, dust widens, exposure dips ~10%, saturation −10%, then the new section's motion fades back in over 3–5 s. Stillness after movement is the impact.

**Flat hit** (`dir` 0): commit on the beat with a small bloom only, no impulse.

**Tiers by `mag × conf`:**
- ≥ 0.6: full hit.
- 0.25–0.6: hit at proportional strength, no camera push.
- < 0.25: whisper (commit on the beat + tiny bloom). Never silently skip, so every section change still lands on time.

**Rules:**
- **Cooldown:** at most one full-tier hit per 8 s; a second within that window drops to the middle tier.
- **Moments:** an entry/arrival moment within 2 s of a hit merges into it (the hit wins). Moments elsewhere are unchanged.
- **Transient budget:** during strike+0.8 s, exposure/bloom may exceed the D-070 continuous caps (proposal: bloom +60%, sparkle +60%, dust radius +6%), but the average over any 8 s window stays within D-070. New DECISIONS entry, marked **needs Brian's approval**, with before/after clips.
- **Text calm:** the D-055/D-063 highlight ceiling applies to every hit channel. Hits never wash out text; on browse pages hits run at 40%.
- **Reduced motion:** no impulses, no camera push, no inward pull. Commit still lands on the beat as a brightness/colour change only.
- **Seek/pause:** a seek landing inside a strike or settle window starts at the settled state with no strike (same transient suppression as today, D-073/D-079). Pausing fades transients; resuming never replays a hit. The frame is a pure function of `t`, so seeks reproduce identical frames.
- **Quality governor:** scale frame-local amplitudes per tier; never change persistent lerp targets.

## Part 3: Tuning tools in `/sky`

- Timeline strip: section bounds with hit glyphs sized by `mag`, coloured by `dir`, inhale shown as a short ramp before each.
- Solo buttons: "Fire up hit (full / medium)", "Fire down hit", "Fire flat hit" at the current pose.
- `?hits=0|1` for A/B, `?ticks=1` from Part 0.
- Contact clips (existing capture scripts) of 8 s around the two biggest boundaries of each reference track, hits on and off, into `artifacts/section-hits/`.

Reference tracks: **"Ehten"** (drums entering, the clearest up hit) and **"Rathmore Lawn"** (long and gradual; must stay calm). Add one track with a clear breakdown for the down hit; pick it from the variety of `dir` values in `visuals:hits` and name it in the report.

## Acceptance

- In Ehten, with the lab closed, the main section changes are felt as distinct moments landing on the beat. Brian should be able to tap along with them.
- Refined hits are within ±30 ms of a clear onset where one exists (verify on the reference tracks with the tick click).
- Rathmore Lawn's 8 s-window average gains are no higher than before; its hits are mostly whispers or medium.
- Seek determinism, pause behaviour, reduced motion and text calm verified.
- Performance: ≤ 0.3 ms added GPU on Brian's M1 (1527×851, DPR 2, /sky GPU readout, playing Ehten), 60 fps held, no per-frame allocations.
- Tests: onset refinement on synthetic audio (clicks with a known offset, with and without a beat grid, no-onset case keeps original), magnitude/direction classification, build-merge, envelope purity and seek determinism, cooldown tiering, budget averaging, reduced-motion mapping, storyboard ≤ 6 KiB, old storyboards still validate. `npm test`, `npm run check` and `npm run build` pass.
- Report in `CODEX-SECTION-HITS.md`: shift distribution, final envelope values, GPU before/after, clips, and the DECISIONS entries.

## Out of scope

Plan A's character/texture system and gesture vocabulary, beat-locked breathing within sections (a later step once hits feel right), instrument layers for every track, inscriptions.
