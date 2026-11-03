# Codex plan A: Visual director (storyboard flow, event→effect mapping, "weather" textures)

Read first: `CLAUDE.md`/`AGENTS.md` if present, `DECISIONS.md` (especially D-052, D-069, D-070, D-073, D-075, D-077, D-079, D-080, D-083), `SPEC.md`, `src/components/stage/{runtime,scene,storyboard,coupling,params,moods,journey,layers}.ts`, `scripts/build-storyboards.mjs`, `scripts/moments.mjs`, `tests/moments.test.ts`. The working tree has many uncommitted changes from earlier sessions. Build on them; do not revert or reformat them.

## Why this exists

Brian, after listening across the catalogue: *"I'm just not seeing much variety at all in visuals."* Right now:

- Every track has a 4 Hz score, and every storyboard carries sections plus detected **moments** (`marker.moment` = `entry` | `build` | `breakdown`, with `lead` seconds for build-ups). That's 550 moments across 121 tracks, a median of about 1 per minute.
- The reactions are spread through `runtime.ts` (anticipation, arrival bloom, ripple, layers/drop state, band tint). They all feed the same few channels (dust radius, rim, sparkle) under the D-070 continuous caps. So a moment comes out as a whisper, and an entry, a build and a section change all look alike.
- Sections differ mostly in camera pose. Nothing in the *texture* of the scene changes between a sparse intro and a dense, driving section.

Goal: the scene should **flow like a storyboard**. Each section gets a recognisable character, and each kind of musical event gets its own visual signature that a first-time viewer can learn within a song. The overall tone stays organic, lush and subtle. This is about legibility and contrast, not more motion everywhere.

## Measured budget (Brian's M1, Chrome, 1527×851 CSS px, DPR 2, /sky storyboard, playing "Ehten")

- About 8 ms GPU per frame, steady 60 fps, 247,000 points.
- **Plan A may add ≤ 1.0 ms GPU** on that setup (measure with the /sky GPU readout before and after, and record both in the report).
- On phones and lower quality tiers, everything new must scale down through the existing `QualityGovernor` tiers. No new render passes, no new full-screen buffers, no per-particle CPU work, no per-frame allocations.

---

## Part 1: Build time, a "score sheet" per storyboard (`scripts/build-storyboards.mjs`)

Additive fields on the existing v1 storyboard, still under the 6 KiB limit. The validator in `storyboard.ts` accepts files with or without them.

1. **Section character.** Each section gets `character`, one of `still | flowing | driving | bright | deep`, from the score (and layers when present):
   - **still**: low mean energy, low variance.
   - **driving**: high energy plus high short-term variance in the high band (busy, percussive).
   - **bright**: high band dominant.
   - **deep**: low band dominant, at medium energy or above.
   - **flowing**: everything else.

   Use thresholds relative to the track's own percentiles, so a quiet ambient track still gets contrast between its sections. **Contrast rule:** adjacent sections must differ in character or in at least one texture value by ≥ 0.25. If they would come out identical, nudge the weaker-evidence one. Record the evidence (z-scores) in the build log, not in the file.
2. **Texture state per section** (`texture: [wind, turbulence, contour, aurora, grain]`, each 0–1, two decimals). Derive it from the character table below, then apply a small **per-release seeded variation** (hash of the release slug, about ±0.1) so albums feel distinct from each other while songs within an album stay coherent.
3. **Act role.** Tag each section `intro | rise | peak | release | outro` using the existing journey and `peakAt`. The director uses it as an amplitude multiplier: intro 0.6, rise 0.85, peak 1.0, release 0.75, outro 0.5.
4. **Moment confidence.** Add `confidence` (0–1) to moments, from how far the change exceeds its threshold. Keep the existing `strength`.
5. **Rhythm hint.** Set `pulse: true` on driving sections when a beat grid with confidence ≥ 0.4 exists. The director may then align gesture attacks to beats within ±60 ms.

Character → texture starting points (tune in /sky; record final values in `DECISIONS.md`):

| character | wind | turbulence | contour | aurora | grain | intent |
|---|---|---|---|---|---|---|
| still | .15 | .05 | .55 | .35 | .2 | glassy, slow, map-like lines visible |
| flowing | .45 | .25 | .35 | .45 | .3 | laminar currents, gentle drift |
| driving | .75 | .7 | .15 | .3 | .5 | gusty, broken-up, kinetic |
| bright | .5 | .35 | .25 | .8 | .25 | luminous rim, aurora reach |
| deep | .35 | .45 | .6 | .2 | .45 | heavy, low swell, dense contours |

