# Studio finishing plan — late November / early December 2026

Prepared 5 November 2026. This is a proposal and initial inventory, not an implemented editor or a completed publication. The user's request defines the scope; existing repository documents are background and technical evidence, not new requests to execute.

Update: the private version-selection increment is now implemented at `/studio`;
see `STUDIO-VERSIONS.md`. The user selected private studio playback and deferred
album assignments. The full session board, public override workflow and automatic
Roam reconciliation below remain proposals.

## What is already verified

- The site already serves a private development-only `/unreleased` page. `LOCAL_TRACKS_DIR` currently points to `/Users/briandillon/Desktop/ROAM3/TRACKS I WILL RELEASE`. Extend this existing listening surface.
- That folder contains **84 MP3 recordings**: giggin 34, vu 22, Potentiak 18, BIN 4, Yoghurt 3, Suas Anseo 3. There are no Ableton `.als` sets there. Sidecars are not tracks. There are multiple versions and two possible mix recordings (`ROAM_MIX_2026` and `VU_ALBUM3`). These are not 84 distinct songs.
- The site's checked-in catalogue contains **121 distinct published renders in 29 albums**, with 136 album memberships. Its source timestamp is **10 October 2026**. Public playback and the live feed have not been reverified in this planning pass.
- Roam's database has **185 distinct songs** marked published in at least one album (202 memberships). Of those, 124 songs / 136 memberships belong to albums flagged both published-to-website and active. Album visibility, song publication and playable audio are separate facts.
- The website's track IDs are **render IDs**, not Roam song IDs. All 121 website render IDs have a non-rejected song link in the database. A song can appear in more than one album and have several versions.
- Roam's active configured project source is `/Users/briandillon/Desktop/Roam2/PROJECTS`. Locate each song's actual set using Roam's song/project links before checking locators or saving `_SAFE` copies.
- The additional shared folder has not yet been identified or inventoried.

Private supporting files are in `.local-tracks/studio-plan/` (already excluded from Git and outside public assets):

- `INVENTORY.md`: all published site tracks in album order, then all 84 local recordings in a provisional audition order.
- `session-queue.csv`: editable audition order and local version candidates.
- `roam-publication-flags.csv`: every marked-published song/album relationship, including hidden albums.
- `inventory.json`: source metadata and explicit render-to-song links.

The database was opened read-only as an immutable snapshot; no app imports, migrations or writes were run. Refresh the export from the active Roam instance before implementation, especially if it has since changed. Name matches in the local inventory are candidates only; no recordings have been merged or declared identical.

## Recommended first version

A private **Studio** view alongside `/unreleased`, with one row per confirmed song and expandable versions. Show all known songs, with filters for published, recent/local, shared-folder, unreviewed, session queue, finished and parked. A separate version is not a separate finishing task unless it is deliberately an A/B variant.

Each row needs:

- Persistent song identity, Roam song ID where known, render ID per version, source paths and a fingerprint; a local ID for unmatched songs.
- Editable session priority, Up/Down controls and drag reordering. Session order stays independent of album running order.
- Play selected version, switch A/B, timestamped listening notes, and the next concrete action.
- Status: unreviewed → finish next → working → ready for check → `_SAFE`; parked/skipped remains visible with a reason and revisit condition.
- Album memberships and separately ordered draft album assignments. Support several albums per song.
- Checks for drums/rhythm/groove, A/B arrangement, locators, levels, full listen, project health and final export.
- Visible publication/visibility/version state and pending-resync indicator.

Persist edits in a private local JSON file through a loopback-only local service, using atomic writes and a revision check to prevent silent overwrites. Provide JSON export/import and a CSV session sheet. Browser storage can cache UI preferences, but must not be the only copy of priorities or notes. The existing phone gateway forwards GET/HEAD only: phone editing needs an explicit authenticated write design; keep phone access read-only initially.

## Delivery sequence and acceptance

1. **Reconcile the inventory.** Read the current Roam export, site snapshot, release folder and identified shared folder. Keep source provenance and unavailable files visible. Resolve duplicate aliases and selected versions explicitly; distinguish mixes from songs. Accept when every discovered audio file is represented and each merge has evidence or a recorded decision.
2. **Build the private session board.** Add durable order, statuses, notes, version playback and draft album membership. Start with a provisional audition queue: giggin → Yoghurt → Suas Anseo → Potentiak → vu → BIN, latest filesystem modification first within each, possible mixes last. This is not a musical ranking or a claim about creation dates. After a short audition, promote the most promising near-finished tunes; put expensive rescues in Parked. Accept when edits survive restart and export/import, and the full list is searchable and reorderable.
3. **Add the version shortcut below.** Start with one song as a reversible trial. Accept when the selected new audio plays, old audio can be restored, and the operation survives catalogue refresh without losing its mapping.
4. **Prepare the session sheet.** For each selected song record one objective, source set, chosen version, time budget, checks, album intention and stopping rule. Freeze/export a dated snapshot before the first late-November / early-December session. Keep the rest of the catalogue available, but make a small executable queue for each session.
5. **Reconcile back into Roam.** Review song/version links and draft album changes; apply through supported manager operations, regenerate its showcase, then run site sync. Retire only overrides whose versions and memberships have been verified upstream. Accept when a subsequent clean sync reproduces the intended catalogue and priorities/notes remain intact.

