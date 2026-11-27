# Music visuals — handoff for Claude

> 7 November update: the opt-in Plan G look pass, review clips, measurements and remaining acceptance limits are in [docs/archive/CODEX-LOOK.md](docs/archive/CODEX-LOOK.md). The original look remains the default.

Prepared for Brian, 6 November 2026. This describes the local working tree at that date, including uncommitted work. It is an overview and iteration brief, not a declaration that the visuals are finished.

## Start here

Brian wants an expressive visual accompaniment to his music that develops with the arrangement. The current language is a textured particle globe, surrounding dust and orbital structures, restrained colour changes, and occasional organic backgrounds. Keep a clear focal point and make musical developments readable without turning every channel up together.

The immediate review track is **Outhere**, first in the draft **Vũ** album. Brian has added Ableton locators and confirmed that its audio export starts at bar 1. The first section is a build. He wants normal playback to show the visuals, readable titles, and a dependable way back to the track list.

**Suggested opening prompt for Claude:**

> Read this handoff and inspect the actual working tree before proposing changes. Review Outhere in the browser with its audio, focusing on whether the opening build reads clearly, section changes feel musical, text is legible, and navigation is predictable. Separate reproducible bugs from creative suggestions. Propose a small next iteration with timecoded reasons, then implement the agreed direction using the existing renderer and declarative authoring where possible. Preserve reviewed locator timing, private media, unrelated changes, accessibility and reduced-motion behaviour. Show before/after evidence and explain what remains unverified. Do not publish or resync Roam as part of this review.

This quoted prompt is a suggested next task, not a record of work already completed. Creative proposals below have not been approved as final art direction.

## Current appearance and controls

![Outhere visual player, paused around two seconds](artifacts/claude-visuals-handoff/outhere-current.png)

This capture shows the recent UI fixes: a stacked title/artist caption, opening-build progress, and a persistent **Back to list** button. It is a still image; it cannot demonstrate motion, audio alignment or smooth transitions. The blue outline is keyboard focus on the transport.

The renderer is a real-time Three.js/WebGL scene, not a rendered video. It persists across Astro navigation. Page content sits over the scene in browse mode; focus mode reveals the visual player. The audio player is shared between those modes.

Recent implemented changes:

- Normal playback enters visual focus mode on a playing transition when the page is visible and the user is not editing a form. Open dialogs block entry.
- The worksheet's **Play ↗** opens the visual player; **Preview** is the inline listening option.
- **Back to list** stays available when the rest of the HUD sleeps. Browse mode has an explicit **Visuals ↗** button. F/Escape also provide mode controls.
- The displayed track title is **Outhere**, rather than a broken `Outhere_DN2` filename. Artist sits on a separate line. Filename identity remains available in the library.
- Private versions selected through album pages now carry the explicit storyboard URL and analysis metadata, so they can use the same authored timeline as the local-track page.
- The first 0–8 seconds have an authored build ramp and a small Build progress indicator.

These changes were exercised locally. They have not been deployed. A fresh clone lacks the ignored local audio and authoring files.

## What drives the picture

There are several distinct inputs. Keep them separate when reasoning about a visual result:

| Input | Purpose | Limits |
| --- | --- | --- |
| Native audio playback position | Timeline position through the player/stage bridge | Do not substitute accumulated frame time for selected-track position. |
| Offline audio analysis: score, peaks, onsets and optional layers | Slow energy, structure and bounded accents | A mixed-audio onset is not proof of a drum hit or instrument identity. BPM alone is not percussion detection. |
| Authored storyboard | Section boundaries, looks, selected gestures and explicit opt-outs | Locator names suggest musical meaning; they are not automatically shader commands. |
| Route/UI state | Framing, page exclusions, focus mode and transport | Navigation must not reseed visible particles or create a different musical clock. |
| Renderer lifecycle | Viewport, resource readiness, quality, reduced motion | Preserve renderer ownership and graceful fallbacks. |

The intended flow is **author → validate/compile → sample at playback time → compose channel contributions → render**. The compositor handles shared channels; the renderer retains resource and visibility ownership. New effects should declare what they own or contribute rather than add competing uniform writes.

## Architecture map

All paths below are relative to the repository root, `/Users/briandillon/Desktop/Code/rdelune/personalsite`.

