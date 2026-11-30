# Analyzes local track.
"""Reuse the audio score, with song-scale section detection for local demos."""
import argparse
import json
from pathlib import Path
import runpy
import sys
import numpy as np
from scipy.signal import find_peaks

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE / "mixes"))
from detect_cues import novelty

def song_boundaries(features, duration):
    curve = novelty(features)
    gap = max(12, min(45, duration / 8))
    peaks, _ = find_peaks(curve, distance=max(1, int(gap)))
    threshold = max(float(np.percentile(curve, 75)), float(np.median(curve)) + float(np.median(np.abs(curve - np.median(curve)))), 1e-6)
    candidates = [int(t) for t in peaks if 8 < t < duration - 8 and curve[t] >= threshold]
    selected = sorted(sorted(candidates, key=lambda t: (-curve[t], t))[:10])
    return selected

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    analyse = runpy.run_path(str(HERE / "analyze-mix.py"))["analyse"]
    result = analyse(args.source, "local", args.output)
    score_path = args.output / f"{result['base']}.score.json"
    score = json.loads(score_path.read_text())
    with np.load(args.output / f"{result['base']}.features.npz") as features:
        score["boundaries"] = song_boundaries(features["features"], result["duration"])
    score["generator"] = "local-song-score-1"
    score_path.write_text(json.dumps(score, separators=(",", ":")) + "\n")
    print(json.dumps(result))
