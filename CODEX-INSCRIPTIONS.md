# Inscription implementation

Implemented Plan B in the existing point pass. Desktop and phone contact captures are in `artifacts/inscriptions/`; `verification.json` records the actual rendered cohort, target rectangle and lifecycle checks. These are silent transport previews of the real renderer, not audio-aligned title-entry recordings.

- `inscriptions.ts`: deterministic title/confirmed-chapter/authored-peak cues, two-line fitting, free-rectangle placement, seeded edge-biased blue-noise target sampling, and once-per-session title consumption.
- `inscription-targets.ts`: idle canvas rasterisation in Geist Variable at 2× sampling resolution; one 128×48 RGBA16F texture per prepared cue. Up to 6,144 existing dust grains on desktop, 3,072 on phones, and 2,048 at quality ≤0.5. The phone cohort includes existing middle-depth grains: only 1,050 near grains exist on phones, so a near-only cohort could not meet the requested count.
- `inscription-player.ts`: native playback lifecycle, next-cue preparation, pause/resume, 0.6-second seek/item cancellation, UI obstruction checks and caption fallback. Title consumption persists through controller replacement and shuffle-back. A seek during a pending data load suppresses that title too.
- The existing dust vertex shader assembles grains over 1.6–2.4 seconds, holds for three seconds, breathes below one CSS pixel and dissolves over 2.5 seconds along the director wind. No extra render pass or dynamic particle geometry. Only active cohort vertices sample glyph targets.
- `/sky` has text, cohort, assembly and placement-debug controls. `?inscriptions=0` disables the feature for comparison. `inspect().inscription` exposes actual rendered state in development.

The static per-vertex cohort attribute is permitted by the plan. Target preparation allocates outside the animation path; normal frame updates reuse existing uniforms. Menus and fullscreen HUD changes are watched through a mutation observer rather than querying DOM rectangles each frame. The final shader exclusion and display-highlight ceiling remain in force. Words use the existing cover-derived accent; screen-reader player announcements remain unchanged. During assembly the director and onset cohorts duck, and glint showers are suppressed.

Five browser scenarios passed: a short title, a two-line title, a chapter-style label, and 465px and 375px phone viewports. Each scenario verified frozen inscription age on pause, continuation on resume, cancellation on seek and reduced-motion fallback. Five deterministic unit tests cover cue provenance, line/length fallback, placement, seeded sampling and session lifetime. Astro check completed with zero errors. Full-suite/build results are recorded with the director report.

GPU and actual-route safety measurements are recorded separately below after their verification scripts complete. The original 8ms user measurement cannot be assumed as this run's baseline.

## Rendered evidence and GPU measurement

`artifacts/inscriptions/routes/verification.json` verifies actual home listening and fullscreen surfaces at 1440, 465 and 375 CSS px. All six placements found empty sky. Opening the real navigation dialog cleared the word within the 150ms probe. The player live regions remain present; while grains form text, a visual-only opacity rule hides the focus HUD's duplicate caption. Screenshots include placement outlines solely for review.

The M1 renderer was identified as `ANGLE Metal Renderer: Apple M1`. The final desktop near-only cohort was rechecked at 1527×851 CSS px, DPR2, fixed quality1 and 247,000 points. Latest raw means were **18.29ms inactive → 22.48ms active (+4.19ms)**. Paired values were 9.45→14.97, 13.19→18.85, 26.39→32.83 and 24.13→23.29ms. Earlier mixed-depth runs measured 10.45→8.10ms, showing substantial run-to-run drift; those earlier results do not certify the final cohort.

The requested ≤0.3ms added-GPU target is **not established**; the latest run exceeds it. Retain the raw values and investigate with a warmed, matched-pose probe before declaring performance acceptance. Target texture fetches, active-cohort curl/exclusion work and fill cost are optimization candidates, not proven causes. No heap-allocation profile was captured for inscriptions. Browser lifecycle/placement checks passed; this is separate from the open performance criterion.

Reproduce the evidence with the running preview's actual URL:

```sh
LAB_URL=http://127.0.0.1:4367 node scripts/verify-inscriptions.mjs
LAB_URL=http://127.0.0.1:4367 node scripts/verify-inscription-routes.mjs
LAB_URL=http://127.0.0.1:4367 node scripts/measure-inscriptions.mjs
```
