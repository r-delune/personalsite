# Codex plan 20: GitHub READMEs, secrets check and repo visibility

_Written by Claude, 2026-11-19, for Brian. The Projects page now links to `fhir-preflight`, `personalsite` and nine archive repos, so employers will open them. This pass makes those repos read well, checks every repo for secrets, and recommends what should be public or private. Brian reviews everything before anything is pushed or made public._

## Findings so far

- 34 public repos on `r-delune`; many more are private.
- The Projects archive (`src/content/archive.json` in personalsite) links to: landed, handpanhelper, dreamio, Sirona, wagerr (fork), Billiard-Breath (+ Breath-Music, Breath-Trainer), juceEffectVST, THX-Player, RTSoundInstallation (+ WAVES).
- **`lrnr-monorepo` (private) has an admin email and password in its README.** Remove it; if that password is real anywhere, rotate it.
- Most private repos (Teanga, mission-control, GroovTube, unicov_filter_python, dmaior-locater…) have no README or description.

## Prompt

```
You are doing a README and hygiene pass over Brian Diolún's GitHub account (r-delune), using the
gh CLI with his existing login. Read docs/codex-plans/claude-prompt-codex-20-github-readmes.md first.

Ground rules
- Work in ~/tmp/readme-pass (outside every project folder). Shallow-clone what you need; full clone
  only for the history scan.
- Never push, never change repo settings or visibility, never rewrite history, never delete a repo.
  Commit on a local branch `readme-pass` in each repo you change. Brian reviews, then says what to push.
- Write only what the code and history show. No invented features, users, metrics or results. If you
  can't tell what something does, say so in the report and ask; don't guess in a README.
- Don't run old builds, install old dependencies or execute code from these repos. Read them.
- Plain, factual English. No marketing words, no emoji.

1. Secrets check, every repo (public and private, including archived and forks).
   Run gitleaks (or trufflehog) over full history. Report each finding: repo, file, commit, kind of
   secret, public or private, still in HEAD or history only. Then:
   - In HEAD of a repo you're changing anyway: remove it in the readme-pass branch.
   - lrnr-monorepo README: remove the admin credentials block in the readme-pass branch.
   - Anything in a PUBLIC repo's history: list it at the top of the report as "rotate now", with the
     service it belongs to. Do not rewrite history; Brian decides.

2. READMEs for the showcase repos: fhir-preflight, personalsite, landed, handpanhelper, dreamio,
   Sirona, wagerr, Billiard-Breath, Breath-Music, Breath-Trainer, juceEffectVST, THX-Player,
   RTSoundInstallation, WAVES. Shape (keep each short; an old experiment can be 10 lines):
   - Title and one sentence on what it is.
   - What it does (3–6 bullets or a short paragraph), from reading the code.
   - How it's built: language, frameworks, notable parts (e.g. Web Audio graph, JUCE processor,
     CoreBluetooth, data → MIDI mapping).
   - Running it: only steps you can confirm from the repo; otherwise "Not maintained; setup not
     verified."
   - Status line: era and state, e.g. "2018 experiment, no longer maintained."
   - A final line: "More of my work: https://me.rdelune.dev/projects"
   Specific cases:
   - fhir-preflight and personalsite are the two employers will read most. They get the fullest
     READMEs: purpose, architecture overview (a short diagram in Mermaid is fine), how to run, how
     it's tested, and for fhir-preflight the governance record (where requirements, risks, decisions,
     traceability and the build journal live). Keep the existing README content that is still
     accurate; restructure rather than discard. Keep "No compliance is claimed." Don't remove
     personalsite's existing operational docs; link to them.
   - wagerr is a fork of Wagerr Core. Don't replace the upstream README. Add a short "About this
     fork" section at the top: what Brian changed, from `git log` of his own commits against upstream.
   - Breath-Music and Breath-Trainer were inherited: say they were taken over and maintained, and
     what he changed if the history shows it. Billiard-Breath was built for GroovTube hardware.
   - RTSoundInstallation and WAVES are one sound-installation project in two parts: cross-link them.
   - Set the GitHub "About" description for each (as a proposed `gh repo edit --description` command
     in the report, not run).

3. Visibility review, every repo. A table: repo, public/private now, recommendation (keep public,
   make public, make private, archive), one-line reason. Things to weigh:
   - Sites with a person's name or a client's content (caimin-site, cormac-site, clairedillon,
     ciara-site, skeldale): private unless clearly meant to be public.
   - Job-application or assessment code (gambling_dotcom_submission): private.
   - Empty repos (0 bytes: Breathscore-swift, ciara-site, heroku-php-setup, logseq-obsidian,
     pep-app-privacy-english, unicov-filter): archive, or delete if Brian agrees.
   - Throwaway tests and templates (django-test, djangopy, nuxtjs, railway-test, netlify-test,
     test-nuxt, heroku-*): keep public but archived, or private; say which.
   - Anything holding University College Cork, CommPAL/Kare Nua, MyUSE or client code or data
     (miuse*, unicov_filter_python, dmaior-locater, locater-test): private, and flag it for Brian
     because it may not be his to publish at all.
   - Private repos that would be worth showing once cleaned (Roam Studio's album_manager, lrnr,
     Teanga, mission-control, GroovTube, hermes-daria…): say what it would take.
   Give the exact `gh repo edit … --visibility … --accept-visibility-change-consequences` and
   `gh repo archive` commands for Brian to run himself.

4. Archive entries for private repos. For private repos that are interesting and Brian's own
   (not employer/client code), draft entries for personalsite's src/content/archive.json in its
   format, with "private": true and no "repo" link:
   { "name", "year", "kind", "summary", "private": true }
   Write them into the report only. Do not edit personalsite.

5. GitHub profile. Draft a profile README for the r-delune/r-delune repo (create it locally only):
   one line on who he is, links to https://me.rdelune.dev and https://rdelune.dev, and the 4–6 repos
   to pin, in order, with why. Brian pins them himself.

6. Report: write ~/tmp/readme-pass/REPORT.md with sections in this order:
   Rotate now (if any) · Secrets found · README changes per repo (one paragraph each + the branch
   name) · Visibility table + commands · Proposed archive entries · Profile README · Questions for
   Brian. End with the exact commands to push each readme-pass branch once he approves.
   Don't claim a tool ran clean unless you ran it and read its output.
```

## After Codex

1. Read `REPORT.md`. Rotate anything in "Rotate now" first.
2. Skim each README diff (`git -C ~/tmp/readme-pass/<repo> diff main..readme-pass`), then push the ones you're happy with.
3. Run the visibility commands you agree with, and pin the repos on your profile.
4. Send me the archive entries you want, and I'll add them to Projects.
