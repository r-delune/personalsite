# Codex plan 46: no jumps, a persistent title, and gentle mouse and touch control

_Written by Claude, 2026-11-29, for Brian. Run after plans 43, 44, 45 and 42 (all done)._

Brian: "I like how we see the title animated appear on the screen at the start of each song. It would be cool if the same format, typeface, would move to the side where the title is during playback for the rest of the song. Make sure there's no jumping between the transitions, all very, very smooth. Some of the focus or zoom-in shifts are a bit sudden … definitely for Cloud Again. The biggest jumpiness I'm seeing is the shifts between views. Sometimes between sections it can very quickly move between one and the other. … Didn't we say something about mouse control, very small mouse movements altering the perspective, to give a little more interactivity?"

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, commit per part, no deploy, no push, next D-0xx entries. Photosensitivity rules as before. Frame budgets as before. Parts A and C apply to every track (public and Vũ); Part B applies wherever the opening title appears. Run `npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs` and `node scripts/check-coming-soon.mjs` at the end.

## Part A: no jumps, anywhere (do this first)

A1. **Audit every camera and framing change.** List every source that moves the camera, zoom, focus or framing: section poses (`pose`, `poseTo`/`poseFrom`), camera far/mid/close per look, devices (closeup, tiny, orbit), particle-state transitions, beyond-the-globe scenes, plan 42's world camera distance, album handovers, seeks, the storyboard's section clicks, track changes, `cameraStrength`/`cameraJourney`/`cameraDrop`, depth-of-field focus pulls and `uRadius` overrides (for example the Cloud Again radius clamp in `runtime.ts`). For each, record its current duration and easing.
A2. **One camera, one rule.** All of these feed a single camera target; the rendered camera follows it with a critically damped spring (no overshoot), never a direct set. Limits: framing (distance/zoom) changes take at least 6 s, and at least 10 s when the change is larger than 30 % of the frame; position/orbit changes at least 4 s; focus pulls at least 2 s. A new target arriving mid-move blends from the current velocity, never restarts from rest.
A3. **No back-and-forth.** If two framing changes would happen within 12 s (short sections, a DROP right after a BREAK), keep the first and skip the second, or hold one framing across both sections. The camera never moves away and back within 20 s. In short sections the look and particles change and the camera holds.
A4. **Drops don't jump the camera.** On DROP, HIT and PEAK the change comes from light, particles, colour and the shockwave (plan 43 E4's 0.25 s target stays for those), not from a camera cut. At most a small push (under 5 % of frame) that eases in over 1.5 s.
A5. **Seeks and track changes.** After a seek the camera eases from where it is to the new section's framing over 2 s (not an instant cut, not a 10 s drift). Between tracks in an album the camera carries over and drifts.
A6. **Cloud Again first:** remove the hard radius clamp in favour of the spring, and fix the sudden zoom shifts Brian saw. Then every Vũ track and three public tracks.
A7. **Measure it.** A test steps every section boundary in every Vũ track at 60 fps and fails if the camera distance, position or field of view changes by more than a set amount per frame (start with 0.4 % of frame per frame for distance, and tune). Output a per-track report of the largest per-frame change and where it happens. Short screen recordings (10 s) around the three worst boundaries before and after.

## Part B: the title stays, in the same type

B1. The opening title animation (the inscription that assembles at the start of each song) currently fades. Instead, at the end of its hold it **travels** smoothly (2 to 3 s, eased) to the corner where the focus-mode caption sits (bottom left today), shrinking to caption size, and stays there for the rest of the song in the same typeface, weight and letter-spacing. Artist or album underneath in the same style, smaller.
B2. It must read as one object moving, not a fade-out plus fade-in: interpolate position, scale and tracking together; keep the glyphs' texture or grain from the inscription if they have one, softened at the small size.
B3. Replaces the current focus-mode caption text (`play-hud-caption`) for tracks; mixes keep their chapter captions. The caption stays readable on light frames (a soft shadow, not a box) and dims when the HUD sleeps, never disappears.
B4. On the next track the old title fades out in place while the new title assembles in the centre, then travels. On a seek within the same track the corner title stays.
B5. Reduced motion: no travel, the title fades into the corner.
B6. Respect the existing safe areas and the dock and focus-progress layout on phones.

## Part C: gentle mouse and touch control

C1. A pointer parallax already exists (`parallax` in `runtime.ts`), but it is too small to notice. Make the pointer steer the camera a little: up to about 4° of orbit around the planet and 2 % of framing, damped (about 1.5 s to settle), with depth: stars move least, far dust a little, near particles and rain the most, so the scene feels 3D. It returns to centre slowly when the pointer is still for 8 s or leaves the window.
C2. Particles notice the cursor: within a soft radius, nearby particles drift gently away from it (or towards it during `embers` and `rising`), like a hand through mist. Small, slow, no trails behind the cursor.
C3. Phones: the tilt from plan 40 E drives the same camera offset; a slow drag across the stage does the same as the pointer (without blocking taps or the plan 42 double-tap section jumps).
C4. All of it adds to Part A's single camera target with the same spring, so pointer movement never causes jumps and never fights a section move.
C5. Off under reduced motion and when the page is not in focus mode (the browse pages keep today's tiny parallax).

## Part D: check it

D1. The Part A report and recordings. D2. A 20 s recording of the title travelling into the corner, desktop and phone. D3. A 15 s recording of pointer steering and particles parting. D4. Frame times.

## Report

Write `CODEX-SMOOTH.md`.
