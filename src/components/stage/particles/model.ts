/** Pure contracts and native-time transitions. No runtime, audio or renderer ownership. */
export type ParticleState =
  "halo" | "rain" | "still" | "smoke" | "void" | "swarm" | "burst" | "embers" | "snow" | "ocean";
export type Quality = "desktop" | "phone";
export type RGB = readonly [number, number, number];
/** Linear RGB, each channel 0..1. */
export type Ramp = readonly [RGB, RGB, RGB];
export interface Tuning {
  density: number;
  size: number;
  spread: number;
  flowSpeed: number;
  curlScale: number;
}
export interface Forces {
  flow: number;
  scale: number;
  swirl: number;
  gravity: number;
  wind: number;
  life: number;
  spawn: number;
  behind: number;
  size: number;
  density: number;
  ash: number;
  streak: number;
  /** Per-grain sideways sine (snowflakes). */
  sway: number;
  /** Vertical swell and pull toward a band below the globe (ocean). */
  swell: number;
}
export interface Music {
  kick: number;
  bass: number;
  pads: number;
  hats: number;
}
export interface Frame {
  /** Dust assembly progress, -1 disables it. Same projected globe, no second body. */
  assembly?:number;
  snow?:{count:number;still:number;pulse:number;onset:readonly [number,number]};
  /** Existing stage exclusion rectangles in canvas CSS pixels. */
  exclusions?:readonly (readonly [number,number,number,number])[];
  /** Native media currentTime in seconds, never performance.now(). */
  time: number;
  /** Already projected sky-space disc: x/y in [-aspect,aspect] × [-1,1]. */
  planet: { x: number; y: number; radius: number };
  music?: Partial<Music>;
  /** Caller MUST gate this to Vũ audiovisual mode. False clears music forces. */
  audiovisual: boolean;
}
export const STEP = 1 / 60;
export const SEEK_LIMIT = 2;
export const DEFAULT_TUNING: Readonly<Tuning> = Object.freeze({
  density: 1,
  size: 1,
  spread: 0.6,
  flowSpeed: 1,
  curlScale: 1,
});
export const DEFAULT_RAMP: Ramp = [
  [0.025, 0.035, 0.065],
  [0.18, 0.25, 0.32],
  [0.55, 0.47, 0.35],
];
export const VOID_RAMP: Ramp = [
  [0.003, 0.004, 0.008],
  [0.018, 0.025, 0.04],
  [0.09, 0.08, 0.07],
];
const drift: Forces = {
  flow: 0.055,
  scale: 2,
  swirl: 0.045,
  gravity: 0,
  wind: 0,
  life: 28,
  spawn: 0,
  behind: 0.62,
  size: 1,
  density: 1,
  ash: 0,
  streak: 0,
  sway: 0,
  swell: 0,
};
export const PRESETS: Readonly<Record<ParticleState, Readonly<Forces>>> =
  Object.freeze({
    halo: Object.freeze({ ...drift }),
    rain: Object.freeze({
      ...drift,
      flow: 0.025,
      swirl: 0.012,
      gravity: -0.48,
      wind: 0.055,
      life: 8,
      spawn: 1,
      behind: 0.7,
      streak: 1,
      size: 0.85,
    }),
    still: Object.freeze({ ...drift, flow: 0.003, swirl: 0.002 }),
    smoke: Object.freeze({
      ...drift,
      flow: 0.035,
      scale: 1.1,
      gravity: 0.025,
      life: 24,
      size: 1.9,
    }),
    void: Object.freeze({ ...drift, flow: 0.015, density: 0.23 }),
    swarm: Object.freeze({ ...drift, flow: 0.15, scale: 3.2, swirl: 0.075 }),
    burst: Object.freeze({ ...drift, flow: 0.15, scale: 3.2, swirl: 0.075 }),
    embers: Object.freeze({
      ...drift,
      flow: 0.045,
      gravity: 0.12,
      ash: 1,
      life: 9,
      spawn: 2,
      size: 0.8,
    }),
    // Flakes fall slowly from the top, each swaying on its own sine; most fall behind the planet.
    snow: Object.freeze({
      ...drift,
      flow: 0.018,
      scale: 1.4,
      swirl: 0.01,
      gravity: -0.085,
      wind: 0.01,
      life: 26,
      spawn: 1,
      behind: 0.6,
      size: 1.15,
      sway: 0.035,
    }),
    // A slow swell field in a band below the globe.
    ocean: Object.freeze({
      ...drift,
      flow: 0.012,
      scale: 1.2,
      swirl: 0.004,
      life: 40,
      spawn: 4,
      behind: 0.55,
      size: 1.05,
      swell: 0.05,
    }),
  });
export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const finite = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
export function validateTuning(value: Partial<Tuning> = {}): Tuning {
  return {
    density: clamp(finite(value.density, 1), 0.2, 2.5),
    size: clamp(finite(value.size, 1), 0.4, 3),
    spread: clamp(finite(value.spread, 0.6), 0, 1),
    flowSpeed: clamp(finite(value.flowSpeed, 1), 0, 3),
    curlScale: clamp(finite(value.curlScale, 1), 0.2, 5),
  };
}
export function validateRamp(ramp: Ramp): Ramp {
  if (
    ramp.length !== 3 ||
    ramp.some(
      (t) =>
        t.length !== 3 || t.some((c) => !Number.isFinite(c) || c < 0 || c > 1),
    )
  )
    throw new RangeError("Ramp requires three linear RGB tones in 0..1");
  return ramp.map((t) => [...t]) as unknown as Ramp;
}
export function nativeTime(t: number): number {
  if (!Number.isFinite(t) || t < 0)
    throw new RangeError("Native audio time must be finite and nonnegative");
  return t;
}
export function seekWindow(t: number) {
  nativeTime(t);
  return {
    start: Math.max(0, t - SEEK_LIMIT),
    end: t,
    steps: Math.min(120, Math.ceil(Math.min(t, SEEK_LIMIT) / STEP)),
  };
}
export function tierSize(quality: Quality) {
  return quality === "phone" ? 128 : 256;
}
export function musicInputs(frame: Frame): Music {
  const m = frame.audiovisual ? frame.music : undefined;
  return {
    kick: clamp(finite(m?.kick, 0), 0, 1),
    bass: clamp(finite(m?.bass, 0), 0, 1),
    pads: clamp(finite(m?.pads, 0), 0, 1),
    hats: clamp(finite(m?.hats, 0), 0, 1),
  };
}
export function mixRecord<T extends object>(a: T, b: T, t: number): T {
  const out = { ...a };
  for (const key of Object.keys(a) as (keyof T)[])
    out[key] = ((a[key] as number) * (1 - t) +
      (b[key] as number) * t) as T[keyof T];
  return out;
}
export function blendAt(time: number, start: number, duration: number) {
  const t = clamp((time - start) / duration, 0, 1);
  return t * t * (3 - 2 * t);
}
