# Plan 24 — first impression

Work in progress. No publication or deployment.

The pending Plan 22 rendered luminance screen passed in all three maximum-control
cases. Weather review checkpoint: e8e40e2. Effects remain private and unapproved.

## Part A

The circular playhead drawing is removed. Its component retains its import path
for existing review tools but now renders a horizontal bottom-edge hairline,
with horizontal pointer seeking and section ticks only while hovered. The
existing HUD range retains keyboard and screen-reader behavior and becomes
visible when the controls wake. The idle timeout is 2.5 seconds. Shader orbits
and debris rings default off; rings=a/b/c remain comparison options.

Validation: 263 tests passed; Astro check: zero errors/warnings, 19 hints.
Actual Chrome visit to Music, first Play, automatic focus entry: zero .orbit
nodes, one visible .focus-progress, zero page errors. The initial test wrongly
looked for a Visuals button after playback had already entered focus mode;
that timeout is not treated as a product failure.

A catalogue fixture with no scoreUrl exposed a separate optional-field type
error in Shell. The working tree now guards both track and fallback analysis
metadata. That edit remains separate from the Part A commit, alongside the
ongoing catalogue work.

## Playback entry points — initial findings

Home chooses one random playable public song per visit through getInitialTrackId;
the idle player and first keyboard/Listen action share that choice. Outhere is
not guaranteed. The current fixture has ten songs; its first fallback is Outhere
(id 9708621938833), currently in Dream Returner. A real Music-page first Play
selected Outhere. Vũ's private running order also starts with Outhere. These are
current local catalogue observations; the public first choice remains random.

## Current continuation checkpoint

Part B implements deterministic native-time light-direction sweep, visible
surface rotation, and a nonzero quiet-rung sparkle floor. Reduced motion gets no
added sweep or rotation. The long-section compiler adds bar-aligned spectral
balance changes, at least eight seconds apart, with inferred provenance; existing
minors win. Runtime additions use a clone; source cards are not rewritten.

The stillness probe retains raw luminance MAD and normalizes by frame mean so
palette darkness alone does not count as stillness. It area-resamples to 64×36
to reduce particle-grain noise, compares half-second frames to two seconds earlier,
and uses .355 as the threshold. Calibration used life=0 Outhere's settled 22–40s
interval, whose maximum relative difference was .350957; multiplier 1.01, rounded
up. It was fixed before the final candidate sweep. This is a structural-motion
heuristic, not a substitute for Brian's visual judgment.

Baseline: `artifacts/first-impression/calibrated-baseline-2026-11-20T02-04-17-074Z/`.
Final sweep: `artifacts/first-impression/final-life-2026-11-20T02-05-52-775Z/`.
All nine Vũ tracks plus Robitussen and the provisional Tinntinnabulation/Microfraek1
references had zero flagged windows. Brian subsequently selected **Outhere and
Heartak** instead. The reference loader now resolves Heartak's current 274-second
selected render and matching private analysis, rather than the old 167-second
feed recording. The sweep with these exact selections has NOT run yet. Outhere
counts in both the album and ambient groups: twelve cases, eleven unique tracks.

Part C is implemented behind `?opener=1`, only for the 104-second Outhere. It
clones the runtime storyboard, adds a 28s development point, a 64s peak with an
existing reduced-strength storm signature, and a dark-limb ending. No unapproved
face or Exhale effect is installed. Journey curves are prepared for the cloned
storyboard. Reviewed source data and the album role remain untouched.

The permanent album change is separately recorded, unapplied, at
`.local-tracks/authoring/album-vu.proposed-opener.json`: hook, soft peak, cap 4.
The explicit runtime comparison uses the plan's rung-5 peak; it is not an approved
permanent album edit.

## Review media

Local pack: `artifacts/first-impression/review-2026-11-20T02-07-10-696Z/`.

Contains 12 focus stills (desktop/390px, 0/20/60s, before/after) and eight
current/opener clips with the selected master audio. Opening clips are 30s;
50–104s clips retain the full 54s at native speed. Videos are 3fps for taste
review, not continuity evidence. Before-A stills reconstruct the old SVG/CSS
from the parent of ce30ba5, with life disabled and rings explicitly enabled;
they are not captures of an independently running old application.

## Validation and remaining blockers

- Full regression run: 266 passed. Type checking passed with no errors/warnings
  before the final reference-loader addition. The final type check after the reference-loader addition also passed: zero
  errors/warnings, 22 informational hints.
- Build passed: 33 HTML pages; copy, metadata/CSP/links/accessibility basics and
  PWA checks passed. This run preceded the final selected-reference helper and
  latest motion refinements; another final build is still required.
- The first GPU run overlapped other capture and is excluded. The isolated
  high-DPR run at `artifacts/first-impression/cost-2026-11-20T02-03-26-596Z/summary.json`
  measured median paired **+0.646 ms**, above the +0.3 ms target. That target is
  NOT met, and later light-direction refinements still need an isolated rerun.
- The opener and quiet-floor rendered photosensitivity/ambient-ceiling script
  exists but has not run. Full continuity and selected-track ceiling checks
  remain required. No safety acceptance is claimed for these new effects.
- Part A is committed (ce30ba5); Parts B/C and their current evidence tooling
  are still work in progress and are not committed as accepted parts.
- Automatic approval review refused the next privileged browser-test command
  because its approval service reached a usage limit. It explicitly reported
  a review failure, not a determination that the action was unsafe. The command
  was not executed; no attempt was made to bypass the approval check.

No deployment or publication has occurred. Resume with the exact selected-track
sweep, rendered safety/ceiling checks, isolated performance work, final regression
checks/build, then selective Part B/C commits. Brian's album-role approval remains
pending; do not apply that proposal automatically.
