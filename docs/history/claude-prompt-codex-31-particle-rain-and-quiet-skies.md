# Codex plan 31: Particle rain that arrives, lines as a late reward, and light from behind the planet

_Written by Claude, 2026-11-24, for Brian, from two home-page screenshots of Cloud Again (0:06 and 3:55): "I'm not really buying the rain effect for Cloud Again. At the start of the song I want the rain to arrive. We have done this in the past with Perlin noise and particles and it looked good. I don't get the curved lines surrounding the planet. The squiggly lines seem to be in almost every song. They can be cool for some songs, but they don't look organic or spacey, don't have depth, and don't add to the moody, minimal textures elsewhere."_

## Why it looks wrong (Claude's read, from the screenshots and code)

- **The rain** on Cloud Again is the analytic streak rain from the weather lab (`wetStreak` / `WEATHER_BODY` and the composite front layer): hash columns of thin straight lines over the whole frame, including in front of the planet. Every streak has the same angle, weight and spacing, so it reads as a screen overlay, not weather in a place. Nothing arrives: it's simply on.
- **The rain Brian liked** is still in the renderer: the particle rain signature in `scene.ts` (the `cohort>.5` branch, `rain=step(uStorm.z,-.5)`). Existing dust grains form a tilted 3D column round the planet (radius 1.06–2.16), fall, and stay behind the globe with soft occlusion at the limb. It has real depth and parallax, but it only fires for about 8 s at a peak (`signatureAt`). The D-114 continuous version was switched off over a +0.3 ms budget with variable measurements.
- **The squiggles** are the plan 22 stream-function contours (exhale family). Plan 26's album score put them on nearly every Vũ section. They're a flat screen-space pattern with uniform line weight and no parallax, so they read as a topographic map laid over space rather than something in it. Claude proposed that technique in plan 22, and on screen it doesn't fit the world. Keep it as an occasional effect, not a default.

## Part A — Lines become a late-stage reward, not a default

**Update 24 Nov 11:04, Brian (Roundy DN at 0:07, dense lines and rain from the first seconds):** "The curved, trippy lines are cool, but perhaps should only appear in the later stages." So the lines stay, but they're **earned**:

1. **Depth-gated.** Lines can only be on in the *Reveal* and *Return* acts (plan 25's four-act template), which is roughly the last 45% of a song and never before the first full-strength arrival after 40% of the song. Earlier cards with lines from the album score or generator (source draft/inferred) get `lines: "off"`. List every looks-right card with lines before that point and **don't change it**; report it for Brian.
2. **They grow in, they don't switch on.** First appearance: 2–3 faint lines near the limb only, fading in over 12–20 s. Then they spread outward and gain density and brightness section by section, so the outer field is busiest near the end. In the final section they relax (fewer, slower) rather than cut.
3. **Depth.** Two line families at different scales and drift speeds (a fine near one, a broad faint far one), the far one slightly dimmer and moving with half the parallax, and line brightness fading with distance from the planet. That gives the parallax the current single layer lacks.
4. The generator and album score follow the same gate. An album rule shows on the board: lines appear on at most 5 of the 9 Vũ tracks, never 3 in a row, and only in the late acts.
5. Where a section before the gate needs outer motion, use what already has depth instead:
   - **parallax dust**: the existing far, mid and near dust layers, with the drift slightly raised;
   - **atmosphere**: limb glow width and scatter;
   - **mist**: the plan 22 mist at low strength, only in breaks and endings.
   No new effects in this part.
6. Analytic streak rain (`WEATHER_VISIBLE` rain, front layer and lens drops) is removed from all song cards and stays lab-only. Cards that used it switch to the particle rain from Part B with the same amount.

## Part B — Particle rain that arrives

Build on the existing rain signature path, so the rain is the grains already drawn, not new geometry.

1. **A continuous rain state, separate from the peak signature.** A storyboard/card field `rain: {amount, wind, arrive}` that keeps the signature's column round the planet running for a whole section or song at a controlled amount. Reuse the signature's uniforms and cohort logic. Don't fork the shader path. The peak rain signature still works on top.
2. **Depth and parallax.**
   - Far grains: fine, dim, behind the globe, occluded at the limb.
   - Mid grains: a little larger, passing just outside the limb, lit by it.
   - A few near grains in front of the globe: larger, soft, fast, darker, and only when amount is high.
   Each layer falls at a different speed, and camera drift moves them at different rates.
3. **Perlin wind.** Drops fall along gravity plus a slow 3D simplex/curl wind field (plan 21's noise chunk): gusts that sweep across, sway the column and vary density in patches, so rain thickens and thins in moving bands instead of being uniform. Wind strength follows the mid band. No two drops share an angle.
4. **Drop shape.** Inside the point sprite, draw a short soft streak aligned with the drop's screen velocity (an oriented capsule in the fragment shader), with length proportional to speed and capped by point size. Drops catch light near the limb and on the key-light side (backlit rain), and are near-invisible elsewhere.
5. **Arrival** (Brian's request: the rain arrives at the start of the song). When a card's rain turns on with `arrive: true`:
   - first a few heavy drops, then a **shower front** sweeps across the frame over 8–16 s;
   - the front is a moving noise threshold, so it comes in unevenly and side-on with the wind;
   - density ramps up behind it to the card's amount.
   **Leaving** is the reverse: the front passes, the last drops fall through and nothing new spawns. Seeks reconstruct the state from the clock, with no bursts.
6. **Music.** Energy sets density within the card's amount. Arrivals send a gust. Builds thicken the rain. Breakdowns thin it to a few drops. The high band adds glints on lit drops. Beats never flash it.
7. **Continuity and safety.** Grains enter and leave rain membership through the existing membership/fade path, with zero visible teleports in the Plan E probe. Wrap at the column ends with the existing end fades. Reduced motion: a still frame of fine rain, or off. Photosensitivity screen as in plan 22.
8. **Budget.** Target ≤ +0.8 ms on the M1 at 1527×851 DPR 2 (paired, interleaved) at Cloud Again's opening amount, and ≤ +1.2 ms at full amount. That's above D-114's +0.3 ms, which Brian accepts for rain. Phones: fewer near drops, no streak shaping if needed.

## Part C — Cloud Again

1. Card 0 (0:00, opening riff): particle rain arrives over about 12 s at amount ~0.6, wind low.
2. Keep the existing rain-off at 62.95 s, but make it a leaving (the shower passes), not a cut.
3. Lines off on every Cloud Again card unless one is looks-right (report it).
4. A/B behind `?rain=particles` until Brian approves, then make it the default for Cloud Again.

## Part D — More particles: light from behind the planet

Brian: "Particles are something we should use more of. We never use things like increased particles shining from the back of the sun." The planet should sometimes act like an eclipsed sun, with particles lit from behind it, streaming outward. The pieces exist (dust cohorts, the corona signature, Plan H flares and eclipse) but only fire briefly at peaks.

1. **Backlight.** A light source directly behind the planet (`backlight` 0–1). Dust grains near the line of sight behind the disc are lit strongly by forward scattering: brightest right at the limb, fading outward, so the rim glows with particles rather than a smooth gradient. The planet's face darkens slightly as it rises (partial eclipse). Uses the existing eclipse light where it can.
2. **Solar wind.** Grains behind and around the disc stream radially outward from behind the limb, carried by a slow curl-noise field (plan 21's noise chunk), so they flow in organic filaments and fans rather than straight spokes. Speed and density follow energy. Grains enter and leave the stream through the membership/fade path, with zero visible teleports in the Plan E probe.
3. **Rays.** Where the wind is densest, grains align into faint radial ray bundles (crepuscular rays made of particles, not a light-shaft pass), shifting slowly with the noise. The high band adds glints along them.
4. **Depth.** Wind grains sit in the far, mid and near dust layers. A few near ones cross in front of the disc, large and soft. Layers drift at different rates with the camera, for parallax.
5. **Density ladder.** Particle count in use grows with depth and intensity: sparse in the motif act, fuller through develop, the full backlit stream in the reveal and at peaks, and it thins in the return. Use more of the grains already allocated (cull density, cohort shares) before adding any. If more grains are needed, propose a number with a GPU measurement.
6. **Music.** Section arrivals send a burst of light outward through the stream (one wave, ≥ 3 s apart). Builds slowly raise the backlight and tighten the rays toward the limb. The peak gives the full backlit stream. Breakdowns let the stream drift and slow. Photosensitivity screen as in plan 22. No large-area flashes.
7. **Where it goes by default:** the reveal act and peaks of every song, at an amount set by the plan 21 intensity setting. On Vũ, use it fully on Kohnut Charm, Eve and Sa Pa (the full peaks) and lightly elsewhere. Card fields: `backlight`, `wind`, `rays` (0–1), editable in the workbench like rain.
8. **Budget:** ≤ +0.8 ms at reveal strength and ≤ +1.2 ms with rain at the same time, M1 1527×851 DPR 2, paired and interleaved. Phone tier: fewer near grains, no rays if needed.

## Evidence

- Cloud Again 0:00–0:45 and 0:55–1:15 (the arrival and the leaving), current vs `?rain=particles`, desktop and 390 px phone, 30 fps or better, with audio.
- Stills at 0:06 and 3:55 (Brian's screenshots) before and after Part A.
- One contact sheet per Vũ track after Part A (a still per section), to check nothing went flat where lines were removed.
- Part A: Roundy DN at 0:07 (Brian's screenshot) before/after, and a still per act showing the lines growing in late.
- Part D: 20 s clips of the backlit stream at a peak on Kohnut Charm and Sa Pa, plus one quiet reveal, desktop and phone, with audio.
- GPU table for Part B (opening amount, full amount, phone tier) and Part D (reveal, with rain, phone tier). Continuity probe result and photosensitivity screen.
- Brian runs `npm test && npm run check && npm run build` in iTerm (Codex's runtime has no npm). Ask him and STOP until he replies. Don't claim a check passed unless he ran it and saw it pass.

## Prompt

```
Read claude-prompt-codex-31-particle-rain-and-quiet-skies.md (this plan is the spec), CODEX-ORCHESTRATION.md,
CODEX-WEATHER.md, CODEX-WAVES.md, DECISIONS.md (D-114 onward), src/components/stage/{scene,runtime,signatures,
storyboard,params}.ts, the weather GLSL and lab code, scripts/build-storyboards.mjs and the storyboard
generator/album-score scripts, and .local-tracks/authoring/site-188666117.json (Cloud Again). Build on the
working tree: there is a lot of uncommitted work; don't revert or reformat it. Never edit, move or delete .als
or audio files. Looks-right, redo and source cards stay byte-identical: report any that conflict with this
plan instead of changing them. Publish and deploy nothing. Record decisions as the next D-1xx entries,
PROPOSED first. Brian's dev server is at http://127.0.0.1:4357: use it, don't start your own. Your runtime
can't run npm: when you need checks, tell Brian the exact command and STOP until he replies.

Do Part A (lines only in the late acts, growing in, two depth layers; streak rain lab-only), then Part B
(continuous particle rain with depth, Perlin wind, drop shape, arrival and leaving, music mapping, within
budget), then Part C (Cloud Again behind ?rain=particles), then Part D (backlight, solar wind, particle
rays, density ladder), then the evidence. Commit after each part once Brian's checks pass. Report in
CODEX-RAIN.md with an empty review table (late lines, arrival, leaving, depth, wind, drop look, backlit
stream, rays: keep / tweak / notes), then STOP. Don't call anything better looking from metrics alone.
```

## Brian's part

1. Watch Cloud Again's first 45 s with `?rain=particles` and say if the rain arrives the way you want.
2. Play Roundy DN and Sa Pa through: do the lines arrive late enough, and does the backlit stream feel like a reward?
