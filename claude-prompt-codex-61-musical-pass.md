# Codex plan 61: Brian's first storyboard pass, make it musical

_Written by Claude, 2026-12-01 17:00. Run this after plan 60. Report: `CODEX-MUSICAL-PASS.md`, one section per part. Read `AGENTS.md` first. All its hard rules apply._

## Where we are

- Brian reviewed Outhere and Sometimes Rain++ in the storyboard and left 16 notes, most with a picture:
  - Notes: `.local-tracks/authoring/listening-notes-vu.json`. **Read only, never write it.**
  - Pictures: `.local-tracks/authoring/note-shots/<note id>.jpg`.
- Read every note and look at its picture before starting.
- Also read `BRIAN-REVIEW-2026-12-01.md` and the commits since `9d901c3`:
  - `ae55369` never sudden, `43c81a8` phrase clock, `fa70e34` notes at the top, `d54e204` click-to-seek and pictures, `2a7809f` dev restarts.
- Brian liked:
  - the Sometimes Rain++ visuals overall
  - its beauty section and its peak
  - Outhere's fadeout
  - the animated title words
- What is missing everywhere: **a pulse** (a rhythmic element in time with the music), **visible change at every locator**, **variety**, and the sharpness of the landing-page globe.

## Rules for this plan

- **Never sudden.** Every change starts on a downbeat and eases over 1 to 2 bars. No flashes. Photosensitivity rules from `claude-prompt-codex-NEXT.md` apply.
- **Nothing is deleted.** Off means not scheduled.
- **Dev server:** use `npm run dev` on **127.0.0.1:4357**.
  - It restarts itself when server code changes, including the `src/` files the scripts import.
  - After any change the server reads, if in doubt, run `mkdir -p .cache && touch .cache/restart-dev` to force a restart.
  - Never review on the old 4359 server. It serves outdated visuals.
- Check every part in a real browser on 4357 before you commit it. If browser tools are unavailable, stop and say so.
- Commit per part, by name. No push, no deploy.

## A. Replies to Brian's notes (do this first)

Brian wants a back-and-forth on each note. He marks things done. We say what changed.

1. A separate store: `.local-tracks/authoring/note-replies.json`.
   - Keyed by note id: `{status, reply, commit?, at, brian?}`.
   - `status` is one of `done`, `check` (changed, please look), `question`, `resolved`.
   - Never write the notes file itself.
2. A route `/__local-tracks/note-replies`: GET, plus POST with the same origin and token checks as the notes route.
3. In the storyboard, under each note:
   - a small status chip and the one-line reply
   - a **Resolved** button
   - a reply box for Brian (saved as `brian`)
4. The strip marker of an open note (no reply, or `check`/`question` without a Brian answer) is brighter than a resolved one.
5. **Every agent that acts on a note writes a reply for it.** Plain words, one line, with the commit hash.
6. **Notes that go out of date (Brian, 1 Dec):** a note is about the visuals at one time, and they keep changing.
   - When an agent changes the section a note is on, the reply is `check`, so Brian sees that it needs another look.
   - In the notes list, a **Show: open / all** toggle defaults to open, so resolved notes stay out of the way but are never deleted.
   - A **Review open notes** button steps through the open notes of the track in time order. For each one it plays from the note's time and shows the note, its picture and the reply, with **Resolved** and **Still wrong** buttons. Still wrong reopens it with Brian's answer.
   - The note's original picture stays as the "before". If useful, a new picture taken when Brian resolves it becomes the "after".

## B. As sharp as the landing page

Brian: the landing-page globe is high-fidelity with particles shooting from it, and he loves it. In the album everything is blurred.

- Cause: on Vũ, `frame-render.ts` caps quality at `.24`, and the runtime drops the DPR to `.65` whenever `story.particleCues` exists.
- Remove both caps on desktop. Use the normal governor, so quality drops only if the frame rate does.
- Measure fps on the M1 at full screen for three Vũ tracks and report it. Keep the phone tier as it is.

## C. A pulse

A gentle, visible rhythmic element in every Vũ track, tied to the bar grid.

1. **Glow behind the globe:** a soft glow swells and falls with the beat.
   - Half-time in calm sections (intros, breaks, beauty, fadeouts), on the beat in busy ones.
   - Amplitude grows through the song.
   - Small area, under 3 Hz, never a flash.
2. **Particles:** brightness rises about 8% on the beat, with the same envelope.
3. **Where the clock comes from:**
   - Tracks with a tempo map (part H) use the phrase clock in `src/components/stage/phrase.ts`.
   - Tracks without one fall back to the storyboard's `bpm` and `beatStartAtSec`.
