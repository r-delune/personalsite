# Vũ progressions — 29 November 2026

Implemented locally on the existing working tree. No commit, push or deployment. The selected recordings and Ableton sets are unchanged. **Outhere_DN2x_SAFECM261 remains the 56.0065 s partial export.**

## Verification

| command | result | evidence |
| --- | --- | --- |
| MIX_PYTHON=/usr/local/bin/python3.11 npm test | PASS — 324 tests | artifacts/progressions/tests.log |
| npm run check | PASS — 0 errors, 0 warnings (33 hints) | artifacts/progressions/check.log |
| npm run build | PASS — 55 pages; site, CSP and PWA checks | artifacts/progressions/build.log |
| node scripts/check-locator-privacy.mjs | PASS — 63 private description strings; recipes excluded | artifacts/progressions/privacy.log |
| LAB_URL=http://127.0.0.1:4360 node scripts/check-locator-browser.mjs | PASS — 68 render-loop crossings, all 9 tracks | .local-tracks/locator-timing-vu.json |
| node scripts/check-progression-browser.mjs | PASS — controls restored, 2 native-player joins | artifacts/progressions/browser-check.json |
| node scripts/check-progression-flip.mjs | PASS — 101 canvas samples, reduced-motion cut, Cloud rain .4 | artifacts/progressions/flip-check.json |
| node scripts/progression-sheets.mjs | PASS — 9 sheets / 77 midpoint frames (Sa Pa ending refreshed separately) | artifacts/progressions/index.json |
| npm run progressions | PASS — dry run, 0 changes | artifacts/progressions/progressions-dry.log |

The first test attempt hit the sandbox's local-port restriction; the permitted rerun passed. An initial browser timing attempt was invalidated by source hot reload and was rerun with stable sources. Final results below are the completed runs, not inferred successes.

123 original card notes retained; 7 protected cards byte-identical; 9 updated authoring files have last-good backups. The final dry run reports 0 changes. Existing poster/layout, worksheet and catalogue-edit implementation files were left alone. Check/build fixture side effects are removed from the working tree after verification. A one-line catalogue TypeScript cast repair addresses an existing check error caused by the populated album-order input; it changes no runtime catalogue data.

The timing harness accepts the first rendered frame crossing each locator (plus its rounding allowance). Observed render-loop deltas ranged from -0.36 to 171.51 ms. The largest delta coincided with a 181 ms render interval; this is **not** a claim that every displayed transition was within 50 ms. Export-origin warnings remain separate.

## Use

- `npm run progressions`: dry-run tables and warnings.
- `npm run progressions -- --write`: regenerate generated drafts with atomic last-good JSON writes.
- `npm run vu:update`: now superseded by Plan 38’s newest-set/render dry run. Apply explicitly with `-- --apply` (optionally `--only=<track-id>`); see CODEX-REVIEW-SCREEN.md. `npm run progressions -- --write` retains the selected sources.
- `/lab/storyboard?album=vu`: per-track progression, reverse and max stage; per-card role and override. Orphan/reviewed/manual/edited cards cannot receive generated overrides. Notes retain their existing controls.
- Contact sheet buttons render one desktop frame at each section midpoint to `artifacts/progressions/<slug>.png`. `node scripts/progression-sheets.mjs` renders the whole album.

## Decisions and field mapping

Decisions **D-140–D-143** are appended to DECISIONS.md. A–E assignments follow the checkout's full Plan 35 table, including Cloud Again maxStage 4, Atlya reverse and AiMB cover-held/x-ray.

| input | card | runtime |
| --- | --- | --- |
| rung | rung | existing arc light/chroma/streams |
| face / nextFace / strength | orchestration | private faceScore; off = zero-strength terrain pin |
| lines / W0–W5 | weather + orchestration.stage | existing line family, density/flow and section stream levels |
| rain / wind | rain + weather controls | existing particle rain; analytic rain stays workbench-only |
| mist / glow / behind | weather overrides / backlight | existing mist, line glow and solar backlight |
| palette | two resolved cover-tone hex colours | existing palette/role sampling; slow flip easing |
| camera / lead | pose / orchestration.lead | existing far/mid/close shots and air/key face light |
| signature / drop | progression.signature / hit | single PEAK signature and existing section hits |
| BUILD / FADEOUT | build flag / coda roles | existing section growth, weather speed, bounded glints and 10% light dip; ordered descent |


