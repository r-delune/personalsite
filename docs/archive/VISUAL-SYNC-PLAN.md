# Music-synchronised visuals: test plan

4 November 2026. Plan for Brian’s report of irregular jumps and weak musical correspondence. Brian’s revised approach is to use an existing track and its matching Ableton Live Set, with locators authored in Live. The synthetic-project outline below is an optional fallback.

## Outcome

Every noticeable visual change should have an audible reason. Quiet passages should remain alive without generating surprise camera moves, colour changes or bursts. A repeated playback of the same passage should give the same musical timing.

## What the code currently establishes

These are investigation targets, not a completed diagnosis of every reported jump:

- The director, section hits and signatures read the native music position. Camera transitions also use performance time; rotation, drift, shimmer, flow and some fades integrate frame delta. This mixes persistent musical state with history-dependent presentation.
- Section hits deliberately bypass the final smoothing filter and can change radius, exposure, dust, sparkle and atmosphere together. A correctly timed hit can therefore still look like a sudden scene jump.
- Several visual families can operate together: arrangement state, journey framing, hits, rhythm, inscriptions, signatures and surface worlds. Their combined output needs tracing, rather than judging each in isolation.
- Legacy rhythm fallback can infer accents from rising edges of 4 Hz score samples. Those samples are suitable for broad dynamics, not precise drum timing. Higher-resolution onset data and authored beat timing already have a separate path.
- Adaptive quality and late data are additional sources to distinguish from musical events.

## First test: an existing Ableton project

Pick a project Brian can readily open, preferably a fixed-tempo track with a clear build, breakdown and return. Use the exact arrangement represented by the playback audio. Add approximately 6–10 plainly named locators at meaningful changes: Intro, Drums in, Bass in, Build, Break, Return, Outro. Place them on the audible event, including an off-grid event when intentional; the importer must preserve their authored positions.

The first test needs the saved .als and a matching audio export. Stems are optional later. Prefer an export starting at bar 1; otherwise record the exact export start so beat positions can be aligned with audio time. An old master and a revised arrangement must not be treated as a matching pair merely because their names match.

Read the actual project before generalising the importer. Extract tempo, meter and locator positions/names into a small review table showing bars/beats and playback seconds. Detect tempo automation or unsupported timing and flag it; do not silently use a single BPM for a changing-tempo arrangement. Start with a fixed-tempo example.

For the prototype, use locator boundaries as the authored structural truth, retain the fixed-camera baseline and trace every large parameter change. Give each selected cue one bounded approach/landing/release, then listen to loops around those cues. Markers establish musical timing; jump tracing still establishes why a parameter moves abruptly.

## Optional pipeline integration, after the test succeeds

- An opt-in local mapping associates a track/audio version with its .als and export origin. Tracks without a mapped project retain their existing workflow.
- A build-time importer writes a compact metadata sidecar with tempo/meter, labelled musical positions, resolved seconds and provenance. The browser consumes the existing score/storyboard format; it does not load the Live Set.
- Reuse the current cue/storyboard pipeline. Explicit saved visual edits take precedence over imported structural cues; imported cues take precedence over automatic structural guesses for that opted-in track. Tempo and beat origin from the matching project are authoritative for that import.
- Locator names describe the music. A small reviewed mapping assigns visual intent; names do not have to encode shader effects or settings. Default behaviour is a restrained section change, not a burst on every locator.
- Validate audio identity, duration, export offset and import freshness. Tie generated results to the audio hash, project hash and importer version; retain the last valid result when an import is rejected.
- Initially run import explicitly. Automatic rescanning and wider Live-version/tempo-map support are later conveniences justified by real use.

## Prototype

Build a dev-only sync lab using the existing renderer and native audio transport. Isolate it from production behaviour. Start with a fixed seed, fixed quality, fixed camera and the exact same audio file used to prepare the score. Use authored timing first; automatic detection is a later comparison.

### 1. Trace the jumps

Add a small diagnostic view and a preallocated frame journal containing:

- Native audio time, visual sample time, frame interval and quality.
- Active cue ID, source, confidence and envelope phase.
- Camera centre/radius, exposure, motion, palette/world and the applied hit/signature channels.
- Seek, pause, buffering, item-change and data-readiness events.

A “mark jump” control records the current music time and preserves surrounding frames. Every abrupt change must be attributable to an event or control transition. Separate a frame stall from a change in visual parameters.

### 2. Establish one clock

Use native audio time for musical targets, phase and cue envelopes. Derive beat/bar phase from the authored tempo and export origin; do not restart it when a section or effect changes. Use wall time only for interruption handling such as a short seek handoff or pause fade, never to decide that a new musical event has occurred.

Persistent states reconstruct from the playhead. Seeking should restore the appropriate state without replaying its entrance. Pausing holds that state and fades transient accents; buffering holds it. Continuous music-driven motion should use a deterministic phase/integral prepared from the score rather than accumulating differently after different playback paths.

