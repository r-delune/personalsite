You are preparing the `personalsite` repo (Astro 7 + Preact + Three.js, Node 22, pnpm) so that a clean copy of it can be uploaded as a zip to an external coding-evaluation sandbox. In that sandbox, I'll do real work on the site with a different AI model over several sessions of 3–6 hours each. Your job is ONLY the preparation. Do not implement features, fix product bugs or work through the roadmap. That work is for the later sessions and needs to still be outstanding.

The sandbox is a fresh Linux box. The code is copied to `/workspace/<folder>` and has no `.git`. There is probably no network access, so nothing from R2, the live catalogue feed, Roam Studio, or my Mac's file paths will be available. Everything uploaded may end up in training data and can't be removed. Treat it as published.

## Constraints

- Don't commit, push, change remote visibility, rewrite history or delete files. Move anything you'd remove into `_to_delete/` and list it.
- Don't add or edit any agent-instruction files (AGENTS.md, CLAUDE.md, skills, prompt files). The upload must not contain any of them.
- Don't change product behaviour. Only change test/build/fixture plumbing when a clean Linux checkout can't run `install → test → build` without it. Keep those changes small and explain each one.
- Stop and ask me before doing anything you're not sure about.

## 1. Sharing-safety audit (report only; don't fix unless the fix is obvious and reversible)

Scan everything that would go into the upload. Run gitleaks or trufflehog if you can install them, then do targeted greps. Report each finding as file:line, what it is, and what you recommend. Look for:

- secrets, tokens and account IDs: `.env.local`, wrangler config, `.github/` workflows, the deploy hook, R2 bucket names and endpoints, analytics keys
- personal data: phone numbers, home address, personal emails other than an author credit, anything in `codex-public-cv.draft.json` and the CV page source beyond what's already on my public site, and other people's names or details
- the photo pipeline: confirm that no real photos, EXIF/GPS data or place exclusions live in tracked or uploadable paths (`.photo-pipeline/`, `public/photos/`, `inputs/`)
- absolute local paths: I count about 29 files mentioning `/Users/briandillon`. For each, say whether it's source code (needs an env var or fixture) or a doc or log (exclude it)
- screenshots and images: `artifacts/`, `review/`, `seminar.png`, `semkinar rescheduled.png`. Assume they're excluded unless something in the code needs them
- anything client-, lead- or CRM-related, or anything belonging to rdelune consultancy work

## 2. Clean upload bundle

Write `scripts/make-upload-bundle.sh`, which builds `../personalsite-upload.zip` from the current working tree (not `git archive`, because I want uncommitted work included). The bundle must:

- exclude: `.git`, `node_modules`, `.pnpm-store`, `dist`, `.astro`, `.wrangler`, `.env*` except `.env.example`, `.local-tracks`, `.photo-pipeline`, `_to_delete`, `artifacts/`, `review/`, `inputs/` (unless fixtures need part of it), all audio, `*.png` screenshots in the root, and every planning/agent doc: `CODEX-*.md`, `claude-*.md`, `codex-*.md`, `SPEC-CODEX.md`, `SPEC.claude.md`, `REVIEW*.md`, `VISUAL-PHASE-REPORT.md`, `codex-public-cv.draft.json`. Keep `README.md`, `SPEC.md`, `ROADMAP.md`, `DECISIONS.md`, `LAUNCH.md` and `docs/archive/EXPERIENCE-REVIEW.md` unless the audit finds problems in them.
- include a `.gitignore` that covers `node_modules/`, `dist/`, `.astro/`, coverage and caches (the sandbox records diffs with a 10 MB cap)
- after building, list the archive and fail if any path contains `.git/`, `.env` (other than `.env.example`), `node_modules/` or an audio extension
- print the total size and the 20 largest files. Flag anything over about 1 MB, especially in `public/data/storyboards/`

## 3. Prove a stranger can run it

Unzip the bundle into a temp directory outside the repo and, with no `.env.local` and no network-dependent env vars, run:

`pnpm install --frozen-lockfile && pnpm test && pnpm check && pnpm build`

using fixture mode (`SHOWCASE_SOURCE=fixture` or whatever the scripts actually use). Note anything that reached for the network, R2, Roam Studio, `LOCAL_*` paths or macOS-only tooling. Fix the plumbing only where it's needed, and repeat until a clean unzip passes. Record the exact commands and the pass/fail summary. Also check `pnpm dev` starts and serves the home page with fixture data.

If Playwright or browser tests need downloaded browsers, say so, and say which tests can run without them.

## 4. README for a reviewer

Add a short "Run from a clean copy" section to `README.md`: prerequisites (Node 22, pnpm version), the exact fixture-mode commands, what's deliberately absent (audio, photos, live feed, R2) and how the site behaves without them. Fix any setup or status text in the README that the steps above proved wrong. Don't add marketing copy.

## 5. Inventory of open work (facts only)

Write `PREP-INVENTORY.md`, which I'll keep and won't upload. For each item in `ROADMAP.md` and the open findings in `docs/archive/EXPERIENCE-REVIEW.md`, state:

- the status: done, partly done or not started, with the evidence (file or commit)
- the files it would touch
- whether it can be checked in a headless Linux sandbox with fixture data (yes / partially / needs my devices, audio or host)

Don't write task descriptions, effort estimates or suggestions about how to frame the work. I'll write those myself.

## Report back

At the end, give me:

1. audit findings, most serious first
2. every file you changed, created or moved, each with one line explaining why
3. the bundle path, its size, and the archive check output
4. the clean-unzip command results
5. anything you couldn't do, or that needs a decision from me

Keep the report short. Don't claim a command passed unless you ran it and saw it pass.
