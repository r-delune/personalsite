# Codex plan 30: Verify Claude's visibility change, commit

_Written by Claude, 2026-11-23. Brian, after plans 28/29: "there is so little difference between everything." Plan 28's own measurement shows why: whole-frame mean luminance is about 0.001–0.002 (0.1–0.2% of white) before **and** after; doubling near-black is still near-black. Claude has already made the code change in the working tree (23 Nov, 09:05); Codex checks it on screen and commits._

**Update 09:05:** Codex's plan-29 weather work landed in `weather-glsl.ts` behind `#define WEATHER_VISIBLE`, which was only switched on in the weather lab, so the home page still drew the old faint rain. Claude switched it on everywhere (`runtime.ts`: `weatherVisibility: query.get('weather-visibility')!=='0'`) and applied the `params.ts` and exposure parts of the patch directly. The weather-glsl hunks of `patches/claude-30-visibility.patch` are superseded by Codex's WEATHER_VISIBLE version; don't apply the patch file.

## What changed (already in the working tree)

- **Base scene brighter and coloured at rest** (`params.ts` base): surface 0.26→0.42, rim 0.62→0.8, atmosphere 0.3→0.45, dust 0.32→0.42, idle colour 0→0.35, exposure 1.15→1.35.
- **Musical range wider** (`CAPS`): rim 0.4→0.6, sparkle 0.35→0.45, density 0.25→0.4, atmosphere 0.35→0.5, texture 0.2→0.35.
- **Quiet rungs no longer dark** (`ARC_RUNGS`): light 0.50/0.62/0.65/0.82/1 → 0.70/0.80/0.88/0.94/1; chroma rung 1–2 → 0.85/0.95. Exposure arc factor 0.75+0.25·light → 0.85+0.15·light.
- **Weather visible everywhere**: Codex's `WEATHER_VISIBLE` shader path (line ceiling 0.12, wider rain strands with a 0.7 background lighting floor, ash, lens drops, after-rain pools) is now on for every page in dev, not only the weather lab. `?weather-visibility=0` turns it off for comparison.
- Text stays readable: the composite shader's luminance bound behind text (0.14 peak in the exclusion field) is untouched.

## Brian, before pasting

1. Let Codex finish its current plan-29 step, then paste this.
2. Fix the two failing tests (Intel numpy under arm64 Python, not a site bug):
   ```
   arch -arm64 /usr/local/bin/python3 -m pip install --force-reinstall --no-cache-dir numpy
   ```

## Prompt

```
Read docs/codex-plans/claude-prompt-codex-30-visibility.md. Brian has stopped plan 29 where it was. Don't start new plan-29
work. Never edit, move or delete .als or audio files. Publish and deploy nothing. Use Brian's dev server at
http://127.0.0.1:4357. Record the change as the next D-1xx entry (supersedes the D-069/D-070 caps and the plan
28 rung values).

1. COMMIT WHAT'S THERE. Ask Brian to run `npm test && npm run check && npm run build` and STOP until he
   replies. If it passes (the two numpy mix-ingest tests are an environment issue Brian is fixing; note them,
   don't block on them), commit the plan 26–29 work in a few logical commits.

2. KEEP CLAUDE'S CHANGE. params.ts (base, CAPS, ARC_RUNGS), runtime.ts exposure factor (.85+.15·light) and
   weatherVisibility on everywhere are already in the working tree. Don't revert or retune them; don't apply
   patches/claude-30-visibility.patch (its weather hunks are superseded by WEATHER_VISIBLE). Update any test
   that hard-codes the old values to the new ones and say which.

3. LOOK (one pass, no full evidence suite). Same pose/seed, desktop 1527×851 DPR 2, before (`?weather-visibility=0` plus the old params from git) and after:
   Cloud Again 0:05 and 2:00, Atlya 1:04, Sa Pa peak, the home page with the index text over the globe, and
   the workbench preset grid (6 line + 8 rain presets on one frame). Put them side by side in
   artifacts/plan30/compare.png. Report whole-frame mean luminance before/after for each.
   Gates: (a) text over the globe still clearly readable; (b) Roundy DN and Sa Pa peaks pass the existing
   photosensitivity screen; (c) heaviest preset GPU cost reported (paired, M1). If (a) or (b) fails, lower
   only the offending value and say which. Don't otherwise tune.

4. FLOOR TESTS, so this can't silently regress:
   - every Vũ section's compiled arc light ≥ 0.7 and chroma ≥ 0.85;
   - adjacent major sections differ in palette (OKLab ΔE ≥ 8) or in surface/face;
   - every rain and line preset except "off" contributes above a minimum in the shader constants
     (a static check on the constants is enough).

5. Ask Brian to rerun the checks, then commit (patch; floor tests). Report in five lines: what changed,
   luminance before/after, gates, anything not verified, where compare.png is.
```

## Brian's part

1. Stop Codex, fix numpy, paste the prompt.
2. Open `artifacts/plan30/compare.png`, then play Cloud Again from the start and scrub Atlya. If it's now too bright or too busy, tell me which part, and I'll set the values.
