# Particle controls — 3 November 2026

Review deployment: https://a8d3d8e8.rdelune-personalsite.pages.dev
Stable review link: https://release-review-2026-11-03.rdelune-personalsite.pages.dev
Production branch/domain unchanged.

Removed the persistent focus-mode title and artist caption and the separate “Title in stars” label. Kept the existing particle inscription and a screen-reader-only current-track announcement. Reduced-motion captions remain static.

Replaced the solid transport panel with a bounded canvas of 720 grains, sampled from play/pause/previous/next silhouettes. Grains gather on wake, scatter on idle and reform between play and pause. The play control remains visible while paused. Drawing stops once each transition settles; this is a UI canvas, not a new continuously running scene pass. Real 80 × 64 buttons retain accessible names and keyboard/touch actions. If 2D canvas is unavailable, ordinary glyphs remain visible. Reduced motion renders a static state.

Verification:
- Type check: 0 errors, 0 warnings (9 hints).
- Player/disclosure/listening/navigation tests: 14 passed, including transport silhouettes and deterministic sampling.
- Production build passed: 49 pages, PWA precache 2,884,433 bytes.
- Browser/staging: no `.play-hud-caption`; no transport plate; formed play/skip grain silhouettes visually inspected. Pause changed the transport phase to paused; Enter on Next selected “More Important Things”; pointer Play resumed playback.
- Phone viewport 393 × 852: no horizontal overflow; three 80 × 64 hit targets stayed within the viewport.

The local dev server restarted during review and briefly reported “Local server port unavailable” during concurrent private-phone changes. It subsequently recovered. The exact /unreleased → Demo Pa Pae path was then verified: focus mode entered with playing audio and no duplicate caption; pointer pause worked and the grain controls formed. The review tab was left paused. No local/private recordings were uploaded for this change.

Idle check on staging: playback continued while the control canvas reached `dispersed`, `data-awake=false`, with no focused element. Enter on the Pause button then paused playback. The temporary mobile viewport override was reset.
