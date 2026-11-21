# Waves and fractals

Plan 25 implementation checkpoint. Nothing published or deployed.

## Part 0 — weather workbench

Implemented the single-panel Song / Look / Save / Watch workbench at `/lab/weather`. One searchable picker resolves explicit studio/public recording links, with Vũ first. Editing uses a stable preview framing; Watch restores the song camera. Phone controls are a bottom sheet with four tabs.

Per-section weather is stored on private shot cards as `{look, lines, rain, mist, overrides}`. Saves use optimistic revisions, serialized atomic writes and last-good copies. Fill-to-end skips existing looks and reviewed cards; replacing a reviewed section requires explicit confirmation. Clear removes weather. Named looks are snapshots reused across songs. Source cards are not regenerated.

Saved looks are reconstructed from native song time and crossfade over four seconds using two field configurations in the existing passes. Reduced motion uses a still instead. `/unreleased?weather-song=<id>` resolves the selected recording through the same private API. Different-duration recordings do not inherit a selected version’s timeline. Public storyboard generation explicitly strips weather; no public route or default wave director is enabled.

The board has weather badges and Lines/Rain/Mist editors; worksheet rows show the count of saved weather sections. The in-page guide uses [docs/weather-lab.md](docs/weather-lab.md).

### Evidence

- [Desktop/phone control and blend checks](artifacts/weather/workbench-2026-11-21/summary.json): fixture saves, clear, named look reuse, reviewed-card refusal/acceptance and a real two-field shader blend at 0.5; no browser/shader errors. These checks do not write to authored songs.
- [Authoring audit](artifacts/weather/workbench-2026-11-21/authoring-audit.json): seven reviewed cards fingerprinted; no songs have saved looks yet. No worked-example cards have been seeded before the performance gate.
- Five focused authoring/timeline tests passed, including atomic last-good/revision/stale behavior and round-trip compilation with public stripping.
- Full suite: 272 passed. Type checking: zero errors/warnings. Build: 33 pages, copy/metadata/CSP/link/accessibility/PWA checks passed. All 149 output storyboard JSON files were scanned: no weather fields.

Part 1’s low-resolution field and budget gate are next. W0–W5, Julia/Mandelbrot, musical events, worked-example data and the default director are not implemented or approved at this checkpoint.

## Review tables

The following stages and worked progression remain planned. Review cells stay empty until there is rendered evidence.

| Stage | Keep / tweak / kill | Notes |
| --- | --- | --- |
| W0 Ring | | |
| W1 Ripple | | |
| W2 Drift | | |
| W3 Current | | |
| W4 Petals | | |
| W5 Fractal | | |

| Outhere section | Keep / tweak / kill | Notes |
| --- | --- | --- |
| Out there | | |
| growing | | |
| whistles | | |
| sun beauty | | |
| bass | | |
| voicebutsame | | |
| volumnedown | | |
