# Visual director implementation and verification

Plan A is implemented locally on the existing working tree. The director and inscriptions share the existing rendering passes; no audio clock, render pass, fullscreen buffer, stem analysis or catalogue ingestion was added. Expanded gain limits are **not approved or enabled**. The review toggle is development-only: `/sky?gesture-budget=1`.

## Behaviour

`prepareDirector` builds ordered gesture windows and persistent arrangement state once per loaded item. `directorAt` and `directorStructure` fill caller-owned storage using the native playback position; repeated clock positions produce identical outputs. A seek suppresses windows already under way, including build anticipation, while section texture and arrangement state reconstruct immediately and the existing output/camera smoothing retains the landing-polish behaviour. A played climax is not replayed after a backward seek. Pausing fades gesture presence. Late-loaded data suppresses past transients.

The director replaces the active marker reaction path, including anticipation, arrival bloom, ripple-on-turn and persistent layers/drop/band state. The prior implementation remains behind the development `?director=0` comparison. Continuous instrument analysis still supplies its existing timbral channels; onset cohorts duck under a different hero. Inscription assembly suppresses glint showers and ducks other transient channels.

Additive v1 fields are optional and validated. The 132 regenerated storyboards fit below 6 KiB. Every item with three or more sections has at least two characters. Relative energy/variance/band evidence is in `artifacts/director/classification.log`, rather than the delivered files. Release identity is the album href when available, retaining a coherent ±.10 seeded texture offset across an album. Trusted layer beat grids enable pulse hints; metadata BPM alone does not imply confidence.

Dense masters exposed an existing detector blind spot: Ehten’s high band was already above the old absolute entry gate. Bounded relative normalization (refusing to amplify a band range below .15) now identifies the high entry at 25.88 seconds and gather/release around 72 seconds. Existing detector tests remain green. Moments remain musical evidence, rather than being inserted on a timer to make the variety report pass.

## Final character and gesture settings

| Character | Wind | Turbulence | Contour | Aurora | Grain |
|---|---:|---:|---:|---:|---:|
| still | .15 | .05 | .55 | .35 | .20 |
| flowing | .45 | .25 | .35 | .45 | .30 |
| driving | .75 | .70 | .15 | .30 | .50 |
| bright | .50 | .35 | .25 | .80 | .25 |
| deep | .35 | .45 | .60 | .20 | .45 |

Neighbouring sections differ in character or a texture coordinate by ≥.25. Act amplitudes: intro .60, rise .85, peak 1, release .75, outro .50. A section containing the peak takes peak priority even when it is the last section.

| Event | Gesture | Attack / hold / release | Cooldown |
|---|---|---|---:|
| high entry | glint cohort, scatter | .08 / .4 / 1.2 s | 3 s |
| low entry | limb swell, travelling pressure ring | .25 / .6 / 2.5 s | 6 s |
| mid entry | cover-colour ribbon | .6 / 1.5 / 3 s | 8 s |
| build | cubic inward gather, wind, contours, small dolly | whole lead | 8 s per landing pair |
| landing | radial gust and bloom | .06 / .2 / 2 s | 8 s |
| breakdown | settle, widen, desaturate 15%, ease back | 1.5 / until next arrival / 2 s | — |
| section | texture crossfade and existing pose | min(.35 × section length, 6 s), or build lead | — |
| peak | existing climax, once per item | 8 s | once |

Amplitude is strength × confidence × act × mix mood weight. The strongest channel is the hero; other channels duck to 35%. Events within two seconds of an authored section boundary merge rather than adding a cut. Surface wind uses the tangent-projected existing curl and fades at the silhouette; dust uses the existing two curl octaves. Body contours reuse terrain height and derivatives. Quality below .5 disables contours and attenuates motion. Reduced motion renders a static section tint and captions, with no new wind, contour motion, displacement or gust.

## Review tools and gain proposal

`/sky` contains a character/gesture timeline, build ramps, playhead, live meters, eight solo buttons and five texture overrides. `?director=0|1` compares the marker paths; `?gesture-budget=0|1` compares the proposed transient headroom. `?quality=1|.75|.5|.25|.125` locks the development quality tier for matched probes; normal use retains the governor.

