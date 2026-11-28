# Codex plan 34: relaunch me.rdelune.dev with Vũ marked "coming soon"

_Written by Claude, 2026-11-28. Goal: reopen the personal site this weekend so the
"Music & personal projects" button on rdelune.dev/links stops landing on a 503, with
the unfinished Vũ visual album shown as coming soon. Brian is relaunching it, not
finishing Vũ._

## Where things stand (checked 28 Nov)

- `me.rdelune.dev/*` is paused by the `rdelune-personalsite-pause` Worker: every route
  returns 503 and robots.txt disallows crawling (see `artifacts/deployments/2026-11-28/`).
- `rdelune.dev/links/` is live. Its "Music & personal projects" button points at
  `https://me.rdelune.dev`, so people from Instagram/WhatsApp hit the maintenance page.
- Music is mostly ready: the checked-in `src/content/showcase.json` (generated
  2026-10-10) publishes 29 albums. Only **Vũ** (experience `audiovisual`) is unfinished:
  rain Part B, locator timing (plan 33) and Brian's storyboard notes are still open.
- personalsite: branch `codex/visual`, 109 commits ahead of `main` (main has nothing
  extra, so a fast-forward is clean). Uncommitted: the projects/copy rework (`cv.json`,
  four project pages, `about.astro`, `projects/index.astro`), `LAUNCH.md`, `.gitignore`.
  Untracked: `artifacts/deployments/2026-11-28/`, `artifacts/links-publication/`,
  `claude-prompt-codex-33-…md`, and seven empty `_tmp_78_*` folders.
- rdelune-website: branch `feat/offer-pages-ui`, 3 commits ahead of `main`, ~36 modified
  files uncommitted. **`src/app/links/` and `public/images/brian-links-portrait.jpg`
  are untracked even though the links page is live** (deployed from
  `/private/tmp/rdelune-links-release`).

## Rules for this run

- No production deploy and no Worker route change until Brian writes "approved for
  production" in the chat. Staging (`--branch pwa-staging`) is allowed.
- Preserve the `audio.rdelune.dev/*` Worker route. Don't touch `wip-page/`.
- Don't bypass the build checks or upload an older `dist`.
- One commit per logical change; run `pnpm check` (and tests) before each code commit.
- Write the report to `artifacts/plan34/REPORT.md` (see the end).

## Part 1 – tidy and commit personalsite

