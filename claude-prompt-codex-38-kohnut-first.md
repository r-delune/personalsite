# Codex plan 38: newest versions, locator fixes, a clean and fast storyboard (Kohnut Charm first)

_Written by Claude, 2026-11-29, for Brian. Brian reviewed the storyboard after plan 35. Three problems: (1) it doesn't use his newest set and render, so sections don't match his locators; (2) the storyboard page is convoluted and full of duplication, he can't tell how to navigate it; (3) clicking is slow. This plan fixes all three and proves it on Kohnut Charm. It folds in plan 37: do plan 37's tool audit and navigation (its Parts A, C, D) in this run, and use Part C below instead of plan 37's Part B._

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`. First commit plan 35's work as its own commits if `npm test`, `npm run check` and `npm run build` pass. Then commit Claude's uncommitted worksheet changes (`src/lab/worksheet.astro`, `scripts/studio-worksheet.mjs`, `scripts/catalogue-edits.mjs`, `tests/catalogue-edits.test.mjs`, the library notes split) as one separate commit "worksheet: site order, tooltips, notes history, reorder, drag to album" after the same checks; Brian is using them and they work. Leave the poster/layout work uncommitted and untouched. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Never delete data.

## Part A: "update Vũ" uses the newest set and render

Today `npm run vu:update` re-reads locators from the selected set and never picks a newer one. Brian expects "update Vũ" to pick up what he just saved and rendered.

A1. `npm run vu:update` becomes: for each Vũ track (album running order), find the newest Ableton set in the track's project family and the newest render in `TRACKS I WILL RELEASE` (and subfolders) whose name matches that set's name. Link both, re-read locators from that set, re-analyse the render if it changed, then rebuild progressions (plan 35) for that track. Use the existing rename-safe project switch and `studio-manage refresh` logic; don't write a second matcher.
A2. Safety: never select a render shorter than 90 s when the tune has a version of 120 s or more (Outhere's 56 s clip), never select files in `Backup/`, and if the newest set has no matching render yet, keep the current render and say "set newer than render, re-render". Dry run prints the plan; `--apply` (or the "update Vũ" button) applies it. Print one line per track: set, render, duration, locator count, what changed.
A2b. Fix the matcher, don't just reuse it. Eve shows the failure (29 Nov): the worksheet linked `ROAM3/PROJECTS2026/VU/Eve Seoul/eve (Seoul) Project/eve (Seoul).als` (September), while `eve (Seoul)_cm26_safe.als` and `eve (Seoul)_cm26_safe1.als` (22 Nov) and their renders in `TRACKS I WILL RELEASE/giggin/` were never picked up. Two causes, both must be fixed:
- **The scan never re-runs.** The last `project:refresh` in the library history is 5 Nov; Eve's freshness was last checked 5 Nov. Re-scan projects and renders on every `vu:update`, when the worksheet loads (in the background, cached for 10 minutes, with a Refresh button), and when the storyboard's "Update from Ableton" is pressed. Show "checked <time>" on each tune.
- **Ranking prefers the plain name over newer iterations.** `scripts/studio-projects.py` scores an exact title stem 1000 and a version-family stem 500, with modification time only as a tie-break, so `eve (Seoul).als` always beats `eve (Seoul)_cm26_safe1.als`. Within one project family (same folder or same base stem), the newest saved set must win regardless of suffix. Renders: within the family, the newest render whose stem matches the selected set wins, subject to A2.
- Also report, per Vũ track, every set and render in the family with dates, so Brian can see what was considered.
- The worksheet's Set button opens the selected (newest) set. If an older set in the family is newer on disk than the selected set's render (Brian opened and saved an old file), flag "an older set was saved after the newest version" on the tune.
- Tests with a synthetic family: plain name older than suffixed iterations, suffixed iteration newer, render matching, Backup ignored, the "old set saved later" flag.

A3. Same behaviour from the storyboard: an "Update from Ableton" button per track and one for the album (inside the Tools drawer).

Kohnut Charm check (newest files on Brian's Mac, 29 Nov 12:48):
- Set: `Roam2/PROJECTS/PROJECTS/kohnut charm (kohlanta) Project/kohnut charm (kohlanta)_cm26SAFE.1.als`, 122 bpm, no tempo changes.
- Render: `ROAM3/TRACKS I WILL RELEASE/giggin/kohnut charm (kohlanta)_cm26SAFE.1.mp3`, about 3:56 (the storyboard currently uses an older 5:07 render).

## Part B: locator reading fixes

B1. Marker words count only in CAPITALS: `PEAK`, `BREAK`, `BEAUTY`, `DROP`, `BUILD`, `FADEOUT`. Lowercase words are part of the label. Brian writes "peak: arp arrives" and "beauty bell arrives" as descriptions and "PEAK", "BEAUTY", "drums leave BREAK" as markers. Today's case-insensitive match turns "peak: arp arrives" into a second PEAK (an error) and every "beauty" into a BEAUTY.
B2. `~` marks a minor with or without a space after it (`~string increase`). A `~` later in a name (`break ~ gets easier`) is just part of the label.
B3. End marker: a locator within 2 s of the render's end (e.g. `SONG FINISHED` at 236.07 s on a 236.07 s render) is ignored as a section and listed as "end marker".
B4. Punctuation around a marker word doesn't matter (`PEAK:`, `(BREAK)`).
B5. Update `tests/fixtures/locator-grammar.json` with every name below and list the changes so the Roam Studio parser can be ported.

Expected result for Kohnut Charm from the newest set (acceptance):

| Time | Locator | Kind |
|---|---|---|
| 0:00.00 | BUILD | section 1, build |
| 0:07.87 | ~string increase | minor |
| 0:39.34 | peak: arp arrives | section |
| 1:10.82 | beauty bell arrives | section |
| 1:34.43 | break ~ gets easier | section |
| 1:50.16 | drums leave BREAK weird interlude | BREAK |
| 2:21.64 | DROP heavy jungle breaks | DROP |
| 2:37.38 | DROP electro drums come in | DROP |
| 2:49.18 | return to original beauty | section |
| 3:08.85 | BEAUTY | BEAUTY |
| 3:28.52 | PEAK | PEAK |
| 3:40.33 | FADEOUT | FADEOUT |
| 3:56.07 | SONG FINISHED | end marker, ignored |

11 sections, one PEAK, no errors. The storyboard, the section strip and the progression table must all show exactly these.

## Part C: the storyboard becomes one clean review screen

Brian's words: "incredibly convoluted, so much duplication that it's impossible to navigate". Rebuild the default view of `/lab/storyboard?album=vu` around one track at a time. Remove duplicate controls: every action appears once. Nothing below may appear twice on the page.

Layout, top to bottom:

1. **Header row:** album name, a track picker (album order, each with its progression letter and a small warning dot if its set is newer than its render or its render is short), Previous/Next track buttons, and a `Tools ▾` button on the right.
2. **The picture:** the real stage, large, for the selected track.
3. **Transport:** Play/Pause, current time / duration, and a "Tick at locators" toggle (off by default).
4. **Section strip:** one block per section across the full width, sized by duration, labelled with the locator name, coloured by role (stage shade; badges for BUILD, BREAK, DROP, BEAUTY, PEAK, FADEOUT), minors as thin ticks, a moving playhead. Click a block: jump to its start and play. The current section is highlighted. This strip replaces the separate timing panel; with ticks on, a soft tick sounds and the block edge flashes at each locator.
5. **Selected section panel** (below the strip, or to the right on wide screens): locator name and time; what it is in plain words ("Drop 2 · electro drums · amber"); the override dropdown; the Note box; Looks right / Redo. Orphaned cards appear here as a short "Needs a home" list with a "reattach to" dropdown, only when there are any.

Everything else goes into the `Tools ▾` drawer, closed by default, each item once, each with a one-line tooltip saying what it does and whether it overwrites anything: Update from Ableton (track / album), Rebuild progressions, Rebuild storyboard, Rebuild stills, Generate drafts, Album score dry run, progression / reverse / max stage / start stage / shape, Contact sheet, Watch the album, Watch the handovers, timing measurements table, album lanes (plan 36, if present).

Remove from the default view: per-card duplicate controls that repeat the section panel, repeated track headers, the always-open card grid for every track. The full card grid can stay as a Tools view ("All cards") if anything still needs it.

Keyboard: Space play/pause, ←/→ previous/next section, ↑/↓ previous/next track, N focus the Note box. A one-line dismissible hint at the top: "Pick a track, press play, click a section to jump. Write what you want in the Note box."

URL: `&track=<id>` selects the track; the worksheet's Storyboard links pass it. Default: last reviewed, else the first track with locators and a good render (never Outhere's 56 s clip).

## Part D: speed

Brian: "quite slow when I click it, there seems to be lag."

D1. Measure first: time from clicking a section block or pressing play to (a) audio playing at the right time and (b) the first frame of the new section. Record before/after in the report for Kohnut Charm.
D2. Likely causes to check and fix: the whole album's stage, cards or stills rebuilt on each click; audio re-fetched instead of seeking; JSON storyboard reparsed per frame; layout thrash from re-rendering every card. Targets: click to audio under 150 ms, click to correct frame under 300 ms, switching track under 1 s on Brian's MacBook Pro.
D3. Only one stage instance on the page. Preload the selected track's audio (`preload="auto"`) and the next track's metadata.

## Part E: tools tidy and navigation (from plan 37)

Do plan 37 Part A (audit and removals, one commit per removed tool), Part C (dev bar: Worksheet · Storyboard · Writing, plus a Tools ▾ menu) and Part D (tests and `CODEX-TOOLS.md`) in this run.

## Part F: tests and report

F1. Tests: newest set/render selection (matching names, Backup ignored, short clip refused, set newer than render keeps current render, the Eve case from A2b); uppercase-only markers; `~` without space; end marker; the Kohnut Charm table above from a fixture copy of its locators; the review screen shows each control once (assert no duplicate buttons by label); section strip matches majors and roles; clicking a block seeks; tick toggle off by default; notes, overrides and orphan reattachment still save; private notes never in `dist/`.
F2. Run `npm run vu:update -- --apply` for Kohnut Charm only, then the full checks: `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, the plan 33 browser timing check for Kohnut Charm.
F3. Report in `CODEX-REVIEW-SCREEN.md`: Kohnut Charm's before/after set, render, duration and section table; the speed measurements; screenshots of the new screen (desktop and narrow) with Kohnut Charm selected; Kohnut Charm's contact sheet; the dry-run `vu:update` lines for the other eight tracks with every set and render considered (don't apply them), confirming Eve now picks its newest `_cm26_safe` set and render. No deploy, no push.
