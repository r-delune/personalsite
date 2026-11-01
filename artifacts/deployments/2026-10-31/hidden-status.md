# Temporary hiding — 31 October 2026

Final user choice: **Hide only me.rdelune.dev**. The custom hostname returns 503 with a generic unavailable page, no-store and noindex. Its routes and assets are hidden. Existing bd-pwa caches retire through the served sw.js; fully offline saved copies cannot be remotely retracted.

Production deployment: https://bc7f8bc8.rdelune-personalsite.pages.dev

The main Pages URL is public again. The hostname-aware maintenance Worker serves the fixed preserved release at 3521ae3e.rdelune-personalsite.pages.dev for Pages requests. It only hides requests whose hostname is exactly me.rdelune.dev. It does not forward cookies or Authorization to that fixed upstream. Older preview/history URLs remain public as requested. No Access policy was changed.

Preserved original production release: 3521ae3e-c3c6-48c7-946b-a0f260ff7588. Restore the custom hostname by rolling production back to that deployment in Cloudflare Pages. Source files and existing deployments were not deleted. The previous all-hostname maintenance deployment is superseded by this hostname-specific version.

Verification is in hiding-verification.json: custom host 503, main Pages host 200, preserved production URL 200, staging URL 200.
