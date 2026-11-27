# Codex plan F: Locator convention, importer, and the arc ladder

_Written by Claude, 2026-11-06, for Brian. Run **after Plan E** (continuity) has been accepted, because it depends on the stream membership fix and the authoring files from Plan E Part 4. F1 can start as soon as the convention below is agreed, since Brian authors locators in Ableton while going through the production checklist._

## Why

Locator-driven colour changes are the most effective thing so far, but songs still feel underwhelming. Every section uses the same vocabulary at similar strength, quiet passages aren't quiet enough to give loud ones headroom, and no gesture is held back for the peak.

The fix is a **rule-based escalation ladder** driven by a small amount of authored structure. Brian marks structure only, in Ableton, during his per-song production checklist. The system turns that structure into an arc. No per-song look tuning: structure survives future renderer changes, and hand-tuned looks don't.

Time scales and the channels they own:

| Scale | Source | Channel | Moves particles? |
|---|---|---|---|
| Song arc | `@arc`, `PEAK`, intensities | Which rungs of the vocabulary are unlocked | — |
| Major section | `==` locators | Stream burst, new palette state, camera | Yes (through Plan E membership/fade only) |
| Minor | `~` locators | Colour shift within the current palette | No |
| Beat/bar | Score onsets | Glints, sparkle | No |
| Continuous | Energy curve + spectral brightness | Glow, rim, atmosphere, colour temperature | No |

---

## The locator convention (v1)

Brian writes these as Ableton arrangement locator names. Tokens are case-insensitive. Anything that doesn't start with a recognised prefix is **ignored** (and listed in the report), so existing working locators don't need cleaning up.

| Locator name | Meaning |
|---|---|
| `== <name>` | **Major** boundary: new section starts here |
| `== <name> 4` | Major with an intensity override, 1–5 (trailing integer) |
| `== <name> BREAK` | Major that starts a break: streams stop, palette desaturates or goes amber, dust settles |
| `== <name> PEAK` or `PEAK` alone | The peak (exactly one per song). Standalone `PEAK` marks the peak moment inside the current section |
| `~ <name>` | **Minor**: colour shift within the palette, no motion |
| `@arc <shape>` | Song-level arc shape (anywhere, usually bar 1): `rise-fall` (default), `slow-build`, `two-peak`, `plateau`, `fade` |
| `@sig <kind>` | Override the peak signature: `storm`, `rain`, `river`, `corona`, `none` |
| `... # text` | Everything after `#` is a comment |

Examples: `== Intro`, `== Drop 5 PEAK`, `== Breakdown BREAK`, `~ pads in`, `~ vocal # check timing`, `@arc slow-build`.

