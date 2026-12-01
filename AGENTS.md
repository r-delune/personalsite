# Agent rules

Current status and order: see `claude-prompt-codex-NEXT.md`.

## Active stage code

- `src/components/stage/runtime.ts` owns one persistent stage session.
- `scene.ts` constructs the renderer, shared uniforms, body, dust and postprocessing.
- `frame-render.ts` commits and renders contributions. `frame-visuals.ts` samples visual motion.
- `particle-runtime.ts`, `particles/*` and `worlds.ts` own GPU momentum and track worlds.
- `improv*.ts` builds explicit full-screen stories for ordinary songs.
- `reveal-*.ts`, `physarum.ts`, `snow-story.ts` and `far-globe.ts` add late reveals and Snow choreography.
- `techniques.ts` owns the catalogue and its executable drivers. Existing effects must stay selectable.
- `src/lib/player.ts` owns native audio intent and time. The stage must not change playback rate.
- `/lab/storyboard?album=vu` is the Vũ review surface. `/lab/storyboard?improv=1` previews ordinary songs.

## Hard rules

- Never write `.local-tracks/authoring/listening-notes-vu.json`, `.local-tracks/authoring/worlds-vu.json` or `inputs/catalogue-edits.json`. `inputs/catalogue-edits.json` and `src/fixtures/playable-tracks.json` already have Brian's own uncommitted changes: keep them out of every commit.
- Commit only your own files, by name: `git add <new files>` then `git commit -- <paths>`. Never `git add -A` or `git commit -a`.
- No push, no deploy.
- **Never delete or retire a visual technique** unless Brian names that exact technique and says remove it.
- Commit at the end of each part, so a stop midway loses at most one part.
- Site copy: no semicolons, no em dashes.

## Verification

Run `npm test`, `npm run check`, `npm run build` and `node scripts/check-locator-privacy.mjs` at each implementation checkpoint. Report failures and verification limits accurately.

Run `npm run test:local` only on Brian's Mac when private audio/channel verification is required. It needs the local studio data and native audio tools. Do not copy private files into portable fixtures.

Keep every stage TypeScript source below 40 KB and private storyboards below 8 KiB. Preserve reduced motion, native-time seeking, single-main-globe continuity, lower-left controls and title formation once per track.

Use atmospheric, soft, organic visuals. No large-area luminance change faster than 3 Hz and no full-frame flashes. Existing effects remain in code when they are not scheduled.

Keep commits authored as Brian Diolún <bdillon@live.ie>. Record implementation decisions with the next unused D-number and keep the checkpoint report current.

## Brian's ideas

Read `VISUAL-IDEAS.md` before proposing, removing or reworking a visual technique. Add every new idea Brian offers there with its date and status.
