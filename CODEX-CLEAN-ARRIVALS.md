# Plan 48 — clean title arrivals

30 November 2026. Local changes only; no push or deployment. Claude’s E fixes and restored live handoff are preserved.

## Result and ownership

- **A–C** (`dd42328`, `319542f`, `8405ae8`): glyphs render in an indexed overlay after scene composition. Formed glyphs stay out of the scene/history buffers; unformed dust stays in the scene. Title cues require focus, use the page’s focus opacity, and retain their corner state on return. An obstructed inscription uses the caption fallback.
- **D** (`e8c3796`): one mounted dock title, 250 ms out and 350 ms in. **Claude’s E1** (`6ecbba0`) separately fixed the real persistent title/artist overlap by putting the artist in row 2.
- **E** (`6ecbba0`): Claude removed the full-page main/topbar exclusions and tidied the expanded dock, time, keyboard outline and INDEX fade. These changes remain. The new guard additionally caught the existing whole release-grid exclusion and the overflow union that could recreate a large mask. Release captions and track/mix rows now carry small exclusions; offscreen masks and masks exceeding half the viewport cannot enter GPU slots.
- **F1** (`d564fab`): removed both arrival targets, their allocation/resizing/disposal, capture method, sampler/uniforms, compositor branch, readback probes and loader hook. Claude’s `requestHandoff()` restoration (`d541de2`) remains the track-change path.
- **F2** (`bef91ae`): removed the `SoftChoice` fade-through-zero gates and restored carried/native surface, atmosphere and face selection.
- **F3** (`18a487b`): a real shuffled Next click reproduced the release-context auto-exit. Removing that rule keeps next, previous and shuffle in visuals across releases. Actual pointer clicks, Enter on Previous, Shift+Right and S are checked; Escape and Back to list still exit.
- **F4**: the phone images exposed a brief luminance dip in the restored all-points handoff. Globe grains and the far sky now remain lit; only relocating mid/near paths dissolve. The title keeps its own fade. No frozen picture or second globe is introduced.

Two further checks caught geometry issues: the old phone browse centre left the newly capped globe completely offscreen, and the collapsed dock touched the last INDEX row at 1280×720. Browse centres now keep the capped globe in view. Measured rail/dock heights reserve clearance in short desktop windows; Claude’s expanded-dock behaviour remains.

## Transition decisions

| Channel | Decision | Evidence / reason |
| --- | --- | --- |
| Whole track arrival | Keep Claude’s live in-scene handoff; delete snapshots | One moving globe instead of two offset frozen/live limbs. |
| Surface recipe | Restore carried selection | The plan 47 gate repeatedly removed the surface before returning it. |
| Atmosphere technique | Restore native selection; remove gain gate | The three-second fade out/in produced an empty interval. |
| Body face | Restore authored face-pair blending | The extra gate suppressed an already blended face; it also lagged its strength. |
| Particle state / device | Keep bounded complementary blends and short-section completion | These retain old/new contributions instead of extinguishing the channel. Short sections no longer leave unfinished transitions. |
| Rain | Keep smoothing and Cloud Again’s monotonic growth | Preserves the newer authored rain behaviour without a zero gate. |
| Grain handoff | Keep relocation fade only for mid/near paths | Phone Eve → Atlya otherwise dropped below the pixel brightness threshold. Far sky and globe stay present. |

The framing, rim, living face, protected colour moments and private storyboard data were retained.

## Review artifacts

[Open the side-by-side review](.cache/transitions-review/index.html). Each pair is 12 seconds, left `9bec6bf`, right final. Separate combined videos are in `.cache/transitions-review/comparisons/`.

The six pairs are Tet → Wevan, Eve → Atlya, Ehten → Enrose, and a real surface-changing boundary in Kohnut Charm, Cloud Again and Eve. `pre47/`, `plan47/` and `final/` retain clips and quarter-second frames. Contact sheets show every tested frame. Additional `desktop-browse/`, `phone-focus/` and `phone-browse/` sheets cover all three track changes.

- Pixel results: `.cache/transitions-review/pixels.json`.
- Positive control: `.cache/transitions-review/injected-double-planet.png` and `positive-control.json`: one real rendered globe becomes **two detected limbs** after adding a 40% brightness offset frozen copy. Unit cases also cover overlapping dim rims.
- Current dock screenshots and Opensesame at 0:52: `.cache/arrivals/`.
- Earlier Ehten 0–8 s before/after stills remain there. They are historical captures, not evidence that every original A–D scenario completed; snapshot-specific checks are now obsolete.

The limb detector uses image gradients, circle votes and supported rim arcs, preserves portrait aspect ratio, and refines candidates against edge normals, merges nested terrain contours within its quantization tolerance, and rejects tiny terrain rings below 65% of the largest fitted limb radius. It is a conservative image regression check, not proof against every subpixel or heavily occluded ghost. Contact sheets remain part of the review. Brightness uses linear-light mean luminance and fails below 60% of **both** endpoint levels. No channel-uniform assertion substitutes for these picture checks.

## Cost

Deleting the two RGBA8 arrival buffers saves **8 bytes per rendered desktop pixel**, or **2 bytes per rendered phone pixel** for the former half-width/half-height pair. At render DPR 1 this is 7.81 MiB for 1280×800 desktop and 0.63 MiB for 390×844 phone. Actual savings scale with render DPR squared.

After Claude disabled captures, this machinery already performed no extra capture draw and the snapshot branch stayed inactive. Thus there is **no measured steady-state GPU-time saving to claim** from F1; the measurable saving is allocation. The former active effect required one fullscreen capture per track change and a texture mix during eight seconds. No extra fullscreen pass was added. The independent title overlay remains one small indexed draw while visible; the earlier local probe measured about 0.28 ms desktop / 0.15 ms phone.

## Validation

Commands and logs are under `.cache/arrivals/`:

- `npm test`: **399/399 passed**, including synthetic image, browse framing and exclusion regressions.
- `node scripts/check-clean-arrivals.mjs`: real controls/layout/exclusions plus image assertions. `ARRIVALS_CAPTURE=1` records the full matrix; `ARRIVALS_RECAPTURE=1` refreshes existing recordings.
- Pixel matrix: six desktop focus comparisons and three track changes each in desktop browse, phone focus and phone browse; 41 samples per scenario over ten seconds (**615 tested pictures**).
- `scripts/check-framing-brightness.mjs`: existing per-frame photosensitivity checks.
- `npm run build` and `node scripts/check-locator-privacy.mjs`: production and private-data checks.
- `npm run check`: reports two errors in the unrelated, untracked `output/social-previews/music-capture-renderer.ts` (an unresolved relative import and an untyped preset key). That work was left untouched. A source-only check using `.cache/arrivals/source-tsconfig.json` checks `src`, `scripts` and `tests` and passes with zero errors.

The original per-channel `SoftChoice` contribution ceiling is not the acceptance criterion for restored native shader choices. Picture continuity, single-object rendering, photosensitivity and the endpoint-relative dip checks now judge those transitions.

Final results: **15/15 image scenarios, 615/615 sampled pictures, at most one detected limb and no endpoint-relative >40% brightness dip**. All four viewport/layout profiles pass (1280×720, 1440×900, 2560×1440 and 390×844), including collapsed/expanded dock clearance and real transport. The largest marked visible exclusion in those page checks is 12.95% of the viewport. Opensesame at 0:52 retains 2,524 desktop / 675 phone detected star peaks; both report a completed live handoff. The build, private-data scan, 399 tests and source-only check pass. The standard repository check retains the two unrelated generated-output errors described above.