4. Check: Brian should notice it within a few seconds, and it shouldn't distract him.

## D. Every locator is a visible change

Today the light phases at locators are too small to see. Brian: "the cursor moves from drop to break and I don't see any change."

At every locator, at least **two** of these change, chosen so neighbouring locators differ:
- the glow behind the globe (colour, strength, shape: halo, eclipse ring, one-sided)
- particle motion or density, within the world (a world variant, never another world)
- camera distance (a little closer, a little wider)
- a sky moment from the catalogue (`moment` status)

Rules:
- Drops are the strongest changes and breaks the clearest drop-off.
- Every 8 bars something small changes, so a section never sits static for more than 8 bars. Brian: "10 seconds of the same stuff, we need evolution."
- Build this into `phrase.ts`, driven by the plan and the locator roles, so it works for every track with a clock.

## E. Space around the globe

Brian: the particles cover the face, the swirl should leave a space between the globe and itself, and the mist and rain cover the planet too much.

- GPU grains and the legacy dust keep a clear ring from 1.0 to about 1.25 globe radii. Only the rim grains cross it.
- Nothing is drawn over the face except rim grains and deliberate reveals.
- Mist, rain and the catalogue sky stay behind the globe. Check the GPU front pass and the catalogue sky masks.

## F. Sometimes Rain++

- Keep the beauty section and the peak.
- **Beams:** flicker less (each fan fades over 2 beats, not 1). Make them wider and softer.
- The time-change drop (1:22) and the break (1:57) get clear changes (part D).

## G. Outhere, the album opener

1. **Title screen:**
   - It opens on a dim starfield, not complete darkness. Brian: we've probably just come from the menu.
   - The animated particle title shows the track name for about 3 seconds before the world forms.
2. **Forming:**
   - The globe's outline draws itself in particles (rim first), then the face fills in slowly.
   - After that, a shroud of particles gathers into a round shell.
   - No inward rush that looks like attraction.
3. **"growing" (0:09):**
   - No sudden full screen of particles.
   - They spiral out from the globe towards the viewer, dense near the globe and fading outwards, easing in over 2 bars.
4. **"growing" and "whistles":** add evolution every 8 bars (part D) and the half-time pulse (part C).
5. **"sun beauty":** the colour change takes twice as long.
6. **"bass" (1:06):** the perspective shift happens here and comes back.
7. **The fadeout** stays as it is. Brian likes it.

## H. Tempo maps from the Ableton projects

Sometimes Rain++ has a hand-entered map in `scripts/narrative-vu.mjs`: 79 BPM, then 110 from beat 128, which is 82.0106 s in the render. Replace it with a general reader.

1. **Which file:** each authoring card has the project in `source.projectPath`.
2. **Reading the tempo:**
   - The `.als` file is gzipped XML.
   - The tempo is `<Tempo>` with its `AutomationTarget` id.
   - Its automation is the envelope whose `PointeeId` matches, made of `FloatEvent`s at Time (beats) and Value (BPM).
   - Ignore the -63072000 default event.
3. **Mapping beats to render seconds:**
   - Anchor with locators whose names match the card's locators.
   - Sometimes Rain++ renders from project beat 20, so its render starts at bar 6.
   - Check at least two anchors agree within 0.1 s. If they don't, flag the track instead of guessing.
4. **Output:** write `tempo` into the narrative for every Vũ track and report the map per track.

## I. Roll the phrase clock out

With H, every Vũ track gets the phrase clock: light phases, the pulse and locator changes.

- **Perspective shift:** in most tracks, mid-song, from a calm or beauty section, returning at the next locator.
- **Later tracks (6 to 9) get the more dramatic moments:**
  - the texture takeover (16 bars of organic noise filling the sky)
  - the black hole (8 bars before the fadeout)
  - at most one of each per track
- Earlier tracks stay simpler. Vary which effect sits where, so the album doesn't repeat.

## J. Finish

1. Reply to every one of Brian's 16 notes in `note-replies.json` (part A), with status and commit.
2. Run `npm test`, `npm run check`, `npm run build` and `node scripts/check-locator-privacy.mjs`.
3. Write `CODEX-MUSICAL-PASS.md`:
   - what changed, per part, with commits
   - fps measurements
   - tempo maps
   - anything not verified
4. Tell Brian it's ready to review in the storyboard at `127.0.0.1:4357/lab/storyboard?album=vu`. He'll see your replies under his notes.
