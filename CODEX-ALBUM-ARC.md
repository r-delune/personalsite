# Vũ album arc — Plans 36 and 37

Implemented locally on 29 November 2026. No push or deployment. The album position comes from the current catalogue order, including hidden tracks, and selected render durations. Track assignments follow stable IDs.

## Final keyframes

Monotone cubic interpolation; values retained from the supplied plan. Sky’s **Vũ album weather** drawer previews positions and explicitly saves edits with a last-good backup.

| p | Wetness | Haze | Warmth | Daylight |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0.1 | -0.2 | 0.1 |
| 0.15 | 0 | 0.2 | 0.3 | 0.6 |
| 0.25 | 0.2 | 0.5 | 0 | 0.6 |
| 0.38 | 0.7 | 0.6 | -0.3 | 0.4 |
| 0.48 | 1 | 0.7 | -0.5 | 0.3 |
| 0.62 | 0.6 | 0.4 | -0.2 | 0.05 |
| 0.74 | 0.3 | 0.3 | 0.5 | 0.4 |
| 0.86 | 0 | 0.2 | 0.9 | 0.3 |
| 1 | 0.2 | 0.3 | 0 | 0.1 |

## Current running order and seams

States are `[rain, mist, temperature, camera (0 far / 1 mid / 2 close), face strength, cover colour 1, cover colour 2, daylight]`. Each outgoing exit equals the incoming entry. These are derived evidence, never fixed per-track authoring values.

| Track | Progression / shape | Start / max | Album range | Entry | Exit | Private bytes |
| --- | --- | --- | --- | --- | --- | --- |
| Outhere | A / rise-fall | 1 / 5 | [0,0.021] | [0,0.03,-0.05,0,0,"#a6b9b5","#b39f80",0.12] | [0,0.3,-0.0304,0,0,"#a6b9b5","#b39f80",0.5] | 3223 |
| Kohnut Charm | B / slow-build | 1 / 5 | [0.021,0.1358] | [0,0.3,-0.0304,0,0,"#a6b9b5","#b39f80",0.5] | [0,0.3,0.0729,0,0,"#638580","#a99975",0.1] | 6015 |
| Cloud Again | C / two-peak | 1 / 4 | [0.1358,0.2507] | [0,0.3,0.0729,0,0,"#638580","#a99975",0.1] | [0.2,0.3,-0.0004,0,0,"#7a8592","#a19b93",0.5] | 6049 |
| Sometimes Rain++ | C / two-peak | 3 / 5 | [0.2507,0.3524] | [0.2,0.3,-0.0004,0,0,"#7a8592","#a19b93",0.5] | [0.2,0.3,-0.0602,0,0,"#658087","#9096aa",0.5] | 6064 |
| Roundy DN | D / dive-hold | 1 / 5 | [0.3524,0.4411] | [0.2,0.3,-0.0602,0,0,"#658087","#9096aa",0.5] | [0.2791,0.3,-0.1131,1,0.6,"#9d8265","#6e6059",0.5] | 5720 |
| Eve | E / fade | 1 / 5 | [0.4411,0.5759] | [0.2791,0.3,-0.1131,1,0.6,"#9d8265","#6e6059",0.5] | [0.2248,0.3,-0.0841,0,0.6,"#726f87","#a67b8c",0.5] | 4937 |
| Atlya | B / slow-build (reverse) | 1 / 5 | [0.5759,0.7364] | [0.2248,0.3,-0.0841,0,0.6,"#726f87","#a67b8c",0.5] | [0.0463,0.3,0.1211,0,0,"#6f8b87","#98a290",0.1] | 5452 |
| AiMB | F / rise-fall | 1 / 5 | [0.7364,0.8303] | [0.0463,0.3,0.1211,0,0,"#6f8b87","#98a290",0.1] | [0.02,0.0632,1,0,0,"#d59e6c","#cc7862",0.5] | 6036 |
| Sa Pa | A / rise-fall | 1 / 5 | [0.8303,1] | [0.02,0.0632,1,0,0,"#d59e6c","#cc7862",0.5] | [0.06,0.3,0,0,0,"#a59a79","#6b8f95",0.5] | 5852 |

## Rendering and limits

Opening/closing envelopes use native time and at most eight seconds. Reduced motion cuts; explicit seeks are history independent. The shared album seed and continuous album particle clock avoid restarting the rain field at each track. BREAK and the two-peak eye suppress rain; F never receives a falling-rain floor. Signature rain-off windows stay protected. Warmth stays within cover tones; ambient modulation is capped at ±25%.

