# Part 1: locator authority and timing

Part 2 design choices and music reactivity are out of scope. No push or deployment.

116 saved cards were retained, including their notes, statuses and controls. Unmatched cards are listed below and remain private. The original snapshot is retained in `.local-tracks/locator-authority-before.json`.

Export origins are unconfirmed in the current selected authoring documents. The timing table checks render commits against imported locators; it does not certify alignment to an unverified export origin.

## Changes

- Locator-backed plans retain 0, locator majors and explicit manual splits. Inferred splits are removed; gaps over 90 seconds are warnings.
- Cards retain notes, statuses and controls. Reconciliation reserves name/occurrence matches, then one-for-one renames, then bounded time matches (2 seconds for time-only cards, 4 seconds for named cards). Orphans are retained at the top of the board with explicit reattachment.
- Headline weather, palette, face, texture and arc light controls reach 70% at the locator, with a 0.5 second lead and 3 second settle. Reduced motion cuts at the boundary. Seeks use the same persistent blend curve.
- ALS tempo target events are integrated in quarter-note space. Constant maps use single BPM; the changing map on Sometimes Rain++ is integrated, not converted with one BPM. Curved tempo envelopes are rejected rather than silently approximated.
- AV cover clicks start track 1 at time 0 and enter focus; a separate Tracks link retains browsing. Audio album cover links remain unchanged.
- Runtime projections strip private section/card notes. The timing diagnostic stays local at `/lab/storyboard?album=vu&timing=1`.

## Per-track reconciliation

### Outhere

- Before boundaries: 0.000, 1.000, 17.000, 41.000.
- After boundaries: 0.000, 1.000, 17.000, 41.000.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 4 retained; 0 re-anchored/moved/renamed; 1 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 0.000 s | orphaned | Reattach on board |

Timing/structure flags:

- Merged plain locator: whistles → sun beauty
- No PEAK; inferred from score
- Outside selected render: end at 56.00s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.

### Kohnut Charm

- Before boundaries: 0.000, 31.480, 62.950, 102.300, 119.060, 133.770, 157.380, 184.920, 224.260, 267.540.
- After boundaries: 0.000, 62.950, 102.300, 119.060, 133.770, 157.380, 184.920, 224.260.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 13 retained; 7 re-anchored/moved/renamed; 5 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 39.000 s | orphaned | Reattach on board |
| 118.000 s | orphaned | Reattach on board |
| 172.000 s | orphaned | Reattach on board |
| 31.480 s | orphaned | Reattach on board |
| blurry lights | moved | blurry lights · 62.951 s |
| 3333 | moved | 3333 · 102.295 s |
| with reality | moved | break with reality · 119.062 s |
| 12345 | moved | 12345 · 133.770 s |
| 4455 | moved | 4455 · 157.377 s |
| beatuty | moved | BEATUTY · 184.918 s |
| relaese the sun | moved | RELAESE THE SUN · 224.262 s |
| 267.540 s | orphaned | Reattach on board |

Timing/structure flags:

- Merged plain locator: fasaer → 3333
- Merged plain locator: NbEAKE → BEATUTY
- No PEAK; inferred from score
- Majors closer than 15 s
- Outside selected render: 342 at 306.89s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Adjacent authored surface worlds retained at 62.950 s after inferred subdivisions were removed.

### Cloud Again

- Before boundaries: 0.000, 31.480, 62.950, 94.430, 133.770, 182.950, 220.330, 260.180, 298.570.
- After boundaries: 0.000, 62.950, 94.430, 133.770, 220.330, 260.180, 298.570.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: 294345.5 ms against ALS loop range (export range not proven); this is a range mismatch flag, not a measured musical offset.
- Cards: 12 retained; 6 re-anchored/moved/renamed; 5 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 22.000 s | orphaned | Reattach on board |
| 124.000 s | orphaned | Reattach on board |
| 190.000 s | orphaned | Reattach on board |
| 31.480 s | orphaned | Reattach on board |
| a bt more bangin | moved | a bt more bangin · 62.951 s |
| voice | moved | voice · 94.426 s |
| getting weird | moved | getting weird · 133.770 s |
| 182.950 s | orphaned | Reattach on board |
| 1 | moved | 1 · 220.328 s |
| 5 | moved | 5 · 260.176 s |
| 34 | moved | 34 · 298.571 s |

