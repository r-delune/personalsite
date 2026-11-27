# Using the local tools

Open the local site at http://127.0.0.1:4357.
The dev bar takes you between the main tools; it is absent from production builds.

- Working on a tune: **Worksheet** (`/worksheet`). Open a row for its checklist.
- Working on an album: choose it in Worksheet to arrange tunes and check publication choices.
- Adding a tune from All tunes: find it, choose **Add to album…**, then **Add** beside the destination. On small screens, open the tune to find the action. You can also choose the album first and use **+ Add tunes**. These change the draft; publish when ready.
- Album playback: choose **Audio album** or **Audiovisual experience** in its header. Vũ defaults to audiovisual. **Play experience** follows the draft running order with authored visuals; **Preview audio** in a tune's details stays in the worksheet. Playback format reaches Music when you publish.
- Linking straight to an album: `/worksheet?album=vu` (use the album's slug).
- Linking straight to a checklist: `/worksheet?tune=<tune-id>`.
- Listening from a tune: `/worksheet?play=<tune-id>`.
- Watching Vũ's visuals and handovers: **Storyboard** (`/lab/storyboard`).
- Changing one song's look: **Weather** (`/lab/weather`), on this Mac.
- Taking a quick look at any song: **Sky** (`/sky`).
- Starting or editing a piece: **Writing** (`/writing`); the editor is `/writing/desk`.

**Old tools** holds Cues, Stage lab, Faces, Photo review and Studio.
Use Studio to choose a replacement recording; return to Worksheet for production checks.
Old `/albums` and `/unreleased` bookmarks now open Worksheet.
Publication choices save locally; the Publish button sends them to the live site.
Finished plans live in `docs/codex-plans/`; historical reports live in `docs/archive/`.