## Fallbacks and interpretation

- Plan 25 fractal zoom has not been promoted: D stage 4 uses vortex at .7 with the existing close shot. W0–W5 are resolved to existing weather families, wave density/flow and stream membership; this does not enable the unapproved Mandelbrot/wave renderer.
- BUILD uses the existing section-growth/flow drive and a scheduled arrival/gather with a lead of at most 40 seconds, the existing marker limit; it adds no new per-frame integrator. Cloud Again progression looks explicitly bypass the legacy rain-off exception; the rendered first-rain amount was 0.4.
- The pre-peak storm is heavy particle rain plus the vortex face; it does not fire an extra storm signature.
- Corona retains the renderer's existing soft-storm/limb fallback. E's pre-peak band uses the existing river/stream path without triggering the river signature. Stage 5 widens membership through that path, not a new particle trajectory.
- The maxStage cap applies to peak content too: Cloud Again peaks on stage 4 first rain (.4), face strength 1, and does not fire a storm signature. A capped stage's existing signature content is retained.
- BREAK BEAUTY retains the break role with the beauty overlay. The final section after the peak uses ending even if marked BREAK; explicit card overrides remain authoritative. Explicit override PEAK takes precedence over the marked/computed PEAK, reserving one peak. Numeric overrides deliberately replace the computed role and obey the cap.
- Drop hit strengths begin at .15, then .35/.55, capped at .65; coda hits are .15. With no break, explicit DROP or the section after BUILD starts the next colour cycle. Cycle colours persist until the next cycle, except explicit beauty warmth and the peak/ending treatment. Repeated stages change lead/mist/camera while retaining the cycle colour.
- Marker-only names have an empty stripped label; private anchors retain the uppercase marker words. The intentional zero-second opening is preserved when the first locator starts later. Persisted orphans require explicit reattachment.
- A one-section track cannot provide an opening, climb and separate peak. Eve's selected set has only NEW at 0 s; it receives the inferred peak look for that single section, with a warning. No automatic sections were invented. Marker typos such as BEATUTY, BEAK, BREAK1 and BASSBREAK are labels, not whole-word commands.

## Flip and photosensitivity

One shared scalar uniform, no render pass or per-frame allocation. Complement palette and masked effect brightness ease over 4.5 seconds. The planet body is never brightness-inverted, and zero-light pixels stay zero. Broad line radiance is capped after the flip; existing lightning is disabled in generated recipes. Reduced motion cuts directly at the locator.

Pure-function tests cover monotonic timing, seek purity and reduced motion. The rendered Roundy DN flip check sampled 101 canvas frames at 10 Hz while advancing native simulation at 60 Hz: maximum fraction of pixels changing by more than .1 linear luminance between samples was 0.03242, and 0 broad changes in any one-second window (25% area criterion). No full-frame flash was found in this sampled window. Reduced-motion uniform cuts were also checked in the renderer. This is a sampled regression check, not a full-album/device safety certification. [Evidence](artifacts/progressions/flip-check.json).

## Album handovers

The real Watch the album path was started from track 1 and its native audio was sought to the outgoing tails; the existing player performed the joins and four-second fades. Both requested joins completed without browser/shader errors. No handover tuning was applied.

- **Kohnut Charm → Cloud Again:** Kohnut's dark, hazy limb and relaxed exhale contours hand into Cloud's rain-free terrain opening. The opening is line-free; the existing light coupling keeps a strongly shadowed limb at the head. [Tail](artifacts/progressions/handover-1-tail.png), [head](artifacts/progressions/handover-1-head.png).
- **Cloud Again → Sometimes Rain++:** Cloud reaches its capped first-rain section, then its current ending recipe relaxes to drizzle/mist before the join. The join therefore carries the quiet ending into Sometimes Rain++'s opening, rather than holding peak rain across the cut. Retained for listening review as requested. [Tail](artifacts/progressions/handover-2-tail.png), [head](artifacts/progressions/handover-2-head.png).