Timing/structure flags:

- No PEAK; inferred from score
- Outside selected render: 33 at 421.51s
- Outside selected render: 5 at 456.39s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render/reference length differs by 294345.5 ms; verify export range and tail before trusting locator alignment.
- Adjacent authored surface worlds retained at 62.950 s after inferred subdivisions were removed.
- Adjacent authored surface worlds retained at 220.330 s after inferred subdivisions were removed.

### Sometimes Rain++

- Before boundaries: 0.000, 35.000, 60.760, 86.000, 133.000, 167.000, 197.470, 236.960.
- After boundaries: 0.000, 44.380, 82.010, 116.920, 151.900, 160.560, 169.280, 186.740, 247.830.
- Manual starts retained: none.
- Tempo: ALS tempo automation; export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 8 retained; 1 re-anchored/moved/renamed; 7 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 0.000 s | re-anchor | moodywithadrum · 0.000 s |
| 35.000 s | orphaned | Reattach on board |
| 86.000 s | orphaned | Reattach on board |
| 133.000 s | orphaned | Reattach on board |
| 167.000 s | orphaned | Reattach on board |
| 60.760 s | orphaned | Reattach on board |
| 197.470 s | orphaned | Reattach on board |
| 236.960 s | orphaned | Reattach on board |

Timing/structure flags:

- No PEAK; inferred from score
- Majors closer than 15 s
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.

### Roundy DN

- Before boundaries: 0.000, 11.290, 22.590, 45.180, 67.760, 79.060, 121.410, 135.530, 146.820, 169.410, 203.290.
- After boundaries: 0.000, 11.290, 22.590, 45.180, 67.760, 79.060, 121.410, 135.530, 146.820, 203.290.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 13 retained; 9 re-anchored/moved/renamed; 3 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 49.000 s | orphaned | Reattach on board |
| 129.000 s | orphaned | Reattach on board |
| swelling more | moved | swelling more · 11.294 s |
| swirls coming in | moved | swirls coming in · 22.588 s |
| breathy slow entry | moved | breathy  slow entry · 45.176 s |
| continued | moved | continued · 67.765 s |
| basss | moved | basss · 79.059 s |
| 333 | moved | 333 · 121.412 s |
| swellbird | moved | SWELLbird · 135.529 s |
| 444 | moved | 444 · 146.824 s |
| 169.410 s | orphaned | Reattach on board |
| mysterious ukelele and child boie ending | moved | MYSTERIOUS ukelele and child boie ending · 203.294 s |

Timing/structure flags:

- No PEAK; inferred from score
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Adjacent authored surface worlds retained at 203.290 s after inferred subdivisions were removed.

### Eve

- Before boundaries: 0.000, 48.000, 84.000, 132.000, 177.000, 216.000, 264.000, 312.000.
- After boundaries: 0.000.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 10 retained; 0 re-anchored/moved/renamed; 9 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 48.000 s | orphaned | Reattach on board |
| 132.000 s | orphaned | Reattach on board |
| 199.000 s | orphaned | Reattach on board |
| 263.000 s | orphaned | Reattach on board |
| 84.000 s | orphaned | Reattach on board |
| 177.000 s | orphaned | Reattach on board |
| 216.000 s | orphaned | Reattach on board |
| 264.000 s | orphaned | Reattach on board |
| 312.000 s | orphaned | Reattach on board |

Timing/structure flags:

- No PEAK; inferred from score
- Fewer than 2 majors
- Outside selected render: END at 372.00s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Locator section 0.000–360.020 exceeds 90 s; no automatic split added.

### Atlya

- Before boundaries: 0.000, 43.640, 58.180, 87.270, 100.910, 109.090, 123.640, 145.450, 167.270, 182.500, 225.450, 247.270, 270.910, 305.450, 320.000, 363.640, 394.550.
- After boundaries: 0.000, 43.640, 58.180, 87.270, 100.910, 109.090, 123.640, 145.450, 167.270, 182.500, 225.450, 247.270, 305.450, 320.000.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 25 retained; 11 re-anchored/moved/renamed; 12 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 0.000 s | orphaned | Reattach on board |
| 45.000 s | orphaned | Reattach on board |
| 183.000 s | orphaned | Reattach on board |
| 367.000 s | orphaned | Reattach on board |
| 93.230 s | orphaned | Reattach on board |
| 142.850 s | orphaned | Reattach on board |
| 224.050 s | orphaned | Reattach on board |
| 270.660 s | orphaned | Reattach on board |
| 398.470 s | orphaned | Reattach on board |
| drums | moved | DRUMS · 43.636 s |
| 58.180 s | re-anchor | BREAK · 58.182 s |
| beak | moved | BEAK · 87.273 s |
| break1 | moved | BREAK1 · 100.909 s |
| floater | moved | FLOATER · 109.091 s |
| 44 | moved | 44 · 123.636 s |
| clearm | moved | clearm · 145.455 s |
| dropoff | moved | Dropoff · 167.273 s |
| viox | moved | VIOX · 225.455 s |
| wak | moved | wak · 247.273 s |
| 270.910 s | orphaned | Reattach on board |
| 305.450 s | re-anchor | BREAK · 305.455 s |
| 363.640 s | orphaned | Reattach on board |
| 394.550 s | orphaned | Reattach on board |

Timing/structure flags:

- Merged plain locator: RRR → DRUMS
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Locator section 320.000–429.090 exceeds 90 s; no automatic split added.
- Adjacent authored surface worlds retained at 305.450 s after inferred subdivisions were removed.

### AiMB

- Before boundaries: 0.000, 40.910, 87.270, 130.910, 163.640, 207.270, 218.180.
- After boundaries: 0.000, 87.270, 130.910, 163.640, 207.270, 218.180.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: unverified (no export endpoint).
- Cards: 10 retained; 5 re-anchored/moved/renamed; 4 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 34.000 s | orphaned | Reattach on board |
| 76.000 s | orphaned | Reattach on board |
| 202.000 s | orphaned | Reattach on board |
| 40.910 s | orphaned | Reattach on board |
| rreeee | moved | rreeee · 87.273 s |
| fixx | moved | FIXX · 130.909 s |
| cloudagainstartbeaity | moved | cLOUDAGAINSTARTBEAITY · 163.636 s |
| bassbreak | moved | BASSBREAK · 207.273 s |
| break1 | moved | break1 · 218.182 s |

Timing/structure flags:

- No PEAK; inferred from score
- Majors closer than 15 s
- Outside selected render: 44 at 272.73s
- Outside selected render: BREAKDOWN at 305.45s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Adjacent authored surface worlds retained at 87.270 s after inferred subdivisions were removed.

### Sa Pa

- Before boundaries: 0.000, 33.330, 53.330, 80.000, 106.670, 133.230, 146.670, 160.000, 200.000, 213.330, 240.000, 253.330, 280.000, 306.670, 320.000, 346.560, 386.670, 400.040, 426.670.
- After boundaries: 0.000, 53.330, 80.000, 106.670, 133.230, 146.670, 160.000, 200.000, 213.330, 240.000, 253.330, 280.000, 306.670, 320.000, 346.560, 386.670, 400.040.
- Manual starts retained: none.
- Tempo: single BPM (no tempo changes in ALS); export origin 0 quarter notes.
- Render/reference drift: 73329.0 ms against ALS loop range (export range not proven); this is a range mismatch flag, not a measured musical offset.
- Cards: 21 retained; 10 re-anchored/moved/renamed; 4 orphaned.

