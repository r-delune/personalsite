# Plan 52 — Window A particle core only

Base: `c6a3c42f31727ad5cb38d9633abc3cb3c2534062`.
Branch: `codex/particle-core-window-a`.
Worktree: `/Users/briandillon/Desktop/Code/rdelune/personalsite-particle-core`.

This delivers the independent simulation/drawing core. **Plan 50, runtime integration, and plan 52 as a whole are not complete.** No shared-checkout source files were edited. No push, merge, cherry-pick, deployment, dependency installation, private-data edit or new review page was performed. The coordinating window owns integration. No decisions were added to DECISIONS.md because it is outside this window's allowed files.

## Implementation

`src/components/stage/particles/index.ts` is the entry point; `model.ts` contains pure contracts, defaults, validation and presets; `shaders.ts` contains GPU programs.

- WebGL2 MRT ping-pong: each of two render targets owns position and velocity attachments. Prefer RGBA16F; test RGBA32F if the half-float framebuffer is incomplete. Creation probes framebuffer completeness and vertex-texture/MRT support. Unsupported devices get `null`, so the caller retains its existing stateless path.
- One fullscreen triangle simulation pass writes both attachments. Persistent velocity eases toward curl flow with `min(1, dt * 2.5)`. Curl uses 3D value noise with native audio time as the third coordinate. Limb swirl is exclusively tangential; only the explicitly supplied kick envelope adds a short radial force. Wind, gravity/buoyancy, life, respawn and fine hat jitter are supported.
- Position RGBA = sky x, sky y, depth, normalized age. Velocity RGBA = vx, vy, density visibility, respawn generation. Static RGBA = random seed, secondary seed, initial age, activation rank. Normalized age preserves life phase when presets change; particles are not reset by setters. Generation wraps at 1024 for half-float precision.
- Rain starts with approximately 70% behind the `.62` depth split, then changes the distribution only as grains naturally respawn. Rain uses soft directional streaks; embers rise and fade toward ash. Other presets cover halo, still, smoke, void and swarm. Burst has identical forces to swarm. Shader supports whole-sky, top, bottom and limb spawn regions; existing presets use sky/top/bottom. No ring, grid, mist or world implementation is added.
- Clip-space behind/front point scenes read the textures directly. Behind fragments inside the supplied projected disc are discarded; front grains pass over it. Size and alpha scale with depth. A 256×1 linear-RGB three-tone ramp follows the plan's seed/height/depth formula, with subtle age shift. Two ramp textures crossfade over 2–4 native seconds. Interrupted changes bake the current blend as the next source.
- Density visibility changes at one alpha unit per native second. Size, spread, flow and scale ease for one native second. Preset forces blend over 2–4 seconds, default three. Inactive grains continue simulating so new density never creates an empty field. Draw ranges retain retiring grains until the fades finish, then shrink.
- All time comes from explicit native-media frame inputs. No renderer creation, runtime import, audio element, AudioContext, wall clock, RAF loop or production pixel/particle readback is used. Renderer-state preservation uses GL scissor-state queries, not texture readback; their overhead still needs measurement.
- Disposal releases both MRT targets and their textures, static/ramp textures, quad and point geometry/materials. Changing quality disposes the old tier and reconstructs the new one. Caller-provided renderer and audio are never disposed.

## Capacity interpretation requiring coordinator review

The plan specifies both fixed 256²/128² pools and density up to 2.5× base, without allocating overflow. This core keeps those exact maximum simulation budgets: desktop 65,536, phone 16,384. `baseCount = capacity / 2.5`, so density 1 draws approximately 26,214 / 6,554 grains, and density 2.5 reaches full capacity. The reported base count is fractional; the draw range rounds up. Density also multiplies a preset's density (void is sparse).

If density 1 must instead mean 65,536 / 16,384 grains, the coordinator must authorize larger pools (2.5× storage/work), a different density range, or a different budget interpretation. This is a deliberate documented bound, not certification of the original performance target.

## Public API

```ts
import {
  createParticleCore,
  detectParticleSupport,
  validateTuning,
  DEFAULT_TUNING,
  PRESETS,
  type Frame,
  type ParticleCore,
  type Ramp,
} from "./particles/index";

const support = detectParticleSupport(renderer); // { supported, type?, reason? }
const particles = createParticleCore(renderer, {
  quality: "desktop", // or 'phone', mapped by caller's existing quality ladder
  width,
  height,
  pixelRatio,
  seed: 7,
  state: "halo",
  tuning: { density: 1, size: 1, spread: 0.6 },
  // ramp: three linear RGB tuples with channels in 0..1
}); // ParticleCore | null
```

