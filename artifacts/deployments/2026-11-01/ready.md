# Deployment prepared — 1 November 2026

Prepared locally; not uploaded or deployed. Supersedes the earlier three-album build.

- Target: Cloudflare Pages project `rdelune-personalsite`, branch `main`.
- Canonical origin: https://me.rdelune.dev
- Frozen checked artifact: `/private/tmp/personalsite-release-2026-11-01-demos-1e9_5jqy/dist`
- Manifest SHA-256: `010e26b032f4e1653c436a15e1196854f21bf04fed4e793be773a1f05719216e`
- Source: current working tree, including pre-existing and concurrent uncommitted changes; not a clean committed release.

The full published catalogue now includes 29 active albums, 133 album track entries and 121 distinct published MP3s. All published audio passed MIME and HTTP 206 seeking checks during catalogue sync; all 29 covers were downloaded and optimized. Shared songs keep stable IDs, with the selected album's artwork, artist and queue order. Refresh with `pnpm catalogue:sync`; source health evidence is in `artifacts/catalogue/sync.json`.

LinkedIn is in the global footer, About contact links and Person structured data. Sky and Writing remain development-only, with amber DEV ONLY badges. Their routes and Writing RSS are excluded from static builds.

The local unreleased library has 82 MP3s grouped by folder at `/unreleased`, available through Local — DEV ONLY. It streams directly from LOCAL_TRACKS_DIR, with no copying or uploading. Local metadata, routes, audio and absolute folder paths are absent from the frozen artifact. Every local MP3 passed a one-byte range request, and browser playback advanced successfully. The development library was left open at http://127.0.0.1:4397/unreleased .

Passed: Astro type check (0 errors, 0 warnings, 7 hints), 121 tests, production build, catalogue page/track/cover checks, content/metadata/internal-link/indexing checks, and PWA checks (36 offline pages, 2.66 MiB precache under 3 MiB). Production dependency audit and published mix checks passed earlier in this session. Build warnings remain for Shiki inline styles, an empty projects collection and a large optional renderer chunk. A generated visual size-limit failure was resolved by retaining authored chapters and using renderer defaults for optional unscored texture data.

Deploy the frozen output with the existing Wrangler installation/login:

```sh
wrangler pages deploy /private/tmp/personalsite-release-2026-11-01-demos-1e9_5jqy/dist --project-name rdelune-personalsite --branch main
```

After deployment, run `node scripts/check-deployment.mjs https://me.rdelune.dev`, confirm `/writing`, `/writing/sample-template`, `/sky`, `/unreleased` and `/rss.xml` return 404, and verify playback/navigation on the live host. No remote configuration has been changed.

Local storyboard update: all 82 recordings now have validated automatic section/energy scores and storyboards. A second analysis pass reused all 82 cached results with no reanalysis. Demo buttons enter the visual listening view; browser playback and seeking were verified. Generated data remains in ignored `.local-tracks/` and is absent from production output. Current checks: 127 Node tests, 2 song-section Python tests, type check (0 errors, 0 warnings), production build and private-data exclusion scan passed. Nothing deployed.