[Browser control and handover evidence](artifacts/progressions/browser-check.json). Both the reverse setting and a card override were changed and restored through the UI; notes and selections were checked afterward.

## Roam Studio Python parser fixture port

Copy the changed `tests/fixtures/locator-grammar.json` plus these semantics:

- Added bass PEAK; drums leave BREAK; mixed-case sun bEaUtY; combined soft BREAK BEAUTY; prefix DROP bass; mid-label pad BUILD slowly; tail FADEOUT now; negative substrings breakwater/peakish/beautiful/drops/building/fadeouts; and ~ pad in.
- Existing == Drop 5 PEAK and == dRoP 3 pEaK now strip DROP too (empty labels, drop=true, intensity and peak retained). Bare PEAK is now a major boundary with empty label and peak=true; bare BREAK also has an empty stripped label. Every major publishes all six booleans, including false.
- Preserve marked plain locators through both the numeric/duplicate cleanup and eight-second merge. Keep both marked neighbours and warn, including within four seconds; unmarked explicit spacing validation remains strict. BEAUTY at the opening is valid, opening BREAK warns, multiple PEAK errors, and multiple FADEOUT warns/uses the first.
- The Python parser in the separate Roam Studio repository was not changed here.

## Per-track resolved tables

### Outhere · A

Selected: Outhere_DN2x_SAFECM261; duration 56.0065 s; maxStage 5; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 1.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| (opening) | 0.00 | stage | 1 | terrain → terrain | exhale W0 | 0 | #a0b4b1 / #af9a79 |
| growing | 1.00 | stage | 3 | veins → contours | exhale W2 | 0 | #b6d8d1 / #e3bd83 |
| sun | 17.00 | beauty | 5 | iridescence → iridescence | rivers W3 | 0.8 | #b6cfd8 / #dee383 |
| voicebutsame | 41.00 | peak | 6 | contours → contours | exhale W5 | 0 | #b6d8d1 / #e3bd83 |

Warnings:

- Merged plain locator: whistles → sun
- No PEAK; inferred from score
- Outside selected render: end at 56.00s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- No PEAK; inferred from score at 41.00s
- Selected Outhere_DN2x_SAFECM261 is a 56 s partial export; selection retained.

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/outhere-cm261-proposal.png) · 4 midpoint frames.

Timing: 3 measured locator crossings, Δ 43.13 to 141.84 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Kohnut Charm · B

Selected: kohnut charm (kohlanta)_cm26.; duration 306.8865 s; maxStage 5; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 5.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| the sun arrives | 0.00 | stage | 1 | night-lights → night-lights | exhale W0 | 0 | #5f7f7a / #a5946f |
| blurry lights | 62.95 | stage | 2 | night-lights → night-lights | exhale W1 | 0 | #70aba1 / #cbb686 |
| 3333 | 102.30 | stage | 3 | veins → veins | exhale W2 | 0 | #649fb7 / #cbda77 |
| with reality | 119.06 | break | 3 | night-lights → night-lights | off W0 | 0 | #64b7aa / #dabc77 |
| 12345 | 133.77 | stage | 4 | veins → veins | rivers W3 | 0 | #64b7aa / #dabc77 |
| 4455 | 157.38 | stage | 5 | contours → contours | rivers W4 | 0 | #64b7aa / #dabc77 |
| BEATUTY | 184.92 | peak | 6 | contours → contours | exhale W5 | 0 | #64b7aa / #dabc77 |
| RELAESE THE SUN | 224.26 | ending | 1 | terrain → terrain | exhale W0 | 0 | #5f7f7a / #a5946f |

Warnings:

- Merged plain locator: fasaer → 3333
- Merged plain locator: NbEAKE → BEATUTY
- No PEAK; inferred from score
- Majors closer than 15 s
- Outside selected render: 342 at 306.89s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- No PEAK; inferred from score at 184.92s

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-1073.png) · 8 midpoint frames.

Timing: 7 measured locator crossings, Δ -0.36 to 151.34 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Cloud Again · C

