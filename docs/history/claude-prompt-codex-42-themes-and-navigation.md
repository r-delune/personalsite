# Codex plan 42: theme signatures, section navigation, and colour moments you can see

_Written by Claude, 2026-11-29, for Brian. Run after plan 41 (rain backdrop), which is still to do. Brian: "I'm still not seeing color changes for things like beauty and peak. Don't have to be full color changes, but they would signify a significant change that's happening in the music." And: "I can't click into specific sections. I can only ever start from the start." And on themes: "a rare, highly emotive colour or effect … I want a reddish warm for THEME1 anyway."_

## What changed today (Claude, already in the tree)

- **Locators in lowercase.** A run of leading marker words counts in any case (`break with strings`, `beauty bell arrives`, `peak: arp arrives`). Capitals count anywhere. A capital `PEAK` beats a lowercase `peak`. `end`, `ends` and `song finished` are end markers. Locators after the render ends are ignored with a warning (was a hard error). `scripts/locators.mjs`, fixture `tests/fixtures/locator-grammar.json`.
- **Render-led versions.** `scanVu` picks the newest full render whose name matches a set, then that set (`renderLedChoice` in `scripts/studio-library.mjs`). A newer set without a render gives the warning "newer set X has no render yet".
- **Colour moments.** `progressionPalette` has two new families. `beauty` pulls both tones towards rose gold (RGB blend towards `#d9825e` / `#f2c49a`, 55%). `peak` brightens both tones and turns the second tone 0.12 of a hue turn away from the first. Any section with BEAUTY (even `BREAK BEAUTY`) gets `beauty`; the PEAK section gets `peak`. The section palette blends over 4.5 s (`section-look.ts`).
- **Section clicks while a track loads.** The storyboard no longer resets to 0:00 when a section is clicked before the track has finished loading (`sectionJumps` in `src/lab/storyboard-review.ts`).
- **Update fixes.** Update Vũ prefers the authoring doc already bound to the render (Outhere had two). Empty locator anchors are omitted rather than written as `""` (`shot-cards.mjs`, `album-storyboard.mjs`). The analysis size check measures the packed bundle (`analyze-local-tracks.mjs`).

## Rules for this run

Repo `~/Desktop/Code/rdelune/personalsite`, branch `main`, build on the working tree, commit per part. Don't touch `wip-page/`. No deploy, no push. Record decisions as the next D-0xx entries. Photosensitivity: no large-area luminance change faster than 3 Hz, no full-frame flashes. Private stories stay at or under 6144 bytes. Run `npm test`, `npm run check` and `npm run build` at the end.

## Part A: check the colour moments land (do this first, 20 minutes)

A1. For every Vũ track, render a contact strip: one frame 6 s into each section, with the section label, role and the two palette swatches underneath. Save to `.cache/colour-moments/<slug>.png`.
A2. Pass if every BEAUTY section reads warmer than the section before it and the PEAK section reads brighter and more open than the section before it, at a glance, without the swatches. If something else overrides the palette (mood warmth, album entry/exit blend, `chapterPaletteStep`, the world accent mix into `particlePalette[3]`), cap that override during BEAUTY and PEAK sections so the moment survives. Report which ones you had to cap.
A3. The globe surface must change too, not only the particles and accents. If the surface shader reads a separate colour (earth tones, `uEarthOcean` / `uEarthLand`, face colours), blend it 40% towards the section palette during BEAUTY and PEAK.

## Part B: theme signatures (THEME1, THEME2, THEME3)

Themes are rare and emotive: a recurring musical idea across the album gets a recurring visual. They must feel like an event, then hand back to the track's world.

B1. THEME1, "ember": reddish warm. Palette lerps to deep red / ember orange (`#b8322a`, `#f08a4b`) at 70%, the planet's limb gets a warm corona, particles nearest the planet rise slowly like sparks. This is the only signature allowed full saturation.
B2. THEME2, "aurora": a slow green-violet curtain over the night side of the planet, the particle field shimmers along one axis. Cool but luminous.
B3. THEME3, "gold rain": if rain is present, the near rain layer (plan 41) catches gold light; if not, a slow fall of gold motes in front of the planet.
B4. Timing: a theme on a section (`PEAK THEME1`) holds for the whole section; a theme on a `HIT` or a `~` minor lasts 8 s, rising over 2 s and falling over 3 s. Never two themes at once. A theme wins over BEAUTY / PEAK colour for its duration.
B5. The same theme must look the same on every track where it appears (that is the point), only scaled by the album's intensity (`escalationAt`).
B6. Swappable: put the three signatures in one table (`THEME_SIGNATURES` in a new `src/components/stage/themes.ts`) so Brian can swap them later.
B7. Contact sheet for each theme on two different tracks. Add to the storyboard's legend.

## Part C: jump to sections on the site

C1. In the player dock's scrubber (expanded), draw a small tick at each section start for tracks that have a storyboard (`boundariesSec` / story sections). Clicking near a tick snaps to it (within 1.5 % of the bar). Hover shows the section label for Vũ tracks only when the page is the storyboard lab; on the public site show the time only (labels are private).
C2. Keyboard on the full-screen Vũ view: `[` previous section start, `]` next section start (pressing `[` within 2 s of a start goes to the one before). Announce "Section 4 of 11" in the existing live region.
C3. On phones: double-tap the left or right third of the stage jumps back or forward a section. Single taps keep their current meaning.
C4. Seeking must also re-sync the visuals: the stage takes the section look of the new position at once (`settle=true` in `sectionLookAt`), with no 4.5 s palette fade and no shockwave replay.
C5. Test: seek before the audio has loaded (pending seek) lands on the section, on desktop and on a throttled phone profile.

## Part D: locator hygiene in the worksheet

D1. In the worksheet detail panel, list how each locator was read: section, minor, moment, ignored, with the reason. Flag likely mistakes in amber:
- a marker word in lowercase that is not leading (`cymbal back in drop`, `~voice enters hit`): "Not counted. Put it first or in capitals."
- a near-miss spelling of a marker (`beautfy`, `BEATUTY`, `BEAK`, `RELAESE`): "Did you mean BEAUTY?" Use edit distance ≤ 2 against the marker words, only for words of 4+ letters.
- a `shift` inside a `~` minor: "SHIFT only works on sections."
- a locator after the render ends.
D2. Show "newer set has no render yet" here as well, with the set name.

## Part E: leftovers from plans 39 and 40

E1. Rotating reveal directions for the digital face (not always the same straight edge).
E2. Device fades: every device eases in and out (2 s for void, digital and particle planet already, the rest at least 1 s).
E3. Per-track camera distance and star density from the track's world (`inputs/vu-progressions.json` `worlds`), so track 1 and track 9 frame differently.
E4. Contact sheets and a timing report (frame time per device on desktop and the phone profile).

## Report

Write `CODEX-THEMES.md`: what changed, contact sheet paths, any override you capped in A2, frame times, and decisions.
