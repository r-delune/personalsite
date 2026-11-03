# Codex plan C: Luminous Bazaar signatures (the storm behind the moon)

_Written by Claude, 2026-11-02, for Brian. Source: the old Luminous Bazaar p5.js sketches in `~/Desktop/Code/rdelune/rdelune/src/sketches` (last commit Apr 2024). Run after Plan A0 (section hits) and Plan A (visual director). This plan adds **one** new gesture family to the director. It does not add a renderer._

Read first: `AGENTS.md`/`CLAUDE.md` if present, `DECISIONS.md` (D-070, D-072, D-075, D-077, D-080, D-085, D-085-BUDGET, D-DIRECTOR-001, D-INSCRIPTION-001), `src/components/stage/{scene,runtime,director,section-hits,journey,coupling,params,moods,storyboard}.ts`, `scripts/build-storyboards.mjs`. The working tree has uncommitted work from earlier sessions. Build on it; do not revert or reformat it. Record decisions as the next D-0xx entries.

---

## Part 1: What the old sketches are, and what is worth keeping

I read all 108 files. About 70% are copies or variants of the same dozen effects. Brian left `// keep` comments on his favourites, so the shortlist below follows his own notes, not mine.

### The one idea that runs through everything: the vortex fall

Nearly every scene (`cloudagainintro`, `stacyltites`, `planetopener`, `millstreet`, `visitingtimerainshower`, `topbottomgreenstorm`, `ambientSnowflakes`) uses the same particle class:

```js
this.radius = sqrt(random(pow(width/2, 2)))          // radius uniform by AREA, not by length
posX = width/2 + radius * sin(0.6*time + initialAngle) // circling a VERTICAL axis, seen side-on
posY += size                                          // bigger grains fall faster (depth cue)
// topbottomgreenstorm: half the grains draw at height - posY, so one stream falls while the other rises
```

On a flat canvas this reads as a 3D column of particles turning around an invisible vertical axis. A grain sweeps across, slows at the edge, then sweeps back "behind". That illusion is why it felt like a storm. The old version had no body to go behind, which is why it sometimes looked flat. The moon gives it one, and this is the whole opportunity.

Brian's labels for it: "keep! circle river thing", "keep - green galaxy intro", "keep - visiting time rainshow", "keep: cloud it up with dark", "this happens before the storm".

### Keepers (port in this plan or Plan C2)

| Old effect (file) | Brian's note | What it becomes on the moon |
|---|---|---|
| Vortex fall, top+bottom streams (`snowflaker.js` `topbottomgreenstorm`, `scenes.js`) | "storm", "green galaxy intro" | **Storm**: grains wrap round the moon's vertical axis, hidden while behind the disc. They pour out past the limb at the climax. |
| Thin orbit before the storm (`cloudagainintro`, `newcloudagainintro` in `after_open_ear.js`) | "circle river thing", "happens before the storm" | **River**: the same grains as one thin tilted band, gathering over the build. At the peak the band's height blows open into the storm. |
| One-direction slow fall (`visitingtimerainshower`) | "visiting time rainshow", "cloud it up with dark" | **Rain**: a storm variant that only falls, slower, smaller grains, with a slight exposure dip. |
| Radial line bursts (`newstuff.js` `darkspirals`/`spicyspirals`, 32 spokes, length per band) | "keep" ×10 in `sleeping.js` | **Corona** (Plan C2): eclipse-like rays from behind the dark limb. Low/mid/high bands set the three ray lengths. |

### Worth adapting later, behind flags (Plan C3, not now)

| Old effect | Brian's note | Moon version | Why later |
|---|---|---|---|
| Archimedean spiral, length set by bass (`spiral`, `colorspiral`) | "KEEP RED RING in sand", "jkeep" | Existing dust arms tighten into a single unwinding arm during driving sections | Competes with the storm for the same dust |
| Flow-field "sand" streaming left to right (`lansdscape-particles.js`) | "KEEP Red runacross sand" | **Crosswind**: directional wind across the whole dust field for flowing sections | The curl dust already does 70% of this |
| Random chords across a circle (`planetopener` `randomChord`) | "keep - tbars flashing, grey", "crazy stroke orbs" | Grains briefly line up along chords across the orbit on strikes | Points-only renderer: chords must be grain lines, so prototype first |
| 8-fold pulsing rects (`newstuff.js` `mandala`) | "keep, pulsating mandala", "flower in the flashing color garden" | A brief soft N-fold symmetry fold of the dust angles on a melodic peak | Easily too much; needs Brian's ear |
| Feedback zoom tunnel (`shadeballs.js` `colourvortexmain`, redrawing the canvas into itself) | "keep: wavey psych thing" ×8 in `sixties.js` | Afterimage trails in the composite (previous frame, slight zoom and rotation) | Needs one more render target, so it goes against "no new buffers". PROPOSED only |

### Skip (and why)

