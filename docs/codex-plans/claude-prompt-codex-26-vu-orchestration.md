# Codex plan 26: Vũ orchestration — more sections, and one visual score for the whole album

_Written by Claude, 2026-11-21, for Brian, from his screenshot of the plan 25 workbench on Kohnut Charm (5:06, four sections: 0:00, 0:39, 1:58, 2:52, all "No saved look"): "section 1 and section 2 look similar, but why are there only 4 sections? I want you to orchestrate the visuals throughout the Vũ album." Revised the same morning after reading the code and the analysis data._

Builds on plan 18 (album table, rules 1–5, shot cards), plan 21 (faces, depth), plan 22 (rain and line presets), plan 24 (Outhere opener, stillness probe) and plan 25 (workbench, wave ladder W0–W5, fractal, rules 6–7, Outhere and Sometimes Rain++ worked examples).

---

## Why the screenshot looks like that (checked in the code)

1. **The sections are detected, not authored.** The workbench (`scripts/weather-workbench.mjs`) shows `story.sections` from the track's analysis storyboard and labels them "Section N" when there's no locator name. Those sections come from `song_boundaries()` in `scripts/analyze-local-track.py`: novelty peaks at least `duration / 8` apart (12–45 s), kept **only if they're in the top quartile of the novelty curve**, at most 10. So it isn't a cap of 4. The threshold only lets through the 2–4 biggest changes in a song.
2. **What that gives Vũ today** (selected renders, detected boundaries):

| Track | Selected render | Sections now | Boundaries | Longest section |
|---|---|---|---|---|
| Outhere | Outhere_DN2 (1:44) | 7 (authored) | 8, 16, 40, 64, 80, 96 | 24 s |
| Kohnut Charm | kohnut charm (kohlanta)_cm26 (5:07) | 4 | 39, 118, 172 | 2:15 |
| Cloud Again | cloudagain_cm26_safe (5:07) | 4 | 22, 124, 190 | 1:57 |
| Sometimes Rain++ | sometimes rain++_dn1_SAFE (4:32) | 5 | 35, 86, 133, 167 | 1:45 |
| Roundy DN | roundy123_dn1 (3:57) | 3 | 49, 129 | 1:48 |
| Eve | eve (Seoul) (6:00) | 5 | 48, 132, 199, 263 | 1:37 |
| Atlya | atlya2_dn_mycm (7:09) | 5 | 45, 183, 320, 367 | 2:18 |
| AiMB | NIMAH GONE_dn_creep_dn3 (4:11) | 4 | 34, 76, 202 | 2:06 |
| Sa Pa | AMBO_X1s21_cm26_SAFE (7:33) | 3 | 125, 284 | 2:49 |

40 sections across the album, and every track except Outhere has at least one section longer than 1:30. Sa Pa, the closer, has three.

3. **Brian's locators are being thrown away.** `docs/locator-convention.md` only reads names with a prefix (`== name` for a major, `~` for a minor, `PEAK`, `@arc`, `@sig`). "Working names without a recognised prefix are ignored." Brian names locators in plain words, so almost all of them are dropped and detection takes over. The linked sets already hold plenty: Cloud Again 9 ("getting weird", "a bt more bangin"…), Sometimes Rain++ 9 ("drums leave, best part of song prbablty", "bass arrives"…), Roundy 10 ("swirls coming in", "SWELLbird"…), AiMB 8 ("MYSTEERIOUS AND OMINOUS", "BASSBREAK"…), Sa Pa 12 ("bells going mental", "its a wall of noise", "rain comes in, first sign of vupad"…). Outhere is the only track that uses them, because its authoring file was made by hand.
4. **Some songs point at the wrong set or render** (checked against `TRACKS I WILL RELEASE/giggin`):
   - **Kohnut Charm**: the studio links it to `kohnut charm (kohlanta) - end.als` (January, locators `end` and `creeep`), not the `_cm26` set with "the sun arrives", "blurry", "4455", "BEATUTY", "RELAESE THE SUN". A new render, `kohnut charm (kohlanta)_cm26..mp3`, landed today (21 Nov, 08:51) and isn't picked up yet. The site plays the 18 Nov `_cm26...mp3`.
   - **Outhere**: the selected file is a copy inside `Outhere_DN2 Project/Samples/Imported/` (16 Oct). The newest render is `Outhere_DN2x_SAFECM261` (7 Nov).
   - **Eve** (`NEW`, `END`) and **Atlya** (none) have no useful locators in their linked sets.

