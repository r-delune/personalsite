# Release review — 3 November 2026

Staging review: https://release-review-2026-11-03.rdelune-personalsite.pages.dev

Final immutable deployment: https://29473200.rdelune-personalsite.pages.dev

Deployed to a separate Cloudflare Pages review branch. The production branch/domain was not deployed.

- Branding: rdeluna by rdelune. Updated welcome copy, removed the distance/race link and listening-site case-study disclosure. New user-supplied portrait and orange 26′ cover are stripped of embedded metadata and resized for delivery.
- CV: existing factual outcomes surfaced above the disclosures; Experience opens by default. Downloadable PDF unchanged.
- All 13 mix pages are included. Seven streams are available on the existing media host (26′ plus six uploaded during this review); six pages link to Mixcloud.
- Direct playback pending: Long Distance Runaround, AUTNOTE #1, AUTNOTE #6, Bank Holiday Chillout, Dream Gathering, and the full 2017 Roam mix 1. The longest stream is locally verified but exceeds Wrangler's 300 MiB upload limit. A user-approved attempt with the existing Roam S3 profile failed: it is not a valid R2 credential. Its master/stream are unchanged; its publication flag remains false.
- 26′ track names remain blank at Brian's request; the Ableton screenshot is a future reference, not enough evidence to invent full titles or timestamps.
- Fixed media validation to compare generated data and HTTP byte sizes with the encoded stream, while retaining legacy source-only metadata support. Integration coverage checks an actual lossless-to-MP3 import.
- Fixed initial zero-position playback being treated as a seek that consumes opening visual cues. Focus title requests now wait for playback and the camera entrance; a mix without an opening named chapter can introduce its own mix title.
- Responsive browser check: About and the orange-cover 26′ page loaded at 393 × 852 without horizontal overflow; portrait/cover images loaded and Experience was open.
- Browser verification: manual Reclo inscription rendered legibly in free sky. Automatic focus entrance produced queued → forming → holding → dissolving → idle at approximately 1.8s → 4.0s → 7.0s → 9.5s. Browser trace showed no manual title request for that run. Controls retain a text fallback and accessible transport.
- Static data audit: all 136 storyboards validate and decompress; 2,656 director-window midpoint samples had active channels, with 851 scheduled section hits across the data set. This is timing/data evidence, not full-catalogue perceptual or GPU acceptance.
- 156 tests passed with the existing working analysis Python and localhost listener permission. Remote check passed for 121 distinct album MP3s and all seven published mixes, including MIME, byte size and HTTP 206 seeking.
- Deployed-host checks passed: security/PWA headers, expected routes, 404 status, all 13 mix pages returning 200, and development pages returning 404.
- Production build passes with all 13 mix detail pages. The offline cache retains the 3 MiB budget; larger artwork and visual scores use bounded runtime caches. Audio remains excluded.

Remaining: valid R2 multipart access (or a manual upload of the existing longest stream), the five missing full recordings, representative real-phone listening and final perceptual/GPU review. Do not use the frozen 1 November artifact for these changes.
