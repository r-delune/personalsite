# Codex plan 40: new surfaces and immersion (digital reveal, particle planet, kick shockwave, parallax)

_Written by Claude, 2026-11-29, for Brian. Run after plan 39 (devices, warm BEAUTY, particle colour evolution). Four additions picked for the biggest effect per cost: a digital surface revealed by a scan line, a planet that dissolves into particles, a shockwave on the kick, and mouse/tilt parallax. Two new marker words come with them: `HIT` and `SHIFT`. Everything else from the brainstorm is listed at the end as later, not for this run._

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree, one commit per part. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes. Reduced motion: no parallax, no shockwave motion (a soft brightness pulse at most), reveals and dissolves cut instead of sweeping. Frame budget: report frame time before and after each part on Brian's MacBook Pro (Kohnut Charm, desktop) and on a mid-range phone profile; any part that costs more than 1.5 ms per frame on the MacBook gets a cheaper fallback and a report line. No per-frame allocations.

## Part A: marker words `HIT` and `SHIFT`

A1. `HIT` (capitals, anywhere in the name): a single moment, not a section. No new section, no stage change. Fires a one-off accent exactly at the locator: the shockwave from Part D at full strength plus a brief brightness lift on the planet's limb (within the photosensitivity rule). Several per track are fine. A `HIT` within 2 s of a section start merges into that section's entry.
A2. `SHIFT`: a new section with a change of scene but no change of energy. It keeps the current stage and rung, and brings in a new surface (Part B or C) or `void` (plan 39), taking the next unused one from the progression's pool. Meant for interludes and "weird" passages.
A3. Parser, grammar fixture and the Roam Studio port list (as plan 38 B5). Tests for both words, including `HIT` merging near a section start and `SHIFT` keeping the stage.

## Part B: digital surface with a scan-line reveal

B1. New face `digital` in `faces.ts` (light only, no displacement, like the other faces): a fine latitude/longitude grid, hexagon tiles that light up from the section's onsets (a few tiles per hit, fading over about 1 s), and faint scan lines drifting across. Colours from the section palette: grid in the accent tone, tiles in the light tone.
B2. Reveal: a bright line sweeps across the planet (direction rotates per use: left to right, top down, from the terminator). Behind the line the current face is replaced by `digital`. Sweep time 1.5 to 3 s, landing at about 70% across at the locator (plan 33 timing). Hiding works the same way in reverse.
B3. Where it's used: as a `SHIFT` surface; added to device pools for B Sunrise (after `closeup`), D Into the surface (second) and F Embers (last); and available as an override in the section panel. Never on two neighbouring tracks' openings.

## Part C: particle planet

C1. Device `particles`: the planet's solid body dissolves into a sphere of points (sampled on the surface, coloured from the current face and palette), which breathes with the mix energy (radius ±3%) and slowly rotates. The surrounding particle field keeps moving. Dissolve and reform over 2 to 3 s, spreading from one side like the colour waves in plan 39 (particles of the body peel off progressively, not all at once).
C2. It pairs with plan 39's colour evolution: body points use the same per-particle shade and spread modes.
C3. Cost: reuse the existing particle buffer if the count allows; otherwise one extra points draw with a fixed count chosen by device tier. Report the count and cost.
C4. Where it's used: device pools for A Eclipse (after `void`), C Gathering storm (last), D Into the surface (after `flip`) and E Night bloom (after `orbit`); as a `SHIFT` choice; as an override.

## Part D: shockwave on the kick

D1. A thin ring expands from the planet's limb outwards through the particle field on big kicks: particles it passes are nudged outwards slightly and brighten briefly, then settle. Ring speed so it leaves the frame in about 0.8 s.
D2. Trigger: score onsets in the low band above a per-track threshold, at most one ring every 400 ms, and only from the section's rung 3 upwards (quiet sections stay quiet). Every `HIT` fires one at full strength regardless of rung.
D3. Strength follows the section: low in early stages, strong at drops and the peak, off in `BREAK` unless a `HIT` fires.
D4. Small screen-area brightness only; within the photosensitivity rule. Reduced motion: no ring, a soft limb pulse instead.

## Part E: parallax

E1. Desktop: the camera shifts slightly with the mouse position (a few degrees of orbit, eased, back to centre when the mouse leaves or stops for 3 s). Phone: the same from device tilt where permission is available; ask for motion permission only from a user tap (e.g. on Play), never on load.
E2. Parallax depth: near particles move more than far ones, the planet least, so the scene reads as 3D.
E3. Off under reduced motion, off while a device or camera move is running its own transition, and never during the review screen's timing measurements.

## Part G: easy wins

Small, cheap changes with a visible payoff. Each one is a separate small commit.