Selected: cloudagain_cm26_safe; duration 306.8865 s; maxStage 4; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 5.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| begijnning keyboard riff - space stabs, meloncholic+ reflective | 0.00 | stage | 1 | terrain → terrain | off W0 | 0 | #8f9eb0 / #bdb5aa |
| a bt more bangin | 62.95 | stage | 2 | terrain → terrain | off W0 | 0 | #8f9eb0 / #bdb5aa |
| voice | 94.43 | stage | 3 | terrain → terrain | wake W2 | 0 | #88b7b7 / #c1a6a6 |
| getting weird | 133.77 | stage | 4 | terrain → terrain | wake W2 | 0.4 | #88b7b7 / #c1a6a6 |
| 1 | 220.33 | stage | 4 | terrain → terrain | wake W2 | 0.4 | #8889b7 / #c1c1a6 |
| 5 | 260.18 | peak | 4 | terrain → terrain | wake W2 | 0.4 | #88b7b7 / #c1a6a6 |
| 34 | 298.57 | ending | 1 | terrain → terrain | off W0 | 0.2 | #74808d / #9c968d |

Warnings:

- No PEAK; inferred from score
- Outside selected render: 33 at 421.51s
- Outside selected render: 5 at 456.39s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render/reference length differs by 294345.5 ms; verify export range and tail before trusting locator alignment.
- No PEAK; inferred from score at 260.18s

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/site-188666117.png) · 7 midpoint frames.

Timing: 6 measured locator crossings, Δ 47.90 to 153.01 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Sometimes Rain++ · C

Selected: sometimes rain++_dn1_SAFE; duration 271.7779 s; maxStage 5; reverse false. Tempo: ALS tempo automation. Persisted orphan cards: 7.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| moodywithadrum | 0.00 | stage | 1 | terrain → terrain | off W0 | 0 | #73a0ac / #a6adc7 |
| vox now, still moody, squealchy noise | 44.38 | stage | 1 | terrain → terrain | off W0 | 0 | #6783b8 / #aa9fce |
| time change | 82.01 | stage | 2 | terrain → terrain | off W0 | 0 | #73a0ac / #a6adc7 |
| mainchorusbellscomein | 116.92 | stage | 3 | terrain → terrain | wake W2 | 0 | #67b89d / #9fc2ce |
| drums leave, best part of song prbablty | 151.90 | stage | 3 | terrain → terrain | wake W2 | 0 | #6783b8 / #aa9fce |
| bass arrives | 160.56 | stage | 4 | terrain → terrain | wake W2 | 0.4 | #67b89d / #9fc2ce |
| voices now | 169.28 | stage | 5 | vortex → vortex | wake W4 | 0.9 | #67b89d / #9fc2ce |
| bass and drumsback in | 186.74 | peak | 6 | contours → contours | wake W5 | 0 | #67a7b8 / #9fa9ce |
| (opening) | 247.83 | ending | 1 | terrain → terrain | off W0 | 0.2 | #607a81 / #8b90a5 |

Warnings:

- No PEAK; inferred from score
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- No PEAK; inferred from score at 186.74s

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/site-188631895.png) · 9 midpoint frames.

Timing: 8 measured locator crossings, Δ 19.77 to 171.51 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Roundy DN · D

Selected: roundy123_dn1; duration 237.1918 s; maxStage 5; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 3.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| swelling | 0.00 | stage | 1 | terrain → terrain | off W0 | 0 | #c19c74 / #947566 |
| swelling more | 11.29 | stage | 1 | terrain → terrain | off W0 | 0 | #d2ce63 / #9e905c |
| swirls coming in | 22.59 | stage | 2 | contours → contours | exhale W1 | 0 | #c19c74 / #947566 |
| breathy slow entry | 45.18 | stage | 2 | contours → contours | exhale W1 | 0 | #d2ce63 / #9e905c |
| continued | 67.76 | stage | 3 | veins → bands | exhale W2 | 0 | #c19c74 / #947566 |
| basss | 79.06 | stage | 3 | veins → bands | exhale W2 | 0 | #d2ce63 / #9e905c |
| 333 | 121.41 | stage | 4 | vortex → vortex | exhale W3 | 0 | #c19c74 / #947566 |
| SWELLbird | 135.53 | stage | 5 | cells → x-ray | exhale W4 | 0 | #6399d2 / #5c889e |
| 444 | 146.82 | peak | 6 | contours → contours | rivers W5 | 0 | #d29c63 / #9e725c |
| MYSTERIOUS ukelele and child boie ending | 203.29 | ending | 1 | terrain → terrain | off W0 | 0 | #977d61 / #685b54 |

