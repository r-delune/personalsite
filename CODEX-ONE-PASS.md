# Plan 59: review handback

Implementation is complete and committed for review. Required browser evidence and full-resolution performance certification remain open as listed below. Nothing was pushed or deployed. Brian's protected files retain the same contents and modification times. His existing catalogue/fixture edits remain outside every commit.

## A. Finish plan 56

Implemented and checked. Commit: `40f2715`. [Detailed report](CODEX-SNOW-AND-REVEALS.md).

450 tests pass. Type check, production build, privacy scan, 8 KiB private-story limits and whitespace checks pass. Six reveals were measured on M1 below 2 ms in the documented rendering configuration, with raw samples, clips and a contact sheet. No visual effect was deleted or retired. The save-control redraw and distant-globe painter fixes have CPU regression coverage but need a final browser recheck after browser-control tools became unavailable.

## B. Repo tidy-up

Implemented. Commit: `2242e83`.

`AGENTS.md` has 35 lines and the exact hard rules from plan 59. `CLAUDE.md` is a relative symlink to it. Six finished plan/report files are archived under `docs/history/`. All 155 historical rows for D-001 through D-150 are preserved, including repeated rows. The active index points into the archive. Seven verified zero-byte temporary files were removed. `.rgignore` excludes the requested historical/private/generated trees. Architecture and active archived-plan links are updated. No source folders or Git history were reorganized.

Validation: the four portable gates pass with 450 tests. Protected files remain unchanged.

## C. Rim colour

The overwrite was confirmed in `BODY_FRAGMENT`. The new rim blends the section/world contribution with the existing rim contribution, then normalizes to the previous rim's linear luminance. No effect or brightness envelope is removed. Numerical tests cover different world colours, black and neutral inputs.

The four gates pass with 451 tests. Before references from the real Vũ renderer are saved under `artifacts/plan59/rim/` for Kohnut Charm and Cloud Again. They are references from the earlier reveal check, not a controlled paired capture. After screenshots and browser colour review remain unchecked because browser control is unavailable. Commit: `ee9b234`.

## D. Technique catalogue

Registry committed as `82274b1`. Plan 58 C adds the grouped catalogue, Solo, policy controls, per-section picker, ID chips and a real-canvas contact-sheet download to the existing Vũ storyboard. The controls checkpoint passed all four gates with 454 tests. Browser Solo/Save/capture verification is pending. Controls committed as `219c490`. Scheduling committed as `216cf51`, with 456 passing tests, and current private stories stay below 8 KiB. The public index carries only policy, never Vũ selections. See `CODEX-TECHNIQUES.md`.

## E. Add living faces

Commit: `c5d3bbe`. Five optional living face families are implemented alongside the existing faces. All start available and require explicit section selection. Native clocks, three-second world-ramp transitions, a once-track signature and reduced motion are covered by tests. Four gates pass with 459 tests. Full-resolution M1 cost, family clips, terminator sheet and browser appearance remain unverified. See `CODEX-LIVING-FACE.md`.

## F. Final checks and handback

The final policy audit is committed as `99ac6a0`. It enforces world eligibility, status suppression, world-specific weather and cross-store reveal/save limits. All four final gates pass: **464 tests**, check with **0 errors and 0 warnings** (47 existing hints), build, and the private card-note scan. Every stage TypeScript source is under 40 KB. All nine private stories validate and remain under 8192 bytes, with a largest payload of **8136 bytes**. Final logs are in `artifacts/plan59/final/`.

| Part | Commit | Result |
|---|---|---|
| A / 56 | `40f2715` | Snow and six late reveals |
| B | `2242e83` | Agent rules and history tidy-up |
| C | `ee9b234` | Rim colour blend with unchanged luminance |
| D / 58 A | `82274b1` | Stable catalogue and executable drivers |
| D / 58 C | `219c490` | Existing-storyboard catalogue and section controls |
| D / 58 D | `216cf51` | Seeded catalogue moments for improvs |
| E / 55 | `c5d3bbe` | Five optional living faces |
| F audit | `99ac6a0` | Eligibility, off-policy and save contracts |

Every commit is authored as Brian Diolún <bdillon@live.ie> and includes only named files from this work. The final documentation checkpoint follows these implementation commits. No visual effect was deleted or retired. Plan 53 D remains cancelled.

### Review links

The local preview is running on port 4359. Both routes were checked to return HTTP 200. This is a route check, not browser certification.

- [Vũ storyboard, catalogue and reveals](http://127.0.0.1:4359/lab/storyboard?album=vu)
- [Ordinary-track improvs](http://127.0.0.1:4359/lab/storyboard?improv=1)

In Vũ, open **Tools → Technique catalogue** for Solo, policy, Improv checkboxes and exports. **Section techniques** is in the selected-section card. A checkbox previews immediately, and Save section techniques keeps it. Living faces remain available until explicitly chosen. Note chips edit only the text draft and leave Brian's existing Save note control in charge.

### Still unchecked

Browser-control tools became unavailable after the initial reveal captures. No alternative browser automation was used. The remaining evidence is:

- Final Snow Save/redraw and distant-globe painter fixes in the real renderer.
- Controlled rim before/after screenshots on two different worlds.
- Catalogue Solo/status/section save flows, restored sky/history appearance, and the real-renderer catalogue contact sheet.
- Living-face shader appearance, full-resolution M1 cost against 1.5 ms, five 20-second clips, and the 0/30/60/90-second terminator sheet. Review controls are implemented, but no capture or timing result is claimed.
- Full-resolution reveal costs beyond the earlier documented small-stage measurement, physical-phone performance, the full album transition matrix and sample-accurate gapless audio.

This is ready for Brian's review, with the above verification still required before treating the work as fully certified. Nothing was pushed or deployed.