Creation uses an existing `THREE.WebGLRenderer`. It does not import the runtime. Pure types/helpers are also available directly from `model.ts`.

- `update(frame: Frame): void`: native `time`, explicit `planet: {x,y,radius}`, `audiovisual`, optional `music: {kick,bass,pads,hats}` normalized to 0..1. Music is forcibly zero when `audiovisual` is false. Gate core creation/use to Vũ in the caller; false alone does not replace the ordinary calm stage. Planet coordinates use x in `[-aspect,aspect]`, y in `[-1,1]`, radius in y units. Project the actual centred body through the existing camera. Small native deltas subdivide at at most 1/60 s; paused time runs no simulation. Deltas over .25 s or backward motion require explicit seek.
- `seek(frame, sample: (nativeTime: number) => Frame): void`: re-seeds a populated field at `max(0,time-2)` and integrates at most 120 simulation steps plus one initialization pass. Sampler MUST return the requested timestamp and historical modulation/analysis/projected planet. No current-frame music replay or audio-clock ownership. Zero time may initialize with `update`; nonzero startup requires `seek`. Identical target, seed, cue history and sampled inputs reconstruct deterministically. This bounded reconstruction is not an exact replay of all earlier song physics or an exact match to uninterrupted playback.
- `setPreset(state, time, blendSeconds = 3)`: forces blend for 2–4 seconds; burst maps to swarm. Also chooses default/void ramp. Apply a custom `setRamp` after a preset at the same timestamp.
- `setTuning(partial, time)`: missing fields retain the current tuning. Validation defaults: density 1, size 1, spread .6, flow speed 1, curl scale 1. Ranges: density .2–2.5; size .4–3; spread 0–1; flow speed 0–3; curl scale .2–5. Last two are core-local safety ranges, not new schema requirements. Nonfinite numeric tuning uses defaults. No existing storyboard schema was changed.
- `setRamp(ramp, time, blendSeconds = 3)`: validates three linear RGB tones and blends over 2–4 seconds. Invalid channels throw.
- `setSize(width, height, pixelRatio = 1)`: update aspect and pixel ratio (ratio clamped .5–3), without reseeding or allocating targets. Width/height are CSS dimensions. Existing particles outside a newly narrowed sky respawn naturally.
- `setQuality(tier, frame, historySampler)`: dispose/reallocate 256² or 128² resources and immediately reconstruct. Same-tier calls do nothing.
- `outputs()`: current position/velocity/static textures, capacity and baseCount. Reacquire after every update/seek/quality change because ping-pong switches texture identity. Do not retain ownership or dispose these resources. Textures are not valid for drawing until initialization.
- `behind`, `front`: clip-space Three scenes; camera transforms are ignored by these point shaders. Caller can render them with its own camera. Do not reparent the owned points.
- `draw('behind' | 'front')`: convenience draw into the caller's currently selected target; disables automatic clearing and preserves renderer state. No draw before initialization.
- `dispose()`: idempotent; all other methods throw after disposal.

Native-time setter histories are retained for reconstruction. Setters at an earlier time replace that kind of future cue history. Do not restamp the same cue each render frame: apply each cue once at its actual timestamp. On a track change, create a fresh core (or dispose/recreate after preloading a new cue schedule). Preset/tuning/ramp animation pauses with media time. The coordinator must decide how paused lab dragging should preview transitions; this core does not invent a separate preview clock.

## Exact integration order (coordinating window)

