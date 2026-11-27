# Codex plan 17: Pick up the new renders (7–14 Nov) and keep the studio list current

_Written by Claude, 2026-11-14 23:00 (Chiang Mai). Read-only check of `LOCAL_TRACKS_DIR` and `.local-tracks/studio/library.json`; nothing was changed._

## What Claude found

- **The studio list hasn't been refreshed since 5 Nov.** 23 audio files rendered into `giggin/` since 7 Nov are unknown to the library (11 tunes, plus one new sketch).
- **The matcher would miss most of them.** `family()` in `scripts/studio-library.mjs` strips `_dn…` but not `_CM26`, `_safe`/`_SAFE`, `_cm26_safe`, `SAFECM261`. So `stay sharp2_CM26_SAFE`, `atlya2_CM26_safe`, `xmastechno4_cm26_safe`, `cloudagain_cm26_safe`, `CLOUDAGAIN_CM26`, `AMBO_X1s21_cm26_SAFE`, `roundy123_CM26`, `reflecto5 (…)3_CM26` would each become a new orphan draft tune instead of a new version of an existing tune.
- **Several new renders are short clips, not full versions** (54–56 s: `atlya2_CM26_safe`, `Outhere_DN2x_SAFECM261`, `chloe`; 2:24 `roundy123_CM26`). "Newest file wins" would wrongly put a 54-second clip on Vũ.
- **Three selected versions are missing on disk:**
  - **Outhere** (Vũ #1, Suas Anseo #1, Dream Returner): `vu/Outhere_DN2.mp3` is gone. A copy exists at `giggin/Outhere_DN2 Project/Samples/Imported/Outhere_DN2.mp3`; another at `BIN/Outhere_DN.mp3` (older DN).
  - **Malay** (Telodyne Celcia): `Potentiak/Malay_DN.mp3`.
  - **Flaming Monks**: `Potentiak/friaryARR7-flamingmonks.mp3`.
- **Cloud Again** is published on Vũ but is not in the Vũ draft running order (draft: Kohnut Charm, Outhere, Sometimes Rain++, Roundy DN, Eve, Atlya, AiMB, Sa Pa). Flag it to Brian; don't change it.
- Worksheet v2 (Claude, 14 Nov) is still uncommitted: `scripts/local-tracks.mjs`, `scripts/studio-quality.mjs`, `scripts/studio-worksheet.mjs`, `src/lab/worksheet.astro`, `tests/studio-worksheet.test.mjs`.

## Render → tune mapping (proposed)

Lengths from ffprobe. All files are in `giggin/` unless noted. "Select" = make it the tune's selected version; the previous one stays as an alternative with rollback history.

| New render | Length | Tune (ID) | Albums (draft) | Currently selected | Proposal |
|---|---|---|---|---|---|
| `AMBO_X1s21_cm26_SAFE.mp3` | 7:33 | Sa Pa (`draft:cf7edf2db44c`) | Vũ #8 | `AMBO_X1s21.mp3` 16:53 | **Select** — this is the edit-down |
| `NIMAH GONE_dn_creep_dn3.mp3` | 4:11 | AiMB (`roam:229`) | Vũ #7 | `Potentiak/…_dn2` 6:22 | **Select** |
| `roundy123_dn1.mp3` | 3:57 | Roundy DN (`site:188666104`) | Vũ #4 | `vu/roundy123_dn` 4:17 | **Select** |
| `roundy123_CM26.mp3` (+ .wav) | 2:24 | Roundy DN | | | Add as version, flag as clip, don't select |
| `sometimes rain++_dn1_SAFE.mp3` | 4:32 | Sometimes Rain++ (`site:188631895`) | Vũ #3 | `…_dn1` 4:36 | **Select** |
| `atlya2_CM26_safe.mp3` | 0:54 | Atlya (`roam:982`) | Vũ #6 | `atlya2_dn_mycm` 7:09 | Add as version, flag as clip, don't select |
| `Outhere_DN2x_SAFECM261.mp3` (+ .wav) | 0:56 | Outhere (`site:188754103`) | Vũ #1, Suas Anseo #1 | `vu/Outhere_DN2.mp3` **missing** | Add as clip; fix the missing file (step 3) |
| `cloudagain_cm26_safe.mp3` | 5:07 | Cloud Again (`site:188666117`) | published Vũ | `vu/cloudagainagain…` 8:24 | **Select** (newest) |
| `CLOUDAGAIN_CM26.mp3` (+ .wav) | 7:13 | Cloud Again | | | Add as version |
| `Sick In Bansko_dn_cm26_SAFE.mp3` | 6:40 | Sick In Bansko (`site:188666116`) | Suas Anseo #5 | `Suas Anseo/…_dn_3` 5:20 | **Select** |
| `Sick In Bansko_dn_3_SAFEBUTNOTGREAT.mp3` | 8:53 | Sick In Bansko | | | Add as version, **never auto-select** (Brian's own "NOTGREAT") |
| `xmastechno4_cm26_safe.mp3` | 4:02 | Xmastechno (`roam:744`) | Suas Anseo #3 | `…_dn3_cm3` 6:10 | **Select** |
| `stay sharp2_CM26_SAFE.mp3` | 5:16 | stay sharp (`draft:57593a928ba1`) | — | `stay sharp2` 9:13 | **Select** |
| `zeroplusone [cratloe]_dns_cm26_safe.mp3` | 5:19 | Zeroplusone (`roam:360`) | — | `…_dns` 6:49 | **Select** |
| `reflecto5 (sera AWL-leavibg2)3_CM26.mp3` (+ .wav) | 4:43 | Reflecto (`roam:480`) | — | `Yoghurt/reflecto5_dn` 3:36 | **Select** (10 Nov, newest) |
| `reflecto5 (…)3_RECOVERED_safeCM26.mp3` (+ .wav) | 4:58 | Reflecto | | | Add as version |
| `chloe.mp3` (+ .wav) | 0:56 | — new | — | — | New unreviewed tune, no album |

## Prompt

```
Read SPEC.md, DECISIONS.md, STUDIO-VERSIONS.md, docs/locator-convention.md,
scripts/studio-library.mjs, scripts/studio-manage.mjs, scripts/studio-versions.mjs,
scripts/local-tracks.mjs, src/lab/worksheet.astro, and
docs/codex-plans/claude-prompt-codex-17-new-renders.md (the mapping table is the expected result).
Record decisions as the next D-0xx entries. Additive only. Never delete or move audio or .als files.
All of this stays private/local; publish nothing.

0. Commit first. The working tree has Claude's uncommitted worksheet v2. Run `npm test`, `npm run check`,
   `npm run build`; fix only what blocks them; commit as "Worksheet v2: passes, least-done-first, notes".

1. Version-suffix parsing (scripts/studio-library.mjs `family()` + version ranking).
   Treat these trailing tags as version tags, not part of the tune name, case-insensitive, any order,
   separated by _ space or -: dn, dn<N>, dns, cm, cm<N>, cm26, mycm, safe, safecm<N>, x (as in DN2x),
   recovered, notgreat / safebutnotgreat. Keep the existing [..] / (..) stripping.
   Expose the parsed tags on each version (e.g. tags: ["dn","cm26","safe"]) so the worksheet can show them.
   Fixture tests: every filename in the mapping table must resolve to the tune shown there.

2. Selection rules for refresh --apply (in this order):
   a. Never auto-select a version tagged notgreat, or anything in BIN/.
   b. Mark a version as "clip" when it is under 90 s, or under 40% of the currently selected version's
      length. Clips are listed but never auto-selected.
   c. A .wav and .mp3 with the same stem are one version: play and publish the .mp3, keep the .wav as master.
   d. Otherwise the newest render (mtime) becomes selected; the previous selection stays as an alternative
      with rollback history (existing behaviour).
   e. A file with no match becomes a new "Unreviewed" draft tune with no album (e.g. chloe).
   Write every decision with its reason into match-report.json.

3. Missing selected files. For each selected version whose file is gone (currently Outhere
   vu/Outhere_DN2.mp3, Malay Potentiak/Malay_DN.mp3, Flaming Monks Potentiak/friaryARR7-flamingmonks.mp3):
   search LOCAL_TRACKS_DIR for a file with the same stored sha256 (then same bytes+duration).
   If found, relink to it and log "relinked by fingerprint". Outhere's likely copy is
   giggin/Outhere_DN2 Project/Samples/Imported/Outhere_DN2.mp3 — relink only if the sha256 matches.
   If nothing matches, leave it flagged and list it for Brian. Don't select a clip as a substitute.

4. Run `node scripts/studio-manage.mjs refresh` (dry run), compare match-report.json with the mapping
   table, then `refresh --apply`. Report any row that differs from the table instead of forcing it.

5. Projects follow renders. For each newly selected version, set the tune's project to the .als whose
   name matches the render stem (e.g. roundy123_dn1.als, NIMAH GONE_dn_creep_dn3.als, AMBO_X1s21_cm26*.als)
   using the existing rename-safe project identity; if no exact .als exists, keep the current project and
   flag it. Re-read locators from the new project (scripts/locators.mjs, locator convention v1) and show
   errors/warnings per tune. The arrangements changed length (Sa Pa 16:53 → 7:33), so old section times,
   beat offsets and analysis must not carry over to the new versions (existing version-identity rule);
   queue analyze-local-tracks for the newly selected versions and run it.

6. Worksheet: make this a one-button habit.
   - "Scan for new renders" button in the worksheet header that runs the dry-run refresh and shows a small
     panel: new renders → tune, proposed select / clip / new tune, with Apply and per-row override
     (choose a different tune or "don't select"). Apply runs the same code path as refresh --apply.
   - Row badges: "new render <date>" (until the next "Done for now"), "clip", "file missing",
     "locators changed since last render", and the selected version's tags + length.
   - Version picker in the tune dialog: list all versions with length, date, tags; Play each; Select.
   - Don't tick any checklist item automatically. "Rendered and listened back" stays Brian's tick.

7. Album sanity report (read-only, printed after refresh and shown in /albums):
   tunes published on an album but missing from its draft (currently Cloud Again on Vũ), draft albums
   whose selected version is a clip or missing, and draft album total length.

8. Tests for suffix parsing, clip rule, notgreat rule, wav/mp3 pairing, fingerprint relink, and the
   mapping table as a fixture. `npm test`, `npm run check`, `npm run build`. Don't claim a command passed
   unless you ran it and saw it pass. End with a short table: render → tune → result.
```

## After this (not in the prompt)

- Remaining Codex 16 items (song stage / visual status pills, skip reason, touch tooltips, visual notes into authoring).
- Write-back to Roam Studio (album-management.md, option A), so Roam Studio learns the new selections.
