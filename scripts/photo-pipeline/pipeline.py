# Provides pipeline tooling.
"""Local photo preparation. Requires Pillow >= 12 (pip install -r requirements.txt)."""
import argparse
from datetime import datetime, timedelta, timezone
import hashlib
import json
import math
from pathlib import Path
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[2]
PRIVATE = ROOT / '.photo-pipeline'
PUBLIC = ROOT / 'public' / 'photos'
UTC = timezone.utc


def read(path, fallback=None):
    return json.loads(path.read_text()) if path.exists() else fallback


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(value, indent=2) + '\n')
    temporary.replace(path)


def instant(value):
    if not isinstance(value, str):
        raise ValueError('Capture date is missing')
    date = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if date.tzinfo is None:
        raise ValueError('Dates must include a timezone offset')
    return date.astimezone(UTC)


def distance(a, b):
    lat1, lat2 = map(math.radians, [a['lat'], b['lat']])
    dlat = lat2 - lat1
    dlon = math.radians(b['lon'] - a['lon'])
    h = math.sin(dlat / 2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin(dlon / 2)**2
    return 6371 * 2 * math.asin(min(1, math.sqrt(h)))


def coordinate(value):
    return (isinstance(value, dict) and all(isinstance(value.get(k), (float, int)) and
            not isinstance(value[k], bool) and math.isfinite(value[k]) for k in ['lat', 'lon'])
            and -90 <= value['lat'] <= 90 and -180 <= value['lon'] <= 180)


def policy():
    config = read(PRIVATE / 'config.json')
    if not config or not isinstance(config.get('exclusions'), list):
        raise ValueError('Create .photo-pipeline/config.json with an explicit exclusions array (see docs).')
    for area in config['exclusions']:
        if not coordinate(area) or not isinstance(area.get('radiusKm'), (float, int)) or not math.isfinite(area['radiusKm']) or area['radiusKm'] <= 0:
            raise ValueError('Each exclusion needs lat, lon and a positive radiusKm')
    return config


def coarse(place, config):
    if not coordinate(place):
        return None
    # Suppress before rounding, with a buffer so the rounded cell cannot expose an exclusion.
    if any(distance(place, area) <= area['radiusKm'] + 10 for area in config['exclusions']):
        return None
    lat = max(-90, min(90, round(place['lat'] / 0.09) * 0.09))
    step = min(360, 10 / (111.195 * max(0.00001, math.cos(math.radians(lat)))))
    lon = ((round(place['lon'] / step) * step + 180) % 360) - 180
    return {'lat': round(lat, 3), 'lon': round(lon, 3), 'precisionKm': 10}


def eligible(photo, now):
    try:
        taken = instant(photo['takenAt'])
        return now >= taken + timedelta(days=14)
    except (KeyError, ValueError, TypeError):
        return False


def import_photos(folder):
    from PIL import Image, ImageOps
    config = policy()
    # Re-import refreshes the entire selected collection, so removed photos cannot linger.
    photos = {}
    overrides = read(PRIVATE / 'overrides.json', {})
    for source in sorted(folder.rglob('*')):
        if not source.is_file() or source.suffix.lower() not in {'.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'}:
            continue
        identity = hashlib.sha256(source.read_bytes()).hexdigest()[:24]
        with Image.open(source) as image:
            exif = image.getexif()
            details = exif.get_ifd(34665) if 34665 in exif else {}
            gps = exif.get_ifd(34853) if 34853 in exif else {}
            taken = None
            raw_date = details.get(36867)
            if raw_date:
                try:
                    date = datetime.strptime(str(raw_date), '%Y:%m:%d %H:%M:%S')
                    offset = details.get(36881)
                    # Unknown camera timezone: use end of following UTC day, conservatively.
                    taken = instant(date.isoformat() + offset).isoformat() if offset else (date.replace(hour=0, minute=0, second=0, tzinfo=UTC) + timedelta(days=2)).isoformat()
                except ValueError:
                    pass
            place = None
            try:
                def degrees(parts):
                    return float(parts[0]) + float(parts[1])/60 + float(parts[2])/3600
                place = {'lat': degrees(gps[2]) * (-1 if gps[1] == 'S' else 1),
                         'lon': degrees(gps[4]) * (-1 if gps[3] == 'W' else 1)}
            except (KeyError, ValueError, TypeError, ZeroDivisionError):
                pass
            override = overrides.get(source.relative_to(folder).as_posix(), {})
            if 'takenAt' in override:
                taken = instant(override['takenAt']).isoformat()
            if 'location' in override:
                place = override['location']
            image = ImageOps.exif_transpose(image).convert('RGB')
            image.thumbnail((1920, 1920))
            # Fresh pixel buffer carries no EXIF, XMP, ICC or source filename metadata.
            clean = Image.frombytes('RGB', image.size, image.tobytes())
            target = PRIVATE / 'web' / f'{identity}.webp'
            target.parent.mkdir(parents=True, exist_ok=True)
            clean.save(target, 'WEBP', quality=82, method=6)
            photos[identity] = {'id': identity, 'takenAt': taken, 'location': coarse(place, config),
                                'width': clean.width, 'height': clean.height}
    write(PRIVATE / 'photos.json', list(photos.values()))
    write(PRIVATE / 'policy-hash.json', hashlib.sha256(json.dumps(config, sort_keys=True).encode()).hexdigest())
    # Old approvals become invalid after a collection or privacy policy refresh.
    write(PRIVATE / 'suggestions.json', [])
    print(f'Prepared {len(photos)} photos privately. Run photos:publish to refresh public copies.')


def suggest(now):
    config = policy()
    window = config.get('matchWindowDays', 7)
    if not isinstance(window, (float, int)) or not 0 <= window <= 30:
        raise ValueError('matchWindowDays must be between 0 and 30')
    photos = [p for p in read(PRIVATE / 'photos.json', []) if p.get('location') and eligible(p, now)]
    previous = read(PRIVATE / 'suggestions.json', [])
    suggestions = []
    for track in read(PRIVATE / 'tracks.json', []):
        when = instant(track['writtenAt'])
        matches = sorted(photos, key=lambda p: (abs((instant(p['takenAt']) - when).total_seconds()), p['id']))
        if not matches or abs((instant(matches[0]['takenAt']) - when).total_seconds()) > window * 86400:
            continue
        photo = matches[0]
        item = {'trackId': str(track['id']), 'title': str(track.get('title', track['id'])),
                'writtenAt': track['writtenAt'], 'photoId': photo['id'], 'location': photo['location']}
        old = next((s for s in previous if all(s.get(k) == v for k, v in item.items())), {})
        item['status'] = old.get('status', 'pending')
        suggestions.append(item)
    write(PRIVATE / 'suggestions.json', suggestions)
    print(f'{len(suggestions)} suggestions; approval required in /photo-review.')


def publish(now):
    PRIVATE.mkdir(parents=True, exist_ok=True)
    if read(PRIVATE / 'photos.json', []):
        current = hashlib.sha256(json.dumps(policy(), sort_keys=True).encode()).hexdigest()
        if read(PRIVATE / 'policy-hash.json') != current:
            raise ValueError('Privacy policy changed. Re-import the collection before publishing.')
    photos = [p for p in read(PRIVATE / 'photos.json', []) if eligible(p, now)]
    # Stage the complete output first. Never copy originals or the private config.
    PUBLIC.parent.mkdir(parents=True, exist_ok=True)
    staging = Path(tempfile.mkdtemp(prefix='.photos-', dir=PRIVATE))
    try:
        for photo in photos:
            shutil.copyfile(PRIVATE / 'web' / f"{photo['id']}.webp", staging / f"{photo['id']}.webp")
        write(staging / 'index.json', [dict(p, src=f"/photos/{p['id']}.webp") for p in photos])
        approved = [s for s in read(PRIVATE / 'suggestions.json', []) if s.get('status') == 'approved'
                    and any(p['id'] == s['photoId'] and p['location'] == s['location'] for p in photos)]
        write(staging / 'track-locations.json', [{k: s[k] for k in ['trackId', 'location']} for s in approved])
        if PUBLIC.exists():
            shutil.rmtree(PUBLIC)
        staging.replace(PUBLIC)
    finally:
        if staging.exists():
            shutil.rmtree(staging)
    print(f'Published {len(photos)} eligible photos and {len(approved)} approved track locations.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['import', 'suggest', 'publish'])
    parser.add_argument('folder', nargs='?', type=Path)
    args = parser.parse_args()
    PRIVATE.mkdir(parents=True, exist_ok=True)
    if args.command == 'import':
        if not args.folder or not args.folder.is_dir():
            parser.error('import requires a photo folder')
        if args.folder.resolve().is_relative_to(ROOT / 'public'):
            parser.error('Originals must be outside public/')
        import_photos(args.folder.resolve())
    elif args.command == 'suggest':
        suggest(datetime.now(UTC))
    else:
        publish(datetime.now(UTC))


if __name__ == '__main__':
    main()
