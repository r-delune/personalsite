# Music response review

The scene previously emphasized long musical structure over audible rhythm:

- Section hits and director cues drive camera pushes, pressure waves, palette and weather. They occur seconds or minutes apart, so they cannot supply a steady rhythmic response.
- Energy/band scores contain four samples per second, then pass through bridge and scene smoothing (up to 1.5 seconds), followed by another visual filter. This removes most transient attack.
- Only one published item has optional instrument-layer data. Local tracks previously skipped loading layers entirely. Without layers there were no onset cohorts.
- Onset cohorts selected fewer than 0.1% of particles; the beat contribution to the rim was just 3%, further reduced by the journey envelope. Play/pause presence also took 1.5 seconds.

## Changes

- A separate fast response reads exact-source onset timestamps, existing layer onsets, or rising edges of legacy scores. A known BPM can contribute a sharp tempo pulse; unknown tempo does not generate an accent grid.
- Accents gently expand existing dust, light a stable particle cohort and brighten the limb. A 45 ms amplitude attack keeps the response fluid; the planet stays at its composed size. Accents bypass the slow section filter and the journey's quiet opening gain. The existing rim cap still reserves space for the beat overlay.
- Playback presence enters in 300 ms and exits in 350 ms. Pause also dims the scene more clearly. Seeks clear transients; buffering holds them. Reduced motion disables rhythmic displacement.
- Analysis now adds spectral-flux transient timestamps at 10 ms resolution to the existing score. The 4 Hz band contract remains compatible with old scores. All 82 current local cache entries were enriched from their corresponding source recordings.
- Optional local layer files can load through the existing local data endpoint; missing derived files return 404.

## Verification

151 automated tests passed using MIX_PYTHON=/usr/local/bin/python3.11. The default system Python has a pre-existing NumPy architecture mismatch. Separate transient extraction checks cover silence, click timing, sustained tones and strength bounds. Astro checking and production build are also run; browser results are saved alongside this report in verification.json.

Existing published scores without exact onset timestamps use their coarser rising-edge fallback until their audio is reanalysed. Local cache data remains ignored and source audio is unchanged.
