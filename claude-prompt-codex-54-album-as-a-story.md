# Codex plan 54: the Vũ album plays as one story

_Written by Claude, 2026-11-30. Can run after plan 51, alongside plans 52 and 53. Report: `CODEX-ALBUM-STORY.md`._

## What Brian saw (30 Nov)

"Once I click view album, I have no idea how to go from track 1 to track 2. It was meant to be like a story. Instead I'm just seeing a random player of a random scene." Also: "Out There, the beginning song, is boring."

These are already fixed in `cf861a8`: album order is always kept, a click on the sky only wakes the controls, the headphones card is gone, and the name forms once per track. This plan builds the story on top.

## A. Where am I in the album

- In the visuals, the caption column shows the title (as now), then "Vũ · 3 of 9" in the small line. While the controls are awake, it also shows "Next: Sometimes Rain++".
- The album scrub: the focus progress bar becomes the whole album, one segment per track. The current track is bright, played tracks dim, and hovering a segment shows its name. Clicking a segment plays that track from the start.
- The `←` and `→` keys go to the previous and next track. `Space` is play/pause. Esc and "Back to list" leave.

## B. Openings (first 15 to 20 s of every track)

- The scene builds from near-black. Stars fade in, grains converge into the globe from the sky, and the name forms in particles, holds 3 s and dissolves.
- **Outhere (the album opener, 2:08):** the full version. The globe assembles from a dust cloud across the intro and is complete by the first section change. This is the first thing a visitor sees, so it has to be the best opening of the album.

## C. Endings and handovers

- The last 10 to 15 s of a track wind down: flow slows, density thins, the sky darkens about 30 %.
- The next track **starts from that state** rather than from black or from a reset scene. Camera, globe and sky carry over, and the new world's ramp and particles blend in over its opening. One globe, always (keep the pixel test from plan 48).
- A track whose last section is `fadeout` ends near-black. The next opening then builds from black.
- **Gapless:** preload the next track's audio and storyboard when the current one passes 80 %, so the handover never stalls on a load.

## D. The arc across the album

Keep the existing `albumArc` (opening and closing poses, intensity). Tune it so the album starts quiet (Outhere), rises through the middle, peaks around tracks 6 and 7, and closes calm with Sa Pa. Report the intensity curve as a small chart in the report.

## E. Checks

- Play the whole album with "Watch the album" at 8× speed in a test harness:
  - Next always follows album order.
  - No frame shows two globes, and no frame is fully black except at a fadeout.
  - Each handover is captured in a 3-frame strip.
- Real-time clips: Outhere's opening (0 to 40 s) and two handovers (Outhere → Kohnut Charm, Cloud Again → Sometimes Rain++).
