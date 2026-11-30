# Framing, colour, titles and calm arrivals — plan 47

Implemented A–H after completing plan 46. The newer dock controls, notes fix, Vũ dev preview, Cloud Again rain and enabled public shuffle are retained. Parts have separate commits; final measured fixes are a further verification commit. The user's later push/deploy instruction supersedes the older local-only rule in NEXT. No private notes or Vũ media enter the production build.

## Framing and colour

Every radius target is reduced by 10%, then bounded to 62% of the shorter viewport side. No oversized close-up exception is used. Camera position reserves a stable empty column: right-hand globe on desktop, higher globe on phones. Pointer orbit changes the perspective, not the diameter. The final camera still uses plan 46's single spring.

| Framing | Original radius, desktop | Final diameter / shorter side, desktop | Final diameter / shorter side, phone |
| --- | ---: | ---: | ---: |
| Far/device 0 | .68 | 61.2% | 62.0% |
| Mid/device 1 | .95 | 62.0% | 62.0% |
| Close/device 2 | 1.40 | 62.0% | 62.0% |
| Tiny/device 3 | .22 | 19.8% | 24.75% |
| Large/device 4 | 2.40 | 62.0% | 62.0% |
| Story pose 0 | .74 | 62.0% | 62.0% |
| Story poses 1–3 | 1.18–1.92 | 62.0% | 62.0% |
| Story pose 4 | .38 | 34.2% | 50.6% |
| World scale, album handover, horizon/distant scenes | multiplied target | ≤62.0% | ≤62.0% |

Device phone radii include the existing portrait scale before the new cap. The pure framing test covers all device radii, world scales and both aspect ratios. The all-section browser probe's largest actual diameter was 62.0000%.

The atmosphere rim has its own section palette: three-second fades, 0.6 seconds on DROP/PEAK. Adjacent ordinary targets differ by at least 25° in the renderer's HSL space; protected BEAUTY/PEAK colours retain their priority. The old role palette no longer masks the rim's section colour. The body has a warm twilight band, two differently scaled drifting tonal fields, reused noise-gradient relief, offset cloud shade, reflected dark-limb accent and two-colour terrain variation.

Nine before/after still pairs cover three sections each in Cloud Again, Kohnut Charm and Eve. These are visual comparisons, not pixel-difference tests: the review helper was corrected to advance final camera adapters during non-rendering warmups. Raw local stills and sample times are in `.cache/framing/{before,after}/evidence.json`.

![Three tracks, three section views, before and after](.cache/framing/comparison.png)

## One title and a quiet progress line

One GPU glyph cohort introduces the title in clear sky away from the planet and controls. It fully forms, holds for eight seconds (about twelve seconds from song start), then travels for 2.7 seconds into a fixed corner. Artist, album and release year use the same Geist Variable weight, case and .02em spacing, at smaller size. Album-specific metadata survives shared track IDs. Reduced motion uses the same static caption. The dock is hidden during focus; duplicate story captions and visible production section numbers are suppressed. Section announcements remain available to assistive technology.

The focus seek line is 160–240 px wide beneath that column, with a matching elapsed/total clock. It wakes on pointer/touch/focus, fades in over .4 seconds, sleeps after three seconds, and fades out over 1.2 seconds. Hover/focus retains visibility. The range remains keyboard/screen-reader accessible and section snapping is retained. There is no viewport-edge progress line and browse does not mount focus progress at all.

Desktop and phone checks passed with ongoing playback across projects, about, music, mixes, writing and home, starting from an album page. Focus seeking stayed inside the viewport, faded to opacity zero, then returned on keyboard focus. The desktop dock is measured against the active page column and uses two rows wholly inside the sidebar (the projects example ends 24 px before the artwork column) and page endings reserve dock clearance. Screenshots and geometry: `.cache/framing/after/layout/`.

## Arrival and transition audit

