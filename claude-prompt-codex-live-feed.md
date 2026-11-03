# Codex prompt: live Roam Studio feed, track dates, single-track links

_Written by Claude, 2026-11-01, for Brian. Run after `ableton_manager/claude-prompt-codex-track-dates.md`._

## Why

Releases come from `src/fixtures/showcase.sample.json`. Brian publishes tracks from Roam Studio and wants them to appear on the site without copying files by hand. This is the ROADMAP item "Shared music inventory → Live feed at build time / Handle schema_version / Rebuild on publish". Roam Studio now adds `schema_version: 2` and per-track `track_date`, `track_date_source` and `place`, and can call a Cloudflare Pages deploy hook after each publish.

Already done, so don't rebuild it: `/music/[slug]` release pages with artwork as `og:image`, the persistent player, Media Session, the PWA, storyboards and cues for 19 tracks in `public/data/{tracks,storyboards,cues,layers}`.

## Prompt

```
Read SPEC.md, DECISIONS.md, ROADMAP.md, scripts/prepare-fixture.mjs, src/lib/catalogue.ts,
src/pages/music/[slug].astro, scripts/build.mjs, scripts/build-storyboards.mjs and LAUNCH.md first.
There are uncommitted changes in the working tree; build on them. Record each decision you make as the next D-0xx entry
in DECISIONS.md, and tick/move the ROADMAP items you complete.

1. Live feed at build time
   - scripts/fetch-feed.mjs: fetch https://audio.rdelune.dev/showcase.json (URL from env SHOWCASE_FEED_URL,
     defaulting to that). Validate the fields the site uses, and accept schema_version absent (=1) or 2.
     Write the result to a gitignored src/data/showcase.json plus a last-good copy. If the network fails or
     validation fails, use the last-good copy and print a readable warning. Fail the production build only
     when there is no usable copy at all. Keep the fixture for tests and `pnpm dev` when offline
     (env SHOWCASE_SOURCE=fixture|live, default live for build and fixture for tests).
   - The existing eligibility rules stay exactly as they are (album active, track is_published, r2_url, mp3,
     trusted section sources).
2. New fields: pass trackDate, trackDateSource and place (nullable) through to catalogue tracks. Show
   nothing new in the UI yet, except that a release's year falls back to the newest trackDate year when
   release_date is empty. These fields are for the later photo/places work.
3. New tracks get visuals automatically: when the live feed contains a published track with no
   public/data/tracks/<id>.score.json, the build (or a separate `pnpm tracks:analyse` that the build calls)
   generates its score and storyboard with the existing pipeline from the public MP3. Cache by track id +
   audio sha so it never re-analyses unchanged audio. A failure for one track logs and falls back to the
   existing missing-score behaviour; it never blocks the build. Saved cues in public/data/cues/ always win
   (D-078).
4. Single-track links: /music/<release>?track=<id> (plus optional t=, reusing the mix deep-link time
   parser and the D-023 staging semantics) highlights that track row and stages it, without autoplay. The
   release page's Share/copy-link control copies a link to the active track at its current time when that
   track is playing. og:title uses the track title when ?track= is present only if the static output
   allows it; otherwise leave metadata at release level and note that in DECISIONS.
5. Rebuild on publish: document in LAUNCH.md how to create the Cloudflare Pages deploy hook and paste it
   into Roam Studio's ROAM_SITE_DEPLOY_HOOK setting. The build must work in Cloudflare's environment with
   the live feed.
6. Tests: feed validation (v1 and v2, bad JSON → last-good fallback, no copy → failure), eligibility
   unchanged against the fixture, trackDate passthrough and year fallback, analysis cache key and failure
   isolation, ?track= parsing/staging. `node scripts/test.mjs`, `pnpm check` and `pnpm build` must pass.
   Update README.md's stale line that says Media Session is outstanding.
```
