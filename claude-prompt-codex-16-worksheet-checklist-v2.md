# Codex plan 16: Worksheet checklist v2 — remaining parts

_Written by Claude, 2026-11-13. **Updated 2026-11-14: Claude built most of it directly** in the personalsite working tree: `scripts/studio-quality.mjs`, `scripts/studio-worksheet.mjs`, `src/lab/worksheet.astro`, `tests/studio-worksheet.test.mjs`. **The remaining items below are repeated as Part B of plan 18; follow plan 18.**_

## Built (2026-11-14)

- New checklist in working order with plain labels and Ableton tips (hover the ? on each check): Headphones pass (Project opens cleanly, Locators in, Arrangement satisfactory, Timing issues fixed [new key `timing`], Drums rhythm and groove, Random noises removed, Fresh full-length listen), Speakers pass (Main sound is clear, Low end solid in mono, Loud parts hit nothing clips, Compared with a reference at equal loudness, Checked on phone and earbuds, Rendered and listened back), Finish line ("I'd play this in a club or in front of people", new key `gigReady`). `releasePrep` is hidden and not counted; stored values kept.
- Pass select (Headphones / Speakers / All, remembered); each row shows only that pass's checks plus the finish line.
- Four-column layout: Tune (title, open set, warnings, Listen / Visuals / Done for now / Skip) · Checks (single list + progress bar) · Notes (always-visible textarea, saves on blur) · Visual ideas (second textarea, `visualNotes` on the track). First row highlighted as "next up".
- Order "Least done first" (default): tunes never passed first (fewest ticks, then album order), then passed tunes by `parkedAt` oldest first. Order stays frozen while working; it refreshes on Reload or any menu change. Saves are queued, not refused.
- "Done for now ↓" sets `parkedAt` (ISO) and sends the tune to the back; row shows "Last pass: <date>".
- Skip / Unskip (`skipped` boolean). Skipped tunes are hidden; Show → Skipped lists them.

## Remaining prompt

```
Read SPEC.md, DECISIONS.md, src/lab/worksheet.astro, scripts/studio-quality.mjs, scripts/studio-worksheet.mjs.
Build on the working tree (it already has the v2 checklist, pass select, least-done-first order, Done for now,
skip, inline notes and visual-idea notes). Record decisions as the next D-0xx entries. Additive only.

1. Two per-tune status fields, editable inline on the row (small selects) and in the dialog:
   - Song stage: Sketch · Shaped · Nearly there · Done
   - Visual: None · Default visuals · Locators in · Looks right
     (suggest "Locators in" when the locators check is ticked; Brian confirms "Looks right" after watching it
     on the site.) Show as two short pills in the Tune column; filters for both in the Show menu.
2. Optional one-line skip reason (store skipReason, skippedAt alongside skipped).
3. Tooltips must also work on touch (tap the ? to open).
4. Ticking "I'd play this…" asks once: "Mark song stage Done?" (Yes / Not yet).
5. Visual ideas → visuals: include each tune's `visualNotes` as authoring input wherever storyboards / the
   visual director are built (Plan E authoring files, build-storyboards), as free text only. Never publish the
   raw text to the public feed; it is private guidance for authoring prompts.
6. Tests for the new fields. `npm test`, `npm run check`, `npm run build`. Don't claim a command passed unless
   you ran it and saw it pass.
```