| Channel | Final transition |
| --- | --- |
| Whole scene, idle → track / track → track | Eight-second smooth compositor blend from the previous rendered state; clock waits for playback. Interrupted arrivals preserve the currently visible blend. |
| Camera | Plan 46 spring, retained velocity; six/ten-second distance, four-second position, two-second focus/seek; targets bounded by A. |
| Particle states | Two to five seconds; finish within the section; skip state changes in sections shorter than two seconds. IDs switch on the locator, with continuous semantic contribution. Public shuffle uses the same sampler. |
| Surface synth recipes | Three-second fade out, replace ID/seed at zero, three-second fade in. |
| Atmosphere techniques | Same three-second fade on each side of the discrete choice. Rain remains a separate contribution. |
| Device gains | Minimum two-second envelope; flip retains 2.25 seconds. Device void changes gain rather than replacing a lit particle-state ID. |
| Body faces / surface worlds | Face IDs/enabled changes fade through zero over three seconds per side; strength and scan mix are smoothed over three seconds. Existing authored surface-world envelopes remain. |
| Rain / weather | Existing native weather/device fades, plus a three-second final backdrop smoother. Cloud Again cannot decrease during continuous playback. |
| Themes | Two-second entry and up-to-three-second exit before the section end or the next mark; signatures shorter than four seconds are skipped. |
| Beyond-globe scenes | Six-second scene mix; final bounded camera target uses its own spring. |
| Rim colour | Three seconds; explicit .6-second DROP/PEAK exception. |
| HIT/kick light and shockwave | Small local light/warp/particle events; no camera cut or full-frame flash. |

An arrival uses a half-resolution snapshot and one capture draw on track change, then one texture read in the existing compositor. It holds the outgoing rendered image rather than running a second live scene for eight seconds; this avoids doubling the renderer's frame cost. The old title area fades before the next title assembles. Surface/atmosphere discrete changes fade through zero rather than evaluating two expensive fields simultaneously.

The 60-Hz semantic test compares actual contributions per state/device/face/theme, rim colour and surface mood, not raw shader IDs or resetting mix counters. It covers all nine Vũ tracks plus Ehten, Enrose and Left For, on both profiles. It caught the short-section residual, early state-ID switch, forced-void replacement, lit face replacement and unsmoothed rain; all were corrected.

| Track | Desktop max channel contribution/frame | Phone max channel contribution/frame |
| --- | ---: | ---: |
| Outhere | 2.5081% | 2.5081% |
| Kohnut Charm | 3.6578% | 3.6578% |
| Sometimes Rain++ | 4.7602% | 4.7602% |
| Cloud Again | 2.4725% | 2.4725% |
| Roundy DN | 3.2011% | 3.2011% |
| Eve | 3.0428% | 3.0428% |
| Atlya | 2.4229% | 2.4229% |
| AiMB | 2.3918% | 2.3918% |
| Sa Pa | 2.7666% | 2.7666% |
| Ehten | 0.5447% | 0.5447% |
| Enrose | 0.8124% | 0.8124% |
| Left For | 0.8124% | 0.8124% |

The largest camera distance change was 0.1949%/frame; largest position change 0.0853%/frame, below the 0.4% limit. Raw results: `.cache/framing/after/camera/camera.json`, `transitions.json`, `transitions-public.json`.

Nine final-canvas luminance runs cover arrivals and reference boundaries at 30 rendered Hz, 240 frames each. Largest whole-frame mean linear luminance change: 0.004775; largest area changing by more than .10 linear luminance between samples: 1.367%. Both are below the enforced .05 mean / 25% area limits. This sampled check is evidence against large-area flashes, not an exhaustive photosensitivity certification. Raw samples: `.cache/framing/after/brightness.json`.

## Discovering the visuals

A six-second soft dock glow and “Visuals” label appears once per session; after manual focus exit, the next track can show the cue again. The peeking globe brightens gently and its exposed stage area opens visuals while playing. On eligible desktop browse pages, twenty seconds without pointer, key or scroll activity starts a three-second fade into focus. Any input returns the previous page over .6 seconds. Manual exit opts out for the session.

Phones/tablets, reduced motion, hidden tabs, paused playback, open menus/dialogs, visible/focused form fields and editing-tool routes cannot auto-enter. Vũ keeps immediate focus entry. Policy tests cover every guard. Public DROP/PEAK roles use native markers/section acts when private cues are absent. The actual-browser cue, idle entry, input return and manual opt-out passed without browser errors. The full UI recording is `.cache/framing/after/discovery/cue-and-idle.webm`; stills and assertions are alongside it.

## A living face, within budget

The existing height field advects with a persistent, section-dependent clock. Bass increases domain warp by up to 30%; kicks gently open the twilight light in DROP/PEAK; hats affect softened tiny glints; HIT/DROP drives a 2.7-second radial warp; lead adds a drifting tint and pads vary cloud shade. Break depth is .12 and DROP/PEAK .8. No new noise octave or full-screen pass is introduced for H.

