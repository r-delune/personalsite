# Plan H: technique lab (notes for Claude)

_Written by Claude, 2026-11-07, for Brian and for the next Claude working on the visuals. Plan G (look pass) is committed behind `?look=1` (3e5ad90) and awaiting Brian's review. Plan H builds on it._

## The problem

The arc ladder makes later sections brighter and fuller, but they use the same vocabulary as the opening. A listener sees "more of the same" at the peak instead of something they haven't seen yet. Live AV practice solves this by **holding whole techniques back**: each technique first appears at a higher rung, small, and returns full-size later, like a motif in the music. The peak gets the one biggest thing.

## Working method (Brian's instruction: review after each)

Build **one technique at a time**, behind its own flag, on top of `?look=1`. After each: test, look at it on Outhere in the browser, stop, and hand it to Brian with the URL and one or two screenshots. Don't start the next technique until he says the direction is right. Only techniques he keeps get wired into the ladder's rung table.

Rules for every technique:
- Driven by native playback time and offline score data only (clock-pure; seeks reconstruct the same frame). No live audio analysis.
- Light and colour channels only, unless the technique is explicitly about motion; anything that moves particles goes through Plan E's membership/fade path and must pass the continuity probe.
- No new render pass, framebuffer or draw call unless marked PROPOSED and agreed (afterimage trails need one).
- Text calm (exclusions), reduced motion (no breathing/motion, light only) and quality tiers respected.
- Authored looks win. A technique adds to an authored section; it never replaces its palette or pose.
- At most 2–3 techniques per song beyond the base look. Choice will eventually be automatic from section character, with a locator override (`@fx <name>`, not yet in the grammar).

## Batch 1, in order

| # | Technique | Status | Flag |
|---|---|---|---|
| 1 | **Ember** — warm, sensual light rising from inside the globe in time with the music | built; Brian: go ahead (7 Nov) | `?look=1&ember=1` (`&ember-hue=palette` for the strict palette version) |
| 2 | **Eclipse** — at PEAK the key light swings behind the globe: face goes dark, rim and corona flare | built, awaiting review | `?look=1&eclipse=1` (`&eclipse-at=SECONDS` to force a time) |
| 3 | **Corona rays** (Plan C2) — soft rays off the dark limb, lengths from low/mid/high bands; pairs with eclipse | | `?corona=1` |
| 4 | **Rings fill with dust** — the Plan G rings start as lines and fill with orbiting grains as rungs rise (reuse the debris ring) | | `?ringdust=1` |
| 5 | **Solar wind** — grains lift off the lit side and stream away along curved field lines (Plan E stream path) | | `?wind=1` |
| 6 | **Afterimage trails** — soft echoes of the previous frame at the peak only (needs one render target: PROPOSED) | | `?trails=1` |
| 7 | **Dust figures** — the inscription machinery forming shapes (spiral, Lissajous, a ring of light) instead of words | | `?figures=1` |

Later candidates: companion moon, weather bands on deep/driving sections, lens fringe and star-streaks at rung 5.

## Technique 1: Ember (what was built)

Brian asked for the globe to "light up in a warm sensual way in time with the music". The design aims for **light coming from inside**, not a coloured overlay:

- **Where:** a narrow band past the terminator, like light through skin or a sunset seen from orbit (subsurface wrap); faint pools in the low ground on the night side, broken up by the terrain so it reads as glow through thin crust; a very faint blush on the night limb. Surface grains in that band catch the same light (light only, same paths).
- **When:** level = the track's own score energy (75%) plus low band (25%), smoothed asymmetrically (0.45 s attack, 2.6 s release) and normalised per track (p15→p95), precomputed once per item. Quiet passages are almost dark; it swells as the music fills and lets go slowly.
- **In time:** a two-bar breath locked to the beat grid (slow inhale, slower exhale, never a flash), whose depth scales with the level, so quiet passages barely breathe. Reduced motion holds the breath still.
- **Strength:** opens with the rung (45% at rung 1 → 100% at rung 5; tracks without an arc sit at 5), 40% on browse pages.
- **Colour:** from the key (warmest) role, pulled 75% toward rose-amber (OKLCH hue 40°), deeper and richer as the level rises. **Needs Brian's decision:** this pull is an exception to D-077 (palette-only colour). Outhere's palettes are cool teal/blue, so without the pull "warm" would be cyan. `&ember-hue=palette` shows the strict version. On pink sections (Outhere's "voicebutsame") the pull lands on rose.
- **Files:** `src/components/stage/ember.ts` (plan, sampler, colour), `scene.ts` (body pass and surface-particle light, `uEmber`, `uEmberColour`), `runtime.ts` (wiring), `coupling.ts` (`beatGrid` now also returns `barIndex`), `tests/ember.test.ts`.
- **Checked:** unit tests (rise/release, seek determinism, breath depth, reduced motion, colour pull), TypeScript, and screenshots of Outhere at ~66–71 s in Chrome. Not yet checked: the continuity probe (no particle positions changed), GPU cost, phone width, other tracks.
- **First impression from the screenshot:** a warm amber glow along the terminator band, textured by the terrain. The first version was too strong and flat (a solid mustard crescent); it was narrowed and dimmed. Night-side pools are subtle at Outhere's light angle.

## Technique 2: Eclipse (what was built)

- **What:** across the bars before the peak, the key light slides behind the globe (light z → −0.93 along the release azimuth). The face falls into night, the atmosphere becomes a thin backlit ring all the way round (strongest toward the hidden sun) with a soft outer halo, and a bright bead flares on the limb at totality for about a second (the "diamond ring"). It holds for 4–8 s, then the light returns over 6 s.
- **With Ember:** when both are on, the darkened face shows Ember's night pools across the whole disc, glowing through the crust during totality. This is the strongest combination so far.
- **Timing:** lead is four bars (4–12 s). Peak precedence: `eclipse-at` override > arc PEAK > storyboard `peakAt` > the loudest point of the Ember level after the first quarter (Outhere has no PEAK yet, so it falls back to 70.75 s, inside "bass"). `data-eclipse-peak` on the stage host shows the chosen time.
- **Rules:** light only, a pure function of native time; reduced motion keeps the light change but drops the bead. One eclipse per track.
- **Files:** `src/components/stage/eclipse.ts`, `scene.ts` (`uEclipse`, atmosphere ring, halo and bead), `runtime.ts` (light swing), `tests/eclipse.test.ts`.
- **Checked:** unit tests, TypeScript, and Chrome screenshots of Outhere at ~67 s (the light crossing: the terminator, with Ember's warm band, sweeps across the face), ~71 s (bead at the top limb) and ~74 s (totality: dark face, ember pools, backlit ring). Not yet checked: GPU cost, phone width, other tracks, continuity probe.
- **Seen in review:** during the crossing, the lit/dark edge is a hard horizontal line across the face (Plan G's narrow terminator plus Ember's band). It reads as a sunset sweeping over, but may be too hard; softening the terminator only while the light moves is the obvious fix if Brian agrees.

## Things noticed in passing (not Plan H work; for Brian's Plan G review)

1. **Bright white "snow" patches on Outhere with `?look=1`.** Plan G's ridge highlights use `smoothstep(3,5,rung)`. Tracks with no arc (Outhere today) sit at rung 5, so every ridge is at full highlight all song. They read as flat white blotches rather than lit relief. Adding a PEAK/arc to Outhere will change this, but the highlight shape itself (large flat patches) probably needs tightening to thin ridge lines.
2. **A stray circle on the left during entry.** On entering focus mode, a large dark disc / thin circle appears off to the left of the globe for a few seconds (the playhead ring or poster before the moon position is published). Reproduce at `/unreleased?track=local%3Aeeb750dab338fee5a8bb3da9&demo=1&look=1`.

## Review URL

`http://127.0.0.1:4357/unreleased?track=local%3Aeeb750dab338fee5a8bb3da9&demo=1&look=1&ember=1&eclipse=1` — start from about 60 s; the eclipse lands at 70.75 s. Remove `&ember=1` or `&eclipse=1` to compare, or add `&ember-hue=palette` for the strict palette version of Ember.
