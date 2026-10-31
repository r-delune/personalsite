# Duration, tempo and player time verification — 2026-10-31

The LOCAL_MIX_FILE source is a 320 kb/s, 44.1 kHz stereo MP3, 168574431 bytes.
ffprobe reports 4214.360775 seconds; a complete ffmpeg null decode ends at
01:10:14.36. The first 16 KiB contain no Xing, Info or VBRI header. The complete
decode rules out the shorter duration being correct: this is a longer master,
not a VBR estimate. Its SHA starts f843b1b3; the old prototype starts dab641af.

D-065 records the source-hashed regenerated 4 Hz energy/low/mid/high score,
peaks and detected novelty boundaries. Catalogue and lab use the matching
score. The lossy source remains unchanged. D-064's two-second mismatch guard
remains in place and passes. Chrome native seeks at 1860 and 3300 seconds
retain duration 4214.360775 and match the bridge clock within 0.2 seconds.
See `duration.json` and `duration-55m.png`.

D-066 records the amended tempo design. Tempo changes time scales and inputs
to musicalGains; fixed accents and sun direction remain unchanged. There is
no beat grid, section hue, dissolve or extra drift multiplier. Mixes use 120 BPM.
Twinkle rate controls speed; its amount still passes through the sparkle cap.

| Chrome playback | BPM | Profile breath | Sampled cycle (0.5 s samples) | High/shimmer | Sparkle vs idle |
|---|---:|---:|---:|---:|---:|
| Lckdwnr | 85 | 5.647 s | 5.5 s | 0.124 | +6.62% |
| Said | 121 | 3.967 s | 4.0 s | 0.296 | +7.48% |
| Banana Bread | 175 | 5.486 s | 5.5 s | 0.400 | +8.00% |

Lckdwnr has the deeper, slower breath. Said cycles faster. Banana Bread folds
to 87.5 BPM for its breath while raw BPM gives it the strongest shimmer.
The sampled breath peaks confirm the distinct periods after runtime smoothing.
All three native players reached playing beyond 60 seconds without errors.
The six `<track>-idle.png` / `<track>-playing.png` screenshots preserve the
same composition and typography, with the existing subdued playback colour
bloom. Fixed palette and sun azimuth checks pass. Raw samples: `tempo.json`.

Time labels now use nowrap and tabular numerals, with 7ch reserved only when
duration is at least one hour. At 1440 px the hour label is 42px wide and one
line; short labels retain 34px. At 393 px the capsule continues to hide time
labels; the visible fullscreen HUD fits `1:05:01 / 1:10:14` on one line.
Neither viewport overflows. Layout checks use the native player's store with
fixed time values to isolate layout from network playback; the separate
duration check uses actual native MP3 playback. See `player-times.json` and
`time-*.png`, including the phone HUD screenshots.

Validation: all 44 tests pass; pnpm check reports zero errors and zero warnings
(existing deprecation and script typing hints remain). Tests cover 40–260 BPM
and null defaults, folded ranges, periodic/bounded breath and every variant's
locked gain caps. Separate ambient-motion and PWA edits are left uncommitted.

Reproduce with a running dev server:

```
node scripts/test.mjs
pnpm check
LAB_URL=http://127.0.0.1:4358 node scripts/verify-duration.mjs
LAB_URL=http://127.0.0.1:4358 node scripts/verify-tempo.mjs
LAB_URL=http://127.0.0.1:4358 node scripts/verify-player-times.mjs
```

Run the browser captures after preparation/check commands finish: content
regeneration can trigger a dev-server reload during an in-flight capture.
