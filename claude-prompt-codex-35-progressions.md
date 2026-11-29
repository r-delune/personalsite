# Codex plan 35: generic progressions for Vũ

_Written by Claude, 2026-11-29, for Brian. Goal: every Vũ track gets a complete, good-looking storyboard from one of five reusable progressions, driven only by its locators and three marker words. Brian marks `PEAK`, `BREAK` and `BEAUTY` in Ableton today. Per-section descriptions come later as small overrides. This replaces the per-row prose orchestration (`inputs/vu-orchestration.json`) as the default source of section looks. Sections and tracks may be rearranged later, so nothing here may depend on a section's name or absolute time._

## Brian's locator key (Ableton)

Words can sit anywhere in a locator name and are case-insensitive. Everything else in the name is just a label.

| In the locator name | Meaning |
|---|---|
| any plain name | A new section. The progression steps up one stage. |
| `PEAK` | The biggest moment. Exactly one per track. Gets the top stage and the signature. |
| `BREAK` | A drop-out. Strips back to the progression's quiet look. The section after it comes back one stage higher than before. |
| `BEAUTY` | An emotional moment. Keeps the current stage but switches into the progression's beauty treatment. Several per track are fine. |
| `DROP` | Optional. A hard hit without a break before it (after a build): steps up, fires a hit, starts a new colour. The section after a `BREAK` is a drop automatically. |
| `~ name` | A small change only: a colour shift inside the current look, no new stage. |

Examples: `bass PEAK`, `drums leave BREAK`, `sun BEAUTY`, `~ pad in`. A name can carry `BREAK BEAUTY` (a soft, emotional drop-out: beauty treatment on the break look).

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`. Build on the working tree. Leave the uncommitted poster/layout work, `src/lab/worksheet.astro`, `scripts/studio-worksheet.mjs`, `scripts/catalogue-edits.mjs` and `tests/catalogue-edits.test.mjs` alone (Claude's uncommitted worksheet changes; Brian is using them). Don't touch `wip-page/`. Record decisions as the next D-0xx entries. No deploy, no push. Don't claim a command passed unless you saw it pass.

Do not change which render or set a track uses. Outhere's selected render is currently a 56 s partial export (`Outhere_DN2x_SAFECM261`); report it, don't fix it. Brian is re-rendering.

Use existing effects only, with one exception (the colour flip, Part C). Photosensitivity limits from earlier plans still apply: no large-area luminance change faster than 3 Hz, no full-frame flashes.

## Part A: locator words

A1. `scripts/locators.mjs`: detect `PEAK`, `BREAK`, `BEAUTY`, `DROP` as whole words inside plain names too (today only `==` names and bare `PEAK`/`BREAK` are read). Strip the words from the label. Store `peak`, `break`, `beauty`, `drop` booleans on majors and in the published `structure` (additive, `beauty` and `drop` new).
A2. The 8 s plain-locator merge must never discard a locator carrying a marker word. If two are within 8 s, keep the marked one; if both are marked, keep both and warn.
A3. Validation: more than one `PEAK` is an error (already). `BEAUTY` on the first section is fine. `BREAK` on the first section stays a warning.
A4. Update the shared fixture `tests/fixtures/locator-grammar.json` with the new cases and keep the Python parser in Roam Studio in mind: list the fixture changes in the report so Claude can port them.

## Part B: progression model

B1. New input `inputs/vu-progressions.json` (private, never in `dist/` or the public feed except as resolved per-section looks). Shape:

```
{ "version": 1,
  "progressions": { "<id>": {
      "label": "...",
      "stages": [ <look>, ... ],        // 5 stages, index 1..5, low to high
      "peak": <look>,                     // stage 6: the PEAK section
      "break": <look>,
      "beauty": <overlay>,                // applied on top of the section's stage look
      "ending": <look>,                   // the last section after the peak
      "palette": "cover" | "cover-held" } },
  "tracks": { "<trackId>": { "progression": "<id>", "maxStage": 5, "reverse": false } } }
