# Tests pipeline.
import contextlib
from datetime import datetime, timedelta, timezone
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image
from PIL.TiffImagePlugin import IFDRational
import pipeline as p


class PipelineTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.private = self.root / 'private'
        self.public = self.root / 'public'
        self.patches = [patch.object(p, 'PRIVATE', self.private), patch.object(p, 'PUBLIC', self.public)]
        for item in self.patches:
            item.start()
        p.write(self.private / 'config.json', {'exclusions': [{'lat': 51.5, 'lon': -0.1, 'radiusKm': 3}]})
        self.now = datetime(2026, 11, 1, tzinfo=timezone.utc)
        self.folder = self.root / 'originals'
        self.folder.mkdir()

    def tearDown(self):
        for item in self.patches:
            item.stop()
        self.temp.cleanup()

    def photo(self, filename='test.jpg'):
        image = Image.new('RGB', (2400, 1200), '#22aa55')
        exif = Image.Exif()
        exif[34853] = {1: 'N', 2: (IFDRational(13), IFDRational(45), IFDRational(0)),
                       3: 'E', 4: (IFDRational(100), IFDRational(30), IFDRational(0))}
        exif[34665] = {36867: '2026:10:01 12:30:00', 36881: '+07:00', 37510: b'private comment'}
        image.save(self.folder / filename, exif=exif)

    def load(self, name):
        return p.read(self.private / f'{name}.json')

    def test_import_strips_metadata_and_resizes_without_touching_original(self):
        self.photo()
        original = (self.folder / 'test.jpg').read_bytes()
        p.import_photos(self.folder)
        photo = self.load('photos')[0]
        self.assertEqual(photo['takenAt'], '2026-10-01T05:30:00+00:00')
        self.assertEqual((photo['width'], photo['height']), (1920, 960))
        self.assertLess(p.distance(photo['location'], {'lat': 13.75, 'lon': 100.5}), 10)
        with Image.open(self.private / 'web' / f"{photo['id']}.webp") as image:
            self.assertEqual(dict(image.getexif()), {})
            self.assertNotIn('xmp', image.info)
            self.assertNotIn('icc_profile', image.info)
        self.assertEqual((self.folder / 'test.jpg').read_bytes(), original)
        p.publish(self.now)
        self.assertEqual(len(list(self.public.glob('*.webp'))), 1)
        self.assertNotIn('private comment', (self.public / 'index.json').read_text())

    def test_exclusions_and_invalid_coordinates(self):
        policy = p.policy()
        for place in [{'lat': 51.5, 'lon': -0.1}, {'lat': 51.55, 'lon': -0.1}, None, {'lat': float('nan'), 'lon': 0}]:
            self.assertIsNone(p.coarse(place, policy))
        for place in [{'lat': 89.99, 'lon': 179.99}, {'lat': -90, 'lon': -180}, {'lat': 0, 'lon': 180}]:
            self.assertTrue(p.coordinate(p.coarse(place, policy)))

    def test_delay_boundary_and_missing_date(self):
        taken = self.now - timedelta(days=14)
        self.assertTrue(p.eligible({'takenAt': taken.isoformat()}, self.now))
        self.assertFalse(p.eligible({'takenAt': (taken + timedelta(seconds=1)).isoformat()}, self.now))
        for date in [None, 'broken', '2026-10-01', '2027-01-01T00:00:00Z']:
            self.assertFalse(p.eligible({'takenAt': date}, self.now))

    def test_missing_date_held_and_removal_cleans_public_output(self):
        Image.new('RGB', (100, 50)).save(self.folder / 'undated.png')
        p.import_photos(self.folder)
        p.publish(self.now)
        self.assertEqual(json.loads((self.public / 'index.json').read_text()), [])
        self.photo()
        p.import_photos(self.folder)
        p.publish(self.now)
        self.assertEqual(len(list(self.public.glob('*.webp'))), 1)
        (self.folder / 'test.jpg').unlink()
        p.import_photos(self.folder)
        p.publish(self.now)
        self.assertEqual(len(list(self.public.glob('*.webp'))), 0)

    def test_suggestions_require_approval_and_survive_rerun(self):
        self.photo()
        p.import_photos(self.folder)
        p.write(self.private / 'tracks.json', [{'id': 123, 'title': 'A track', 'writtenAt': '2026-10-02T00:00:00Z'}])
        p.suggest(self.now)
        suggestions = self.load('suggestions')
        self.assertEqual(suggestions[0]['status'], 'pending')
        p.publish(self.now)
        self.assertEqual(json.loads((self.public / 'track-locations.json').read_text()), [])
        suggestions[0]['status'] = 'approved'
        p.write(self.private / 'suggestions.json', suggestions)
        p.suggest(self.now)
        self.assertEqual(self.load('suggestions')[0]['status'], 'approved')
        p.publish(self.now)
        self.assertEqual(json.loads((self.public / 'track-locations.json').read_text())[0]['trackId'], '123')
        p.import_photos(self.folder)
        self.assertEqual(self.load('suggestions'), [])

    def test_recent_and_excluded_photos_do_not_suggest(self):
        self.photo()
        p.write(self.private / 'overrides.json', {'test.jpg': {'takenAt': '2026-10-31T00:00:00Z'}})
        p.import_photos(self.folder)
        p.write(self.private / 'tracks.json', [{'id': 1, 'writtenAt': '2026-10-31T00:00:00Z'}])
        p.suggest(self.now)
        self.assertEqual(self.load('suggestions'), [])
        p.write(self.private / 'overrides.json', {'test.jpg': {'location': {'lat': 51.5, 'lon': -0.1}}})
        p.import_photos(self.folder)
        self.assertIsNone(self.load('photos')[0]['location'])

    def test_changed_policy_requires_reimport(self):
        self.photo()
        p.import_photos(self.folder)
        p.write(self.private / 'config.json', {'exclusions': []})
        with self.assertRaisesRegex(ValueError, 'Re-import'):
            p.publish(self.now)


if __name__ == '__main__':
    with contextlib.redirect_stdout(io.StringIO()):
        unittest.main()
