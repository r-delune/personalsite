# Codex prompts: offline track dynamics

Revised 1 November 2026 for `personalsite`. Based on the supplied
`codex-prompts-track-dynamics.md`; these are implementation prompts, not a record
of completed work. Upstream paths and APIs must be checked in `ableton_manager`.

## Goal and current state

Detect arrangement changes inside sections offline in Roam Studio and publish
them with the exact render they describe. Playback reads precomputed data only.
Manual section boundaries remain authoritative independently of dynamics events.

Ehten (`188598993`) currently has a 162.0114-second published render, a local
4 Hz visual score, and one manual section boundary at 48 seconds. Its storyboard
classifies that boundary as a weak `turn` (strength 0.06). The site already has
continuous score-driven visuals, journeys, anticipation, cue editing and optional
10 Hz instrument layers. The missing capability is automatic arrangement events
inside manually marked sections, supplied consistently across the catalogue.

The longer archive Ehten is exploratory evidence only. Detect and verify timings
against the published render. The supplied claims about Rathmore Lawn, missing
local files, locators and Epping Forest must be reproduced upstream rather than
treated as verified acceptance results.

## Shared contract and constraints

- Keep existing scores, storyboards, journeys, authored cues and instrument layers
  compatible. Dynamics are optional. Missing, invalid or stale dynamics preserve
  existing playback and visuals.
- Sections select scenes and shots. Dynamics events modulate within a section;
  they never implicitly become section boundaries.
- Use seconds on the published media clock, with an explicit analysed duration
  and immutable render identity. Prefer the existing render ID/version plus an
  audio SHA-256. Duration similarity alone does not establish the same master.
- Feed fields use snake_case; the site adapter may use camelCase. Agree the wire
  contract in prompt 1 and implement the same contract in prompts 2–3.
- Proposed optional `dynamics` block: `version: 1`, `duration_seconds`,
  `render_id`, `render_version`, `source_sha256`, `rate_hz`, `curves`, `events`.
  Resolve identity field types from the upstream publishing contract. Do not
  expose private paths or signed credentials. Curves are `energy`, `low`, `mid`,
  `high`, `busy`, all aligned integer arrays in 0..100, with at most 600 samples
  per curve. Samples are at `i / rate_hz`, length `ceil(duration_seconds * rate_hz)`;
  interpolate and hold the last sample through the media end.
- Events have `id`, `t`, `kind`, `band` (low/mid/high/null), `strength`,
  `confidence`; strength/confidence are finite 0..1. Kinds are `entry`, `build`,
  `drop`, `breakdown`, `peak`. Build/breakdown require `end > t`; all times must
  be inside the analysed duration. A build's `t` is its start, not its peak.
- Here `drop` means a positive musical impact. Existing storyboard cue `drop`
  means a reduction/breakdown. Keep dynamics event types separate; do not pass
  their kind strings directly into legacy marker handling.
- Keep the existing 6 KiB storyboard ceiling. Load dynamics as a separate lazy
  asset; measure raw and compressed bytes rather than claiming a 2–6 KB limit.
- Implement in order: prompts 1–2 upstream, 3–4 here, then 5 upstream. Site work
  can use clearly labelled synthetic contract fixtures before upstream delivery.

## Prompt 1 — ableton_manager: analyzer and contract

```text
Read repository instructions and docs/showcase-publishing-contract.md. Inspect
the current working tree, particularly section_analyzer.py, albums_ready.py and
their tests; preserve all existing work. Read this document's shared contract.

Implement an offline track_dynamics module, reusing established audio decoding
and existing dependencies. Keep DSP numpy-based; preserve existing decode
fallbacks. Process the exact publishable render, not a similarly named archive.

Compute RMS loudness, log band energies (low 30–150 Hz, mid 150–2000 Hz,
high 5000–11000 Hz at 22.05 kHz) and per-band positive spectral flux, with an
approximately 2-second activity envelope. Use robust normalisation and a silence
floor: constant/near-silent signals must not become full-scale activity. Explain
the omitted 2–5 kHz region and validate it on representative percussion; adjust
the documented band contract if evidence supports doing so.

Analyze at hop 512 / 22.05 kHz; document the chosen FFT size. Retain fine analysis
resolution for event timing before downsampling curves. Choose rate_hz no higher
than 2 and low enough that ceil(duration_seconds * rate_hz) <= 600. Specify how
per-band onset activity combines into busy; do not claim it isolates drums.

Detect entry steps using before/after windows, hysteresis and a per-band refractory
period; sustained builds >=6 seconds; positive drop impacts after builds/quiet
passages; sustained breakdowns >=4 seconds; and up to three salient peaks.
Assign confidence and strength. Dedupe competing detections of the same kind/band,
while allowing a build interval and an entry/drop to overlap. Bound output with a
documented cap (e.g. ceil(4 * duration / 60) events with a small minimum); retain
distinct useful event kinds. BPM alone does not locate a phrase: snap only with
a confident grid origin, at most 0.5 seconds, and preserve interval validity.

Improve section detection with multi-scale spectral novelty only after measuring
the baseline. Preserve the existing public API and manual marker behavior. Add
confidence through a compatible richer result/helper. Confidence must remain
aligned with boundaries after filtering/sorting. More boundaries is not itself
evidence of better segmentation.

Compare decoded duration with independently obtained container duration. Report
clear truncated-decode errors when decoded duration is under 90%; distinguish
unknown container duration from valid media. Silence and short inputs return a
defined empty result, not a decode error. Never write partial successful analysis.

Return a typed analysis result and define the shared wire schema, including source
identity and stable event IDs. Define ID reconciliation for reanalysis on the
same render; do not base identity only on a floating-point timestamp.

Tests: abrupt pad-to-percussion entry near 30s +/-2s (entry required, build not
required); separate gradual >=6s crescendo (build required); simultaneous entry
and build survive dedupe; silence, short inputs, deterministic output, sample
alignment/caps, invalid/truncated audio, and event time bounds.
Add a read-only CLI with text/JSON output. Run the repository's required checks.
Do not change the database in this prompt.
```