Check audible/display alignment against the test’s isolated kicks. If the playback device needs an offset, expose a labelled calibration control, default zero; do not hide timing problems with arbitrary delays or new smoothing.

### 3. Add one visual voice at a time

1. **Rhythm:** only local brightness/glints on the known kick/accent times. No camera or radius changes.
2. **Dynamics:** a slow, bounded response to energy/bass level, independent of listener volume and mute.
3. **Phrases:** one authored approach → landing → settle at the build, breakdown and return. No automatic gestures competing with it.
4. **Camera:** only after the first three feel correct; one controlled move across an authored phrase, no camera impulses on ordinary beats.
5. **Worlds and signatures:** introduce one family at a time, only at explicitly marked musical passages, with one event owning each landing.

Give the musical roles simple meanings. A kick does not need to move the entire planet. Bigger changes belong to phrases and arrangement changes; not every detected energy edge deserves a gesture.

### 4. Listening and A/B review

Provide baseline / rhythm only / rhythm + dynamics / authored phrases / full prototype switches, plus short loops around each transition. Keep camera and quality settings constant during comparisons. The visual inspector can be hidden while listening.

Brian marks: noticed, early/on-time/late, musically motivated, too abrupt, distracting. Record the cue/time beside each observation. First review the chosen existing track with authored Live locators, then a second contrasting track if the result is promising.

### 5. Production integration

Only transfer combinations that pass the listening review. Route their final controls through one conductor with explicit ownership and priority. Retire competing legacy paths for those controls rather than stacking another smoothing layer on top. Preserve the existing palette, text protection, reduced-motion and rendering budgets.

Re-enable adaptive quality last and confirm that it changes detail smoothly without resetting phase, pose or cue state. Recheck late data, pause, buffering and repeated seeks using the same loops.

## Acceptance

- Every large visual change has a named cue and an audible musical reason.
- No unannounced pose, radius, colour or world change during steady passages.
- Instrumented cue landings occur within one rendered frame of their authored audio-clock time; actual audible alignment is also checked on the playback device.
- Replaying or seeking to a passage reconstructs the same settled musical state and continuous phase; entrance accents do not replay on seek.
- No accumulation of timing drift across the complete test.
- Known offbeat accents remain offbeat; coarse energy edges do not masquerade as precise percussion.
- Brian prefers the result with the inspector hidden.

## Next step

The first prototype uses `electrocratloe10_cm26.als` and the matching `giggin/electrocratloe10_cm26.mp3` render (211.87915 seconds). The project contains a constant 145 BPM and six locators. Export origin is provisionally bar 1; audible alignment still needs listening confirmation.

Private extraction, audio analysis, provisional cue mappings, hashes, preparation script and browser verification are in `.local-tracks/ableton/electrocratloe10_cm26/`. The existing local cache serves a 6-marker storyboard: no automatic moments, surface worlds, signature, or journey climax. The initial low-strength, hit-free mapping proved imperceptible in listening. Revision 2 adds one explicit hit at each exact locator (no inferred hits or anticipatory inhale), stronger marker weights, and a down-hit hush for LIGHTS OFF. Locator names remain in the sidecar; their visual interpretations are provisional. All section shots use the same pose. A dev-only `?camera=fixed` switch locks the final camera uniforms, including after hit application. `?inscriptions=0&seed=26&quality=1` removes text events and stabilises the comparison.

Listen using `/unreleased?camera=fixed&inscriptions=0&seed=26&quality=1#giggin`, then choose Demo beside `electrocratloe10_cm26`. This is a scoped local experiment, not a general ALS importer or the complete single-clock/jump-tracing implementation above. Running `local:analyze` will replace this experimental storyboard; the private preparation script can restore it while its project/audio hashes still match.

Next: Brian marks audible alignment and whether each response fits. Add jump tracing and resolve remaining clock conflicts before broadening the ingestion pipeline.

## Percussion and motion follow-up

Removed the rhythm responder's unconditional BPM pulse: known tempo alone no longer generates visible accents. Removed the shader term that rescaled the entire dust field on every rhythmic accent. Detected attacks still drive glints and illumination; explicit authored cue hits retain their separate waves. This addresses two identified contributors, not a claim that every source of jumpiness is resolved.

The current spectral-flux onset list is not a percussion classifier. Private `percussion-map.py` / `percussion-map.json` extract candidate clip coverage from named drum/snare/cymbal/kick tracks and their groups. For this project the union leaves candidate gaps at 105.931–112.552 and 160.552–171.310 seconds, assuming the export starts at bar 1. These are gaps in selected arrangement clip coverage, not confirmed drum-free passages; one snare has mute automation, audio clips can contain silence, MIDI loops can have rests, and other tracks may contain percussion. No unverified coverage map is wired into the renderer.

