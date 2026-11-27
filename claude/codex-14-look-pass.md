# Codex plan G: Look pass (composition, light, colour, rings)

_Written by Claude, 2026-11-07, for Brian; revised the same day after `CLAUDE-VISUALS-HANDOFF.md` (6 Nov). Plans E (continuity) and F2 (arc ladder) have landed (`docs/archive/CONTINUITY-REPORT.md`, `docs/archive/CODEX-ARCS.md`). This plan does not add musical behaviour. It improves **what a single frame looks like** at every rung, so the arc the ladder already computes is worth looking at. Every change is measured on rendered frames, and Brian picks between variants before anything becomes the default._

Read first: `AGENTS.md`/`CLAUDE.md` if present, `CLAUDE-VISUALS-HANDOFF.md` (the most recent state, 6 Nov), `VISUAL-SYSTEM-SPEC.md`, `docs/archive/CODEX-ARCS.md`, `docs/archive/CONTINUITY-REPORT.md`, `DECISIONS.md` (D-055, D-059, D-063, D-070, D-071, D-075, D-076, D-077, D-078, D-085, D-086, D-102–D-104 and later), `src/components/stage/{scene,runtime,compositor,arc-ladder,section-look,journey,params,moods,surface-colour}.ts`, `src/components/player/player.css` (D-086 orbit playhead), `scripts/probe-continuity.mjs`, `scripts/review-arcs.mjs`. Build on the working tree; do not revert or reformat unrelated changes. Record decisions as the next D-1xx entries.

---

## What it looks like now (from Brian's screenshots, 6–7 Nov, focus mode, 2576×1360 window)

"Roundy DN" and "Outhere", mid-to-late song:

1. **Rings read as scribbles.** The bright, perfectly circular playhead ring (D-086, CSS) sits on top of three faint shader ellipses (`scene.ts`, "three analytic tilted orbits"). The ellipses have three unrelated tilts (−0.48, −0.14, +0.20 rad) and three squashes (0.38/0.49/0.60), so they never read as one system. Their radius includes `+ uJourney.x * 1.4` (commit a934908), so late in a song they are 2.6–2.9 moon radii wide and sweep off screen. Each front arc is a 1-px hairline drawn straight across the particle face, which reads as a scratch. `orbitMasks()` (vertex shader) uses the same radius formula, so particle colour masks inherit the same drift.
2. **No figure/ground separation.** In "Outhere" the background haze, the moon's body and the atmosphere are all the same muddy brown-mauve. The moon doesn't sit in front of anything. In "Roundy DN" the palette is near-monochrome grey.
3. **Flat, murky body.** The body texture is low-contrast smoke, the terminator is soft and wide, and most of the disc sits at the same mid-dark value. The surface particles are a uniform sand texture, densest at the limb, with no hierarchy (no few bright glints against many dim grains).
4. **Limb artefacts.** Evenly spaced bright lumps hang off the lower limb in both shots (the aurora curtains: `pow(.5+.5*sin(ang*13…),4)` makes ~13 regular blobs), plus dust clumps under the moon in "Roundy DN". They look like rendering artefacts, not weather.
5. **Static composition.** The moon is the same size in the same centred position in every frame. The arc ladder's camera range is 1.000–1.045, which is imperceptible.
6. **Overall exposure is very low.** `docs/archive/CODEX-ARCS.md` measured mean linear luminance from 0.0015 to 0.012 across all rungs. Rung 1 is now ~4× darker than the old default. Darkness is good headroom, but there are no true highlights anywhere, so the peak can't feel brighter, only less dark.
7. **Some of the look is authored, not a bug.** Outhere, Electro and Monica3 have per-section looks in `.local-tracks/authoring/<slug>.json` (palette, flow, stream, glow, background, pose, build). Outhere's "sun beauty" section (39.96–64 s) is authored tan/rose with background .28, which likely explains part of the muddy screenshot. The ring problems, limb blobs, flat body and missing highlights are renderer-wide and not authored.

Goal: every frame should read as **a lit object in a deep space**, with one clear subject, a coherent ring system, cover colours in defined roles, real highlights at the top of the arc and real darkness at the bottom.

## Constraints (carry over)

