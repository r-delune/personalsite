# Preparation inventory — 2 November 2026

Local only; excluded from upload. Based on the working tree, including pre-existing
uncommitted implementation. Roadmap checkboxes are planning history, not acceptance
proof. “Done” below describes code/document presence unless verification is stated.
No product work was performed during preparation. Paths identify the existing
implementation surface; no future file names are prescribed.

Headless: **yes** = code/data assertions possible with offline dependencies and
fixtures; **partially** = browser/host/device or human acceptance also required;
**needs media/devices/host** = the named acceptance cannot be established offline.
Conditional ideas without code are “not started”, irrespective of trigger state.

| ROADMAP item | Status and evidence | Files / existing surface | Headless Linux with fixtures |
|---|---|---|---|
| Persistent player refinement D-084 | Done in code; responsive visual acceptance separate | `src/components/player/{Dock,OrbitPlayhead}.tsx`, `player.css`, `tests/player-redesign.test.ts` | Partially |
| Phase 2 app | Partly done; home/catalogue/CV/transitions/bridge exist; writing publication paused | `src/pages/`, `src/lib/{navigation,stage-bridge,content}.ts`, `src/lab/writing/` | Partially |
| Before implementation review | Done as recorded D-032–D-034 | `SPEC.md`, `DECISIONS.md` | Yes (documentation) |
| M1 visual prototype | Partly done; routes/fixture/player/scene exist; acceptance pending | `src/pages/`, `src/components/stage/`, `scripts/verify-visual.mjs` | Partially |
| M2 listening proof | Partly done; native engine/resume/time links/Media Session implemented; device and both-host proof outstanding | `src/lib/{player,listening-state}.ts`, `scripts/check-media.mjs`, `tests/listening.test.ts` | Needs media/devices/host for acceptance |
| M3 catalogues/pages | Partly done; music/mixes/work/about implemented; writing is lab-only | `src/pages/`, `src/lab/writing/`, `src/content/` | Partially |
| M4 real content/ship | Partly done; catalogue snapshot, production checks and deployment scripts exist; overall ship acceptance unverified | `src/content/`, `scripts/check-*.mjs`, `.github/workflows/deploy.yml` (excluded) | Needs media/devices/host |
| Mobile now-playing sheet | Not started in current D-084 design; in-place details instead | `src/components/player/{Dock,Player}.tsx`, `player.css` | Partially |
| OffscreenCanvas renderer | Not started; current runtime owns rendering on main thread | `src/components/stage/{runtime,scene}.ts` | Partially (GPU measurements) |
| Additional motion library | Not started; CSS/native transitions in current code | `package.json`, `src/lib/navigation.ts`, `src/styles/motion.css` | Partially |
| Gain-envelope click mitigation | Not started; native audio path retained | `src/lib/player.ts` | Needs audio/devices |
| Idle frame-rate throttle | Partly done; idle/quality governors exist; idle battery-benefit acceptance not established | `src/components/stage/{runtime,coupling}.ts`, `tests/visual.test.ts` | Partially |
| Live feed at build time | Partly done; explicit sync fetches/projects/verifies; normal build reads snapshot, no schema/cache-fallback contract | `scripts/{sync-showcase,showcase,prepare-fixture}.mjs`, `src/content/showcase.json` | Partially; live host required |
| schema_version | Not started; publication projection does not propagate/version schema | `scripts/showcase.mjs`, `tests/showcase.test.ts` | Yes (synthetic contracts) |
| Rebuild on publish | Not started; manual deployment workflow exists, no Roam publish hook integration | `.github/workflows/deploy.yml` (excluded), `LAUNCH.md` | Needs host |
| Cross-links to productions by track id | Not started; current links point to this site's album routes | `src/lib/catalogue.ts`, `src/pages/music/[slug].astro` | Partially |
| Multi-scene runtime | Not started as specified; existing poses share current scene | `src/components/stage/{runtime,scene,storyboard}.ts` | Partially |
| Immersive mode | Partly done; focus/uiMode exists in single-scene implementation | `src/lib/ui-mode.ts`, `src/components/player/Player.tsx`, `src/styles/listening.css` | Partially |
| Per-item scene timelines | Partly done; clock-driven storyboards/markers exist, multi-scene registry absent | `src/components/stage/storyboard.ts`, `scripts/build-storyboards.mjs` | Partially |
| Productions runtime as scene | Not started; no imported productions renderer | `src/components/stage/` | Needs host/media plus visual review |
| Per-song storyboard playground | Partly done; `/sky` has song selection, director/signature/section-hit previews and a timeline; `/cues` has cue editing, beat snapping, save/revert and signature overrides. `/lab` has a silent clock. No unified silent per-song inspection workflow or explicit effect-visibility diagnosis is established. Visual acceptance remains unproven. | `src/lab/{sky,cues,lab,director-panel}.ts`, `src/components/stage/runtime.ts`, `scripts/development-sections.mjs` | Partially; state/edit persistence and software-rendered capture can be checked offline, perceptual/audio/GPU acceptance needs the Mac |
| Rhythmic effects and musical legibility | Partly done; beat/seek envelopes, optional instrument onsets, moment detection and section-hit generation/runtime exist. Their presence is not evidence that each effect is assigned, fires or reads clearly in each song. Real-audio musical/perceptual acceptance remains unproven. | `src/components/stage/{coupling,layers,director,section-hits,runtime,scene}.ts`, `scripts/{moments,section-hits}.mjs`, `tests/{layers,moments,section-hits,signatures}.test.ts` | Partially; timing/state/limits with synthetic evidence are checkable, musical sync and GPU cost need real audio/hardware |
| Visual scores for releases | Partly done; checked-in per-track scores exist; R2-by-audio-hash/Roam publishing not established | `public/data/tracks/*.score.json`, `scripts/build-storyboards.mjs` | Partially |
| Authored mix cues | Partly done; confirmed chapter parsing and storyboard markers exist; specific veil/swell/hush front-matter contract absent | `src/lib/tracklist.mjs`, `scripts/{prepare-mixes,build-storyboards}.mjs` | Yes for contracts; audio review separate |
| Per-release tint lab | Partly done; cover-derived palettes drive stage, specific accent-2 experiment not established | `scripts/build-storyboards.mjs`, `src/components/stage/runtime.ts`, `src/styles/tokens.css` | Partially |
| Visual ledger | Not started; named ledger file absent | `ROADMAP.md` (records intended ledger) | Yes (document only) |
| Optional live analysis | Not started as public default; native audio/precomputed scores retained; lab analyser exists | `src/lib/player.ts`, `src/lab/analyse.ts` | Needs audio/devices |
| Richer score features | Partly done; instrument-layer loading and score bands exist; adequacy remains a visual question | `src/components/stage/layers.ts`, `scripts/analyze-mix.py`, `tests/layers.test.ts` | Partially |
| Per-scene beat pulse | Partly done; current scene has beat/section modulation, not multi-scene support | `src/components/stage/{coupling,section-hits}.ts` | Partially |
| Tracklist template from score | Done in code; proposals kept distinct from confirmed chapters | `scripts/mixes/{ingest,review}.mjs`, `src/lab/cues.ts`, `tests/mix-ingest.test.ts` | Yes; real benchmark separate |
| Import older tracklists | Partly done; nine referenced text tracklists exist; completeness/authenticity not verified by prep | `inputs/mixes/*/tracklist.txt`, `src/content/mixes.json` | Partially (needs notes/source) |
| Batch ingest | Done in code; synthetic real-encode/idempotency/failure guards pass | `scripts/mixes/`, `scripts/mix-ingest.mjs`, `tests/mix-ingest.test.ts` | Yes with FFmpeg/Python; real masters separate |
| Five mix moods | Done in code/data; assignments, chapter poses and lab selector present | `src/components/stage/moods.ts`, `src/content/mixes.json`, `src/lab/sky.ts` | Partially |
| Remaining mix audio/real cue benchmark | Partly done; one mix has provenance/derived assets; remaining masters and ≥70% benchmark not verified | `src/content/mixes.json`, `scripts/evaluate-mix-cues.mjs`, `public/data/` | Needs audio/masters |
| Mix podcast RSS | Not started; existing XML route is not a mix-enclosure podcast | `src/pages/[feed].xml.ts`, `src/content/mixes.json` | Yes (synthetic feeds) |
| Mix filters/sort | Not started; static catalogue listing | `src/pages/mixes/index.astro`, `src/lib/catalogue.ts` | Partially |
| Loudness policy | Partly done; ingest derivative policy/measurement exists, site-wide policy acceptance absent | `scripts/mixes/ingest.mjs`, `tests/mix-ingest.test.ts` | Needs audio for acceptance |
| Own-stack play analytics | Not started; no Functions/D1 implementation | `src/lib/player.ts`, `package.json` | Partially; host required |
| Contact sheet/visual verify scripts | Done in code; capture reliability still open in experience review | `scripts/{visual-contact-sheet,verify-visual,director-contact-sheet,verify-director}.mjs` | Partially; browser needed |
| Command palette | Not started; existing menu navigation | `src/lib/navigation.ts`, `src/layouts/Shell.astro` | Partially |
| Generated per-page OG images | Partly done; default social image generator exists, per-page Satori pipeline absent | `scripts/generate-social.mjs`, `public/social/default.png`, `src/layouts/Shell.astro` | Yes (assets); visual review separate |
| /now | Not started; no page | `src/pages/` | Yes |
| Running detail | Not started as a detail/results section; biography mention only | `src/pages/about.astro` | Partially; supplied facts required |
| Cookieless visitor analytics | Not started; no analytics integration | `src/layouts/Shell.astro`, `package.json` | Partially; host required |
| Offline/PWA listening | Partly done; browsing worker/cache implemented and checked, audio deliberately excluded | `src/pwa/`, `scripts/{build-pwa,check-pwa}.mjs`, `tests/pwa.test.ts` | Partially; real listening/devices required |
| CMS | Not started; file-based content | `src/content.config.ts`, `src/content/` | Partially |
| Spec v1.2 consolidation | Done as recorded D-026–D-031 | `SPEC.md`, `DECISIONS.md` | Yes (documentation) |
| Spec v1.1 review gaps | Done as recorded D-020–D-025; acceptance distinct | `SPEC.md`, `DECISIONS.md` | Yes (documentation) |
| M0 reconciliation | Done as recorded; canonical docs exist | `SPEC.md`, `DECISIONS.md`, `ROADMAP.md` | Yes (documentation) |

