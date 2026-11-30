# Detects cues.
"""Offline long-mix transitions. No cue is a confirmed chapter.

Multiscale spectral/level novelty locates the centre of blends. Known track
counts use an exact-count DP with 90s minimum segments and a weak duration prior.
Confidence is relative salience, not a calibrated probability.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks

VERSION = "mix-cues-1"

def novelty(features, rate_hz=4):
    values = np.asarray(features, dtype=float)
    if values.ndim != 2 or not len(values) or not np.isfinite(values).all():
        raise ValueError("Expected finite feature frames")
    # One-second control grid; timbre columns are supplied alongside bands.
    rate = int(rate_hz)
    seconds = np.array([values[i:i+rate].mean(axis=0) for i in range(0, len(values), rate)])
    centre = np.median(seconds, axis=0)
    scale = np.maximum(np.percentile(seconds, 90, axis=0)-np.percentile(seconds, 10, axis=0), .02)
    seconds = np.clip((seconds-centre)/scale, -4, 4)
    prefix = np.vstack([np.zeros(seconds.shape[1]), np.cumsum(seconds, axis=0)])
    out = np.zeros(len(seconds))
    for radius, weight in [(8, .3), (16, .4), (32, .3)]:
        for t in range(radius, len(seconds)-radius):
            before = (prefix[t]-prefix[t-radius])/radius
            after = (prefix[t+radius]-prefix[t])/radius
            out[t] += weight*np.sqrt(np.mean((after-before)**2))
    return gaussian_filter1d(out, 2)

def detect_cues(features, duration, track_count=None, rate_hz=4):
    curve = novelty(features, rate_hz)
    baseline = float(np.median(curve))
    top = float(np.percentile(curve, 95))
    salience = np.clip((curve-baseline)/max(top-baseline, 1e-8), 0, 1.5)
    peaks, _ = find_peaks(curve, distance=5)
    if track_count is None:
        threshold = max(float(np.percentile(curve, 85)), baseline+2*float(np.median(np.abs(curve-baseline))), 1e-6)
        candidates = [int(t) for t in peaks if 120 <= t <= duration-120 and curve[t] >= threshold]
        chosen = []
        for t in sorted(candidates, key=lambda t: (-curve[t], t)):
            if all(abs(t-other) >= 120 for other in chosen): chosen.append(float(t))
        chosen.sort()
    else:
        if not isinstance(track_count, int) or track_count < 1:
            raise ValueError("Track count must be a positive integer")
        if track_count == 1: return []
        if duration < track_count*90:
            raise ValueError("Track count cannot fit 90-second minimum track lengths")
        average = duration/track_count
        # Peaks plus a sparse grid; exact even positions guarantee a feasible path.
        times = np.unique(np.r_[0., peaks, np.arange(90, duration-89, max(5, average/8)), np.arange(1, track_count)*average, duration])
        times = times[(times == 0) | (times == duration) | ((times >= 90) & (times <= duration-90))]
        scores = np.interp(times, np.arange(len(curve)), salience)
        size = len(times)
        previous = np.full(size, -np.inf); previous[0] = 0
        back = np.full((track_count, size), -1, dtype=int)
        for k in range(1, track_count):
            current = np.full(size, -np.inf)
            for j in range(1, size-1):
                if times[j] < k*90 or duration-times[j] < (track_count-k)*90: continue
                valid = np.flatnonzero((times[:j] <= times[j]-90+1e-8) & np.isfinite(previous[:j]))
                if not len(valid): continue
                lengths = times[j]-times[valid]
                objective = previous[valid]+scores[j]-.04*((lengths-average)/average)**2
                best = int(np.argmax(objective)); current[j] = objective[best]; back[k, j] = valid[best]
            previous = current
        valid = np.flatnonzero((times <= duration-90+1e-8) & np.isfinite(previous))
        if not len(valid): raise ValueError("No feasible cue sequence")
        objective = previous[valid]-.04*((duration-times[valid]-average)/average)**2
        j = int(valid[np.argmax(objective)]); chosen=[]
        for k in range(track_count-1, 0, -1):
            chosen.append(float(times[j])); j=back[k, j]
        chosen.reverse()
    return [{"at":round(t, 2), "confidence":round(float(np.clip(np.interp(t, np.arange(len(curve)), salience)/1.5, 0, 1)), 3)} for t in chosen]

def evaluate(predicted, expected):
    if len(predicted) != len(expected): raise ValueError("Evaluation requires the known track count")
    errors = [abs(a["at"]-b) for a, b in zip(predicted, expected)]
    return {"count":len(errors),"within10":sum(e<=10 for e in errors)/max(1,len(errors)),
            "within30":sum(e<=30 for e in errors)/max(1,len(errors)),
            "meanError":float(np.mean(errors)) if errors else 0,
            "errors":[round(e,2) for e in errors]}
