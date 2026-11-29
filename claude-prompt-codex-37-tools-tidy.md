# Codex plan 37: one clear review screen, fewer tools

_Written by Claude, 2026-11-29, for Brian. Brian opened the Vũ storyboard for the first time and found it confusing: too much on one page, and "Play + ticks" seemed to do nothing (the timing picker defaults to the first track, Outhere, whose selected render is a 56 s clip). There are also old tools behind "Old tools" in the dev bar. Goal: keep what's good, remove what isn't, and give Brian one simple screen for reviewing a track against its locators. Run after plan 35 is committed. It can run before or after plan 36; if 36 is in, keep its album lanes inside the Tools drawer (Part B4)._

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`. Commit plan 35's work first as its own commits if it passes `npm test` / `npm run check` / `npm run build`. Leave Claude's uncommitted worksheet changes alone unless a step below names them (`src/lab/worksheet.astro`, `scripts/studio-worksheet.mjs`, `scripts/catalogue-edits.mjs`, `tests/catalogue-edits.test.mjs`), and leave the poster/layout work alone. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries.

Removing a tool means removing its page, route, dev-bar link, page-only scripts and tests in one commit per tool, so each removal can be reverted on its own. Never delete data: `inputs/`, `.local-tracks/`, `artifacts/`, authoring files, `samples.db`, saved looks and notes all stay. If a script is also used by the build, the feed, publishing, mixes or tests for something that stays, keep it.

## Part A: audit (report before removing anything)

For every dev tool, write one row in `CODEX-TOOLS.md`: what it is for, what data it reads and writes, what else depends on it (routes, scripts, tests, other pages, plan docs), whether the storyboard or worksheet already covers it, and the decision.

Tools: `/worksheet`, `/lab/storyboard`, `/lab/weather` (weather workbench), `/sky`, `/writing` (+ desk, preview, published), `/cues`, `/lab` (stage lab), `/lab/faces`, `/photo-review`, `/studio` (studio versions), `src/lab/albums.astro` (old album editor, `/albums` already redirects to the worksheet), `src/lab/local-tracks.astro` (old unreleased list, `/unreleased` already redirects).

Default decisions (follow them unless the audit finds a function nothing else covers; then keep it under Tools and say why):

| Tool | Default | Notes |
|---|---|---|
| Worksheet | Keep, top bar | Audio checklist, albums, publishing |
| Storyboard | Keep, top bar, redesign (Part B) | The one place to review visuals |
| Writing | Keep, top bar | Blog |
| Weather workbench | Keep, Tools menu | For hand-tuning a look; progressions make it rare |
| Sky | Keep, Tools menu | Parameter tuning and rung overlay |
| Faces gallery | Keep, Tools menu | Reference for what each face looks like |
| Photo review | Keep, Tools menu, if the photo pipeline is still used; otherwise remove | |
| Cues | Remove if only used for Vũ section review (locators now own structure). Keep under Tools if mixes still depend on it (`mix:evaluate-cues`, mix sections) | Check the arc-ladder precedence "reviewed /cues edits": if Vũ no longer reads it, drop that input path too, with tests |
| Stage lab `/lab` | Remove if Sky + storyboard cover it | |
| Studio versions `/studio` | Remove if the worksheet's set and render details cover it | Keep the scripts the worksheet uses |
| `albums.astro`, `local-tracks.astro` | Remove (already redirected) | Keep the redirects |

## Part B: the storyboard becomes a review screen

Default view (`/lab/storyboard?album=vu`), one track at a time:

B1. Top: a track picker (album order, with each track's progression letter), Play/Pause, and a "Tick at locators" toggle (off by default). The selected track comes from the URL (`&track=<id>`), else the last one reviewed, else the first track with locators. Never default to a track whose selected render is flagged short or missing; show that flag on the picker instead.

B2. The picture: the real stage, large, playing the selected track's render.

B3. Under it, the section strip: one block per section across the full track width, labelled with the locator name, coloured by role (stage shade, BREAK, DROP, BUILD, BEAUTY, PEAK, FADEOUT each with a clear badge), minors as thin ticks, and a moving playhead. Click a block to jump there and play. This strip is the timing check: when the tick toggle is on, a soft tick sounds and the block edge flashes at each locator, so Brian sees and hears whether the picture changes on it. Keep the measured timing table from plan 33, but inside the Tools drawer.

B4. To the right of the picture (or below on narrow screens), the selected section's card only: its name and time, its role and stage in plain words ("Break 2 · amber"), the override dropdown from plan 35, the Note box, and a Looks right / Redo pair. Orphaned cards from plan 33 show as a short list at the top of this panel with their "reattach to" dropdown, only when there are any.

B5. A "Tools" drawer, closed by default, holding everything else: Rebuild storyboard, Rebuild stills, Rebuild progressions, Generate drafts, Album score dry run, progression / reverse / maxStage / startStage / shape settings, Contact sheet, Watch the album, Watch the handovers, the timing table, plan 36's album lanes. Each button gets a one-line tooltip saying what it does and whether it overwrites anything.

B6. Keyboard: Space play/pause, ←/→ previous/next section, ↑/↓ previous/next track, N focus the Note box.

B7. A one-line hint at the top, dismissible: "Pick a track, press play, click a section to jump. Write what you want in the Note box."

B8. Everything that exists today keeps working, including notes, statuses, overrides and orphan handling. This is layout and defaults, not new behaviour.

## Part C: navigation

C1. Dev bar: `Worksheet · Storyboard · Writing` on the left, a `Tools ▾` menu on the right with the kept tools (Weather, Sky, Faces, Photo review, Cues if kept). Remove the "Old tools" label.
C2. The worksheet's "Storyboard ↗" links open the review screen on that track (`&track=<id>`).
C3. Update `HOW-TO-USE.md` with a short section per kept tool: what it's for, in one or two plain sentences.

## Part D: tests and report

D1. Tests: dev links match the kept tools; removed routes return 404 in dev (redirects still work); storyboard default track selection (URL, last reviewed, first with locators, skips short renders); section strip blocks match the track's majors and roles; clicking a block seeks to its start; tick toggle off by default; notes, overrides and orphan reattachment still save; private notes never in `dist/`.
D2. `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, the plan 33 browser timing check.
D3. `CODEX-TOOLS.md`: the audit table, what was removed (with commit hashes so each can be reverted), what moved to Tools, screenshots of the new review screen for Kohnut Charm (desktop and narrow). No deploy, no push.