## Experience review: open or verification-pending findings

| Finding | Status and evidence | Files / existing surface | Headless Linux with fixtures |
|---|---|---|---|
| Outside-menu dismissal browser recheck | Partly done; pointer intent implementation and unit test exist; browser acceptance pending | `src/lib/{menu-dismiss,navigation}.ts`, `scripts/verify-menu-dismissal.mjs`, `tests/navigation.test.ts` | Yes with installed browser; touch devices separate |
| Player touch/details | Done in code/unit coverage; experience review records fixed | `src/lib/player-disclosure.ts`, `tests/player-redesign.test.ts` | Partially (touch) |
| Lab controls browser recheck | Partly done; scroll styles and verification script exist | `src/lab/lab.css`, `scripts/verify-lab-controls.mjs` | Yes with installed browser |
| Inscription GPU budget | Partly done; inscriptions/profiling implemented, ≤0.3ms not proven | `src/components/stage/{inscriptions,inscription-targets,scene}.ts`, `scripts/measure-inscriptions.mjs` | Needs representative GPU/devices for acceptance |
| Combined hero budgets | Partly done; director/section hits implemented; combined bounds not accepted | `src/components/stage/{director,director-apply,section-hits,runtime,scene}.ts`, `scripts/profile-director-channels.mjs` | Partially; GPU/captures required |
| Director capture reliability | Partly done; capture code changed, fresh valid-duration captures unverified | `scripts/{verify-director,director-contact-sheet}.mjs` | Partially; browser/ffprobe required |
| Musical variety gaps | Partly done; report generator exists; post-section-hit listening review outstanding | `scripts/visuals-variety.mjs`, `scripts/director-score.mjs`, `public/data/storyboards/` | Partially; listening requires audio |
| Wind/exclusion cost | Partly done; existing protection/wind implementation and profiling scripts, isolated improvement not established | `src/components/stage/scene.ts`, `scripts/profile-director-channels.mjs` | Needs GPU measurements |
| Later reveals | Partly done; timed director windows exist, desired tuning not accepted | `src/components/stage/{director,scene}.ts`, `scripts/director-score.mjs` | Partially; audio/visual review |
| Rare chorus/globe-break | Not started; proposal only, no named light-break implementation | `docs/archive/EXPERIENCE-REVIEW.md`, `src/components/stage/{director,scene}.ts` | Needs authored cues/audio/visual/GPU acceptance |

