# Codex plan 29: Make sections actually change: colour, surface and weather

_Written by Claude, 2026-11-22, for Brian. Brian scrubbed through the Vũ draft and saw almost no colour change and no change to the Earth's surface between sections. Run after plan 28 (or alongside it; they touch different things apart from the storyboard rebuild)._

## What Claude found (read-only, nothing changed)

1. **Every Vũ track has the same colour.** `build-storyboards.mjs` takes each track's palette from its artwork (`paletteFromArt(item.artwork)`). All Vũ drafts share the album cover, so every track compiles to `['#7361d1', '#7061d1']`: two near-identical purples. Only the original 1:44 Outhere (`outhere-dn2-relinked.json`) has its own per-section palettes (`sections[].look.palette`), and that's the version that isn't playing. The draft shot cards from plan 26 only set weather looks, never a section palette.
2. **Low rungs grey out what colour there is.** `applyArcLight` desaturates by rung chroma (rung 1 = 0.4, rung 2 = 0.7), and it is written to "never invent a hue". So even a two-tone palette gets washed toward grey in quiet sections.
3. **What plays is stale.** The compiled storyboards in `.local-tracks/data/<key>/storyboard.json` are all older than their authoring files. Plan 26's 7–19 sections per track exist in the authoring `sectionPlan`, but the player still has the old 3–5 sections, e.g. Cloud Again plays 4 sections (0, 22, 124, 190 s) while its draft has 9.
4. **The surface rarely changes.** In the compiled storyboards only 0–2 sections per track set `surface`; the rest inherit, so long stretches show the same Earth. The draft cards' `orchestration.face` (terrain / bands / vortex) does not reach the compiled storyboard.

5. **The weather presets are capped to near-invisible.** In `weather-glsl.ts`: lines have a hard radiance ceiling (`light*=min(1.,.025/peak)`, i.e. at most 2.5% brightness) and only draw just outside the limb, so all six line presets look alike. Rain is `*.16` and lit mainly near the limb (see plan 28). `lens-drops` is only a 0.006 rim and a 0.007 refraction offset; `after-rain` draws no rain at all (wetRain returns 0 for modes 4, 6 and 7; it only adds mist); mist is 0.025–0.07. All of it is then multiplied by `uDim` and the darkened exposure. Brian, 23 Nov: "most of these do nothing".
6. **The workbench section click previews weather only.** `sections()` → `manual()` → `previewWeather(settings)`. The face ("veins", "contours") and W stage on each card are labels; they only reach the screen through the compiled storyboard, which isn't rebuilt. W0–W5 have no renderer (plan 25 gate failed), so "W3" does nothing.

Compiled now (sections / sections with surface / palette):

| Track | Plays | Draft plan | Surface changes | Palette |
| --- | ---: | ---: | ---: | --- |
| Outhere (56 s) | 3 | 4 | 1 | Vũ purple |
| Kohnut Charm | 4 | 10 | 0 | Vũ purple |
| Cloud Again | 4 | 9 | 1 | Vũ purple |
| Sometimes Rain++ | 5 | 8 | 2 | Vũ purple |
| Roundy DN | 3 | 11 | 1 | Vũ purple |
| Eve | 5 | 8 | 2 | Vũ purple |
| Atlya | 5 | 10 | 2 | Vũ purple |
| AiMB | 4 | 7 | 2 | Vũ purple |
| Sa Pa | 3 | 19 | 1 | Vũ purple |

## Prompt