## Part 2: Runtime, one director instead of scattered rules

Create `src/components/stage/director.ts`, a **pure, allocation-free** module:

```ts
export interface DirectorFrame {           // preallocated, reused every frame
  texture: Float32Array;                   // [wind, turbulence, contour, aurora, grain], eased between sections
  channels: Float32Array;                  // gesture outputs, see the table below
  hero: number;                            // index of the dominant active gesture, or -1
  act: number;                             // act multiplier 0..1
}
export function prepareDirector(story: Storyboard): DirectorPlan;  // once per item: sorted gesture windows
export function directorAt(plan: DirectorPlan, t: number, reduced: boolean, out: DirectorFrame): DirectorFrame;
```

- **Deterministic from the clock.** The frame is a pure function of playback time. Precompute each gesture's window `[start - lead, end + release]`, then binary-search the active windows. A seek therefore reproduces the same frame with no event replay (keep the D-073/D-079 behaviour). Transients after a seek are suppressed exactly as now.
- **Section texture crossfade.** Ease over `sectionEaseSeconds` (existing), smoothstep. A build that lands on a section change uses its `lead` as the crossfade length, so the texture *grows into* the new section.
- `runtime.ts` maps `DirectorFrame` to uniforms **in one place** (a `applyDirector(frame, u, caps)` function). Move the existing marker logic (bloom, anticipation, ripple-on-turn, layers/drop, band tint) behind the director so there is one source of truth. Keep `markerState`/`crossedMarker` only where other code still needs them, and delete what becomes dead.

### Gesture vocabulary (the event→effect mapping)

Each kind of event owns a **distinct visual channel**, so they read differently:

| event | gesture | look | channel(s) | envelope (attack / hold / release) |
|---|---|---|---|---|
| entry, band high (hats, drums) | **glint shower** | a cohort of dust grains flashes and scatters, rim sparkles | sparkle burst, onset cohorts | 80 ms / 0.4 s / 1.2 s |
| entry, band low (bass) | **swell** | the limb swells, one pressure ring travels out through the dust | limb radius, pressure ring | 250 ms / 0.6 s / 2.5 s |
| entry, band mid (lead, pads) | **ribbon** | the drifting lead ribbon brightens and colour bleeds in particle by particle | colour front, ribbon alpha | 600 ms / 1.5 s / 3 s |
| build (`lead` s) | **gather** | wind accelerates and curls *inward* toward the moon, contours tighten, slow camera dolly in | wind↑, turbulence↑, contour frequency↑, camera | ramps across the whole `lead`, eased (exp curve, so most of the rise is late) |
| build landing | **release** | one radial gust outward plus a bloom, then the new section's texture | radial gust impulse, bloom | 60 ms / 0.2 s / 2 s |
| breakdown | **settle** | wind dies, dust widens and slows, contours relax and fade, palette desaturates about 15%, camera eases back | wind↓, contour↓, saturation↓ | 1.5 s / until next arrival / 2 s |
| section change | **cut** | texture crossfade plus the existing pose change (D-078) | texture, pose | `sectionEaseSeconds` |
| peak (once) | **climax** | the existing eight-second climax, with texture at its section maximum | existing | existing (D-075) |

Rules:

- **Amplitude** = `strength × confidence × act` (and × mood weight for mixes).
- **One hero at a time.** When gestures overlap, the strongest is the hero. Others duck to 35%.
- **Merging and cooldowns.** A gesture within 2 s of a section change merges into the cut instead of doubling up. Cooldowns: glint shower 3 s, swell 6 s, ribbon 8 s, release 8 s.
- **Gesture budget.** Gestures get their own transient budget **on top of** the D-070 continuous caps. While a hero gesture is active (≤ 3 s), sparkle may reach +70%, rim +55% and dust radius +8%. Averaged over any 8 s window, the total stays within D-070. Add this as a new `DECISIONS.md` entry and say it **needs Brian's approval** in the report. Include before/after clips so he can judge.
- **Text calm.** The exclusion calm (D-055/D-063 highlight ceiling) applies to every new channel. Gestures must never wash out text.
- **Reduced motion.** Gestures become colour and brightness only: no positional impulses, no wind and no contour motion. Texture changes become a static per-section tint.

