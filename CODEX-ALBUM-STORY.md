# Plan 54 B–D — narrative integration, 1 December 2026

**Visual openings, endings, carried GPU particles and the album intensity arc are implemented. Plan 54 is not fully complete:** exact gapless audio and the full-album 8×/all-seams pixel certification remain open. No push or deployment.

## Changes

- Vũ openings fade from near-black. A seeded subset of the existing GPU grains converges onto the same projected globe; the opaque body gradually takes over. No second globe, snapshot texture, simulation readback or extra pass is introduced. Other openings take 18 seconds (bounded for short sources). Outhere completes at the actual first section change, currently **8 seconds** in its selected 1:44 recording. The older prompt's 2:08 duration is not the selected source. Its existing three-second title hold/dissolve remains unchanged.
- The final 12 seconds reduce flow and density, with a 30% picture darkening for ordinary endings or near-black for an authored outro. Incoming adjacent tracks start from the last rendered outgoing brightness, including an early lab crossfade; they retain their formed globe. Seeking directly to a track gets its own opening.
- The particle core now rebases its native-time schedule while retaining both GPU position and velocity textures. Its new world/ramp/tuning blends over the opening. The existing camera rig persists, and adjacent Vũ playback retains the globe seed. Loading holds the outgoing particle layer and picture level until the new story is ready. Explicit seeks and unsupported hardware retain reconstruction/fallback behavior.
- The existing Vũ review route now registers a shared, ordered album membership instead of one isolated release href per song. This enables its existing 80% preloader and native ordered advance. Its URL still records the selected track. Listening-note handlers/data, world choices and catalogue inputs are untouched.
- Native-time narrative fading is gated to listening/storyboard views; browse exposure remains normal. Reduced motion skips assembly and picture fades.

## Intensity curve

The existing `albumArc.index` selects the following bounded particle density/flow envelope. Per-section Brian tuning still wins. This changes presentation only; it does not rewrite his saved Vũ progression or world files.

```text
Outhere          0.42  ████
Kohnut Charm     0.54  █████
Sometimes Rain++ 0.61  ██████
Cloud Again      0.68  ███████
Roundy DN        0.78  ████████
Eve              0.96  ██████████
Atlya            1.00  ██████████
AiMB             0.70  ███████
Sa Pa            0.38  ████
```

## Evidence and limits

- `npm test`: **441 passed**, no skips. New tests cover seek-pure assembly, adjacent carry, early-crossfade brightness, explicit fadeout, the ordinal arc and preservation of GPU texture identity without initialization passes.
- `npm run check`: zero errors/warnings, 47 existing hints. `npm run build`, privacy scan and `git diff --check` pass. Stage sources remain below 40 KB.
- Existing lab, native 1× playback: Outhere was captured from 0 to 40.64 seconds. [Opening contact sheet](artifacts/plan54/opening-sheet.png); [timed screenshot video](artifacts/plan54/outhere-opening.mp4). The video uses the actual capture timestamps and sparse screenshot cadence, not a smooth 30/60-fps recording. Some opening sheet frames were scrolled partly offscreen; subsequent seam captures include the full stage.
- [Outhere → Kohnut Charm strip](artifacts/plan54/handover-strip.png): outgoing exposure 0.1854, incoming held exposure 0.1854, rising to 0.1887 with the Ember core marked carried. [Sometimes Rain++ → Cloud Again strip](artifacts/plan54/rain-snow-strip.png): native ordered ending carries 0.025 into Snow. No captured browser errors. The prompt's reverse Cloud Again → Sometimes Rain++ pair conflicts with the current album order, which was preserved.
- Existing limb detector reported no duplicate rims in the six dark seam samples, but detected **zero** rims at their low brightness. Those samples are inconclusive for positive single-globe certification. One-body ownership and synthetic positive/ghost controls remain covered by tests. The full album at 8×, every seam's three-frame strip, physical-phone performance and the complete pixel gate are **not claimed**.
- The existing preloader is connected and retained. The native media element still changes its source at an ended event; this does **not** establish sample-accurate gapless playback. The lab's existing four-second audio crossfade is a review aid, not proof of production gaplessness. This requires a separately verified audio boundary implementation and codec-padding measurements; no playback-rate or audio-source edits were made here.
- Content hashes, sizes and nanosecond modification times of all three protected files match the plan-57 baseline. Existing catalogue/fixture/deployment changes remain outside the commit.

Next in Brian's requested order: plan 56, then 55; 53 D retirement remains conditional on Brian watching the worlds. Earlier UI/preload reports follow for provenance.

---

# Plan 54 — Window B: album-story UI and playback boundary

Status: bounded UI/playback portion implemented. **Plan 54 as a whole is not complete.** The coordinating window owns stage integration. No push, merge, deployment, dependency installation, catalogue changes, or private-authoring writes.

## Isolation

