# Codex plan 43: one particle field, many states (with real rain and the black hole)

_Written by Claude, 2026-11-29, for Brian. Run this next, before plan 42. It includes plan 41 (rain backdrop): read `claude-prompt-codex-41-rain-backdrop.md` and build it as Part C below, with the changes listed there._

Brian, reviewing Cloud Again: "I still expect to see it begin to rain when the song arrives, getting increasingly more dramatic, but I don't. I just still see the same particles that I see in almost every song. Shouldn't those particles behave differently? … The rain would go behind the globe, otherwise it looks weird." And: "The particles surrounding the globe make a lovely atmospheric effect, but that seems to exist all the time when we might have more dramatic breaks. It would allow us some extra headroom if we were to change the behaviour of those particles, for example to the rain. One would replace the other. … Remember the black hole idea where the globe fades away and there are just circling suggestive particles around where the globe was. … It's essential that we keep to our moody, organic aesthetic. Noise is good. Texture is good."

## The problem (checked 29 Nov)

- The orbiting dust halo is on in every section of every track. It is beautiful, but because it never leaves, nothing can arrive. Breaks and drops have no headroom.
- Rain today is a share of that same dust (plans 31/32) falling around the planet, partly in front of it. In Cloud Again it reads as the same particles with streaks, not as weather, and the streaks in front of the planet look wrong.
- `void` (plan 39) exists as a device but it is rare and short.

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree, commit per part. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries (last is D-154). Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes. Frame budget unchanged: particles plus rain under 2 ms per frame on Brian's MacBook Pro, under 3 ms on the phone profile; no per-frame allocations. Private Vũ stories may reach 8 KiB (D-154). Run `npm test`, `npm run check`, `npm run build` at the end. The look stays moody and organic: grain, noise, soft edges, nothing clean or neon unless the track's world asks for it.

## Part A: particle states

A1. The dust is one budget of particles with a **state** per section. A state decides where the particles are, how they move and how many are visible. The field moves between states over 2 to 6 s (longer into calm states, shorter on drops), each particle travelling from where it is to where the new state wants it, so a change is a visible transformation, never a cut. The halo is one state among several, not the default for everything.

A2. The states:

| State | What it looks like | Typical use |
|---|---|---|
| `halo` | Today's orbiting dust around the planet | Stages that are going well; at most about half of a track |
| `rain` | Particles stop orbiting, align with gravity and fall **behind** the planet; density follows the rain amount (Part C) | Cloud Again, Sometimes Rain++, Eve, Sa Pa's finale |
| `still` | Almost nothing: a few dozen motes hanging, slow, out of focus. The planet alone with grain | Quiet breaks; the headroom before a drop |
| `smoke` | Slow curl-noise wisps, long soft trails, low alpha, like breath or fog drifting past | Breaks, intros, BEAUTY in dark tracks |
| `void` | The planet fades out (over 3 to 4 s); particles spiral in a thin accretion disc around where it was, with a faint lensing ring and a dark centre. Suggestive, not a diagram | Dramatic breaks, SHIFT, the moment before a big drop |
| `swarm` | Particles gather into slow murmuration-like bands that tighten as the section goes on | BUILD |
| `burst` | On a DROP the field throws outward from the planet in a ring (use the shockwave), then settles into the next state | DROP, HIT |
| `embers` | Particles rise slowly from the planet's limb, warm, flickering gently (never strobing) | BEAUTY, THEME1 |