## Documented shortcut: new audio now, Roam reconciliation later

Do not make `src/content/showcase.json` the editable working database: `pnpm catalogue:sync` replaces it. Introduce a separate **version override manifest**, applied after the normal publication projection. Keep studio-only selections separate from public overrides.

For each change, record an operation ID, Roam song ID if known, previous site render ID and URL, new local version ID, content hash, source path, duration, destination URL where applicable, scope (private/public), timestamp and pending-resync status. Keep album overrides separate from audio selections. Never invent a Roam render ID for a local file.

Workflow:

1. Select the song and new render. Explicitly resolve ambiguous matches; an MP3 with a similar filename is insufficient proof. Retain the previous version.
2. For private listening, stream it through the existing local audio route and select it in the Studio manifest. No catalogue publication is needed.
3. For a public replacement, validate the export, upload to a new content-versioned object key, verify MIME, duration and range seeking, and add a public override. Rebuild/deploy using the site's existing release workflow. Album additions require a deliberate public membership change rather than inheriting private draft assignments.
4. Recompute waveform/section/visual analysis for the new audio identity. Invalidate incompatible old timings and beat offsets; do not attach old analysis to a changed arrangement. Keep any reusable authored notes for review.
5. Run sync against a staged upstream snapshot, then reapply valid overrides by explicit identity. If a target disappears or mapping is ambiguous, stop and report a conflict instead of dropping the edit. Retain the previous complete catalogue on failure.
6. Later import/select the matching render in Roam, reconcile album membership/order, regenerate its feed, sync again and compare content versions. Clear the override only when the replacement is represented upstream. Record the reconciliation outcome.

Rollback selects the previous version/manifest revision; public objects remain available until reconciliation and rollback checks pass. A completed trial must demonstrate both rollback and resync preservation. Exact CLI/UI commands belong in the implementation runbook after these capabilities exist; the override manifest is proposed, not a currently available command.

## Finishing criteria and studio routine

For each song, first listen without editing and state one problem worth solving. Then:

1. **Drums, rhythm and groove:** check kick/bass interaction, timing, swing, dynamics, fills and transitions. Assess groove in context; avoid changing every hit simply because the grid differs.
2. **A/B structure:** preserve useful alternate passages as named A/B sections or separate saved versions before cutting. Give each section a clear role and check the transition between them.
3. **Locators:** verify actual Ableton arrangement locators for Intro, A, B, transitions and End as appropriate. Exported MP3s and automatically detected website sections do not prove locators exist in the set. Confirm them against the chosen arrangement version.
4. **Levels:** compare references and versions at matched listening loudness. Measure integrated loudness, short-term loudness and true peak; equal peak readings do not mean equal perceived volume. Use gain adjustment for auditioning first. Fix balance/dynamics in the project when needed, then check the album sequence. Decide final delivery targets per release; do not force every style to one loudness number or bake player normalization into the master by accident.
5. **Stop rule:** proposed default is a 15-minute diagnosis and one focused 45-minute pass. If there is no clear improvement, park it with a reason and a specific next condition. These limits are adjustable; they prevent indefinite rescue work. Preserve the audio and set.
6. **`_SAFE`:** after the checks and a full uninterrupted listen, save a new dated set copy with `_SAFE` in its name and retain its verified render. Record the set path, render hash and check date. Treat it as a finish checkpoint; continue experimentation in a separate working copy. A filename containing SAFE is not, by itself, evidence of completion.

Other useful gates: missing samples/plugins, a recoverable project backup, export start/end and reverb tails, clicks/clipping, mono/low-volume checks, headphone and speaker translation, final track titles, release credits/rights where applicable, and an album-order listen. Ensure project dependencies are collected or otherwise recoverable before travelling to the studio.

For each session, choose a manageable handful of songs, alternate a difficult task with an easy finish, and end with fresh exports plus a dated queue backup. Keep the published catalogue as reference material; being published does not automatically mean a track must be reopened.

## Open decisions

1. Exact path/link of the additional shared folder.
2. Whether the version shortcut is private studio playback or public music-page replacement.
3. Whether album edits are draft intentions until resync or immediate Roam changes.
4. After the initial audition, desired release/album priorities and available session dates/hours. Defaults above can be adjusted without blocking inventory work.

## Implementation checks

Use focused tests for identity mapping, duplicate candidates, persisted ordering, version invalidation, conflict handling, override survival through sync, and rollback. Manually check playback/seek, keyboard reordering and reload persistence. Verify private paths, notes, sources and unpublished audio never enter production output. Check project locators and `_SAFE` copies in Ableton itself. Do not infer these checks from an MP3 filename.

No source audio was copied, uploaded, renamed or normalized during this planning pass. No Ableton project, publication state or album membership was changed.
