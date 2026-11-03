# Experience review and optimization log

Updated 2 November 2026. Build on the existing working tree; do not treat older screenshots or timings as verification of later section-hit/focus changes.

| Priority | Area | Evidence and next action | Status |
|---|---|---|---|
| P1 | Outside-menu dismissal | Site dialog inherited full-viewport geometry, leaving no true backdrop. It is now a bounded, scrollable panel with a 16px outer margin. Navigation owns backdrop taps; a pointer must start and end outside, without dragging. UI-mode no longer competes with that handler. Escape/close/focus restoration retained. | Fixed; unit/type/build checks pass. Browser recheck pending. |
| P1 | Player details stuck after touch | A nonfocusable outside target leaves focus on the player, preventing its 1.5s collapse. Explicit outside dismissal resets held focus/hover state, respects scrubbing, and prevents the same click also navigating the sky. Ordinary links still work. | Fixed; regression test passes. |
| P2 | Lab controls inaccessible | Adding director/inscription controls could overflow `/sky` while the page itself cannot scroll. The panel now scrolls and its controls retain their height. | Fixed; browser check pending. |
| P1 | Inscription GPU budget | Latest final-cohort paired means 18.29ms→22.48ms (+4.19ms); earlier runs drifted in the other direction. ≤0.3ms is not proven. Isolate target sampling, active-cohort curl/exclusion, fill and thermal/timer drift at a fixed pose/tier, including phone .5 tier. | Open; do not mark accepted from earlier negative deltas. |
| P1 | Combined hero budgets | D-085 section hits were added after the director probe and are applied after smoothing. Audit combined rim/sparkle/exposure, onsets and inscription ducking, including text masks and 8s averages. D-DIRECTOR-BUDGET-001 is off by default; D-085-BUDGET describes a separate proposed exception enabled in that work. | Open; preserve existing work, do not conflate approvals or measurements. |
| P1 | Director capture reliability | ffprobe found most direct-WebGL recordings contain <1s despite a 6s wait. Existing videos cannot support visual approval. Capture now copies to a 2D canvas and stops tracks; rerun, require ≥5.7s duration per 6.1s recording, inspect decoded frames and assemble clean contact sheets. | Script fixed; rerun blocked by automatic approval review's account usage limit. |
| P2 | Musical variety gaps | Last report: 132 items, 28 >45s gaps, eight single-character mixes. Count active settles/crossfades correctly; distinguish missing masters/chapter data from genuinely static arrangements. Review flagged passages by ear rather than insert fake arrivals periodically. | Open; rerun after section-hit changes. |
| P2 | Wind/exclusion cost | Surface/dust wind computes an additional protection-field lookup. If profiles identify it as material, reuse a provisional field for displacement while keeping final per-pixel protection. Do not weaken text masking merely to improve a number. | Candidate; isolated old-revision weather probe showed ~8.2–8.5ms across modes. |
| P2 | Later reveals | Give early sections a smaller vocabulary; let ribbons, contour density and larger spatial gestures emerge at evidenced later arrivals/peak. Maintain a clear gather→landing→settle sequence, one hero, clock determinism and seek suppression. Avoid all effects firing immediately in every track. | Design direction for tuning. |

## Very rare chorus / globe-break idea

Brian's request: very occasionally, a chorus can read as light breaking through, or an asteroid breaking the globe. Treat this as an exceptional late-story reveal, not another automatic beat effect.

- Prefer an authored/confirmed chorus or climax cue. Energy alone does not identify a chorus. Start with **light-break**: a thin cover-coloured fracture on the existing body, a sparse outward cohort of existing surface/dust grains, then the globe reseals. A literal asteroid is a later visual variant if the lighter treatment reads well.
- At most once per track, only in a small opted-in subset of tracks, after at least one ordinary arrival and beyond the first ~45% of playback. No random trigger on every chorus. Track it as a distinct director window rather than scattering ad-hoc runtime rules.
- Suggested review envelope: 0.15s opening, 0.4s reveal, 2.5s reseal. It owns the hero; suppress simultaneous glints/section-hit bloom and defer inscription assembly. Never replay on seek or shuffle-back. Cancel/fade on pause and item changes.
- Reuse current passes and buffers: body fracture mask plus a stable particle cohort. No permanent broken mesh or new fullscreen effect. Lower tiers reduce the cohort; reduced motion uses a quiet static colour seam or the existing caption. Text/menu exclusion always wins.
- First implement behind a lab-only solo control and capture a confirmed musical passage with audio. Decide whether it remains beautiful after repeated listening. Measure the combined GPU and rolling gain budgets before catalogue activation; this proposal does not approve any extra brightness or displacement limits.

## Follow-up verification

Full suite: 140 tests passed. `npm run check`: zero errors/warnings (10 hints). `npm run build`: passed, including site metadata, links/accessibility basics and PWA checks. Outside-tap pointer intent and retained-focus dismissal have regression coverage. Fresh browser menu/drag/focus verification and regenerated director videos remain pending because automatic approval review could not run at the account usage limit.