5. **Sections 1 and 2 look the same** because neither has a saved look, both sit at the bottom of the inferred ladder (rung 1–2, where light, chroma and glints are damped), and both fall in the same act. Saved weather looks only render when a section has one.
6. **Kohnut Charm's length is settled.** All `_cm26` renders are 5:07 (156 bars at 122 bpm). The release plan's 9:42 is the old `- end_dn` render.

## Part A — Enough sections to orchestrate

0. **Read Brian's locators as they are.** Change the convention so a plain locator name is a **major** by default (its name becomes the section label), keeping `~` for minors and `PEAK`, `BREAK`, `@arc`, `@sig` as before. Merge plain locators closer than 8 s to each other (keep the later name), and drop duplicates and pure numbers when they sit inside 4 s of another locator (Cloud Again has `5`, `5`, `33`, `34`). Locator text also goes to the score as a section note, so words like "rain comes in", "drums leave", "break", "wall of noise", "mental" can steer the look (rain on, face thins, storm, wilder). Record it as a PROPOSED change to the locator convention with the before/after section counts per Vũ track. Then:
   - Relink Kohnut Charm to its `_cm26` set and pick up today's render, Outhere to `Outhere_DN2x_SAFECM261`, via `studio-manage refresh` and the rename-safe project switch (dry run first, report, then apply).
   - Re-read locators and re-analyse every Vũ track whose set or render changed.
   - Only tracks still short of sections after this (Eve, Atlya) go to step 1.
1. **Split long detected sections.** Keep `song_boundaries()` as it is (its boundaries are the strong ones). Add a second pass that runs on the existing `score.json` bands, so no re-analysis is needed: split any section longer than 50 s at its strongest internal change (band balance or onset density over a 4 s window), snapped to a bar line, repeated until every section is 30–50 s. Never shorter than 16 s. Mark them `source: inferred-split`. Locators always replace them through the plan 18 re-anchoring (kept / moved / orphaned / new).
2. **Name them by act, not number**: Motif 1, Motif 2, Develop 1… (from the plan 25 four-act template), so the strip reads like a song. Locator names still win.
3. **Split here / Merge** in the workbench strip: Split adds a section at the playhead (bar-snapped, `source: manual`), Merge joins a section into the previous one. Both write the track's authoring file with the usual atomic write and last-good copy, so Brian can shape sections without opening Ableton. Locators still win when they arrive.
4. **"Same as previous" check.** Two adjacent sections must differ in at least two of: lines preset or stage, rain preset, mist, face, palette lead, rung. Otherwise the strip shows an amber "same as previous" badge (rule 8 below).

Target section counts (about one per 40 s): Outhere 7 (authored), Kohnut Charm 7, Cloud Again 7, Sometimes Rain++ 6, Roundy 6, Eve 9, Atlya 10, AiMB 6, Sa Pa 11. Total 69.

## Part B — The album score

### The story

Vũ means rain. The album is one weather cycle over one planet: a dry, dark world (Outhere), a journey along its rivers and coast (Kohnut Charm), clouds gathering (Cloud Again), the rain arriving (Sometimes Rain++), a storm (Roundy), a wet night city (Eve), the soaked aftermath (Atlya), heat and embers rising (AiMB), and a closer where every element comes back at once and then exhales (Sa Pa).

