# Codex plan 21: Faces and depth — a planet that changes as the song goes on

_Written by Claude, 2026-11-19, for Brian. Brian: "the storyboards still look a bit bland… nearly every song shows no progression or relation to the music. Remember it's a planet, its face can change too. Glowing is nice. It could be a canvas that changes into interesting and increasingly out-there things. Later stages in the song should reward the viewer." The look stays dark, minimal and moody. Inside that, songs should get psychedelic, and some should get properly mad._

Run **after codex-19 (living earth)**, since both touch the surface shader, and after the Vũ storyboard (codex-18) has landed. Weather from codex-19 becomes the base layer that faces sit on.

---

## What's wrong now (measured across all 121 song storyboards, 2026-11-19)

1. **Most of every song is at the bottom of the ladder.** Time-weighted rung share: rung 1 **43%**, rung 2 9%, rung 3 22%, rung 4 11%, rung 5 16%. Nearly half of all listening is the darkest, emptiest state.
2. **Inferred arcs climb late and fall straight back.** Every song without locators (120 of 121) uses inferred `rise-fall`, which climbs one rung per section *counting back from the peak*. A 13-section song reads `1111111234531`: seven sections of rung 1, a short climb, then back to 1.
3. **After the peak the song gives nothing back.** 32% of song time is after the peak, and 53% of that is at rung 1. In the last 40% of songs, 43% of the time is at rung 1 or 2. 29 songs peak before 45%, so they spend most of their length coming down.
4. **The vocabulary only changes light.** The ladder moves light, chroma, glints, camera and stream strength. Nothing changes *what the planet is*. The surface worlds (complement, amber, earth) are the only face changes, capped at 35%, and only on breaks and register shifts. A rung-5 frame is a brighter rung-1 frame.
5. **Nothing accumulates.** Each moment is computed from "how loud is it now". There's no sense of a journey, so minute 6 can look like minute 1.

## The idea: two axes, and the face as a canvas

- **Intensity** (the existing rung ladder): how loud and open it is *now*. Goes up and down with the music.
- **Depth** (new): how far into the journey we are. **Never goes down.** Depth decides which *faces* are unlocked. Intensity decides how strongly they show.

The planet's surface (160k points on desktop, 24k on phones) becomes a canvas. As depth grows, it moves through a ladder of **faces**: from today's terrain, to glowing and alive, to strange, to out there. After the peak the light can drop, but the planet stays transformed. The last image of a song is the changed planet, not the moon it started as. That's the reward for staying.

Everything stays inside the current aesthetic: dark space, one subject, colours from the cover roles (deep, body, key, air) and their companions. Faces are patterns of light, alpha and colour on the existing points. No new hues except companions at the top tiers, no new passes.

---

## The face pool

Each face is a function of the point's sphere position, the face clock, the score bands and the palette roles, returning alpha, colour role mix and emission. Every face takes `strength` (0–1), `scale`, `speed` and `glow`.

