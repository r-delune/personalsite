# Particle rain and backlit dust — plan 31 / plan 32 Part 4

**PROPOSED — Brian's visual review remains.** Nothing published or deployed. Cloud Again's continuous rain remains behind `?rain=particles`. Particle light defaults apply only in development; `?solar=0` disables the candidate for comparison.

Brian authorized Codex to run checks directly on 27 November, superseding the plans' manual-check restriction. On this Mac use `MIX_PYTHON=/usr/local/bin/python3.11 npm test && npm run check && npm run build`.

## What changed

**Part B:** continuous rain uses a stable share of allocated dust and the signature's existing column path. The peak signature keeps its own share. Native-time membership transitions retain one falling clock across sections, reconstruct seeks, sweep in over twelve seconds and drain the outgoing drops without spawning replacements. Far/mid grains are occluded at the globe; only a small high-amount desktop foreground share is larger, soft and dark. Capsules follow a forward sample of the actual projected drop path; phones retain soft points. Music changes density/light, builds and breakdowns, with slow arrival gusts and high-band glints. Beats do not flash rain. Reduced motion disables the candidate.

**Part C:** Cloud Again uses its existing .6 amount / .25 wind opening, changes to .4 at 31.48 s and leaves from 62.95 s through a twelve-second tail. Later authored rain at 260.18 s is retained. Cloud Again's saved lines are off; there are no protected-card conflicts. No source card was rewritten to implement the A/B. Open `/lab/weather?song=site%3A188666117&rain=particles` on port 4357. Continuous rain is separate from the historical `rainTexture` motif.

**Part D:** a separate stable dust share streams outward from behind the limb, with simplex curl, forward-scattered cover-colour light, slowly shifting particle ray bundles and depth/parallax. The face darkens slightly. Existing native musical-flow integrals set speed; energy sets light/density. The section-arrival ripple sends a bounded outward light wave through the stream. Reveal/peak strength is full on Kohnut Charm, Eve and Sa Pa and lighter elsewhere; the return thins it. Foreground shares are small and desktop-only; phone rays are disabled. No particle allocation, geometry, pass or draw call was added.

Rain and `backlight`, `wind`, `rays` controls are editable in the Weather workbench. Saves validate 0–1 ranges, use revisions/last-good writes and reject source, looks-right and redo cards. Named private fields round-trip through compact transport and are stripped from public storyboards. Temporary previews leave authoring untouched. Reduced motion turns both new particle effects off.

The shared simplex implementation retains the original face field's .6 support. Weather uses .5 compact support, so derivative curl reaches zero before a simplex stencil changes. This removed two small velocity outliers without changing the legacy face field. Renderer recipe hashes include the new particle modules and shared noise source.

## Checks and source protection

- **304/304 tests passed.** Astro check: zero errors/warnings, 29 hints. Production build passed: 36 pages plus metadata, JSON, CSP, indexing, links, accessibility and PWA checks. [Logs](artifacts/plan31/particles/checks/).
- [Read-only browser checks](artifacts/plan31/particles/dev-tools.json): album/tune deep links, both redirects, current-menu highlighting, authored rain loading, temporary particle preview and 390 px controls passed. All POSTs were blocked; none were attempted. Production output contains no dev bar markup, script or CSS.
- [Protected-card audit](artifacts/plan31/particles/protected-card-audit.json): all seven protected cards retained their fingerprints. Source audio and Ableton sets were not edited. Publication choices were not changed by this task.
- [Final source hashes](artifacts/plan31/particles/source-hashes.json). Part B is `abff9a7`; Part C's review checkpoint is `311237e`. The concurrent `5fc10e3` checkpoint includes the initial Part D implementation; the final follow-up records continuity/performance corrections and this report.

## Continuity and safety

[Production-shader GPU readbacks](artifacts/plan31/particles/continuity.json): ten cases, **8,100 frames**, 2,000 stable IDs, fixed camera/quality/seed at 30 and 60 Hz. Rain arrival, amount changes, leaving, full solar arrival and solar return all have **zero teleport and velocity flags**. Raw gzip readbacks are retained. The earlier two velocity outliers remain documented in `continuity-before-smooth-kernel.json`; they are not counted as successful evidence.

[Photosensitivity screen](artifacts/plan31/particles/safety.json): final 1280×720 rendered pixels, linear Rec.709 luminance, 30 Hz, each frame compared with the previous ten (≤1/3 s). All five scenarios pass the plan-22 screen: area changing Y > .10 stays below 25%. This is sampled evidence, not exhaustive device/seed coverage.

| Scenario | Maximum changing area |
| --- | ---: |
| Cloud Again / arrival | 0.217% |
| Cloud Again / leaving | 0.685% |
| Kohnut Charm / peak | 2.387% |
| Sa Pa / peak | 0.858% |
| Sa Pa / full-combination | 0.797% |

## GPU budget

**Cost gate: PASSED for the final sampled paired medians.** [All final raw samples](artifacts/plan31/particles/cost.json). Apple M1 / ANGLE Metal. Six alternating off/on pairs per desktop case and three per phone case, in one context per viewport, after twelve seconds of warmup. Four-second desktop blocks discard the first second; two-second phone blocks discard the first 500 ms. The table uses the conservative upper median of pair deltas. A null control uses identical settings on both sides.