**Album depth.** Like plan 21's depth inside a song, the album has its own depth: early tracks use the lower wave stages and faces, the middle unlocks more, and Sa Pa is the only track that reaches everything at full strength. Watched in order, the album keeps getting further out.

### One line per track

| # | Track | Rain and air | Lines family (highest stage) | Faces (open → reveal) | Peak / signature | Fractal | Ending |
|---|---|---|---|---|---|---|---|
| 1 | Outhere | Dry. Mist only at the end | Exhale (W5, brief) | Terrain → veins | soft at bass (if approved) / none | Brief, at bass | Exhale (slot 1) |
| 2 | Kohnut Charm | Dry. Veil foreshadow in the last 20 s | Rivers off the edge (W3) | Veins → contours | full / river | none | Light return, settle to rung 2 |
| 3 | Cloud Again | Mist builds, no rain until the last 20 s | Interference, faint (W3) | Bands → vortex (a storm eye) | soft / corona | none | Darkens, veil starts |
| 4 | Sometimes Rain++ | Veil throughout, heavier mid, surface hits | Wake (W5, soft) | Ripples | soft / rain | Short, soft (plan 25 5b) | Rain thins to mist |
| 5 | Roundy | Veil fades, storm wall at the peak | Prism, mono fringes (W3) | Cells → cells + mandala | soft / storm | none | Storm passes off frame |
| 6 | Eve (Seoul) | Lens drops on the glass, veil behind | Wake, light trails one side (W4) | Night lights → iridescence → X-ray | full / corona | none (W4 petals) | Exhale (slot 2), dark |
| 7 | Atlya | After the rain (mist), weeping | Rivers, slow (W3) | X-ray → veins | soft / river | none | Light return |
| 8 | AiMB | Ash and embers rising | Prism, warm (W4) | Contours | soft / storm | none | Inhale: lines contract, embers thicken into Sa Pa |
| 9 | Sa Pa | Veil → falling in → storm wall → after the rain | All families in turn, recap (W5 full) | Ripples → cells → vortex + mandala | full / rain | Full, longest | Exhale (slot 3), fade to dark |

