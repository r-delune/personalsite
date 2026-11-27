# Codex plan 22: Rain and outflow lab (play first, wire into songs later)

_Written by Claude, 2026-11-19, for Brian. Brian: "flowing lines using some sort of noise, like Perlin noise, that seem really natural and organic, flowing out from behind the planet, with some very trippy light. This could be a final-section move. And different versions of rain, coming out from the planet or behind it, with a parallax feel. Rain opens up so many opportunities for atmospheric, deep, beautiful, moody visuals. This is a place with remnants of the natural planet, of geological features." Let's play before wiring anything into songs._

This plan builds a **lab**: the effects, live in the real renderer, with sliders, so Brian can feel what works. It ends at a review stop. What survives the review joins plan 21 (faces and depth) as weather states and an ending move. Run it alongside or before plan 21; it touches the body and composite passes, and plan 21 mostly touches the surface points.

## The world

A dark place where the planet is a remnant: strata, old rivers, weather, erosion. The music makes it rain, flood, glow and exhale. Dark space always dominates. Colours come from the cover roles (deep, body, key, air) and their companions, blended in OKLab.

## Where things go (no new passes)

The current render order is: far dust points (0) → body full-screen quad (1) → main points (2) → bloom → composite full-screen pass, which already reads the finished frame (`tScene`).

