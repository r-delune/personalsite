# Codex plan 19: A living earth face (weather that breathes with the music)

_Written by Claude, 2026-11-19, after v1 launch prep. Brian: "the earth's face should be more dynamic, I'm seeing no moving clouds — an opportunity for it to look more alive with the music, subtly."_

## What Claude found (read-only)

- The globe already has two weather terms in `src/components/stage/scene.ts`:
  - **Cloud shadow bands** (~l.388–394): a two-sine field on `position*3.2`, drifting with `uFlow*.06`, dimming surface alpha by up to 38% on the day side. On by default, but its two low-frequency sines read as large static blotches, and `uFlow` advances only with `gains.drift × motion` (runtime.ts ~l.844), which is near zero when paused or quiet.
  - **Cloud tops** (`flowCloud`, ~l.455 and ~l.857): curl-like weather with lit tops and eddies. This is the part that looks alive, but it only runs when `uFlowEnabled` is 1, which requires `?look=1&flow=1` (runtime.ts l.170, l.900). **Visitors never see it.**
- So the public face is the terrain contours plus faint, slow shadow bands. Brian's screenshot (paused, night side large) shows no visible movement.

## Goal

The earth face looks alive at all times and breathes subtly with the music: clouds that form, drift and thin out, with the music shaping how much weather there is and how fast it moves. Weather is texture, never an event; section hits, peaks, ember and eclipse stay the headline moments.

## Prompt

```
Read SPEC.md, DECISIONS.md (D-105–D-111), VISUAL-SYSTEM-SPEC.md, docs/archive/CODEX-LOOK.md, CODEX-FLOW.md,
src/components/stage/scene.ts, runtime.ts, params.ts, look-pass.ts, flow.ts, and
docs/codex-plans/claude-prompt-codex-19-living-earth.md. Record decisions as the next D-1xx entries.
No new render passes, framebuffers or draw calls; points-only, as now. Keep reduced motion,
the paused-still path (D-108), text exclusions and the D-063 text ceiling exactly as they are.

1. Default weather layer. Promote the flowCloud cloud tops out from behind ?flow=1 into the default
   look as a separate uniform (uWeatherOn), independent of the flow camera/orbit behaviour, which stays
   behind its flag. ?weather=0 restores today's look for A/B. Replace the two-sine shadow bands with the
   same flowCloud field so shadows and tops agree (shadow slightly offset towards the night side).

2. A weather clock that never stops. Add a dedicated weatherTime that always advances at a slow base
   rate (clouds visibly move over ~20–40 s at rest, including on the idle home screen), plus a
   music-driven extra: rate × (1 + 0.6·energy) with the existing smoothing, so loud passages
   blow the weather along and quiet passages calm it. Do not tie it to uFlow or drift gains.
   Paused: keep advancing, at base rate only (it is weather, not playback). Reduced motion: frozen,
   with a static mid-coverage frame.

3. Music → weather, subtly (time-based envelopes, existing score features only):
   - coverage: low/mid band energy over ~8 s raises cloud cover by up to +15%; breaks thin it.
   - formation: on a section arrival (existing section-hit envelope), clouds briefly gather
     (coverage +10% then relax over ~6 s), never a flash.
   - lit tops: the high band adds a soft sheen to cloud tops on the day side, max 1.25× tops colour.
   - shapes come from curl/fbm fields seeded by uSeedPhase, so each release has its own weather.
   Hard caps: total surface alpha change from weather ≤ 40%, no point pops (alpha/colour only),
   no brightness above the current D-107 exposure.

4. Night side: cloud tops faintly catch the ember/eclipse light only where those already apply;
   otherwise weather on the night side is near-invisible (a hint of moving shadow at most).

5. Per-album texture hook: a `weather` entry per album/mood ({ cover, speed, character:
   "rain"|"drift"|"storm" }) with defaults from moods.ts. Vũ uses "rain": denser, lower,
   slower-moving bands (see codex-18 storyboard: rain is the album's texture). Mixes use their mood.

6. Evidence, not claims: headless clock-driven contact sheets at t = 0, 10, 20, 40 s at rest and
   across one loud and one quiet passage of Sometimes Rain++ and 26′, weather=0 vs default,
   desktop and phone framing. Measure GPU frame time before/after on the Mac (same scene, 60 s).
   `npm test`, `npm run check`, `npm run build`. Don't claim a command passed unless you ran it
   and saw it pass. Leave artistic values marked PROPOSED for Brian's listening review.
```

## Review with Brian (not in the prompt)

- Watch the idle home for 30 s: do the clouds read as alive without stealing focus?
- Play Sometimes Rain++ through: does the weather build with the track and settle in the breaks?
- Compare `?weather=0` side by side, then pick values.
