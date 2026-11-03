# Taiga licence and upload follow-up report

2 November 2026. This update supersedes the earlier bundle identity and the earlier review document's CV-contact findings. No product changes, commits or pushes were made. MIT is present locally and in the zip; it has not been published to the existing remote main branch.

## Files changed in this follow-up

- `LICENSE`: standard MIT text, copyright 2026 Brian Dillon.
- `README.md`: code is MIT; music, mixes, cover artwork, photographs, written content and CV content are all rights reserved and excluded. Documents upload-only CV sanitization.
- `scripts/make-upload-bundle.sh`: includes LICENSE; replaces the archived CV contact block with placeholders; replaces the shared layout's personal LinkedIn links in the archive; excludes the CV PDF; validates archived contacts/PDF absence. Existing planning/agent/prompt exclusions and metadata stripping are retained.
- `PREP-INVENTORY.md`: updates the factual final-archive verification details only; no candidate tasks implemented or described.
- `PREP-REPORT.md`: this current audit and command report.

## Bundle

- Absolute path: `/Users/briandillon/Desktop/Code/rdelune/personalsite-upload.zip`
- Size: **6,465,460 bytes** (6.17 MiB).
- Files: **568**.
- SHA-256: `39546ccd46ac76c595ef163a013c7c42195730763d3c52f556e30e97e08d2bc4`.
- The refresh command `bash scripts/make-upload-bundle.sh /tmp/personalsite-ready-upload.zip` ran successfully; the resulting archive was copied to the final path above after verification. It includes the latest playground/rhythmic-effects planning changes.
- Archive integrity and path checks passed. No .git, real .env files, node_modules, audio/video, CODEX-/claude-/prompt/agent docs, PREP files, skills, workflows, screenshot/review directories or CV PDF are included. `.env.example` is the only environment template retained.
- README, SPEC, ROADMAP, DECISIONS, LAUNCH and EXPERIENCE-REVIEW remain the previously requested product/operations documents, distinct from excluded agent planning prompts.

## Upload-only contact sanitization

The archived `src/content/cv.json` contact block is:

```json
{
  "email": "you@example.com",
  "linkedin": "https://example.com/linkedin",
  "github": "https://example.com/github",
  "consultancy": "https://example.com/consultancy"
}
```

There is no archived `contact.pdf` field. The existing optional PDF link therefore is not rendered. The schema already accepts its absence; no component or product code needed editing. Generated About HTML contains placeholder contacts; all 36 built HTML pages omit the removed PDF link and real personal LinkedIn URLs.

SHA-256 comparisons confirm the source CV JSON, source PDF, About page and shared layout remain unchanged. No live site was deployed. Other public biography/work/artist content and the portrait remain as requested; contact sanitization is not full identity anonymization.

## Fresh-unzip Linux execution

An archive-only copy was unpacked under `/var/folders/y0/k7fgkrjx3c10bpt0_tdy4lv00000gn/T/personalsite-ready-z8i_ff4l/personalsite`, initially with no node_modules, .git or .env.local. Linux aarch64 / Debian Bookworm; Node 24.22.2; pnpm 10.5.2; Python 3.11 with NumPy/SciPy; FFmpeg/ffprobe. Docker used `--network none`, with the previously prepared Linux dependency cache mounted at `/pnpm-store`.

| Command | Observed result |
|---|---|
| `pnpm install --offline --frozen-lockfile --store-dir /pnpm-store` | PASS; 629 packages from cache; no copied host node_modules |
| `pnpm test` | PASS; 146 tests, zero failures/skips |
| `pnpm check` | PASS; zero errors/warnings, 10 hints |
| `pnpm build` | PASS; 36 HTML pages; content/site/PWA checks passed; 2,473,611-byte PWA cache |

All four commands were run and their outputs inspected. The README’s exact `pnpm dev` command also served the home page with HTTP 200 inside the network-disabled container. An initial verification attempt with an extra duplicate `--host` flag did not answer on IPv4; repeating the documented command passed without source changes. Fresh logs are in the parent of the unpacked directory above. The current Gitleaks scan returned zero findings (`/tmp/personalsite-ready-gitleaks.log`); pristine archive text also had zero requested contact/path matches. The detailed post-install grep results below are from the previous verification, not a repeated dependency scan. Install succeeded without registry access because the cache and tools had been prepared in advance. An empty offline Taiga sandbox still needs those prerequisites; this does not establish what is installed there. Device/audio/GPU acceptance and Linux amd64 were not claimed.

