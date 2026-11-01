# Cues and instrument layers

Implemented 1 November 2026 from `claude-prompt-codex-cues-layers.md`. The brief is recorded as D-078, D-079 and D-080 in `DECISIONS.md`.

## Behavior

Saved cues replace automatic markers, including exact fractional timing, kind, reaction strength and source. Sections and camera shots follow those times without snapping again. An explicit peak moves the journey climax and its once-per-song event; edits without a peak retain the original automatic peak. Confident instrument beat grids override metadata and record `beatSource`. All 30 storyboards remain below 6 KiB; the largest is 5,575 bytes.

The former all-zero camera path had two causes: the generator replaced its chosen poses with a persistent arrival/drop pose, and the runtime bypassed those poses whenever journey data existed. The generator now balances all five views without adjacent repeats. The runtime blends their slow movement into the continuous journey reveal, weighted by cue strength.

Strength scales anticipation, bloom, persistent colour/layers, drop depth, angle, section camera steering and ripples. These targets ease, and bloom/peak envelopes release smoothly when playback pauses. A peak is a separate eight-second dust expansion, scaled by its strength, and cannot replay after a seek. Saving cues or analysing layers refreshes the current scene's data without restarting audio. Failed or oversized saves restore the previous input; generation validates every output before writing any.

## Instrument controls

The runtime loads the optional layer file alongside the storyboard when entering a listening surface. It validates the source and six equally sized byte series against the current duration. `auto` and `stems` use the same format. Series interpolate at the native clock with 60–120 ms attacks and 0.6–0.85 second release constants; quiet instruments therefore settle gradually over roughly 1–2 seconds.

| Input | Visual |
| --- | --- |
| Bass | Limb swell, shared rim gain, low orbit, wave amplitude |
| Drums and onsets | Up to four independent, smoothly fading sparse dust cohorts |
| Pads | Aurora height, shared atmosphere gain, colour-front reach |
| Lead | Faint, slowly drifting ribbon through existing dust |
| Air | Shimmer within the existing sparkle allowance |
| Brightness | Warm/cool bias between existing cover colours |

All effects use existing passes, geometry and buffers. Per-frame CPU work handles six scalar envelopes and four onset events; a binary search finds newly crossed onsets. Particle selection remains in shaders. Gain budgets are shared, not added to the previous gain. The existing quality governor, soft culling, per-particle colour history and text exclusion ceiling remain. Missing or malformed layer files preserve score-band fallback. Buffering holds layer values/event ages; seek clears onset cohorts. Reduced motion disables the new animated contributions.

## Verification and recordings

`node scripts/test.mjs` passes all 88 tests; `pnpm check` passes with zero errors or warnings (six existing hints). The preview build passes metadata, links, indexing, CSP and PWA policy checks. Type checking excludes `artifacts/` so captured source snapshots are not compiled as application modules.

Tests cover cue replacement and empty overrides, fractional timing, explicit/automatic peak retention, beat confidence and incomplete grids, all five poses, file-based optional loading, the 6 KiB failure path, cue-strength scaling, invalid input, interpolation, auto/stem parity, attack/release, onset overlap, seek suppression, buffering and missing-layer fallback.

In the actual `/cues` editor, Enrose's arrival was nudged one authored bar from 24 to 27 seconds and set to strength 1. A new drop was added at 45 seconds with strength 1, then saved. These example edits remain in `public/data/cues/188666105.json`. Enrose was analysed through the editor; `public/data/layers/188666105.json` contains browser-derived pseudo-stems, not isolated recording stems. Its beat estimate is 80 BPM from 0.032 seconds, confidence 1.

Artifacts are under `artifacts/cues/`:

- `before/`: original generator/runtime, Enrose at approximately 19–34 and 39–51 seconds, native playback and sampled scene controls.
- `after/`: edited arrival/drop, corresponding passages and live scene measurements. The recording includes 27 native-clock samples, three camera views, arrival bloom reaching 1 and drop state reaching 0.997, with no browser errors.
- `layers/`: analysed layers at the authored peak and bass entering/leaving; includes screenshots and native-clock uniform measurements.
- `layers-before/`: controlled score-only comparison over the same bass passages, with only the optional layer request disabled in that recording tab.

Videos capture browser visuals; they do not include an audio track. Playback itself uses the site's native audio transport. The cue comparison was recorded before instrument analysis to isolate the cue change. Layer comparisons use identical saved cues. Recording tabs suppress hot reload notifications because concurrent development edits otherwise interrupt the playback clock.

Final browser contract checks also confirmed that browse mode gates layers to zero and retains its fixed palette, duplicate peaks return 422, and an oversized cue save fails while restoring the previous file exactly (`artifacts/cues/contracts.json`).

The playback checks passed with no errors: bass rose from 0.304 to 0.808 in the entrance passage, then ended at 0 with low-orbit energy 0 and rim gain 1 in the exit passage. The low orbit matched the bass envelope throughout. Checks also passed for onset activity, the authored peak, the +40% rim cap, mobile score fallback and reduced-motion gating. The examples are saved locally; no deployment was performed.

## View the comparisons

- [Original cue playback](artifacts/cues/before/enrose.mp4)
- [Edited cue playback](artifacts/cues/after/enrose.mp4)
- [Score-only instrument comparison](artifacts/cues/layers-before/enrose.mp4)
- [Analysed instrument layers](artifacts/cues/layers/enrose.mp4)

Logs: `artifacts/cues/tests.log`, `artifacts/cues/check.log`, `artifacts/cues/build.log`. The full reports alongside each recording contain the native playback clock and scene control samples.

The previous About/CV changes were committed as `dd52104`; the supplied editor/layer analyser files were then committed separately as `2772b4c` (`feat(lab): cue editor and instrument layers`) before implementation, as requested. The new scene integration, example data and evidence remain in the working tree alongside the pre-existing visual/PWA changes.

A separate `Player.tsx` home-page hydration mismatch appeared in the shared development-server logs during concurrent site edits. The recorded cue-editor and layer verification pages reported no browser errors. This change does not address that separate home-player warning.