D-DIRECTOR-BUDGET-001 explicitly **needs Brian’s approval**. Its optional ≤3-second slots start at least eight seconds apart. Total sparkle and rim gains reserve .14/.30 continuously and admit .56/.25 burst headroom, limiting maxima to +70%/+55%. The eight-second bounds are .14 + .56×3/8 = .35 and .30 + .25×3/8 = .39375. The test checks sliding windows. This proves the gain-control bound, not a photometric average of every pixel. The default retains D-070 limits. Review the silent before/after Ehten clips before deciding whether to enable the proposal.

## Variety and remaining review

`npm run visuals:variety -- --save` writes per-item character count, gesture rate, longest gap, gesture window counts and measured hero seconds. Longest gap uses the union of gesture windows and section crossfades, including sustained settles, rather than counting only marker instants.

Current report: **132 items; eight with fewer than two characters; 28 gaps over 45 seconds**. All eight single-character cases are mixes with one authored section. These flags remain visible in `artifacts/director/variety.json`; they are **not certified as genuinely static pads**. Some mixes lack source masters/confirmed chapters; other flagged songs need musical review. The strict catalogue-wide no-gap acceptance criterion therefore remains open. No invented chapter, instrument label or periodic fake arrival was added to conceal it.

## Verification and evidence

- 140 unit tests passed in the 2 November follow-up; Astro check reported zero errors; production build and site/PWA checks passed. Final logs are under `artifacts/director/`.
- Browser verification uses real catalogue score/storyboard files replayed silently through the same lab bridge and renderer. Captures are not audio recordings.
- The initial quality-governed GPU probe is retained as `quality-governed-probe.json`. It is invalid for a cost comparison because tiers/counts differed. Exploratory fixed-quality measurements are in `verification.json` and `multi-context-fixed-probe.json`; the stable isolated comparison is in `channel-profile.json`; they must not be conflated with Brian’s earlier approximately 8 ms interactive measurement.
- Four reference tracks, per-character stills and a contact sheet are in `artifacts/director/`. Video files exist, but duration validation found most direct-WebGL captures truncated. They must be regenerated before judging the proposed budget.

### Stable GPU comparison

At 1527×851 CSS pixels, DPR 2, fixed quality 1, 247,000 points and the same Ehten score position (60 seconds), the final isolated same-context probe measured:

| Mode | Median GPU ms |
|---|---:|
| Full director weather | 8.299 |
| Wind/turbulence disabled | 8.287 |
| Contours disabled | 8.213 |
| All section texture channels zero | 8.311 |
| Legacy marker path | 8.454 |
| Full director weather, repeated | 8.208 |

All held approximately 60 fps. There is **no observed added cost above 1 ms** in this stable passage. Negative differences indicate measurement noise, not a speedup. Previous repeated-seek/multi-context probes ranged from 8–36 ms in both modes and are retained rather than presented as valid deltas. These stable measurements verify a representative passage, not a worst-case guarantee for every track, text exclusion layout, quality tier or hero overlap.

A three-second Chrome allocation sample (512-byte sampling interval) found no allocations attributed to `directorAt`, `directorStructure` or `applyDirector`. The summary is in `captures.json`. This supports the code inspection; it is not a mathematical guarantee about engine internals or the entire existing scene runtime.

### Captures

The four references are Ehten, M4Lday, Sepia and Push, selected across different releases for quiet/glassy, deep and driving passages. See the [contact sheet](artifacts/director/contact-sheet.png). Existing before/after, gather/release and solo video files are **not valid review evidence**: most contain less than one second of video despite six seconds of recording time. The capture script now copies into a 2D canvas and stops stream tracks explicitly, but regeneration is blocked by the automatic-approval account usage limit. These are silent renderer replays. Subjective recognisability and the flagged catalogue gaps still need listening review; the report does not silently mark them passed.


## 2 November follow-up

The workspace subsequently gained section-hit and focus/orbit changes (D-085/D-086). The timing samples above describe their recorded revision, not a certification of all later changes. Combined director + section-hit + inscription budgets must be measured together. See `docs/archive/EXPERIENCE-REVIEW.md` for the current issues, evidence and rare chorus-break proposal. Menu/dock dismissal fixes passed the full test, check and production build; browser re-verification remains blocked by automatic approval review's account usage limit.