- Branch: `codex/album-story-window-b`
- Worktree: `/Users/briandillon/Desktop/Code/rdelune/personalsite-album-story`
- Base: `c6a3c42f31727ad5cb38d9633abc3cb3c2534062`
- Feature commit: the commit containing this report (exact hash supplied in delivery).
- Read `claude-prompt-codex-NEXT.md` and `claude-prompt-codex-54-album-as-a-story.md` before implementation. The explicit Window B file boundaries take precedence over NEXT's main-checkout/DECISIONS instructions. Decisions for coordination are recorded here instead.

## Completed portion

- Plan 54 A: awake AV caption shows current title, release title and ordinal/count, and the next title; the final track says “End of album.” All labels and targets come from the selected release queue, with no Vũ track-ID or nine-track constants in production logic.
- Equal-width album segments show played/current/upcoming states and current-track fill. Each native button has its title on hover/focus, a complete accessible activation label, and `aria-current="step"` for the current track. Activation supplies ID, explicit position zero and release href, so selecting the current segment restarts rather than toggles it.
- A separate labelled native range (“Seek in current track”) retains native arrow/Home/End seeking. Its 44px hit area is separate from the album buttons. Controls remain at the lower left. Added the existing `data-stage-exclude` marker rather than changing stage exclusion code.
- Focus-mode shortcuts have one owner in `ui-mode.ts`: Left/Right choose tracks and Space toggles playback. Escape and Back to list use the existing return destination. Native interactive controls, editing fields, handled events, modified keys and repeated keydown events retain their own behavior. Ordinary audio keeps the existing seek/browsing handler; AV focus cannot run that handler as well.
- Playback-preload portion of 54 C: at 80% of a playing AV track, warm the next selected-release audio with a separate native `Audio` element and fetch its storyboard. The speculative element is never played or substituted for the active element. No playback-rate changes, crossfade, scheduling, stage reset, or premature transport events.
- Preload work is generation/context guarded and deduplicated. It cancels on pause, buffering/error/end, source/release changes, backward seek below threshold, hidden documents, offline state, data-saving mode and slow-2g/2g connections. Explicit Next/Previous still use the existing ordered transport. Mixes and ordinary audio cannot trigger album-story preloading.
- Same-ID changes between releases now refresh the active audio source and resolved player/UI metadata instead of falling into the same-track toggle path. The player supplies the selected metadata to stage, but the existing stage bridge ignores same-ID item calls; its required cross-boundary fix is listed below. Media Session's metadata key includes release href; mix chapter behavior remains intact.

## Stage integration contract

`player.ts` now exports:

- `activeReleaseQueue()`: the currently selected release's ordered `MediaItem[]`, including album-specific versions of shared tracks.
- `preparedAlbumStory()`: the current completed speculative storyboard snapshot, or undefined.
- Document event `album-story:prepared`: emitted only after a successful, still-current JSON completion. `detail` is `{track, story, context}`; `track` carries ID, release href, source and optional storyboard URL. `story` is raw JSON, **not validated/unpacked stage data**. The opaque context string identifies the requesting playback generation/release/track.

The snapshot is cleared when speculative work is cancelled or the active item changes. A stage consumer should listen for the ready event, validate/unpack the raw story, cache it using release href + ID + resolved storyboard URL/source, and invalidate its own pending handover when the active context changes. Do not retain a stale transition intent merely because cached data exists. The existing `stageWriter.item` event still announces actual item/source changes; `stageWriter.transport` and `stageWriter.seek` retain their existing roles.

Storyboard URLs follow the active item's explicit `storyboardUrl`, then the same local/public fallback convention used by stage runtime. No authoring payloads or notes are copied into public assets. The existing `/lab/storyboard?album=vu` remains the only review surface; no new page was created. Its independent review controls were not edited. Review media currently have per-track review hrefs; if the coordinator exposes this same album HUD there, supply a shared release membership/order in its media registration rather than guessing a queue from those distinct hrefs.

## Validation