For reliable test-track percussion gating, analyse a percussion-only bounce with the same export origin and duration as the master, then use it to produce a smooth presence envelope and actual hit times. A reviewed project-track map can supplement it. Mixed-audio estimates should carry confidence and distinguish unknown from absent. Fade rhythmic activity over a short musical window while retaining immediate local hit accents; keep ambient flow continuous in drum-free passages.

## Simpler next visual experiment

Prioritise locator-led sustained states before percussion classification or additional stems. Existing master + ALS + locators are sufficient for this test. First give each section a deliberate particle/globe palette, blended over roughly one to two beats and held until the next locator. Stable per-particle cohorts distribute the palette without random reassignment or reseeding. Palette, motion intent and framing are independently authored controls, not guesses from locator text.

Then introduce smooth changes in particle flow direction (falling, suspended, rising), preserving positions and continuous trajectories when changing direction. Bias the rising state towards the later build rather than changing the field on every beat. Add a bounded late-song zoom driven by a slow amplitude envelope and authored section limits; fixed-camera comparison remains available. Restore front-face glow as a held section state. Review colour alone before combining direction, glow and framing. Seeking must reconstruct held colour/glow/direction/zoom states without requiring an entrance burst.

Only after this version is musically convincing should we consider a percussion-only export, video/night-side detail or a general catalogue importer. Do not require stems for the locator/palette workflow.

## Implemented section-state prototype, revision 3

The electro test now includes optional per-section `look` controls: a pair of colours, signed vertical flow speed, streaming cohort amount and front-face glow. Seven authored looks follow the six exact locators. SPARKLES develops blue falling streams, LIGHTS OFF settles into dim violet, CRESCENDO develops warm rising streams and strong textured face illumination, and the final section eases to teal/lavender. Cue hits are empty again; sustained states carry this experiment. Existing storyboards without looks retain their original rendering.

Flow displacement is the analytic integral of smoothly blended velocity, sampled from native playback time. Reversals preserve position phase; seeks reconstruct the held palette/glow/stream state. Static particle seeds select the stream cohort; wrapped streams fade at their ends, stay behind the globe and respect exclusions. No extra draw pass or geometry is introduced. Reduced motion disables stream displacement while retaining colour/glow.

Animated inscriptions prefer a safe right-hand region and right-align within the selected rectangle on narrow screens. The placement bug that treated descendants of hidden/inert page content as live obstacles is fixed. Use `inscriptions=1` in the preview: earlier test URLs explicitly disabled all inscriptions. Native-playback desktop (1440) and phone-width (390) browser checks and images are in the private test folder; they confirm section palette differences, the sign of rendered flow-phase progression and right-hand title placement. General renderer integrated drift/spin clocks and full performance/battery validation remain separate work.

## Monica3: second authored track and rare organic background

Imported the 145 BPM `monica3.als` and matching `giggin/monica3.mp3` (410.488125 seconds). All 16 exact locator times, including off-grid points, define section states; six selected markers add restrained structural gestures within the 6 KiB storyboard budget. Private source hashes, timings, mapping/preparation script and actual playback verification live in `.local-tracks/ableton/monica3/`. Bar-1 origin is assumed and still needs Brian's listening alignment confirmation.

An optional `look.background` amount defaults to zero and is explicitly authored, never automatically scheduled. For Monica3 only, epic breakdown (277.280 seconds) fades into a full organic green/teal field over eight seconds; back into chorus (317.793 seconds) fades it out over eight seconds. The moon and ordinary particles recede together. Existing particle title inscriptions can remain legible. The field reuses the body pass with two spatial noise samples and fixed fine grain, moving on the native audio clock; paused playback holds it and reduced motion uses a static texture. There is no video asset, new geometry, or additional draw pass. Rendering cost/physical-phone performance is not certified.

Native playback checks on desktop and phone widths confirm the field at 292 seconds and the returned globe at 330 seconds, with no shader errors. Separate synthetic checks cover midpoint fade values and opt-out. Existing electro looks keep their original default background amount of zero. The local catalogue now refreshes its cached index when the analysis manifest changes, so newly prepared files can appear on reload.

## Listening correction: preserve the globe during Monica3's breakdown

Brian found the full organic replacement around 4:42 too severe and empty-looking. Revision 4 reduces the authored background to 0.22, uses blue/lavender rather than olive/green, and retains face glow at 0.35 with a small suspended dust cohort. The globe remains the focal point. This supersedes the earlier full-background treatment for Monica3; the renderer's explicit full-replacement capability is still available for future approved sketches. Surface material variety should be restrained and preserve depth, particle identity and continuous phase; see the expanded taste/texture guidance in VISUAL-SYSTEM-SPEC.md. The known stream-wrap continuity defect remains unresolved and is not fixed by this art adjustment.