1. Finish plan 50 and resolve its renderer ownership. Import this optional core only in the Vũ audiovisual path. Leave ordinary audio's calm stage and inscription/title grains on their current paths.
2. Call support detection/creation once with the existing renderer and the current quality ladder's mapped desktop/phone tier. If unsupported or context lost, keep/reactivate existing stateless grains; do not create another application renderer. Recreate on context restoration as needed.
3. Adapt existing native modulation bus/analysis data into normalized kick/bass/pads/hats and native media timestamps. Expose a historical sampler for the same bus values and projected disc. Supply native media time even while paused.
4. Register the storyboard's preset, tuning and ramp cues in chronological order before reconstruction. Missing tuning uses core defaults. Apply state before a custom ramp at a shared timestamp. Never register the same cue on every frame. Rebuild cue history/core after edits that invalidate previously scheduled cues.
5. Project the actual centred planet into the core's sky space. Initialize at zero or call `seek(frame, historicalSampler)` before the first nonzero frame. On seek/loop/restart or a gap over .25 s call seek explicitly; ordinary short deltas call update exactly once before either draw.
6. In the existing composition: clear/background → update simulation → behind particles → body/face → front particles → existing title grains and appropriate existing bloom/composition. The helper does not clear or choose a render target. Disable the old free-grain draws only when this supported core is active. Preserve current centred framing, exclusions and title-only inscriptions in caller integration.
7. On resize call `setSize`; on ladder changes call `setQuality` with native frame/history. Reacquire output texture references after updates if integrating through external materials instead of the two owned scenes.
8. Add schema/lab adapters outside this window: particle tuning validation/persistence and density/size/spread/flow/scale/ramp controls only on `/lab/storyboard?album=vu`. No separate review page. Reconcile paused live preview without advancing actual audio or silently substituting wall time.
9. Dispose when leaving Vũ or replacing the stage, and test ordinary-audio fallback, renderer context loss, phone tiers, pause, seek and interrupted changes on the real composition.
10. Only after integration, run real GPU/pixel/performance checks and the requested clips. Do not mark plan 52 complete until these pass.

No patch to runtime.ts, scene.ts, renderer.ts, the lab, storyboard schema, package/build scripts, listening-note handlers or private authoring data is included. The API adapters above are the precise changes required outside this window.

## Validation and limitations

- `node --experimental-strip-types --test tests/particle-core.test.ts`: 8/8 pass. These are pure and renderer-double tests: clamps/defaults, burst alias, ordinary-audio gating, seek bounds/history validation, unsupported-float fallback, ping-pong orchestration, native pause, renderer-state restoration on exceptions, and tier disposal/reconstruction. They do not execute GLSL.
- Strict standalone TypeScript check of core + focused test: pass, using existing TypeScript with `--ignoreConfig --noEmit --target es2023 --module nodenext --moduleResolution nodenext --allowImportingTsExtensions --skipLibCheck --strict --types node`.
- `npm test`: 401/401 pass.
- `npm run check`: pass, zero errors/warnings; 47 existing hints on the final run (48 on the earlier run).
- `npm run build`: pass, 55 pages; content, coming-soon, site and PWA verification passed. Build does not exercise this opt-in module because integration is intentionally absent.
- `node scripts/check-locator-privacy.mjs`: attempted, blocked by missing `.local-tracks/authoring` in the clean isolated worktree (ENOENT). No private data was copied, symlinked, generated or modified to satisfy it. Coordinator must rerun against the integrated build with its authorized private inputs.
- Opened `docs/demos/worlds.html` through the browser tool, but browser security policy rejected the local `file:` URL. No slider interaction or visual comparison was possible. Read the source's slider ranges, curl, tangential swirl, depth and colour-ramp logic; did not route around that browser block.
- **No actual GPU/browser shader execution, frame-time measurement, M1/phone FPS, radial histogram, nonempty-seek pixel test, <3px transition measurement, pixel-budget certification, or before/after Outhere/Kohnut Charm clips.** Those are integration acceptance work, not claimed results. State queries and bounded seek cost especially need real-device measurement. Float precision, rain shape, gradient appearance, density interpretation and world aesthetic still need review on the sole storyboard review surface.

Existing dependencies were temporarily reused from the source checkout by an untracked node_modules symlink; no dependencies were installed. Only assigned files are committed. The source checkout's pre-existing plan-50/catalogue/media changes remain outside this branch.


## Coordinating import checkpoint — 30 November

Window A's isolated core was integrated into main as `f88aaf3`, after the cleanup source split `ec4d6e2`. Its pure/renderer-double tests now run in the default suite. Integrated gates at the album-adapter checkpoint: 418 tests pass, Astro check and production build pass; all stage TypeScript files remain below 40 KB. The optional core is still not wired into the live scene. No GPU execution/performance or plan-52 completion is claimed by this import. Schema, lab controls, runtime/scene adapters and the requested visual tests remain next.