G1. (Dropped: the AV view already has a fullscreen mode. Check G2 to G5 against what already exists and skip any that do.)
G2. **"Headphones on" before Outhere.** When the album starts from track 1, show a short, quiet title card over the dark planet for about 3 s: the album name and "best with headphones", fading out as Outhere's first sound arrives. Skipped on later plays in the same session and under reduced motion (shown as static text for 2 s instead).
G3. **Soft focus at BEAUTY.** A cheap lens-blur look without a new pass: during BEAUTY sections, far particles grow larger and softer (bigger point size, lower alpha, softer edge) and near ones stay sharp, eased in and out with the BEAUTY colour change (plan 39 Part D). Off under reduced motion is fine either way (no motion involved), keep it on.
G4. **Track title at the start of each track.** A small, faint title in the corner for the first 4 s of each track in the AV view, fading out. Uses the existing inscription styling (plan 7) if present. Never over the planet.
G5. **Gentle start and end.** The first second of the album fades up from black, the last track's ending fades to black over its final 3 s, and pausing dims the scene slightly (resuming restores it), so stopping and starting never feels abrupt.

## Part H: a colour world per track

Brian: "Is track 5 going to look meaningfully different to track 1? I would expect a colour theme per track." Today each track has only two colours (`inputs/vu-palettes.json`), most of them similar mid-saturation pastels, and plan 35's colour cycles (cover → cool → warm → amber → flip) are the same for every track, which pulls the tracks towards the same colours.

H1. Replace each track's two colours with a colour world of five roles: `space` (the background, never pure black: a very dark tint), `body` (planet base), `light` (lit side and glow), `accent` (particles, hits, scan lines), `shadow` (night side). Store in `inputs/vu-palettes.json` (version 2, keep the old two colours as `legacy`).
H2. Starting worlds (tune in /sky; keep the hue families, adjust lightness and saturation so the whole album holds together):

| # | Track | World | Hue families |
|---|---|---|---|
| 1 | Outhere | Silver eclipse | near-black space, silver-grey body, pale cream light, ice-white accent |
| 2 | Kohnut Charm | Dawn coast | deep teal space, turquoise body, sunrise gold light, coral accent |
| 3 | Cloud Again | Overcast | slate space, steel-blue body, muted pearl light, soft lilac accent |
| 4 | Sometimes Rain++ | Deep rain | navy space, rain blue body, cyan light, violet accent |
| 5 | Roundy | Moss and copper | dark olive space, moss green body, copper light, lime accent |
| 6 | Eve | Neon night | indigo space, violet body, magenta light, electric cyan accent |
| 7 | Atlya | Sunset | plum space, rose body, orange light, gold accent |
| 8 | AiMB | Embers | oxblood space, charcoal-red body, ember orange light, hot yellow accent |
| 9 | Sa Pa | Return | starts silver like Outhere, gathers every earlier accent at the peak, ends on white light |

H3. Section colour cycles (plan 35 B2b) and plan 39's colour evolution vary within the track's world, not across a shared global set: rotate which role leads (light becomes body, accent becomes light), shift hue by at most ±25° and lightness by at most ±20% per cycle, and use `flip` as the world's complement only for one cycle per track. BEAUTY's warm tint (plan 39) uses the warmest colour in the track's world.
H4. Space colour: the background takes the track's `space` colour, very dark (lightness under 8%), so each track's whole frame has its own mood, not only the planet. Plan 36 handovers blend the space colour between tracks.
H5. Album check: add to the variety report a track-to-track table: the colour distance between each pair of tracks' average frames, and between neighbouring tracks' worlds. Flag neighbours that are too close and any two tracks whose average frames are nearly the same.
H6. Track identity beyond colour, each from existing settings: a home camera distance, a default particle size and density, and a star-field density per track (sparse for Outhere and Cloud Again, dense for Eve and Sa Pa's peak). List them in the report.

## Part F: tests and report

F1. Tests: colour worlds (five roles per track, space never pure black and under 8% lightness, cycles stay within ±25° hue and ±20% lightness, flip once per track, BEAUTY uses the warmest world colour, space colour blends at handovers, neighbour distance check); easy wins (headphones card only from track 1 once per session, BEAUTY soft focus eases with the colour change, title fades and never overlaps the planet, start and end fades); `HIT` and `SHIFT` parsing and roles; digital face reveal timing (70% at the locator), rotating directions, hide in reverse; particle planet dissolve/reform and pairing with colour modes; shockwave rate limit, rung gate, `HIT` override, `BREAK` off; parallax off under reduced motion and during transitions, motion permission only after a tap; device pools updated without neighbour repeats; frame-time budget recorded; private data stays out of `dist/`.
F2. `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, the plan 33 browser timing check, contact sheets and plan 39 variety measures for all nine tracks.
F3. Report in `CODEX-SURFACES.md`: stills and 5 s clips of the digital reveal, the particle planet dissolve and reform, the shockwave, the headphones card and BEAUTY soft focus (`artifacts/surfaces/`); where each new element lands on every Vũ track (table: track, section, element); frame times per part; fallbacks used; one frame per track side by side (`artifacts/surfaces/album-worlds.png`) and the track-to-track colour table. No deploy, no push.

## Later (not this run)

Kept for after Vũ is released: circuit-path surface, liquid-metal planet, ocean surface, particle planet rings that follow the music, MIDI-driven parts (kick, snare, hats, bass, lead read from the Ableton sets), fly-through at peaks, a surface-level horizon shot. (Soft focus at BEAUTY moved into Part G.)