| Concern | Main files |
| --- | --- |
| Persistent stage, poster and startup | `src/components/stage/Stage.astro`, `loader.ts` in the same directory |
| Playback, metadata and timeline bridge | `src/lib/player.ts`, `src/lib/stage-bridge.ts` |
| Browse/focus state and return navigation | `src/lib/ui-mode.ts` |
| Caption, transport, build label, mode buttons | `src/components/player/Player.tsx`, `player.css` in the same directory |
| Loading and frame orchestration | `src/components/stage/runtime.ts` |
| Three.js geometry, shaders and rendering | `src/components/stage/scene.ts` |
| Storyboard types and section selection | `src/components/stage/storyboard.ts` |
| Authored section interpolation and build sampling | `src/components/stage/section-look.ts` |
| Channel composition and interruption handling | `src/components/stage/compositor.ts`, `path-handoff.ts`, `motion-timeline.ts` in the same directory |
| Existing gestures, surfaces, rhythm and worlds | `director.ts`, `director-apply.ts`, `section-hits.ts`, `rhythm.ts`, `signatures.ts`, `journey.ts` in the stage directory |
| Particle lettering and fallback coordination | `inscriptions.ts`, `inscription-player.ts`, `inscription-targets.ts` in the stage directory |
| Authoring validation/compilation and reimport proposals | `scripts/track-authoring.mjs`, `scripts/reimport-track-authoring.mjs`, `schemas/track-authoring-v1.schema.json` |
| Local analysis, immutable cache bundles and dev serving | `scripts/analyze-local-tracks.mjs`, `scripts/local-track-cache.mjs`, `scripts/local-tracks.mjs` |
| Private worksheet and production notes | `src/lab/worksheet.astro`, `scripts/studio-worksheet.mjs`, `scripts/studio-library.mjs` |

Read the relevant code before editing: several earlier documents describe intermediate implementations.

## Outhere: exact current timeline

Track identity: `local:eeb750dab338fee5a8bb3da9`. Stable worksheet identity: `site:188754103`. Duration: **104.01955 seconds**. Tempo: **120 BPM**. Export origin: **bar 1 / zero quarter notes, confirmed by Brian**.

Private authoring source: `.local-tracks/authoring/outhere-dn2.json`. Each section maps to a stable Ableton locator ID; retain those IDs when names change. The off-grid locator at 39.95674793956044 seconds is intentional and must not be rounded in source data.

| Seconds | Locator | Palette | Flow | Stream | Glow | Background | Special behaviour |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| 0–8 | Out there | `#7d919e` / `#a6a18b` | .18 | .75 | .48 | .08 | `build: true` |
| 8–16 | growing | `#69b8b0` / `#99c7cc` | .10 | .32 | .28 | .14 | Ordinary transition |
| 16–39.956748 | whistles | `#a6c9d9` / `#ad9bd3` | −.08 | .55 | .34 | .20 | Ordinary transition |
| 39.956748–64 | sun beauty | `#dbb47d` / `#c78e9c` | .05 | .18 | .48 | .28 | Ordinary transition |
| 64–80 | bass | `#6c9e9a` / `#818fbd` | −.14 | .70 | .22 | .08 | Ordinary transition |
| 80–96 | voicebutsame | `#bb9dbb` / `#a6bdc9` | .06 | .35 | .32 | .18 | Ordinary transition |
| 96–104.01955 | volumnedown | `#778b9e` / `#9396ae` | .015 | .08 | .09 | .05 | Restrained ending |

These looks are an initial interpretation for review, not a claim that each colour or movement has been approved by Brian. Negative flow falls; positive flow rises. Stream is the amount of existing dust receiving stream treatment, glow is front-face illumination, and background is the organic field contribution.

All seven sections use pose 0 and explicitly clear inherited surface/texture choices. The authored top-level signature is `none`, hits are empty, and automatic journey/peak/resolve/chapter fields are omitted. Internal boundaries have modest edited turn markers. Preserve these opt-outs unless changing them deliberately.

### How the opening build works

`build: true` makes stream/glow/flow develop over the full section, using smoothstep easing `u²(3−2u)`. Density rises from .55 to 1 of the existing density budget. It adds no new rendering pass or larger particle budget. Background still uses its separate transition rule. The HUD progress indicator is linear elapsed section progress, while the rendered ramp is eased.