- Direct focused suite: `node --experimental-strip-types --test tests/album-story-ui.test.ts` — 5 passed. Covers selected-release queue identity/order/metadata, segmentation and restart targets, keyboard routing, preload threshold/policy eligibility, deduplication, generation cancellation, stale completion suppression, ready notification and failures.
- Opt-in browser suite: `tests/album-story-browser.test.mjs`, run directly with `ALBUM_STORY_BROWSER_URL=http://127.0.0.1:4364` and `ALBUM_STORY_SOURCE_ROOT=/Users/briandillon/Desktop/Code/rdelune/personalsite` — uses installed Chrome through existing Playwright, real selected Vũ MP3s and read-only storyboard data. It registers the actual ordered release metadata in the test browser and activates the existing delegated Watch-album gesture through a temporary button; it does not change catalogue files or add a review page. **Passed: 1 browser test**, with no page errors. Successful next-storyboard readiness and one sampled native Outhere → Kohnut Charm ended-event transition were also checked; transition latency was not measured.
- Browser checks include HUD track keys, Space pause/resume, segment click/Enter restart, title on focus, native seek keys, threshold/cancellation behavior, ordinary-audio seek/focus behavior, and control geometry at 1280×800, 390×844 and 320×844. A short native-clock sample measured 1.202394s of audio over 1.2024s of wall time; all native audio elements retain rate/default-rate 1. This is native media/DOM verification, not a human listening assessment.
- `npm test` — 401 passed. `scripts/test.mjs` unchanged; new tests run directly.
- `npm run check` — 0 errors, 0 warnings, 47 existing hints (481 files).
- `npm run build` — passed; 55 pages; content, coming-soon, site/CSP/accessibility basics and prompt service-worker checks passed.
- `node scripts/check-locator-privacy.mjs` was attempted and hit ENOENT because this isolated checkout intentionally has no `.local-tracks/authoring`. The same exported scanner was then run with a temporary scan root referencing the original authoring directory read-only and this worktree's `public/data/storyboards` and `dist`: **passed, 65 private descriptions**. No private notes were written, copied or removed.
- `git diff --check` — passed. No changes to stage/lab files, fixtures, media, dependencies, lockfile, build config or test runner.

Local QA evidence (uncommitted): `/private/tmp/album-story-browser.log`, `/private/tmp/album-story-qa/focus-390.png`, `/private/tmp/album-story-qa/focus-320.png`, and `/private/tmp/album-story-{npm-test,check,build}.log`. Dependencies were reused by copying the existing installation into this worktree after Vite correctly rejected symlinks outside its serving root. No packages/browser were installed.

## Limits and remaining stage-integration checklist

- **This is safe preloading, not verified gapless playback.** Browser caching is discretionary; the active audio path still uses its existing source assignment/load/play flow. A detached preload element alone does not establish zero-sample continuity or guarantee reuse of buffered audio.
- Required cross-boundary fix in `src/lib/stage-bridge.ts`: its `item()` currently returns immediately when the stable track ID matches, even if release metadata changed. Make its identity check release-aware so the selected release inscription/artwork metadata reaches stage for shared tracks. Window B preserves stable IDs and passes the selected metadata; it does not force a blank intermediary item or edit the bridge outside its assigned files.
- Consume/cache the guarded prepared-story event in stage's existing loader, including private storyboard unpacking and validation. In development the loader uses `no-store`, so the HTTP fetch alone does not populate stage's in-memory story cache.
- Design and verify any real audio scheduling/buffer-reuse or crossfade separately, including codec padding, actual handover latency, pause/resume, errors, explicit transport, media policies and release changes. Keep native 1× playback. Do not call this gapless until measured.
- Implement the 15–20s dust assembly, full Outhere opening, fadeout wind-down, single-globe world/camera/sky carryover and visual handover rendering in the coordinating stage work.
- Tune/report the album intensity arc and any globe-face changes there. This change adds none of those visuals and does not alter title-inscription lifetime, centred-globe rendering, or the Vũ-only visual gate.
- Run the full-album harness, one-globe/pixel checks, three-frame handover strips, Outhere 0–40s clip and both requested real-time handover clips after integration. The full album, true gapless continuity and visual handovers have **not** been verified by Window B.
- Recheck the integrated `/lab/storyboard?album=vu` workflow and preserve all listening-notes handlers/data. Carry these decisions into the coordinator's decision log if required; do not mark all of plan 54 complete.


## Coordinating integration checkpoint — 30 November

Window B's commit was integrated into main as `edf8452` after the cleanup source split (`ec4d6e2`). The stage bridge now distinguishes a shared ID's selected release/source and updates its inscription/score metadata accordingly. A focused regression verifies both same-release deduplication and cross-release refresh. Stage item changes reset story identity so a shared-ID release switch cannot retain the previous presentation.

The existing story loader now keys cached stories by track ID, release href, audio source and resolved storyboard URL. It validates/unpacks the guarded prepared-story event and stores only valid audiovisual album stories. Receiving speculative data never requests a handover or changes the playhead. Duration is rechecked when loading; authoring refresh clears the cache, and controller teardown removes the listener. Invalid compact payloads and ordinary-audio stories are rejected. Development workbench overrides remain authoritative when loading a current track.

The three portable particle/album/cache test files now run in the default suite. Integrated gates: 418 tests pass, zero skips; Astro check zero errors/warnings, 47 hints; production build and source/bundle-size gate pass; privacy scan passes. Browser interaction on the actual Vũ page verified Watch the album and activation of Cloud Again's album segment: the HUD reads Vũ · 3 of 9 and Next: Sometimes Rain++. No captured console errors. Screenshot: `artifacts/plan50/album-controls-integrated.png`.

This completes the bounded UI/playback adapter integration. Dust assembly, visual carryover, intensity arc and measured gapless audio remain unfinished; plan 54 as a whole remains incomplete. No push/deploy or listening-notes writes.
