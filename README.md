# Brían Diolún — music, mixes and software

Static Astro site with a persistent native audio player, ambient visuals, selected work and installable PWA browsing. The current system is documented in `docs/ARCHITECTURE.md`; release operations are documented in `LAUNCH.md`. Audio streams separately from the site and is never included in the offline cache.

## Licence

The software code is licensed under the [MIT License](LICENSE). Music, mixes,
cover artwork, photographs, written content and CV content are all rights reserved
and are not covered by the MIT licence.

## Run from a clean copy

Prerequisites: Node **22.23.4 or newer** (verified here with 24.22.1), pnpm
**10.5.2**, Python 3 with **NumPy and SciPy**, and FFmpeg/ffprobe on `PATH`.
The Python/audio tools are required by opt-in `pnpm test:local`, which generates synthetic
audio in temporary folders and also requires the private Vũ studio library/manifest.
`pnpm test` needs no private media, Python or FFmpeg. Set `MIX_PYTHON` if the intended Python is not
`python3`. Install these prerequisites before entering an offline sandbox.

From the unpacked `personalsite/` folder, with no `.env.local` and no `LOCAL_*`,
`PUBLIC_MIX_MEDIA_BASE` or `PREVIEW` environment overrides:

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm build
pnpm dev
```

Open **http://127.0.0.1:4357/**. For a preloaded pnpm dependency store, use
`pnpm install --offline --frozen-lockfile` to prohibit package downloads.
A fresh offline machine without that cache cannot install this bundle; the zip
contains neither dependencies nor tool binaries. Use a compatible Linux cache
for Linux, including its platform-specific native packages.

No fixture-mode switch is needed: normal preparation reads the checked-in
`src/content/showcase.json` snapshot, local scores/artwork and the nine referenced
`inputs/mixes/*/tracklist.txt` files plus the visual mapping
`inputs/signatures.json`. It does not fetch the live catalogue.
The upload omits audio, private photos/photo indexes, local libraries, R2
credentials and live services. Browsing and local visuals work without them;
release Play actions still reference external published audio and cannot play
when offline. Mix playback needs a configured media host. Do not run
`catalogue:sync`, `check-media.mjs --remote` or publication commands offline.

The default Node test suite requires no browser download. Separate `verify-*` and
capture scripts use Playwright and need its matching browser installation;
real playback, device recovery and GPU acceptance need additional media/devices.

## Local preview

The clean-copy commands above also work in the source repository. Use a current
Node executable on `PATH`, or set `PERSONALSITE_NODE` for the Astro launcher.
The verified clean-copy development server runs in the foreground and hot reloads
source changes. Keep it in a terminal and use Ctrl-C to stop it.

For unpublished local recordings, set `LOCAL_TRACKS_DIR` in `.env.local` and
restart development. **Local — DEV ONLY** opens `/unreleased`, with tracks grouped
by folder and playable through the persistent player. It requires `ffprobe` on
PATH, reads files in place, and supports byte-range seeking. Sidecars and hidden
files are ignored. No audio is copied or uploaded; local pages and metadata are
excluded from static builds. Restart development after adding or renaming files.

For private versions, session order and album drafts, use the master list at
`.local-tracks/studio/TRACKS.md` through chat or edit it and ask Codex to import it.
`node scripts/studio-manage.mjs refresh --apply` discovers recordings and selects
likely associated versions. Local music pages reflect the private drafts; static
builds retain the published catalogue. `/studio` remains an optional picker.
See [studio workflow history](docs/history/STUDIO-VERSIONS.md) for editing and later Roam reconciliation.

For “update Vũ”, run `npm run vu:update` after any explicitly requested recording/set
selection. This re-reads the selected sets' locators and resolves private progression
draft cards; it does not change a track's render or set. `npm run progressions` previews
the tables without writing, and `npm run progressions -- --write` applies them.
Review progression, reverse, max stage and card overrides on `/lab/storyboard?album=vu`.
Contact sheets are saved locally in `artifacts/progressions/`.

For phone access on **trusted Wi-Fi**, run `pnpm dev:phone`. It starts a separate
loopback-only development server and prints a private link to open on your phone.
Wait for Astro to be ready, keep your Mac awake, and use the same Wi-Fi on both
devices. Treat the link as a password. The gateway binds only to your Mac’s
private IPv4 address, checks the exact host, and requires a random session cookie
for every page, audio and analysis request. Only GET/HEAD requests are forwarded;
the development websocket is disabled, so refresh manually after editing.
Nothing is uploaded or added to production builds. Ctrl-C stops access; restarting
creates a new link and invalidates old sessions. This uses unencrypted HTTP: use
only a trusted network, never port-forward it or expose it through a public tunnel.
If there are several network adapters, set `PHONE_HOST` to the Mac’s Wi-Fi IPv4
address. Some guest networks block communication between devices.

For private access away from home, connect your Mac and phone to the same
Tailscale account. Set `LOCAL_REMOTE_HOST` in `.env.local` to your Mac’s exact
Tailscale DNS hostname (for example, `my-mac.example.ts.net`), then restart the
development server. With the site running at `http://127.0.0.1:4357`, run
`tailscale serve --bg http://127.0.0.1:4357` and open the resulting HTTPS address
with `/unreleased` on your phone. Tailscale must be connected on the phone; your
Mac must remain awake, online, and running the site. This uses private Serve,
not public Funnel, and does not upload the recordings. Stop remote web access
with `tailscale serve --https=443 off`. If Astro reports a different port, point
Serve to that port instead.

`pnpm local:analyze` generates automatic song sections, energy/band scores and
storyboards for the local library. It reuses the installed Python 3.11 analysis
environment (`MIX_PYTHON` can override it), FFmpeg and ffprobe. Results stay in
ignored `.local-tracks/`, keyed by source audio and analysis recipe. Re-running
reuses unchanged results; changed recordings lose eligibility until reanalysed.
Refresh `/unreleased` when analysis finishes, then choose **Demo** next to a track
for the listening view. Press **Esc** to return. Detected sections are suggestions,
not confirmed musical annotations; no instrument stems or beat grid are invented.

See [LAUNCH.md](LAUNCH.md) for the production domain, security headers, preview indexing policy, CI, and deployment checks.

See [the current architecture](docs/ARCHITECTURE.md) for rendering, authored Vũ playback and the retired visual paths. Historical visual specifications remain in `docs/history/`.

## Writing desk

In local development, open `/writing` and choose **New piece**, or click a piece
to continue writing. The desk saves about a second after you stop typing. **Saved on
your Mac** confirms the file has been written. New pieces start as private drafts
and appear in your local Writing list.

The formatting buttons add simple Markdown marks. The animated scene stays visible around a dark writing surface. The editor opens
with navigation hidden; **Show navigation** or Escape brings it back.
**Music** opens a compact browser for tracks and playable mixes, with search and
album filtering. Selecting a recording closes the drawer and returns focus to
your words. Playback, next-track and volume controls share the existing player.
Description, date, tags and the web address live under **More options**.
The web address follows the title while a piece is a draft; edit it to choose
your own. Removing a draft moves it to ignored `.writing-desk/removed/`.

### Drafts stay private

Drafts are saved in the ignored `.writing-desk/drafts/` folder, never in
`src/content/posts/`, so they cannot be committed to the public repository or
built into the site. The phone link and Tailscale cannot open the desk, its API
or previews, and the Writing list hides draft titles and text there.

### Publishing

**Publish** moves a piece into `src/content/posts/` (named after its web
address) and puts it on me.rdelune.dev in one step. It needs a title and no
placeholder text; an empty description becomes the first sentence. The bar
under the editor then shows **Published**, or **changes not live yet** after
you edit it, with **Update live site**. **Unpublish** moves the piece back to
private drafts and updates the site. **Preview on the site** opens the saved
piece in the real article page before anyone else can see it.

Publishing builds the site from your **last commit**, never from uncommitted
work, plus published writing and album edits, then uploads it with your Mac's
Wrangler login (`npx wrangler@4.81.0 login` once). The desk shows each step and
says how many uncommitted changes were left out. Logs are kept in
`.cache/site-publish/`. The same button drives `/albums`.

Published articles are in `src/content/posts/`. Previous file contents are kept locally in
ignored `.writing-desk/history/`; download them through **Previous versions**.
Browser storage also keeps unfinished edits to recover after a failed save or
reload. Conflicting edits made elsewhere are blocked: download your current text,
then reload and compare. The editor and its API accept local Mac access only;
the existing phone gateway and Tailscale access are not editing environments.
Existing MDX files can be edited as source; their component code is preserved,
but the desk preview renders Markdown only. Refresh manually after changing
editor code; article saves deliberately do not reload the active writing desk.

Run `node --test tests/writing-desk.test.mjs` for storage and recovery checks.
With a local dev server running, `WRITING_URL=http://127.0.0.1:4357 node
scripts/verify-writing-desk.mjs` exercises the browser flow using Chrome and
removes its temporary drafts afterward. Screenshots go to `.cache/writing-desk/`.

## Albums

In local development, `/albums` lists every album on Music. Drag albums or use
the arrows to set their order (or **Order newest first**), open **Tracks** to
reorder a running order, play a track, take it off the album (**Put back**
restores it), or archive and restore an album. Every change saves immediately,
can be undone, and is marked **not live yet** until you press **Publish to
me.rdelune.dev**.

The **Track pool** beside the albums lists tracks taken off albums and the
recordings in your local tracks folder (`LOCAL_TRACKS_DIR`). Choose an album
and **Add** a track to it; **Remove** on an album sends a track back to the
pool. Local recordings play from your Mac straight away and are marked
**uploads on publish**: Publish converts them to MP3 if needed, uploads them to
`audio.rdelune.dev/site-tracks/` with your Wrangler login, checks they are
reachable, then builds the site. They never appear on the live site before
they are uploaded. The choices live in `inputs/catalogue-edits.json` (album names
and public track ids only) and apply on top of Roam Studio's snapshot, so tracks
added later in Roam Studio keep appearing at the end. Production builds check
that archived albums and removed tracks are gone.

**Ableton** on a track opens the set you used most recently for that tune
(by macOS's last-opened date, or last save), looking at the set linked on
`/worksheet`, its suggested matches and the other `.als` files in the same
project folder (backups excluded). The message that appears offers the other
versions, newest first.

## Local studio as an app

In development the site offers a separate manifest, "rdeluna studio (local)",
so Chrome can install `http://127.0.0.1:4357` as its own app window (install
icon in the address bar, or ⋮ → Cast, save and share → Install). It opens on
`/albums`, has shortcuts to Writing, Local recordings and the Worksheet, and
uses no service worker, so it always shows your current code. The dev server
must be running for the app to load.

## Dev server

`pnpm dev` runs the dev server under a small supervisor (`scripts/dev.mjs`).
When code that runs inside the server changes (`astro.config.mjs`,
`scripts/*.mjs`, `.env.local`), it restarts the server by itself; open pages
reconnect and reload. Page and component changes never need a restart:
`scripts/dev-watch.mjs` checks `src/` and `inputs/` every second and passes on
any change the file watcher missed. `pnpm dev:once` runs the plain server.

## Commands

- `pnpm catalogue:sync` — fetch the full published Roam Studio catalogue, verify published audio and refresh optimized artwork. Builds use the checked-in `src/content/showcase.json` snapshot.
- `pnpm check` — prepare the minimal client fixture and type-check Astro/TypeScript.
- `pnpm run build:preview` — generate local static review output in `dist/`. This intentionally permits preview copy; do not publish this output.
- `pnpm build` — production build followed by content and site checks; any failure removes `dist`. Rejects any rendered `TODO(copy)` placeholders.
- `pnpm posters` — regenerate desktop/mobile AVIF scene fallbacks from deterministic code-generated point geometry. Uses Astro's installed Sharp dependency; no browser automation required.
- `node scripts/prepare-fixture.mjs` — validate the fields needed by this prototype and project eligible upstream tracks into minimal client data. Full upstream JSON Schema validation remains for the content-integration stage.

## Review surfaces

- `/` — ambient landing scene, navigation and persistent player.
- `/music` and `/music/anna-doni` — checked-in release catalogue and detail page.
- `/mixes` — the full mix archive. Verified uploaded recordings play here; recordings not yet hosted here link to their existing Mixcloud pages. Development also plays locally derived streams.
- `/work` and `/about` — CV and biography. Writing and lab routes are development-only.

The persistent player includes queue/shuffle, time links, mix resume and Media
Session integration. Real-device interruption/recovery, host CORS/range behavior
and listening acceptance remain separate from offline unit and build checks.
Current implementation and acceptance gaps are recorded in `docs/ARCHITECTURE.md` and the historical `docs/history/ROADMAP.md` and
`docs/archive/EXPERIENCE-REVIEW.md`.

Build an upload from the current working tree with:

```sh
bash scripts/make-upload-bundle.sh
```

It writes `../personalsite-upload.zip`, lists the archive, checks excluded paths
and reports its size and largest entries. An optional first argument selects
another output path outside this repository. JPEG/PNG copies in the archive have
EXIF, XMP/IPTC, text and comment metadata removed without recompressing pixels.
No files are removed or images altered in the source tree.

The upload copy uses placeholder CV contact details, replaces the shared layout's
personal LinkedIn links, and omits the CV PDF and its download link. The source
CV, PDF and live site remain unchanged.

## Particle continuity diagnostics

See [Plan E’s report](docs/archive/CONTINUITY-REPORT.md) for the GPU evidence, complete control
ownership inventory, trial-authoring schema and section comparisons. `/sky`
shows current control owners. On `/unreleased?debug=1`, press **J** or use
**Mark jump** to download the recent frame journal and screenshot pair.

Real trial authoring stays in ignored `.local-tracks/authoring/` files. Reanalysis
verifies master/ALS identities and retains last-good output on failure. Run
`node --experimental-strip-types scripts/verify-trial-authoring.mjs` to verify
preservation on copies. No catalogue-wide reanalysis is needed for this check.

### Locator arcs

The [locator convention](docs/locator-convention.md) maps Ableton structure to a five-rung visual arc without per-song look tuning. `npm run storyboards` compiles published inputs; `npm run arcs:report` prints source, rungs, peak and warnings. `/sky?ladder=0|1` compares the old path and the ladder, with a live timeline strip. [CODEX-ARCS.md](docs/archive/CODEX-ARCS.md) records the provisional values, rendered measurements, continuity evidence and listening clips. F1's upstream Ableton/SQLite/planner implementation is a separate repository task.
