"""Synthetic audio checks do not claim accuracy on the three real references."""
import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path
import numpy as np
from scipy.io import wavfile
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts/mixes'))
from detect_cues import detect_cues
spec=importlib.util.spec_from_file_location('analyse_mix',Path(__file__).resolve().parents[1]/'scripts/analyze-mix.py')
analyser=importlib.util.module_from_spec(spec);spec.loader.exec_module(analyser)
class DetectorTest(unittest.TestCase):
    def test_audio_crossfade_centres_known_and_unknown(self):
        rate=16000;duration=540;t=np.arange(rate*duration,dtype=np.float64)/rate
        first=np.clip((t-170)/20,0,1);second=np.clip((t-350)/20,0,1)
        audio=(1-first)*np.sin(2*np.pi*110*t)+first*(1-second)*np.sin(2*np.pi*900*t)+second*np.sin(2*np.pi*4200*t)
        with tempfile.TemporaryDirectory() as folder:
            folder=Path(folder);source=folder/'crossfades.wav';wavfile.write(source,rate,(audio*.3).astype(np.float32))
            result=analyser.analyse(source,'synthetic',folder,3)
            self.assertEqual(len(result['suggestions']),2)
            for cue,truth in zip(result['suggestions'],[180,360]):self.assertLessEqual(abs(cue['at']-truth),10)
            matrix=np.load(folder/(result['base']+'.features.npz'))['features']
            unknown=detect_cues(matrix,duration)
            self.assertEqual(len(unknown),2)
            for cue,truth in zip(unknown,[180,360]):self.assertLessEqual(abs(cue['at']-truth),10)
    def test_count_spacing_confidence_and_silence(self):
        features=np.ones((600*4,16))
        self.assertEqual(detect_cues(features,600),[])
        known=detect_cues(features,600,5)
        self.assertEqual(len(known),4)
        points=[0]+[c['at'] for c in known]+[600]
        self.assertTrue(all(b-a>=90 for a,b in zip(points,points[1:])))
        self.assertTrue(all(0<=c['confidence']<=1 for c in known))
        with self.assertRaises(ValueError):detect_cues(features,200,3)
        with self.assertRaises(ValueError):detect_cues(features,600,0)
if __name__=='__main__':unittest.main()
