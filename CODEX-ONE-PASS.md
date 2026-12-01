# Plan 59: checkpoint report

In progress. Nothing pushed or deployed. Brian's protected files and existing catalogue/fixture edits remain untouched.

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

Registry committed as `82274b1`. Plan 58 C adds the grouped catalogue, Solo, policy controls, per-section picker, ID chips and a real-canvas contact-sheet download to the existing Vũ storyboard. Four gates pass with 454 tests. Current stories remain at most 8000 bytes. Browser Solo/Save/capture verification is pending. Controls committed as `219c490`. Scheduling committed as `216cf51`, with 456 passing tests, and current private stories stay below 8 KiB. The public index carries only policy, never Vũ selections. See `CODEX-TECHNIQUES.md`.

## E. Add living faces

Five optional living face families are implemented alongside the existing faces. All start available and require explicit section selection. Native clocks, three-second world-ramp transitions, a once-track signature and reduced motion are covered by tests. Four gates pass with 459 tests. Full-resolution M1 cost, family clips, terminator sheet and browser appearance remain unverified. See `CODEX-LIVING-FACE.md`.

## F. Handoff and limits

The one-pass work is not complete. Physical-phone performance and sample-accurate gapless audio are not certified. Review surfaces remain `/lab/storyboard?album=vu` and `/lab/storyboard?improv=1`. Do not push this checkpoint as if the entire plan were finished.