## Verification boundary — completed follow-up

Final archive: 568 files, 6,465,460 bytes. On Linux aarch64 (Debian Bookworm),
Node 24.22.2, pnpm 10.5.2, Python 3.11 + NumPy/SciPy and FFmpeg:

- Fresh frozen dependency installation passed with registry access.
- A second fresh unzip installed from the preloaded cache with Docker networking disabled.
- All **146 tests** passed with zero failures/skips.
- Type checking passed: zero errors/warnings, 10 hints.
- Production build, content/site/PWA checks passed (36 HTML pages).
- Development home returned HTTP 200 with the checked-in catalogue.

No browser download was needed by the default suite. Separate browser/GPU,
phone/audio and host acceptance remain as recorded above. Linux amd64 was not
executed. Empty offline machines require preinstalled tools and a matching
package cache; neither node_modules nor caches are included in the source zip.

Concurrent signature code and its tests are other-session work, not preparation.
The rare authored chorus/light-break proposal remains distinct from those
storm/rain/river signature families. See PREP-REPORT.md for audit findings,
metadata stripping, archive hash and exact commands.

The later licence/contact follow-up added MIT locally and in the archive, reserved
creative-content rights in README, replaced archived CV contacts and layout
LinkedIn URLs with placeholders, and omitted the CV PDF/optional download field.
The live/source CV, PDF and layout remain unchanged. Fresh frozen-cache install,
146 tests, type check and production build passed again in network-disabled Linux.
No candidate task was implemented; no commit or push was made.

The archive was refreshed after the playground/rhythmic-effects planning additions. Offline frozen install, 146 tests, check, build and development-home HTTP 200 passed again. See PREP-REPORT.md for the current hash and evidence paths.
