/**
 * Plan H technique 2 — Eclipse: at the song's peak the key light swings behind the globe.
 * The face falls dark, the atmosphere lights all the way round, and a bright bead flares
 * on the limb at totality (the "diamond ring"). Light only; a pure function of native time.
 */
export type EclipsePlan = { peak: number; lead: number; hold: number; release: number } | null;
export type EclipseFrame = { amount: number; bead: number };
export const createEclipseFrame = (): EclipseFrame => ({ amount: 0, bead: 0 });

const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/**
 * Peak precedence: explicit override (lab) > authored/inferred arc peak > storyboard peakAt >
 * the loudest point of the ember level after the first quarter (so a track without a PEAK
 * locator can still be reviewed). Lead is four bars when the tempo is known, at least 4 s.
 */
export function prepareEclipse(opts: { override?: number | null; arcPeak?: number | null; peakAt?: number | null; level?: Float32Array | null; rateHz?: number; duration: number; bpm?: number | null }): EclipsePlan {
  const { duration } = opts;
  if (!(duration > 20)) return null;
  let peak = [opts.override, opts.arcPeak, opts.peakAt].find(v => Number.isFinite(v) && v! > 0 && v! < duration) as number | undefined;
  if (peak === undefined && opts.level && opts.rateHz) {
    let best = -1, at = -1;
    for (let i = Math.floor(opts.level.length * .25); i < opts.level.length; i++) if (opts.level[i] > best + 1e-6) { best = opts.level[i]; at = i; }
    if (at >= 0) peak = at / opts.rateHz;
  }
  if (peak === undefined) return null;
  const bar = opts.bpm && opts.bpm > 0 ? 240 / opts.bpm : 2;
  return { peak, lead: Math.max(4, Math.min(12, 4 * bar)), hold: Math.min(8, Math.max(4, duration - peak - 6)), release: 6 };
}

export function eclipseAt(plan: EclipsePlan, t: number, reduced: boolean, out: EclipseFrame) {
  out.amount = 0; out.bead = 0;
  if (!plan) return out;
  const { peak, lead, hold, release } = plan;
  // Slow at first, committing late: the light slides behind the globe across the build.
  const rise = Math.pow(smooth((t - (peak - lead)) / lead), 1.4);
  const fall = 1 - smooth((t - (peak + hold)) / release);
  out.amount = Math.max(0, Math.min(rise, fall));
  if (!reduced) {
    const a = t - peak;
    out.bead = a < -.15 ? 0 : Math.exp(-Math.pow((a - .25) / .45, 2)); // ~1 s flare at totality
  }
  return out;
}
