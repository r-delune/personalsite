# Minimal home and musical journey — 31 October 2026

Implemented the full `claude-prompt-codex-minimal-home-journey.md` brief and Brian’s follow-up. Changes are local; nothing was deployed or pushed.

| Task | Commit | Decision |
| --- | --- | --- |
| 2b: authored marker reactions | `d3f95a3` | D-073 |
| 1: minimal home | `03c59b2` | D-074 |
| 2: continuous journey | `a934908` | D-075 |
| 3: quality recovery and lab controls | Commit containing this final report | D-076 |

## Home

The main content is Brian’s exact intro line, with the space before “rdelune”, and one Listen control. It starts the featured release, then shows the current title and a thin native-clock progress line. Covers, shelf/ALSO, auxiliary links and the sky hint are removed from home’s DOM. The existing player bar is not edited by this work.

The moon is centred slightly low, with desktop and mobile framing and refreshed posters. Home listening activates the same marker, palette, camera and caption path as fullscreen. After four seconds without input, the overlay dims to .35 and navigation to .65; pointer movement restores them. Automatic fullscreen entry is removed, so navigation remains available. F and sky clicks still enter manual fullscreen. Other pages retain their neutral browse palette and exclusions.

The home island was removed. The production-style preview’s eager home module graph decreased from **96,001 to 89,504 bytes** (Task 1 alone: 89,247). Three.js and scene construction remain lazy. Reduced-motion visitors keep the grey poster, with native-clock captions and no scene runtime download.

The final mobile checks also verify that the footer does not intercept Listen. Footer spacing accounts for the existing player without changing its styles.

## Journey and markers

Scores supply a roughly 20-second smoothed energy curve sampled at 1 Hz. A cumulative baseline holds modest dips, falls after a >30% drop sustained for at least 15 seconds, and resolves in the last section. The highest smoothed-energy section after the first third supplies the climax. If the final section is highest, its arrival is the climax and its length resolves afterwards. Quiet pieces normalise to their own peak. Chaptered mixes have a local journey per chapter plus a gentle whole-mix arc.

The generated arrays are quantised to **64 levels**, deflated and stored as base64 in storyboard JSON. The runtime expands the whole-item and chapter arrays once at load and interpolates them at playback time. This storage adaptation preserves 1 Hz sampling while keeping long mixes under the required 6 KiB limit: the largest of 30 boards is **5,551 bytes**. No runtime dependency or audio-score format changed.

At the start, colour is grey and musical gains use a third of their approved cap. At the peak, the full cover-derived palette colours atmosphere, aurora, dust and band orbits, with saturation at most .55 and lightness within .35–.75. Dim cover hues are lifted within those limits for dark-screen visibility. Hue comes only from the artwork palette.

The camera opens continuously: the peak moon radius is about 56% of the early radius, revealing wider spectral orbits and an expanded outer dust field while retaining dust near the moon. Dust density rises from about .78 to .90 of available samples: the peak is +25% over its .72 idle baseline. Drift, rim, sparkle and atmosphere reach the full D-070 caps. Aurora height and glint rate grow, and early beat pulses/ripples remain restrained. No passes or per-particle CPU work were added.

One eight-second dust bloom marks a naturally crossed peak. Seeks cancel transients, restore persistent layers and camera state immediately, and never replay a skipped climax. The ending drains colour to exactly zero and settles the camera to the home pose. Reduced motion retains its still-camera path.

D-073’s marker priority remains manual → feed → score fallback. Mix chapters lead, with internal score boundaries treated as minor. Eight-second before/after windows classify arrival, drop, shift and turn. Anticipation, accumulation, held breakdowns and sustained band highlights run on home as well as fullscreen.

## Recovery and /sky

The quality governor observes every rAF callback, including always-due 30 Hz callbacks in capped tabs. It no longer mistakes that cadence for repeated CPU overload.

After **20 seconds of uninterrupted comfortable frames**, it restores one resolution or draw-range tier. GPU time must be below 70% of the frame budget; GPU pressure uses 90% of that same budget. This replaces the old fixed 8 ms quality heuristic, which could immediately undo a safe recovery despite ample frame headroom. If a recovery fails within ten seconds, the next attempt requires a 25% improvement over its previous GPU cost, preventing repeated tier cycling under the same load. A visibility reset permits a fresh measured probe after another full headroom window. Resolution recovers first, then particle tiers. Each step earns a fresh 20 seconds; spikes, missing headroom and tab suspension do not earn time. Pressure can still reduce quality promptly. Particle buffers remain allocated once.

`/sky` includes the next marker’s kind, source and countdown, a Journey meter and peak time, and **Force home listening**. The checkbox uses the actual home listening mode; Browse remains neutral.

## Screenshot matrix

