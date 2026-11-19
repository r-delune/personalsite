# Codex prompt: use Brian's cue edits and instrument layers

Written by Claude on 2026-11-01 for Brian. Paste everything below the line into Codex after the current tasks are committed.

---

Brian wants the visuals to be "a beautiful accompaniment to the tune: organic, lush but subtle transitions triggered by points in the music". He chose automatic cues with an option to adjust them by ear. Claude built the adjusting side; your job is to make the scene use it. Record each part as a D-row citing that brief.

## What Claude added (dev only, uncommitted — commit it first as `feat(lab): cue editor and instrument layers`)
- `src/lab/cues.astro`, `src/lab/cues.ts`: a `/cues` editor. It shows each item's automatic markers (from its storyboard) on a timeline over the energy curve, the instrument layers and a beat grid, with the scene playing behind. Brian can move, retype, re-weight, add and delete cues and audition them.
- `src/lab/layers.ts`: "pseudo-stems" from the full mix in the browser. A median-filter split into sustained and transient parts gives `drums`, `bass`, `pads`, `lead`, plus `air` (noisiness), `brightness` (spectral centroid), `onsets` and a `beat` grid locked to the authored BPM. Saved to `public/data/layers/<safe id>.json` (`rateHz: 10`, bytes 0–255; see the `Layers` interface). `source` is `"auto"` now; later Brian will export real stems from his project files into the same format with `source: "stems"`, so nothing downstream should assume which.
- `src/lab/integration.mjs`: dev endpoints `POST/DELETE /__lab/cues/:id` (writes or removes `public/data/cues/<safe id>.json`, then rebuilds storyboards) and `POST /__lab/layers/:id`, and the injected `/cues` route.

Cue file format: `{ version: 1, id, saved, markers: [{ at, kind, strength, source }] }`. `at` is seconds (already snapped to the beat by the editor), `kind` is one of `arrival | drop | shift | turn | peak`, `strength` is 0–1 and means **how big the reaction is** (unlike the storyboard's energy-change `strength`; the editor seeds it as `clamp(0.3 + strength × 2.5, 0.2, 1)` from auto markers), `source` is `auto | edited`. At most one `peak`.

## Task 1: generator
In `scripts/build-storyboards.mjs`:
- If `public/data/cues/<id>.json` exists, its markers **replace** the automatic ones for that item: keep `kind`, `strength` (as the reaction size), `at` as given (don't re-snap), and keep `source`. Derive `band` and `from` from the score as you do now. A `peak` cue sets `peakAt`; otherwise keep the automatic one. Sections and shots follow the edited markers.
- If `public/data/layers/<id>.json` exists, prefer its `beat` (bpm, startSec) over the metadata when `confidence ≥ 0.4`, and store `beatSource`.
- Keep the storyboard under 6 KiB. Tests: cue override, peak override, beat preference, missing files.
- **Bug to fix while you're there:** every shot in the current storyboards has `pose: 0` (for example Enrose's five shots are all pose 0), so the camera never actually changes between sections. Make sure shot selection uses all the poses and never repeats one twice in a row, as the original prompt required, and add a test that fails on the current output.

## Task 2: runtime reactions use the cue strength
- Scale every reaction by the cue's `strength` (0–1): anticipation depth, bloom size, colour step, camera change and ripple size. 0.2 is a whisper; 1 is the biggest the caps allow.
- `peak` is its own gesture: the once-per-song large, slow event from the journey task, at the cue's time.
- Everything stays eased and organic: no reaction may start or stop within one frame. Use the soft cull and per-particle colour from the earlier organic prompt.

## Task 3: layers drive their own visual layers (when the file exists)
Load `/data/layers/<id>.json` lazily alongside the score. Sample it at playback time with linear interpolation and smooth each series with attack/release (fast attack 60–120 ms, slow release 0.6–1.5 s; drums faster than pads). Map:
- **bass** → limb swell and the low band orbit (replaces the score's `low` there);
- **drums** + `onsets` → glints in the dust (a few particles catch the light per onset, scaled by onset strength; never a full-field flash);
- **pads** → aurora height and how far the colour front reaches;
- **lead** → a faint trail: a slow ribbon of brighter particles drifting through the dust while the lead plays;
- **air** → fine shimmer amount; **brightness** → how cool or warm the existing palette leans, within the palette (no new hues).

When a layer goes quiet its visual layer fades over 1–2 s, so the arrangement is readable: when the bass drops out, the limb settles. Without a layers file, fall back to the score bands exactly as today. All within the D-070 caps and the existing passes; no per-particle CPU work.

## Checks
- `node scripts/test.mjs` and `pnpm check` pass.
- In `/cues`, edit Enrose (move its arrival a bar later, add a drop, set strength 1), save, and record the scene playing through both cues, before and after, under `artifacts/cues/`. Do the same for one song with layers analysed, showing the bass entering and leaving.
- Report in `CODEX-CUES-LAYERS.md`.