**Validation rules** (errors block compile; warnings don't):

- Error: more than one `PEAK`; intensity outside 1–5; unknown `@arc`/`@sig` value; two majors within 4 s.
- Warning: no `PEAK` (the build infers it from the score and says so); majors closer than 15 s; a minor within 2 s of a major (it will merge into the major); fewer than 2 majors; `BREAK` on the first section.
- The first section always starts at 0 even without a locator.

---

## F1 (ableton_manager / Roam Studio): parse locators, check, publish

```
Read CLAUDE.md (SQLite migration rules: back up samples.db first, never RENAME/DROP tables with FK CASCADE),
docs/showcase-publishing-contract.md, and the existing section_times / section_times_source handling in
albums_ready.py and core/section_analyzer.py. There are uncommitted changes in the working tree; build on them,
do not revert or reformat them. Functions ≤50 lines; blocking work via asyncio.to_thread.

Goal: Brian marks song structure as Ableton locators using a fixed naming convention. Roam Studio reads them
from the song's .als, validates them, gives Brian immediate feedback, and publishes the structure in the feed.

The convention (v1) is defined in the "locator convention" section of this plan; implement exactly that grammar.
<paste the convention table and validation rules here>

1. Parser: core/locators.py, pure functions.
   - Read the .als (gzipped XML). Locators live under Arrangement/Locators (Time in beats, Name).
   - Convert beats to seconds through the full tempo automation map of the master track, not a single BPM.
     Test against a synthetic .als with a tempo change.
   - Parse names into {t, beats, kind: major|minor|peak|arc|sig|ignored, name, intensity?, break?, peak?}.
   - Return parsed items, errors, warnings and ignored names. Never raise on unknown names.
2. Which .als: use the song's linked Ableton project. If several .als files exist, prefer the one whose name
   matches the song title, else the most recently modified, ignoring Backup/. Record its path hash and
   content sha so a re-render with moved locators is detected.
3. Offset check: if the published render doesn't start at arrangement time 0 (export start ≠ 0), shift by the
   export start when it can be determined, otherwise warn. Report the duration mismatch between the last
   locator and the render.
4. CLI for the checklist: `python3.11 -m ableton_manager.core.locators <file.als> [--json]` prints the parsed
   structure as a readable timeline (mm:ss.mmm, kind, intensity, flags), errors and warnings. This is what
   Brian runs after marking a song, so the output must be short and scannable.
5. Storage (additive migration): songs.locators_json TEXT, songs.locators_als_sha TEXT. Majors become
   section_times with section_times_source 'locators', which outranks 'detected' and is outranked by
   'manual' edits made in the planner. Minor/peak/arc/sig are stored in locators_json.
6. Feed (_generate_showcase_json): per track add "structure": {"version":1, "majors":[{t,name,intensity?,break?}],
   "minors":[{t,name}], "peak": t|null, "arc": shape|null, "sig": kind|null, "source":"locators"}.
   Omit when the song has no convention locators. Additive only; bump nothing else.
7. Planner UI: a "Locators" line on the song detail with counts, errors and warnings, and a "Re-read from
   Ableton" button. Call _sync_showcase_if_published after writes.
8. Tests: grammar (every row of the table, comments, unknowns ignored, case), tempo-map conversion,
   validation rules, .als selection, precedence manual > locators > detected, feed field in both the JSON and
   the uploaded R2 object, re-read after locators move. Use synthetic .als fixtures generated in the tests.
9. Update docs/showcase-publishing-contract.md with the structure field and the convention (link to it).
```

**Note for the personalsite side:** the same grammar must be parsed for unreleased trials in `.local-tracks/` (Electro, Monica3). Copy the grammar test cases as a shared JSON fixture (`tests/fixtures/locator-grammar.json`, inputs → expected parse) into both repos so the two parsers can't drift.

---

## F2 (personalsite): the arc ladder

```
Read SPEC.md, DECISIONS.md (D-046, D-059, D-070, D-073, D-075, D-077, D-078, D-079, D-085, D-085-BUDGET,
D-DIRECTOR-001 and the Plan C/D/E entries), CODEX-CONTINUITY.md, src/components/stage/{compositor,section-look,
director,director-apply,section-hits,signatures,journey,storyboard,params}.ts, scripts/build-storyboards.mjs,
scripts/fetch-feed.mjs and the Plan E authoring schema. Build on the uncommitted working tree. Record
decisions as the next D-0xx entries. This plan adds no new effects: it decides which existing effects each
section gets.

1. Inputs. Read structure from (in precedence order): Brian's reviewed /cues edits > the Plan E authoring file
   for local trials > the feed's "structure" field > inferred sections. Parse local-trial locators with a JS
   port of the v1 grammar and pass the shared fixture tests/fixtures/locator-grammar.json.
2. The ladder (build time, scripts/build-storyboards.mjs → additive storyboard fields, ≤ 6 KiB):
   - Each major section gets a rung 1–5. Default from @arc:
       rise-fall:  climb by 1 per major up to the peak section (5), then step down
       slow-build: climb evenly from 1 to 5 across all majors before the peak, short release after
       two-peak:   climb to 4, drop to 2, climb to 5 at PEAK
       plateau:    reach 3 by the second major and hold; PEAK section 5
       fade:       start at 3–4, descend; PEAK may be early
     An authored intensity overrides the rung for that section. BREAK sections are rung 1 with break=true.
     The PEAK section is always 5. Never exceed 5 before the peak.
   - Rung → existing channels (one table in params.ts; tune in /sky; record final values in DECISIONS):
       rung 1: dark globe, sparse grains, palette held back (≈40% chroma), no stream
       rung 2: palette opens to ≈70%, first stream burst on entry (low strength), base glow on
       rung 3: full palette, stream burst medium, more surface glints
       rung 4: stream burst strong, camera closer, glow ceiling raised
       rung 5: full vocabulary; the peak signature (storm/rain/river/corona from @sig or the existing
               automatic choice) fires at PEAK and only there
     break: streams stop, desaturate ≈15% or amber (Plan D amber world), dust widens and slows.
   - Quiet headroom: rung 1–2 sections must sit visibly darker than today's default. Measure the mean
     rendered luminance per rung on the reference tracks and report it; rung 5 should be clearly brighter
     than rung 1 on every track, including ambient ones (whose absolute range is lower).
3. Minor locators: a colour shift within the current section's palette (rotate weighting between the
   cover-derived tones, or step colour temperature), committed on the nearest beat via the section-hit
   commit path, with no particle motion and no stream. A minor within 2 s of a major merges into it.
   Cap: one minor shift per 4 s.
4. Continuous layer (no particle motion, owned by the compositor's light channels):
   - glow/rim/atmosphere from the per-track normalised energy curve, asymmetric smoothing (attack ≈0.5 s,
     release 2–4 s), scaled by the section's rung.
   - spectral brightness → colour temperature: compute at build time from the 4 Hz score bands
     (high / (low+mid+high), normalised per track, smoothed over ~2 s) and store as a low-res curve within the
     storyboard budget. Brighter → cooler/whiter within the cover palette; darker → warmer. No new hues.
   - Volume slider/mute never dims the visuals (existing energy-not-volume decision).
5. Streams only through the Plan E membership/fade path. A stream burst on a major entry is a stream(t)
   ramp, never a position reassignment. Run the Plan E continuity probe on the reference tracks with the
   ladder on; zero visible teleports is an acceptance criterion.
6. Songs without convention locators: infer majors from the existing detected sections, infer PEAK from
   peakAt, use rise-fall, and mark the storyboard source 'inferred' so the /sky overlay shows it.
7. Tools:
   - `npm run arcs:report`: per track, the source (locators/inferred), arc shape, rung per section, peak time,
     minor count, warnings (no peak, peak in the first 20%, all sections same rung, break before first rise).
     Brian will run this alongside the checklist.
   - /sky timeline strip: sections coloured by rung, BREAK hatched, PEAK marked, minors as ticks, plus a live
     rung readout. `?ladder=0|1` for A/B against current behaviour.
8. Reference review: Electro and Monica3 (local trials), Ehten, Rathmore Lawn, one ambient track and one with
   a clear breakdown. Capture a 20 s clip around each major entry and the peak, ladder on and off, into
   artifacts/arcs/. Brian judges by listening; prepare an empty table (noticed? motivated? too much?).
9. Acceptance: every track with ≥2 majors shows ≥3 distinct rungs; the peak signature fires once and only at
   PEAK; rung 1 is measurably darker than today's default; ambient tracks' 8 s-window average light is no
   higher than before at rungs 1–3; zero visible teleports in the continuity probe; no new draw calls, passes
   or per-frame allocations; storyboards ≤ 6 KiB; old storyboards still validate. `npm test`,
   `npm run check` and `npm run build` pass.
10. Report in docs/archive/CODEX-ARCS.md: final rung table, luminance-per-rung measurements, arcs:report summary, clips,
    DECISIONS entries (PROPOSED first). Don't claim a command passed unless you ran it and saw it pass.
```

---

## Brian's per-song checklist addition (5–10 min)

1. Mark majors with `== name`, at the downbeat where the section lands.
2. Mark `PEAK` once.
3. Mark breaks with `BREAK` on their major.
4. Add `~` minors where something new enters or the harmony shifts (optional, but this is what drives colour).
5. Only if the ladder will be wrong: add an intensity (`== Drop 3`) or `@arc <shape>`.
6. Run the locator check CLI; fix errors before moving on.

Don't tune looks per song. If a song looks wrong after the ladder lands, fix it with an intensity or `@arc`, not with per-song visual settings.