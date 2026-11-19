# PWA release handoff

Released 31 October 2026.

## Published release

- Production: https://me.rdelune.dev/
- Private source repository: https://github.com/r-delune/personalsite
- Source commit: `ebe62bd0308b565e5192c2e4c5b633040123543f`
- Cloudflare Pages deployment: https://3521ae3e.rdelune-personalsite.pages.dev
- Checked staging artifact: https://3587000a.rdelune-personalsite.pages.dev
- PWA build ID: `24500435a377477e`

The release was assembled in `/tmp/personalsite-release-20261031` to preserve concurrent edits and staging in the shared checkout. The live release corresponds to the commit above; subsequent local visual changes are not automatically published.

## Delivered behaviour

The Astro site includes a web manifest, regular and maskable app icons, supported-browser installation controls, offline browsing and a versioned Workbox service worker. Its precache contains 11 pages and 61 assets totalling 1,084,522 bytes, below the 3 MiB enforced budget. Optional WebGL runtime and audio are excluded from eager precaching. Music requires an internet connection.

Updates wait for the next session. There is no forced reload, worker takeover or interruption of ongoing playback. If an existing site window shows the previous design, close all site windows and reopen it.

The confirmed mix is published as **26' (2026)**. It streams from `https://audio.rdelune.dev/mixes/roam-mix-2026.f843b1b3.mp3`; audio is not committed to Git or bundled with the site. The current source is 168,574,431 bytes, duration 4214.360775 seconds, SHA-256 `f843b1b3515ff0efef191045945e8217b02975ab1aa4c235c37408539d3dc53d`. Waveform and score data were regenerated from this source. Earlier input notes refer to an older audio revision.

## Verification

- 38 tests passed; type checking reported zero errors and zero warnings, with four deprecation hints.
- Production build, content checks, PWA budget checks and production dependency audit passed.
- GitHub quality CI passed for runtime commit `0e0246ff4c360a28efaf293bee47214240225003` and final source commit `ebe62bd0308b565e5192c2e4c5b633040123543f`.
- Production routes, manifest, worker, security headers, alternate-host noindex and missing-page status were verified. Production build ID matched the checked artifact.
- Public audio MIME type, size and byte-range responses passed. Production playback advanced to 0:57 and was then paused.
- Offline browsing, uncached-page fallback, waiting updates and activation after closing all test sessions were exercised in the browser.
- Desktop and 375px mobile screenshots are saved in `artifacts/pwa/`. Verification reports and logs are in `artifacts/pwa/release/`.

Public DNS and browser access succeeded. A local resolver returned a stale negative response; HTTP checks used `curl --resolve` with normal TLS verification. The existing Cloudflare CNAME was correct and no DNS changes were made.

Physical iOS/Android standalone installation, lock-screen playback and audible gap measurements remain device checks; they were not claimed by this release verification.

## Future deployments

GitHub quality checks run automatically. The manual **Deploy checked site** workflow supports staging and production, but its GitHub environments still need a scoped `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID` variable. Local OAuth credentials were not copied into GitHub. This release was uploaded using the existing local Wrangler login.

Preserve the original development server and concurrent local changes. Use the published commit as the release baseline when preparing the next deployment.