| Previous anchor | Result | New anchor/time |
| --- | --- | --- |
| 125.000 s | orphaned | Reattach on board |
| 284.000 s | orphaned | Reattach on board |
| 33.330 s | orphaned | Reattach on board |
| bell enteres, arping, pulsing increaisng | moved | bell enteres, arping, pulsing increaisng · 53.333 s |
| break | moved | break · 106.667 s |
| sparse, bothing but bell | moved | sparse, bothing but bell · 133.229 s |
| tensions | moved | tensions · 146.667 s |
| its a wall of noise, unsure where its gonna go | moved | its a wall of noise, unsure where its gonna go · 213.333 s |
| theme vuepad bass arrvies, mystery intensifies | moved | theme vuepad bass arrvies, mystery intensifies · 253.333 s |
| its getting louder | moved | its getting louder · 306.667 s |
| bells back in, major buildup happening | moved | bells back in, major buildup happening · 346.563 s |
| final bells before | moved | final bells before break · 386.667 s |
| with strings | moved | break with strings · 400.041 s |
| 426.670 s | orphaned | Reattach on board |

Timing/structure flags:

- No PEAK; inferred from score
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render/reference length differs by 73329.0 ms; verify export range and tail before trusting locator alignment.
- Adjacent authored surface worlds retained at 53.330 s after inferred subdivisions were removed.

## Render-loop timing measurements

The diagnostic observes the actual section blend after each render. It records the first actual rendered frame at or above 70%, along with the preceding frame interval. The delta includes frame cadence; no subframe precision is claimed. Audible ticks are scheduled against Web Audio shortly before each locator. Initial time-0 locators establish the opening look and have no preceding section crossing to measure (Eve has only this locator). Their initial commit is covered by the unit checks. These measurements test transition timing relative to the imported locator; they do not certify that an export origin matches the music.

