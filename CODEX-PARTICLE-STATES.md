# Particle states and rain — plan 43 (including 41)

Implemented on main, locally only. Existing uncommitted catalogue selections and generated files were preserved in 6d4db4b before implementation. D-155/D-156 record the implementation decisions.

The private generator chooses eight states, reads whole-word description hints with bounded typo tolerance, limits void use per album side, provides a saved Particles control, and restricts generated close framing (none in Cloud Again). Rain uses two procedural full-frame depth layers behind the soft planet disc. Both contour channels are disabled for Vũ. Seven atmospheric techniques share the compositor: shafts, fog, aurora, ink, bokeh, film and warp. Lightning remains disabled. Reduced motion thins/slows rain. The original geometry budget is reused; the new paths perform no per-frame CPU particle allocation.

Changes reconstruct from native time, with a lead-in and shorter drop/peak palette transition. Deliberate seeking settles the selected look. The renderer caps Vũ desktop draw quality at 0.7 for headroom; public playback is unchanged.

## Evidence

Contact strips (one frame six seconds into every section, clamped to the section end):

- Outhere: .cache/particle-states/outhere.png
- Kohnut Charm: .cache/particle-states/kohnut-charm.png
- Sometimes Rain++: .cache/particle-states/sometimes-rain-.png
- Cloud Again: .cache/particle-states/cloud-again.png
- Roundy DN: .cache/particle-states/roundy-dn.png
- Eve: .cache/particle-states/eve.png
- Atlya: .cache/particle-states/atlya.png
- AiMB: .cache/particle-states/aimb.png
- Sa Pa: .cache/particle-states/sa-pa.png

Rain clips: artifacts/rain/{cloud-first,cloud-ending,sometimes-storm,eve-night,phone-rain}.webm (ten seconds each). Full-frame screenshots were inspected and corrected after they exposed a second contour channel and a regular rain grid.

Native-time samples for all 109 sections: .cache/particle-states/timing.json. Palette blend is at least 0.7 at +0.25 s and above half at +1.5 s. These are control tests, not a measurement of physical speaker latency. The player uses HTMLMediaElement, whose output latency is not exposed. An unrelated AudioContext's latency would be misleading, so hardware audio/visual latency remains unverified.

## GPU measurements

.cache/particle-states/cost.json contains whole-stage GPU query medians (not isolated particle/rain costs). Phone means 390×844 viewport with the mobile renderer, not physical phone hardware. These are corrected per-case samples with the desktop quality cap; the first invalid helper run was discarded. Do not interpret these total times as proof of the separate 2/3 ms particle or 1/1.5 ms rain delta budgets.

| Profile | State | Rain | Whole stage median ms |
| --- | --- | --- | --- |
| Desktop | halo | 0 | 6.909 |
| Desktop | rain | 0.2 | 7.953 |
| Desktop | rain | 0.6 | 7.469 |
| Desktop | rain | 1 | 7.760 |
| Desktop | still | 0 | 7.715 |
| Desktop | smoke | 0 | 7.295 |
| Desktop | void | 0 | 7.689 |
| Desktop | swarm | 0 | 7.966 |
| Desktop | burst | 0 | 8.040 |
| Desktop | embers | 0 | 7.327 |
| Phone profile | halo | 0 | 2.294 |
| Phone profile | rain | 0.2 | 2.278 |
| Phone profile | rain | 0.6 | 2.285 |
| Phone profile | rain | 1 | 2.283 |
| Phone profile | still | 0 | 2.205 |
| Phone profile | smoke | 0 | 2.281 |
| Phone profile | void | 0 | 2.248 |
| Phone profile | swarm | 0 | 2.277 |
| Phone profile | burst | 0 | 2.305 |
| Phone profile | embers | 0 | 2.291 |

## Every section

The current catalogue order is preserved, including Sometimes Rain++ before Cloud Again. Rain targets use the requested track identities; no automatic album reorder was made. The background can keep raining while the foreground enters a quiet or smoke state. The 40% heuristic uses elapsed section durations; the current nine-track assignment stays within that bound.

