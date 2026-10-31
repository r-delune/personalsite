# Personal site deployment — 31 October 2026

Production artifact deployed to Cloudflare Pages project `rdelune-personalsite`, branch `main`.

- Deployment ID: `b613f8f2-247b-4ce7-85b2-60a9e062a293`
- Deployment URL: https://b613f8f2.rdelune-personalsite.pages.dev
- Project URL: https://rdelune-personalsite.pages.dev
- Intended canonical origin: https://me.rdelune.dev
- Artifact manifest: `b613f8f2-manifest.json`
- Manifest SHA-256: `a7c5ad07aaa0c6eb2d7db95875bd501739ea196865613b44c1bd15cca0d34327`

The upload used a frozen copy of the checked production output, not a live build directory. This was a working-tree build with concurrent changes, not a clean committed release. No other Cloudflare Pages projects were changed.

Verified on the Pages project URL: HTTPS 200; HTTP 301 to HTTPS; real 404; HSTS; nosniff; denied framing; referrer and permissions policies; CSP response header plus per-page meta CSP; canonical URL; no placeholder copy; sitemap and robots; manifest and worker availability; immutable hashed assets; browser navigation. The served homepage matched the frozen artifact. Pages hostnames intentionally send noindex. Type checks passed and 36 tests passed before upload.

## Custom domain completion

`me.rdelune.dev` is now serving this deployment over certificate-validated HTTPS. Added proxied CNAME `me` -> `rdelune-personalsite.pages.dev` through the authenticated dashboard after the CLI's DNS permission limitation. Public DNS resolved to Cloudflare and the live hostname was verified in Chrome.

Live checks passed: HTTPS 200, HTTP 301 to HTTPS, expected security headers, canonical origin, production indexing allowed, sitemap and robots 200, worker 200 and revalidating, unknown path 404 with no-store. Full results: `custom-domain-verification.json`. Screenshot: `live-homepage.jpg`.

The zone's browser-cache TTL initially replaced the service worker's no-cache policy with four hours. Added one last-order cache rule, **Personal site — respect origin cache headers**, matching only `(http.host eq "me.rdelune.dev")`. It uses origin cache-control for edge TTL (bypass if absent) and respects origin browser TTL. Other existing rules were preserved. Rule ID: `ab52c3e7e4e74cd5a0e45aa6c3687f05`. Verified `/sw.js` now returns `no-cache, max-age=0, must-revalidate`.
