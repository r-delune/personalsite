# Codex plan 39: more variety (set-piece devices, warm BEAUTY, thick rain, the void)

_Written by Claude, 2026-11-29, for Brian. Run after plan 38 (newest sets and renders, uppercase markers, review screen). Brian reviewed Kohnut Charm on the new review screen: "taking shape, but not a huge amount of variety to keep things interesting." Rising rain works well. He wants more set-pieces, including thick falling rain; BEAUTY should turn the planet itself warm; and at one point he saw the planet vanish into a black hole with only particles around it, which he wants as a deliberate device for interludes and transitions._

Note: Brian's review was on the old Kohnut Charm render (5:06) with old locators. Plan 38 replaces both. Judge variety on the plan 38 result.

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree, commit per part. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes; reduced motion cuts instead of blending. No new render passes unless a part says so; reuse the particle rain/stream system, faces, palette and camera. Keep the per-frame budget: no per-frame allocations, report frame time before/after on Brian's MacBook Pro for Kohnut Charm.

## Part A: why it feels samey (measure first)

A1. Add a variety measure to the contact-sheet tool: for each pair of neighbouring sections, the visual distance between their mid-section frames (mean luminance difference, palette difference, edge/structure difference). Report per track: the smallest neighbour distance, the average, and every pair below a threshold calibrated on the clearest change in today's album.
A2. Report which channels changed at each locator for Kohnut Charm. Brian's screenshot showed two opening sections on the same stage (the sun arrives, blurry lights both STAGE 1); find every such case in the album and say why.
A3. Rule from now on: every locator crossing changes at least one **big** channel (planet visibility, camera distance, particle mode, surface colour) in addition to the two smaller ones from plan 35. Stages that only change line density or glow do not count as big.

## Part B: set-piece devices

A device is a distinct, recognisable picture that sits on top of the progression's stage. Each is a named preset over existing systems.