- **Authored choices win.** Brian is now authoring per-section looks for some songs and the ladder for the rest (precedence: reviewed `/cues` > local authoring > feed structure > inferred). This plan changes how the renderer draws a look, not which look a section has. Never override an authored palette, pose, opt-out (`clear`, `signature: none`, omitted journey/peak fields) or build ramp. Where this plan proposes a default (colour roles, framing), it applies only to channels the authoring leaves unset.
- Keep the globe as the subject. Brian rejected an earlier Monica3 full-scene replacement as too severe and empty; texture should be revealed around and on the globe, not instead of it.
- Colours come only from the cover or the authored palette (D-059/D-077). Roles and lightness/chroma shaping are allowed; new hues are not.
- No new render passes, framebuffers or draw calls unless a part below says PROPOSED and asks Brian. One or two new packed uniforms are fine.
- The Plan E continuity probe stays at zero visible teleports. Seek determinism, reduced motion, text calm (D-055/D-063) and quality tiers (D-076) unchanged.
- GPU: ≤ +0.8 ms total on Brian's M1 (1527×851, DPR 2), measured with the paired, interleaved method from Plan D Part 0.
- Storyboards ≤ 6 KiB; no storyboard changes are expected.

---

## Part 0a: Close the paused-seek bug first

The handoff reports that after a **paused** seek, or when re-entering the visuals, the section-look values were at times stale or zero even though the requested time and build progress were correct. Look evaluation is meaningless while frames can show the wrong section.

1. Reproduce on Outhere (`/unreleased?track=local%3Aeeb750dab338fee5a8bb3da9&demo=1&returnTo=%2Fworksheet`): paused and playing seeks to 0, 4, 8, 16, 39.956748, 64, 80 and 96 s; Back to list and re-entry; resize; a quality change.
2. Capture requested time, sampled section, handoff/paused-hold state and the actual rendered frame together (the Plan E jump journal can carry the extra fields). Find the cause, fix it, add a regression test that checks the displayed frame state, not only the sampler.
3. Report the cause and evidence before starting Part 1.

## Part 0: Look-dev harness (before changing anything)

1. **Reference stills.** `scripts/look-sheet.mjs` (reuse `review-arcs.mjs` plumbing): for each reference track (Electro, Monica3, Ehten, Rathmore Lawn, Robitussen, Sports Day, Roundy DN, Outhere), capture stills at intro, first major + 1 s, a minor, PEAK + 2 s, a BREAK (if any) and outro. For Outhere, use one still 2 s into each of its seven authored sections instead. Label each still as authored or ladder so authored looks aren't judged as renderer defects. Use focus mode at 2576×1360 DPR 2 and the phone width 390×844 DPR 3. Output one contact sheet per track plus a combined sheet: `artifacts/look/<label>/`.
2. **Look metrics** per still (`summary.json`), computed from the final tonemapped frame:
   - luminance p50, p95, p99.5 and the share of pixels above 0.85
   - **figure/ground contrast**: mean luminance inside the moon's screen disc (from `--moon-x/y/r`) vs a background annulus 1.6–2.4 radii out, and the same for OKLCH chroma and hue difference
   - accent presence: share of pixels within ΔE 12 of either accent colour
   - limb uniformity: angular FFT of brightness in a band 1.0–1.25 radii; report the energy at harmonics 10–16 (catches the aurora blobs)
3. Run it on the current code and save it as the baseline. Every later part is reported as before/after sheets plus metric deltas. Never overwrite a run; label each.

## Part 1: One ring system

1. Remove `uJourney.x * 1.4` from both radius formulas (body pass and `orbitMasks`). The journey brightens the rings instead (`line_ × (0.6 + 0.4 × journey)`).
2. **One shared tilt** for all three rings, matching the moon's axial tilt (0.38 rad, as the surface and storm use), with radii about 1.32 / 1.46 / 1.62 and a single shared squash (start at 0.28; tune). They read as one banded system, like Saturn's.
3. **Real front/back.** Treat each ring as a circle in 3D, tilted with the moon. A ring point's depth sign decides occlusion. Back half: hidden inside the disc, and dimmer and thinner outside it. Front half: visible over the disc at ≤ 35% of its outside brightness, slightly blurred (`px × 1.8` width), so it reads as a translucent ring in front of the planet rather than a scratch.
4. **Texture instead of a hairline.** Modulate each ring's alpha along its length with low-frequency noise (gaps and denser arcs) and give the three rings different weights (outer faintest). Band energy still drives each ring, but within a narrower range, so they breathe rather than blink.
5. **The playhead.** In focus mode, the playhead ring (D-086) becomes the outermost member of the same system: same tilt and same projection, published by the runtime instead of drawn as a screen-space circle in CSS. If drawing it in-scene breaks D-086 interactions (drag to seek, section ticks), keep the CSS ring but set its radius and ellipse from the same tilt and squash, so it reads as one more ring. Report which route was taken.
6. Variants for Brian (stills + 8 s clips): **A** three rings as above; **B** one ring plus the playhead; **C** rings only at rung ≥ 3 (they appear as the song opens up). Default to A.

