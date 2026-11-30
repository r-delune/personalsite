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
C6. **Progress bar**: see Part F (it replaces this item).
C7. **No section numbers on the live site.** "Section N of M" stays only for screen readers (the `sr-only` live region) and in development. Find and remove any visible copy of it in production builds.

## Part D: calm arrivals and transitions between states

D1. **Song start.** From the idle state (or the previous song) into a song's storyboard there's an immediate jump. Make the arrival slow: the scene keeps the idle look and then eases into the first section's look over 6 to 10 s while the title forms. Particles, colour, surface, rain and camera all ease. Nothing switches on in a single frame.
D2. **Between states in every section.** Audit every channel that can switch between sections (particle states, surface synth layers, atmosphere techniques, devices, faces, weather, rain, themes, beyond-the-globe scenes) and give each a minimum cross-fade (surfaces and atmosphere 3 s or more, particle states 2 to 6 s per plan 43, devices 2 s or more). Nothing may pop. Add to plan 46's per-frame test a check on the largest per-frame change in brightness and in each channel's mix, and report the worst boundaries.
D3. Track to track within an album: the previous song's state carries over and blends into the next over 6 to 10 s.

## Part E: playback speed check

E1. Brian feels songs play slightly fast. Nothing in the code is known to change speed, but verify: `playbackRate` and `defaultPlaybackRate` are 1 on every audio element at all times (log any change), no Web Audio graph resamples or time-stretches the output, and the served file durations match the renders (compare the mp3 duration with the analysed duration and with the Ableton set length at its tempo for Kohnut Charm and Cloud Again). Measure the audio clock against wall time over 60 s in Chrome and Safari. Report the numbers. If all are 1.000, say so plainly.

## Part F: the progress bar keeps out of the way (Brian, 21:30; overrides C6 and plan 46)

Brian: "I don't like the very bottom being the playthrough bar, it takes away from the atmospherics. Maybe the play bar can fade away unless there's mouse movement. While a project page or something is open, it's overlapping with things. Consider the best UX."
F1. No full-width bar on the bottom edge in focus mode. The progress bar is a short line (about the width of the persistent title column, 160 to 240 px) placed directly under the persistent title and details, in the same column (Part C), with the elapsed and total time in the same type.
F2. It is hidden while the visuals play and fades in (0.4 s) on pointer movement, touch, or keyboard focus, then fades out after 3 s of stillness (1.2 s fade). Hovering it keeps it visible. Seeking and section marks work as now.
F3. On the browse pages (projects, writing, menu, album pages) the dock is the only progress UI: no focus-mode bar is drawn there, and nothing overlaps page content. Check every page type at desktop and phone widths and list any overlaps fixed.
F4. Keyboard and screen reader seeking (the HUD range) is unchanged.

## Part G: help people find the visuals

Brian: "It may be obvious to me that clicking outside shows the full-screen visuals, but for the average person just playing a track it probably isn't. A subtle indicator, or even fading straight into the visuals after a number of seconds? Consider the best option."
Recommended approach (implement this unless something better is clear, and say why in the report):
G1. **A cue first.** When a track starts on a browse page, the dock's Visuals button (added by Claude) gets a soft glow and the label "Visuals" for about 6 s, once per session. The planet peeking at the edge of the page also brightens slightly and the cursor shows it is clickable over the stage area. Subtle, no popup.
G2. **Then drift in by itself, on desktop only.** If a track is playing and there has been no pointer, keyboard or scroll activity on a browse page for 20 s, the page content fades out over 3 s and the visuals take over (focus mode), like a screensaver. Any pointer movement, key press or scroll brings the page back over 0.6 s.
G3. Never auto-enter: on phones and tablets (they get the G1 cue only), under reduced motion, while a form field, the worksheet, the menu or a dialog is open, when the tab is hidden, or once the visitor has left focus mode manually in this session (respect the choice; the cue still shows on the next track).
G4. Vũ (an audiovisual album) keeps entering focus mode immediately, as now.
G5. Record a short clip of the cue and of the 20 s drift-in for the report.

## Part H: a living face on the globe (within budget)

Brian: "The face of the globe is often very static, a lost opportunity for movement and dynamics, possibly reacting to the music. A simple plan to make it more impactful without overdoing it or going over budget."
Use the plan 44 modulation bus and the plan 45 surface synth; add no new full-screen passes. Budget for all of H: under 0.5 ms on desktop and under 0.8 ms on the phone profile.
H1. **Flow.** The surface's tone and cloud layers advect slowly across the sphere (a few degrees per second, different speeds per layer, direction drifting per section), so the face is never still. Section energy sets the speed (breaks slow, drops faster).
H2. **Breath with the bass.** The domain-warp amount of the main surface layer swells gently with the `bass` envelope (warp up to about +30 %), so features flex and swirl in time.
H3. **Kick light.** The key light's terminator softens and brightens a touch on each kick in drops and peaks (rim and face only, small amplitude, follows the photosensitivity rules).
H4. **Hats shimmer.** Small bright details (city lights, glints, digital fuzz) twinkle with `hats`, the size of a pixel or two, softened.
H5. **Moments.** A HIT or DROP sends a slow ripple across the face from the point facing the camera (a ring in the warp field, 2 to 3 s), matching the particle shockwave.
H6. **Lead and pads.** A soft colour bloom drifts across the face following `lead`; `pads` slowly thicken and thin the cloud layer.
H7. Depth per section from plan 44 A3 still applies: breaks barely move, drops move most. Before/after 10 s clips for a break and a drop in Kohnut Charm and Eve, and the frame times.

## Report

Write `CODEX-FRAMING-COLOUR-TITLES.md` with before/after stills, the framing table, the transition audit and test output, and the speed check numbers.