```

A `<look>` uses only existing channels: `rung` (1–5), `face` / `nextFace` / `strength` (FACES in `faces.ts`), `lines` family and wave stage `W0–W5`, `rain {amount, wind}`, `mist`, `glow` / `behind` (light from behind the planet: exhale/corona), `palette` (`dark` ≈40% chroma, `open` ≈70%, `full`, `warm`, `cool`, `amber`, `flip`), `camera` (`far`, `mid`, `close`), `lead` (`air`/`key`), `signature` (`storm`, `rain`, `river`, `corona`, `none`). Map each to the fields the authoring cards already carry (`weather`, `orchestration`, `rung`, `signature`, `rain`). Where a stage names something that doesn't exist (for example the fractal zoom if plan 25 never shipped), use the fallback given in the table and report it.

B2. Assignment algorithm (pure function, `scripts/progressions.mjs`, unit tested). Input: the track's majors (with peak/break/beauty flags), minors, duration, score energy per section. Output: one resolved look per section plus its role.

- PEAK section: if none is marked, use the existing score inference (loudest section after 50% of the track) and flag it as inferred.
- Pre-peak sections that are not BREAK: number them 1..m. Stage = `1 + floor((i-1) * (S-1) / max(1, m-1))`, capped at `maxStage`, where S = number of stages below the peak (5). The first section is always stage 1; the last pre-peak section reaches the highest stage below the peak. Stages never go down before the peak except at a BREAK.
- When m > S, neighbouring sections share a stage. Each repeat alternates a variant: `cool`/`warm` palette, `lead` air/key, camera one step, mist toggle. Every locator crossing must change at least 2 channels (reuse the `difference()` rule in `vu-orchestration.mjs`).
- BREAK: the progression's `break` look. The next section enters one stage above the last stage reached before the break (capped below the peak).
- BEAUTY: the section's resolved look plus the `beauty` overlay. On a BREAK it overlays the break look.
- PEAK: the `peak` look and its signature. The signature fires once per track, only here.
- After the peak: stages descend in reverse across the remaining sections (S-1 down towards 2). The last section uses `ending`. A single section after the peak goes straight to `ending`.
- `reverse: true`: stages run high to low before the peak (start bright, settle), then the peak, then `ending`. Used for a sunset.
- `maxStage` lower than 5: the top pre-peak stage and the peak use that stage's content, with the peak at full strength (used by Cloud Again to stop at first rain).
- Minors (`~`): a colour shift inside the current look via the existing minor path. No stage change.
- Continuous layer, independent of locators: the slow light curve across the whole track (existing energy coupling, terminator drift, slow rotation, camera easing inward across the track). Keep what's there; don't add new per-frame work.

B2b. Many breaks and drops (these are progressive electronica tracks: expect 2 to 5 breakdowns per track, each followed by a drop).
- Any number of `BREAK`s is fine. Number the break/drop cycles 1..n in time order.
- Each cycle gets its own colour family, rotating through: cover palette → `cool` → `warm` → `amber` → `flip` (if the progression has a flip stage) → back to cover. The colour family carries through the break and the sections after it until the next break. Same stages and effects, different colours, so each part of the track feels new without new vocabulary.
- Break looks vary per cycle too: alternate the break face between off, ripples and night-lights, and alternate mist on/off, so two breaks never look identical.
- The drop (the first section after a `BREAK`, or any section with `DROP`): re-enters at one stage above the last stage reached before that break, and fires a section hit (existing stream burst on major entry) whose strength rises with each cycle: cycle 1 low, later cycles medium/strong. The peak signature is still reserved for the `PEAK` section.
- Stage ceiling: drops never reach the peak look. When a re-entry would exceed the highest stage below the peak, hold that stage and rely on the new colour family plus the hit.
- Breaks after the peak: the coda descent continues, but each break/drop cycle still rotates colour and fires a soft hit, so long outros keep moving.
- Optional `DROP` word: a section that hits hard without a break before it (after a build). Treated as a drop: stage up, section hit, new colour family.

B3. Card generation. For each Vũ track, write cards into `.local-tracks/authoring/<slug>.json` with `source: "progression"`, `status: "draft"` and `progression: {id, stage, role}` (role: `stage`, `break`, `beauty`, `peak`, `coda`, `ending`). Cards stay keyed to locator names (plan 33). Never overwrite a card whose status is not `draft`, or whose source is `manual`/`edited`, and never touch any note text. Orphaned cards stay orphaned. Keep a `.last-good` backup of every file you write.

B4. Overrides that survive locator moves: a card can carry `progression.override` (a stage number, or `break` / `beauty` / `peak`). The resolver uses the override instead of the computed role for that section. Overrides are keyed with the card, so they follow the locator name.

B5. `npm run progressions` rebuilds every Vũ track from its progression (dry run by default; `--write` to apply), prints a per-track table (section, time, role, stage, faces, lines, rain, palette) and the warnings. "update Vũ" should call it after re-reading locators.

## Part C: one new effect, the colour flip

`palette: "flip"`: swap the section palette to its complement within the cover-derived tones and invert the brightness of rain, lines and glow (not the planet body, not the full frame). Ease in over at least 1.5 s, settle over 3 s, and keep within the photosensitivity limit. Reduced motion: cut, no flash. One uniform in the compositor; no new pass, no per-frame allocation.

## Part D: the five progressions

Stage 1 is the opening look. Stages climb one per section to the peak. Fallbacks in brackets.

### A · Eclipse
1. Dark disc, glowing limb, a few W0 lines breathing at the edge. Rung 1, palette `dark`, camera `far`.
2. Glow behind: light from behind the planet (`behind` on, exhale lines W1–W2). Rung 2, palette `open`.
3. Surface: veins rising into contours, strength 0.6, glints on onsets. Rung 3, `full`, camera `mid`.
4. Heavy rain behind the planet: rain 0.8, wind 0.4, rivers lines W3, mist on. Rung 4, `cool`.
5. Colour flip: `flip`, rain held, face x-ray at 0.5. Rung 4.
- Peak: light pours out from behind (exhale W5), signature `corona`, rung 5, palette `full`.
- Break: rain stops, `amber`, face off, mist on, lines W0.
- Beauty: `warm` and full chroma, lines slow to a gentle flow, face iridescence 0.4, camera eases one step closer.
- Ending: dims back to the glowing limb, mist only.

### B · Sunrise
1. Night side: face night-lights, palette `dark`, camera `far`, light from the far side.
2. Dawn: the terminator sweeps across, glints. Rung 2, `open`.
3. Veins, strength 0.5, `warm`. Rung 3.
4. Flowing lines then rivers (W3), camera `mid`. Rung 4.
5. Golden: contours, palette `warm` full chroma, camera `close`. Rung 4.
- Peak: the sun bursts past the limb, signature `corona`, rung 5.
- Break: back to night-side lights, `cool`, lines off.
- Beauty: golden-hour glow, slow drift, face iridescence 0.3.
- Ending: sunset, haze (mist on), lines relax to circles and fade.
- `reverse: true` gives a sunset: starts golden, settles to night before the peak.

### C · Gathering storm
1. Clear planet: terrain, palette `open`, camera `far`.
2. Mist and drifting cloud shadows (weather clock on). Rung 2.
3. Wind lines (wake family, W2). Rung 3, `cool`.
4. First rain: rain 0.4, wind 0.3. Rung 3.
5. Storm: rain 0.9, wind 0.8, grains wrapping round the planet (storm vortex). Rung 4.
- Peak: the storm pours past the limb, signature `storm`, rung 5.
- Break: rain stops, `amber`, everything still, dust widens and slows.
- Beauty: rain slows and glistens, prism fringes on the lines, `warm` edge light.
- Ending: drizzle 0.2, then mist only.

### D · Into the surface
1. Close on the surface: terrain, camera `close`, palette `open`.
2. Contour lines, strength 0.5. Rung 2.
3. Veins pulsing with the bass (bands face as the alternate). Rung 3.
4. Fractal zoom (plan 25 Mandelbrot moment) [fallback: vortex face at 0.7 with slow camera push]. Rung 4.
5. Colour flip with cells/x-ray. Rung 4.
- Peak: pull back to the whole planet, signature `river`, rung 5, palette `full`.
- Break: ripples face only, `amber`, lines off.
- Beauty: iridescence face, slow, `warm`.
- Ending: camera settles `mid`, face fades to terrain.
- Darker variant (AiMB): palette held at `cover-held` (≈70% max), x-ray in place of cells.

### E · Night bloom
1. Lights on the dark side (night-lights), palette `dark`.
2. A thin orbiting band of grains (river, not yet a signature: the band only). Rung 2.
3. Prism fringes on the lines (prism family, W2). Rung 3.
4. Mist and iridescence 0.5. Rung 3, `cool`.
5. The band widens and opens out (river into storm membership, no teleports). Rung 4.
- Peak: bloom, full palette, signature `river`, rung 5.
- Break: lights out except the limb, band thins.
- Beauty: iridescence, slow orbit, `warm`.
- Ending: the band thins and drifts away, night-lights fade.

## Part E: track assignment

| # | Track | Progression | Settings |
|---|---|---|---|
| 1 | Outhere | A Eclipse | |
| 2 | Kohnut Charm | B Sunrise | |
| 3 | Cloud Again | C Gathering storm | `maxStage: 4` (stops at first rain) |
| 4 | Sometimes Rain++ | C Gathering storm | full |
| 5 | Roundy | D Into the surface | |
| 6 | Eve | E Night bloom | |
| 7 | Atlya | B Sunrise | `reverse: true` (sunset) |
| 8 | AiMB | D Into the surface | darker variant |
| 9 | Sa Pa | A Eclipse | mirrors the opener |

Album handover: Kohnut Charm's ending haze hands into Cloud Again's clear start, Cloud Again's first rain into Sometimes Rain++. Check these handovers in "Watch the album" and report them; don't tune them yet.

## Part F: storyboard UI (/lab/storyboard?album=vu)

F1. Per track: a progression dropdown (A–E), `reverse`, `maxStage`. Changing it re-resolves draft cards only.
F2. Per card: a small label `A · stage 3`, `BREAK`, `BEAUTY`, `PEAK`, `coda`, and an override dropdown (B4). Notes stay where they are.
F3. A "contact sheet" button per track: renders one frame per section (mid-section, desktop framing) into `artifacts/progressions/<slug>.png` so Brian can see the whole track at a glance.

## Part G: tests and report

G1. Tests: locator words including `DROP` (in plain names, stripped from labels, merge never drops a marked locator); several break/drop cycles (colour family rotates per cycle, consecutive breaks differ, hit strength rises, drops never reach the peak look); assignment (first section stage 1, monotonic to the peak, break re-entry, beauty overlay, coda descent, reverse, maxStage, more sections than stages with ≥2 channel changes per crossing, no PEAK inferred and flagged); card generation never overwrites non-draft cards or notes; overrides survive a rename/move via plan 33 matching; flip respects reduced motion and the 3 Hz limit; private inputs never in `dist/`.
G2. `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, and the plan 33 browser timing check for all Vũ tracks.
G3. Report in `CODEX-PROGRESSIONS.md`: per track the `npm run progressions` table, warnings (missing PEAK, inferred peak, Outhere render), the contact sheets, the album handover notes, fallbacks used, and DECISIONS entries. No deploy, no push.