Open [the full-size gallery](artifacts/minimal-home/index.html) or [the comparison sheet](artifacts/minimal-home/journey-matrix.jpg). Every original is 1440×900, all 12 captures report full particle quality, and each was captured in native playback’s `playing` state.

| Item | 5% | 35% | Peak | 95% |
| --- | --- | --- | --- | --- |
| Enrose | [0:06](artifacts/minimal-home/enrose-05.jpg) | [0:42](artifacts/minimal-home/enrose-35.jpg) | [1:14](artifacts/minimal-home/enrose-peak.jpg) | [1:54](artifacts/minimal-home/enrose-95.jpg) |
| Damit | [0:13](artifacts/minimal-home/damit-05.jpg) | [1:28](artifacts/minimal-home/damit-35.jpg) | [3:19](artifacts/minimal-home/damit-peak.jpg) | [3:58](artifacts/minimal-home/damit-95.jpg) |
| 26' | [3:31](artifacts/minimal-home/mix-05.jpg) | [24:35](artifacts/minimal-home/mix-35.jpg) | [66:56](artifacts/minimal-home/mix-peak.jpg) | [66:44](artifacts/minimal-home/mix-95.jpg) |

26' uses the 70:14 master. Its highest scored section is the late final arrival, so the 95% capture is just before its selected climax. Its current fixture has no validated published chapters; score markers remain the fallback. No chapters were invented.

Captures fix the shared bridge position at each labelled seek time while native audio plays. Transient marker/peak blooms are suppressed, so the comparison shows the persistent state rather than a lucky animation frame. The transport can continue advancing during the brief capture. Full-size images and `journey-captures.json` expose exact times, colour, radius, density, quality and phase.

Idle: [1440×900](artifacts/minimal-home/home-idle-1440.jpg), [375×812](artifacts/minimal-home/home-idle-375.jpg). Also included: [reduced motion](artifacts/minimal-home/home-reduced.jpg) and [the lab meter](artifacts/minimal-home/sky-journey.jpg).

## Verification

- **66 tests pass**: source order, strict classification thresholds, bar alignment, seek state, cumulative breakdowns, quiet-piece normalisation, per-chapter builds, all 30 compressed boards, exact grey endings, peak gating, full gain caps, recovery of reduced DPR and every particle tier, interrupted recovery, failed-upgrade hysteresis, comfortable 8ms frames and background time jumps.
- `pnpm check`: zero errors, zero warnings; six existing hints.
- Preview build and metadata/link/accessibility checks pass. `eager-js.json` records the before/after module graph and confirms the renderer remains lazy.
- Native playback browser checks pass on desktop and mobile: exact intro, minimal DOM, no overflow, home activation, dimming/waking, unblocked Listen, F/Escape, lab toggle/meter, neutral browse and reduced-motion poster/captions. No page or shader errors.
- **Native 2560×1440, DPR 1, Apple M1 / ANGLE Metal:** about **60 fps**, full particle quality, roughly **6 ms GPU time** while playing Damit near the peak. The ≥55 fps target is met in this sample. A separate **1440×900 at DPR 2** home sample measured **60.01 fps**, full particle quality and roughly **8.27 ms GPU time**. The old 8 ms quality heuristic would penalise that comfortable frame; the new frame-budget thresholds retain its resolution. These are short local Chrome samples, not a guarantee for every display/device. `runtime-check.json` retains the individual samples and renderer identity.
- Governor unit tests start at one-eighth particles and reduced DPR, then verify restoration through every tier with fresh 20-second headroom windows. Full restoration takes several windows; it intentionally does not jump to maximum on tab return. No physical-phone performance claim is made.

To reproduce, run `pnpm dev`, then set `LAB_URL` to its printed URL for `scripts/verify-minimal-home.mjs`, `verify-journey-runtime.mjs`, and `capture-home-journeys.mjs`; finish with `node scripts/render-journey-matrix.mjs`.

## Review points and unrelated work

Brian can judge the build directly from the comparison sheet. The useful subjective checks are palette strength, the late mix climax selected from the score, and whether individual marker classifications feel musical. There is no blocking product decision.

Pre-existing tracked changes were left out: `artifacts/visual-verification/real-audio.json`, `astro.config.mjs`, `scripts/build-pwa.mjs`, `scripts/check-site.mjs`, `src/pwa/policy.mjs`, `tests/launch.test.ts`, and `tests/pwa.test.ts`. Additional outside-session changes appeared in `src/components/player/player.css` and the untracked `src/lab/layers.ts`; they were not edited or committed here. Captures reflect the current workspace, including those outside-session player styles.

The outside-session `index.astro`/`listening.css` home edits were explicitly overridden in Task 1 as Brian requested. Existing loose seminar images, Claude prompts, PWA release handoff, deployment/maintenance/home-simplify/listening-room/player-refinement/visual-depth/PWA artifacts, and unrelated listening/deployment scripts remain outside these commits.