A3. Choose states from the locators. Default map (the generator picks, Brian can override per section in the storyboard's Particles control):
- BREAK → `still`, `smoke` or `void` (vary across the album; the first break in a track is rarely `void`).
- BUILD → `swarm`. DROP → `burst` into `halo` or `rain`. PEAK → the track's strongest state (`halo` at full, or the storm for rain tracks). BEAUTY → `embers` or `smoke` with warm light. SHIFT → a state this track hasn't used yet. FADEOUT → particles thin out slowly into `still`.
- A plain section keeps the previous state, or goes to `halo` if the track has had none for a while.

A4. Variety rules: no state for more than about 40% of a track; at least three states per track; `void` at most twice per album side (tracks 1 to 5 and 6 to 9). Album escalation (plan 40) still applies: early tracks use gentler states and fewer of them; tracks 8 and 9 may use all of them.

A5. Texture: add a subtle film grain and noise over the stage (scaled by the section's energy, stronger in `still` and `void`), and let particles carry a little noise in size and brightness. Grain must not flicker above 3 Hz in large areas: use a slowly moving noise field, not per-frame random.

A6. Replace the existing devices that overlap: `void` and `particles` (particle planet) become states; `downpour` and `snowfall` become `rain` at high amount and a snow mode. Keep their names working in overrides.

## Part B: descriptions in locator names are hints

Brian writes descriptions after the marker words, for example Cloud Again "intro ~nice synth catchy loop - i want rain failling here", "build drums enter - i need a pulse of some sort", Sa Pa "rain comes in, first sign of vupad", "its a wall of noise". Marker words already count anywhere, in any case (D-152). Add a small hint vocabulary that nudges the state and look, after the marker words have decided the section's role:
- rain, raining, drizzle, storm, wet → `rain` (amount from the words: drizzle 0.2, rain 0.5, storm 0.9).
- still, sparse, empty, alone, quiet → `still`. noise, wall of noise, texture, grit → more grain and `smoke`.
- void, black hole, dark, gone → `void`. pulse, throb → the particles pulse with the kick in that section. swirl, spin → `swarm` or orbit.
Match whole words, any case, typos within edit distance 1 for words of 5 or more letters ("failling" → falling is fine to ignore; "rain" must match exactly). Show the hints the generator used in the storyboard card ("Hint: rain from 'i want rain failling here'").

## Part C: rain (plan 41, with these changes)

Build plan 41 Parts A to F, with these changes:
- C1. **Rain falls behind the planet.** The far and mid layers are occluded by the planet's disc and soft limb. Drop plan 41's near layer in front of the planet, or keep it to the outer edges of the frame only (never over the planet), at most a handful of drops, and off on phones.
- C2. Rain is the `rain` particle state plus the screen-space backdrop: the dust that was orbiting is what starts falling, so the halo visibly turns into rain. When rain is on, the halo is off.
- C3. Cloud Again: rain from the first locator (Brian's note there asks for it), light at first, growing section by section to a storm at its PEAK (beats 496), thinning in the break (`break` at beats 382) and coming back after the drop. This replaces plan 41's Cloud Again row.
- C4. The rest of plan 41's table stands. Sometimes Rain++ starts where Cloud Again ends.

## Part E: Brian's review, 29 Nov 17:56 (these override anything above)

Screenshots from Cloud Again, Eve and the storyboard. Brian: "I don't like the stripes line effect that comes out, and it only appears on the very right." "The playhead goes past sections and then it takes another couple of seconds to see the change." "I don't like the close shifts, they should be used sparingly … they definitely don't work for Cloud Again." "The rain … doesn't really look organic or look like anything. I was imagining rain taking up all the background, outside of the globe, not just above it. It should appear at the start." "Eve is better but the centre of the globe is very static and boring." "The squiggly line effect that's rhythmic only appears at the bottom. I see these squiggly lines everywhere across tracks. Surely we can think of a more interesting set of techniques."

E1. **Rain fills the whole background.** Today's rain is fat white rectangles in a ring around the planet. Replace it with the screen-space backdrop: thin, varied streaks with motion blur across the **entire frame behind the planet**, denser and finer in the distance, wind-slanted, with gusts, faint mist. Nothing concentrated around the planet and nothing drawn over it. Correction to C2: the halo does not become rain locally. It dissolves (falls away and fades over 4 to 6 s) while the full-frame rain fades in. Cloud Again rains from 0:00, light, and grows. Judge it against real footage of rain at night lit from the side: if it reads as "particles with streaks", it isn't done.

E2. **Retire the contour lines as the default.** The rhythmic topographic "squiggle" lines (weather `lines`: exhale and the rest) are on almost everywhere and only show in part of the frame (right side, bottom) because of their mask. Turn them off by default for Vũ. If a track keeps them anywhere, they cover the whole frame evenly and appear in at most one section per track. Move the rhythm they carried to other techniques (E3).

E3. **New techniques to replace the lines** (moody, organic, textural; pick at least five, prototype them in the lab, contact sheet each on two tracks, then let the generator use them per section with the same variety rules as the states):
- Volumetric light shafts from behind the planet through dust or rain (god rays), breathing with the kick.
- Drifting fog banks in two or three parallax layers (low-res noise), parting on drops.
- Aurora curtains on the night side (overlaps plan 42's THEME2; share the code).
- Lightning flickering inside the planet's night-side clouds (photosensitivity rules: small, soft, rare).
- Ink-in-water or smoke: a low-resolution fluid field behind the planet, pushed by the bass.
- Depth of field: far particles as soft bokeh discs, near ones sharp; the focus pulls on section changes.
- Lens and film texture: grain, faint dust and scratches, slow light leaks at the frame edge, subtle vignette breathing. No neon, no clean vector lines.
- Ripples: a slow concentric distortion of the starfield and fog from the planet on HITs (the shockwave, but in the medium, not just the particles).
- Starfield parallax drift and slow warp in builds.
The rhythmic layer is carried by brightness and density in these (fog brightening on the beat, shafts breathing, grain pulsing), never by strobing lines.

E4. **Changes land on the locator.** In the storyboard the playhead passes a section start and the visual change arrives seconds later. Measure the lag for every channel (palette, look blend, devices, particle state, camera) against the locator time, on desktop and the phone profile, including audio output latency (`AudioContext.outputLatency` / `baseLatency`; compensate the visual clock by it). Targets: on DROP, HIT and PEAK the change is clearly visible within 0.25 s of the locator; every other change starts at the locator (or a lead-in that ends exactly on it) and is half done within 1.5 s. The 4.5 s palette fade is too slow for drops: use 0.6 s on drops and peaks, 2 s elsewhere, 4.5 s only for BEAUTY and FADEOUT. Add a test that steps through each Vũ section and checks the uniforms at locator + 0.25 s and + 1.5 s.

E5. **Close-ups are rare.** The `close` camera and the `closeup` device appear at most once per track, never in Cloud Again, and never two sections in a row. Prefer slow dolly moves (far → mid over a whole section). Brian can still choose them by override.

E6. **The void needs life inside.** Eve's break shows a flat black disc with a ring: static. Inside the void, add slow swirling darkness (dim noise, faint spiral arms of dust being drawn in), gravitational lensing that bends the starfield and particles around the edge, a faint warm or accent glow at the very centre that breathes with the music, and grain. It should feel like something is there, not like a hole in the picture.

## Part D: check it

D1. For Cloud Again, Kohnut Charm and Sa Pa, render a contact strip (one frame 6 s into each section, label, state, rain amount) to `.cache/particle-states/<slug>.png`.
D2. Pass if: Cloud Again is visibly raining across the whole frame from 0:00 and is a storm at the peak; no contour lines by default; changes land on locators within the E4 targets; close-ups within E5; rain is never drawn over the planet; every track has at least three states; at least one break per track has no halo; the `void` reads as the planet gone with particles circling where it was.
D3. Report frame times per state on desktop and the phone profile.

## Report

Write `CODEX-PARTICLE-STATES.md`: what changed, contact strip paths, the state chosen for every section of every Vũ track (a table), frame times, and decisions.
