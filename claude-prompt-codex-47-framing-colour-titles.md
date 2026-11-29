# Codex plan 47: framing, colour you can see, one title, and calm arrivals

_Written by Claude, 2026-11-29 21:10, for Brian, after reviewing the work so far. Run after plan 46 (smooth camera, travelling title, pointer control); this plan builds on it and overrides it where they differ._

Brian: "The globe is too zoomed in sometimes, zoom it out a bit. I would expect the colour changes between sections to be a bit more apparent, for example gently change the colour ring around the globe. Could there be slightly more nuance or depth in the face of the globe? It looks a bit monotone. The play-through bar should be on the far left? Can the title be the same font as the nice animated song title that appears when the song starts? Keep the large title there longer as the song starts, it disappears too quickly. Make sure it appears in the appropriate place based on where the globe is. The details should also show the year. Don't show the song section number changing on the live site. I'm seeing the title in multiple places on song start. When a new song starts, there is an immediate jump into the song storyboard from the initial state; it's far too jumpy and could be slower. We need to address the jumpiness between states in many sections. Am I imagining the songs are playing slightly faster than usual?"

## Rules for this run

Same as plan 46: repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, commit per part, no deploy or push, next D-0xx entries, photosensitivity and frame budgets, and run `npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, `node scripts/check-coming-soon.mjs` at the end. Parts apply to all tracks unless they say Vũ.

## Part A: framing

A1. The globe is too large in some views. Measure the planet's on-screen diameter for every framing the camera can reach (far, mid, close, devices, plan 42's per-track world camera, plan 46's pointer offset) on desktop 16:9 and phone portrait. Cap the largest at about 62 % of the shorter screen side (it may only exceed that briefly in an explicit close-up, which plan 46 limits to once per track), and shift every framing out by about 10 %. Cloud Again and Kohnut Charm are the reference tracks.
A2. Keep the planet clear of the title and the controls (Part C) by framing, not by covering it.

## Part B: colour changes you can see, and depth in the face

B1. **The ring carries the section colour.** The atmosphere rim (the glow around the globe) takes the section's palette and changes visibly at each section: a gentle cross-fade over 2 to 4 s (0.6 s on DROP and PEAK, per plan 43 E4) to a hue clearly different from the previous section (at least about 25° of hue or a clear warm/cool swap), within the track's world. BEAUTY rose gold and PEAK bright stay. The rim is the main carrier of section colour; the face follows more subtly.
B2. **Depth in the face.** The surface reads as one flat tone. Add:
- a stronger day/night terminator with a soft, slightly warm-tinted twilight band;
- two to three tonal layers from the surface synth (plan 45), with different scales and slow independent drift, so there are near and far features;
- subtle relief: a soft normal from the noise height, lit by the key light, with a gentle rim of reflected accent light on the dark limb;
- cloud shadows falling on the surface, offset from the clouds;
- colour variation across the face: the section's two palette colours mapped to height or latitude, not one tint.
Keep it soft and organic: no sharp edges, no saturated neon.
B3. Before/after stills for three sections in three tracks.

## Part C: one title, in the right place, in the right type

C1. **One title only.** At song start the title currently appears in more than one place (the inscription, the focus caption, the dock and others). Exactly one visible title at any moment.
C2. **Same type everywhere.** The persistent title and details use the opening inscription's typeface, weight, case and letter-spacing (plan 46 B), not the UI font.
C3. **Hold longer.** The large opening title holds for at least 8 s after it has fully formed (about 12 s from song start), then travels to its place (plan 46 B, 2 to 3 s).
C4. **Placed by the globe.** The large title forms in the empty part of the frame, away from the planet: if the planet is centred, below or beside it in the larger empty area; if it sits to one side, on the other side. It never overlaps the planet or the controls. The persistent title's corner is chosen the same way, and stays put for the song.
C5. **Details.** Under the title: artist, album and the year (`year` from the release data), in the same type, smaller.
C6. **Progress bar on the far left**, aligned with the persistent title's column, not centred. Keep the section marks and seeking.
C7. **No section numbers on the live site.** "Section N of M" stays only for screen readers (the `sr-only` live region) and in development. Find and remove any visible copy of it in production builds.

## Part D: calm arrivals and transitions between states

D1. **Song start.** From the idle state (or the previous song) into a song's storyboard there's an immediate jump. Make the arrival slow: the scene keeps the idle look and then eases into the first section's look over 6 to 10 s while the title forms. Particles, colour, surface, rain and camera all ease. Nothing switches on in a single frame.
D2. **Between states in every section.** Audit every channel that can switch between sections (particle states, surface synth layers, atmosphere techniques, devices, faces, weather, rain, themes, beyond-the-globe scenes) and give each a minimum cross-fade (surfaces and atmosphere 3 s or more, particle states 2 to 6 s per plan 43, devices 2 s or more). Nothing may pop. Add to plan 46's per-frame test a check on the largest per-frame change in brightness and in each channel's mix, and report the worst boundaries.
D3. Track to track within an album: the previous song's state carries over and blends into the next over 6 to 10 s.

## Part E: playback speed check

E1. Brian feels songs play slightly fast. Nothing in the code is known to change speed, but verify: `playbackRate` and `defaultPlaybackRate` are 1 on every audio element at all times (log any change), no Web Audio graph resamples or time-stretches the output, and the served file durations match the renders (compare the mp3 duration with the analysed duration and with the Ableton set length at its tempo for Kohnut Charm and Cloud Again). Measure the audio clock against wall time over 60 s in Chrome and Safari. Report the numbers. If all are 1.000, say so plainly.

## Report

Write `CODEX-FRAMING-COLOUR-TITLES.md` with before/after stills, the framing table, the transition audit and test output, and the speed check numbers.