```
Read docs/codex-plans/claude-prompt-codex-29-colour-and-surface-change.md (this plan), claude-prompt-codex-28-*.md,
CODEX-ORCHESTRATION.md, docs/archive/CODEX-LOOK.md, docs/archive/CODEX-FACES.md and DECISIONS.md (latest entries). Build on the working
tree; don't revert or reformat unrelated uncommitted work. Never edit, move or delete .als or audio files.
Looks-right, redo and source cards stay byte-identical. Publish and deploy nothing. Record decisions as the
next D-1xx entries, PROPOSED first.

Your runtime can't run npm. When you need `npm test && npm run check && npm run build`, say so and STOP until
Brian replies. Use Brian's dev server at http://127.0.0.1:4357; don't start your own.

Brian's latest check result: [PASSED / paste the failure]

1. CONFIRM THE DIAGNOSIS. For each of the 9 Vũ tracks, report: sections in the compiled storyboard the player
   loads vs the authoring sectionPlan, the compiled palette, how many sections set surface, and the
   authoring vs storyboard timestamps. Find out why plan 26's sections didn't reach the compiled storyboards
   (stale build, failed build, or the compiler ignoring sectionPlan/shot cards) and say which.

2. REBUILD FROM CURRENT AUTHORING. Fix whatever stops the sectionPlan and draft cards compiling, rebuild the
   local storyboards for all 9 tracks, and keep the 6 KiB limit. Each track should now play its draft section
   count. Before/after section counts in the report.

3. PER-TRACK COLOUR (drafts only, for Brian's review):
   a. Give each Vũ track its own two-tone base palette instead of the shared cover purple. Derive it from
      the track's role/handover in album-vu.json and its weather look; keep adjacent tracks distinct and the
      album's arc coherent (Outhere opener open and pale; Cloud Again greying toward Sometimes Rain++; Eve
      dark night-city; Sa Pa the biggest). Store it as authoring data (a track-level palette override that
      beats paletteFromArt), not hard-coded in the compiler. Tracks without an override keep cover colour.
   b. Give every section a palette that drifts from the track palette, the way the original Outhere DN2
      sections do (sections[].look.palette): a visible step at each major section, small steps at minor
      ones, a clear shift at the peak. Mark them draft.
   c. Reduce the low-rung grey-out: rung 1 chroma 0.4 → 0.65, rung 2 0.7 → 0.85. Leave 3–5.
   d. Contact sheet per track (one still per section, same pose/seed) in artifacts/plan29/, plus an album
      strip (one still per track). Report the mean hue/saturation per section so a "no change" stretch is
      visible in numbers.

4. SURFACE CHANGE AT EVERY MAJOR SECTION:
   a. Carry each draft card's orchestration.face into the compiled section so the Earth's surface/texture
      changes at every major section boundary, not just 1–2 per track. Use the existing surface worlds
      (inputs/surface-worlds.json, selectWorlds); don't add new effects.
   b. No two adjacent major sections may compile to the same surface + texture. If the inheritance rule
      ("split changes mist/lead only") makes them identical, vary the surface world or texture instead and
      list where you did.
   c. Transitions must still show while scrubbing: after a seek, the new section's look should be reached
      within 1 s (check seek handling; Brian judges by dragging the scrubber).

5. MAKE EVERY WEATHER PRESET VISIBLE (lab first, then storyboard):
   a. Measure, with the running server, each line preset and each rain preset alone on Cloud Again at 0:20
      and at its peak: mean and p95 display luminance of the weather layer only (weather on minus off),
      inside and outside the globe. Report which presets are below 1% contribution: those "do nothing".
   b. Raise visibility until every preset is clearly visible and distinguishable from the others at a
      normal viewing distance, while keeping the existing photosensitivity and text-legibility screens
      passing: lift the line radiance ceiling (.025 → about .12, keep the thin-limb bloom rule), let lines
      extend further from the limb, give rain an even background lighting floor (behind the globe, not
      only at the limb), make lens-drops visibly refract, and give after-rain and ash a real visible layer.
      Each preset must look different from its neighbours: stills of all 6 line and 8 rain presets in one
      grid, before/after, same frame.
   c. Weather must not be multiplied away by the arc darkening; it may follow arc light, but with a floor
      of 0.7.
   d. Measure GPU cost of the heaviest preset before/after (paired, M1 1527×851 DPR 2). If it exceeds the
      current budget, report and STOP rather than cutting visibility back down.

6. WORKBENCH SHOWS THE WHOLE SECTION:
   a. Clicking a section card previews its full look (palette, face/surface, weather), not just weather.
   b. Saving a look rebuilds that song's storyboard automatically (no separate Rebuild step needed), and the
      preview reflects it within 1 s.
   c. Hide or grey out W0–W5 labels until the wave stages have a renderer; replace "Surface hits are not
      implemented in this lab" with nothing or a working control, not a dead end.

7. EVIDENCE with the running server: the contact sheets from 3d, a 30-second scrub recording per track
   (desktop, 1527×851 DPR 2) dragging start→end, and GPU cost of the heaviest section per track before/after.

8. Ask Brian to run the checks. If they pass, commit in logical commits (rebuild fix; palettes; chroma;
   surface mapping; weather visibility; workbench). Then STOP for Brian's review: he marks each track keep / tweak / redo in the review
   table in CODEX-ORCHESTRATION.md. Don't promote any draft look to production.

9. Report in CODEX-ORCHESTRATION.md and CODEX-WEATHER.md: the diagnosis, what changed, counts and numbers before/after, the
   checks Brian ran and their results, and what wasn't verified. Don't call anything better looking from
   metrics alone.
```

## Brian's part

1. Run the checks, paste the result into the prompt.
2. When Codex stops, open the album strip: do the nine tracks look like nine different places?
3. In the workbench, click through the line and rain presets: does each one now look different?
4. Drag the scrubber through Cloud Again and Atlya: does the colour and the Earth's surface change at each section? Mark keep / tweak / redo per track.