## Part 2: Light the moon

1. **One key light** per item: a direction fixed per release (seeded) within a pleasing range (upper left to upper right, 20–50° from the view axis), so the terminator crosses the disc and part of the face is truly dark. Store nothing new: derive it from the release seed.
2. **Terminator and relief.** Narrow the terminator falloff, and add terrain relief shading from the existing `terrainFbm` height (normal from finite differences) so ridges catch light near the terminator. That's where the eye should go.
3. **Rim light** on the dark limb from the atmosphere, cool-shifted within the palette (see Part 3). It separates the dark side from the background.
4. **Surface particles get a hierarchy.** Two-tier size and brightness: ~92% small, dim grains following the lighting; ~8% larger glints that only appear on lit ridges and near the terminator and that twinkle on the existing glint channel. The limb ring of dense grains becomes thinner and brighter.
5. **Body texture contrast.** Raise local contrast of the body albedo (maria vs highlands) by about 1.5×, in lightness only, so the face has readable large shapes at every rung.

## Part 3: Colour roles

Today the cover colours are mixed in RGB into everything, which is where the mud comes from. Assign roles in OKLCH instead (at build time if the palette is precomputed, otherwise once per item at load; never per frame). **The source palette is the section's authored palette when one exists, otherwise the cover palette.** Roles shape lightness and chroma within that palette; they never replace an authored colour with a cover colour. If an authored palette can't meet the separation rule, report it with the section and time for Brian to review rather than silently correcting it:

| Role | Source | Lightness | Chroma | Used for |
|---|---|---|---|---|
| deep | darkest cover tone | 0.08–0.14 | ≤ 0.04 | background, nebula, dark side |
| body | most neutral mid tone | 0.35–0.55 at full light | ≤ 0.06 | moon albedo |
| key | warmest or most saturated tone | 0.75–0.90 | source chroma, floor 0.08 | lit-side highlights, glints, rings' front |
| air | coolest tone | 0.60–0.75 | floor 0.06 | atmosphere rim, aurora |

- **Separation rules.** Background hue must differ from the body by ≥ 25° or by ≥ 0.06 in chroma; if the cover can't give that, push the background toward a darker, less saturated version of `air`, and say so in the build log. Figure/ground lightness contrast at rung 3 must be ≥ 3:1 (inside disc vs background annulus).
- **No RGB mixing between roles.** Blend in OKLab, and only within a role's range.
- Monochrome covers ("Roundy DN"): accept grey roles, but keep the `key` role warm or cool by ±15° hue from neutral so highlights still have a temperature. Report which tracks hit this fallback.
- Minor locator shifts (F2) rotate which cover tone fills `key` and `air`, not the body, so colour changes read on the highlights.

## Part 4: Atmosphere and limb

