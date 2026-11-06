# Studio master list and quick version updates

The working list is **`.local-tracks/studio/TRACKS.md`**. Tell Codex which tunes to move, rename, park, assign to albums or publish. There is no need to use `/studio`. All changes remain private until publication is requested, and Roam Studio is reconciled later.

The list combines the checked-in published catalogue with every recording in `LOCAL_TRACKS_DIR`. One tune can have several versions and belong to several albums. The initial session order follows the supplied Vũ and Suas Anseo arrangement screenshots, then other local exports by modification date, then published references. This order is provisional, not an assessment of musical quality. Filesystem modification time is not a composition date.

AMBO_X1s21 is named **Sa Pa**, as requested. It is separate from `sapavmmbus`. The initial inferred album sequences are recorded with provenance in the private library. Albums retain separate running orders; changing session priority does not reorder an album.

## Through chat

Examples:

- “Refresh the folder and use likely new versions.”
- “Move Sa Pa to the top of the session list.”
- “Add Heartak to Vũ, after Eve.”
- “Remove Xmastechno from Suas Anseo.”
- “Put Skipping Bansko before Outhere.”
- “Park this tune; too much work on drums.”
- “Publish the Vũ draft.”

The agent reads the saved list before applying a change. Publication is a separate operation: first stage the intended album/audio changes, validate source identities and streaming media, upload new content-versioned audio, build/check the public catalogue and deploy through the existing site release workflow. The private list is not automatically consumed by production builds. No publication happened during initial matching, and no automatic Roam importer is provided.

## Local maintenance commands

`node scripts/studio-manage.mjs refresh --apply` scans the configured release folder, reads Roam's SQLite song/render aliases without importing the app, applies unique published-song associations and saves the list. It selects likely versions using explicit DN/CM version suffixes, then modification time; it excludes BIN from automatic selection and retains ambiguous associations separately. A matching filename or alias establishes a likely relationship, not listening approval or proof that an export is newer than the public audio. Read `.local-tracks/studio/match-report.json` for the latest evidence and exceptions. All versions remain listed.

Existing titles, session order, manual associations and album drafts survive refresh. Missing files are retained and flagged. Changed audio receives a new fingerprint and version-specific player identity, with prior metadata in history. Keep old audio files or backups if you want to recover earlier sound; metadata history cannot restore overwritten audio. Run refresh when adding or replacing files; there is no background watcher.

For a report without applying selections, omit `--apply`. This updates only the match report. It does not modify the library or chosen versions.

The CLI also supports:

```sh
node scripts/studio-manage.mjs album 'Vũ' add 'Heartak'
node scripts/studio-manage.mjs album 'Vũ' remove 'Heartak'
node scripts/studio-manage.mjs album 'Vũ' reorder 'Tune A' 'Tune B'
node scripts/studio-manage.mjs order 'Sa Pa' 'Outhere'
node scripts/studio-manage.mjs rename TUNE_ID 'New title'
```

Reorder requires the complete current album membership. `set` explicitly replaces it. Session `order` moves the named tunes to the front and retains the rest. Ambiguous names must be specified by the stable ID shown in the master list.

## Editing the list directly

Move whole rows in **Ordered tunes** to change session priority. Edit Tune, Status or Next action as needed. Keep each tune and its ID exactly once. Under an **Album** heading, add/remove/reorder the numbered lines containing tune IDs. The Albums column in the main table is a generated summary.

Then ask Codex to import your edited list, or run:

```sh
node scripts/studio-manage.mjs import-list
```

Import validates the whole edit before saving. Do this before a refresh, which regenerates the Markdown from the saved library. New recordings are discovered with refresh, not by inventing IDs in the table.

## Listening and reconciliation

With `pnpm dev` running, ordinary local `/music` pages use selected versions and draft album sequences. Reload after saved changes. This development-only projection never changes the published JSON snapshot or static production output. Replacement audio uses a version-specific player identity, so old published section timing, beat offsets and visual analysis are not attached to the new arrangement. Unchanged recordings retain their published analysis. If selected audio has changed or disappeared without refresh, it is not silently accepted as the saved version.

Private durable files, all excluded from Git and public assets:

- `.local-tracks/studio/library.json`: ordered inventory, version provenance, draft albums, explicit associations and edit history.
- `.local-tracks/studio/versions.json`: published-song replacements, original upstream identities, file fingerprints and rollback history.
- `.local-tracks/studio/TRACKS.md`: editable reading view of the library.
- `.local-tracks/studio/match-report.json`: latest matching report.

Back up the whole studio directory. The `/studio` picker remains optional; its export now contains both version history and library data. Exports include private paths. The existing phone gateway is read-only.

Later Roam reconciliation uses explicit render-to-song links, selected-file fingerprints and the album histories. Apply render selections and album membership/order through supported manager operations, regenerate its feed, sync the site, and compare versions before clearing pending work. Catalogue sync does not overwrite these private files.

## Compact production worksheet

Open `http://127.0.0.1:4357/worksheet`. It is a private, compact working surface separate from the music pages. The Vũ draft now begins with **Outhere_DN2**, followed by the earlier nine-track sequence. All ten Vũ tunes start with “Add / review Ableton locators” as the next action.

