# Codex plan B: Inscriptions (words that condense out of the dust)

Read first: `DECISIONS.md` (D-055, D-063, D-071, D-077, D-080), `src/components/stage/{scene,runtime,storyboard}.ts`, and the story caption code in `runtime.ts` (`updateCaption`). If Plan A has landed, also read `src/components/stage/director.ts`. Plan B can be built in parallel: it only needs the small `InscriptionCue` interface below. Build on the uncommitted working tree; do not revert it.

## The idea

At chosen moments, a cohort of existing dust grains leaves its orbit, drifts together and **forms a word or short line** in the empty sky beside the moon. It holds briefly, then dissolves back into the dust, carried off by the current wind. It should feel like the song is quietly writing itself into the scene: rare, legible, and never a UI label.

## What gets written (content rules)

1. **Track title**, once per track per session, about 2 s after playback first starts. Not on seek, not on resume, not on shuffle-back. This replaces the visual part of today's 4 s DOM caption for that moment. The caption's text stays available to screen readers through the player's existing live region.
2. **Mix chapters:** `artist – title` on each *confirmed* chapter start (D-082/D-083 rules). Never on suggested chapters.
3. **Optional authored line** at the peak: a new optional storyboard field `inscription` (≤ 24 chars), which Roam Studio can supply later. When it is absent, nothing is written at the peak.
4. **Length limits:** at most 2 lines and 28 characters per line. Anything longer falls back to the existing DOM caption.
5. Nothing is ever written behind text or UI. The word has to fit in a free region, or it isn't drawn.

## Interface (shared with Plan A)

```ts
export interface InscriptionCue { at: number; text: string; hold: number; kind: 'title'|'chapter'|'line' }
export function inscriptionCues(story: Storyboard, item: MediaItem): InscriptionCue[]; // pure, deterministic
```

- If the director (Plan A) exists, it treats an inscription as a gesture: it ducks other heroes to 35% for the word's assembly time and never stacks a glint shower on top of it.
- If it doesn't exist yet, `runtime.ts` schedules the cues directly.

## Mechanism (no new pass, no new particle buffer)

1. **Glyph targets.** When an item loads, render the text in Geist Variable to an `OffscreenCanvas`, during idle time. Use a size scaled to the available region, letter-spacing about +2%, single weight.
2. **Sampling.** Threshold the alpha mask, then sample **N target points** with a blue-noise or Poisson subsample: N = 6,144 on desktop, 3,072 on phones, 2,048 at quality ≤ 0.5. Keep the points denser on letter edges so strokes read crisply. Store them as a small `DataTexture` (e.g. 128×48, RGBA16F: xy target in the scene's coordinate space, z = stagger 0–1, w = stroke edge weight). Upload it once per cue. Never allocate per frame.
3. **Cohort.** Choose the grains from the existing dust buffer by a stable seed rule: the near-depth layer, `fract(aSeed.x × k) < N/total`. Each cohort grain reads its target texel by index. This needs a per-vertex cohort index: derive it from `gl_VertexID` where WebGL2 is available, otherwise add a one-time static attribute when buffers are created. That attribute is allowed, as it is not per frame.
4. **Motion.** In the dust vertex shader, `pos = mix(orbitPos, target + breathe, form)` with:
   - `form`: a per-grain staggered envelope. Assembly over 1.6–2.4 s, ordered left to right with jitter so the word "writes" itself, then hold, then dissolve over 2.5 s.
   - **Travel path:** add a curl offset during flight, scaled by `form × (1 - form)`, so grains swirl in rather than sliding along straight lines.
   - **Breathe:** a ±0.6 px sub-pixel shimmer while holding, so the letters feel alive.
   - **Dissolve:** grains leave along the current wind (Plan A `texture.wind`, or the existing dust curl), not back along their arrival path.
   - **Brightness:** formed grains use the cover-derived accent at about 0.9× today's caption contrast, under the D-063 highlight ceiling, with no bloom spike.
5. **Placement.** Use the existing exclusion rectangles (D-048) plus the moon's screen disc to find the largest free rectangle on the side opposite the moon's lit limb. Centre the word there. If no region fits the word at its minimum legible size (cap height ≥ 18 CSS px desktop, ≥ 14 px phone), skip it and fall back to the DOM caption.
6. **Rules.** Only in listening surfaces (home listening, storyboard and fullscreen), the same places where the storyboard runs. Browse pages never get inscriptions.

## Accessibility and fallbacks

- **Reduced motion:** no inscription. Use the existing DOM caption.
- Inscriptions are `aria-hidden`. The player's live region remains the accessible source of truth.
- **Pausing** mid-assembly freezes the form; resuming continues it. A seek or item change cancels and dissolves it quickly (0.6 s). A word never reappears on seek.
- When the quality governor drops to tier ≤ 0.25, use the DOM caption instead.

## Performance

- ≤ 0.3 ms added GPU on Brian's M1 setup (1527×851, DPR 2, measured in the /sky GPU readout).
- Zero cost when no inscription is active: gate with a uniform; inactive grains take the existing code path.
- Text rasterisation and sampling run off the critical path (in `requestIdleCallback` or a worker) and finish before the cue time. Precompute the next cue while the current one holds.

## Tools

In `/sky`: an "Inscribe" text box and button to test any phrase at the current pose, plus toggles for cohort size, assembly time and placement debug (draw the free rectangle). Capture contact clips for a short title, a long two-line title, a mix chapter and a phone viewport into `artifacts/inscriptions/`.

## Later (design for it, don't build it)

- **Places on the globe** (Brian's photo/travel idea): the same mechanism can write a place name next to a pin on the moon surface, from photo-pipeline lat/long. Keep `InscriptionCue` extensible with an optional `anchor` field (screen point or sphere lat/long). Pins and anchoring belong to a later plan.
- Per-release authored lines from Roam Studio (the `inscription` field above).

## Acceptance

- Titles of 3–28 characters assemble legibly in ≤ 2.4 s, hold for 3 s and dissolve organically, at desktop and phone sizes. Two-line titles work, and longer ones fall back cleanly.
- Never overlaps text or UI, verified by screenshots on the home listening, storyboard and fullscreen routes at 1440, 465 and 375 widths.
- Seek, pause and item change behave as specified, with no flicker and no repeats.
- ≤ 0.3 ms GPU and no per-frame allocations. Reduced-motion and low-tier fallbacks are verified.
- Tests: cue generation, the length and fallback rules, placement (pure function over rectangles), deterministic target sampling for a fixed seed and the once-per-session rule. `npm test`, `npm run check` and `npm run build` must pass.
- Report in `CODEX-INSCRIPTIONS.md` with clips and GPU numbers, plus a `DECISIONS.md` entry. It replaces only the visual role of the title caption, and the caption stays as the fallback.
