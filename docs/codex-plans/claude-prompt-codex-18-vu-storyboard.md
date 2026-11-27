# Codex plan 18: Vũ storyboard — one visual plan for the whole album (+ remaining 16/17 work)

_Written by Claude, 2026-11-14; **revised 2026-11-15 with Brian's decisions**: Cloud Again is on the album (9 tracks), rain is the album texture, Claude chose roles and signatures. The prompt below is the single hand-off for everything still open: codex-17 (if not yet applied), the codex-16 leftovers, and the storyboard._

## Why

- Visuals are planned one song at a time. Vũ is an album played in order with crossfades; seen together, every track risks the same arc, peak and palette moves.
- The release plan promises a Vũ page with locator-driven visuals, but there's no place to see, change and confirm the album's visual plan.
- The music is still moving (Sa Pa 16:53 → 7:33, new Roundy/AiMB/Cloud Again renders, most tracks without locators). A storyboard keyed to seconds breaks on every render, so it is keyed to **locator names** and rebuilds when a render lands.
- The worksheet collects `visualNotes` and has a Visual status that nothing decides yet. The board is where that happens.

## Three levels, all private and local

| Level | Holds | File |
|---|---|---|
| Album | Running order, role, arc, peak strength, signature, handover, motif | `.local-tracks/authoring/album-vu.json` (new) |
| Track | One shot card per major section, anchored to a locator name | `.local-tracks/authoring/<slug>.json` (Plan E schema, extended additively) |
| Moment | Minors, PEAK, BREAK, detected moments | Existing locators + storyboards; shown, not re-authored |

## Decided album storyboard (9 tracks)

Cloud Again goes in at 3: clouds gather, then Sometimes Rain++ breaks. ~50 min with the Sa Pa edit.

**Peak strength**, so it doesn't fight the arc ladder (where PEAK is always rung 5):
- **full**: PEAK section at rung 5, signature at full strength.
- **soft**: PEAK section at rung 4, signature at reduced strength through the signature's existing strength/amount parameter. If a signature has no such parameter, it doesn't fire on a soft peak. Report which ones.
- **none**: no rung 5, no signature. The highest section is the cap.

| # | Track | Role | Arc | Peak | Signature | Other sections capped at | Handover |
|---|---|---|---|---|---|---|---|
| 1 | Outhere | Overture: set the world, hold back | `plateau` | none | none | 3 | Palette open, camera drifts in |
| 2 | Kohnut Charm | First journey (long, coast) | `slow-build` | full | river | 4 | Settle to rung 2 before the end |
| 3 | Cloud Again | Clouds gather | `rise-fall` | soft | corona | 3 | Darken toward Sometimes Rain++ |
| 4 | Sometimes Rain++ | Title motif (Vũ = rain) | `rise-fall` | soft | rain | 4 | Keep it light |
| 5 | Roundy | Compact, rhythmic | from locators | soft | storm | 4 | — |
| 6 | Eve (Seoul) | Night-city midpoint | from locators | full | corona | 4 | Dark handover |
| 7 | Atlya | Drift after the midpoint | from locators | soft | river | 3 | — |
| 8 | AiMB | Lift before the close | from locators | soft | storm | 4 | Build into Sa Pa |
| 9 | Sa Pa | Closer, the album's biggest moment | `rise-fall` | full | rain (callback) | 4 | Long outro, fade to dark |

A track's own `@arc` locator still wins over "Arc" here. An authored intensity can go over the cap, with a warning.

**Album rules** (the generator enforces them and the board shows breaches in amber; overrides need a reason):
1. Full peaks on at most 3 tracks (now Kohnut Charm, Eve, Sa Pa). Sa Pa is the biggest.
2. No two adjacent tracks share a signature; no signature more than twice. (Checked: none · river · corona · rain · storm · corona · river · storm · rain.)
3. Opener and closer start at rung ≤ 2 for their first major.
4. Handover: the last section of track N and the first of N+1 differ by ≤ 2 rungs and stay in the album palette family.
5. **Rain texture** (decided): a light, continuous rain in rung 1–2 and BREAK sections across the album. Strength scales down with rung; it is never on at rung ≥ 3 except during the rain signature. Built only from the existing rain signature's code path at low continuous strength (no new pass, buffer or draw call, ≤ +0.3 ms GPU on the M1). If that's impossible, stop and report options.

## Prompt

