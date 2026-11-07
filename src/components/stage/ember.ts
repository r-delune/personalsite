/**
 * Plan H technique 1 — Ember: a warm light that rises from inside the globe with the music.
 *
 * Clock-pure: the level is precomputed once per item from the offline score energy (and low
 * band when present), so any playback time maps to one value, including after seeks. The
 * breath is a slow two-bar swell locked to the beat grid, scaled by the level so quiet
 * passages barely move. Nothing here moves particles; it only feeds light channels.
 */
export type EmberPlan = { level: Float32Array; rateHz: number } | null;
export type EmberFrame = { amount: number; level: number; breath: number; warmth: number };
export const createEmberFrame = (): EmberFrame => ({ amount: 0, level: 0, breath: .5, warmth: 0 });

const ATTACK = .45, RELEASE = 2.6; // seconds: rises with the music, lets go slowly

function quantile(values: Float32Array, q: number) {
  const sorted = Float32Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
}

/** Asymmetric smoothing forward over the score, then per-track normalisation (p15→p95). */
export function prepareEmber(energy: ArrayLike<number> | null | undefined, rateHz: number, low?: ArrayLike<number> | null): EmberPlan {
  if (!energy || energy.length < 2 || !(rateHz > 0)) return null;
  const n = energy.length, raw = new Float32Array(n), dt = 1 / rateHz;
  const up = 1 - Math.exp(-dt / ATTACK), down = 1 - Math.exp(-dt / RELEASE);
  let y = energy[0] ?? 0;
  for (let i = 0; i < n; i++) {
    const x = .75 * (energy[i] ?? 0) + .25 * (low?.[i] ?? energy[i] ?? 0);
    y += (x - y) * (x > y ? up : down);
    raw[i] = y;
  }
  const lo = quantile(raw, .15), hi = quantile(raw, .95), span = Math.max(1e-4, hi - lo);
  for (let i = 0; i < n; i++) raw[i] = Math.max(0, Math.min(1, (raw[i] - lo) / span));
  return { level: raw, rateHz };
}

const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/**
 * @param barPhase 0–1 phase of the current bar from the beat grid
 * @param barIndex whole bars elapsed (for the two-bar breath); pass 0 when unknown
 * @param strength 0–1 overall amount (flag, rung and route scaling applied by the caller)
 */
export function emberAt(plan: EmberPlan, t: number, barPhase: number, barIndex: number, strength: number, reduced: boolean, out: EmberFrame) {
  out.amount = plan ? strength : 0;
  if (!plan) { out.level = 0; out.breath = .5; out.warmth = 0; return out; }
  const x = Math.max(0, Math.min(plan.level.length - 1, t * plan.rateHz)), i = Math.floor(x), f = smooth(x - i);
  const level = plan.level[i] * (1 - f) + plan.level[Math.min(i + 1, plan.level.length - 1)] * f;
  out.level = level;
  // Two-bar breath: slow inhale, slower exhale, never a flash. Depth grows with the level.
  const phase = ((barIndex % 2) + barPhase) / 2;
  const swell = Math.pow(.5 - .5 * Math.cos(phase * Math.PI * 2), 1.6);
  out.breath = reduced ? .5 : .5 + (swell - .5) * (.25 + .75 * level);
  // Warmth deepens (lower, redder within the warm role) as the music fills out.
  out.warmth = smooth((level - .2) / .7);
  return out;
}

/**
 * Ember colour from the key (warmest) role, pulled toward amber/rose-gold in OKLCH.
 * pull = 0 keeps the palette hue exactly; 1 sets it fully warm. Writes linear RGB.
 * D-077 keeps colours palette-derived; the warm pull is a PROPOSED exception for review
 * (Plan D's amber world is the precedent). Allocation-free.
 */
const AMBER_HUE = 40 * Math.PI / 180; // rose-amber
export function emberColour(key: { x: number; y: number; z: number }, pull: number, warmth: number, out: { set(r: number, g: number, b: number): unknown }) {
  const l0 = Math.cbrt(.4122214708 * key.x + .5363325363 * key.y + .0514459929 * key.z);
  const m0 = Math.cbrt(.2119034982 * key.x + .6806995451 * key.y + .1073969566 * key.z);
  const s0 = Math.cbrt(.0883024619 * key.x + .2817188376 * key.y + .6299787005 * key.z);
  const A = 1.9779984951 * l0 - 2.428592205 * m0 + .4505937099 * s0;
  const B = .0259040371 * l0 + .7827717662 * m0 - .808675766 * s0;
  let h = Math.atan2(B, A), d = AMBER_HUE - h;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  h += d * Math.max(0, Math.min(1, pull));
  // Deeper and richer as the music fills: lower lightness, more chroma (wine-to-amber glow).
  const L = .62 - .1 * warmth, C = .10 + .05 * warmth;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  let c = 1;
  for (let i = 0; i < 24; i++) {
    const l = (L + .3963377774 * a * c + .2158037573 * b * c) ** 3, m = (L - .1055613458 * a * c - .0638541728 * b * c) ** 3, s = (L - .0894841775 * a * c - 1.291485548 * b * c) ** 3;
    const r = 4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, g = -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, bl = -.0041960863 * l - .7034186147 * m + 1.707614701 * s;
    if (r >= 0 && g >= 0 && bl >= 0 && r <= 1 && g <= 1 && bl <= 1 || i === 23) { out.set(Math.max(0, r), Math.max(0, g), Math.max(0, bl)); return out; }
    c *= .92;
  }
  return out;
}