1. Add `_tmp_*/` to `.gitignore` (they're empty tool mount folders); don't delete them.
2. Commit the projects/copy rework (the nine modified files) as one commit after
   `pnpm check` passes. Brian has already approved this copy.
3. Commit `artifacts/deployments/2026-11-28/`, `artifacts/links-publication/` and
   `LAUNCH.md` as "record pause and links publication".
4. Commit `claude-prompt-codex-33-…md` and this file as plans.

## Part 2 – Vũ as "coming soon" in production

Add a third album experience, `coming-soon`, set from `inputs/catalogue-edits.json`
(`albums["Vũ"].experience`), so going live later is a one-line edit back to
`audiovisual`.

In production builds, a `coming-soon` album:
- stays in the Music grid with its cover and a small label: **"Visual album · coming soon"**;
- has a release page at `/music/vu` with the cover, title, one line of copy
  ("Vũ is a visual album. The full audiovisual release is coming soon.") and a link
  back to Music; mark that sentence `TODO(copy)` only if Brian hasn't approved it;
- has no playback, no AV focus entry, no storyboard/scene data and no Vũ-only renderer
  chunks in the bundle or PWA precache;
- doesn't feed its tracks into shuffle-all, the global track list or other albums.
  (Brian's worksheet task to remove Vũ tracks from Dream Returner / Suas Anseo is
  separate; just make sure nothing from Vũ plays in production.)
- In dev (`pnpm dev`, `/albums`, `/lab/storyboard?album=vu`), Vũ keeps working as
  `audiovisual` so work on it carries on.

Also check that the home page, About and any "latest release" slot don't promote Vũ as
playable. Add tests for: the coming-soon label renders, `/music/vu` has no player,
Vũ tracks are absent from the production track list and shuffle, and switching the flag
back to `audiovisual` restores the page.

## Part 3 – pre-launch checks and staging

1. Clear the two `TODO(copy)` fallbacks for mix year (`MixRow.astro`, `mixes/[slug].astro`):
   if the published mix has a year, the fallback never renders; confirm, otherwise flag.
2. Optional but recommended: `pnpm catalogue:sync` (snapshot is seven weeks old). If it
   changes the album list, list the differences in the report and don't commit them
   without Brian.
3. `PUBLIC_MIX_MEDIA_BASE=https://audio.rdelune.dev/mixes node scripts/check-media.mjs --remote`
4. `pnpm check && pnpm test && pnpm build` (production). Fix anything that fails.
5. Staging: `PUBLIC_PWA_ENABLED=1 pnpm build:preview`, deploy with
   `wrangler pages deploy dist --project-name rdelune-personalsite --branch pwa-staging`.
6. On the staging URL, verify and record in the report:
   - 200 for `/`, `/about`, `/projects`, every `/projects/<slug>`, `/music`, `/music/vu`,
     two other album pages, `/mixes`, the published mix, `/rss.xml`, `/sitemap.xml`;
     real 404 status for a missing page;
   - a track plays and seeks on one album, the mix plays and seeks;
   - `/music/vu` shows the coming-soon page with no player;
   - mobile (390 px) and desktop screenshots of home, music, `/music/vu`, projects, about;
   - social card metadata (og:image, title, description) on home and projects;
   - reduced-motion visitors get the static poster.

## Part 4 – production (only after "approved for production")

1. `pnpm build` (production), then
   `wrangler pages deploy dist --project-name rdelune-personalsite --branch main`.
2. Remove **only** the `me.rdelune.dev/*` route from `rdelune-personalsite-pause`.
   Keep the Worker itself so the pause can be re-applied by re-adding the route.
3. Check the live host: the pause `sw.js` is replaced by the real worker (one reload),
   `robots.txt` now allows crawling and lists the sitemap, headers from `_headers` apply,
   HTTPS redirect is on, the step-6 URL list returns 200, and
   `rdelune.dev/links/` → "Music & personal projects" opens the live site.
4. Fast-forward `main` to `codex/visual` and push both.
5. Record `artifacts/deployments/<date>/restore.json` (deployment id, worker change,
   checks, rollback: re-add the route).

## Part 5 – rdelune-website (no deploy)

Repo: `~/Desktop/Code/rdelune/rdelune-website`, branch `feat/offer-pages-ui`.
1. Commit `src/app/links/` and `public/images/brian-links-portrait.jpg` on their own,
   matching what is live at rdelune.dev/links (compare against
   `/private/tmp/rdelune-links-release` if it still exists).
2. Group the ~36 other modified files into logical commits (copy, analytics/consent,
   offers, portfolio data, AI-facing markdown/sitemap). Run lint, typecheck and build;
   list anything that doesn't build. Don't merge to `main` or deploy.
3. Add the footer "Company" link "Music & personal site ↗" → `https://me.rdelune.dev`
   (from personalsite TODO). Preview build only.
4. LinkedIn URL check: the links page uses
   `linkedin.com/in/brían-diolún-08015b64`, Brian's CVs use
   `linkedin.com/in/brian-dillon-08015b64`. Report which one is canonical (or whether one
   redirects) so they can be made consistent.

## Report (artifacts/plan34/REPORT.md)

Keep it short: commits made (hash + one line) in both repos; what Part 2 changed and
the tests added; check-media/check/test/build results; staging URL and the step-6
results with screenshot paths; anything blocked or needing Brian's decision; the
exact commands for Part 4 if it hasn't run yet.
