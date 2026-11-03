# Historical showcase fixture

Captured 30 October 2026 from https://audio.rdelune.dev/showcase.json.
Three active albums with explicitly published MP3 tracks: Anna Doni, Back to Sleep, Banana Bread.
The fixture preserves upstream snake_case fields, track IDs, publication flags and URLs. No normalized production-site output was used. Tracks are filtered at the catalogue adapter; album ordering follows the capture. Artwork was copied from each album artwork_url to public/artwork for stable preview loading.

This is a local M1 selection, not the full catalogue or a live integration. Credits/descriptions from the raw feed are not displayed without editorial review. Host playback and CORS checks are recorded separately in the handoff.

The website now reads `src/content/showcase.json`, a publication-only snapshot
of the full feed, refreshed with `pnpm catalogue:sync`. This three-album sample
is retained as historical reference and is no longer imported by the site.
The sync downloads optimized covers and verifies every published MP3 before
replacing the snapshot. Inactive albums and unpublished tracks are excluded.

Display-name correction (2026-10-30): at the owner’s request, the existing “Brian Diolún” artist credit is corrected to “Brían Diolún”. Track identities, publication flags and media URLs remain from the upstream capture.
