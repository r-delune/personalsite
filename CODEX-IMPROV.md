# Plan 57 — improv storyboards

Completed 1 December 2026. Ready for Brian's review before he pushes. Nothing pushed or deployed.

## Result

Published non-Vũ songs can enter their automatic storyboard with the dock's **Visuals** button or **F**. Browsing stays calm; idle auto-entry remains audiovisual-only. Vũ retains its authored storyboards. Mixes retain the calm stage.

Each song keeps one of the six plan-53 worlds, with section intensity, one peak signature, a smooth opening from black and an ending fade. Reveals are explicitly disabled pending plan 56. Analysis is seeded by track ID; relative bands and tempo avoid treating nearly every normalized master as Storm. The public index covers 92 songs: 22 Drift, 22 Ocean, 22 Ember, 14 Rain, 11 Storm and 1 Snow before session adjustments.

The previous two worlds are remembered per session; reloading the current selection preserves its choice. Album orders have prepared assignments without neighbouring repeats. Explicit locks take priority over variety. Since the signature belongs to the world, neighbouring automatic signatures also differ. Reveal-variety checks are deferred while reveals are off.

The existing storyboard route has a read-only improv mode at `/lab/storyboard?improv=1`, with native playback/seek, section jumps, six-world preview and **Fix this world**. No separate review route was added. The Vũ lab and listening-note handlers remain intact.

## Deliberate departures

Brian explicitly forbade writes to `inputs/catalogue-edits.json`, so world locks live in a separate catalogue overlay, `inputs/improv-worlds.json`. Its local-only endpoint accepts published non-Vũ IDs and validated worlds with the existing studio token and same-origin gate. It cannot save reveals or Vũ worlds. The generated `public/data/improvs.json` contains public analysis and assignments only.

The first loudest section sometimes began at zero; an initial capture exposed its peak being swallowed by the opening. Its signature is now placed inside that section after the opening, with a regression test. The conservative kick detector requires 30 uninterrupted seconds of low-band periodic contrast, rather than trusting BPM. It currently certifies no pulse in the 92 published scores; none is invented from uncertain 4 Hz evidence. Actual drum transcription is beyond this analysis resolution.

## Review evidence

[Ten peak overview](artifacts/plan57/ten-peaks.png). Each linked sheet below contains opening, peak and ending, sought through the real review controls with native audio time. Ten IDs were selected with a seeded shuffle (20261201), then played through one session. Recorded worlds were Storm → Ember → Ocean → Storm → Rain → Ember → Drift → Rain → Ember → Drift: no previous-two repeat. Every sample has reveal `none` and pulse `none`.

Numbers are normalized mean energy/low/mid/high and sparse fraction/intro seconds/dynamic range. The reason records session contrast when it selects an alternate.

| Track / contact sheet | World | E/L/M/H | Sparse/intro/dynamic | Reason |
| --- | --- | --- | --- | --- |
| [Ftrlghtsun · relier](artifacts/plan57/01-sheet.png) | storm | 0.866/0.84/0.838/0.658 | 0.039/1/0.224 | storm · fast, busy and bright · one signature · no sustained kick pulse |
| [Castle45 · roam](artifacts/plan57/02-sheet.png) | ember | 0.682/0.621/0.699/0.558 | 0.028/6.75/0.388 | ember · punchy mid-band weight · one signature · no sustained kick pulse |
| [More Important Things · roam](artifacts/plan57/03-sheet.png) | ocean | 0.818/0.753/0.728/0.578 | 0.028/0/0.322 | ocean · low-band weight and slow tempo · one signature · no sustained kick pulse |
| [Athena · relier](artifacts/plan57/04-sheet.png) | storm | 0.748/0.785/0.562/0.691 | 0.098/40.75/0.753 | storm · fast, busy and bright · one signature · no sustained kick pulse |
| [Slow Cloud · Brían Diolún](artifacts/plan57/05-sheet.png) | rain | 0.725/0.766/0.696/0.746 | 0.044/8.5/0.557 | rain · high-band shimmer · one signature · no sustained kick pulse |
| [Rilibigshew · roam](artifacts/plan57/06-sheet.png) | ember | 0.558/0.651/0.551/0.501 | 0.073/0/0.569 | ember · calm or sparse analysis · contrast with neighbouring worlds · one signature · no sustained kick pulse |
| [Fog · Brían Diolún](artifacts/plan57/07-sheet.png) | drift | 0.621/0.511/0.65/0.674 | 0.092/0.25/0.608 | drift · high-band shimmer · contrast with neighbouring worlds · one signature · no sustained kick pulse |
| [Grso · Brían Diolún](artifacts/plan57/08-sheet.png) | rain | 0.648/0.471/0.61/0.469 | 0.098/0/0.706 | rain · punchy mid-band weight · contrast with neighbouring worlds · one signature · no sustained kick pulse |
| [Subtangent · Brían Diolún](artifacts/plan57/09-sheet.png) | ember | 0.801/0.72/0.802/0.687 | 0.028/0.5/0.298 | ember · punchy mid-band weight · one signature · no sustained kick pulse |
| [Pc2 Adapter · ROAM](artifacts/plan57/10-sheet.png) | drift | 0.499/0.586/0.599/0.586 | 0.214/10.5/0.745 | drift · calm or sparse analysis · one signature · no sustained kick pulse |

## Validation

- `npm test`: **435 passed**, no skips. The first sandboxed run could not bind localhost for the existing phone-gateway test; the authorized network-enabled rerun passed the full suite.
- `npm run check`: zero errors, zero warnings, 47 existing hints.
- `npm run build`: passed all production checks, 55 pages, coming-soon exclusions and stage-source limits. Lazy runtime: 177,969 raw bytes / 63,153 Node gzip. PWA cache: 2.59 MiB.
- `node scripts/check-locator-privacy.mjs`: passed.
- All 92 generated stories pass validation, have exactly one peak and no reveal; authored album arcs are excluded.
- Browser: Visuals and F enter the built ordinary-song storyboard; F returns to browse with the particle core off. Vũ still says coming soon publicly. Preview, seek, world picker and Fix this world were exercised. The test lock was cleared through its own store afterward. No captured browser errors.
- Desktop active GPU sample: about 60 fps / 6.84 ms in the development lab. This is a sample, not a full device budget certification. The browser viewport override failed to change the actual 1280×720 viewport, so phone layout/performance is **not certified**; the existing phone particle tier remains available.
- `git diff --check`: passed. SHA-256, byte length and nanosecond modification times of listening notes, `worlds-vu.json` and `inputs/catalogue-edits.json` match the before-QA snapshot.

Local QA captures and logs are under `artifacts/plan57/` (ignored generated output). Existing changes to the catalogue and playable fixture, and existing deployment artifacts, were left out of this commit.

Next in Brian's order: plan 54 B–D, then 56, 55, and 53 D. Retirement under 53 D still requires Brian to have watched the worlds.
