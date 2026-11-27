# Codex plan 27: Finish plan 26, new renders, and make the waves affordable

_Written by Claude, 2026-11-22, for Brian, after the plan 26 checkpoint (CODEX-ORCHESTRATION.md) and the plan 25 Part 1 gate failure (CODEX-WAVES.md). Brian chose the full recommendation: commit and verify plan 26, take in the new renders, fix the warnings, then try the narrower wave annulus first._

## Before giving this to Codex

Codex's runtime has no `npm`, and `sharp` / `rolldown` fail to load there. Run the checks in iTerm:

```
cd ~/Desktop/Code/rdelune/personalsite && npm test && npm run check && npm run build
```

Put PASSED or the failure into the prompt below. Keep the dev server running (http://127.0.0.1:4357).

## Prompt

```
Read docs/codex-plans/claude-prompt-codex-27-vu-finish-and-waves.md (this plan), docs/codex-plans/claude-prompt-codex-26-vu-orchestration.md,
docs/codex-plans/claude-prompt-codex-25-waves-and-fractals.md, CODEX-ORCHESTRATION.md, CODEX-WAVES.md and DECISIONS.md (D-114
onward). Build on the working tree; don't revert or reformat unrelated changes. Never edit, move or delete .als
or audio files. Looks-right, redo and source cards stay byte-identical. Publish and deploy nothing. Record
decisions as the next D-1xx entries, PROPOSED first.

Your runtime can't run npm. Brian runs `npm test && npm run check && npm run build` in his own terminal and
gives you the result. When you need a check, say exactly which command to run and STOP until he replies.
Brian's dev server is running at http://127.0.0.1:4357: use it, don't start your own.

Brian's latest check result: [PASSED / paste the failure]

1. COMMIT PLAN 26. If the checks passed, commit the plan 26 work in logical commits (locator grammar +
   fixture; split pass + act names + Split/Merge; score data + apply; workbench/board; transport). If they
   failed, fix only what failed, then ask Brian to rerun before committing.

2. NEW RENDERS. Run studio-manage refresh (dry run, report, then apply) to pick up
   `eve (Seoul)_cm26_safe1.mp3` (22 Nov 09:23, newer than `_cm26_safe.mp3` at 06:02). Relink Eve to the set
   with the matching name, re-read locators, re-analyse, re-apply the album score as drafts. Do the same for
   Atlya when a new full-length render is in TRACKS I WILL RELEASE/giggin. Ignore any render under 2 minutes
   and report it. Commit.

3. WARNINGS. Fix Eve's rule 10 weather handover by adjusting the draft looks at that join. Rows that landed
   10 s or more from their expected time: re-anchor each to the nearest locator if one is within 20 s,
   otherwise keep it and list it. Commit.

4. SOMETIMES RAIN++. Report exactly what the tempo-automation seconds import needs (which file, which data,
   whether Roam Studio must change or a re-export would do). Don't build it.

5. EVIDENCE with the running server: stillness probe over all 9 tracks, the album contact sheet (one still
   per section), the 8 handover clips (40 s, desktop, with audio). Add results to CODEX-ORCHESTRATION.md.

6. WAVES, option 1 from CODEX-WAVES.md (Brian's choice): narrow the visible annulus to where lines are
   actually drawn and simplify the full-resolution pulse/contour shading. Don't change the look Brian kept
   (exhale, wake, prism, interference): before/after stills of each preset at the same time and seed.
   Measure every line preset alone and the heaviest combination (paired, interleaved, M1 1527×851 DPR 2).
   - If every single preset is ≤ +0.8 ms and the heaviest combination ≤ +1.2 ms: commit, then do plan 25
     Part 2 (wave ladder W0–W5 by depth and intensity, with stage blends and the lab depth scrubber).
     Stop before Part 3 (fractals).
   - If not: don't try option 2 (temporal amortisation). Report the new numbers next to the old ones and
     what a +1.8 ms budget would allow, then STOP for Brian.

7. Report in CODEX-ORCHESTRATION.md and CODEX-WAVES.md: what was committed, the checks Brian ran and their
   results, new renders taken in, warnings left, wave numbers before/after, and what wasn't done or verified.
   Don't claim a command passed unless you or Brian ran it and saw it pass. Don't call anything better
   looking from metrics alone.
```

## Brian's part

1. Run the checks in iTerm, paste the result into the prompt.
2. Render Atlya at full length into `giggin` with a new set name.
3. When Codex stops at step 6, compare the before/after wave stills and say whether the lines still look right.
