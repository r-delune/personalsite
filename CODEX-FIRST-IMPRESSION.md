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

## Remaining

Parts B (calibrated stillness probe and low-rung life), C (query-gated alternative
Outhere opener), and the final before/after evidence are not complete. No album
role or looks-right card has been changed. Outhere's hook/soft-peak role is still
only a proposal and requires Brian's approval.