Desktop: 1527×851 CSS at DPR2 (3054×1702 canvas). The 390×844 phone request is capped by the renderer at DPR1.5 (585×1266 canvas). Phone results are M1 emulation of the phone tier, not physical-phone measurements. All pairs retain the same six draw calls and 247,000 submitted points. Negative deltas are retained as measurements, not a promised speedup.

| Case | Paired median delta | Target | Result |
| --- | ---: | ---: | --- |
| null-control | +0.156 ms | noise control | control |
| opening | -0.328 ms | ≤ +0.8 ms | pass |
| full-rain | -0.236 ms | ≤ +1.2 ms | pass |
| reveal | +0.475 ms | ≤ +0.8 ms | pass |
| combined | +0.440 ms | ≤ +1.2 ms | pass |
| phone-full | +0.106 ms | ≤ +1.2 ms | pass |
| phone-solar | +0.028 ms | ≤ +0.8 ms | pass |
| phone-combined | +0.171 ms | ≤ +1.2 ms | pass |

Earlier timings were variable and sometimes exceeded target; [the unstable run](artifacts/plan31/particles/cost-unstable-run.json) is retained. Earlier solar runs whose off-state left wind/rays enabled are invalid comparisons and do not approve this gate. Far/mid halos were removed and foreground cohorts limited to the plan's small near share. No budget was raised and no source card was changed to pass a measurement.

## Review media

All fourteen clips have selected-recording audio, exact 30 fps video, expected durations and frame counts, verified with [ffprobe](artifacts/plan31/particles/media-verification.json). They are deterministic native-clock offline captures; they do not establish realtime physical-phone playback. Desktop review media is 1280×720, phone media 390×844, DPR1.

| Cloud Again window | Desktop current / particles | Phone current / particles |
| --- | --- | --- |
| Arrival, 0:00–0:45 | [Current](artifacts/plan31/particles/cloud-arrival-current-desktop.mp4) / [Particles](artifacts/plan31/particles/cloud-arrival-particles-desktop.mp4) | [Current](artifacts/plan31/particles/cloud-arrival-current-phone.mp4) / [Particles](artifacts/plan31/particles/cloud-arrival-particles-phone.mp4) |
| Leaving, 0:55–1:15 | [Current](artifacts/plan31/particles/cloud-leaving-current-desktop.mp4) / [Particles](artifacts/plan31/particles/cloud-leaving-particles-desktop.mp4) | [Current](artifacts/plan31/particles/cloud-leaving-current-phone.mp4) / [Particles](artifacts/plan31/particles/cloud-leaving-particles-phone.mp4) |

| Backlit stream, 20 seconds | Desktop | Phone |
| --- | --- | --- |
| Kohnut Charm peak | [Clip](artifacts/plan31/particles/kohnut-charm-solar-desktop.mp4) | [Clip](artifacts/plan31/particles/kohnut-charm-solar-phone.mp4) |
| Sa Pa peak | [Clip](artifacts/plan31/particles/sa-pa-solar-desktop.mp4) | [Clip](artifacts/plan31/particles/sa-pa-solar-phone.mp4) |
| Atlya quiet reveal | [Clip](artifacts/plan31/particles/atlya-solar-desktop.mp4) | [Clip](artifacts/plan31/particles/atlya-solar-phone.mp4) |

Post-Part-A/current-candidate section sheets cover all nine Vũ tracks. Requested stills include Cloud Again at 0:06 and 3:55, Roundy DN at 0:07 and four act positions; see [the still index](artifacts/plan31/particles/sheets.json). Exact historical pre-Part-A screenshots were not present in this handoff, so these are not presented as a historical before/after pair.

| Track | Sections | Contact sheet |
| --- | ---: | --- |
| Outhere | 4 | [Sheet](artifacts/plan31/particles/outhere-sections.png) |
| Kohnut Charm | 10 | [Sheet](artifacts/plan31/particles/kohnut-charm-sections.png) |
| Cloud Again | 9 | [Sheet](artifacts/plan31/particles/cloud-again-sections.png) |
| Sometimes Rain++ | 8 | [Sheet](artifacts/plan31/particles/sometimes-rain--sections.png) |
| Roundy DN | 11 | [Sheet](artifacts/plan31/particles/roundy-dn-sections.png) |
| Eve | 8 | [Sheet](artifacts/plan31/particles/eve-sections.png) |
| Atlya | 17 | [Sheet](artifacts/plan31/particles/atlya-sections.png) |
| AiMB | 7 | [Sheet](artifacts/plan31/particles/aimb-sections.png) |
| Sa Pa | 19 | [Sheet](artifacts/plan31/particles/sa-pa-sections.png) |

## Brian's review

| Aspect | Keep / tweak | Notes |
| --- | --- | --- |
| Late lines | | |
| Arrival | | |
| Leaving | | |
| Depth | | |
| Wind | | |
| Drop look | | |
| Backlit stream | | |
| Rays | | |

Stop at plan 32 Part 4. Do not make Cloud Again's particle rain the default without Brian's approval. Metrics do not establish that the candidate looks better. Nothing was published or deployed.