```
Read SPEC.md, DECISIONS.md, VISUAL-SYSTEM-SPEC.md, docs/archive/CODEX-ARCS.md, CODEX-CONTINUITY.md, docs/archive/CODEX-LOOK.md (if present),
docs/locator-convention.md, the Plan E authoring schema and fixtures, scripts/{build-storyboards,look-sheet or
review-arcs,locators,studio-library,studio-manage,studio-versions,studio-quality,studio-worksheet,local-tracks}.mjs,
src/components/stage/{storyboard,arc-ladder,section-look,signatures,params}.ts, src/lab/worksheet.astro, and
claude-prompt-codex-16-…, -17-new-renders.md and -18-vu-storyboard.md (18's album table and rules are the
expected result). Build on the working tree; don't revert or reformat unrelated changes. Record decisions as the
next D-1xx entries. Additive only. Never edit, move or delete .als or audio files. Everything stays private/local;
publish and deploy nothing. Commit after each part that passes `npm test` and `npm run check`.

PART A — Bring every Vũ track up to date (all 9)
A0. If codex-17 hasn't been applied (check DECISIONS and match-report.json), do it now, exactly as written there.
    Otherwise, run `studio-manage refresh` (dry run) and apply any new renders since, with the same rules.
A1. Vũ running order is now 9 tracks: Outhere, Kohnut Charm, Cloud Again, Sometimes Rain++, Roundy DN, Eve,
    Atlya, AiMB, Sa Pa. Update it everywhere the draft order lives (studio library draft album, worksheet album
    order/filters, /albums draft view). Cloud Again (site:188666117) is a full Vũ member, no longer a "published
    but not in draft" warning.
    The PUBLISHED Vũ on /albums: don't change it. Print the diff (published vs new draft) in the report;
    it changes at release.
A2. For each of the 9, report: selected version (file, length, tags), whether the file exists, the project (.als)
    it points to, locator status (none / errors / warnings / ok, from scripts/locators.mjs), missing-file count,
    and whether the set was saved after its newest render.
    Cloud Again specifics: selected is cloudagain_cm26_safe (5:07); CLOUDAGAIN_CM26 (7:13) is also a version.
    Don't decide between them: flag it for Brian. Its project should be CLOUDAGAIN_CM26.als if it exists
    (codex-15 found the worksheet on an older set); switch only via the existing rename-safe project identity
    and log it.
A3. Re-read locators and queue analysis (score, moments) for any track whose selected version changed, so
    no section times or analysis carry over from an older version.

PART B — Remaining codex-16 worksheet items
B1. Song stage (Sketch · Shaped · Nearly there · Done) and Visual (None · Default visuals · Locators in ·
    Looks right) as two pills on the row, editable inline and in the dialog, with Show filters.
    Visual is derived where possible (see C7). Brian can still set None/Default by hand.
B2. Optional skip reason (skipReason, skippedAt).
B3. Tooltips open on tap on touch devices.
B4. Ticking "I'd play this…" asks once: "Mark song stage Done?" (Yes / Not yet).
B5. visualNotes reach the authoring/storyboard inputs as private free text. Never in the public feed or dist/.

PART C — The Vũ storyboard
C1. Album file: .local-tracks/authoring/album-vu.json + committed JSON schema + synthetic fixture. Fields:
    album slug, running order (stable tune IDs), per track {role, arc, peak: full|soft|none, sig, cap,
    handover, note, status: draft|looks-right|redo}, album {motif: "rain", rule overrides with reasons}.
    Seed it from the plan 18 table, exactly.
C2. Shot cards (additive to the Plan E schema): per major section {anchor: {locator, fallbackT}, rung?,
    character?, paletteEmphasis? (which cover tone leads key/air; no new hues), pose?, signature: bool,
    rain: auto|off, note, status, source: locators|inferred, updatedAt}. Anchor names normalised (case,
    whitespace, intensity/flags stripped). Tracks without locators get inferred cards (fallbackT only).
    Outhere's existing authored sections are imported as cards with status looks-right.
C3. Peak strength in the ladder: full = PEAK rung 5 + signature at full strength; soft = PEAK rung 4 + the
    signature through its existing strength parameter (report the signatures that have none; they don't fire
    on soft); none = no signature, nothing above the cap. Non-peak sections are capped at the track cap;
    authored intensities may exceed it, with a warning. A track's own @arc locator wins over the album arc.
C4. Rain texture (album motif): continuous low-strength rain in rung 1–2 and BREAK sections, scaled down by
    rung, off at rung ≥ 3 except during a rain signature, card-level `rain: off` honoured. Reuse the existing
    rain signature path only. No new passes, buffers or draw calls; ≤ +0.3 ms GPU on the M1 (paired,
    interleaved measurement). Respect reduced motion (static streaks or off) and the quality tiers. If it can't
    be done within these limits, stop this item and report options.
C5. Draft generator: `npm run storyboard:draft -- --album vu [--apply]`. Reads each track's selected version,
    locators or inferred sections, score, moments and visualNotes; proposes cards under the album settings;
    applies the 5 album rules and says which rule changed what. --apply writes only draft/missing cards;
    looks-right and redo cards are never touched. Atomic writes, keep last-good.
C6. Re-anchoring: when a selected version changes, map cards by anchor → kept / moved / orphaned / new.
    Orphans are kept and shown, never deleted; fallbackT-only cards get a "re-anchor" badge once locators
    exist. Sa Pa (16:53 → 7:33) is the reference case.
C7. Board: dev-only /lab/storyboard?album=vu (blocked from the phone link and Tailscale, like /albums).
    - Album lane: all 9 tracks as one ~50 min timeline, rung line, signature glyphs, rain shading,
      handovers, rule warnings in amber.
    - Per track: header (role, arc, peak, sig, cap, locator status, visualNotes read-only, selected version,
      Rebuild stills / Rebuild storyboard) and a strip of shot cards: still at section start + 2 s, name, time,
      rung, character, palette swatches with leading tone, signature glyph, rain on/off, note, status;
      minors/PEAK/BREAK as ticks.
    - Click card → play from there in /unreleased (returnTo the board). Edit on card: rung (within cap, or
      override with a reason), palette emphasis, pose, signature, rain, note, status. Saves on change; marks
      the storyboard stale.
    - "Watch the album": the 9 selected versions in order with crossfades and authored visuals; the board's
      playhead follows.
    - Read-only phone layout at 390 px.
    - Worksheet Visual pill: "Locators in" when the track's cards are locator-anchored; "Looks right" only
      when every card on the track is looks-right. Each Vũ row links to its strip; /albums Vũ links to the board.
C8. Stills/export: reuse look-sheet.mjs; one still per card cached by (version sha, card, look hash);
    `npm run storyboard:sheet -- --album vu` writes per-track sheets + one album sheet (PNG) to
    artifacts/storyboard/vu/, labelled by status.
C9. build-storyboards.mjs reads album-vu.json and cards. Precedence stays reviewed /cues > local authoring
    (cards) > feed structure > inferred. Storyboards ≤ 6 KiB; old storyboards still validate.

PART D — Tests and report
D1. Tests: 9-track order everywhere, published-vs-draft diff, album/card schemas, anchor normalisation and
    re-anchoring with a synthetic 16:53 → 7:33 edit, the 5 album rules, peak strength (full/soft/none and the
    missing-strength case), rain texture gating by rung/BREAK/card/reduced motion, generator never touching
    looks-right/redo cards (byte-identical), precedence, still cache keys, visualNotes absent from the feed and
    dist/, the codex-16 fields. `npm test` (MIX_PYTHON=/usr/local/bin/python3.11), `npm run check`,
    `npm run build`. Don't claim a command passed unless you ran it and saw it pass.
D2. Report in docs/archive/CODEX-STORYBOARD.md: the Part A status table for all 9 tracks, the published-vs-draft diff,
    Cloud Again's version question, the album sheet, per-track draft cards, rule warnings, Sa Pa re-anchor
    detail, soft-peak signatures without a strength parameter, rain-texture GPU before/after, tracks still
    without locators, DECISIONS entries (PROPOSED first), and what wasn't done or verified.
```

## Acceptance

- All 9 Vũ tracks are on their newest valid versions, with the right projects and fresh analysis. Anything that couldn't be updated is listed with the reason.
- The 9-track order shows in the worksheet, the /albums draft view and the board. The published Vũ is unchanged, and its diff is reported.
- The board shows every track and card with stills. Rules are met or warned. Looks-right and redo cards survive regeneration byte for byte.
- Rain shows in quiet sections and BREAKs, within budget, with no new passes.
- "Watch the album" plays end to end without jumps at the handovers.

## Brian's part (fits the Phase 1 headphones pass)

1. Put in locators during each track's headphones pass (`== name`, one `PEAK`, `BREAK`s).
2. Write a line or two in the worksheet's Visual ideas box.
3. After the render, open the board, click through the track's cards, and mark each looks-right or redo with a note. If a section feels wrong, fix the locator or intensity first.
4. Once all 9 are looks-right, watch the album once and fix only the handovers.
5. Cloud Again: choose between the 5:07 and the 7:13 version.

## Out of scope

Renderer/look changes beyond the rain texture (Plan G), new signatures or effects, instrument layers, the public Vũ page, publishing or deploying, write-back to Roam Studio.
