import type { ScoreWindow } from '../../lib/visual-score.ts';
import { approach, beatGrid } from './coupling.ts';

/** Separate fast path: section/journey smoothing must never smear transients. */
export class RhythmResponse {
  accent = 0;
  private transient = 0;
  private previous = -1;
  reset(position: number) { this.previous = position; this.accent = 0; this.transient = 0; }
  step(score: ScoreWindow | null, position: number, dt: number, playing: boolean,
    bpm: number | null | undefined, start: number | null | undefined, onset = 0) {
    const continuous = this.previous >= 0 && position > this.previous && position - this.previous < .75 + dt * 1.5;
    let detected = 0;
    if (playing && continuous) {
      if (score?.onsets) {
        let a = 0, b = score.onsets.length;
        while (a < b) { const m = (a + b) >>> 1; if (score.onsets[m][0] <= this.previous) a = m + 1; else b = m; }
        for (; a < score.onsets.length && score.onsets[a][0] <= position; a++) {
          const [at, strength] = score.onsets[a];
          detected = Math.max(detected, strength / 255 * Math.exp(-(position - at) / .16));
        }
      } else if (score) {
        // Legacy scores have only 250 ms frames. Use their actual rising edges,
        // never invent a beat grid when a track has no known tempo.
        const first = Math.floor(this.previous * score.rateHz) + 1;
        const last = Math.min(score.data.energy.length - 1, Math.floor(position * score.rateHz));
        for (let i = first; i <= last; i++) {
          const rise = Math.max(0, score.data.low[i] - score.data.low[i - 1], score.data.energy[i] - score.data.energy[i - 1]);
          detected = Math.max(detected, Math.min(1, rise / 48) * Math.exp(-(position - i / score.rateHz) / .16));
        }
      }
      detected = Math.max(detected, onset);
    }
    const grid = playing && Number.isFinite(bpm) && bpm! > 0 && position >= (start ?? 0)
      ? .6 * Math.exp(-beatGrid(bpm, start, position).beat * (60 / bpm!) / .12) : 0;
    this.transient = playing ? Math.max(detected, this.transient * Math.exp(-dt / .16)) : 0;
    const target = playing ? Math.max(this.transient, grid) : 0;
    // Keep the transient clock exact, but give its visible amplitude a short
    // attack. A one-frame jump was moving the whole field like a camera cut.
    this.accent = approach(this.accent, target, dt, target > this.accent ? .045 : .14);
    this.previous = position;
    return this.accent;
  }
}
