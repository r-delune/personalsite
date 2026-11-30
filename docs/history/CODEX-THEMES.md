# Themes and navigation — plan 42

D-162–D-166. Main branch, local commits only. No push or deployment. NEXT was reread before this plan; plans 43 (including 41), 44 and 45 precede it.

## Colour moments

Every Vũ track has a final section strip in .cache/colour-moments/<slug>.png. The initial strips are retained in .cache/colour-moments-before/. Each frame is six seconds into its section (clamped at the section end) and includes label, role and both palette swatches.

A load-time moment palette also applies to held/protected cards: BEAUTY pulls 55% toward rose gold and PEAK opens toward pale light. This corrects Outhere, where the saved palette otherwise stayed purple. Swatches are sampled from actual final accent uniforms. Capped during BEAUTY/PEAK: album entry/exit blend 15%; warmth 3%; world accent contribution to the fourth particle colour 10%; mood/chapter colour nudges bypassed. A final 40% surface contribution ensures independent Earth/face channels also follow the moment. These controls remain below theme priority. The final strips were inspected for warm BEAUTY surfaces and brighter/open PEAK frames.

## Themes

THEME_SIGNATURES in src/components/stage/themes.ts is the single swappable table. Ember uses #b8322a / #f08a4b at 70% with rising limb sparks/corona. Aurora shares the slow curtain shader introduced in plan 43. Gold rain tints existing background rain; dry sections get small falling gold motes. Section themes hold through the section; HIT/minor themes rise for two seconds, last eight seconds and fall over the final three. The latest theme wins; no stacking or stale theme restoration. Reduced motion keeps the palette without animated signatures.

Two-track contact sheets (Kohnut Charm left, Eve right):

- .cache/themes/ember-two-tracks.png
- .cache/themes/aurora-two-tracks.png
- .cache/themes/gold-rain-two-tracks.png

Individual captures and uniform evidence: .cache/themes/index.json. Storyboard has the theme legend.

## Navigation

Expanded dock ticks use time-only section boundaries and 1.5% snapping; hover exposes time only. Focus progress also snaps. Full-screen private Vũ supports [ and ] with the two-second previous-section rule and section-number live announcements. On touch, a double-tap in the left/right third jumps; single-tap handlers stay in place. Interactive controls are excluded. Compact private sectionRows are supported.

Pending seek positions are published immediately to the visual clock and applied when metadata arrives. A private seek settles palette/state and cuts the interruption handoff; existing hit suppression avoids shockwave replay.

Real-player pending-seek evidence: .cache/themes/navigation.json. Audio requests were held until after the section click, then released. Desktop and 4× CPU-throttled phone profile both reached the selected 70.819672 s section. The test imports the player's actual loaded module identity, including Vite's timestamp, rather than creating a separate test-only player instance.

## Locator hygiene and world framing

Worksheet detail lists section/minor/moment/ignored plus interpretation reasons, spelling suggestions (distance ≤2), minor SHIFT warnings, after-render markers and the current project-scan warning. The older plan-42 instruction rejecting lowercase words after descriptions conflicts with the newer grammar explicitly identified by NEXT. Those words correctly count; diagnostics do not falsely label them ignored.

Worlds now have camera scale and star density. Actual native-time samples at locator +0.25 s and +1.5 s for all 109 sections on both profiles (436 samples): .cache/themes/native-channels.json.

Existing device envelopes already provide at least one-second fades (two for void/digital/particle planet); the digital reveal is noisy and slowly changes direction, as implemented in plan 45. Legacy void/downpour/snowfall/particle-planet device names remain accepted; explicit void overrides feed the state renderer.

## GPU timings

.cache/themes/cost.json contains whole-stage medians and p95 for every device plus the themes. Desktop 1280×800; phone 390×844 mobile-renderer profile on the Mac. Physical phone timing and speaker-output latency are not measured.

| Profile | Device/theme | Median ms | p95 ms |
| --- | --- | --- | --- |
| Desktop | none | 4.922 | 4.931 |
| Desktop | rising | 4.895 | 4.996 |
| Desktop | downpour | 5.076 | 5.127 |
| Desktop | void | 4.843 | 4.918 |
| Desktop | snowfall | 4.972 | 4.995 |
| Desktop | orbit | 4.950 | 5.071 |
| Desktop | vortex | 4.963 | 4.970 |
| Desktop | backlight | 5.053 | 5.130 |
| Desktop | flip | 4.901 | 4.930 |
| Desktop | closeup | 4.797 | 4.866 |
| Desktop | tiny | 4.920 | 4.980 |
| Desktop | digital | 5.172 | 5.194 |
| Desktop | particles | 4.963 | 4.981 |
| Desktop | ember | 4.950 | 4.999 |
| Desktop | aurora | 4.976 | 5.743 |
| Desktop | gold rain | 4.996 | 5.041 |
| Phone profile | none | 3.309 | 3.327 |
| Phone profile | rising | 3.320 | 3.400 |
| Phone profile | downpour | 3.411 | 3.490 |
| Phone profile | void | 3.235 | 3.296 |
| Phone profile | snowfall | 3.294 | 3.537 |
| Phone profile | orbit | 3.314 | 3.652 |
| Phone profile | vortex | 3.297 | 3.344 |
| Phone profile | backlight | 3.360 | 3.400 |
| Phone profile | flip | 3.286 | 3.330 |
| Phone profile | closeup | 3.184 | 3.240 |
| Phone profile | tiny | 3.246 | 3.262 |
| Phone profile | digital | 3.410 | 3.447 |
| Phone profile | particles | 3.312 | 3.329 |
| Phone profile | ember | 3.287 | 3.311 |
| Phone profile | aurora | 3.316 | 3.357 |
| Phone profile | gold rain | 3.300 | 3.312 |

## Checks and limits

Full npm test, npm run check, npm run build and node scripts/check-locator-privacy.mjs run at the end. Coming-soon/private-renderer exclusion remains enforced; publicVisuals remains classic. New regression tests cover theme windows/priority, compact section transport, snapping, bracket selection, locator diagnostics and all 109 native section-control transitions. Rendered sampled-area photosensitivity screening for Kohnut Charm, Sa Pa and Eve passed the 25% area / 0.1 linear luminance-difference threshold within 1/3 s: .cache/themes/safety.json. This is a bounded regression screen, not a clinical certification.

Private stories retain NEXT's newer 8 KiB ceiling (D-154). They do not drop source notes or authored looks to satisfy plan 42's obsolete 6 KiB sentence. HTMLMediaElement does not expose speaker-output latency; no unrelated AudioContext's latency was substituted. Low-level actual hardware audio/visual alignment still needs listening-device calibration. Public output contains no private Vũ data/labels.
