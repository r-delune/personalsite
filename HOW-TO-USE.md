# Using the local tools

Open the local site at [127.0.0.1:4357](http://127.0.0.1:4357). The development bar keeps Worksheet, Storyboard and Writing visible. Specialist tools live in **Tools ▾**; none of these pages is published by a production build.

## Worksheet

Use `/worksheet` for tune checklists, album ordering and publication. Expand a tune to inspect its set/render, add it to an album, or open **Storyboard ↗** on that tune. Old `/albums` and `/unreleased` bookmarks still redirect here.

Choose an album with `/worksheet?album=vu`, a checklist with `?tune=<id>`, or audio preview with `?play=<id>`. Audio/Audiovisual choices and album edits remain local until you explicitly publish.

## Storyboard

Use `/lab/storyboard?album=vu&track=<id>` to review one track. Press Play, click a locator block to seek and play, and leave its Note or mark Looks right / Redo. Tick at locators is off by default; enable it to hear a soft tick and see the block edge light on each locator.

Use **Tools ▾ → Update this track** to rescan Ableton sets and matching renders, analyse the chosen recording and rebuild drafts while retaining notes. **Update whole album** applies the same operation to every Vũ track. `npm run vu:update` is a dry run; add `-- --apply --only=roam:1073` to apply Kohnut Charm only.

The URL wins over the last reviewed track; the initial selection skips missing/short exports. Space toggles playback, left/right selects sections, up/down selects tracks, and N focuses the note. The closed **Tools** drawer holds progression A–F, start/max stage, shape and reverse, advanced card controls, rebuilds, contact sheets, album weather lanes and the timing table. Notes, statuses and orphan reattachment save privately on this Mac.

## Writing

Use `/writing` for the blog and `/writing/desk` to create or edit drafts. Preview and publication remain in the writing workflow.

## Weather

Use `/lab/weather` for detailed weather, particle and saved-look tuning on this Mac. Saved authoring changes are explicit; the storyboard is the simpler review screen.

## Sky

Use `/sky` to inspect songs with the parameter controls and rung overlay. Album weather is computed from the current Vũ order and selected render lengths.

## Faces

Use `/lab/faces` as a visual reference for the available surface faces. It is a local gallery, not another place to write section notes.

## Photo review

Use `/photo-review` to approve or reject suggestions from the photo pipeline. Approving a suggestion does not publish it; the photo publishing command remains separate.

## Cues

Use `/cues` for mix cues and suggested mix chapter changes. Confirming a chapter and saving a visual cue are separate actions; Vũ's private review uses its Ableton locators and cards.

## Stage lab

Use `/lab` for renderer diagnostics, deterministic clocks, seed/quality controls and capture/readback tests. It remains available because contact sheets and regression tools depend on it.

## Studio versions

Use `/studio` to audition and select replacement recordings, restore the published version or export the private resync history. The worksheet shows render/set details; this picker supplies the selection and restoration actions.

Finished plans live in `docs/codex-plans/`; historical reports live in `docs/archive/`. No tool cleanup deletes local music, authoring, saved looks, notes or databases.

## Locator words for Vũ (Ableton)

Write the words in any case at the start of a locator's name (`break with strings`, `beauty bell arrives`). In capitals they count anywhere in the name (`bells PEAK`). Lowercase words later in the name are just part of the label, so `cymbal back in drop` is a plain section. If a track has a lowercase `peak` and a capital `PEAK`, the capital one wins. A locator called `end`, `ends` or `song finished` marks the end. Locators after the render ends are ignored with a warning.

| Word | What it does |
|---|---|
| any plain name | A new section; the visuals move up one step |
| `PEAK` | The biggest moment, one per track: the colours brighten and open up |
| `BREAK` | A breakdown: strips back, then the next section returns higher |
| `DROP` | A hard hit after a build (the section after a `BREAK` is a drop already) |
| `BUILD` | A build-up: tightens and previews the next set-piece |
| `BEAUTY` | An emotional moment: the colours turn rose gold, far particles go soft |
| `FADEOUT` | Where the outro starts |
| `SHIFT` | A change of scene without more energy (void, particle planet or digital surface) |
| `HIT` | One moment, not a section: a full-strength shockwave exactly there |
| `THEME1` `THEME2` `THEME3` | Marks a recurring album theme (signatures to come) |
| `~ name` | A small change only: a colour shift |

Words combine: `bass PEAK THEME1`, `stab HIT`, `~ THEME2`. Keep sections at least 8 s apart.
