# Kohnut Charm review screen — Plan 38

Completed locally on 29 November 2026, after Plans 36/37 (`d9c3a85`) and the existing worksheet/poster snapshot (`e7d41be`). No push or deployment. Only Kohnut Charm’s selected set/render was updated; the other eight Vũ tracks remain dry-run proposals.

## Selected source

| | Before | After |
| --- | --- | --- |
| Set | /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/kohnut charm (kohlanta) Project/kohnut charm (kohlanta)_cm26..als | /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/kohnut charm (kohlanta) Project/kohnut charm (kohlanta)_cm26SAFE.1.als |
| Render | giggin/kohnut charm (kohlanta)_cm26..mp3 | giggin/kohnut charm (kohlanta)_cm26SAFE.1.mp3 |
| Duration | 306.88650 s | 236.06855 s |
| Sections | 8 | 11 |
| BPM | 122 | 122; no changing tempo automation |

`MIX_PYTHON=/usr/local/bin/python3.11 npm run vu:update -- --apply --only=roam:1073` completed. Analysis is rebuilt from the selected file, locators from the selected set, and progression drafts from those locators. The private resolved story is 6,052 bytes, within the existing 6 KiB limit. Original notes and protected cards stay; old cards whose locators disappeared remain under Needs a home. A pre-update authoring archive is retained privately in authoring/history.

## Sections and locator grammar

| Time (s) | Original locator | Kind |
| --- | --- | --- |
| 0.00 | BUILD | build |
| 7.87 | string increase | minor |
| 39.34 | peak: arp arrives | section |
| 70.82 | beauty bell arrives | section |
| 94.43 | break ~ gets easier | section |
| 110.16 | drums leave BREAK weird interlude | break |
| 141.64 | DROP heavy jungle breaks | drop |
| 157.38 | DROP electro drums come in | drop |
| 169.18 | return to original beauty | section |
| 188.85 | BEAUTY | beauty |
| 208.52 | PEAK | peak |
| 220.33 | FADEOUT | fadeout |
| 236.07 | SONG FINISHED | end marker — ignored as a section |

Eleven sections, one PEAK, no locator errors. The strip and progression table use the same section view model and display original labels. Lowercase descriptions do not acquire marker badges.

Parser port notes for Roam Studio: markers are uppercase whole words only (`PEAK`, `BREAK`, `BEAUTY`, `DROP`, `BUILD`, `FADEOUT`); punctuation around them is allowed. Lowercase/mixed-case words remain label text. A leading `~` marks a minor with no space required; an interior tilde stays label text. A major within two seconds of the render endpoint is reported as an end marker and excluded from sections. `label` optionally preserves the original display text while `name` remains the marker-stripped anchor name; `endMarkers` reports excluded endpoints. Fixtures: tests/fixtures/locator-grammar.json and tests/fixtures/kohnut-locators.json, copied from the actual new ALS inspection. Existing explicit intensity, comments, arc/signature directives and orphan matching remain.

## Click latency

Measured with real native audio and render-loop section events in headless Chrome on this Mac, desktop 1440×1000. Three section clicks after loading each version; audio must be playing within 0.5 seconds of the requested position, and the first stable frame must reach the target section’s 70% commit. These are local measurements, not a cross-device guarantee.

| Run | Audio (ms) | Correct frame (ms) | Track switch (ms) | Stage canvases |
| --- | --- | --- | --- | --- |
| Before | 3.2 / 4.9 / 5.9 | 513.9 / 512.1 / 496.5 | 456.9 | 1 |
| After | 13.2 / 1.3 / 5.4 | 11.9 / 25.6 / 32.0 | 761.0 | 1 |

The previous roughly 500 ms visual wait came from the generic interruption handoff. Deliberate contained-review seeks and transport changes now cut to the reconstructed state; the normal player retains its handoff. A duplicate seek was removed. The selected native audio preloads automatically; next-track metadata preloads separately. No album/stills rebuild occurs on a section click. Paused metadata events no longer reset the selected card.

