# Codex prompt: photo pipeline and track ↔ place suggestions (no public page or globe yet)

_Written by Claude, 2026-11-01, for Brian. Run after the live-feed prompt, which brings in `trackDate` and `place`._

## Why

Brian wants a photo bank with a timeline of his favourite travel photos, shown on a globe later. Tracks carry a date he sets, defaulting to the Ableton project's creation date, so photos taken around then can suggest where a track was written. This step builds only the data and a dev-only review page. The public page and globe come later and need their own decision entries (D-010 nav rules).

## Privacy rules (non-negotiable)

- Published images carry **no** EXIF or GPS data. Only a rounded place goes into the manifest.
- Coordinates are rounded to `precisionKm` (default 10 km). A photo can be set coarser, never finer.
- `excludeZones` (lat, lon, radius km) in a gitignored config: a photo inside one loses its place entirely. Use these for home and family addresses.
- **Embargo:** a photo isn't published until `embargoDays` (default 14) after it was taken, and never while it's the newest photo from its place. The site must never show where Brian is now.

## Prompt

```
Read SPEC.md, DECISIONS.md, scripts/generate-social.mjs (sharp via Astro's dependency),
scripts/publish-mix.mjs (wrangler R2 pattern) and src/lab/integration.mjs first. Record decisions as the next
D-0xx entries (including any new dependency: exifr is expected; justify anything else).

1. `pnpm photos:ingest -- <folder> [--dry-run]` (scripts/photos-ingest.mjs):
   - Accept JPEG/HEIC/PNG/WebP. id = short content hash. Idempotent: re-runs add or update, never duplicate.
   - Read DateTimeOriginal plus OffsetTimeOriginal. When the offset is missing, infer the timezone from GPS
     using an offline cities dataset (e.g. GeoNames cities15000, vendored, no network geocoding). Also read
     GPS and orientation.
   - Apply the privacy rules above. Config: scripts/photos.config.json (gitignored), with a committed
     photos.config.example.json.
   - Place label: the nearest sizeable city within 30 km → "Chiang Mai, Thailand", plus the country code.
   - Outputs: AVIF and WebP at 480/1080/2048 px long edge (no upscaling), auto-rotated, all metadata stripped,
     plus a dominant colour and a ≤1 KB blur placeholder.
   - Upload with an explicit `pnpm photos:publish` (wrangler, photos/<id>/<size>.<ext>, immutable cache),
     following the publish-mix pattern. Never commit originals.
2. Optional sidecar photos.yaml in the source folder: caption, tags, hidden, rank, place override,
   publishAfter override.
3. Manifest src/content/photos.json: { schemaVersion: 1, photos: [{ id, takenAt, tz, place |
   null, publishAfter, width, height, sizes, color, placeholder, caption?, tags?, rank? }] }. Embargoed photos
   are included with a future publishAfter, and the build filters them, so a later build publishes them
   without re-ingesting.
4. `pnpm places:suggest [--window-days 3]`: for each feed track without a place, cluster the places of
   non-embargoed photos within ±window of trackDate (timezone-aware; same label or within 50 km). Confidence:
   high when trackDateSource is 'manual' and ≥3 photos agree; medium when 1–2 photos agree; low when
   trackDateSource is 'project_created'. Write data/track-places.suggested.json with evidence photo ids.
   `pnpm places:approve -- <trackId>|--all-high` copies a suggestion into data/track-places.json (committed).
   Place resolution order on the site: feed place (set in Roam Studio) > track-places.json > none.
5. Dev-only /lab/photos (injected by src/lab/integration.mjs only under astro dev; excluded from production
   and the PWA as /lab already is). It shows a chronological grid grouped by place, marks embargoed and
   hidden photos, lists track place suggestions with their evidence and the approve command, and shows
   counts.
6. Tests with synthetic EXIF fixtures: rounding, exclude zones, embargo maths including the newest-from-place
   rule, idempotency, stripped outputs contain no GPS (read back with exifr), sidecar precedence, timezone
   inference, suggestion clustering and confidence, approval precedence. `node scripts/test.mjs`,
   `pnpm check` and `pnpm build` must pass, and no photo data appears in production output except the
   filtered manifest.
```