## Requested grep results

Pattern: rdelune.dev email addresses, `linkedin.com/in/`, or the personal Mac home path.

- Pristine unzipped code before dependency installation: **0 hits**.
- Generated source/site output excluding dependencies: **0 hits**.
- Entire tree after install/build: **4 hits**, all third-party author LinkedIn links in node_modules README files, listed below. No rdelune.dev emails or personal Mac paths were found. node_modules is not uploaded.

```text
node_modules/.pnpm/picomatch@4.0.7/node_modules/picomatch/README.md:738
node_modules/.pnpm/strip-comments@2.0.1/node_modules/strip-comments/README.md:228
node_modules/.pnpm/picomatch@2.3.2/node_modules/picomatch/README.md:711
node_modules/.pnpm/normalize-path@3.0.0/node_modules/normalize-path/README.md:116
```

Each links to the dependency author's public LinkedIn profile, not the site owner's. Gitleaks default-rules scan of the clean unpacked code completed with **0 findings**.

## Public screenshot skim

The actual public remote remains at `ebe62bd0308b565e5192c2e4c5b633040123543f`. Its current tree contains **92 artifact/review files**, including **71 screenshot images**, and **25 CODEX/Claude markdown documents**. Enumeration across all available remote history yielded the same 71 unique screenshot blobs. The larger local collection (1,088 artifact/review files, including 911 JPEG/PNG images) is not the current public remote.

All 71 public screenshot images were skimmed using full-image and header thumbnails. The two debug-overlay captures and four browser-window captures were also inspected at full resolution. No visible credentials, private message notifications or unrelated browser-tab titles were spotted. This was a visual skim, not exhaustive OCR or pixel-by-pixel clearance.

**Privacy cleanup candidates:** `review/2026-10-30/01-mixes.png`, `02-work.png`, `03-about.png` and `04-home.png` show Chrome profile UI, extension icons and a debugging banner; some include desktop/dock edges. These expose incidental desktop/browser context. Crop or replace them before future publication if that context is unwanted. No screenshot or public history was altered in this follow-up. All screenshots remain excluded from the upload zip.

## Archive check output

```text
Archive checks PASS: 568 files; no git, private env, dependencies, agent/prompt docs, workflows or audio.
CV checks PASS: placeholder contacts; PDF and download field omitted; source files unchanged.
Bundle: /Users/briandillon/Desktop/Code/rdelune/personalsite-upload.zip (6,465,460 bytes)
20 largest files (uncompressed bytes):
   1352580 personalsite/public/artwork/back-to-sleep.jpg [OVER 1 MiB]
   1191080 personalsite/public/poster/horizon.svg [OVER 1 MiB]
   1111333 personalsite/public/artwork/banana-bread.jpg [OVER 1 MiB]
    266493 personalsite/public/data/roam-mix-2026.f843b1b3.score.json
    248678 personalsite/public/artwork/anna-doni.jpg
    244017 personalsite/pnpm-lock.yaml
    227325 personalsite/public/data/roam-mix-2026.score.json
    137429 personalsite/public/artwork/mixes/year-24.jpg
    135382 personalsite/public/artwork/optimized/telodyne-celcia.webp
    133818 personalsite/public/artwork/mixes/year-23.png
    126656 personalsite/public/artwork/optimized/datum-fellow.webp
    107561 personalsite/src/fixtures/playable-tracks.json
     90989 personalsite/public/artwork/mixes/dream-gathering-african-vibes.jpg
     82832 personalsite/public/artwork/optimized/dream-returner.webp
     79035 personalsite/src/content/showcase.json
     73380 personalsite/public/social/default.png
     70942 personalsite/public/artwork/optimized/unda-wu-wu.webp
     67816 personalsite/public/data/tracks/188666116.score.json
     65238 personalsite/SPEC.md
     64086 personalsite/public/artwork/optimized/plants-savages.webp
```

## Remaining user-owned steps

The code licence is local/in the archive and remains uncommitted and unpushed, as previously instructed. No candidate feature or actual submission wording was authored. Account access, time tracking, programme eligibility/privacy clarification and submission wording remain for the user. The portrait and public biography/CV history remain approved assets; this bundle is not fully anonymized. The older PREP-CLAUDE-REVIEW.docx is historical; use this report for the current archive identity and results.