- Random RGB fills and `background(random(255))` flashes (`flu_flu_ka_chu`, `heartak`, most `fill(s.random…)`): they break the cover-derived palette (D-077), and full-screen flashing is a photosensitivity risk.
- Grids and discos (`derkdisco`, `derkdiscogrid`, `batcape`, `pharoahtile`, `shortbeer` converging lines): off-aesthetic. Brian's own note on one: "crazy but hard to use".
- `perlinwave`, `lfo_circle_pulse`, `looming_circle`, the ORB beat-grower: already covered by the horizon, pressure rings, orbits and beat clock.
- Anything driven by `mouseX/mouseY`: the stage is listening-led, not pointer-led.
- `cycloneplanet` tori, `image-distort`, `pixelswapper`: WebGL toys with no place in the moon scene.
- The old per-track `events` arrays are bar numbers, and most are placeholders (`[0,10,20,30…]`). Do not import them as cues. The score/hit pipeline is better.

### The structural idea worth stealing: one signature per track

The old site gave every track its own hand-written scene file. The current site gives every track the same vocabulary, tuned by score. The middle ground: **each track gets one signature gesture for its climax**, picked automatically, which Brian can override. Fifteen Luminous Bazaar tracks are in the current catalogue, so they can get their old look back:

| Current title | Old scene used | Default signature |
|---|---|---|
| Cloud Again | `cloudagainintro` "green galaxy intro" → `planetopener` | storm |
| Heartak | `millstreet` → `visitingtimerainshower` → `planetopener` | storm |
| Visiting Time | `visitingtimerainshower` throughout | rain |
| Afteropenear | `newcloudagainintro` "circle river thing" | river |
| Forever Sunday | `cloudagainintro` + circle pulses | river |
| Subtangent | `spiral` / `darkspirals` | corona (spiral once C3 exists) |
| The Eternal City | `spiral` + `cloudagainintro` | corona |
| Reclo | `spiral` + `cloudagainintro` | corona |
| More Important Things | `planetopener` "tbars flashing" | storm (chords once C3 exists) |

(Helf, Mooded, Nyewg, Porchrr, Slow Cloud and Tues used the generic `album_oldies` template, so they get no heritage override. They use the automatic choice.)

---

## Part 2: The storm, river and rain (do this now)

### Goal

At a track's climax, a storm of grains comes round from **behind** the moon and pours past the limb, then settles back into the ordinary drift. In the bars before it, the same grains circle as a thin river. It is the one thing in the track that looks like that. Ambient tracks get the gentler rain or river, never a storm.

### Constraints (carry over unchanged)

- Same passes, same buffers, no per-particle CPU work, no new draw call. Clock-pure: same position, same frame, including after a seek.
- Never on seek (the D-075 climax rule). Nothing in reduced motion (still frame). Text exclusions calm it exactly like the rest of the dust.
- Colour only from the existing cover tones / `particleTone` (D-077). No new hues; the old green is replaced by whichever cover tone is coolest.
- The storm *is* the existing 8 s climax (director channel 7 / `peakBloom`), so the D-070 caps and D-085-BUDGET already govern it. If it needs more than the full journey caps at the peak, write that as a PROPOSED decision that needs Brian's approval, with a `?storm-budget=1` toggle, like D-DIRECTOR-BUDGET-001.

### 2.1 Which grains

Use a stable sparse cohort of **mid dust** (kind 2, main pass, drawn after the body), plus near dust on mobile where mid is thin. Pick it with a seed hash, the same way the onset cohorts are picked. Start around 18% of mid dust on desktop and record the value. These grains leave their orbit only while the storm envelope is above zero, and blend back along their own path. There is no respawn or popping (the D-077 lifecycle rules).

### 2.2 "Behind the globe": the occlusion trick that already exists

The debris ring (kind 4) already hides its back half inside the disc:

```glsl
bool far = sin(a) < 0.;
coverage *= far ? smoothstep(.96, 1.04, length(local)) : 1.;
```

Use exactly that for the storm, so there is still one pass:

- Each grain has a 3D position on a column round the moon's (tilted, 0.38 rad like the surface) vertical axis: `x = R·sin θ`, `z = R·cos θ`, `y` = height in the column.
- While `z < 0` (behind): hide it wherever it overlaps the disc (`smoothstep(.96,1.04,|pos|)` in moon radii), draw it at about .45 alpha and .8 size (further away), and use the far-dust focus.
- While `z > 0` (in front): full alpha, near-dust softness for the biggest grains.
- The visible result: grains sweep out from behind the limb, cross the face in front, and disappear again behind the far side. That is the old side-on vortex with a real body to hide behind.

(Alternative, only if it looks better: route a far-dust cohort through the same path, since the far pass is already drawn before the opaque body and occluded for free. That needs the front/back halves crossfaded at `|x| = R`. Try the ring trick first; it is simpler.)

### 2.3 The motion, ported from the old maths

