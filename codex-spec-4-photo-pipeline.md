# Photo pipeline

Implemented locally. Timeline and globe are deferred. No personal photos or writing dates are bundled.

## Setup

Requires Python 3.10+ and Pillow 12.x for import and tests. Install into a virtualenv:

```sh
python3 -m venv .photo-pipeline/venv
.photo-pipeline/venv/bin/python -m pip install -r scripts/photo-pipeline/requirements.txt
export PHOTO_PYTHON="$PWD/.photo-pipeline/venv/bin/python"
```

The runner uses `python3` or the available Codex Python runtime when `PHOTO_PYTHON` is unset. Publication itself uses only Python's standard library.

Create `.photo-pipeline/config.json` privately, replacing the sample coordinates with your actual exclusion areas before importing:

```json
{
  "exclusions": [{ "lat": 0, "lon": 0, "radiusKm": 10 }],
  "matchWindowDays": 7
}
```

An explicit empty exclusions array is allowed. Exclusion matching uses original coordinates before rounding, with a further 10 km buffer. Changing the config requires re-importing the collection before a build can publish it.

## Import and delay

```sh
pnpm photos:import /absolute/path/to/favourite-photos
pnpm dev
```

Open [the local review page](http://127.0.0.1:4357/photo-review).

JPEG, PNG, TIFF and WebP are supported, recursively. Convert HEIC/RAW to JPEG first, preserving capture metadata if needed. Originals stay untouched. Fresh WebP pixel buffers remove EXIF, GPS, XMP, ICC and source filenames; images fit within 1920 × 1920. IDs derive from a content hash. Only approximately 10 km coordinates enter the local manifest. Excluded or absent GPS becomes `null`.

EXIF DateTimeOriginal plus OffsetTimeOriginal supplies the capture instant. Without a camera timezone, eligibility is conservatively delayed from the end of the following UTC day. Missing dates stay held indefinitely. Incorrect or absent metadata can be corrected in private `.photo-pipeline/overrides.json`, keyed by path relative to the imported folder:

```json
{
  "trip/photo.jpg": {
    "takenAt": "2026-09-01T12:00:00+07:00",
    "location": { "lat": 13.75, "lon": 100.5 }
  },
  "private-photo.jpg": { "location": null }
}
```

Overrides pass through the same exclusion and rounding rules. Re-import after changes. Each import replaces the selected collection and clears track suggestions/approvals; use one curated folder containing the whole collection. The review page serves sanitized copies of pending photos through dev-only endpoints.

`pnpm photos:publish` replaces `public/photos/` with eligible copies, `index.json`, and approved `track-locations.json`. Both production and preview builds run this step automatically. Photos become eligible at capture time + 14 × 24 hours; unpublished files never enter public output. A static site needs a new build/deployment after the delay elapses. Importing alone never deploys anything. Existing deployed copies require another deployment to reflect removals or changed exclusions.

## Track locations

Create `.photo-pipeline/tracks.json` using catalogue track IDs and the actual writing dates. Release dates and file modification times are not treated as writing dates.

```json
[
  { "id": "188598993", "title": "Ehten", "writtenAt": "2026-09-02T14:00:00+07:00" }
]
```

```sh
pnpm photos:suggest
```

The nearest eligible, geolocated photo within `matchWindowDays` suggests an approximate writing place. This is a date-based guess, so review the linked photo and approve or reject each track individually at `/photo-review`. Unchanged suggestions retain decisions on repeat matching. Pending, rejected, excluded and no-longer-eligible matches never enter public track data. Public track data contains only the track ID and rounded location.

## Verification and privacy boundaries

```sh
pnpm test:photos
pnpm check
pnpm build
```

`.photo-pipeline/` and generated `public/photos/` are ignored by Git. The review route, scripts and endpoints are registered only during `astro dev`, never a build or preview build. Do not expose the development server to an untrusted network. Images can still reveal recognizable people or landmarks visually; review their content before publication.
