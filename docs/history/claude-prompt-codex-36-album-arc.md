# Codex plan 36: one album, one weather cycle (album arc, handovers, distinct progressions)

_Written by Claude, 2026-11-29, for Brian. Run after plan 35 (generic progressions) is in, and build on it. Plan 35 gives each track a progression. This plan makes the nine tracks read as one journey over one planet: a shared album weather layer, smooth handovers between tracks, a clearly different character for each progression, and a sixth progression (F · Embers). Brian is still moving locators and may reorder tracks, so everything here must be recomputed from the current running order and locators, never stored as fixed times._

## Rules for this run

Same as plan 35: repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree. Leave Claude's uncommitted worksheet files alone (`src/lab/worksheet.astro`, `scripts/studio-worksheet.mjs`, `scripts/catalogue-edits.mjs`, `tests/catalogue-edits.test.mjs`) and the poster/layout work. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Existing effects only, except where this plan says otherwise. Photosensitivity limits still apply (no large-area luminance change faster than 3 Hz). Reduced motion: cuts instead of blends. Seeking stays pure: the same time always gives the same frame.

## Part A: the album weather layer

A1. The story (already in `inputs/vu-orchestration.json` → `story`): dry world, dawn, clouds, rain, storm, wet night, aftermath, heat and embers, exhale. Model it as a small set of continuous album variables over album position `p` (0 at the start of track 1, 1 at the end of the last track, measured in time along the current Vũ running order):

| Variable | Range | Meaning |
|---|---|---|
| `wetness` | 0–1 | how much rain and mist the world holds |
| `haze` | 0–1 | atmosphere and mist density |
| `warmth` | -1 cool … +1 warm | palette temperature shift |
| `daylight` | 0 night … 1 full day | terminator position and ambient light |

Keyframes (tune in /sky, record the final values):

| p | Story beat | wetness | haze | warmth | daylight |
|---|---|---|---|---|---|
| 0.00 | dark, dry | 0 | 0.1 | -0.2 | 0.1 |
| 0.15 | dawn | 0 | 0.2 | +0.3 | 0.6 |
| 0.25 | clouds gather | 0.2 | 0.5 | 0 | 0.6 |
| 0.38 | rain | 0.7 | 0.6 | -0.3 | 0.4 |
| 0.48 | storm | 1 | 0.7 | -0.5 | 0.3 |
| 0.62 | wet night | 0.6 | 0.4 | -0.2 | 0.05 |
| 0.74 | aftermath, sunset | 0.3 | 0.3 | +0.5 | 0.4 |
| 0.86 | heat, embers | 0 | 0.2 | +0.9 | 0.3 |
| 1.00 | exhale | 0.2 | 0.3 | 0 | 0.1 |

Interpolate smoothly (monotone cubic). Store the keyframes in `inputs/vu-progressions.json` under `album`.

A2. How it applies: each section's look from plan 35 is modulated by the album variables sampled at that section's start (and drifts with them inside long sections):
- `wetness` sets a rain floor (`max(stageRain, 0.3 × wetness)`) and wet surface sheen. It never adds rain during a `BREAK` and never overrides a progression that has rain off in its signature stage.
- `haze` sets a mist floor.
- `warmth` shifts the palette temperature within the cover-derived tones (no new hues).
- `daylight` sets the terminator angle and ambient light around the stage's own value (±25% at most).
The album layer never changes a section's stage, signature, peak or the progression's signature element (Part C). It only sets the weather the progression happens in.

A3. Reordering: compute `p` from the current Vũ running order in `inputs/catalogue-edits.json` (`trackOrder`, visible and hidden tracks alike, the same order the worksheet shows) and each track's selected render duration. Moving a track, or a track changing length, recomputes everything. No stored per-track album values.

## Part B: handovers between tracks

B1. Entry and exit states. For each track, compute `entry` = album variables at its start plus the previous track's ending look (rain amount, mist, palette temperature, camera distance, face strength), and `exit` = its own ending look plus the album variables at its end.

B2. Opening blend: the first 8 s of a track (or its first section if shorter) blend from the previous track's `exit` to the track's own first look, with a smooth curve. Rain and mist carry across: if the previous track ended raining, rain continues and fades or grows to this track's value, never cutting to dry.

B3. Closing blend: in the last 8 s, the `ending` look eases towards the next track's `entry`, so the handover meets halfway. A `FADEOUT` section still owns the shape of the outro. The blend only aligns the final seconds.

B4. Playing a single track on its own (no previous track playing), it starts from its own `entry` state computed from the album, so it looks the same as in the album without the handover motion.

B5. `startStage` per track (default 1): the track's progression begins at that stage instead of stage 1, and the stage climb in plan 35 B2 runs from `startStage` to the peak. Used where a track continues the previous one's weather.

B6. Handover check tool: `npm run handovers` renders the last frame of each track and the first frame of the next (desktop framing) into `artifacts/handovers/<n>-<m>.png` side by side, and reports the mean luminance and palette difference for each pair. Flag any pair above a threshold Codex calibrates on today's smoothest pair. This is what Claude and Brian review after every reorder.

## Part C: one signature element per progression

Each progression owns one element no other progression uses as its main idea, and each has its own peak. Change plan 35's progressions to match. Where a stage in plan 35 used another progression's element, swap it for this progression's own.