The blur was shared fullscreen-player CSS applying a filter to the review main element. The review-specific override shipped in Plan 37; computed-style and screenshot checks confirm no filter.

## Newest-family discovery

The existing project scanner now uses association scores to choose a family and modification time to choose its newest saved set; rename-safe inode identity and aliases remain. The shared render chooser matches the complete selected set stem, chooses the newest matching render, excludes Backup, and refuses sub-90-second candidates when a full version exists. If no matching render exists, it retains the current selection and reports “set newer than render, re-render”. An older plain set saved after version renders is flagged.

Every CLI update and Update from Ableton action forces a scan. Worksheet loads start a background scan, cached for ten minutes; Refresh sets / renders forces it. Rows show checked times and warnings. Background scans create proposals, preserving selections until an explicit update. Storyboard has one update action for this track and one for the album.

## Other eight tracks — dry run only

The following report lists every eligible family set/render considered, with dates. Eve’s current newest set/render is `_cm26_safe1.1`, saved today after the plan’s original `_safe1` example; it is correctly discovered but was not applied.

```text
Outhere: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN2x_SAFECM261.1.als | render giggin/Outhere_DN2x_SAFECM261.mp3 | 56.01s | 6 locators | changed | set newer than render, re-render
  set 2026-11-29T11:59:39.940788+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN2x_SAFECM261.1.als
  set 2026-11-07T11:41:25.854869+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN2x_SAFECM261.als
  set 2026-11-07T10:28:59.200691+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN2x_SAFECM26.als
  set 2026-11-06T03:32:58.171319+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN2x.als
  set 2026-11-05T06:48:23.417381+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN2.als
  set 2026-09-02T02:02:57.824535+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/Outhere_DN.als
  set 2026-08-28T10:42:37.194508+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Out There/Outhere_DN Project/Outhere_DN.als
  set 2026-06-16T00:13:38.439234+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/idmer_old3_newcomp [cr] Project/Outhere_DN.als
  set 2026-06-15T09:29:20.793309+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/idmer_old3_newcomp [cr] Project/Outhere.als
  render 2026-09-02T02:02:29.657Z 128.00s BIN/Outhere_DN.mp3
  render 2026-10-16T14:47:24.259Z 104.02s giggin/Outhere_DN2 Project/Samples/Imported/Outhere_DN2.mp3
  render 2026-11-07T10:38:02.015Z 56.01s giggin/Outhere_DN2x_SAFECM261.mp3
  render 2026-11-29T11:47:04.038Z 56.01s giggin/Outhere_DN2x_SAFECM261.1.mp3
Cloud Again: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagainagainjeju2guitar++cm [craatloe] Project/cloudagain_cm26_safe.als | render giggin/cloudagain_cm26_safe.mp3 | 306.89s | 10 locators | changed
  set 2026-11-14T08:58:17.668738+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagainagainjeju2guitar++cm [craatloe] Project/cloudagain_cm26_safe.als
  set 2026-11-07T13:11:12.066061+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagainagainjeju2guitar++cm [craatloe] Project/CLOUDAGAIN_CM26.als
  set 2026-09-07T07:25:11.107258+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagain_dn Project/cloudagain_dnDN.als
  set 2026-09-02T05:12:35.152096+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagain_dn Project/cloudagain_dn1.als
  set 2026-08-29T13:20:56.626606+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagainagainjeju2guitar++cm [craatloe] Project/cloudagainagainjeju2guitar++cm [craatloe].als
  set 2026-08-28T11:25:25.067559+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Cloud Again/cloudagain_dn Project/cloudagain_dn.als
  set 2025-02-25T16:43:25.320000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain_.als
  set 2024-09-19T14:11:50.910000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF6).als
  set 2024-09-19T13:26:53.840000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF5).als
  set 2024-09-19T12:58:31+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF4).als
  set 2024-09-16T12:40:04.610000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF3).als
  set 2024-08-04T12:19:05.820000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF2).als
  set 2024-08-03T11:03:38.460000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF1).als
  set 2024-07-29T03:01:41.930000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/cloudagain (BF).als
  render 2026-08-29T13:20:11.812Z 503.61s vu/cloudagainagainjeju2guitar++cm [craatloe].mp3
  render 2026-11-07T12:55:19.363Z 432.80s giggin/CLOUDAGAIN_CM26.mp3
  render 2026-11-14T09:02:27.397Z 306.89s giggin/cloudagain_cm26_safe.mp3
Sometimes Rain++: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/sometimes rain++_dn Project/sometimes rain++_dn1_SAFE.1.als | render giggin/sometimes rain++_dn1_SAFE.1.mp3 | 271.78s | 11 locators | changed | set newer than render, re-render
  set 2026-11-29T12:59:15.290170+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/sometimes rain++_dn Project/sometimes rain++_dn1_SAFE.1.als
  set 2026-11-14T06:34:25.973327+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/sometimes rain++_dn Project/sometimes rain++_dn1_SAFE.als
  set 2026-11-13T12:46:58.577269+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/sometimes rain++_dn Project/sometimes rain++_dn2.als
  set 2026-09-06T11:24:23.016316+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/sometimes rain++_dn Project/sometimes rain++_dn1.als
  set 2026-09-02T03:01:29.812318+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/sometimes rain++_dn Project/sometimes rain++_dn.als
  set 2026-05-01T06:27:31.453846+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/sometimes rain++ Project/sometimes rain++_dn.als
  set 2026-03-26T00:51:15.395486+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/sometimes rain++ Project/sometimes rain++.als
  render 2026-09-06T11:20:30.939Z 276.14s giggin/sometimes rain++_dn1.mp3
  render 2026-11-14T06:31:28.033Z 271.78s giggin/sometimes rain++_dn1_SAFE.mp3
  render 2026-11-29T12:57:33.938Z 271.78s giggin/sometimes rain++_dn1_SAFE.1.mp3
Roundy DN: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Roundy/roundy123 Project/roundy123_dn1_SAFE.als | render giggin/roundy123_dn1_SAFE.mp3 | 225.88s | 11 locators | changed
  set 2026-11-29T13:08:48.584828+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Roundy/roundy123 Project/roundy123_dn1_SAFE.als
  set 2026-11-13T09:54:47.290007+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Roundy/roundy123 Project/roundy123_dn1.als
  set 2026-11-13T09:44:25.573142+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Roundy/roundy123 Project/roundy123_dn.als
  set 2026-11-08T10:32:06.832974+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Roundy/roundy123 Project/roundy123_CM26.als
  set 2026-08-29T14:36:12.006378+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Roundy/roundy123 Project/roundy123.als
  set 2026-04-27T05:39:30.983642+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/ROUNDY12 -track1.1 Project/roundy123_dn.als
  set 2026-04-27T04:15:41.967704+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/ROUNDY12 -track1.1 Project/roundy123.als
  render 2026-08-29T14:51:54.056Z 256.94s vu/roundy123_dn.mp3
  render 2026-11-08T03:14:07.424Z 144.01s giggin/roundy123_CM26.mp3
  render 2026-11-13T09:57:24.306Z 237.19s giggin/roundy123_dn1.mp3
  render 2026-11-29T13:11:15.545Z 225.88s giggin/roundy123_dn1_SAFE.mp3
Eve: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Eve Seoul/eve (Seoul) Project/eve (Seoul)_cm26_safe1.1.als | render giggin/eve (Seoul)_cm26_safe1.1.mp3 | 294.01s | 18 locators | changed
  set 2026-11-29T14:03:09.153629+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Eve Seoul/eve (Seoul) Project/eve (Seoul)_cm26_safe1.1.als
  set 2026-11-29T13:44:33.936334+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Eve Seoul/eve (Seoul) Project/eve (Seoul).als
  set 2026-11-22T09:25:43.598644+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Eve Seoul/eve (Seoul) Project/eve (Seoul)_cm26_safe1.als
  set 2026-11-22T05:43:21.894116+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Eve Seoul/eve (Seoul) Project/eve (Seoul)_cm26_safe.als
  set 2026-08-30T12:35:59.614494+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/SKIP FOR NOW/Eve Wrongun/eve (wrongun) Project/eve (wrongun).als
  set 2026-08-28T12:44:55.269321+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/eve Project/eve (wrongun).als
  set 2025-12-28T10:32:12.495715+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/eve.als
  set 2025-12-28T00:06:26.736056+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/eve Project/eve.als
  set 2025-12-15T11:26:37+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/eve3_ (seoul - CM2)+ Project/eve.als
  set 2025-11-26T19:17:37.706556+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/eve Project/eve.als
  set 2024-12-25T21:48:16.570000+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/eve.als
  render 2026-09-02T04:54:04.231Z 360.02s Potentiak/eve (Seoul).mp3
  render 2026-11-22T06:02:18.465Z 336.01s giggin/eve (Seoul)_cm26_safe.mp3
  render 2026-11-22T09:23:33.052Z 324.00s giggin/eve (Seoul)_cm26_safe1.mp3
  render 2026-11-29T14:08:22.497Z 294.01s giggin/eve (Seoul)_cm26_safe1.1.mp3
Atlya: set /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/atlya2 Project/atlya2_dn_mycm (I THINK I RUINED THE MIX).als | render giggin/atlya2_dn_mycm.mp3 | 429.09s | 18 locators | changed | set newer than render, re-render
  set 2026-11-23T02:10:11.771749+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/atlya2 Project/atlya2_dn_mycm (I THINK I RUINED THE MIX).als
  set 2026-11-21T02:34:02.197430+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/atlya2 Project/atlya2_CM26_safe.als
  set 2026-10-12T01:36:39.648403+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/atlya2 Project/atlya2_dn_mycm.als
  set 2026-10-11T11:37:06.658249+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/atlya2 Project/atlya2_dn.als
  set 2026-03-26T13:12:18.331977+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/atlya2 Project/atlya2.als
  render 2026-10-11T10:25:34.692Z 567.28s giggin/atlya2_dn.mp3
  render 2026-10-11T13:48:12.197Z 429.09s giggin/atlya2_dn_mycm.mp3
  render 2026-11-14T11:20:35.481Z 54.15s giggin/atlya2_CM26_safe.mp3
AiMB: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/NIMAH/NIMAH GONE_dn_creep Project/NIMAH GONE_dn_creep_dn3.als | render giggin/NIMAH GONE_dn_creep_dn3.mp3 | 250.91s | 8 locators | unchanged | set newer than render, re-render
  set 2026-11-13T11:00:05.758963+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/NIMAH/NIMAH GONE_dn_creep Project/NIMAH GONE_dn_creep_dn3.als
  set 2026-09-17T13:47:18.192353+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/NIMAH/NIMAH GONE_dn_creep Project/NIMAH GONE_dn_creep_dn2.als
  set 2026-09-17T11:00:51.583008+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/NIMAH/NIMAH GONE_dn_creep Project/NIMAH GONE_dn_creep_dn1.als
  set 2026-09-04T07:55:59.489583+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/NIMAH/NIMAH GONE_dn_creep Project/NIMAH GONE_dn_creep_dn.als
  set 2026-09-02T05:05:58.482506+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/NIMAH/NIMAH GONE_dn_creep Project/NIMAH GONE_dn_creep.als
  set 2026-06-06T01:26:46.309078+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE_dn Project/NIMAH GONE_dn_cloudnothing.als
  set 2026-06-06T00:15:00.261991+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE_dn Project/NIMAH GONE_dn_creep.als
  set 2026-06-05T15:41:21.435769+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE_dn Project/NIMAH GONE_dn_marin.als
  set 2026-05-23T11:58:59.151332+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE_dn Project/NIMAH GONE_dn.als
  set 2026-01-04T19:42:04.592403+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE [2020-06-22 133943].als
  set 2026-01-04T19:41:01.335525+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE.als
  set 2026-01-03T20:15:18.162892+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/NIMAH GONE [cratloe].als
  set 2026-01-03T13:22:11.622612+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/NIMAH GONE_RECOVERED.als
  set 2026-01-02T09:53:02.396697+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/ARCHIVEUNUSED/NIMAH GONE.als
  set 2025-12-29T17:59:50.287306+00:00 /Users/briandillon/Desktop/Roam2/PROJECTS/PROJECTS/NIMAH GONE [cratloe]-1 Project/NIMAH GONE [cratloe].als
  render 2026-09-17T13:46:10.821Z 381.83s Potentiak/NIMAH GONE_dn_creep_dn2.mp3
  render 2026-11-13T10:40:31.408Z 250.91s giggin/NIMAH GONE_dn_creep_dn3.mp3
Sa Pa: set /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Ambo/AMBO_X1s2 Project/AMBO_X1s21_cm26_SAFE.als | render giggin/AMBO_X1s21_cm26_SAFE.mp3 | 453.33s | 17 locators | unchanged
  set 2026-11-14T07:43:59.754575+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Ambo/AMBO_X1s2 Project/AMBO_X1s21_cm26_SAFE.als
  set 2026-11-14T07:28:16.112056+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Ambo/AMBO_X1s2 Project/AMBO_X1s21_SAFE.als
  set 2026-11-05T06:31:36.834509+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Ambo/AMBO_X1s2 Project/AMBO_X1s21.als
  set 2026-09-22T10:13:29.423423+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Ambo/AMBO_X1s2 Project/AMBO_X1s21_dn2.als
  set 2026-09-17T15:55:58.449628+00:00 /Users/briandillon/Desktop/ROAM3/PROJECTS2026/VU/Ambo/AMBO_X1s2 Project/AMBO_X1s21_dn.als
  render 2026-09-17T15:50:04.256Z 1013.34s giggin/AMBO_X1s21.mp3
  render 2026-11-14T07:46:36.471Z 453.33s giggin/AMBO_X1s21_cm26_SAFE.mp3

```