Checks: lines families never repeat on adjacent tracks and no family is used more than twice (Sa Pa's recap is exempt and says so). Tier-3 faces are unique except Sa Pa's recap (vortex, with mandala added). Exhale endings on 1, 6 and 9, never adjacent (rule 7; this changes Kohnut Charm's ending from the plan 25 proposal to a light return). Fractals on 1, 4 and 9 (rule 6, as plan 25 proposed). Full peaks stay Kohnut Charm, Eve and Sa Pa (rule 1).

### Handovers (the crossfade between tracks)

| From → to | What carries across |
|---|---|
| Outhere → Kohnut Charm | Silhouette and relaxed circular lines become Kohnut's W0 ring. Veins stay faintly lit on the dark side |
| Kohnut Charm → Cloud Again | Veil rain from Kohnut's last 20 s fades out as Cloud Again's mist comes up. Clouds before rain |
| Cloud Again → Sometimes Rain++ | Key light low, near silhouette, veil already falling. Rain++ opens in the same veil |
| Sometimes Rain++ → Roundy | Rain thins but doesn't stop. Palette crossfades to Roundy's mono |
| Roundy → Eve | Storm passes, lines relax. Eve opens dark with lens drops already on the glass |
| Eve → Atlya | Exhale into silhouette. Atlya opens in after-the-rain mist, X-ray glow inside the dark disc |
| Atlya → AiMB | Mist clears, first embers rise from the lower limb |
| AiMB → Sa Pa | Embers and contracted lines (inhale) release into Sa Pa's first veil. The only handover that rises |

Rule 4 (handover ≤ 2 rungs) holds: every track ends at rung 2–3 and opens at rung 1–2.

### Section scores

Times in **bold** are detected boundaries today. Other times are where the Part A split is expected to land. Once Part A step 0 reads Brian's locators, each row re-anchors to the nearest locator, takes its name, and a locator note that clearly says otherwise (for example "rain comes in", "break", "bass arrives") wins over the row's look. Where locators give more sections than rows, the extra sections take the look of the row they fall in, stepped one notch (rule 8). Rung is the plan 18 ladder with plan 21's inferred-ladder fixes. Gestures are plan 25's one-shots, at most 8 per track and at least 20 s apart. Every row differs from the previous in at least two looks (rule 8).

**1 · Outhere (1:44, authored sections).** Use the plan 25 Part 5 table as written. Album additions: no rain anywhere (the world before the rain), mist rises only under `volumnedown`, and the final state (silhouette, relaxed circles, `c` back to 0) is what Kohnut Charm picks up. If Brian keeps Outhere as overture instead of hook, drop the bass Mandelbrot moment and use W4 petals; the fractal slot then moves to Kohnut Charm's peak.

**2 · Kohnut Charm (5:07).** Slow-build, full peak, river signature.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | Rivers W0, ring hugging the limb | off · off | Terrain, faint veins on the dark side | 2 | — |
| Motif 2 | **0:39** | W1, a line peels off every bar | off · off | Veins grow (tier 1, low) | 2 | 0:39 first wavefront |
| Develop 1 | ~1:18 | W2, lines bend and flow | off · light | Veins brighter, lead tone key | 3 | — |
| Develop 2 | **1:58** | W2 → W3, rivers off the edge: face veins carry past the limb | off · light | Veins + river glow | 3 | 1:58 arrival wave |
| Reveal 1 | **2:52** | W3 inhale: lines contract, pulses speed up | off · off | Veins → contours (coastline iso-lines), noise-mask spread | 4 | build lead into the peak |
| PEAK | ~3:37 | W3 current, restrained prism split | off · off | Contours + veins, full | 5 | river signature full, arrival wave |
| Return | ~4:20 | Lines relax, no silhouette | veil fades in for the last 20 s · off | Contours held at half strength | 2 | 4:46 first drops catch the limb |

**3 · Cloud Again (5:07 safe version; re-time if Brian picks the 7:13).** Rise-fall, soft peak, corona.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | W0 ring | veil fades out over 15 s · low | Terrain | 2 | — |
| Motif 2 | **0:22** | W1 interference, second family at 0.2 | off · rising | Bands begin (tier 1) | 2 | 0:22 first wavefront |
| Develop 1 | ~1:03 | W2, second family 0.4 | off · medium | Bands shear with the mid band, lead tone air | 3 | — |
| Develop 2 | **2:04** | W2 inhale, light dims while the face strengthens (clouds darken) | off · medium | Bands thicken | 3 | build lead |
| PEAK | **3:10** | W3 interference shimmer | off · medium | Vortex: a storm eye forms at the lit centre | 4 | corona at reduced strength |
| Return 1 | ~3:50 | Lines slow and thin | off · heavy | Vortex at half strength, still turning | 3 | — |
| Return 2 | ~4:30 | Lines relax | veil starts for the last 20 s, lit on the limb · heavy | Bands, dimming | 2 | 4:48 first drops |

**4 · Sometimes Rain++ (4:32).** Use the plan 25 5b table and its six gestures as written (its times already match the detected boundaries 0:35, 1:26, 2:13, 2:47). Album additions: face is **ripples** throughout (rain landing on water), with sources launched by section hits, and **surface hits** if plan 22 kept them. The reveal runs at soft strength so Sa Pa's fractal stays the biggest. Ending: rain thins to mist but a light veil carries into Roundy.

**5 · Roundy (3:57, mono palette).** Compact and rhythmic, soft peak, storm.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | Prism W1, thin silver fringes | veil from Rain++, thinning · off | Terrain | 2 | — |
| Motif 2 | **0:49** | W2, line phase steps on beats | light veil · off | Cells begin, breathing on the kick | 3 | 0:49 wavefront |
| Develop 1 | ~1:29 | W2 → W3, pulses run outward on bars | off · off | Cells, edges glowing | 3 | — |
| Develop 2 | **2:09** | W3 inhale | storm wall gathers at the frame edge, low · off | Cells split ×2 across the build | 4 | build lead |
| PEAK | ~2:45 | W3 full prism | storm wall sweeps, lightning inside the cloud layer · off | Cells + mandala (6-fold, slow, beat-locked) | 4 | storm at reduced strength |
| Return | ~3:20 | Lines relax | storm wall passes off frame · low | Cells hold, mandala unfolds | 2 | 3:40 last lightning far away |

**6 · Eve (Seoul) (6:00).** Night-city midpoint, full peak, corona, Exhale ending.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | off | lens drops, a few, slow · off | Terrain, night side turned to camera | 1 | — |
| Motif 2 | **0:48** | Wake W1, light trails on one side | lens drops · off | Night lights appear (warm clusters) | 2 | 0:48 wavefront |
| Develop 1 | ~1:30 | W2 | lens drops + veil behind · off | Night lights densify, twinkle on the hi-hats | 2 | — |
| Develop 2 | **2:12** | W2 → W3, pulses along the trails | veil · off | Night lights + faint veins between them (streets) | 3 | 2:12 arrival wave |
| Develop 3 | ~2:45 | W3, trails brighten | lens drops, more · off | Lead tone rotates key → air | 3 | — |
| Build | **3:19** | W3 inhale | veil heavier · off | Iridescence spreads by noise mask from the lit centre | 4 | build lead |
| PEAK | ~3:51 | W4 petals on the trails (no fractal) | lens drops catch the neon · off | Iridescence full (neon oil slick) | 5 | corona full, arrival wave |
| After | **4:23** | W4 held, slower | veil · low | X-ray: the planet goes translucent, core glow | 3 | — |
| Exhale | ~5:20 | Exhale all round | rain stops · low | X-ray dims, silhouette | 2 | 5:50 last light leaves the limb |

**7 · Atlya (7:09).** Drift after the midpoint, soft peak, river. The quietest stretch of the album, but never still: weather does the moving.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | off | after the rain · heavy | X-ray glow inside the dark disc | 1 | — |
| Motif 2 | **0:45** | Rivers W0 | after the rain · heavy | X-ray, terminator sweeps on | 2 | — |
| Develop 1 | ~1:31 | W1 | weeping (planet drips into space) · medium | Terrain returns through the X-ray | 2 | 1:31 wavefront |
| Develop 2 | ~2:17 | W2 | weeping · medium | Veins (tier 1) | 2 | — |
| Develop 3 | **3:03** | W2, lead tone air | off · medium | Veins, lead tone air | 3 | — |
| Reveal 1 | ~3:49 | W3 rivers off the edge | weeping, light · low | Veins + river glow | 3 | build lead |
| PEAK | ~4:34 | W3, long slow pulses | off · low | Veins full, X-ray core returns faint | 4 | river at reduced strength |
| After | **5:20** | W3 slower | off · medium | Veins at 0.6 | 3 | — |
| Return 1 | **6:07** | W2 | after the rain · medium | Veins dim, X-ray edge | 2 | 6:07 wavefront |
| Return 2 | ~6:38 | Lines relax | mist clears · low | Terrain with traces of veins | 2 | 6:55 first ember on the lower limb |

**8 · AiMB (4:11).** Lift before the close, soft peak, storm. The only track that ends higher than it starts.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | Prism W1, warm | embers, sparse · off | Terrain | 2 | — |
| Motif 2 | **0:34** | W2 | embers · off | Contours begin, scrolling upward | 2 | 0:34 wavefront |
| Develop | **1:16** | W2 → W3 | embers, more · off | Contours + second offset field (moiré) | 3 | — |
| Build | ~1:58 | W3 inhale | embers rise faster · off | Contours tighten | 4 | build lead |
| PEAK | ~2:40 | W4 petals, warm prism | embers burst then settle · off | Contours full | 4 | storm at reduced strength |
| Lift | **3:22** | Inhale again: lines contract toward the planet | embers thicken · off | Contours hold | 3 | 3:52 long inhale into Sa Pa |

**9 · Sa Pa (7:33).** Closer and the album's biggest moment. Out there intensity (plan 21). Full peak, rain signature as a callback, the full fractal, Exhale ending. Every element of the album returns once, in album order. Its detected boundary at 4:44 is the peak.

| Section | From | Lines | Rain · mist | Face | Rung | Gesture |
|---|---|---|---|---|---|---|
| Motif 1 | **0:00** | Exhale-style ring, W0 (callback to Outhere) | veil · off | Terrain | 2 | — |
| Motif 2 | ~0:42 | Rivers W1 (Kohnut) | veil · off | Veins | 2 | 0:42 wavefront |
| Develop 1 | ~1:23 | Interference W2 (Cloud Again) | veil · medium | Bands | 3 | — |
| Develop 2 | **2:05** | Wake W2 (Rain++) | falling in · low | Ripples | 3 | 2:05 arrival wave |
| Develop 3 | ~2:45 | Prism W3 (Roundy, AiMB) | falling in · low | Cells | 3 | — |
| Build | ~3:25 | W3 inhale, all families thin together | falling in, heavier · off | Cells split, noise-mask front glowing | 4 | build lead |
| Reveal | ~4:05 | W4 petals, c travelling the cardioid | storm wall gathers · off | Vortex | 4 | 4:05 first scallops |
| PEAK | **4:44** | W5 full: Julia field + external rays | storm wall + lightning, then the rain signature | Mandelbrot moment on the face, full zoom; vortex + mandala around it | 5 | rain signature full, arrival wave, push into the zoom |
| After | ~5:25 | W5 held, zoom closing into terrain | after the rain · medium | Vortex + mandala at 0.6 | 3 | — |
| Return | ~6:05 | W4 → W3, lines open all round | after the rain · heavy | Deepest face held at reduced strength | 3 | 6:25 one last wavefront |
| Exhale | ~6:50 | Exhale, lines drift away and keep drifting after the music ends | rain recedes · fades | Silhouette, c back to 0 | 2 → 1 | 7:20 the limb goes out last |

### Album rules (add to the plan 18 and plan 25 rules)

8. **Different from the previous section**: adjacent sections differ in at least two of lines preset or stage, rain preset, mist, face, palette lead, rung.
9. **Album depth**: highest wave stage per track never exceeds the closer's (W5 full only on Sa Pa). Soft peaks cap W5 at reduced strength.
10. **Weather continuity**: rain state at the end of track N matches the start of N+1 within one step (off · veil · heavier · storm). Breaches show in amber on the board.

## Part C — Getting the score onto the tracks

1. Store the score as data, not code: an `orchestration` block in `album-vu.json` (per-track lines family, rain story, faces, ending, handover) and per-section looks written through the plan 25 Part 0 save path into each track's cards (`weather` field, plus face pins from plan 21), all with status **draft** and `source: score`.
2. **Apply album score** button in the workbench and the board, with a dry run first that lists what would change per track. It writes only cards with no look or a draft look. Looks-right and redo cards are never touched (byte-identical).
3. When a section is split, merged or re-anchored, its score look moves with it. A new section inherits the look of the section it was split from, stepped one notch along the act (stage up or lead tone rotated) so rule 8 holds.
4. Anything plan 21, 22 or 25 reviews killed (a face, a rain preset, a line preset) is replaced by its nearest kept neighbour. Report every substitution.
5. **Watch the album** (plan 18 C7) plays all 9 in order with crossfades and the score applied. Add a handover view: the last 20 s of N and the first 20 s of N+1 for all 8 handovers, back to back.
6. All of it renders in dev only (lab, /unreleased, board), as plan 25 Part 0. Nothing goes public until Brian approves a track.

## Prompt

```
Read docs/codex-plans/claude-prompt-codex-26-vu-orchestration.md (this plan is the spec; its tables are the expected data),
docs/codex-plans/claude-prompt-codex-25-waves-and-fractals.md, -24-first-impression.md, -22-rain-and-outflow-lab.md,
-21-faces-and-depth.md and -18-vu-storyboard.md, CODEX-WAVES.md, CODEX-WEATHER.md, docs/archive/CODEX-FACES.md,
docs/archive/CODEX-STORYBOARD.md, DECISIONS.md (D-114 onward), scripts/{weather-workbench,weather-authoring,
album-storyboard,analyze-local-track.py,analyze-local-tracks,build-storyboards,storyboard-draft,locators,
studio-library}.mjs, src/components/stage/{storyboard,arc-ladder,section-look,signatures,weather-cards,
runtime,params}.ts, .local-tracks/authoring/*.json and album-vu.json. Build on the working tree; don't revert
or reformat unrelated changes. Record decisions as the next D-1xx entries, PROPOSED first. Never edit, move or
delete .als or audio files. Source cards and looks-right cards stay byte-identical. Commit after each part
that passes `npm test` (MIX_PYTHON=/usr/local/bin/python3.11) and `npm run check`. Publish and deploy nothing.

0. If plan 25 Part 0 (the workbench and per-section save) isn't committed, finish it first.
1. Part A step 0 first: plain locator names as majors (PROPOSED convention change, tests in the shared
   locator grammar fixture), relink Kohnut Charm and Outhere (dry run, then apply), re-read locators and
   re-analyse changed tracks, report section counts per Vũ track. Then the split pass over existing
   score.json data, only for sections still too long (no re-analysis; song_boundaries() unchanged),
   30–50 s sections, ≥ 16 s, bar-snapped, source inferred-split; act names; Split here / Merge in the
   strip; the "same as previous" badge. Re-anchoring keeps working; test it with a synthetic track that
   gains locators. Report section counts before/after for the 9 Vũ tracks against the plan's table.
2. Part B: rules 8–10 in the generator and board (amber, overrides need a reason). Encode the album table,
   handovers and section scores as data. Snap each row to the nearest section start after the split and
   report any row that lands more than 10 s from its listed time.
3. Part C: orchestration block, Apply album score with dry run, draft-only writes, split/merge inheritance,
   substitutions for killed effects, handover view in Watch the album, dev-only rendering.
4. Evidence: the stillness probe (plan 24) over all 9 tracks with the score applied; the album sheet
   (one still per section); the 8 handover clips (40 s each, desktop, with audio); GPU at the heaviest
   section of each track; photosensitivity check at Roundy's and Sa Pa's peaks. `npm test`,
   `npm run check`, `npm run build`.
5. Report in CODEX-ORCHESTRATION.md: section counts before/after per track, rule warnings, substitutions,
   anything not done or not verified, and an empty review table (per track: keep / tweak / redo), then
   STOP. Don't claim a command passed unless you ran it and saw it pass. Don't call anything better
   looking from metrics alone.
```

## Brian's part

1. Cloud Again: 5:07 or 7:13? The score is timed for the 5:07 that's selected now.
2. Once Part A lands, open Kohnut Charm in the workbench: it should show about 7 sections. Split or merge where your ear disagrees. Locators in Ableton still beat all of this.
3. Press Apply album score, then Watch the album once end to end. Note the tracks that feel wrong, not the sections.
4. Then go track by track in the workbench: play with saved looks, tweak the look on any section that's off, mark looks-right.
5. Last, the handover view: fix only the joins.