Ordinary section transitions take up to four seconds, limited to half the section duration. Background takes up to eight seconds, also limited to half the section. Flow uses an analytic velocity integral so reversals do not reset its phase. Sampling is based on playback position and supports deterministic seek reconstruction at the section-look level.

The build currently ends at 8 seconds. The next locator is named “growing”; listen before deciding whether the musical build should extend further. Do not infer a new endpoint from that name alone.

## Other useful comparison tracks

- **Electro:** `.local-tracks/authoring/electrocratloe10_cm26.json`; 145 BPM, 211.87915 seconds, six locators and seven section looks. Useful for falling/rising dust, dimming and crescendo comparisons.
- **Monica3:** `.local-tracks/authoring/monica3.json`; 145 BPM, 410.488125 seconds, sixteen locator sections and six selected gestures. The breakdown at 277.280143 seconds has a restrained blue/lavender organic wash (`background: .22`, glow .35); the chorus at 317.793103 clears it.
- Brian rejected an earlier full green/teal replacement in Monica3 as too severe and visually empty. Retaining the globe while revealing subtle texture is an established preference.
- Unlike Outhere, the comparison trials' bar-1 alignment still needs listening confirmation according to their report. Source hashes establish file identity, not audible alignment.

## Known issues, evidence and uncertainty

**Read older documents chronologically.** `VISUAL-SYSTEM-SPEC.md` is a 4 November design/specification with known defects and future proposals. `docs/archive/CONTINUITY-REPORT.md` records subsequent 5 November repairs and evidence. This handoff adds the 6 November Outhere/playback UI work. Do not treat the old defect description or the proposed future effect registry as the current implementation.

The continuity report records zero detected visible teleports across **152 representative GPU configurations**, plus lifecycle checks, using synthetic, Electro and Monica3 inputs. Repairs cover wrapped stream paths, hit tails, native-time phases, glyph ownership and interruption handoffs. A viewport ownership regression that flattened the globe was also repaired. The detector samples a representative particle cohort; this is not proof about every seed, whole-frame appearance, every effect combination or physical-phone performance. See that report and its retained evidence before changing shader motion.

For Outhere, the authored timeline, metadata delivery, live playback, title, build indicator and return buttons were checked locally. One remaining review target is **paused seeking / re-entering visuals**: debug section-look values were at times stale or zero temporarily even when the requested timeline/build progress was correct. This has not been isolated as a renderer bug. Reproduce it and inspect handoff/paused-hold state; pure sampling tests alone do not verify the displayed frame.

Other open review questions:

- Does the opening feel progressively more energetic, and does the 8-second transition read as intended?
- Are palettes and section contrasts audible in their timing but restrained enough to belong to one piece?
- Is text consistently readable across particle lettering, caption fallbacks, phones and long names?
- Artist metadata differs by context: the local authoring says Roam, while the album screenshot shows santaram. Resolve the intended display identity before normalising it globally.
- Does leaving and returning preserve playback and a predictable visual state? Test ordinary album playback as well as direct demo links.
- Is the globe consistently round and properly framed after resizing, navigation and quality changes?

## Suggested next iteration, for discussion

1. **Review one complete Outhere playthrough with sound.** Record timecoded observations before altering the palette or adding effects. Compare the opening, each locator boundary and the ending.
2. **Make the build communicate through the scene.** Evaluate the existing stream, density and glow ramp first. If it is too subtle, propose one bounded change at a time. The Build label should supplement visible development.
3. **Close the paused-seek/navigation question.** Capture requested time, sampled section, handoff state and actual frame together. Preserve the current back button and title fixes.
4. **Refine hierarchy and consistency.** Check title/artist identity, mobile caption placement, transport contrast and the relationship between particle text and HTML captions.
5. **Only then consider more visual vocabulary.** A richer default for unauthored tracks and a versioned effect/sketch registry are proposals in the older docs, not completed features. Any new effect needs explicit channel ownership, bounded motion, deterministic seeking and reduced-motion/quality fallbacks.

## Run and verify

Use the existing Astro/Preact/Three.js stack. The repository launcher selects a supported Node runtime; do not bypass it for Astro commands.

