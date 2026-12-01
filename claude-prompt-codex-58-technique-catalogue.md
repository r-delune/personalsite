# Codex plan 58: one technique catalogue, nothing deleted

_Written by Claude, 2026-12-01. Replaces plan 53 part D, which is cancelled. Runs after plan 56. Report: `CODEX-TECHNIQUES.md`._

## Why

On 30 Nov Brian asked for "no mist". The word was loose and five different effects came out with it: nebula, light shafts, horizon band, deep wash and most of the cloud washes. Plan 51 then turned off the random mix on ordinary tracks, and plan 52 hid the old particle field. Each step was reasonable alone, but together they lost a lot of work Brian liked ("some would look awesome before").

The fix: every technique gets an exact name and an id, can be previewed on the real stage, and is never deleted. Turning a technique off means it is not scheduled. The code stays.

## A. The catalogue (`src/components/stage/techniques.ts`)

One registry. Each entry: `id`, `name`, `family`, one-line description in plain words, `status`, `improv` (allowed in improvised visuals), and the function that drives it (uniform, preset, device or shader branch).

`status` is one of:
- `on`: scheduled by default where it fits.
- `moment`: scheduled only as a short swell (8 to 12 s), a few times per track.
- `peak`: scheduled only on peak sections.
- `available`: not scheduled by default, but pickable in the storyboard and soloable.
- `off`: Brian said no. Not scheduled, still soloable so he can change his mind.

Starting list. Verify every entry against the code, fix names and drivers, and add anything missing (search the git history of 28 to 30 Nov too). Report the final table.

| Family | Techniques (status to start with) |
|---|---|
| Sky | nebula (available), mist / cloud wash (moment, at most 2 per track), glow wash (moment, later sections), aurora (peak), light shafts (available), star glints (on), horizon band (available), deep wash (available), organic haze `uOrganic` (available), void / black hole (available) |
| Weather | rain backdrop (on where the world is Rain), snow backdrop (on where the world is Snow), downpour |
| Particle states (legacy field) | halo, rain, still, smoke, void, swarm, burst, embers (all available; burst is `off`: Brian disliked the particle storm burst) |
| Particle textures | shafts, fog, aurora, ink, bokeh, film, warp (available) |
| Legacy dust field | the three-depth dust under the GPU grains (on, restored in `ba86e10`) |
| GPU worlds | drift, rain, storm, ocean, ember, snow (one per track, from plan 53) |
| Surface layers | nebula, feedback, warm-digital, ink, heat, cloud, growth, marble (available) |
| Faces | terrain, veins, night-lights, bands, cells, ripples, vortex, iridescence, x-ray, digital (available); contours (off: Brian disliked the lines). Plan 55's five families join here. |
| Devices | rising, downpour, void, snowfall, orbit, vortex, backlight, flip, closeup, tiny, digital, particles (available) |
| Theme washes | ember, aurora, gold rain (available) |
| Globe and light | flares, eclipse, ember glow, moon glow, rim colour, colour moments (on) |
| Motion | camera drives and rare cameras ("shifting around", Brian liked it sparingly in later sections: moment, later sections only), wave-field outflow (available) |
| Reveals (plan 56) | veins inside and sky, frost inside, branches sky, fractal inside and sky |
| Off for good reason | shockwave ring and debris rings (off: "Saturn", Brian disliked), history feedback (off) |

Nothing in this list is deleted by this plan or any later plan unless Brian names that `id` and says remove it.

## B. Brian's choices so far

- Glow wash comes back as a `moment` in later sections, not only peaks.
- Mist comes back sparingly: at most two short swells per track.
- Rings stay `off`.
- Star glints stay `on`.
- Everything else starts `available` until Brian's storyboard pass.

## C. The storyboard is where Brian decides

In `/lab/storyboard` (no new pages):

1. **Catalogue panel.** Every technique grouped by family, with its name and description. Each row has **Solo** (play just this technique on the current section at its real strength, on the real stage, everything else optional) and a status selector. Status changes save to `.local-tracks/authoring/technique-status.json`.
2. **Per-section picker.** For the selected section: add or remove techniques, with an immediate preview at the playhead. Saves to `.local-tracks/authoring/techniques-vu.json` and compiles into the private story as short codes, inside the 8 KiB limit.
3. **Notes link to names.** In the listening notes field, typing a technique name offers it as a chip, so a note like "glow wash here" carries the id. Read-only use of the notes data: never write to `listening-notes-vu.json`.
4. **A catalogue contact sheet** (one frame per technique, soloed on a Vũ section, real renderer, real strength). This replaces the isolated demo, where everything looked alike because it was shown without the particles and colour.

## D. Improvised visuals use the same catalogue

Plan 57's improv picks only techniques with `improv: true` and status `on` or `moment` or `peak`, inside the track's world:

- First third: the world and star glints only.
- Middle: up to one sky moment.
- Last third: the world's signature, up to one more sky moment, one device or one camera moment.
- Never two sky techniques at the same time. At most three moments per track. Deterministic per track id.

Brian ticks `improv` per technique in the catalogue panel.

## E. Rules

- Protected files: never write `listening-notes-vu.json`, `worlds-vu.json` or `inputs/catalogue-edits.json`. Leave `src/fixtures/playable-tracks.json` alone.
- Commit only your own files, by name. No push, no deploy.
- Photosensitivity and frame budgets as in `claude-prompt-codex-NEXT.md`.
- Run `npm test`, `npm run check`, `npm run build` and `node scripts/check-locator-privacy.mjs`.
