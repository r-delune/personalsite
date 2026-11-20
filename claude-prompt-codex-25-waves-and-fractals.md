# Codex plan 25: Waves and fractals — song progressions built on the outflow lines

_Written by Claude, 2026-11-20, for Brian. After the weather lab: "I like the wave things outside the circle. Let's plan song progressions based on these that slowly evolve. Consider events matched to Mandelbrot that comes in in time, and other things for sections in this song" (Outhere)._

Builds on plan 22 (`CODEX-WEATHER.md`, the contour outflow presets), plan 21 (depth axis, simplex noise chunk) and plan 24 (Outhere `?opener=1`, D-123). Brian's review: **keep the outflow lines** (exhale, wake, prism, interference) as the basis of song progressions. Rain presets stay lab-only for now.

---

## 0. Make the lab a workbench you can actually use, and save looks to songs

Today `/lab/weather` stacks the Sky panel and the weather panel on top of each other, has the same presets twice (buttons and selects), two separate track pickers (Sky transport for public tracks, "Local track" for private ones), an unlabelled slider list, and "Save preset" writes to `inputs/weather-presets.json`, which nothing else reads. There's no way to say "this look, for this part of this song".

Rebuild it as **one panel, four steps**, top to bottom:

**1 · Song.** One picker for every tune (public and local, from the studio library, searchable, Vũ tracks first). Below it the transport and a **section strip**: the song's sections (locators or inferred) as labelled segments, the current one highlighted, click to jump there (starts 4 s before the section). Each segment shows a small badge of the look saved on it, if any.

**2 · Look.** One row of buttons per layer, no duplicate selects: **Lines** (off, exhale, wake, rivers, prism, interference; later W0–W5 and fractal from Parts 2–3), **Rain** (off plus the eight presets), **Mist** (off/on). Under each layer a collapsed **Fine tune** group with plain-English labels and a one-line tooltip per slider (e.g. "Density: how many lines"). Drive defaults to the real song; the fake sliders move to a collapsed **Test without music** group. Palette defaults to the song's own; other palettes go in the same test group.

**3 · Save.** Three buttons:
- **Use on this section**: writes the look to the song's shot card for the current section.
- **Use from here to the end**: writes it to this section and every later one that has no look yet.
- **Save as a look**: a named look in the library (`inputs/weather-presets.json`), reusable from a **Looks** dropdown on any song.
Saved per-section looks go into the track's authoring file (`.local-tracks/authoring/<slug>.json`), as an additive `weather` field on the card: `{look: "<name>" | null, lines, rain, mist, overrides}`. Saving marks the card draft (never touches looks-right cards without asking: "This section is marked looks right. Replace?") and marks the storyboard stale. **Clear** removes a section's look. Atomic writes, keep last-good, same as the board.

**4 · Watch.** **Play song with saved looks** plays from the start (or from the selected section) with every saved look applied in time, panels hidden (H brings them back), crossfading between sections' looks over 4 s or across a build. **Rebuild storyboard** runs the existing rebuild for this song. A **Open in /unreleased** link plays it in the normal player with the same looks.

Also:
- A **How to use** link at the top opening a short guide (and `docs/weather-lab.md` with the same text): pick a song, jump to a section, choose lines/rain/mist, fine-tune, Use on this section, repeat, Play song with saved looks.
- `/lab/storyboard` cards and the worksheet row show the weather badge, and the board's card editor gets the same Lines/Rain/Mist pickers.
- Saved looks render **only in dev** (lab, `/unreleased`, the board), behind a `weather` storyboard field that the public build ignores until Brian approves a song and the cost fix (Part 1) is in. Report which songs have saved looks.
- Phone layout: the panel becomes a bottom sheet with the four steps as tabs.
- Tests: save/clear/replace per section, from-here-to-end, looks-right protection, round trip through rebuild, public build strips the field.

## 1. Then make the waves affordable

Measured in the lab on the M1 at DPR 2: line presets +5 to +7 ms, combinations up to +15 ms, against a +0.8 ms target. The cause is per-pixel simplex noise over the whole screen. Contour lines are only as detailed as the *field* they're drawn from, and that field is smooth, so:

**Low-res field, full-res lines.** Compute the scalar field ψ (noise, plus the fractal potential in Part 3) at ¼ resolution into one small RG16F target, only inside the annulus bounding box around the planet. Then in the existing body pass, sample ψ bilinearly and extract the iso-lines at full resolution with `fwidth`-based anti-aliasing. Lines stay pin-sharp. The field is ~1/16 of the pixels and evolves slowly, so it may update every other frame with interpolation.

- This is **one new pass and one small framebuffer**. That breaks the standing "no new passes" rule, so it's PROPOSED with measurements. It replaces per-pixel noise in the body pass, so the net cost should drop by an order of magnitude.
- Target: any single wave stage ≤ +0.8 ms, the heaviest stage including fractals ≤ +1.2 ms, paired and interleaved on the M1 at 1527×851 DPR 2. Phones: ⅙ resolution, fewer octaves, no prism split.
- Re-run the plan 22 luminance screen on the new path.
- If this can't reach the target, stop and report before Parts 2–5.

