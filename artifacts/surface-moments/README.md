# Surface-world review (3 November 2026)

This directory holds local run outputs, comparisons and Brian’s listening review. Measurements are hardware/browser specific. Phone-width captures are not physical-device checks. The conservative shipped Earth path is points only on desktop too; `?earth-path=full` retains the full-body comparison pending qualified GPU evidence.

Run `LAB_URL=http://127.0.0.1:4377 node scripts/probe-surface.mjs --label=after` with no other GPU capture running. Each desktop configuration uses one page/context, fixed quality, pose and music position. Each effect alternates against base for six AB rounds, four seconds per condition, discarding one second. The probe records raw, disjoint-safe GPU query completions, render submission CPU time, frame cadence, exact draw calls/submitted points, and map requests. Visible point count is unavailable: shader culling has no readback counter. It must not be inferred from the submitted count.

`before` uses an isolated snapshot of the experimental code. `after` uses the new director/shader code. Numbers are run outputs, not intended to be committed. The old 8.89 ms amber sample used a different context and an EMA; conclusions require the paired results.

World evidence and source are printed by `npm run visuals:surface -- --evidence`. `worlds.json` holds the resulting local review table. Source overrides live in `inputs/surface-worlds.json`: slug → `auto`, `off`, or section-index object whose entries are `auto`, `off`, or `[kind,strength,lead,hold,release]`. Saved `/cues` choices take precedence. Invalid/oversized saves roll back.

Automatic thresholds: track energy range ≥.12 and fall ≥.06 for a percentile break (<P40 after >P60); down hit mag×confidence ≥.35; or breakdown confidence ≥.5 within four seconds. Register change requires a changed character plus ≥1 balance z-score and ≥.08 absolute band change, or palette ΔE≥20. Earth requires evidence score ≥1.6, second half, ≥30-second section, not outro, and ≥8 seconds from peak. One Earth maximum, ≤35% total coverage, no adjacent repeated world, amber after the first rise. Mixes use confirmed chapter starts only. A neutral cover may have no valid ΔE20 companion; automatic complement is then omitted.

Patch is the provisional spatial default (three broad surface-fixed caps with low-frequency perturbation). Seed and band remain available for comparison. Brian must choose after listening. Points-first Earth reveal and cover-derived Earth are provisional defaults; literal colours remain a development preview.

Physical phone, long listening, fatigue/contrast judgments, and approval of proposed decisions are Brian’s remaining review steps.
