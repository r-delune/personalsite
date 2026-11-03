import runpy
from pathlib import Path
import unittest
import numpy as np

boundaries = runpy.run_path(str(Path(__file__).parents[1] / "scripts/analyze-local-track.py"))["song_boundaries"]

class SongSections(unittest.TestCase):
    def test_flat_audio_has_no_invented_section_changes(self):
        self.assertEqual(boundaries(np.ones((720, 4)), 180), [])

    def test_short_songs_detect_changes_inside_mix_detector_minimum(self):
        frames = np.ones((720, 4)) * .2
        frames[240:480, 0:2] = .8
        frames[480:, 2:] = .9
        points = boundaries(frames, 180)
        self.assertTrue(any(abs(t - 60) <= 8 for t in points), points)
        self.assertTrue(any(abs(t - 120) <= 8 for t in points), points)
        self.assertTrue(all(8 < t < 172 for t in points))
        self.assertLessEqual(len(points), 10)

if __name__ == "__main__":
    unittest.main()