## Prompt 2 — ableton_manager: persistence and publishing

```text
Read repository and SQLite migration instructions and the agreed dynamics schema.
Preserve uncommitted work. Back up the database as required before migration.

Add dynamics storage and render identity/version fields through an additive
migration following local safety rules. Queue analysis alongside section work;
manual section markers protect section_times only, never skip dynamics. Commit
results only if the selected render still matches the job's input at completion.
On failure keep the previous good result for that same render, visibly report
failure, and never publish an old render's dynamics for a new one.

Inspect the Analyse endpoint and audio resolution helper. Make default resolution
prefer the exact local render then fall back to its R2 object, with bounded
downloads, cleanup and useful errors. Preserve an explicitly requested local-only
mode if supported. Keep blocking decode/network/database work off the event loop
using the established job and threading patterns.

Publish optional dynamics with render identity and analysed duration. Keep feed
compatibility explicit: confirm whether additive fields require schema_version 2
and update readers accordingly. Publish section confidence only for matching
detected boundaries; do not attach stale detected confidence to manual sections.
Keep duration changes separate from silently replacing known published duration.

Provide dynamics-only backfill that never modifies manual section_times. Report
processed/failed/skipped counts and actionable failure reasons. Implement it, but
do not launch catalogue-wide analysis or publish unrelated changes automatically.

Test migration preservation, manual sections plus dynamics, R2 fallback, explicit
local-only behavior, failed jobs, changed render during analysis, stale result
exclusion, and the actual uploaded feed object. Update publishing documentation
and run required checks. Report measured payload sizes for short and long tracks.
```

## Prompt 3 — personalsite: ingest and sample dynamics

```text
Read repository instructions, DECISIONS.md, src/lib/stage-bridge.md,
src/lib/visual-score.ts, scripts/prepare-fixture.mjs,
scripts/build-storyboards.mjs, src/components/stage/storyboard.ts,
src/components/stage/layers.ts and CODEX-CUES-LAYERS.md. Inspect and preserve the
working tree. This is the stage renderer, not ExplorerCanvas or a recipe system.

Implement the agreed optional upstream dynamics contract at the fixture ingestion
boundary. Validate finite values, supported versions, aligned sample lengths,
sample/event caps, valid intervals, sorted deterministic events and source/render
identity against current published metadata. Reject malformed blocks with a useful
build diagnostic while preserving usable tracks. Never silently time-stretch or
retime a mismatched render. Document a deliberate fallback if legacy feed records
lack the identity needed for verification; do not infer identity from duration.

Emit separate versioned/content-addressed public/data/dynamics assets and project
only their URL and required identity into playable metadata. Do not bundle all
curves in the player or embed them in 6 KiB storyboards. Keep legacy score files
and 4 Hz byte-score validation intact; 0..100 variable-rate dynamics are separate.

Add a pure typed sampler with linear interpolation, endpoint clamping and
caller-owned/reused output. Sampling the same t must give the same targets.
Expose active intervals and upcoming impacts through bounded reused storage or
index ranges; avoid per-frame array construction and full-history scans.
Compute section means once on load, not per frame. Keep sections independent
from events, including when manual cue edits or an empty cue file exist.

Thread optional lazy dynamics loading through existing player metadata/stage
ownership. Follow current stale-load guards, cache behavior and itemchange/seek
lifecycle; a missing asset cannot block audio. Use immutable asset URLs so a
replaced analysis cannot be stuck behind old HTTP/PWA cache data. Keep DSP and
audio downloads out of the production runtime.

Test schema validation, interpolation, duration/identity mismatch, intervals,
deterministic seeks, output reuse, missing assets, item switches during fetch and
v1 feed compatibility. Run npm test, npm run check and npm run build. Document
the contract and ownership in the existing bridge/decision documentation.
```

