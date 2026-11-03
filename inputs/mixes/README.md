# Local mix masters

The remaining masters are deferred until Brian adds them. Mixes stay entirely in personalsite; Roam Studio does not process them.

Copy `sources.example.json` to `sources.json` if it does not already exist. Replace the relevant `null` values with absolute file paths. The real map is ignored by Git; do not commit private paths or audio.

```sh
pnpm mix:ingest -- autnote-6 /absolute/path/to/master.wav --dry-run
pnpm mix:ingest -- autnote-6 /absolute/path/to/master.wav
pnpm mix:ingest-all -- /absolute/path/to/master-folder
pnpm mix:evaluate-cues
```

Batch import reads the explicit map and rejects paths outside the supplied folder. Empty mappings are skipped. Unchanged sources with complete cached outputs are skipped. Processing requires ffmpeg/ffprobe and Python 3 with NumPy and SciPy. Set `MIX_PYTHON` if Python is not `/usr/local/bin/python3.11`.

Lossy AAC and MP3 ≥256 kbps CBR remain unchanged. Lossless sources use Apple AAC 256 kbps when available, otherwise LAME 320 kbps. Encoded overs cause a fixed trim retry; nothing is normalized. Streams and full-resolution analysis staging live in the OS temporary directory, outside this checkout. `.mix-ingest/` records their verified paths. If that cache is cleared, run ingest again before publishing.

Generated tracklist proposals start with `~` and include a salience score. They do not become player or lock-screen chapters. Listen and correct each time, then remove `~` in `tracklist.txt`, or use **Confirm track** in the dev `/cues` editor. Name TODO entries in the source file before confirming them. Authored times are retained. After manual text edits, run `node scripts/prepare-fixture.mjs` and reload the page.

Publication is a separate explicit action after review:

```sh
pnpm mix:publish -- autnote-6 /absolute/path/to/master.wav
```

That command verifies the master, delivered stream, and analysis hashes before uploading to R2. Ingest itself never uploads. New imports stay unavailable in production until publication succeeds and the site is rebuilt.

The three-mix evaluation report records pending masters until their paths are supplied. Synthetic checks establish behavior, not real DJ-mix accuracy.