| Tier | Face | What it looks like | Music drives |
|---|---|---|---|
| 0 | **Terrain** | Today's contour moon plus codex-19 weather | — |
| 1 | **Veins** | Thin glowing fissures along ridge iso-lines of `terrainFbm`, in the key role, catching bloom | Low band pulses the glow; arrivals extend the network |
| 1 | **Night lights** | Sparse warm clusters on the night side, like cities or constellations, following low terrain. Densify with depth | Drum onsets twinkle individual clusters |
| 1 | **Bands** | Gas-giant zonal bands, latitude plus warped fbm, slowly shearing (reuse codex-19's flowCloud field) | Mid band sets shear speed; tempo sets band count |
| 2 | **Contours** | Topographic iso-lines that scroll through the height field. A second offset field gives moiré interference | Line phase steps on beats; density rises with intensity |
| 2 | **Cells** | Spherical Voronoi (3D cell noise on position) with glowing edges, cells breathing | Low band breathes; at arrivals cells split (density ×2, eased) |
| 2 | **Ripples** | Interference rings from 2–3 sources on the sphere, like a ripple tank | Section hits launch a new source |
| 3 | **Vortex** | One slow logarithmic spiral eye at the lit centre, bands wound into it. Hypnotic | Bars advance the spiral; peak tightens it |
| 3 | **Iridescence** | Domain-warped fbm with a thin-film colour sweep along an OKLab path through the roles and companions, shifting with view angle. Oil slick | High band sweeps the hue path |
| 3 | **X-ray** | The planet goes translucent: front shows edges only, back-hemisphere points show faintly through, a core glow appears inside | Breakdowns invite it; low band beats the core |
| 3 | **Bloom** (PROPOSED, behind a flag) | Surface points lift slightly along their normals in smooth petals and settle | Continuity-critical: only through continuous displacement fields, probe must show zero teleports |

**Modifiers** stack on any face from tier 2 up:

- **Mandala**: fold the face's domain into N-fold symmetry around the view axis (N = 3, 5, 6, 8, 12). Turns any face into a kaleidoscope. Rotation beat-locked and slow.
- **Hue drift**: let the palette walk toward its companions (surface-colour `companions()`), tier 3 or Mad only.
- **Pulse**: beat-scaled emission, phase only (see safety).
- **Glow**: extra emissive gain into bloom.

Also mine the Luminous Bazaar p5.js sketches (Brian's GitHub; ask if the repo isn't found) and propose up to two more faces or modifiers from them, especially the particle storm behind the globe at peaks.

---

## Organic noise: the material every face is made of

Today the shaders use two cheap stand-ins: `terrainNoise` is hashed value noise (blocky, grid-aligned at low octaves) and `curlField` is four summed cosines (smooth but periodic, so motion repeats and reads as wobble). Faces built on those will look mechanical. Replace them with proper gradient noise and use it everywhere:

1. **One shared noise chunk** used by the body pass and the points pass: 3D and 4D simplex (Perlin's gradient noise family), with analytic derivatives (psrdnoise-style, or Gustavson/McEwan). Variants built on it: `fbm`, `ridged` (1 − |n|, for veins and ridges), `billow` (|n|, for clouds and cells), `turbulence`.
2. **Terrain on gradient noise.** Move `terrainFbm` to simplex fbm so the base planet loses its grid artefacts. Same seed, same scale, before/after stills.
3. **True curl noise for motion.** Rebuild `curlField` as the curl of a simplex potential (Bridson-style, from the derivatives, so it stays divergence-free). Dust and weather flow in organic eddies that never repeat, like a Perlin flow-field sketch. This moves particles, so it goes through the Plan E continuity probe (zero teleports) and the old field stays behind `?curl=0`.
4. **Domain warping is the backbone of every face.** Each face samples its pattern at `p + warp · fbm(p + warp · fbm(p))` (Inigo Quilez's warp). Contours meander, cells become living tissue, bands curl at their edges, the vortex arm wobbles. `warp` is the organic dial: low at tier 1, rising with depth, high at Mad.
5. **Evolve, don't scroll.** Use 4D noise with the face clock as the fourth dimension, so patterns change shape in place instead of sliding across the planet.
6. **Noise transitions.** Face A → B no longer crossfades uniformly. A slow fbm threshold mask sweeps across the planet, so the new face spreads like ink, frost or lichen from where the noise is lowest. The moving front glows faintly in the key role (a burn edge). Its speed follows the build lead, so the planet visibly turns over during a build and completes on the arrival.
7. **Music shapes the noise, not just its brightness:**
   - intensity → persistence (rougher, more detailed surface when it's loud)
   - high band → extra octave detail and lacunarity (bright music, fine filigree)
   - low band → warp amount (bass bends the patterns)
   - energy → noise-clock speed, with the weather clock's smoothing (calm passages slow the planet's evolution)
   - beats → a small nudge to the warp offset, never brightness
8. **Organic timing.** Glow breathing, night-light flicker and pulse use 1D noise envelopes rather than sines, and beat-locked events get a few milliseconds of noise jitter in their spatial origin, so nothing ticks like a metronome.
9. **Every track grows its own planet.** All noise domains are offset by the track seed (`uSeedPhase`), so each song's veins, cell layout and coastline are its own, and the same song always looks the same on replay.
10. **Performance.** Per point and per frame: at most one 4D simplex fbm of 3 octaves plus one warp at desktop tier, 2 octaves and no second warp on phones. If that busts the budget, precompute the static octaves once per point into one new static attribute (`aNoise`, built at geometry creation, never per frame). That's an exception to "no new buffers", so it's PROPOSED with a paired GPU measurement.

---

## Depth

Computed at runtime from what every storyboard already carries (`journey` 1 Hz energy, sections, `peakAt`), so nothing new is stored:

```
depth(t) = shape( 0.55 · t/duration + 0.45 · cumEnergy(t)/cumEnergy(end) )
```

- Non-decreasing, 0 at the start, 1 at the end.
- At PEAK, depth jumps to at least 0.7 (eased over the build lead if there is one).
- Seeks recompute it from the clock, never from history.

Tier unlock thresholds come from the track's **visual intensity** (below):

| Intensity | Tier 1 from | Tier 2 from | Tier 3 from | Modifiers | Companion hues |
|---|---|---|---|---|---|
| Calm | 0.35 | 0.70 | never | none | no |
| Default | 0.20 | 0.45 | PEAK section and after, ≤ 25% of the song | 1 | tier 3 only |
| Out there | 0.10 | 0.30 | 0.55 | up to 2 | tier 3 |
| Mad | 0 | 0.15 | 0.35 | up to 3, stacked | throughout |

**After the peak:** light follows the ladder down, but the face stays in its tier, falling back by at most one. The final section keeps the deepest face reached at reduced strength, so the song ends on the transformed planet. A BREAK may dim the face or switch to X-ray but never resets depth.

---

## The face director (songs with nothing filled in)

Uses only data every storyboard already has: sections and their `character`, `energy`, `act`; `markers` (arrival, drop, shift, peak, plus `entry` / `build` with `lead` / `breakdown` moments); `hits`; `bpm` and beat start; `peakAt`; 4 Hz score bands; the cover palette and companions. Instrument layers, where analysed, refine it but are never required.

1. **Route.** Per track, pick one face per unlocked tier, deterministically from the track seed, weighted by character:
   - driving → Cells, Contours, Vortex
   - flowing → Bands, Ripples, Iridescence
   - still / deep → Veins, Night lights, X-ray
   - bright → Iridescence, Mandala
2. **When faces change.** Only at majors (or detected section starts), crossfading over 4–8 s, or across a detected build's whole `lead` so the build *charges* the change: contrast and glow swell, then the new face lands on the arrival. Minors and `shift` markers change modifier parameters and role emphasis only. At most one face change per 20 s (Mad: 10 s).
3. **Callback, but more.** When a section's character repeats an earlier section (second chorus, return of a theme), reuse that section's face, one tier up or with a modifier added. Repetition in the music reads as progression on screen.
4. **Music mapping**, all continuous and smoothed:
   - low band → vein/cell/core breathing and emission
   - mid band → band shear, ripple speed
   - high band → iridescent sweep, night-light twinkle, glints
   - beats/bars → pattern phase (contour scroll, mandala rotation, spiral advance), never raw brightness
   - `build` lead → pattern contrast and glow ramp
   - `breakdown` → face thins or goes X-ray
   - section hits → ripple sources, cell splits, vein growth
5. **Reviewed and authored data win.** Precedence stays reviewed /cues > local authoring (shot cards) > feed structure > inferred. A shot card or authored section can pin a face, tier and modifiers, or set `face: none`.

Compact storyboard field (additive, storyboards ≤ 6 KiB): `faces: [[at, faceId, tier, modBits, strength×100]]` (≤ 12 entries) and `wild: 0–3`. Old storyboards without them get the director's choice at runtime, so nothing breaks.

---

## Fix the inferred ladder at the same time

The faces won't land if half the song is still at rung 1. For **inferred** arcs only (locator and reviewed arcs keep their rules):

1. Spread the climb across all pre-peak sections (slow-build style) instead of +1 per section counting back from the peak.
2. Blend position with energy: rung = 60% arc position + 40% the section's energy rank within the song.
3. Rising floor: after a third of the song, non-BREAK sections are at least rung 2.
4. After the peak, step down to rung 3 then 2, never 1 except BREAKs and the final section.
5. Early peak (before 45%): find the strongest section in the second half and give it rung 4 and an afterglow (face tier 3 at reduced strength), so the song has a second wind.

**Targets** across all 121 song storyboards, reported before and after: rung-1 share of all time 43% → ≤ 20%; rung 1 after the peak 53% → ≤ 15%; rung ≤ 2 in the last 40% of songs 43% → ≤ 25%. Ambient tracks keep codex-14's quiet-light ceiling at rungs 1–3.

---

## Brian's controls

1. **Worksheet: one new select, "Visual intensity"**: Auto · Calm · Default · Out there · Mad (`visualIntensity`, private). Auto resolves to:
   - no driving section, small energy range → Calm
   - most tracks → Default
   - big energy range and a driving final third → Out there
   - Mad: the strongest evidence only (top-decile energy range, strong peak hit, driving), seeded, **at most 1 in 8 tracks**, and shown as "Auto (Mad)" so Brian can veto it
2. **Album default** in `album-vu.json` (`visualIntensity`), overridden per track. Proposed for Vũ: Default, with Sa Pa at Out there.
3. **Storyboard board** (`/lab/storyboard`): each card shows its face and tier glyph; Brian can pin a face, tier and modifiers, or ban a face for the track. Pins save like other card edits; looks-right cards are never touched by regeneration.
4. **Album rules** added to the codex-18 checks: adjacent tracks don't open on the same face; each track's tier-3 face is unique within the album where possible; the album's biggest track (Sa Pa) is the only one allowed Mad unless overridden.
5. Later, not in this plan: Claude reads `visualNotes` and proposes face pins per card.

---

## Guardrails

- **Photosensitivity** (WCAG 2.3.1 spirit, Mad included): no area over 25% of the disc changes luminance by more than 10% faster than 3 times a second. Beat-locked effects move pattern phase, not brightness. Measure on rendered frames at the peaks of the three Mad candidates.
- **Reduced motion:** faces are still images, changing only at section boundaries with a 1 s fade. No rotation, scroll or breathing.
- **Text calm** (D-055/D-063), exclusions and the D-107 exposure ceiling unchanged. Faces never brighten text areas.
- **Colour:** roles and companions only. Blend in OKLab. Background stays in `deep` and ≥ 3:1 darker than the face.
- **Continuity:** faces change alpha, colour, size and emission only. Bloom is the only face that moves points, behind a flag, and must pass the Plan E probe with zero teleports.
- **Performance:** no new passes, framebuffers, draw calls or per-frame allocations. At most two faces (A and B in crossfade) plus modifiers evaluated per point. New uniforms: `uFace` (a, b, mix, strength), `uFaceMod` (fold, warp, hue, glow), `uFaceClock` (a never-stopping clock like codex-19's weather clock). ≤ +1.0 ms GPU on the M1 at desktop tier (paired, interleaved); phones get low-frequency variants and lose X-ray and Bloom at low quality.

---

## Prompt

```
Read SPEC.md, DECISIONS.md (D-105 onward), VISUAL-SYSTEM-SPEC.md, docs/archive/CODEX-ARCS.md, docs/archive/CODEX-LOOK.md,
docs/archive/CODEX-STORYBOARD.md, the codex-19 report if present, src/components/stage/{scene,runtime,arc-ladder,
storyboard,signatures,section-look,surface-colour,params,look-pass,director,layers}.ts,
scripts/{build-storyboards,arc-ladder,surface-worlds,look-sheet,storyboard-draft}.mjs, src/lab/{sky,
storyboard,worksheet}.astro and docs/codex-plans/claude-prompt-codex-21-faces-and-depth.md (this plan; its tables are the
spec). Build on the working tree; don't revert or reformat unrelated changes. Record decisions as the next
D-1xx entries, PROPOSED first. Additive only. Everything private stays private; publish and deploy nothing.
Commit after each phase that passes `npm test` (MIX_PYTHON=/usr/local/bin/python3.11) and `npm run check`.

PHASE 1 — Organic noise and the face gallery (then STOP for Brian's review)
0. The "Organic noise" section: shared simplex chunk (3D/4D, analytic derivatives, fbm/ridged/billow/
   turbulence), terrain on simplex, curl of simplex behind ?curl=0 with the continuity probe, domain warp,
   4D evolution, noise-mask transitions with a glowing front, music → noise parameters, noise envelopes,
   seed offsets. Stills of the base planet before/after and 20 s clips of the new curl flow. GPU per
   change; aNoise attribute only if needed, and say so.
1. Implement the face pool and modifiers from the plan in the surface shader, selected by uFace/uFaceMod/
   uFaceClock, within the guardrails (no new passes, ≤ 2 faces + modifiers per point).
2. Dev-only /lab/faces (blocked from the phone link and Tailscale like /albums): pick face A/B, mix,
   strength, scale, speed, glow, modifiers, intensity, depth scrubber, and a track to drive the bands.
   ?face= and ?depth= on /sky for quick A/B.
3. Contact sheet + 8 s clips per face and modifier, on three palettes (Outhere, Roundy DN mono, Sometimes
   Rain++), desktop and 390 px phone, at strength .4 and 1: artifacts/faces/. Include GPU per face.
4. Propose up to two faces from the Luminous Bazaar sketches (ask Brian for the repo if not found).
5. Write docs/archive/CODEX-FACES.md with the sheets and an empty review table (keep / tweak / kill, notes). STOP.

PHASE 2 — Depth, director, ladder fix (after Brian's review; drop killed faces)
6. depth(t) from journey, sections and peakAt, as specified; seek-safe; tier thresholds by intensity.
7. Face director per the plan: route by seed and character, changes at majors or across build leads,
   callbacks one tier up, music mapping, post-peak hold, final section keeps the deepest face.
8. Inferred-ladder changes 1–5. Report the three rung metrics before/after over all song storyboards,
   plus the codex-14 ambient ceiling check.
9. Storyboard fields faces/wild (additive, ≤ 6 KiB, old storyboards validate), precedence unchanged.

PHASE 3 — Controls
10. Worksheet "Visual intensity" select with Auto resolution and "Auto (Mad)" display; the Mad cap.
11. album-vu.json visualIntensity default; board face/tier glyphs, pin and ban; album face rules
    in the generator, warnings in amber; looks-right cards byte-identical after regeneration.

PHASE 4 — Evidence
12. For Outhere, Kohnut Charm, Sometimes Rain++, Roundy DN, Sa Pa and one ambient track: stills at 10, 25,
    50, 75, 90 and 98% plus 20 s clips around the peak and the last minute, intensity Default and Out
    there, plus one Mad candidate. Photosensitivity measurement at Mad peaks. GPU before/after.
    Continuity probe zero teleports. `npm test`, `npm run check`, `npm run build`.
13. Report in docs/archive/CODEX-FACES.md. Don't claim a command passed unless you ran it and saw it pass. Don't call
    anything better looking from metrics alone; the clips are for Brian's eye.
```

## Acceptance

- Every song with three or more sections visibly changes face at least twice, and its last minute looks different from its first.
- No visible grid artefacts or repeating motion in terrain, weather or dust; face changes spread through noise masks rather than uniform fades; the curl change passes the continuity probe.
- Rung metrics meet the targets; ambient ceiling holds.
- Faces stay dark, cover-coloured and on-aesthetic at Default; Out there and Mad are clearly wilder without breaking the photosensitivity limit.
- Reduced motion, text calm, continuity, seeks and quality tiers unchanged; GPU within budget.
- Authored, reviewed and looks-right material untouched.

## Brian's part

1. Phase 1 review: watch /lab/faces, mark each face keep, tweak or kill. This is where the taste gets set.
2. After Phase 2, play three songs through to the end and say whether the ending feels earned.
3. Set Visual intensity on the tracks you care about; leave the rest on Auto.
