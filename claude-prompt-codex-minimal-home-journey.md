# Codex prompt: minimal home and songs that build

Written by Claude on 2026-10-31 for Brian. Paste everything below the line into Codex.

---

You are working in Brian's personal site. Read `CODEX-VISUAL-DEPTH.md`, `DECISIONS.md` rows D-059 to D-072, and `src/components/stage/{runtime,storyboard,coupling,params}.ts` before changing anything. Record each change as a new D-row citing this brief, and say which earlier rows it supersedes.

## Brian's brief (31 Oct 2026, his words, lightly cleaned)
- "The homepage is too cluttered. Opt for the minimal approach, perhaps only show the animation, an extended version of the current one taking up the full screen."
- "I'm not seeing any new colours. Think where would be best to see them, and how to keep the same minimal screen."
- "Songs evolve and the visuals should too. Perhaps more epic, inspiring, as the song progresses."
- "Keep menus visible." Listen plays the featured release.

Why he sees no colour today: the cover palette is applied only when `snapshot.ui === "storyboard"` (F or a click on the sky), scaled by section energy up to 60%, with saturation clamped to 0.35. Nobody reaches that mode, and when they do it's faint.

## Before you start
`git status`. Leave unrelated uncommitted files alone (PWA/Astro config work, loose images, Claude's prompt files) and list them in your report. Judge everything in `/sky` (dev only, "Sky" in the menu) and on `/` itself. All 19 songs now have real scores in `public/data/tracks/` and storyboards in `public/data/storyboards/`; the mix has one too.

## Task 1: the minimal home (commit 1)
- `/` becomes the sky. The scene fills the viewport with the planet composed as the subject (a new `home` pose: planet centred slightly low and large, not cropped in a corner). Keep the header mark, the side menu (always visible, as now) and the footer.
- The only content: one short line, "Brían Diolún makes music, mixes as Roam, and builds software at rdelune ↗" (fix the missing space before "rdelune"), and one **Listen** control that plays the featured release, showing its title and a thin progress line once playing. Remove the large cover, the "More music" link, the Work/About links, the ALSO row and the "Click the sky / press F" hint from home. Keep that content in the DOM for search engines only if it is genuinely useful; otherwise move it to its pages.
- Home **is** the listening surface. While something plays on home, the scene behaves as it does in storyboard mode now (camera shots, colour, captions), and the overlay (line, Listen) dims to about 35% after 4 s without pointer movement, returning on movement. The menu stays visible at all times, at reduced opacity while dimmed. F and clicking the sky still enter full play mode, which also hides the menu, as now.
- Other pages keep today's browse behaviour: neutral palette, exclusion calm behind text.
- The poster still covers first paint, and the three.js runtime still loads lazily; check that the home page's eager JS does not grow.

## Task 2: songs that build (commit 2)
Each item gets a **journey**: a slow curve from 0 to 1 that describes how far the piece has travelled and how big it has got, so the visuals grow across the song instead of just following loudness.
- **Generator.** Extend `scripts/build-storyboards.mjs` so each storyboard gains a `journey` array at 1 Hz, built from the score:
  - smoothed energy over about 20 s;
  - cumulative build: a rising baseline that only falls back in clear breakdowns (sustained energy drops of more than 30% for 15 s or more) and in the last section;
  - the climax: the section with the highest smoothed energy after the first third, marked `peakAt`.
  
  Normalise per item, so a quiet ambient piece still reaches its own peak. For mixes, build one journey per tracklist chapter plus a gentle one across the whole mix. Keep files under 6 KiB; raise the generator's ceiling to match.
- **What grows with the journey** (all in the existing shaders and uniforms; no new passes):
  - **Colour.** At 0, the grey moon. Colour builds with the journey, to full palette at the peak. Raise the palette clamps to saturation ≤ 0.55 and lightness 0.35–0.75 so it reads on a dark screen, and apply the palette to the dust and band orbits as well as the atmosphere and aurora.
  - **Scale and camera.** Shots widen and the camera pulls back as the journey rises, so the system reveals itself; the peak is the widest, most open shot. Breakdowns pull in close and go nearly monochrome.
  - **Density and light.** Dust density, aurora height, glint rate and the band orbits' brightness rise with the journey within the D-070 caps (use the full cap at the peak, a third of it early in the song).
  - **The peak moment.** At `peakAt`, one slow, large event: for example the light sweeps across the terminator over 6–8 s, or the dust field blooms outward. Once per song; never on seek.
  - **The ending.** The last section resolves: colour drains back over its length, the camera settles to the home pose, and the scene is grey again when the song ends.
- Keep the D-070 beat pulse and section ripples, scaled by the journey so early sections are subtle.
- Reduced motion: no camera moves; colour and density may still change slowly.

## Task 2b: react at Brian's section markers (part of commit 2)
Brian's section markers are where the music actually changes (for example, where it comes in), and they are the points the visuals should react to. Today `build-storyboards.mjs` prefers the score's detected `boundaries` and only falls back to the item's `boundariesSec`. Reverse that:
- **Source order:** `boundariesSec` with `boundariesSource: "manual"`, then the item's own `boundariesSec` ("detected" by the feed), then the score's `boundaries` only when the item has none. For mixes, tracklist chapters are the main markers; score boundaries inside a chapter are minor markers. Keep each marker's source in the storyboard.
- **Classify each marker** from the score, comparing the 8 s before with the 8 s after:
  - `arrival`: energy rises by more than 25%, or the music enters from near-silence (the music comes in);
  - `drop`: energy falls by more than 25% (breakdown);
  - `shift`: a different band becomes dominant (for example, the bass enters or leaves);
  - `turn`: anything else.
- **Each kind gets its own reaction,** timed to the bar line nearest the marker when BPM is known:
  - **Anticipation.** For about 2 bars before every marker, the dust draws slightly inward and the limb brightens a little, so the change feels expected, not sudden.
  - **arrival:** a release on the downbeat. The dust field blooms outwards, colour steps up one notch, and the camera glides to a wider shot. The bigger the energy jump, the bigger the bloom (within caps).
  - **drop:** the camera pulls in close, colour drains towards grey and the dust slows. It stays that way until the next arrival.
  - **shift:** the band orbit for the band that entered brightens and stays brighter; one that left fades. The camera changes angle only.
  - **turn:** the existing ripple and a gentle camera angle change.
- **Sections leave something behind.** Each arrival adds a layer that stays until the next drop or the last section: one more aurora curtain, a little more colour, a wider orbit. That way the scene accumulates towards the peak instead of resetting at every marker, which is what makes later sections feel bigger.
- **Never on seek.** After a seek, jump straight to the state the song would be in at that point, with no anticipation or bloom.
- In `/sky`, show the next marker, its kind and a countdown in the panel, so Brian can watch whether each reaction lands on the musical moment. Add tests for the source order, the classification thresholds, bar-aligned timing, and seek behaviour.

## Task 3: fixes (commit 3)
- **Quality recovery.** The `QualityGovernor` tiers are session-latched downward. In Claude's automated Chrome tab the scene dropped to one-eighth particles and DPR 1.5 and stayed there. Let it step back up one tier after 20 s of comfortable frames (GPU time under 70% of budget), with hysteresis so it cannot oscillate, still using draw ranges and no reallocation. Add tests.
- `/sky`: add a "Journey" meter to the panel and a toggle that forces home behaviour, so the journey can be judged there too.

## Rules
- Fixed sun direction; no flashing, strobing or camera shake. Hue comes only from the item's palette, never from the music itself.
- No new runtime dependencies. Per-frame CPU work must not grow with particle count. Keep D-072's frame-rate results: playing ≥ 55 fps at 1440p on Brian's M1.
- `node scripts/test.mjs` and `pnpm check` pass after each commit. Don't change the player bar, the PWA files, or `src/lab/analyse.ts`'s score format.

## Report
Write `CODEX-MINIMAL-HOME.md` with what changed, the D-numbers, frame rates, and for three items (an ambient song such as Enrose, an energetic one such as Damit, and the 26' mix) screenshots of home at 5%, 35%, the peak, and 95% of the way through, under `artifacts/minimal-home/`. Also include home idle at 1440×900 and 375×812, and anything Brian needs to decide.
