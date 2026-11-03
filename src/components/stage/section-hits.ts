import type { Storyboard } from './storyboard.ts';
// Section hits (D-085). A pure function of the playback clock: an inhale in
// the last beats, a strike on the hit, a long settle, and (in director.ts) a
// texture/palette commit that lands on the beat instead of a centred crossfade.
// Shared tier constants with scripts/section-hits.mjs (keep in sync).
export const FULL_TIER = .45, MEDIUM_TIER = .2;
export const hitAmplitude = (mag: number, conf: number) => mag * (.5 + .5 * conf);
export const HIT = { attack: .08, decay: .35, strikeEnd: 1.6, settle: 3, hush: 4, cooldown: 8, commitAttack: .15, commitShare: .7 } as const;

export interface HitPlan {
  at: Float64Array; amp: Float32Array; dir: Int8Array; inhale: Float32Array;
  camera: Float32Array; section: Uint8Array; maxInhale: number;
}
export interface HitFrame {
  /** 0..amp, eases in over the last beats before an up hit. */
  inhale: number;
  /** 0..amp, ~80 ms attack then exponential decay. */
  strike: number;
  /** 0..amp, the long release (or the hush after a down hit). */
  settle: number;
  amp: number; dir: number; camera: number;
  /** Seconds since the current hit (-1 when none), index into the plan. */
  age: number; index: number;
}
export const createHitFrame = (): HitFrame => ({ inhale: 0, strike: 0, settle: 0, amp: 0, dir: 0, camera: 0, age: -1, index: -1 });
/** How strongly a hit reads on screen. Anything at medium tier or above is
 * clearly visible (a floor of .55); whispers stay small. */
export const hitGain = (amp: number) => amp >= MEDIUM_TIER ? .55 + .45 * Math.min(1, amp) : amp * 1.5;
const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** Fraction of a section's new texture/palette adopted `age` s after its hit. */
export function commitCurve(age: number, fade: number) {
  if (age <= 0) return 0;
  if (age < HIT.commitAttack) return HIT.commitShare * smooth(age / HIT.commitAttack);
  return HIT.commitShare + (1 - HIT.commitShare) * smooth((age - HIT.commitAttack) / Math.max(.01, fade));
}

export function prepareHits(story: Storyboard): HitPlan {
  const hits = story.hits ?? [], n = hits.length;
  const plan: HitPlan = { at: new Float64Array(n), amp: new Float32Array(n), dir: new Int8Array(n), inhale: new Float32Array(n), camera: new Float32Array(n), section: new Uint8Array(n), maxInhale: 0 };
  let lastFull = -Infinity;
  hits.forEach(([at, mag, dir, conf, inhale, section], i) => {
    let amp = hitAmplitude(mag, conf);
    // One full-tier hit per eight seconds; a second drops to the middle tier.
    if (amp >= FULL_TIER) { if (at - lastFull < HIT.cooldown) amp = FULL_TIER * .95; else lastFull = at; }
    plan.at[i] = at; plan.amp[i] = amp; plan.dir[i] = dir; plan.inhale[i] = dir > 0 ? inhale : 0;
    plan.camera[i] = dir > 0 ? (amp >= FULL_TIER ? 1 : amp >= MEDIUM_TIER ? .5 : 0) : 0; plan.section[i] = section;
    plan.maxInhale = Math.max(plan.maxInhale, plan.inhale[i]);
  });
  return plan;
}

/** Deterministic from `t`; no history, no allocation. `suppressedAt` is the
 * last seek position: hits at or before it never strike after the seek. */
export function hitAt(plan: HitPlan, t: number, reduced: boolean, out: HitFrame, suppressedAt = -Infinity): HitFrame {
  out.inhale = out.strike = out.settle = out.amp = out.dir = out.camera = 0; out.age = -1; out.index = -1;
  const at = plan.at;
  let lo = 0, hi = at.length;
  while (lo < hi) { const m = (lo + hi) >>> 1; if (at[m] <= t) lo = m + 1; else hi = m; }
  const i = lo - 1, next = lo;
  if (!reduced && next < at.length && plan.inhale[next] > 0) {
    const start = at[next] - plan.inhale[next];
    if (t >= start && start > suppressedAt) { const p = (t - start) / plan.inhale[next]; out.inhale = p * p * p * hitGain(plan.amp[next]); }
  }
  if (i < 0) return out;
  const age = t - at[i], amp = plan.amp[i], dir = plan.dir[i], gain = hitGain(amp);
  out.age = age; out.index = i; out.amp = amp; out.dir = dir;
  if (at[i] <= suppressedAt) return out;
  if (age < HIT.strikeEnd) {
    const s = age < HIT.attack ? smooth(age / HIT.attack) : Math.exp(-(age - HIT.attack) / HIT.decay);
    // Fade the tail to exactly zero so the end of the window never pops.
    out.strike = s * gain * (1 - smooth((age - HIT.strikeEnd + .4) / .4)) * (reduced ? .5 : 1);
  }
  if (!reduced) {
    const rise = dir < 0 ? .15 : .12, span = dir < 0 ? HIT.hush : HIT.settle;
    if (age < rise + span) out.settle = (age < rise ? smooth(age / rise) : 1 - smooth((age - rise) / span)) * gain;
    out.camera = plan.camera[i];
  }
  return out;
}

/** Multiplier for integrated motion (drift/flow): the breath held before an
 * up hit and the hush after a down hit. */
export const hitMotion = (f: HitFrame) => 1 - .2 * f.inhale - (f.dir < 0 ? .7 * f.settle : 0);