## 2. The wave ladder (the outside of the planet as a canvas)

Six stages of the wave field, unlocked by **depth** (plan 21's non-decreasing journey axis, from `journey`, sections and `peakAt`). **Intensity** (the rung) sets how bright and dense the current stage is. A stage, once reached, never goes back, so the end of the song holds the most evolved state.

| Stage | Name | What you see | Music |
|---|---|---|---|
| W0 | Ring | 2–4 thin lines hugging the limb, breathing | Low band swells their spacing |
| W1 | Ripple | Lines peel off the limb and travel outward, slowly, fading with distance | Bars launch lines; density follows intensity |
| W2 | Drift | Domain-warped noise bends the lines; they begin to flow, not just expand | Mid band sets warp speed |
| W3 | Current | Exhale or wake flow with light pulses running outward along lines; optional prism split (deep/key/air fringes) | Highs add filaments and split width; builds speed the pulses |
| W4 | Petals | The field blends into **Julia-set equipotentials** around the planet: near the limb the lines grow lobes and scallops; far away they stay smooth | See Part 3 |
| W5 | Fractal | Julia morphing plus faint **external rays** (field lines radiating out through the lobes) and the Mandelbrot moment on the face | Peak only |

Default unlocks (plan 21 intensity setting): Calm reaches W2, Default W4 (W5 only at a full peak), Out there and Mad reach W5. Transitions between stages blend the fields over 4–8 s or across a detected build, never a cut.

## 3. The fractal layer: why the waves can turn into a Mandelbrot

Escape-time fractals already *are* contour lines. Far from a Julia set, the level sets of its potential (Green's function, from the smoothed escape count `log|z|`) are smooth circles. Closer in, they wrap the set's shape. So the wave lines and the fractal are one family of lines:

- **ψ = mix(noise field, Julia potential, f)**, with `f` rising through W4 and W5. The waves that started as organic noise gradually reveal a fractal structure hugging the planet, with the planet sitting where the set is.
- **Morphing in time.** The Julia parameter `c` travels slowly along the edge of the Mandelbrot set (main cardioid `c = e^{iθ}/2 − e^{2iθ}/4`, small detours into bulbs). θ advances with depth, so the shape keeps evolving through the song and never repeats. A `shift` marker or register change steps `c` to a new region, so the character of the petals changes with the music.
- **External rays.** The angle of the escaped orbit gives rays that cross the equipotentials at right angles: faint radial threads through the lobes at W5, like the outflow becoming a web.
- **The Mandelbrot moment** (a section event, W5 or authored): the planet's face becomes a window into a smooth-coloured **Mandelbrot zoom**, centred on the *same* `c` the outside Julia field is using. This is real mathematics, not a trick: near a point `c`, the Mandelbrot set looks like the Julia set of `c`. So the zoom into the face and the shape around the planet rhyme. The zoom is bar-locked: ×2 every 2 bars, eased, up to about ×10⁴ (float32 holds to around there), and it closes back into the terrain over 4 bars. Escape bands use the cover roles in OKLab, and the band colours cycle by phase on beats, never by brightness. Iterations: 64–128, at the low field resolution where possible.
- **Calm by default.** Band contrast is low, edges are thin and the background stays in `deep`. Psychedelic comes from motion and shape, not flashing. The photosensitivity limit holds: no area over 25% changes luminance by more than 10% faster than 3 times a second.

## 4. Events (one-shots matched to the music)

| Music | Wave event |
|---|---|
| Section arrival | One bright wavefront leaves the limb and travels out across all lines (the lab's arrival wave), ≥ 3 s apart |
| Build (`lead`) | Inhale: lines contract toward the planet and tighten, pulses speed up; release on the arrival |
| Breakdown / BREAK | Lines slow and thin, flow stalls, prism closes; `c` drifts toward the set's centre (petals soften) |
| Shift marker / register change | `c` steps to a new region of the boundary: the fractal's character changes |
| Minor | Rotate which cover tone leads the lines (key ↔ air) |
| Beats / bars | Band and pulse phase advance; W1 launches lines on bars |
| PEAK | The Mandelbrot moment opens on the face (if W5 is unlocked or authored) |
| Final section | Exhale: the planet dims to silhouette, `c` returns to 0, lines relax into smooth circles and drift outward and fade. The song breathes out to how it began, but further away |

## 5. Outhere: a worked storyboard (behind `?outhere=waves`, A/B against `?opener=1`)

104 s, 120 bpm (a bar is 2 s), seven authored sections. Source cards stay byte-identical. This is a runtime alternative like D-123.

| Section | Time | Waves | Face and light | Fractal |
|---|---|---|---|---|
| Out there | 0–8 | W0: near-eclipse silhouette, a few lines breathing at the limb from the first second | Dark disc, glowing limb | — |
| growing | 8–16 | W1: one new line per bar peels off and drifts out; arrival wave at 8 s | Light rises, terminator sweeps on | — |
| whistles | 16–40 | W2 → W3: lines start to bend and flow; whistles (high band) split them into prism fringes; at ~28 s a slow inhale/exhale | Fine glints follow the whistles | At 28 s `c` leaves 0: first scallops appear at the limb |
| sun beauty | 40–64 | W3 → W4: warm exhale flow behind the lit planet; petals grow as `c` travels the cardioid | Full warm light (authored palette), camera eases in | Julia petals, external rays faint |
| bass | 64–80 | W5: on the bass arrival the wavefront goes out and the petals snap to the `c` of the zoom | **Mandelbrot moment**: the face opens into a zoom, ×2 every 2 bars | Bass advances band phase |
| voicebutsame | 80–96 | W5 held, interference: the noise family and the Julia family cross and shimmer | Zoom slows and closes back into terrain with a fractal trace on it | `c` steps once (the "same voice", different shape) |
| volumnedown | 96–104 | Exhale: lines relax to circles and drift away | Planet dims to silhouette | `c` returns to 0 |

Album role: this treats Outhere as the hook, which needs Brian's approval of the plan 24 role change (overture → opener, soft peak at bass). Until then it stays behind the flag.

## 6. Every other song (the default)

With no notes, a song gets the ladder from Part 2 driven by depth, the events from Part 4 from its markers and hits, and a seeded `c` path (each track has its own region of the Mandelbrot boundary, so its own fractal). The Mandelbrot moment needs W5, so on Default it happens only on tracks with a full peak. Shot cards and plan 21 pins can set a stage, freeze `c`, or switch the fractal off per section. Storyboard additions are additive and compact (`waves: [[at, stage, cRegion]]`, ≤ 10 entries), and storyboards stay ≤ 6 KiB.

## Prompt

```
Read claude-prompt-codex-25-waves-and-fractals.md (this plan is the spec), CODEX-WEATHER.md,
CODEX-FACES.md, CODEX-FIRST-IMPRESSION.md, DECISIONS.md (D-114 onward), claude-prompt-codex-21-faces-and-depth.md,
src/components/stage/{scene,runtime,params,arc-ladder,storyboard,signatures,eclipse}.ts, the weather lab code
and src/lab/weather*, .local-tracks/authoring/outhere-dn2-relinked.json and album-vu.json. Build on the working
tree; don't revert or reformat unrelated changes. Record decisions as the next D-1xx entries, PROPOSED first.
Commit after each part that passes `npm test` (MIX_PYTHON=/usr/local/bin/python3.11) and `npm run check`.
Publish and deploy nothing. Source cards and looks-right cards stay byte-identical.

0. Part 0 first: the four-step workbench, per-section save to shot cards, Play song with saved looks,
   How to use guide, badges on the board and worksheet, dev-only rendering. Commit it on its own.
1. Part 1: low-res field target + full-res iso-line extraction for the outflow lines. Measure every plan 22
   line preset before/after (paired, interleaved, M1 DPR 2) and re-run the luminance screen. If the targets
   aren't met, STOP and report options.
2. Part 2: the wave ladder W0–W5 driven by depth and intensity, with stage blends. Add stages to /lab/weather
   with a depth scrubber.
3. Part 3: Julia potential blended into ψ, c travelling the cardioid edge, external rays, and the Mandelbrot
   moment on the face (bar-locked zoom, OKLab bands, phase cycling). Lab controls for c, zoom and blend.
4. Part 4: the event table, from existing markers, hits, builds, beats and peak.
5. Part 5: Outhere behind ?outhere=waves. Part 6: the default for unannotated songs, wired behind
   ?waves=1 for every track (not on by default until Brian approves).
6. Evidence: Outhere 0–104 s full clip (desktop and phone, with audio, 30 fps or better), A/B against
   ?opener=1 and the current version; stills every 8 s; 30 s clips of three other tracks (one ambient, one
   driving, one with an early peak) with ?waves=1; GPU per stage; luminance screen at the Mandelbrot moment
   and the heaviest stage. `npm test`, `npm run check`, `npm run build`.
7. Report in CODEX-WAVES.md with an empty review table (per stage and per Outhere section: keep / tweak /
   kill), then STOP. Don't claim a command passed unless you ran it and saw it pass. Don't call anything
   better looking from metrics alone.
```

## Brian's part

0. Once Part 0 lands: in `/lab/weather`, pick a song, click a section, choose Lines/Rain/Mist, **Use on this section**, then **Play song with saved looks**.
1. Play Outhere three ways: current, `?opener=1`, `?outhere=waves`. Pick, and note what to change per section.
2. Scrub `/lab/weather` through W0–W5 and the Mandelbrot moment; mark keep / tweak / kill.
3. Decide Outhere's album role (hook with a soft peak at bass, or keep as overture).
