# Provides transients tooling.
"""Exact-source spectral-flux accents at 10 ms resolution (no tempo guessing)."""
import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import find_peaks


def detect_onsets(samples, rate=16000):
    hop, size = rate // 100, 512
    count = max(0, (len(samples) - size) // hop + 1)
    if count < 3:
        return []
    flux = np.zeros(count)
    level = np.zeros(count)
    previous = np.zeros(size // 2 + 1)
    window = np.hanning(size)
    # Batches bound memory for multi-hour mixes.
    for first in range(0, count, 3000):
        end = min(count, first + 3000)
        chunk = np.asarray(samples[first * hop:(end - 1) * hop + size])
        frames = np.lib.stride_tricks.sliding_window_view(chunk, size)[::hop]
        spectrum = np.log1p(np.abs(np.fft.rfft(frames * window)) * 10)
        delta = np.diff(spectrum, axis=0, prepend=previous[None, :])
        flux[first:end] = np.maximum(0, delta[:, 1:]).mean(axis=1)
        level[first:end] = np.sqrt(np.mean(frames * frames, axis=1))
        previous = spectrum[-1]
    baseline = median_filter(flux, size=51)
    novelty = np.maximum(0, flux - baseline)
    ceiling = max(float(np.percentile(novelty, 99)), .01)
    peaks, _ = find_peaks(novelty, distance=18, prominence=ceiling * .12)
    floor = max(float(np.max(level)) * .01, 1e-6)
    return [[round((int(i) * hop + size / 2) / rate, 3),
             int(round(np.clip(novelty[i] / ceiling, 0, 1) * 255))]
            for i in peaks if novelty[i] > ceiling * .15 and level[i] > floor]