## Screenshots and rendered evidence

![Kohnut desktop](artifacts/review-screen/kohnut-desktop.png)

![Kohnut narrow](artifacts/review-screen/kohnut-narrow.png)

Final check and contact-sheet results follow.

## Final validation

- Full suite: **342 tests passed** (includes the concurrent worksheet-order tests); actual Kohnut fixture and selection/clip/old-set safety tests pass.
- Astro check: **zero errors and warnings**. Production build passes the metadata, accessibility basics, PWA and held-media gates.
- Privacy: **63 private descriptions absent from public storyboards and dist**.
- Plan 33 browser check: **10 Kohnut section crossings**, 0.56 to +14.74 ms, every commit within its first-frame allowance. Public AV cover and track switching regressions also pass. The Tools popover stays closed during playback measurements; the independent background scan does not block test readiness.
- Review browser checks: exact strip/table section labels and counts; no duplicate action labels; click-to-seek/play; ticks off initially; notes save/reload/restore; statuses and overrides apply/clear; orphan conflicts retain notes; URL/remembered defaults; no narrow overflow; computed blur filter is none.
- Preservation: **134 original notes retained**, every other track’s selected render and project unchanged.

Decisions D-149–D-151. Tool audit/removal commits remain in [CODEX-TOOLS.md](CODEX-TOOLS.md).

Kohnut’s final contact sheet: [eleven sections](/Users/briandillon/Desktop/Code/rdelune/personalsite/artifacts/progressions/roam-1073.png). Renderer errors: 0.

The running server at port 4357 returns the updated review stylesheet and Update from Ableton discovery endpoint. Reload the existing review tab to pick up the new layout.
