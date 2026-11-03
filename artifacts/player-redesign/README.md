# Player redesign — D-084

Screenshots are in `before/` and `after/`, at 1440×900, 1024×900 and 390×900.
Each set includes idle, playing, expanded, buffering/loading, a mix with authored chapters, and reduced motion. After also includes inline error/retry and the full-screen player.

The browser verifier uses deterministic native media-event fixtures (84 seconds into a five-minute track; a confirmed chapter at 240 seconds in a mix). It does not claim to verify real-device audio output. The audio engine in `src/lib/player.ts` is unchanged.

The corrected before matrix replays the pre-redesign player markup against the original working-tree stylesheet and footer. The after matrix asserts the exact accessible idle play name, transparent/no-border/no-shadow surface, shared gutters, footer baseline, no overlap or horizontal overflow, 44px phone disclosure target, focus retention, delayed collapse, scrubbing retention, current chapter title, pending/playing accessible names and inline retry. `tests/player-redesign.test.ts` covers disclosure timing, touch toggling and cleanup with a deterministic clock.

The reported white rounded bottom-left shape did not reproduce in either matrix. The final corner inspection contains only transparent main/section/body elements over the existing dark root; no site-owned white overlay was found. The old capsule/ring/sheet markup is no longer rendered.

Muted text uses the existing `--fg-muted` token, text shadow, and the existing `data-stage-exclude` contrast ceiling. Expanded controls temporarily fade scene captions to avoid another text overlap. No new dependency, audio clock or rendering loop was introduced.

Validation logs: `tests.log`, `check.log`, `build.log`, `browser.log`, and `after/checks.json`.

Reproduce after screenshots against a running dev server:

```sh
node scripts/verify-player-redesign.mjs after
```

Set `LAB_URL` to override the default `http://127.0.0.1:4357`.

Follow-up to Brian’s screenshots: full-screen entry is explicitly named “Full-screen”. The scene caption is hidden in that mode so it cannot duplicate the HUD title/artist. The browser matrix injects an active scene caption during full-screen entry, checks that it is hidden, and asserts that the expanded footer has only one visible progress hairline. The existing full-screen transport styling remains.

Phone footer wrapping now uses a ResizeObserver-backed `--footer-h` reservation, including footer changes after navigation. Footer links retain 44px targets, and the persistent line stays above the measured footer rather than assuming a single row.

The persistent player now renders exactly one shared progress/scrub element. Expanding moves that same element above the title; collapsing returns it below. The browser checks element count (one), rather than relying on opacity to hide a second bar.