- **View** filters by album or shows all 163 tunes. Search includes tune aliases, project path/name and production notes.
- **Order** selects independent session priority or album sequence. Drag a row, or use ↑ / ↓. Moves are saved immediately. To reorder the complete inventory, choose All tunes.
- **Play** auditions the selected recording inline. **Demo** opens its listening page, starts that recording and enters the full-screen listening view. Browser autoplay restrictions may require pressing Play. All ten current Vũ selections already have valid cached analysis.
- Click a tune or its notes to edit title, status, next action, notes and the working project name, then Save changes. Notes survive reordering and title changes.
- Click the likely project name to open the associated `.als` set in the default macOS app. The editor also shows the full file link, alternatives, earlier names and actual locator names/beat positions. It does not rename or resave the set.
- **Locators complete** is a manual review check, separate from the detected existing-locator count. No production checkbox has been inferred from the mere presence of markers.

Project associations are stored with confidence, alternatives, path history, file identity and content fingerprint. `node scripts/studio-manage.mjs projects` refreshes these links from current `ROAM3/PROJECTS2026` sets and existing Roam song/project links. Renames within the working collection can be followed by file identity; notes stay attached to the tune's stable ID. A new Save As file with a new identity may need an explicit association. Tell Codex about it rather than creating a second tune. Saved working names are labels and do not change the underlying filename.

Initial project pass: **145 / 163** tunes have an existing likely set; **18** remain unlinked. All ten Vũ tunes have exact export-stem associations. Project matches are suggestions, not confirmation that the set is musically the final revision. Project scanning is read-only. No locators were added or changed in Ableton during worksheet setup.

The Markdown list is now compact, with album sequences and version provenance collapsed and project/listening links on its master rows. It remains an alternate editable view, not a second independent database.

## Latest-project confidence and finishing gates

A filename match is an association, not proof of the newest musical revision. The worksheet now labels these separately. Project refresh also checks related branches, sibling sets and the selected project's Backup folder. It reports newer-dated, different-fingerprint related sets; newer identical copies and other tunes stored nearby are listed separately. It preserves the selected working set rather than silently switching to a newer timestamp.

The scan covers `ROAM3/PROJECTS2026` and existing accessible Roam links. It cannot establish what is on unmounted drives, in unlinked folders, in cloud-only copies, or unsaved in Live. A copied/touched file can have a misleading date. Different `.als` fingerprints establish different file contents, not which arrangement sounds right.

Before the Vũ locator pass, the saved audit flags **intrvl_ln** (the `_DN` set and a backup) and **Cloud Again** (EPNASION / DN branches) for comparison. Monica/Stay Sharp sets in the Cloud Again folder are not assumed to be Cloud Again revisions. Existing selections remain unchanged. Targeted reminders are in those tunes' notes.

To establish the intended working set: review alternatives, open the set in Live, check the arrangement and dependencies, render a distinctive passage using known export settings, and audition it against the intended listening version at matched level. Then use the editor's **confirmed working revision** checkbox. Confirmation is tied to that set's SHA-256 fingerprint and timestamped. Saving confirmation rehashes the actual file; changed files must be rescanned and reviewed. It is a manual working-set decision, not a claim that every possible location has been searched.

The collapsed **Project confidence & finishing guide** keeps the table compact. Each row also shows progress through 13 manual checks, editable inside the tune:

1. Project/sample/plugin health and recoverable backup.
2. Drums, rhythm and groove.
3. A/B arrangement and useful contrast.
4. Balance, focus and masking.
5. Low end, phase and mono.
6. Clean edits, fades, automation and tails.
7. Peaks, dynamics and unwanted distortion.
8. Headphone / second-system / low-volume translation.
9. Matched listening levels and album transitions.
10. Actual Ableton locators.
11. Fresh full-length listen.
12. Verified rendered export and dated `_SAFE` checkpoint.
13. Release title, credits, relevant permissions and album sequence.

Nothing is ticked automatically. These are practical review prompts, not a measurement-derived guarantee of quality. Meter readings alone do not establish a good mix. Keep work focused and park time sinks deliberately. The guide links to Ableton's official file-management and export documentation; choose delivery settings for the actual release rather than forcing a universal loudness number.

Outhere demo update: after the user confirmed that `vu/Outhere_DN2.mp3` starts at bar 1, its seven saved ALS locators were imported at the verified constant 120 BPM. Active private authoring is `.local-tracks/authoring/outhere-dn2.json`, bound to both the audio and ALS fingerprints. The demo now has authored palette/motion sections starting at 0, 8, 16, 39.9567, 64, 80 and 96 seconds. Existing audio analysis was reused and the immutable storyboard cache/manifest rebuilt for this local recording only. Worksheet Audio remains an inline audition; Demo opens these visuals. Future set or export changes require a reviewed reimport so timing and visual choices stay associated with the correct version.

Playback UX update: primary **Play** now opens the visual player from the worksheet or normal music/local-track rows. **Preview** is the explicit audio-only worksheet action. The visual player has a persistent **Back to list** control; browsing has a persistent **Visuals** control (F still toggles the view). Worksheet playback returns to the worksheet through the recorded return path. Canonical tune names are used in the player while local lists retain the source filename for version identification.

Outhere's first 0–8-second section is now an authored build: stream motion and glow rise over the entire section, particle density grows from 55% to full baseline without exceeding the existing density budget, and a small Build progress indicator follows the audio clock. The state reconstructs from section time rather than accumulated animation history. Later section looks and camera positions remain the established locator sequence. Local replacement tracks on ordinary album pages now carry the same verified local storyboard URL and build metadata, so they do not require the separate Demo path to receive authored visuals.
