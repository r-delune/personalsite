# Codex prompt: ingest the remaining mixes, suggested cues, per-mix moods

_Written by Claude, 2026-11-01, for Brian._

## Why

Only `roam-mix-2026` has audio, peaks, a score and a storyboard. The other ten mixes in `src/content/mixes.json` have metadata, artwork and `inputs/mixes/<slug>/tracklist.txt`, but `filename: null`, so production hides them. `scripts/publish-mix.mjs` and the analysis path are hard-coded to roam-mix-2026. Mixes are owned by this repo, not Roam Studio (D-006). Brian keeps the mix audio locally and on R2, in Roam2 and ROAM3.

Cue times: AUTNOTE #6, Bank Holiday Chillout and Dream Gathering have Brian's real Mixcloud cues in their tracklist files. '24, '23, '22, Holiday Fizzler and AUTNOTE #1 have tracklists with TODO times; the Mixcloud times were placeholders. Long Distance Runaround and Roam mix 1 have no tracklist.

Brian also wants each mix to have its own visual mood, inside the one moon scene (D-014: one scene in v1).

## Prompt

```
Read SPEC.md (§10 mixes), DECISIONS.md (especially D-006, D-014, D-017, D-018, D-035, D-036, D-046, D-065,
D-070–D-080), ROADMAP.md (Mixes section), scripts/analyze-mix.py, scripts/publish-mix.mjs,
scripts/prepare-mixes.mjs, scripts/ingest-tracklist.mjs, scripts/build-storyboards.mjs, src/lib/tracklist.mjs
and src/lab/cues.ts first. Record decisions as the next D-0xx entries and update ROADMAP.

Part A: batch ingest (ROADMAP "Batch ingest")
1. `pnpm mix:ingest -- <slug> /absolute/path/to/master [--dry-run]` generalises the roam-mix-2026 path:
   source sha/bytes/duration (with the D-065 full-decode duration check), derivative policy D-036
   (lossy passes through unchanged; lossless → Apple AAC 256k / LAME 320 fallback with the overs check),
   content-hashed stream filename (D-017), peaks v2 (D-035), 4 Hz score, storyboard. Writes metadata into
   mixes.json only after every step succeeds. Never copies source audio into the repo; records LUFS only (D-018).
2. `pnpm mix:publish -- <slug> /absolute/path/to/master` generalises publish-mix.mjs (sha/bytes guard,
   wrangler R2 put to roam-tracks/mixes/<streamFilename>, immutable cache). Keep it an explicit command.
3. `pnpm mix:ingest-all -- <folder>` matches files to slugs via an explicit map file
   (inputs/mixes/sources.json: slug → absolute path; Brian fills it in). It is idempotent: an unchanged sha
   is skipped. It reports per mix: done / skipped / failed with reason.

Part B: suggested cue times (ROADMAP "Tracklist template from the score")
4. Detection in analyze-mix.py (or a sibling module): find track changes in long mixes using multi-scale
   novelty on the score bands plus timbre change, taking the centre of a DJ blend as the cue. When the
   tracklist has N named tracks, choose exactly N−1 boundaries by dynamic programming (minimum track length
   90 s, weak prior toward even spacing). With no tracklist, peak-pick with a 120 s minimum gap.
   Output a confidence for each cue.
5. Evaluation: run it on the three mixes with real cues, with N given. Print the hit rate within ±10 s and
   ±30 s and the mean error. Target ≥70% within ±30 s; if it misses, report where and why instead of
   tuning to one mix. Save the report under artifacts/mix-cues/.
6. Suggestions never become chapters by themselves (D-046). Write them as suggested times into
   tracklist.txt lines with a visible marker (e.g. `~12:40 Artist - Title  # suggested 0.62`) that the
   tracklist parser treats as unconfirmed. The /cues editor shows them for the mix, and Brian confirms each
   one by removing the marker or saving. Until a time is confirmed, it may drive only low-strength internal
   visual markers (D-073's minor markers), never chapter UI or Media Session chapters. Real Mixcloud times
   and confirmed times are always authoritative.

Part C: per-mix moods
7. A mood is a named parameter preset applied to the existing moon scene, with no new scene or pass.
   It covers palette weighting (how far the cover colours bloom), journey pacing, shot length, transition
   length, instrument-layer gain profile (gentle | standard | driving), and dust/aurora/orbit weights. Every
   value stays inside the D-070/D-075 caps and keeps reduced-motion stillness. Define the presets in one
   file next to params.ts. Starting set (names and values are placeholders; tune visually):
     drift       ambient / sleep / space: slow, wide, darker, long transitions
     warm-grain  jazz / world / 60s–70s: warmer bias, more grain, organic motion
     sunlit      afrobeat / african / festival: brighter, more dust motion
     pulse       techno / house / running: driving layer profile, shorter shots
     dusk        chillout / downtempo / electronica: the default, close to today's tuning
8. mixes.json gets an optional "mood". When it's absent, it is derived from tags, with explicit values
   always winning. Initial explicit mapping: roam-mix-2026 dusk, long-distance-runaround pulse, year-24
   dusk, year-23 drift, year-22 dusk, holiday-fizzler drift, autnote-6 warm-grain, roam-mix-1 dusk,
   autnote-1 warm-grain, bank-holiday-chillout warm-grain, dream-gathering-african-vibes sunlit. Releases
   keep current behaviour (no mood) unless one is added later.
9. Each chapter boundary in a mix takes the next of the mood's five poses (the D-078 balance rules
   still apply) and nudges the palette, so each tune in a mix reads as a new passage of the same journey.
10. Lab: /sky gets a mood selector and ?mood=<name> for A/B. Record before/after contact sheets for one mix
    per mood under artifacts/moods/.
11. Tests: ingest idempotency and metadata-only-after-success, derivative policy branches, publish guard,
    the cue DP with N given and unknown (synthetic crossfaded audio), suggested-marker parsing, unconfirmed
    times excluded from chapters/Media Session, mood derivation and precedence, presets inside caps,
    reduced motion. `node scripts/test.mjs`, `pnpm check` and `pnpm build` must pass; storyboards stay under
    6 KiB.
```