Warnings:

- No PEAK; inferred from score
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- No PEAK; inferred from score at 146.82s

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/site-188666104.png) · 10 midpoint frames.

Timing: 9 measured locator crossings, Δ 26.55 to 154.40 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Eve · E

Selected: eve (Seoul); duration 360.0195 s; maxStage 5; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 9.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NEW | 0.00 | peak | 6 | contours → contours | rivers W5 | 0 | #827bae / #d480a1 |

Warnings:

- No PEAK; inferred from score
- Fewer than 2 majors
- Outside selected render: END at 372.00s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Only one section: opening and peak cannot be distinct; add locators in the selected set.
- No section starts after 50%; inferred PEAK uses the section spanning the midpoint
- No PEAK; inferred from score at 0.00s
- Locator section 0.000–360.020 exceeds 90 s; no automatic split added.

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-726.png) · 1 midpoint frames.

Timing: 0 measured locator crossings: no nonzero locator crossing to measure. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Atlya · B

Selected: atlya2_dn_mycm; duration 429.0873 s; maxStage 5; reverse true. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 12.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| (opening) | 0.00 | stage | 5 | contours → contours | rivers W4 | 0 | #79a2b4 / #a1c4a1 |
| DRUMS | 43.64 | stage | 5 | contours → contours | rivers W4 | 0 | #79a2b4 / #a1c4a1 |
| (opening) | 58.18 | break | 5 | night-lights → night-lights | off W0 | 0 | #79b4ab / #b1c4a1 |
| BEAK | 87.27 | stage | 4 | veins → veins | rivers W3 | 0 | #79b4ab / #b1c4a1 |
| BREAK1 | 100.91 | stage | 4 | veins → veins | rivers W3 | 0 | #79b4ab / #b1c4a1 |
| FLOATER | 109.09 | stage | 3 | veins → veins | exhale W2 | 0 | #79b4ab / #b1c4a1 |
| 44 | 123.64 | stage | 3 | veins → veins | exhale W2 | 0 | #79b4ab / #b1c4a1 |
| clearm | 145.45 | stage | 2 | night-lights → night-lights | exhale W1 | 0 | #79b4ab / #b1c4a1 |
| Dropoff | 167.27 | stage | 2 | night-lights → night-lights | exhale W1 | 0 | #79b4ab / #b1c4a1 |
| kicks | 182.50 | stage | 1 | night-lights → night-lights | exhale W0 | 0 | #79b4ab / #b1c4a1 |
| (opening) | 203.64 | peak | 6 | contours → contours | exhale W5 | 0 | #79b4ab / #b1c4a1 |
| VIOX | 225.45 | coda | 4 | veins → veins | rivers W3 | 0 | #79b4ab / #b1c4a1 |
| wak | 247.27 | coda | 2 | night-lights → night-lights | exhale W1 | 0 | #79b4ab / #b1c4a1 |
| (opening) | 305.45 | break | 1 | ripples → ripples | off W0 | 0 | #79b48b / #c4c4a1 |
| 43434 | 320.00 | ending | 1 | terrain → terrain | exhale W0 | 0 | #6a8581 / #939e8a |

Warnings:

- Merged plain locator: RRR → DRUMS
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- Locator section 320.000–429.090 exceeds 90 s; no automatic split added.

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-982.png) · 15 midpoint frames.

Timing: 14 measured locator crossings, Δ 1.81 to 151.71 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### AiMB · D

