# Mix ingest, cue proposals and moods

Implemented the corrected `claude-prompt-codex-mix-ingest-moods.md` entirely in personalsite. The deleted first draft is superseded. Brian will supply the remaining ten masters later; no files were guessed and no uploads were performed.

## Available now

- `mix:ingest`, `mix:ingest-all`, and separate `mix:publish` commands. Local absolute-path mapping, source SHA/bytes, full decoded-duration check, approved passthrough/encoding branches, decoded overs retries, measured LUFS/true peak, immutable stream filenames, peaks v2, 4 Hz scores, proposal sidecars and storyboards. Metadata and fixture updates follow successful processing, with rollback on write failures. New streams remain unpublished until guarded publication succeeds.
- Multi-scale level/spectral/timbre novelty with exact-count DP or unknown-count peak picking. The richer features remain offline. Every proposal has relative salience, which is not a calibrated probability.
- Marked `~mm:ss Artist - Title # suggested 0.62` proposals. They stay outside chapters and Media Session metadata. `/cues` provides a separate proposal list, audition, and explicit per-track approval; ordinary visual-cue saving does not approve chapters. Authored cue times remain authoritative, including during visual-cue edits.
- Five bounded presets beside `params.ts`, explicit assignments for all eleven mixes, exact chapter-driven balanced poses and eased palette steps, journey/camera pacing, layer profiles, dust/aurora/orbit weights. Releases keep their existing behavior. `/sky` includes a mood selector and `?mood=` override.

See [local master instructions](inputs/mixes/README.md) and the ignored `inputs/mixes/sources.json` map. An example map is versioned beside it.

## Verification and limits

- Full Node suite: 96 passing tests, including eight new pipeline/detector checks. Actual synthetic WAV → approved LAME derivative → measured audio → peaks/score/storyboard/metadata, unchanged-source skip, failure preservation, source/asset publication guards, failed-upload state, stale suggestion rejection and confirmation rollback.
- Synthetic audio with two 20-second crossfades: both known-count and unknown-count detection place the two changes within ±10 seconds of their centres. Count, minimum spacing, confidence range and silent-input behavior also tested.
- `pnpm check`: zero errors/warnings (existing hints remain). `pnpm build`: production build and content/PWA checks pass. Storyboards remain below 6 KiB.
- Browser: all five mood controls preserve native playback and source identity, with bounded rim values; reduced-motion framing checked. Before/after images and a contact sheet are under `artifacts/moods/`. These comparisons use the only available local audio, the 2026 mix. Per-assigned-mix visual evidence waits for the other masters.
- Existing 2026 MP3 dry-run verifies the known SHA and 168,574,431 bytes and selects unchanged MP3 passthrough. It does not re-ingest or publish the existing mix.
- `artifacts/mix-cues/evaluation.json` explicitly records **pending-master** for AUTNOTE #6 (18 tracks), Bank Holiday (20), and Dream Gathering (7). There are no real hit-rate results yet. The ≥70% within ±30 seconds target remains unverified; synthetic results are not substituted for it.

Nothing has been deployed or uploaded. Filling the map later enables the import and real-reference evaluation without further pipeline implementation.