| Progression | Signature element (only here) | Peak | Shape |
|---|---|---|---|
| A · Eclipse | Light from behind the planet (exhale, rim glow) | Light pours out from behind, signature `corona` | `rise-fall` |
| B · Sunrise | The terminator: the line between day and night sweeping across | The whole face lights at once: terminator snaps to full day, glow ceiling up, no corona | `slow-build` |
| C · Gathering storm | Rain and the storm vortex | The storm pours past the limb, signature `storm` | `two-peak` |
| D · Into the surface | Camera dive and the surface faces (contours, veins, fractal zoom) | Pull back to the whole planet, signature `river` | `dive-hold` |
| E · Night bloom | The orbiting band of grains | The band blooms open, signature `river` as a ring | `fade` |
| F · Embers (new) | Rising particles | Embers burst upward past the limb | `rise-fall` |

Remove from plan 35: veins/contours as main moves in A and B (A keeps glints only on its surface stage; B keeps veins only as a faint texture), the colour flip from A (D keeps it), corona from B.

Openings must differ. Stage 1 per progression:
- A: dark disc, glowing limb.
- B: night side with a thin lit crescent at the terminator.
- C: haze over a pale planet, cloud shadows moving.
- D: already close on the surface, contours faint.
- E: night-side lights with the band already circling, faint.
- F: dark amber planet, a few sparks drifting up.

## Part D: arc shapes

Add `shape` to each progression. It sets the target stage for each non-break, non-peak section before plan 35's break/drop rules apply. With m pre-peak sections and stages `startStage..S-1`:

- `rise-fall`: plan 35's even climb (default).
- `slow-build`: climb on a curve, stage index ∝ ((i-1)/(m-1))^1.6, so the early sections stay low longer and the climb steepens near the peak.
- `two-peak`: climb to S-1 by about 40% of the pre-peak sections, then the section nearest the middle of the track (or the first `BREAK` after 35% of the track, if marked) is the eye: stage 2, rain off, still. Then climb again to the peak.
- `dive-hold`: reach stage 3 by the second section, then hold between 3 and S-1, using plan 35's alternation variants so every crossing still changes ≥2 channels.
- `fade`: start at S-1 (full) and contract towards stage 2 before the peak. The peak then re-opens everything once.

After the peak, every shape uses plan 35's coda and `FADEOUT` rules.

## Part E: progression F · Embers

Uses existing systems: the particle rain/stream system with the stream reversed (grains rise instead of fall, the existing top-bottom storm already draws a rising stream), cells face, amber world palette.

1. Dark amber planet, a few sparks drifting up. Rung 1, palette `amber`, camera `far`.
2. Warm rim, sparks thicken slowly. Rung 2.
3. Cells face at 0.5, glowing like cooling lava. Rung 3, `warm`.
4. A steady column of embers rising round the planet (vortex membership, rising). Rung 4.
5. Heat shimmer: lines in the interference family, low strength, ember stream wider. Rung 4.
- Peak: embers burst upward past the limb, full warm palette, rung 5.
- Break: embers stop, cells fade to a dull glow, `amber` desaturated.
- Beauty: slow embers, soft gold light, camera eases closer.
- Ending: last sparks drift away, the planet cools to dark amber.

If the rain system can't run upward without new code, add a `direction` sign to the existing stream (one uniform, no new pass) and report it.

## Part F: track assignment (replaces plan 35 Part E)

| # | Track | Progression | Settings | Starts from (album) |
|---|---|---|---|---|
| 1 | Outhere | A Eclipse | | dark, dry |
| 2 | Kohnut Charm | B Sunrise | | Outhere's dim limb, dawn |
| 3 | Cloud Again | C Gathering storm | `maxStage: 4` | Kohnut's haze, clouds gather |
| 4 | Sometimes Rain++ | C Gathering storm | `startStage: 3` | clouds and first rain, continuing |
| 5 | Roundy | D Into the surface | | wet surface after the storm |
| 6 | Eve | E Night bloom | | wet night, lights in the rain |
| 7 | Atlya | B Sunrise | `reverse: true` | aftermath, sunset |
| 8 | AiMB | F Embers | | heat |
| 9 | Sa Pa | A Eclipse | rain from the album layer returns mid-track | the whole cycle, ends on the exhale |

No two neighbouring tracks share a progression's opening or peak. The assignment is keyed by track id, so it follows a track wherever Brian moves it. Only the album layer and handovers change with position.

## Part G: storyboard and tools

G1. Storyboard: show the album variables as four thin lanes across the album view (wetness, haze, warmth, daylight), with track boundaries and each track's progression letter and shape.
G2. Per track: `startStage` and `shape` override next to the progression dropdown from plan 35.
G3. `npm run progressions` (plan 35) also prints each track's entry and exit state and the album `p` range.

## Part H: tests and report

H1. Tests: album variables are continuous and monotone-interpolated; reordering the running order recomputes `p`, entry and exit; a track played alone starts at its own entry; opening and closing blends are seek-pure and cut under reduced motion; rain never cuts from wet to dry across a handover; `startStage`; each shape's stage targets (including the `two-peak` eye and `dive-hold` alternation with ≥2 channel changes per crossing); no progression's signature element appears as another's main move; F's rising stream adds no draw calls or per-frame allocations; private inputs stay out of `dist/`.
H2. `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, the plan 33 browser timing check, `npm run handovers`.
H3. Report in `CODEX-ALBUM-ARC.md`: the final keyframes, the per-track table with entry/exit states, the handover sheets and flagged pairs, contact sheets per track (from plan 35), any fallbacks, DECISIONS entries. No deploy, no push.