Selected: NIMAH GONE_dn_creep_dn3; duration 250.9061 s; maxStage 5; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 4.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MYSTEERIOUS AND OMINOUS | 0.00 | stage | 1 | terrain → terrain | off W0 | 0 | #c59f7c / #bc8172 |
| rreeee | 87.27 | stage | 2 | contours → contours | exhale W1 | 0 | #c59f7c / #bc8172 |
| FIXX | 130.91 | stage | 3 | veins → bands | exhale W2 | 0 | #c59f7c / #bc8172 |
| cLOUDAGAINSTARTBEAITY | 163.64 | stage | 5 | x-ray → x-ray | exhale W4 | 0 | #6ca3d5 / #62b6cc |
| BASSBREAK | 207.27 | peak | 6 | contours → contours | rivers W5 | 0 | #d59e6c / #cc7862 |
| break1 | 218.18 | ending | 1 | terrain → terrain | off W0 | 0 | #9e8166 / #916a60 |

Warnings:

- No PEAK; inferred from score
- Majors closer than 15 s
- Outside selected render: 44 at 272.73s
- Outside selected render: BREAKDOWN at 305.45s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render length has no verified export endpoint; 50 ms alignment is unverified.
- No PEAK; inferred from score at 207.27s

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-229.png) · 6 midpoint frames.

Timing: 5 measured locator crossings, Δ 4.61 to 145.01 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

### Sa Pa · A

Selected: AMBO_X1s21_cm26_SAFE; duration 453.3290 s; maxStage 5; reverse false. Tempo: single BPM (no tempo changes in ALS). Persisted orphan cards: 4.

| section | time | role | stage | faces | lines | rain | palette |
| --- | --- | --- | --- | --- | --- | --- | --- |
| building ambient, pules | 0.00 | stage | 1 | terrain → terrain | exhale W0 | 0 | #a19573 / #66898f |
| bell enteres, arping, pulsing increaisng | 53.33 | stage | 1 | terrain → terrain | exhale W0 | 0 | #c3d37e / #6f92c3 |
| bells alone now | 80.00 | stage | 1 | terrain → terrain | exhale W0 | 0 | #d38f7e / #6fc3a1 |
| (opening) | 106.67 | break | 1 | terrain → terrain | exhale W0 | 0 | #d3bd7e / #6fb8c3 |
| sparse, bothing but bell | 133.23 | stage | 2 | terrain → terrain | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| tensions | 146.67 | stage | 2 | terrain → terrain | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| bass comes in, | 160.00 | stage | 2 | terrain → terrain | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| bells going mental | 200.00 | stage | 2 | terrain → terrain | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| its a wall of noise, unsure where its gonna go | 213.33 | stage | 3 | veins → contours | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| rain comes in, first sign of vupad | 240.00 | stage | 3 | veins → contours | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| theme vuepad bass arrvies, mystery intensifies | 253.33 | stage | 3 | veins → contours | exhale W2 | 0 | #d3bd7e / #6fb8c3 |
| vuethemevoice arrives and starts building slowly | 280.00 | stage | 4 | contours → contours | rivers W3 | 0.8 | #d3bd7e / #6fb8c3 |
| its getting louder | 306.67 | stage | 4 | contours → contours | rivers W3 | 0.8 | #d3bd7e / #6fb8c3 |
| basss arrives | 320.00 | stage | 4 | contours → contours | rivers W3 | 0.8 | #d3bd7e / #6fb8c3 |
| bells back in, major buildup happening | 346.56 | stage | 5 | x-ray → x-ray | rivers W3 | 0.8 | #d3bd7e / #6fb8c3 |
| final bells before | 386.67 | peak | 6 | contours → contours | exhale W5 | 0 | #d3bd7e / #6fb8c3 |
| with strings | 400.04 | ending | 1 | terrain → terrain | off W0 | 0 | #a19573 / #66898f |

Warnings:

- No PEAK; inferred from score
- Majors closer than 15 s
- Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.
- Render/reference length differs by 73329.0 ms; verify export range and tail before trusting locator alignment.
- No PEAK; inferred from score at 386.67s

[Contact sheet](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/draft-cf7edf2db44c.png) · 17 midpoint frames.

Timing: 16 measured locator crossings, Δ 7.14 to 126.20 ms. These measure visible commit against imported locator time, not the correctness of an unconfirmed Ableton export origin.