F uses the existing particle cohort with one direction uniform: no extra render pass, geometry, draw call or per-frame direction allocation. A owns rear light/corona, B the terminator, C storm rain, D the surface dive, E the band and F rising embers. D retains the existing vortex .7 fallback for the unapproved fractal effect. Fade starts full before contracting, as specified by its shape; other shapes honor startStage.

The review screen keeps album lanes and progression controls inside its closed Tools drawer. It preserves the original card indices and revision checks for notes, statuses, overrides and orphan reattachment.

## Evidence

Final render and validation results are recorded below.

### Handover frames

Calibration: Atlya → AiMB, score 0.001606. Review threshold 0.02 for mean linear Rec.709 delta + .15 × mean normalized RGB palette delta; threshold max(.02, 2.5 × smoothest + .005). No render errors.

| Pair | Mean linear luminance delta | Palette delta | Review | Sheet |
| --- | --- | --- | --- | --- |
| Outhere → Kohnut Charm | 0.016794 | 0.004575 | below threshold | [Frames](artifacts/handovers/1-2.png) |
| Kohnut Charm → Cloud Again | 0.000851 | 0.005229 | below threshold | [Frames](artifacts/handovers/2-3.png) |
| Cloud Again → Sometimes Rain++ | 0.003986 | 0.007190 | below threshold | [Frames](artifacts/handovers/3-4.png) |
| Sometimes Rain++ → Roundy DN | 0.002604 | 0.001961 | below threshold | [Frames](artifacts/handovers/4-5.png) |
| Roundy DN → Eve | 0.029717 | 0.009804 | REVIEW | [Frames](artifacts/handovers/5-6.png) |
| Eve → Atlya | 0.006719 | 0.005229 | below threshold | [Frames](artifacts/handovers/6-7.png) |
| Atlya → AiMB | 0.001214 | 0.002614 | below threshold | [Frames](artifacts/handovers/7-8.png) |
| AiMB → Sa Pa | 0.001747 | 0.001961 | below threshold | [Frames](artifacts/handovers/8-9.png) |

Roundy → Eve remains flagged for human review: Eve’s bright surface opening differs from Roundy’s subdued ending. Matching the specified boundary state does not make different surface/signature content pixel-identical. The tool reports this rather than silently changing protected authoring or inventing extra locators.

### Contact sheets

- [Outhere](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/outhere-cm261-proposal.png) — 4 sections.
- [Kohnut Charm](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-1073.png) — 8 sections.
- [Cloud Again](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/site-188666117.png) — 7 sections.
- [Sometimes Rain++](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/site-188631895.png) — 9 sections.
- [Roundy DN](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/site-188666104.png) — 10 sections.
- [Eve](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-726.png) — 1 sections.
- [Atlya](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-982.png) — 15 sections.
- [AiMB](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-229.png) — 6 sections.
- [Sa Pa](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/draft-cf7edf2db44c.png) — 17 sections.

### Required checks

- MIX_PYTHON=/usr/local/bin/python3.11 npm test: **336 pass**.
- npm run check: **0 errors, 0 warnings**.
- npm run build: **pass**, including production metadata, accessibility basics, PWA and held-media gates.
- node scripts/check-locator-privacy.mjs: **pass**, 63 descriptions absent from public storyboards/dist.
- Plan 33 real-browser timing: **68 measurements**, no errors/missed crossings; -2.11 to +21.73 ms, each within the first-frame window. The one-second Outhere test uses a nonzero pre-roll so the zero-time transport reset settles before measurement.
- npm run handovers: all nine tracks/eight pairs rendered; one review flag above.
- check-album-browser: F direction, seek-reconstructed rain clock/palette/camera, reduced-motion particle suppression and Sky’s keyframe controls pass.
- verify-tools-tidy: real playback, saves/restoration, navigation/defaults, retired routes, orphan conflict handling, keyboard and responsive screenshots pass.
- Preserved all 123 original notes, seven protected cards, selected recordings and sets. Authoring changes have last-good backups. Outhere remains the selected 56-second partial export; Eve remains a single-section selected set.

Decisions: D-144–D-148. See [tool audit](CODEX-TOOLS.md) for removal commits and retained tools. No push or deployment.