Paired body-only GPU queries, interleaved on/off in the same context:

| Profile | Median added face GPU cost | Budget |
| --- | ---: | ---: |
| Desktop | 0.0381 ms | 0.5 ms |
| Phone profile | 0.0000 ms | 0.8 ms |

The phone delta was negative within query noise; it is reported as no measurable increase, not a speedup. Profiles are local Chrome viewport tiers on this Mac, not a physical-phone benchmark. Raw pairs: `.cache/framing/after/living-cost.json`.

Before/after ten-second break and drop clips for Kohnut Charm and Eve are in `.cache/framing/{before,after}/{kohnut-charm,eve}-{break,drop}.webm`.

| Profile | Whole-stage GPU idle / steering | Median CPU idle / steering |
| --- | ---: | ---: |
| Desktop | 4.592 / 4.111 ms | 0.300 / 0.200 ms |
| Phone profile | 3.299 / 3.322 ms | 0.200 / 0.200 ms |

Both point draws remained under their 2 ms desktop / 3 ms phone budget. Whole-stage frame results: `.cache/framing/after/frame-cost.json`.

## Playback speed

Audio uses one native HTMLAudioElement and no Web Audio output resampling/time-stretch graph. `playbackRate` and `defaultPlaybackRate` are explicitly 1, with any mutation logged and restored. The Chrome runs used the actual album play buttons and player, not a synthetic audio clock.

| Track | Browser | Wall seconds | Audio seconds | Ratio | Playback/default rate |
| --- | --- | ---: | ---: | ---: | --- |
| Kohnut Charm | Chrome | 60.002000 | 60.001597 | 0.999993× | 1/1 |
| Cloud Again | Chrome | 60.001300 | 60.000954 | 0.999994× | 1/1 |
| Kohnut Charm | Safari 26.4 | 67.462000 | 67.461213 | 0.999988× | 1/1 |
| Cloud Again | Safari 26.4 | 60.003000 | 60.002531 | 0.999992× | 1/1 |

At three decimal places the measured playback is **1.000×**. No non-1 rate changes were observed. Safari used trusted keyboard activation of the actual player. Concurrent/muted-background attempts were rejected when Safari suspended them; the accepted Cloud Again run used normal unmuted playback at low volume. Kohnut's accepted interval is 67.462 seconds; all accepted intervals are at least sixty seconds. Raw clock samples: `.cache/framing/after/{playback-speed,safari-speed}.json`.

| Track | MP3 and served duration | Analysed duration | Ableton end locator at 122 BPM | Difference |
| --- | ---: | ---: | ---: | ---: |
| Kohnut Charm | 236.068550 s | 236.068550 s | 236.065574 s | 2.976 ms |
| Cloud Again | 283.297925 s | 283.297925 s | 283.278689 s | 19.236 ms |

These few milliseconds agree with MP3 frame/tail rounding; they do not show playback acceleration. Export endpoints are not formally confirmed in the sets. Cloud Again's short Ableton loop range is not the export range, so it is not used as the song duration. The explicit `ends`/`SONG FINISHED` locator and tempo map are the useful comparison; those limitations remain recorded rather than being silently treated as verified exports.

## Release verification

- 396/396 tests passed. Astro check: zero errors/warnings; existing hints remain.
- Production build, private-locator scan and coming-soon scan: passed: 58 pages; 3,142,039-byte precache under the unchanged 3 MiB limit; 65 private descriptions scanned; 13 held IDs and 12 held media URLs excluded.
- Production dependency audit: no high/critical vulnerabilities; one moderate and one low remain in the existing dependency tree.
- All 121 published album MP3s and published mixes passed remote MIME, size/range and duration/provenance checks before release.
- Final production-artifact browser smoke passed: real playback, WebGL, one canvas, title at its corner with album/year, short progress, public shuffle/reroll and no shader/page errors. Evidence: `.cache/framing/after/production.json` and `production-focus.png`.
- Local evidence stays in ignored `.cache/`; screenshots, private media and authoring data are not deployed.

Publication target: the existing Cloudflare Pages project `rdelune-personalsite`, production branch `main`, at https://me.rdelune.dev. Push and deployment are authorized by the user after verification; the accompanying chat records the final publication outcome.