| Layer | Pass | Why |
|---|---|---|
| Far rain, flow lines, mist | Body pass (`BODY_FRAGMENT`), per pixel | Behind the surface points, can be hidden by the disc and lit by the limb |
| Near rain, storm wall | Composite pass, per pixel | In front of everything, can blur and darken |
| Lens drops | Composite pass, sampling `tScene` at offset UVs | Real refraction of the planet behind each drop, nearly free |
| Rain hitting the surface (ripples) | Surface points (plan 21's Ripples face) | Only if cheap; otherwise drop it |

Codex-18's continuous rain used a particle cohort and exceeded its +0.3 ms budget (D-114). This lab draws rain as **analytic streaks per pixel** instead (hash columns × velocity-stretched segments, the classic shader rain), and has to measure whether that's cheaper.

## A. Flow lines (outflow)

**The core trick.** In 2D, the flow lines of a divergence-free (curl-noise) flow are the contour lines of one scalar field, the stream function ψ. So draw contours of an evolving simplex/Perlin field and you get true, non-crossing, organic flow lines, with no particles and no trails.

```
ψ(p, t) = a · angle(p − centre)            // fans lines outward from behind the disc
        + noise4(p · scale + warp · fbm(p), t)  // organic bends, domain-warped, evolving in time
line    = 1 − smoothstep(0, width, |fract(ψ · density) − 0.5| · 2) / |∇ψ| normalisation
flowing light = travelling pulses: sin(φ · k − time · speed), where φ is a second field along the lines
                (or the radial distance), so light runs outward along each line
mask    = only outside the disc, strongest near the limb, fading with distance; behind-disc occlusion
```

Use the shared simplex chunk from plan 21 (4D, analytic derivatives). If plan 21's noise isn't in yet, add it here and plan 21 reuses it.

Variants (each a preset):
1. **Exhale**: lines pour out from behind the limb all round, like smoke or hair. Pair with Plan H eclipse: the planet goes dark and becomes a silhouette with light streaming from behind it. The intended final-section move.
2. **Wake**: lines stream out to one side only, as if the planet moves through a current.
3. **Rivers off the edge**: bright river paths on the face (river signature, plan 21 veins) carry on past the limb as flow lines into space, like waterfalls off the edge of the world. If joining surface and body pass at the limb is hard, fake the join with the limb glow and say how.
4. **Prism**: three copies of the line field offset slightly in ψ, coloured deep / key / air, giving thin rainbow fringes where they part.
5. **Interference**: two line families from different fields crossing, so they make moiré shimmer.

Sliders: density, width, scale, warp, evolve speed, flow speed, pulse length, angular bias (`a`), limb reach, chromatic offset, second-family mix, glow into bloom.

## B. Rain

Shared rain model: per pixel, columns from a hash; drop segments stretched along a velocity vector; length from speed; brightness only where lit (limb, key light, lightning); three depth layers with different size, speed, blur and darkness. Camera drift and the existing parallax uniform move layers at different rates, which gives the parallax.

Variants (each a preset):
1. **Veil**: fine far rain behind the planet, hidden by the disc, visible mainly where it crosses the glowing limb (rain against a streetlight). Quiet default.
2. **Weeping**: rain sheds off the lower limb and falls away, as if the planet is soaked and dripping into space.
3. **Falling in**: streaks fall toward the planet and bend round it (velocity field = gravity toward centre + a little curl noise).
4. **Lens drops**: a few large, soft, slowly sliding drops on the "glass" in the composite pass, each refracting and slightly magnifying the frame behind it, with a faint bright rim. Occasional trails. Strongest depth for the fewest elements.
5. **Storm wall**: a dense curtain sweeping across the frame as a moving band, with soft lightning inside the cloud layer (lightning lights rain and clouds; never a full-frame flash).
6. **Ash / embers**: warm, slow, drifting upward, in the key role. Pairs with Plan H ember.
7. **After the rain**: rain stops; low mist rises off the planet and the atmosphere softens and swells (body pass haze from fbm, lit by the limb).
8. **Surface hits** (optional, see table): tiny ripple rings on the face where drops land.

Sliders: amount, angle, wind gust (noise-driven sway), speed, length, layer mix (far / mid / near), near blur, lit-only vs always visible, drop count and size (lens), lightning rate, mist amount.

## C. Music and the lab controls

- `/lab/weather` (dev-only, blocked from the phone link and Tailscale like `/albums`).
- Pick any preset or combination (one rain + one line effect + mist at once is the realistic maximum).
- **Drive** from (a) a fake "music level" slider plus low / mid / high sliders and a beat tap, and (b) any real track, through the existing score bands and beat.
- Proposed mappings, all editable in the lab: bass → line width and slower, heavier rain; highs → finer filaments and more lit drops; energy → rain amount and flow speed; builds → line pulses speed up and rain thickens; arrivals / drops → one long wave of light runs out along every line, and rain bursts then settles; breakdowns → rain thins to veil, mist rises.
- Palette picker: the Outhere, Roundy DN (mono), Sometimes Rain++ and Sa Pa covers.
- **Save preset**: writes the slider state as JSON to `inputs/weather-presets.json` (private), named, so Brian's choices become the values the integration uses.
- Desktop and 390 px phone preview side by side, or a toggle.

## Guardrails

- No new render passes, framebuffers or draw calls. Body and composite pass only, plus plan 21's surface points for surface hits. One or two packed uniforms per effect group.
- Lightning and pulses obey the photosensitivity limit: no area over 25% of the frame changes luminance by more than 10% faster than 3 times a second.
- Reduced motion: rain and lines freeze into a still frame. Text calm (D-055/D-063), exclusions and the D-107 exposure ceiling unchanged; the composite text bound still runs last.
- GPU, paired and interleaved on Brian's M1 at 1527×851 DPR 2: report each preset alone and the heaviest realistic combination. Target ≤ +0.6 ms for a rain preset, ≤ +0.8 ms for a line preset, ≤ +1.2 ms combined. Phones get a cheaper tier (fewer layers, no refraction if needed). Report, don't hide, anything over budget.
- Nothing is wired into songs, storyboards or the public site in this plan. Lab, presets and measurements only.

## Prompt

```
Read SPEC.md, DECISIONS.md (D-105 onward, especially D-114), VISUAL-SYSTEM-SPEC.md, docs/archive/CODEX-LOOK.md,
docs/archive/CODEX-STORYBOARD.md, src/components/stage/{scene,runtime,params,signatures,eclipse,ember,look-pass}.ts,
src/lab/sky.astro and docs/codex-plans/claude-prompt-codex-22-rain-and-outflow-lab.md (this plan; its sections are the spec).
Also read docs/codex-plans/claude-prompt-codex-21-faces-and-depth.md for the shared simplex noise chunk: if it doesn't exist
yet, build it here (3D/4D simplex with analytic derivatives, fbm/ridged/billow) so plan 21 reuses it.
Build on the working tree; don't revert or reformat unrelated changes. Record decisions as the next D-1xx
entries, PROPOSED first. Commit after each part that passes `npm test` (MIX_PYTHON=/usr/local/bin/python3.11)
and `npm run check`. Wire nothing into songs, storyboards, feeds or the public site. Publish and deploy nothing.

1. Shared noise chunk (if missing) and the uniforms for rain, lines and mist, all defaulting to off,
   so the site renders byte-identically when the lab isn't used.
2. Flow lines (section A): stream-function contours, travelling pulses, disc occlusion and limb lighting,
   and the five variants as presets. Exhale combined with the existing eclipse.
3. Rain (section B): the shared per-pixel model with three depth layers and parallax, and the eight
   variants as presets (surface hits only if cheap; say why if dropped). Lens drops refract tScene.
4. /lab/weather (section C): presets, sliders, combination, fake and real-track drive, palettes,
   desktop/phone preview, Save preset → inputs/weather-presets.json.
5. Evidence: contact sheet and 10 s clips per preset on two palettes, desktop and phone; one combined
   clip (veil rain + exhale + mist) over the last 60 s of Sa Pa and of Sometimes Rain++. GPU table per
   preset and combination. Photosensitivity check on storm-wall lightning and line pulses.
   `npm test`, `npm run check`, `npm run build`, and confirm the public pages render unchanged with
   the lab off.
6. Report in CODEX-WEATHER.md: what each preset looks like (stills), GPU table, what's over budget and
   options, an empty review table (keep / tweak / kill, notes). Then STOP for Brian's review.
   Don't claim a command passed unless you ran it and saw it pass. Don't call anything better looking
   from metrics alone.
```

## After the review (later, folded into plan 21)

- Kept rain presets become **weather states** chosen by intensity and section type: veil in quiet sections and breaks, heavier layers as intensity rises, storm wall only at peaks, after-the-rain mist after a peak.
- Kept line presets become **ending moves** unlocked by depth: Exhale (with eclipse) as the default final-section reward, Rivers off the edge for tracks whose faces used veins or rivers.
- Vũ's rain motif (codex-18) uses the cheapest kept rain preset instead of the over-budget particle cohort.
- Per-track and per-card pins in the storyboard board, like faces.

## Brian's part

1. Open `/lab/weather`, play with every preset on a real track, save the ones you like as presets.
2. Mark each keep, tweak or kill in CODEX-WEATHER.md, with a note on why.
3. Pick the ending move for Vũ's closer.
