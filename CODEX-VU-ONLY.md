# Plan 51 — Vũ-only visuals

Implemented 30 November 2026. Local changes only; no push or deployment.

## Changes

- Removed the public shuffle branch from `runtime.ts`: public cue cache, reroll state/listener, generated particle rows and haze selection.
- Removed `PUBLIC_PARTICLE_STATES` and `publicVisualCue` from `surface-synth.ts`, the stage's `data-public-visuals` configuration and all `.play-hud-reroll` rules. No files were deleted. Seeded surface recipes remain in use by Vũ authoring.
- Only an album-arc storyboard drives the stage. Ordinary audio ignores authored section events and boundary ripples, retaining the calm globe and gentle score modulation.
- Explicitly clear private stage, particle-state, backdrop and atmosphere channels on ordinary playback, including after a handoff. Development preview controls remain usable.
- Dock Visuals and every focus entry require `experience === 'audiovisual'`. Switching to ordinary audio exits focus; discovery cues and idle entry exclude ordinary audio.
- Vũ's primary release action says **Watch the album**, starts the first track at zero with the release context, and explicitly enters visuals after successful playback. Existing grid cover entry and album-order navigation remain.
- Excluded scratch directories from TypeScript checking. The initial check found two pre-existing errors in untracked `output/social-previews/music-capture-renderer.ts`; no scratch files were edited.

## Verification

- `npm test`: 402 passed, zero failed. The initial sandboxed baseline was 399/400 because the phone gateway could not bind localhost (`EPERM`); the rerun with loopback access passed.
- `npm run check`: zero errors, zero warnings (52 hints).
- `npm run build`: passed, including production privacy/coming-soon/PWA checks.
- `node scripts/check-locator-privacy.mjs`: passed (65 private descriptions checked).
- Browser: used density, size and colour-spread sliders in `docs/demos/worlds.html`; inspected Drift, Rain and Storm.
- Browser: Watch the album → Outhere → Next → Kohnut Charm, all in focus mode. Screenshot evidence below.
- Browser: played Flu Flu Ka Chu and True Blue from the grid and Role Pools/Tet from its release page. No Visuals button. F leaves ordinary audio in browse mode. Tet remained in browse beyond the old 20-second idle threshold, with no discovery cue.

This is sampled browser QA, not a complete 0/30/60-second matrix for all three releases or a phone-device performance certification. The regression test repeatedly resets the four private channels from an active Vũ state, and idle policy tests explicitly cover audio-only and missing metadata.

## Bundle size

| Runtime chunk | Raw bytes | gzip bytes |
| --- | ---: | ---: |
| Before | 854,580 | 227,303 |
| After | 853,500 | 226,796 |
| Reduction | 1,080 | 507 |

The baseline predates the concurrent landing-page fix `4ebb8d3`; its independent dock/layout/poster changes are preserved. Plan 50 owns larger code and bundle reductions.

## Captures

Local ignored evidence in `artifacts/plan51/`: `vu-outhere.jpg`, `vu-kohnut.jpg`, `public-shangai.jpg` (Sky Race had already become current when captured), `public-true-blue.jpg`, `tet-start.jpg`, `tet-idle.jpg`, `tet-late.jpg`, and `contact-sheet.jpg`.

The listening-notes file was neither edited nor removed. No new review page was created. Decisions: D-195.