| Track | Locator | Locator s | Visual 70% s | Δ ms | Frame interval ms | Observed blend |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Outhere | growing | 1.000 | 1.070 | 70.2 | 119.6 | 0.700 |
| Outhere | sun beauty | 17.000 | 17.029 | 28.9 | 107.7 | 0.700 |
| Outhere | voicebutsame | 41.000 | 41.064 | 63.8 | 109.6 | 0.700 |
| Kohnut Charm | blurry lights | 62.951 | 62.976 | 25.0 | 70.8 | 0.700 |
| Kohnut Charm | 3333 | 102.295 | 102.310 | 14.6 | 105.8 | 0.700 |
| Kohnut Charm | break with reality | 119.062 | 119.092 | 29.3 | 101.8 | 0.700 |
| Kohnut Charm | 12345 | 133.770 | 133.843 | 72.5 | 102.6 | 0.701 |
| Kohnut Charm | 4455 | 157.377 | 157.436 | 59.2 | 111.9 | 0.700 |
| Kohnut Charm | BEATUTY | 184.918 | 184.936 | 17.6 | 104.9 | 0.700 |
| Kohnut Charm | RELAESE THE SUN | 224.262 | 224.355 | 92.8 | 106.4 | 0.701 |
| Cloud Again | a bt more bangin | 62.951 | 62.994 | 42.8 | 117.0 | 0.700 |
| Cloud Again | voice | 94.426 | 94.473 | 46.3 | 101.9 | 0.700 |
| Cloud Again | getting weird | 133.770 | 133.858 | 87.6 | 107.1 | 0.701 |
| Cloud Again | 1 | 220.328 | 220.337 | 8.7 | 112.9 | 0.700 |
| Cloud Again | 5 | 260.176 | 260.218 | 42.1 | 63.0 | 0.700 |
| Cloud Again | 34 | 298.571 | 298.579 | 7.6 | 11.7 | 0.700 |
| Sometimes Rain++ | vox now, still moody, squealchy noise | 44.383 | 44.407 | 23.7 | 99.6 | 0.700 |
| Sometimes Rain++ | time change | 82.011 | 82.020 | 9.8 | 60.0 | 0.700 |
| Sometimes Rain++ | mainchorusbellscomein | 116.920 | 117.006 | 86.4 | 115.7 | 0.701 |
| Sometimes Rain++ | drums leave, best part of song prbablty | 151.904 | 151.912 | 7.4 | 54.7 | 0.700 |
| Sometimes Rain++ | bass arrives | 160.556 | 160.586 | 29.9 | 107.5 | 0.700 |
| Sometimes Rain++ | voices now | 169.283 | 169.323 | 40.1 | 62.9 | 0.700 |
| Sometimes Rain++ | bass and drumsback in | 186.738 | 186.834 | 95.7 | 120.8 | 0.701 |
| Sometimes Rain++ | fadeout | 247.829 | 247.861 | 32.1 | 140.8 | 0.700 |
| Roundy DN | swelling more | 11.294 | 11.315 | 21.2 | 69.4 | 0.700 |
| Roundy DN | swirls coming in | 22.588 | 22.692 | 104.0 | 118.8 | 0.701 |
| Roundy DN | breathy  slow entry | 45.176 | 45.267 | 90.5 | 115.8 | 0.701 |
| Roundy DN | continued | 67.765 | 67.824 | 58.9 | 115.8 | 0.700 |
| Roundy DN | basss | 79.059 | 79.095 | 36.4 | 64.3 | 0.700 |
| Roundy DN | 333 | 121.412 | 121.517 | 105.2 | 110.5 | 0.701 |
| Roundy DN | SWELLbird | 135.529 | 135.537 | 7.4 | 60.9 | 0.700 |
| Roundy DN | 444 | 146.824 | 146.900 | 76.6 | 108.2 | 0.701 |
| Roundy DN | MYSTERIOUS ukelele and child boie ending | 203.294 | 203.303 | 9.0 | 106.5 | 0.700 |
| Atlya | DRUMS | 43.636 | 43.656 | 19.8 | 57.1 | 0.700 |
| Atlya | BREAK | 58.182 | 58.288 | 106.5 | 109.6 | 0.701 |
| Atlya | BEAK | 87.273 | 87.361 | 88.3 | 110.7 | 0.701 |
| Atlya | BREAK1 | 100.909 | 100.925 | 15.5 | 63.5 | 0.700 |
| Atlya | FLOATER | 109.091 | 109.095 | 4.5 | 116.1 | 0.700 |
| Atlya | 44 | 123.636 | 123.665 | 28.9 | 48.0 | 0.700 |
| Atlya | clearm | 145.455 | 145.510 | 55.2 | 61.5 | 0.700 |
| Atlya | Dropoff | 167.273 | 167.334 | 60.9 | 110.2 | 0.700 |
| Atlya | kicks | 182.500 | 182.510 | 9.5 | 17.9 | 0.700 |
| Atlya | VIOX | 225.455 | 225.477 | 22.0 | 51.7 | 0.700 |
| Atlya | wak | 247.273 | 247.273 | 0.2 | 102.3 | 0.700 |
| Atlya | BREAK | 305.455 | 305.463 | 8.5 | 59.4 | 0.700 |
| Atlya | 43434 | 320.000 | 320.008 | 7.7 | 10.1 | 0.700 |
| AiMB | rreeee | 87.273 | 87.368 | 95.2 | 101.8 | 0.701 |
| AiMB | FIXX | 130.909 | 130.913 | 4.0 | 103.0 | 0.700 |
| AiMB | cLOUDAGAINSTARTBEAITY | 163.636 | 163.758 | 121.2 | 224.8 | 0.701 |
| AiMB | BASSBREAK | 207.273 | 207.328 | 55.6 | 105.9 | 0.700 |
| AiMB | break1 | 218.182 | 218.196 | 14.5 | 53.9 | 0.700 |
| Sa Pa | bell enteres, arping, pulsing increaisng | 53.333 | 53.358 | 24.3 | 109.2 | 0.700 |
| Sa Pa | bells alone now | 80.000 | 80.049 | 48.8 | 66.3 | 0.700 |
| Sa Pa | break | 106.667 | 106.722 | 55.4 | 65.2 | 0.700 |
| Sa Pa | sparse, bothing but bell | 133.229 | 133.312 | 83.0 | 104.9 | 0.701 |
| Sa Pa | tensions | 146.667 | 146.717 | 50.5 | 64.9 | 0.700 |
| Sa Pa | bass comes in, | 160.000 | 160.012 | 12.1 | 108.7 | 0.700 |
| Sa Pa | bells going mental | 200.000 | 200.087 | 86.7 | 109.2 | 0.701 |
| Sa Pa | its a wall of noise, unsure where its gonna go | 213.333 | 213.330 | -3.3 | 11.2 | 0.700 |
| Sa Pa | rain comes in, first sign of vupad | 240.000 | 240.036 | 36.2 | 60.8 | 0.700 |
| Sa Pa | theme vuepad bass arrvies, mystery intensifies | 253.333 | 253.369 | 35.3 | 112.7 | 0.700 |
| Sa Pa | vuethemevoice arrives and starts building slowly | 280.000 | 280.010 | 9.8 | 10.3 | 0.700 |
| Sa Pa | its getting louder | 306.667 | 306.673 | 6.5 | 108.7 | 0.700 |
| Sa Pa | basss arrives | 320.000 | 320.074 | 74.1 | 109.8 | 0.701 |
| Sa Pa | bells back in, major buildup happening | 346.563 | 346.590 | 27.0 | 56.4 | 0.700 |
| Sa Pa | final bells before break | 386.667 | 386.690 | 23.2 | 64.1 | 0.700 |
| Sa Pa | break with strings | 400.041 | 400.094 | 52.1 | 130.6 | 0.700 |

