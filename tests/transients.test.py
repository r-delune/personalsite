import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/mixes'))
from transients import detect_onsets

rate = 16000
assert detect_onsets(np.zeros(rate * 3)) == []
samples = np.zeros(rate * 3)
rng = np.random.default_rng(9)
for at in [.5, 1., 1.5, 2.]:
    n = int(.08 * rate)
    samples[int(at * rate):int(at * rate) + n] = rng.normal(size=n) * np.exp(-np.arange(n) / (rate * .012))
onsets = detect_onsets(samples)
for at in [.5, 1., 1.5, 2.]:
    assert any(abs(t - at) < .04 and strength > 100 for t, strength in onsets), (at, onsets)
assert all(0 <= strength <= 255 for _, strength in onsets)
# Sustained tone must not produce regular synthetic beats after its entrance.
tone = .5 * np.sin(np.arange(rate * 3) * 2 * np.pi * 440 / rate)
assert not [t for t, _ in detect_onsets(tone) if t > .1]
print('Transient extraction: silence, exact click timing, strength bounds, sustained tone passed.')
