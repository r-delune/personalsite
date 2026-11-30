# Smooth camera, titles and touch — plan 46

Implemented Parts A–C in separate commits. Public visual shuffle and the newer dock, Vũ preview, notes and steady-rain fixes are preserved. The user's later push/deploy instruction supersedes NEXT's older local-only rule; publication follows plan 47.

## Camera audit

| Source | Previous behavior | Final owner |
| --- | --- | --- |
| Route and section poses (`poseFrom`/`poseTo`) | 0.9 s browse; 2.4 s entering; 11 s shots, cubic ease-in-out; HIT could select cubic ease-out | CameraRig final spring |
| Mood shot and transition | 11–26 s shot, 7–15 s transition, interpolated pose | CameraRig final spring |
| Far/mid/close; closeup/tiny/orbit device camera | device clock anticipatory smoothstep; radius presets .22–2.4; section clock could snap | Endpoints feed CameraRig |
| `cameraStrength`, `cameraJourney`, `cameraDrop` | exponential approach 1.2 s, mood shot/9 or 2 s, 2 s; 0.5 s mode blend | Targets only; no final write |
| Marker layer/drop scale and angle | 2 s exponential approach | Final framing spring; DROP/PEAK framing held |
| Particle states, beyond-globe/horizon scenes | section mix multiplied radius/centre after earlier pose easing | Final target includes scene endpoint |
| Per-world camera scale | direct radius multiplier after devices | Included before final spring |
| Album entry/exit | album boundary envelope lerped final centre/radius | Included before final spring; track switches retain velocity |
| Seek and storyboard section click | reconstruction could set the native-clock pose | Explicit two-second spring retarget |
| Track change | controller/adapter handoff | Same persistent CameraRig; no reset |
| Cloud Again override | hard radius clamp | Removed |
| Depth of field | BEAUTY envelope directly enlarged far dust | Focus axis, minimum two-second pull |
| Pointer, drag, tilt | six-pixel tiny parallax | Focus-only damped steering axes in CameraRig; browse retains tiny parallax |

Normal distance settles over six seconds, ten for changes above 30%; position over four, focus over two. Analytic critical damping retains velocity and prevents crossing a target. Framing targets less than twelve seconds apart hold; reversals within twenty seconds hold. Event lighting/particles remain independent. Explicit dev-only fixed-camera and readback calibration bypasses are excluded from playback.

## Measured boundaries

Camera-only probes invoke the final draw adapters, not the earlier draft pose. Every section boundary is sampled at 60 Hz, beginning twelve seconds before the boundary and ending twelve seconds after. Distance is absolute log-radius delta; position is half the NDC centre displacement. Limit: 0.4% per frame. Seek warmup is excluded from this normal-playback limit. Detailed local results: `.cache/smooth/{before,before-public,after}/camera.json`.

| Track | Profile | Before maximum distance/frame | After maximum distance/frame | After position/frame |
| --- | --- | ---: | ---: | ---: |
| Outhere | Desktop | 1.1281% | 0.2100% | 0.0654% |
| Kohnut Charm | Desktop | 2.6980% | 0.0973% | 0.0000% |
| Sometimes Rain++ | Desktop | 1.1281% | 0.0973% | 0.0000% |
| Cloud Again | Desktop | 0.6151% | 0.0973% | 0.0000% |
| Roundy DN | Desktop | 2.6980% | 0.0973% | 0.0000% |
| Eve | Desktop | 2.3583% | 0.2100% | 0.0654% |
| Atlya | Desktop | 1.8712% | 0.0973% | 0.0000% |
| AiMB | Desktop | 47.2267% | 0.1384% | 0.0654% |
| Sa Pa | Desktop | 104.9822% | 0.3000% | 0.0000% |
| Ehten | Desktop | 1.6865% | 0.0000% | 0.0000% |
| Enrose | Desktop | 2.8116% | 0.3000% | 0.1163% |
| Left For | Desktop | 1.5233% | 0.1939% | 0.1972% |
| Outhere | Phone | 1.1281% | 0.2100% | 0.0654% |
| Kohnut Charm | Phone | 2.6980% | 0.0973% | 0.0000% |
| Sometimes Rain++ | Phone | 1.1281% | 0.0973% | 0.0000% |
| Cloud Again | Phone | 0.6151% | 0.0973% | 0.0116% |
| Roundy DN | Phone | 2.6980% | 0.0973% | 0.0000% |
| Eve | Phone | 2.3583% | 0.2100% | 0.0654% |
| Atlya | Phone | 1.8712% | 0.0973% | 0.0000% |
| AiMB | Phone | 47.2267% | 0.1228% | 0.0654% |
| Sa Pa | Phone | 104.9822% | 0.3000% | 0.0115% |
| Ehten | Phone | 1.6865% | 0.0000% | 0.0000% |
| Enrose | Phone | 2.8143% | 0.1337% | 0.1238% |
| Left For | Phone | 1.5233% | 0.1902% | 0.1537% |

## Title and controls

The same 6,144/3,072-glyph cohort forms the title and smaller artist, moves through a 2.7-second quintic easing to a safe bottom-left caption rectangle, then persists. It dims to 62% when the HUD sleeps. Mix chapter inscriptions retain their previous lifetime. Later lyric cues use caption fallback while a track title owns the cohort. A track change fades the old cohort in place before the next assembly, avoiding a second point pass; the two assemblies are sequential rather than overlapping. Reduced motion uses the static caption. Plan 47 subsequently extends the hold, adds album/year and changes placement/progress.

Focus pointer/drag/tilt steer at most four degrees and 2% framing, settling in 1.5 seconds; an eight-second idle or pointer leave slowly recentres. Near dust and rain move more than the body. A soft local shader displacement parts mist, attracts embers/rising, and excludes title grains. Touch listeners are passive and skip controls; existing double-tap navigation remains intact. Reduced motion disables steering.

## Evidence and validation

- `.cache/smooth/before/boundary-{1,2,3}.webm`: the three worst original boundaries (all Sa Pa); `boundary-4.webm` additionally records the worst Cloud Again boundary. Matching after clips use the same native times.
- `.cache/smooth/after/title-desktop.webm`, `title-phone.webm`: twenty-second title recordings; `pointer.webm`: fifteen seconds of steering.
- `.cache/smooth/after/title-*-{centre,corner}.png` and `runtime.json`: rendered title, forward/backward seek retention, phone drag, orbit bound, idle return and reduced-motion assertions all passed, with no shader/browser errors.
- 391 tests passed; Astro check: zero errors/warnings (39 hints). Production media: all 121 published MP3s and all published mixes verified for MIME/range seeking.
- Whole-stage desktop GPU medians measured 11.65 ms idle and 11.72 ms steering; CPU submission median 0.20 ms, cadence approximately 60 Hz. These are local Chrome measurements, not device guarantees.
- A conservative all-state component probe found two desktop combined particle/rain cases above 2 ms. The private desktop point ceiling was lowered from 0.30 to 0.24; final component results and release checks are recorded below.
- The expanded catalogue exceeded the offline budget. Cover/large image assets above 32 KiB now use the existing runtime image cache; the 3 MiB precache ceiling remains enforced. No audio is precached.

Final acceptance: all sixteen component cases pass. Worst combined particle + rain: 1.422 ms desktop / 1.314 ms phone. Raw queries: `.cache/smooth/after/component-cost.json`. Production build passed: 2.97 MiB precache (3,109,886 bytes), 58 pages; locator privacy (65 descriptions) and held-content checks (13 IDs / 12 media URLs) passed. Final rerun: 391/391 tests; zero check errors/warnings. Matching four after boundary clips are complete.