| Device | What you see | Built from |
|---|---|---|
| `rising` | Particles rising round and past the planet (Brian likes this) | Existing reversed stream (plan 36, F) |
| `downpour` (new) | Thick, heavy falling rain: long bright streaks, some in the foreground close to the camera, dense, slight wind slant, the planet half-hidden behind it | Particle rain with a foreground layer: larger, longer, faster streaks, higher count, depth spread towards the camera. One extra draw of the existing particle buffer at most; report cost |
| `void` (new, from Brian's accident) | The planet disappears. A dark disc remains, with the particle field and a thin bright ring around the empty space, like a black hole | Planet body fades to black (albedo and face to zero, limb kept as a thin ring), particles keep moving, slight inward drift of dust towards the ring. Eases out over 2 s, back in over 2 s |
| `snowfall` (new) | Slow, large, drifting flakes or ash, soft and quiet | Particle rain at very low speed, large size, sideways drift, low count |
| `orbit` | A thin band of grains circling the planet | Existing river path |
| `vortex` | Grains wrapping round the planet, hidden behind it | Existing storm membership |
| `backlight` | Light pouring from behind the planet | Existing exhale/corona |
| `flip` | Colour flip | Plan 35 |
| `closeup` | The camera very close, flying over the surface, the planet edge filling the frame | Existing close shot pushed further; report the closest stable distance |
| `tiny` | The camera far back, the planet small in a big field of particles | Existing far shot pushed further |

B1. Find what produced the black hole Brian saw (likely a section where face strength, albedo or exposure dropped to zero with the limb kept, or a camera inside the planet). Reproduce it, then build `void` deliberately from it. Report the cause. If it was a bug in a normal section, fix the bug separately.
B2. Each device has an intensity (0–1), an ease in/out (at least 1 s, 2 s for `void`), and works under every palette.

## Part C: how devices are chosen

C1. Each progression has a device pool, ordered:

| Progression | Pool |
|---|---|
| A Eclipse | backlight, void, downpour, flip, tiny |
| B Sunrise | closeup, orbit, rising, snowfall, tiny |
| C Gathering storm | downpour, vortex, void, snowfall, closeup |
| D Into the surface | closeup, flip, void, rising, tiny |
| E Night bloom | orbit, snowfall, void, rising, tiny |
| F Embers | rising, closeup, void, downpour (as ash), tiny |

C2. Assignment per track, in time order:
- Each `DROP` (and each section after a `BREAK`) takes the next unused device from the pool, so every drop is a new picture. When the pool runs out, start again with the opposite camera (`tiny` ↔ `closeup`) so it still looks different.
- `BREAK` sections alternate between `void` and the progression's quiet break look (plan 35), starting with `void` for the first break in a track if `void` is in the pool. Interludes and weird sections are where the void belongs.
- `BUILD` sections lead into the next device: the next device starts at 20% intensity during the build and lands at full on the drop.
- `PEAK` keeps its signature (plan 35/36) and adds the progression's first device at full intensity.
- No device on two neighbouring sections. The same device never fires on two neighbouring tracks' peaks.
- Camera distance alternates across neighbouring sections (far, mid, close) unless a device sets it.
C3. Overrides: the section panel's Look override (plan 35) gains a "Device" dropdown (automatic, none, or any device). Overrides follow the locator name, like notes.

## Part D: BEAUTY turns the planet warm

D1. In every progression where the planet is the centrepiece (all except while `void` or `tiny` is active), `BEAUTY` recolours the planet's surface itself, not only the light: a warm surface tint (gold, rose or amber, picked from the warmest tones of the cover palette, or a fixed warm gold if the cover has none), strength 0.7, with the atmosphere warming to match. It eases in over 2 s on the locator (70% at the locator, as plan 33) and back out over 3 s when the section ends.
D2. If two BEAUTY sections are in one track, the second uses the next warm tone, so they're related but not identical.
D3. BEAUTY on a `BREAK` keeps the break picture (including `void`) but warms its ring and particles.

## Part D2: particles that change colour one by one (evolution)

Brian: changing the colour or shade of individual particles could show evolution and keep things interesting. Today a palette change moves the whole particle field at once. Make the particle field evolve instead.

DD1. Each particle gets a stable seed (from its index, hashed in the shader; no new buffers if the existing attributes allow it, otherwise one float attribute) and a shade offset within the current palette, so the field is never one flat colour: a spread of related shades, lighter and darker, slightly warmer and cooler.
DD2. **Spread on change.** When a section's palette changes, particles switch to the new colours one by one instead of all at once: the change starts at a source and spreads outwards over the first part of the section (default 6 s, or a quarter of the section, whichever is shorter). Sources rotate per change so it doesn't always look the same: from the planet outwards, from one side across the screen, from the top down, or scattered at random. At the locator about 20% of particles have already turned (a visible start on the beat), then the wave spreads. Reduced motion: switch at the locator.
DD3. **Slow drift inside long sections.** Over a section, a small share of particles slowly drift towards the next section's colours, so a long section keeps changing and the next locator feels like it was coming. Never more than 25% before the locator.
DD4. **Accent particles on hits.** On drum onsets, a few individual particles (at most 3% of the field, small on screen) flick to the section's accent colour and fade back over about 0.5 s. Small area only, within the photosensitivity rule.
DD5. **Evolution across the track.** Each break/drop colour cycle (plan 35) and each device change (Part C) uses DD2, so the colour history of the track is visible as waves moving through the field. Across tracks, plan 36's handover blends use the same spread, so the next track's colours arrive through the particles.
DD6. **Modes per device**, chosen automatically and overridable in the section panel: `spread` (default), `depth` (near particles one shade, far another, so depth reads in colour), `height` (gradient from top to bottom, good with `rising` and `downpour`), `age` (particles change shade as they move along their path, good with `orbit` and `vortex`).
DD7. All of it is shader work driven by a few uniforms (old palette, new palette, progress, source, mode). No per-frame CPU work, no per-frame allocations. Report frame time.

## Part E: album-wide checks

E1. No two neighbouring tracks open with the same device or camera distance.
E2. Rain devices (`downpour`, `snowfall`, `rising`) follow plan 36's wetness: `downpour` only where the album is wet (wetness ≥ 0.4) unless overridden; `snowfall` and `rising` anywhere.

## Part F: tests and report

F1. Tests: particle colour evolution (stable seeds, spread reaches 20% at the locator and 100% by the end of its window, rotating sources, drift capped at 25%, accent flicks capped at 3% and within the photosensitivity rule, reduced motion switches at the locator, modes per device); device pools and rotation (no repeats on neighbours, pool exhaustion uses opposite camera, BREAK alternates void, BUILD lead-in at 20%, PEAK adds the first device); big-channel rule at every crossing; BEAUTY surface tint (eases, second BEAUTY uses the next tone, BEAUTY on BREAK warms the ring); `void` eases and respects reduced motion; `downpour` within the frame budget; device overrides survive locator moves; private data stays out of `dist/`.
F2. `MIX_PYTHON=/usr/local/bin/python3.11 npm test`, `npm run check`, `npm run build`, `node scripts/check-locator-privacy.mjs`, the plan 33 browser timing check, contact sheets for all nine tracks.
F3. Report in `CODEX-VARIETY.md`: the cause of the black hole; a still of each device (desktop framing) in `artifacts/devices/`; a short clip (5 s) of the colour spread in each mode in `artifacts/devices/colour-*.mp4`; Kohnut Charm's section table (locator, role, stage, device, camera, colour) with its contact sheet and variety measures before and after; the album-wide variety table; frame times before and after. No deploy, no push.