## Validation

- `MIX_PYTHON=/usr/local/bin/python3.11 npm test`: passed, 312/312 tests, including synthetic tempo automation, locator authority, card preservation/orphan persistence, seek-pure timing, reduced motion and private-note projection.
- `npm run check`: passed, 0 errors, 0 warnings (30 hints).
- `npm run build`: passed, 36 HTML pages; metadata, CSP, internal links, accessibility basics and PWA checks passed.
- `node scripts/check-locator-privacy.mjs`: passed; 63 private descriptions checked against public storyboards and dist. The synthetic sentinel test also covers stripping note fields before bundle emission.
- `LAB_URL=http://127.0.0.1:4360 node scripts/check-locator-browser.mjs`: passed AV cover start, mid-playback AV switching, the separate Tracks link, and all 67 non-initial locator crossings. Audio-only cover branching is unit tested; Vũ is currently the only listed album.
- Maximum observed first-frame delay: 121.2 ms; maximum measured frame interval: 224.8 ms in this headless browser capture. Every crossing met the first-frame bound, including storyboard rounding. This is render cadence, not evidence of export-origin drift.
- All 116 original cards retain their notes, statuses and non-anchor controls; 49 anchors moved/reconciled and 50 unmatched cards remain orphaned for explicit reattachment.
- Local Vũ bundles were rebuilt without regenerating design choices. Original private inputs are recoverable from `.local-tracks/locator-authority-before.json` and per-file last-good backups.
- Restart an older preview server after the authoring-schema change so its cached server modules accept persisted orphan metadata. The verified fresh preview is on port 4360.
- No push or deployment. `wip-page/` was not touched. Part 2 music reactivity and design decisions were not implemented.
