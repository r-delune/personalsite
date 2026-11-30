# Plans 39 and 40: devices, surfaces, colour worlds and album escalation

_Finished by Claude on 29 November 2026 (Codex stopped near the end of plan 39). Nothing deployed or pushed._

## Checks on Brian's Mac (29 Nov, 16:19)

- `MIX_PYTHON=/usr/local/bin/python3.11 npm test`: 373 of 373 passed.
- `npm run check`: 0 errors, 0 warnings.
- `npm run build`: 55 pages; metadata, CSP, links, accessibility basics and PWA checks passed; coming-soon build holds Vũ media.
- `node scripts/check-locator-privacy.mjs`: passed.
- Each new effect was looked at on Kohnut Charm in the storyboard review (digital surface, particle planet, BEAUTY soft focus); test overrides were set back to Automatic.

## Plan 39 (Codex, committed)

Ten set-piece devices, warm BEAUTY surface, per-particle colour evolution, album variety checks. Claude committed Codex's last fix (device overrides stay generator-owned) and the worksheet tracklist change it left uncommitted.

## Plan 40

| Part | Status |
|---|---|
| A · `HIT`, `SHIFT`, `THEME1–3` words | Done. HIT is a moment (merges into a section start within 2 s); SHIFT holds the stage and brings in void / particle planet / digital; THEME numbers travel on sections, minors and hits into the private story (`themes`), ready for the theme signatures. Grammar fixture updated. |
| B · Digital surface | Done as face 10 and device `digital`: grid, tiles lit in time, scan lines, revealed behind a straight scan line. The reveal always sweeps across the planet's x axis (rotating directions not done). |
| C · Particle planet | Done as device `particles`: the body peels away from the limb inwards and the planet's grains become the planet, breathing with the bass. |
| D · Kick shockwave | Done. Big kicks from rung 3 up, never in breaks, at most one per 0.4 s; HITs always at full strength. Precomputed per track, seek-pure. No extra limb flash on HIT. |
| E · Parallax | Desktop mouse parallax already existed. Added phone tilt after the first tap (permission asked only from a tap). |
| G · Easy wins | Headphones card before the album's first track (once per visit) and BEAUTY soft focus added. Fullscreen and per-track titles already existed. Gentle start/end fades not done. |
| H · Colour worlds | Done: `worlds` in `inputs/vu-progressions.json` (space, body, light, accent, shadow, stars). Body and light drive the sections, space is the background, accent tints particles. Cycles stay within about 25° and the flip happens once per track; worlds capped below full saturation. Per-track camera, particle size and star density not wired. |
| I · Album escalation | Done: `album.escalation` by position (rung ceiling, intensity, devices introduced). Device pools are filtered to what the album has introduced; device and kick strength scale with position; PEAK reaches the position's ceiling. Follows the running order, so Brian's reorder (Sometimes Rain++ before Cloud Again) is already reflected. |

## Fixes found on the way

- Night lights darkened every face it blended with (now applied to that face only).
- x-ray treated any face above 8 as x-ray.
- The storyboard's contained stage applied window-sized text exclusions to its own canvas, hiding faces on the review screen.
- Dev-only diagnostics: the stage host now shows `data-face`, `data-device` and `data-shock`.

## Not done yet

Theme signatures (plan 42, THEME1 reddish warm), rotating reveal directions, gentle fades, per-track camera/particle/star identity, contact sheets and frame-time measurements for the new effects, and plan 41 (full-screen rain).