| Track | Section | Start s | Locator | State | Rain | Texture |
| --- | --- | --- | --- | --- | --- | --- |
| Outhere | 1 | 0.00 | Out there | smoke | 0 | shafts |
| Outhere | 2 | 8.00 | growing | halo | 0 | fog |
| Outhere | 3 | 16.00 | whistles | halo | 0 | aurora |
| Outhere | 4 | 39.96 | sun beauty | embers | 0 | ink |
| Outhere | 5 | 64.00 | bass | still | 0 | bokeh |
| Outhere | 6 | 80.00 | voicebutsame | swarm | 0 | film |
| Outhere | 7 | 96.00 | volumnedown | still | 0 | warp |
| Kohnut Charm | 1 | 0.00 | BUILD | swarm | 0 | fog |
| Kohnut Charm | 2 | 39.34 | drop: arp arrives | burst | 0 | aurora |
| Kohnut Charm | 3 | 70.82 | drop beauty bell arrives | embers | 0 | ink |
| Kohnut Charm | 4 | 94.43 | break ~ gets easier | still | 0 | bokeh |
| Kohnut Charm | 5 | 110.16 | drums leave BREAK weird interlude | smoke | 0 | film |
| Kohnut Charm | 6 | 141.64 | DROP heavy jungle breaks | burst | 0 | warp |
| Kohnut Charm | 7 | 157.38 | DROP electro drums come in | burst | 0 | shafts |
| Kohnut Charm | 8 | 169.18 | return to original beauty | embers | 0 | fog |
| Kohnut Charm | 9 | 188.85 | BEAUTY | embers | 0 | aurora |
| Kohnut Charm | 10 | 208.52 | PEAK | halo | 0 | ink |
| Kohnut Charm | 11 | 220.33 | FADEOUT | still | 0 | bokeh |
| Sometimes Rain++ | 1 | 0.00 | Opening | rain | 0.8 | aurora |
| Sometimes Rain++ | 2 | 82.01 | DROP | smoke | 0.8 | ink |
| Sometimes Rain++ | 3 | 116.92 | BREAK | still | 0.2 | bokeh |
| Sometimes Rain++ | 4 | 151.90 | BEAUTY | embers | 0.8 | film |
| Sometimes Rain++ | 5 | 160.56 | DROP | rain | 0.8 | warp |
| Sometimes Rain++ | 6 | 169.28 | PEAK | rain | 1 | shafts |
| Sometimes Rain++ | 7 | 186.74 | DROP | swarm | 0.8 | fog |
| Sometimes Rain++ | 8 | 247.83 | fadeout | smoke | 0.8 | aurora |
| Cloud Again | 1 | 0.00 | intro ~nice synth catchy loop - i want rain failling here | rain | 0.18 | ink |
| Cloud Again | 2 | 31.48 | build drums enter - i need a pulse of some sort | swarm | 0.24 | bokeh |
| Cloud Again | 3 | 78.69 | drop cymbal comes in boots and cats | rain | 0.29 | film |
| Cloud Again | 4 | 94.43 | break vocals enter | still | 0.16 | warp |
| Cloud Again | 5 | 125.90 | shift interlude breaks main pad leave | rain | 0.41 | shafts |
| Cloud Again | 6 | 157.38 | beauty | embers | 0.46 | fog |
| Cloud Again | 7 | 187.91 | break | smoke | 0.16 | aurora |
| Cloud Again | 8 | 204.59 | cymbal back  in drop | rain | 0.57 | ink |
| Cloud Again | 9 | 220.83 | drop back into it | smoke | 0.63 | bokeh |
| Cloud Again | 10 | 243.93 | peak | rain | 1 | film |
| Cloud Again | 11 | 259.67 | 34 | still | 0.74 | warp |
| Cloud Again | 12 | 275.41 | fadeout | swarm | 0.8 | shafts |
| Roundy DN | 1 | 0.00 | Opening | rain | 0.25 | bokeh |
| Roundy DN | 2 | 33.88 | BUILD | swarm | 0.21 | film |
| Roundy DN | 3 | 56.47 | continued | rain | 0.18 | warp |
| Roundy DN | 4 | 67.76 | drop | rain | 0.14 | shafts |
| Roundy DN | 5 | 110.12 | bass DROP | burst | 0.11 | fog |
| Roundy DN | 6 | 124.24 | SWELLbird | halo | 0.07 | aurora |
| Roundy DN | 7 | 162.35 | PEAK | halo | 0.04 | ink |
| Roundy DN | 8 | 192.00 | MYSTERIOUS ukelele and child boie ending | still | 0 | bokeh |
| Eve | 1 | 0.00 | openin | rain | 0.4 | film |
| Eve | 2 | 48.00 | drop bass arrives | rain | 0.4 | warp |
| Eve | 3 | 66.00 | break | still | 0.4 | shafts |
| Eve | 4 | 108.00 | break | smoke | 0.4 | fog |
| Eve | 5 | 120.00 | break | void | 0.4 | aurora |
| Eve | 6 | 132.00 | drop | rain | 0.4 | ink |
| Eve | 7 | 168.00 | beauty | embers | 0.4 | bokeh |
| Eve | 8 | 192.00 | peak | swarm | 0.4 | film |
| Eve | 9 | 240.00 | break glitch time | still | 0.4 | warp |
| Eve | 10 | 252.00 | para | smoke | 0.4 | shafts |
| Eve | 11 | 288.00 | fadeout | rain | 0.4 | fog |
| Atlya | 1 | 0.00 | theme2 | rain | 0.18 | warp |
| Atlya | 2 | 29.09 | drop | rain | 0.17 | shafts |
| Atlya | 3 | 43.64 | build | swarm | 0.16 | fog |
| Atlya | 4 | 72.73 | drop | rain | 0.14 | aurora |
| Atlya | 5 | 80.00 | build | swarm | 0.13 | ink |
| Atlya | 6 | 87.27 | shift | rain | 0.12 | bokeh |
| Atlya | 7 | 94.55 | break | still | 0.11 | film |
| Atlya | 8 | 109.09 | drop | burst | 0.1 | warp |
| Atlya | 9 | 116.36 | break | smoke | 0.08 | shafts |
| Atlya | 10 | 130.91 | clearm | smoke | 0.07 | fog |
| Atlya | 11 | 145.45 | break] | void | 0.06 | aurora |
| Atlya | 12 | 160.00 | build | swarm | 0.05 | ink |
| Atlya | 13 | 189.09 | wak | smoke | 0.04 | bokeh |
| Atlya | 14 | 218.18 | build | swarm | 0.02 | film |
| Atlya | 15 | 232.73 | theme2 peak | halo | 0.01 | warp |
| Atlya | 16 | 261.82 | fadeout | still | 0 | shafts |
| AiMB | 1 | 0.00 | Opening | smoke | 0 | shafts |
| AiMB | 2 | 32.73 | break | still | 0 | fog |
| AiMB | 3 | 43.64 | shift | halo | 0 | aurora |
| AiMB | 4 | 65.45 | drop | burst | 0 | ink |
| AiMB | 5 | 87.27 | break | smoke | 0 | bokeh |
| AiMB | 6 | 109.09 | build ~interlude | swarm | 0 | film |
| AiMB | 7 | 141.82 | beauty | embers | 0 | warp |
| AiMB | 8 | 152.73 | build | swarm | 0 | shafts |
| AiMB | 9 | 185.45 | beauty | embers | 0 | fog |
| AiMB | 10 | 196.36 | build | swarm | 0 | aurora |
| AiMB | 11 | 207.27 | peak | halo | 0 | ink |
| AiMB | 12 | 228.97 | break | smoke | 0 | bokeh |
| AiMB | 13 | 240.00 | build | swarm | 0 | film |
| AiMB | 14 | 250.91 | drop | burst | 0 | warp |
| AiMB | 15 | 283.64 | BREAKDOWN | halo | 0 | shafts |
| AiMB | 16 | 316.36 | drop | burst | 0 | fog |
| AiMB | 17 | 349.09 | fadeout | still | 0 | aurora |
| Sa Pa | 1 | 0.00 | Opening | smoke | 0 | fog |
| Sa Pa | 2 | 53.33 | drop | burst | 0 | aurora |
| Sa Pa | 3 | 80.00 | build | swarm | 0 | ink |
| Sa Pa | 4 | 106.67 | break | still | 0 | bokeh |
| Sa Pa | 5 | 120.00 | build not interlude | swarm | 0 | film |
| Sa Pa | 6 | 133.23 | sparse, bothing but bell | still | 0 | warp |
| Sa Pa | 7 | 146.67 | drop | burst | 0 | shafts |
| Sa Pa | 8 | 160.00 | drop | burst | 0 | fog |
| Sa Pa | 9 | 186.67 | drop | burst | 0 | aurora |
| Sa Pa | 10 | 200.00 | build | swarm | 0 | ink |
| Sa Pa | 11 | 240.00 | rain comes in, first sign of vupad | rain | 0.67 | bokeh |
| Sa Pa | 12 | 253.33 | theme1 theme vuepad bass arrvies, mystery intensifies | rain | 0.71 | film |
| Sa Pa | 13 | 280.00 | build theme1 slowly arrives | swarm | 0.75 | warp |
| Sa Pa | 14 | 306.67 | build | swarm | 0.79 | shafts |
| Sa Pa | 15 | 320.00 | drop | rain | 0.83 | fog |
| Sa Pa | 16 | 346.56 | build | swarm | 0.88 | aurora |
| Sa Pa | 17 | 386.67 | final bells before break | smoke | 0.92 | ink |
| Sa Pa | 18 | 400.04 | peak theme1 album peak | rain | 1 | bokeh |
| Sa Pa | 19 | 440.00 | fadeout | rain | 0.2 | film |

## Validation and limits

Full npm test, npm run check, npm run build and node scripts/check-locator-privacy.mjs were run. The initial test failures included obsolete grammar/camera assertions and sandbox socket restrictions; those were corrected or rerun with local socket access. The production build verifies coming-soon exclusions and private renderer removal; note scan passed for 63 private descriptions. No source audio or Ableton files changed, no deployment and no push.

Visual review remains appropriate: the void uses suggestive spiral dust and central glow rather than physical gravitational lensing; fog/ink are analytic noise rather than fluid simulations. No claim of physical-phone or measured audio-output-latency acceptance is made.