1. Replace the regular aurora curtains with **irregular** ones: sum two incommensurate frequencies plus slow noise along the angle, so no harmonic dominates. Acceptance: limb-uniformity FFT energy at harmonics 10–16 drops by ≥ 60% vs baseline.
2. Fix or remove the dust clumps below the lower limb (find which cohort makes them; Roundy DN frame at the time in Brian's screenshot is the reproduction).
3. **Background depth.** Reuse the existing organic background field (`uOrganic`, authored as `background` per section) rather than adding a nebula. Where a section authors no background, the default is a very faint field in the `deep` role that brightens slightly with rung. Whatever the source, the background must stay ≥ 3:1 darker than the moon's body, so tint it toward `deep` and cap its lightness rather than letting it wash over the globe; report any authored section that hits the cap.
4. Atmosphere glow width follows rung (thin at 1, generous at 5), so the halo is part of the arc rather than constant.

## Part 5: Exposure and the top of the arc

1. Keep the ladder's darkness at rungs 1–2 but make sure **the peak has real highlights**: at PEAK, p99.5 luminance ≥ 0.85 and 0.3–2% of pixels above 0.85 (lit ridges, glints, ring front, signature). At rung 1, under 0.1%.
2. Check the tone-mapping curve: if highlights compress before they can reach that, lift the bloom threshold or reshape exposure (`lens exposure .5 + .5 × light`) so rung 5 reaches the shoulder and rung 1 sits low on the toe. Record the final curve in DECISIONS.
3. Re-measure the F2 rung table with the new look; rung 5 / rung 1 mean luminance stays ≥ 3×, and the ambient reference (Robitussen) rungs 1–3 stay at or below its old off baseline.

## Part 6: Composition

1. **Framing per rung, for unauthored poses only.** Sections with an authored pose (all of Outhere's are pose 0) keep it. Rung 1–2: the moon smaller (about 0.75× today) and offset toward a third (left or right per release seed), leaving space. Rung 3: centred, today's size. Rung 4–5: closer (1.12–1.2×), and at PEAK the camera may push to 1.25× over the build and settle back after. Moves happen only through the existing major-entry transition (3 s eases), never on minors.
2. Text exclusions (D-048) and the D-086 title/signature placement still win: an offset never pushes the moon under text. On phones, keep it centred and only scale.
3. Reduced motion: framing changes become instant cuts at section boundaries, with no camera travel.

## Part 7: Review set for Brian

For each of Parts 1, 3 and 6, produce a side-by-side sheet (baseline vs default vs the main variant) and 8 s clips around a major entry and the peak for Ehten, Rathmore Lawn, Outhere and Roundy DN. Put them in `artifacts/look/review/` with an empty table (better? worse? why?). Ship the recommended defaults behind `?look=1` (and `?look=0` for the old look) until Brian approves; then make them the default in a separate commit.

---

## Acceptance

- Rings: one tilt, no journey growth, front arcs never brighter than 35% of the outside brightness over the disc, playhead reads as part of the system (stills prove it).
- Figure/ground contrast ≥ 3:1 at rung 3 on every reference track; background hue/chroma separation rule met or the fallback reported.
- Limb FFT energy at harmonics 10–16 down ≥ 60%; no clumps below the limb on Roundy DN.
- PEAK highlight targets met; rung 1 highlight share < 0.1%; rung 5 / rung 1 mean luminance ≥ 3× on every reference track; Robitussen rungs 1–3 not brighter than its off baseline.
- Paused-seek bug (Part 0a) fixed, with displayed-frame evidence at every Outhere seek time listed there, paused and playing, plus Back to list/re-entry, desktop and narrow mobile, resize, reduced motion and a quality change.
- Every authored look (Outhere, Electro, Monica3) still renders its authored palette, pose, opt-outs and build ramp: before/after stills per section, side by side.
- Continuity probe: zero visible teleports on the Plan E matrix plus framing moves; seeks reproduce identical frames.
- GPU ≤ +0.8 ms (paired, interleaved), no new passes, framebuffers, draw calls or per-frame allocations.
- `npm test` (with `MIX_PYTHON=/usr/local/bin/python3.11`), `npm run check` and `npm run build` pass.

## Report (`docs/archive/CODEX-LOOK.md`)

1. Baseline vs final contact sheets and the metric table.
2. Part 0a: the paused-seek cause, the fix and its evidence.
3. Ring route taken for the playhead, and the variant clips.
4. Colour-role table per reference track, with fallbacks hit.
5. Exposure curve and the re-measured rung table.
6. GPU before/after and the continuity summary.
7. DECISIONS entries, PROPOSED first.
8. What wasn't done or verified. Don't call anything better looking from metrics alone: the review set is for Brian's eye. Don't claim a command passed unless you ran it and saw it pass.

## Out of scope

New effects or signatures, Plan C2/C3, instrument layers, the globe/places work, video, catalogue reanalysis, changes to locator parsing or the ladder's musical rules, editing authoring files or generated storyboards, publishing or deploying, resyncing Roam.
