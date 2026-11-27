# Particle rain and backlit dust — plan 31 / plan 32 Part 4

PROPOSED. Artistic review remains Brian's. Nothing published or deployed.

Brian authorized Codex to run checks directly on 27 November, superseding the plans' manual-check restriction. Use `MIX_PYTHON=/usr/local/bin/python3.11 npm test` on this Mac.

## Part B

Continuous rain uses a stable share of existing dust and the signature's column shader path. The original signature keeps its own share, so it remains available while rain runs. Native-time transitions retain one falling clock across sections, reconstruct seeks, sweep in over twelve seconds and drain through the outgoing drops. Simplex derivatives provide a curl wind slice and moving density patches. Far/mid grains are occluded at the disc; a small heavy-rain desktop foreground share is larger and softer. Capsules follow projected fall velocity; phone tiers retain soft points. Reduced motion disables rain. Music changes grain light and patch visibility without triggering beats or resetting paths.

No particle allocations, additional geometry or draw calls were added. Streak rain remains lab-only.

### GPU evidence

[Raw paired samples](artifacts/plan31/particles/cost.json). Apple M1 / ANGLE Metal. Three interleaved off/on pairs per case, fixed seed/camera/quality, two-second blocks with the first 500 ms discarded. Desktop canvas 3054×1702 (1527×851 CSS, DPR2). Phone request 390×844 DPR2 is capped by the existing renderer to a 585×1266 canvas (DPR1.5); this is a desktop emulation of the phone tier, not a physical phone measurement.

| Case | Paired median GPU delta | Budget |
| --- | ---: | ---: |
| Opening rain, amount .6 | +.439 ms | +.8 ms |
| Full rain | +.266 ms | +1.2 ms |
| Phone tier, full rain | +.081 ms | +1.2 ms |

[Production-shader continuity](artifacts/plan31/particles/continuity.json): arrival 0–18 s, amount change 30–38 s and leaving 61–79 s at 30/60 Hz, 2,000 stable IDs. All six cases: zero displacement and velocity flags. Raw gzip readbacks are retained next to the report. These sampled cases do not establish exhaustive seed/device coverage.

[Shader smoke and stills](artifacts/plan31/particles/smoke.json): no browser/shader errors after correcting a reserved GLSL identifier. The failed first shader run is retained in `/tmp/plan31-smoke.log` only until later runs replace that log; it is not successful evidence.

Checks: 298/298 tests, Astro check zero errors/warnings (29 hints), production build passed with metadata/CSP/links/accessibility/PWA validation. Logs: `/tmp/plan31-{tests,check,build}.log`.

## Work still in progress

Cloud Again A/B is gated by `?rain=particles`; its opening uses the existing .6 card, changes to .4 at 31.48 s, and leaves from 62.95 s. No protected cards were edited. The continuous state is separate from the historical `rainTexture` motif.

Part D, workbench controls, clips, photosensitivity screening and final review evidence follow before the Part 4 stop.