## Part 3: New "weather" textures, in existing passes only

1. **Surface wind (surface points, vertex shader).** Add a tangential displacement of surface particles along a curl field projected onto the sphere's tangent plane. Reuse `curlField`, sampled at `p * scale + uFlow * speed`. The amplitude is `texture.wind × 0.006 × radius`, and the field scale rises with turbulence. Gather adds an inward spiral term toward the centre; release adds a one-shot outward radial term. Fade it out at the limb, where it would read as jitter.
2. **Dust wind.** Scale the existing dust curl (`flowA/flowB`) by `0.6 + 0.8 × wind`. Turbulence raises the second octave's share. Gusts add a radial term.
3. **Contour lines (body fragment pass).** In the body shader, `terrainFbm` already gives the height `h`. Draw isolines with `line = 1 - smoothstep(0., w, abs(fract(h * N + phase) - .5) * 2.)`, where `N = mix(6, 18, contourDensity)`, `phase` drifts slowly with `uFlow`, and `w` is about 1.5 px via `fwidth`. Show them only on the lit side, below the bloom threshold, at alpha ≤ 0.08 × `texture.contour`. Also modulate the alpha of surface points that sit near an isoline (×1 + 0.25 × line) so the lines shimmer through the particles. Cost target ≤ 0.3 ms. Turn them off below quality 0.5 and on phones in browse mode.
4. **Aurora reach.** Drive the existing aurora curtains (D-080 "pads") from `texture.aurora × act` in addition to pads, still under the existing atmosphere cap.
5. **Grain.** `texture.grain` nudges the lens grain within its current range. Keep it tiny; driving and deep sections feel grittier.

No new hues: colours stay cover-derived (D-059, D-071 rules). No new buffers or passes. One or two new uniforms is fine. Pack them, for example as `uTexture` (vec4) and `uGesture` (vec4).

## Part 4: Tuning tools in `/sky`

- **Timeline strip.** Sections coloured by character, moments drawn as glyphs per gesture kind, build lead-ins as ramps, a playhead, and live channel meters from `DirectorFrame`.
- **Solo buttons** to fire each gesture at full strength, plus character buttons to force a texture state, so each can be tuned in isolation.
- `?director=0|1` for A/B comparison. `?gesture-budget=0|1` shows the scene with and without the transient budget.
- **Variety report:** `npm run visuals:variety` prints, per track, the number of distinct characters, gestures per minute, longest gesture-free stretch and the hero-gesture mix. It flags tracks with fewer than 2 characters or a gap of more than 45 s with no gesture.
- **Contact sheets.** For 4 reference tracks, capture one frame per character and a 6 s clip of each gesture via the existing capture scripts. Choose: "Ehten" (drums entering), one ambient track, one bass-led track, and one with a clear build. Put them in `artifacts/director/`.

## Acceptance

- **Recognisable.** In "Ehten", the drum entry reads as a glint shower and the build that follows reads as gather → release. Brian should be able to name what happened without the lab open.
- **Variety.** Every track with 3 or more sections shows at least 2 characters. No gap of more than 45 s without a gesture or texture change while playing, except tracks the variety report marks as genuinely static (a single sustained pad).
- **Restraint.** Ambient tracks do not look busier overall than before (compare the 8 s-window average gains). Text pages stay calm.
- **Seeks** reproduce identical frames. Pausing fades transients. Late-arriving data never pops.
- **Performance:** ≤ 1.0 ms added GPU on the measured setup, 60 fps held, no new allocations per frame (verify with the existing profile scripts), and phones step down through quality tiers.
- **Tests:** director purity and seek determinism, character classification and the contrast rule, gesture merging, cooldowns and budget averaging, reduced-motion mapping, storyboard size ≤ 6 KiB, and old storyboards without the new fields still validating. `npm test`, `npm run check` and `npm run build` must all pass.
- **Report** in `CODEX-VISUAL-DIRECTOR.md`: before/after GPU numbers, final character and gesture tables, the variety report summary, and the clips.

## Out of scope

Instrument-layer analysis for every track (Brian's deliberate "later"; the director must work from scores alone and simply sharpen when layers exist), stems, text/inscriptions (Plan B), and any new scene or render pass.
