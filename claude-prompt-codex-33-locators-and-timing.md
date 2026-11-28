# Codex plan 33: locators are authoritative, timing lands on the music

_Written by Claude, 2026-11-27. No new locator syntax. Descriptions go in the existing per-section Note box on the Vũ storyboard. Order of work: (1) Brian's locator pass and an "update Vũ" refresh, (2) nail the timing (this plan, Part 1), (3) later, design decisions from his notes and music-driven reactivity (Part 2)._

## Workflow

1. Brian does a pass on each Vũ song: Save As with a new set name, adjust or add locators (many may stay the same), render with the same name.
2. Brian asks Claude to "update Vũ". Claude points every Vũ track at its newest set and render, re-reads the locators, rebuilds the storyboard and reports per track: locators added, moved, renamed or removed, and any card that lost its locator. Existing notes and statuses survive because cards are keyed to locator names.
3. Brian writes a description in each section's Note box on /lab/storyboard?album=vu. Some sections will be precise (weather themes), some vague. Sections may move between songs later.
4. Codex does Part 1 so every transition lands on its locator.
5. Brian and Claude read the notes together and pick a small set of sensible, flowing design moves per section (Part 2).

## What's wrong now (confirmed in the code)

1. **Extra automatic boundaries.** `scripts/section-plan.mjs` `splitLongSections` cuts any section longer than 50 s at the strongest bar-aligned change (`source:'inferred-split'`). `planSections` runs it even when locators exist. Cloud Again's 31.48 s and 182.95 s boundaries come from this.
2. **Unlinked cards.** Cards in `.local-tracks/authoring/<slug>.json` without `anchor.locator` fall back to `anchor.fallbackT` seconds, so moving a locator leaves them behind.
3. **Late transitions.** `src/components/stage/weather-timeline.ts` `sampleWeatherTimeline` blends over 4 s *starting at* the boundary (`(time-current.at)/4`, smoothstep). The visible change lands roughly 2 s late. The arc ladder's major entry also ramps over 3 s.
4. **Single-BPM conversion.** `scripts/album-storyboard.mjs` (~line 470) converts locator beats to seconds with one BPM: `(beats - exportOriginQuarterNotes) * 60 / bpm`. Tempo automation or a wrong export origin drifts.
5. **Music barely reaches the screen.** The only audio data is a 4 Hz, four-band analysis of the mix plus onsets, heavily smoothed: energy only moves light between .75 and 1, the ladder stores light at 96 samples, tempo never drives a beat grid. Part 2 deals with this.
6. **AV view entry.** Clicking the Vũ cover opens the track list. Claude already fixed the case where switching into Vũ mid-playback didn't enter the AV view (uncommitted change in `src/lib/ui-mode.ts`).

## Part 1 prompt for Codex (timing)

```
Repo: ~/Desktop/Code/rdelune/personalsite, branch codex/visual. Leave the uncommitted
home-framing fix, posters, catalogue edits and scripts/check-home-framing.mjs alone
(commit them first as their own commit if they pass npm run check). Claude left an
uncommitted change in src/lib/ui-mode.ts (enter AV view when switching into an AV album
mid-playback): review it, add a test, commit it separately. Don't touch wip-page/.
No new locator syntax. Section descriptions live in each card's existing Note field.

A. Locators own structure
A1. In section-plan.mjs, when majors (locators) exist, do NOT call splitLongSections.
    Section starts = 0 + locator majors only. Keep the split for tracks with no locators.
A2. Remove 'inferred-split' starts from saved plans whose locatorDigest has locators.
    Keep source:'manual' splits and list them in the report.
A3. Warn (don't split) for any locator section over 90 s.

B. Cards follow locators
B1. Re-anchor every card that only has fallbackT to the nearest locator within 2 s.
    Otherwise mark it orphaned and list it. Never drop a card, note or status.
B2. When a set is updated and a locator is renamed, moved or removed, keep the card,
    its note and status: match by name first, then by occurrence order, then by
    nearest time within 4 s. Show orphaned cards at the top of the track on the board
    with a "reattach to" dropdown of the current locators.
B3. Notes stay private: never in the feed, the public storyboards or dist/.

C. Change lands on the locator
C1. weather-timeline.ts: the main change reaches ~70% at the locator (short lead-in,
    about 0.5 s, steep curve), then lines, mist and rain density settle over ~3 s.
    Seek stays pure (same time, same frame).
C2. Same rule for section-look.ts, section-hits.ts, orchestration.ts and the arc
    ladder major entry: headline colour/light change on the locator, settling after.
C3. Reduced motion: instant cut, no lead-in.
C4. Add a timing check view: /lab/storyboard?album=vu&timing=1 plays a track with a
    thin playhead strip, locator ticks, and a flash/tick sound at each locator so Brian
    can hear and see whether the visual change hits it. Log measured visual-change time
    vs locator time per boundary (from the render loop's blend value) in the console
    and in a small table on the page.

D. Tempo-correct times
D1. Convert locator beats to seconds by integrating the tempo automation from the .als
    (studio-projects.py --inspect already parses the project). Fall back to single BPM
    only with no automation, and say so.
D2. Check the export origin against the render length. Flag any track where locators
    would land more than 50 ms off.

G. AV album entry
G1. Clicking the Vũ cover (any audiovisual album) starts the experience from track 1 in
    the zoomed-out AV view. Keep a small "Tracks" link to the track list.
G2. Audio albums unchanged.

E. Tests and report
E1. Tests: no inferred splits with locators, re-anchoring and orphan handling (rename,
    move, remove), notes never in dist/, blend >=70% at the locator, seek purity,
    tempo-map conversion with a synthetic 120->90 ramp, AV entry on cover click and on
    switching mid-playback.
E2. npm test (MIX_PYTHON=/usr/local/bin/python3.11), npm run check, npm run build.
    Don't claim a command passed unless you saw it pass.
E3. Report in CODEX-LOCATORS.md: per Vũ track, boundary list before/after, re-anchored
    and orphaned cards, tempo source, drift, and the timing table from C4.
    Do not deploy or push.
```

## Part 2 (later, after Brian's notes are in)

Not for Codex yet. Once the notes exist, Claude reads them across the album and proposes a short set of moves per section, reusing what already works (colour changes at locators, rain, mist, lines, faces). Candidates to make the music visible:

- Read MIDI notes from the .als for clearly named tracks (Kick, Snare, Hats, Bass, Lead, Pad, Vox) and map them to existing channels: kick to a light pulse, snare to a particle burst, hats to rain or twinkle, bass to surface glow, lead to line brightness, pads to slow palette drift.
- Widen the existing loudness coupling (light 0.45 to 1 instead of 0.75 to 1) and make hits visible.
- A debug strip with one lane per part so Brian can see what drives what.

## Live site

A WIP holding page is in `wip-page/` (git-ignored). Deploy: `npx wrangler pages deploy wip-page --project-name rdelune-personalsite --branch main`. Restore by rolling back to the previous production deployment in Cloudflare Pages.