## Prompt 4 — personalsite: arrangement response in the existing scene

```text
Read DECISIONS.md and the stage runtime, coupling, params, smoothing, storyboard,
journey and layer implementations. Build on prompt 3. Preserve the established
scene, authored cues, five-pose camera, journey, native transport and gain caps.

Add subtle within-section response from dynamics targets to existing motion,
aurora/orbit presence, dust activity and light controls. Reuse existing GPU passes,
buffers and uniforms where practical. Do not add a renderer, recipe framework,
new scene cuts, per-particle CPU work or another independent intensity budget.
Use busy as activity evidence, not an isolated drum stem. Keep existing instrument
layers authoritative for their instrument-specific controls; document how score,
dynamics and layer contributions share caps instead of stacking duplicate gains.

Keep deterministic sampling separate from elapsed-time visual smoothing. Use
gentle attack (~1–2s) and release (~3–5s) for broad intensity. On seek reconstruct
persistent targets from the destination clock and suppress crossed transients;
define/reset smoothing explicitly. Pause releases smoothly, buffering holds, and
stale or late data cannot generate retroactive accents.

Use a separate dynamics event response, with effective strength=strength*confidence:
entry adds a bounded band-sensitive accent; build ramps over its actual t..end;
positive drop gives a capped arrival accent, never legacy markerState's negative
drop; breakdown eases activity down; peak shares the existing once-per-song peak
policy. Generated peaks must not override an authored peak or add a second climax.
If a dynamic accent overlaps an authored cue or section reaction within 2s,
combine via the existing shared budget and suppress duplicate transients. Define
event override precedence without letting manual sections suppress all events.
Anticipation may precede a confident impact by a short documented window, but a
build cannot start before its declared start merely because it is in lookahead.

Gate this response to existing listening surfaces. Preserve neutral browse,
reduced-motion still framing, text exclusions and user-paused animation. Under
reduced motion allow gentle static colour/brightness only; no flashes/impulses.
Quality changes affect draw cost, not musical targets or persistent state.

Extend the existing dev-only /sky or /cues diagnostics with energy/busy, event
times/confidence, source identity and a dynamics A/B toggle. Reuse current tools;
do not ship diagnostics in production.

Verify published Ehten using native playback: retain its manual 48s section,
visibly respond to a confirmed drum entry within that section, and show no extra
scene cut. Identify the time by listening to the exact published audio, not the
longer archive. If real upstream data is unavailable, label synthetic checks and
report this acceptance case as pending. Compare with two ambient tracks; silence
and weak noisy detections must not inflate activity. Verify seek, pause/buffer,
itemchange, missing data, reduced motion, mobile and shared gain ceilings.
Run npm test, npm run check, npm run build and relevant existing visual scripts.
Deliver timings, A/B evidence and measured asset sizes; do not claim unrun checks.
```

## Prompt 5 — ableton_manager: review moments and preserve edits

```text
Read repository instructions and inspect existing song/planner preview controls.
Extend the existing UI with a Moments view of sections, energy/busy curves and
events, with confidence and provenance. An energy trace is not an audio waveform;
label it accurately. Support play from marker, boundary drag, event edit/delete/
restore, explicit promotion to a section boundary, and reanalysis.

Store generated analysis separately from authored event overrides. Use stable
event IDs plus deletion tombstones. Reconcile regenerated events for the same
render with documented kind/band/time matching tolerances; ambiguous or unmatched
edits remain visible for review rather than being silently lost. Manual events
have their own durable IDs. New renders invalidate analysis; show old overrides
as needing review rather than blindly applying their timestamps to new media.

Moving a section sets its existing manual provenance. It does not disable dynamics.
Deleting an event must survive reanalysis. Promotion to a section requires the
explicit action. Protect edits against overlapping writes using existing revision
controls or a tested equivalent. Preserve original generated values for restore.

Use existing update/publishing endpoints and threading patterns. Published writes
refresh the showcase using the established synchronization path. Test reanalysis,
deletions, restores, unmatched/ambiguous events, changed renders, concurrent edits
and publication. Ableton locators are optional suggestions only, with duration
validation; they never automatically become trusted cues.
```

## Deferred work

Mixes need a separate design: a known track count alone does not justify forcing
exactly N-1 detected transitions, especially with overlaps or missing chapters.
Stem-specific envelopes remain in the existing instrument-layer contract; broad
band dynamics do not constitute stem separation. Catalogue backfill and publication
are operational steps after review of the implementation and representative audio.