| Old (p5) | New (vertex shader, clock-pure) |
|---|---|
| `radius = sqrt(random(r²))` | `R = 1.06 + span·sqrt(seed.x)`, span ≈ 1.1 moon radii (uniform by area, as before) |
| `angle = 0.6·time + initialAngle` | `θ = θ0 + ω·age·(.7+.6·seed.y)/R` (inner grains turn faster), ω set by BPM: one revolution ≈ 2 bars at the core |
| `posY += size` | `y = top − fract(seed.z + age·fall·(.6+.8·size))·height`: bigger grains fall faster, wrapping with `fract` so nothing respawns visibly. At the wrap points (top/bottom of the column) alpha goes to zero over the last 8% |
| draw half at `height − posY` | half the cohort (by seed) uses `y → −y`: one stream falls from above the moon while the other rises from below, and they cross behind it |
| `size = random(2, bass/100)` | size and alpha take `uInstruments.x` (bass) and `.y` (drums) when layers exist, score bands otherwise |
| colour swaps at fixed `timeEvent1..4` | colour comes from `particleTone`, with the coolest cover tone weighted up on the front half; no time-switched colours |

All three variants share this path. Pack them into one new uniform, `uStorm` vec4:

- `x` envelope 0..1
- `y` spread 0..1: 0 = river (column height ≈ .08 radii, a thin tilted band), 1 = full storm
- `z` direction: −1 rain (falling stream only), 0 storm (both streams), +1 rising stream only (reserved)
- `w` age in seconds since the storm window began, from the playback clock

The rain variant also lowers `ω` by 40% and grain size by 25%, and dips exposure by up to 5% ("cloud it up with dark").

### 2.4 The envelope (the river becomes the storm)

Tie it to the director's climax window (`peakAt`, channel 7). The climax does not merge with section hits today: when a hit lands within 0.5 s of `peakAt`, snap the burst to the hit's strike time so the two land as one.

| phase | when | `x` | `y` (spread) |
|---|---|---|---|
| river | `peakAt − 4 bars` → `peakAt` (min 4 s, max 12 s; skip when the journey is below .5 at that point) | eases 0 → .6 | ≈ 0 (thin band, orbit visibly speeding up) |
| burst | `peakAt` (or the snapped hit) → `+0.25 s` | → 1 | 0 → 1 (fast ease-out) |
| storm | `+0.25 s` → `+5 s` | 1 | 1 |
| release | `+5 s` → `+8 s` | 1 → 0 | stays 1: grains fall out of the column and fade, never reverse |

For the river and rain signatures, skip the burst: `y` peaks at .35 (river) or holds 1 with direction −1 (rain), and `x` follows the same timing at .7 strength.

### 2.5 Signature field (the build script and storyboard)

- Additive storyboard field: `signature: "storm" | "rain" | "river" | "corona" | "none"`, optional `signatureStrength` 0..1. Legacy boards with no field use the default below. The board must stay ≤ 6 KiB.
- Automatic default from the peak section's character (D-DIRECTOR-001): driving → storm, bright → corona (until C2 exists, fall back to storm at .6), deep → rain, flowing → river, still → river at .5. Ambient-classified tracks (the same test that caps hits at .6) can never get a full storm: they are limited to river or rain.
- Heritage overrides: `inputs/signatures.json`, a slug → signature map with the Part 1 table pre-filled. Brian edits it; the build script reads it; an explicit storyboard value beats the map. Tracks with no `peakAt` get no signature at all.
- The lab cue editor gets one dropdown for the signature next to the peak marker. Saved values follow D-078 (saved beats automatic).

### 2.6 Preview and verification

- `/sky`: `?signature=storm|rain|river` solos the gesture for 12 s from the current position, the same way the existing solo gestures work (dev only).
- Capture before/after clips at the peak for Cloud Again (storm), Visiting Time (rain) and Afteropenear (river), at 1440 desktop and 375 phone, into `artifacts/visual-verification/` as with earlier plans.
- Tests: clock-purity (render state at a position equals state after seeking to it); reduced motion leaves `uStorm.x = 0`; seeking into the window starts the storm at its settled state, without a burst; the signature map and storyboard size validator.
- Performance: no new draw calls; report desktop GPU time with and without the storm at full counts (target: under +0.3 ms) and confirm quality tiers still behave (D-076).
- Report how the climax reads with and without the storm (`?signature=none`), so Brian can judge by ear.

---

## Plan C2 (short, after C1 is approved): corona rays

From `darkspirals`, which Brian marked "keep" on every scene of Sleeping. In the **body fragment pass**, in the atmosphere shell just outside the silhouette (1.0–1.7 radii), add soft radial rays strongest on the dark limb opposite the light, like an eclipse corona:

- Three ray families, one per band: low = long and sparse, mid = medium, high = short and fine. Each family's reach follows its band, and each family's ray count/phase is fixed per release seed.
- Rays rotate slowly with `uFlow`. On up hits they flare (shares the strike envelope); at a `corona` signature's peak they reach their full length for the 8 s climax.
- Covered by the body where it overlaps; capped by the text highlight ceiling; cover tones only; off in reduced motion. One `uCorona` vec4, no geometry.

## Plan C3 (exploratory, behind dev flags, Brian picks after seeing them)

Spiral unwind, crosswind, chord streaks, mandala fold, and feedback trails (PROPOSED, needs a render target). Build each as a `/sky` solo only. Promote one to a signature only after Brian has seen clips.