```sh
pnpm dev
```

Local URLs:

- Worksheet: `http://127.0.0.1:4357/worksheet`
- Vũ album: `http://127.0.0.1:4357/music/vu`
- Outhere visual entry: `http://127.0.0.1:4357/unreleased?track=local%3Aeeb750dab338fee5a8bb3da9&demo=1&returnTo=%2Fworksheet`

Browser audio may require a user gesture. The explicit demo link remains useful for reproducible review, although ordinary playback should also enter visuals.

After editing Outhere's authoring, rebuild only its bundle:

```sh
LOCAL_TRACKS_ONLY=local:eeb750dab338fee5a8bb3da9 \
  node --experimental-strip-types scripts/analyze-local-tracks.mjs
```

The pipeline validates the authoring and source fingerprints, reuses matching cached analysis, writes a complete bundle and switches the manifest. Preserve last-good output on mismatches. Do not edit generated storyboard JSON as the durable source of a creative change. Locator reimport should produce a reviewable proposal rather than silently erase authored choices.

For code changes, use appropriate focused tests, then the normal checks:

```sh
MIX_PYTHON=/usr/local/bin/python3.11 pnpm test
pnpm check
pnpm build
```

The Python path is specific to this machine; choose a compatible interpreter elsewhere. Loopback server tests may require an environment that allows local listening. Most recent recorded verification before this documentation handoff: **196 tests passed**, Astro check **0 errors / 0 warnings** with existing hints, production build passed **46 pages**. These results precede future edits; rerun relevant checks after changing code.

Key test sources: `tests/section-look.test.ts`, `tests/track-authoring.test.ts`, `tests/continuity.test.ts`, `tests/studio-library.test.mjs`. Shader or ownership changes also need the rendered continuity probes described in `docs/archive/CONTINUITY-REPORT.md`.

Visual acceptance should include playing and paused seeks at 0, 4, 8, 16, 39.956748, 64, 80 and 96 seconds; uninterrupted playback across boundaries; return-to-list/re-entry; desktop and narrow mobile widths; resize; reduced motion; and quality changes. Compare actual rendered frames and listen to the music. A changing uniform, successful compilation or passing unit test does not establish a good musical result.

## Private sources and handoff boundaries

- Audio: release folder `vu/Outhere_DN2.mp3` under `/Users/briandillon/Desktop/ROAM3/TRACKS I WILL RELEASE/`.
- Project: `Outhere_DN2.als` in the `ROAM3/PROJECTS2026/VU/Out There/Outhere_DN1 Project/` folder. Treat the associated ALS as read-only during visual iteration.
- Master SHA-256 in current authoring: `c68b0a5ea9ad35d58ae2afbba5857182c6a4e9aa7bbed4c3ce6842d46a2be1ca`.
- Project SHA-256 in current authoring: `e2fba9005f768325fe3ffdfe6af6c858c92c2068b068ad43630b3f9a1c1c8b3b`. Recheck after Brian saves project changes; do not remove fingerprint protection to make stale data compile.
- `.local-tracks/manifest.json` points to cached analysis bundles; `.local-tracks/studio/library.json` holds worksheet order, notes, draft albums and project associations. These files and local authoring/media are ignored, and are not included by cloning Git.
- Public catalogue changes, publication and later Roam reconciliation are separate tasks. Current album assignments and replacement versions are private drafts.

For Claude in this same workspace, this document plus the referenced files is the starting point. For Claude in a separate chat, attach this Markdown and the adjacent screenshot first; provide the relevant source files and private authoring JSON if requesting implementation. This document alone does not include the audio, repository or motion evidence. Do not upload private recordings automatically.

## Further reading

- [Visual system specification](VISUAL-SYSTEM-SPEC.md): intent, vocabulary and proposed architecture; some implementation descriptions are superseded.
- [Continuity report](docs/archive/CONTINUITY-REPORT.md): repaired defects, ownership rules, GPU evidence and explicit limits.
- [Visual sync history](VISUAL-SYNC-PLAN.md): experiments and listening corrections.
- [Studio version/worksheet runbook](STUDIO-VERSIONS.md): private version updates, project confidence and finishing workflow.
- [Decision log](DECISIONS.md): implementation decisions and proposals; preserve their status distinctions.
