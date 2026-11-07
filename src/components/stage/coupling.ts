// Pure, deterministic logic for the background visual: playback-state
// envelopes, the score-driven musical coupling, structure, caps, poses and
// the quality governor. No three.js or DOM here, so it is unit-tested.
import { CAPS, type SceneParams } from "./params.ts";

export type Phase =
  | "idle"
  | "loading"
  | "playing"
  | "buffering"
  | "paused"
  | "ended"
  | "error";

/** Elapsed-time exponential approach (frame-rate independent). */
export function approach(current: number, target: number, dt: number, tau: number) {
  if (tau <= 0) return target;
  return current + (target - current) * (1 - Math.exp(-dt / tau));
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const easeInOut = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Tempo sets slow character and time scales, never a beat grid. */
export function tempoProfile(bpm: number | null | undefined) {
  const raw = Number.isFinite(bpm) && bpm! > 0 ? bpm! : 120;
  let felt = raw;
  while (felt < 70) felt *= 2;
  while (felt > 140) felt /= 2;
  const drive = smoothstep(80, 150, raw);
  const barSec = 240 / felt;
  return {
    felt, drive, barSec, breathSec: 2 * barSec,
    breathDepth: 0.55 - 0.2 * drive,
    shimmer: 0.12 + 0.28 * drive,
    twinkleRate: 1.1 * (felt / 105) * (0.85 + 0.45 * drive),
    rippleScale: Math.min(1.25, Math.max(0.8, barSec / 2.4)),
  };
}

/** Raised cosine, deterministic across seeks; no beat-start assumption. */
export function tempoBreath(tempo: ReturnType<typeof tempoProfile>, position: number) {
  const t = Number.isFinite(position) ? position : 0;
  return tempo.breathDepth * (1 - Math.cos(2 * Math.PI * (t % tempo.breathSec) / tempo.breathSec)) / 2;
}

/** Beat grid uses authored BPM; unknown tempo uses the folded 120 BPM profile. */
export function beatGrid(bpm: number | null | undefined, start: number | null | undefined, position: number) {
  const tempo = Number.isFinite(bpm) && bpm! > 0 ? bpm! : tempoProfile(null).felt;
  const beats = (Math.max(0, position) - (Number.isFinite(start) ? start! : 0)) * tempo / 60;
  return { bar: ((beats / 4 % 1) + 1) % 1, beat: ((beats % 1) + 1) % 1, barIndex: Math.max(0, Math.floor(beats / 4)) };
}

/** Fast play / pause feedback; orbit entrance remains a slower glide. Seeks suppress the
 * beat overlay, then fade it back, rather than flashing at the new phase. */
export class PlayingPresence {
  value = 0;
  seekGate = 1;
  orbitValue = 0;
  reset() { this.value = 0; this.orbitValue = 0; this.seekGate = 1; }
  seek() { this.seekGate = 0; }
  step(dt: number, phase: Phase) {
    if (phase === "buffering") return;
    this.value = Math.max(0, Math.min(1, this.value + (phase === "playing" ? dt / .3 : -dt / .35)));
    this.orbitValue = Math.max(0, Math.min(1, this.orbitValue + (phase === "playing" ? dt / .8 : -dt / .5)));
    this.seekGate = Math.min(1, this.seekGate + dt / 1.5);
  }
  get pulse() { return smoothstep(0, 1, this.value) * smoothstep(0, 1, this.seekGate); }
  get orbits() { return smoothstep(0, 1, this.orbitValue); }
}

// ---------------------------------------------------------------------------
// Playback-state envelopes (SPEC §8.7 table)

export interface Envelopes {
  /** Palette amount: idleColour at rest → 1 while playing. */
  colour: number;
  /** How much the music drives the scene (0..1). */
  coupling: number;
  /** Loading inhale (0..1): dust slows, rim brightens a touch. */
  inhale: number;
  /** Overall brightness multiplier: 1, ~0.93 while paused. */
  dim: number;
  /** Buffering: musical inputs hold their last values. */
  hold: boolean;
}

export class PhaseEnvelopes implements Envelopes {
  colour: number;
  coupling = 0;
  inhale = 0;
  dim = 1;
  hold = false;
  private idleColour: number;
  constructor(idleColour: number) {
    this.idleColour = idleColour;
    this.colour = idleColour;
  }
  setIdleColour(value: number) {
    this.idleColour = value;
  }
  /** Jump to the resting state (reduced motion, poster frames). */
  rest() {
    this.colour = this.idleColour;
    this.coupling = 0;
    this.inhale = 0;
    this.dim = 1;
    this.hold = false;
  }
  /** `age` is seconds since the phase began. */
  step(dt: number, phase: Phase, age: number) {
    const idle = this.idleColour;
    this.hold = phase === "buffering";
    switch (phase) {
      case "playing":
        // Colour blooms in about a second; coupling responds immediately.
        this.colour = approach(this.colour, 1, dt, .45);
        this.coupling = approach(this.coupling, 1, dt, 0.2);
        this.inhale = approach(this.inhale, 0, dt, 0.6);
        this.dim = approach(this.dim, 1, dt, 0.8);
        break;
      case "buffering":
        // Hold coupling and colour where they are; idle drift continues.
        break;
      case "loading": {
        const target = age < 3 ? 1 : 0;
        this.inhale = approach(this.inhale, target, dt, 0.6);
        this.coupling = approach(this.coupling, 0, dt, 0.25);
        this.colour = approach(this.colour, idle, dt, 1.6);
        this.dim = approach(this.dim, 1, dt, 0.8);
        break;
      }
      case "paused":
        // Musical motion releases promptly into a dimmer state; colour
        // recedes over 4–6 s.
        this.coupling = approach(this.coupling, 0, dt, 0.25);
        this.colour = approach(this.colour, idle, dt, 1.6);
        this.inhale = approach(this.inhale, 0, dt, 0.6);
        this.dim = approach(this.dim, 0.82, dt, 0.25);
        break;
      default:
        // idle, ended, error: settle to idle over 4–6 s.
        this.coupling = approach(this.coupling, 0, dt, phase === "ended" ? 1.4 : 1);
        this.colour = approach(this.colour, idle, dt, 1.6);
        this.inhale = approach(this.inhale, 0, dt, 0.6);
        this.dim = approach(this.dim, 1, dt, 1.4);
    }
  }
  /** True while any envelope is still visibly moving. */
  settling(phase: Phase) {
    if (phase === "buffering") return false;
    const colourTarget = phase === "playing" ? 1 : this.idleColour;
    return (
      Math.abs(this.colour - colourTarget) > 0.004 ||
      (phase !== "playing" && this.coupling > 0.004) ||
      this.inhale > 0.004 ||
      Math.abs(this.dim - (phase === "paused" ? 0.82 : 1)) > 0.002
    );
  }
}

// ---------------------------------------------------------------------------
// Macro arc: a 90 s energy envelope over the whole item, normalised per mix

/**
 * Builds a 1 Hz envelope from byte energy samples. Centred moving average
 * over `windowSec`, then normalised between the 10th and 90th percentile so
 * every mix uses the full sparse → peak range.
 */
export function macroEnvelope(
  energy: readonly number[],
  rateHz: number,
  windowSec = 90,
): Float32Array {
  const seconds = Math.max(1, Math.ceil(energy.length / rateHz));
  const perSecond = new Float64Array(seconds);
  const counts = new Float64Array(seconds);
  for (let i = 0; i < energy.length; i++) {
    const s = Math.min(seconds - 1, Math.floor(i / rateHz));
    perSecond[s] += energy[i];
    counts[s]++;
  }
  for (let s = 0; s < seconds; s++) perSecond[s] /= Math.max(1, counts[s]) * 255;
  const prefix = new Float64Array(seconds + 1);
  for (let s = 0; s < seconds; s++) prefix[s + 1] = prefix[s] + perSecond[s];
  const half = Math.floor(windowSec / 2);
  const out = new Float32Array(seconds);
  for (let s = 0; s < seconds; s++) {
    const a = Math.max(0, s - half),
      b = Math.min(seconds, s + half + 1);
    out[s] = (prefix[b] - prefix[a]) / (b - a);
  }
  const sorted = Array.from(out).sort((x, y) => x - y);
  const lo = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const hi = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] ?? 1;
  const span = Math.max(1e-6, hi - lo);
  for (let s = 0; s < seconds; s++)
    out[s] = Math.min(1, Math.max(0, (out[s] - lo) / span));
  return out;
}

/** Linear sample of a 1 Hz envelope (clamped at the ends). */
export function sampleEnvelope(env: Float32Array, sec: number) {
  if (!env.length) return 0;
  const x = Math.min(env.length - 1, Math.max(0, Number.isFinite(sec) ? sec : 0));
  const i = Math.floor(x),
    f = x - i;
  return env[i] + ((env[i + 1] ?? env[i]) - env[i]) * f;
}

/** Look ahead so builds are led, not lagged (2–8 s window; default 5 s). */
export const ARC_LOOKAHEAD_SEC = 5;

/** Scores describe the whole source, not a time-stretched substitute master. */
export function scoreMatchesDuration(scoreSec: number, mediaSec: number | null) {
  return mediaSec === null || mediaSec <= 0 || Math.abs(scoreSec - mediaSec) <= 2;
}

// ---------------------------------------------------------------------------
// Structure

/**
 * Boundary priority: tracklist `at` / release `section_times` (both arrive as
 * item meta boundariesSec) → detected score boundaries → none. Meta wins when
 * it has at least one boundary after the start.
 */
export function activeBoundaries(
  metaBoundaries: readonly number[] | null | undefined,
  scoreBoundaries: readonly number[] | null | undefined,
): number[] {
  const clean = (list: readonly number[] | null | undefined) =>
    (list || [])
      .filter((t) => Number.isFinite(t) && t > 0.5)
      .slice()
      .sort((a, b) => a - b);
  const meta = clean(metaBoundaries);
  return meta.length ? meta : clean(scoreBoundaries);
}

/**
 * The boundary crossed by forward playback between two positions, or null.
 * A jump larger than `maxStep` is a seek, which never fires a ripple.
 */
export function crossedBoundary(
  boundaries: readonly number[],
  previous: number,
  now: number,
  maxStep: number,
): number | null {
  if (!(now > previous) || now - previous > maxStep) return null;
  for (const b of boundaries) if (b > previous && b <= now) return b;
  return null;
}

export function sectionAt(boundaries: readonly number[], position: number, duration: number) {
  let index = 0,
    start = 0;
  for (const b of boundaries) {
    if (b <= position) {
      index++;
      start = b;
    } else break;
  }
  const end = boundaries[index] ?? duration ?? start + 240;
  return { index, start, end, length: Math.max(1, end - start) };
}

/** Section transitions ease over min(0.35 × section length, 6 s). */
export const sectionEaseSeconds = (sectionLength: number) =>
  Math.min(0.35 * Math.max(0, sectionLength), 6);

// ---------------------------------------------------------------------------
// Determinism

export function hashString(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stable pseudo-random value in [0, 1) for (seed, n). */
export function seeded(seed: number, n: number) {
  let x = (seed ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export const DEFAULT_SEED = 19;

// ---------------------------------------------------------------------------
// Caps: every audio-driven change is bounded relative to the idle baseline

export interface Gains {
  drift: number;
  rim: number;
  sparkle: number;
  atmosphere: number;
  density: number;
  edge: number;
}

/**
 * breath/arc/high/low are already multiplied by the coupling envelope.
 * `playing` is the coupling envelope itself (0..1).
 */
export function musicalGains(
  p: SceneParams,
  input: { breath: number; arc: number; high: number; low: number; playing: number; journey?: number },
  atmosphereCap: number = CAPS.atmosphere,
): Gains {
  const c = (v: number) => Math.min(1, Math.max(0, v));
  const breath = c(input.breath),
    arc = c(input.arc),
    high = c(input.high),
    low = c(input.low),
    playing = c(input.playing);
  if(input.journey!==undefined) {
    const drive=(1/3+2/3*c(input.journey))*playing;
    return {
      drift:1+CAPS.drift*drive, rim:1+CAPS.rim*drive,
      sparkle:1+CAPS.sparkle*drive, atmosphere:1+atmosphereCap*drive,
      density:.72*(1+CAPS.density*drive),edge:p.highEdge*high*drive,
    };
  }
  return {
    drift: 1 + Math.min(CAPS.drift, p.breathDrift * breath),
    rim: 1 + Math.min(CAPS.rim, p.breathRim * breath + p.arcRim * arc + p.lowRim * low),
    sparkle: 1 + Math.min(CAPS.sparkle, 0.12 * playing + p.highSparkle * high),
    atmosphere: 1 + Math.min(atmosphereCap, p.arcAtmo * arc),
    density: Math.min(1, 0.88 * (1 + Math.min(CAPS.density, p.arcDensity * Math.max(arc, playing * .5)))),
    edge: p.highEdge * high,
  };
}

/** Ripple brightness shares the rim budget: total never exceeds +15%. */
export const rippleBudget = (rimGain: number) =>
  Math.max(0, 1 + CAPS.rim - rimGain);

// ---------------------------------------------------------------------------
// Route poses

export type RouteGroup =
  | "home"
  | "listen"
  | "mixes"
  | "read"
  | "storyboard-0"
  | "storyboard-1"
  | "storyboard-2"
  | "storyboard-3"
  | "storyboard-4";
export interface Pose {
  /** Planet centre x in half-height units (screen half-width = aspect). */
  cx: number;
  cy: number;
  /** Radius in half-height units. */
  r: number;
  /** 1 = full presence; lower calms motion and brightness. */
  calm: number;
}

export function routeGroup(route: string): RouteGroup {
  if (route === "home") return "home";
  if (route.startsWith("storyboard-"))
    return `storyboard-${Number(route.slice(11)) % 5}` as RouteGroup;
  if (route === "listen" || route === "music" || route === "release") return "listen";
  if (route === "mixes" || route === "mix") return "mixes";
  return "read";
}

type PoseSpec = { ax: number; bx: number; cy: number; r: number; calm: number };
const POSES: Record<"desktop" | "tablet" | "mobile", Record<RouteGroup, PoseSpec>> = {
  // Content sits in a left column (rail + ≤1120px main); the planet lives
  // bottom-right and pulls away for reading.
  desktop: {
    home: { ax: 0, bx: 0, cy: .06, r: .72, calm: 1 },
    listen: { ax: 0.92, bx: 0.04, cy: -1.24, r: 1.26, calm: 0.92 },
    mixes: { ax: 0.98, bx: 0.02, cy: -1.62, r: 1.22, calm: 0.85 },
    read: { ax: 1.04, bx: 0.02, cy: -1.36, r: 1.08, calm: 0.75 },
    "storyboard-3": { ax: -.32, bx: 0, cy: -.18, r: 1.18, calm: 1 },
    "storyboard-4": { ax: .22, bx: 0, cy: -.5, r: .38, calm: .85 },
    "storyboard-0": { ax: 0, bx: 0, cy: -0.04, r: 0.74, calm: 1 },
    "storyboard-1": { ax: 0, bx: 0, cy: -2.32, r: 1.92, calm: 1 },
    "storyboard-2": { ax: 0.42, bx: 0, cy: -0.5, r: 1.55, calm: 1 },
  },
  tablet: {
    home: { ax: 0, bx: 0, cy: .06, r: .68, calm: 1 },
    listen: { ax: 0.98, bx: 0.06, cy: -1.32, r: 1.06, calm: 0.92 },
    mixes: { ax: 1.0, bx: 0.04, cy: -1.55, r: 1.06, calm: 0.85 },
    read: { ax: 1.08, bx: 0.04, cy: -1.42, r: 0.92, calm: 0.75 },
    "storyboard-3": { ax: -.25, bx: 0, cy: -.18, r: .95, calm: 1 },
    "storyboard-4": { ax: .22, bx: 0, cy: -.5, r: .32, calm: .85 },
    "storyboard-0": { ax: 0, bx: 0, cy: -0.06, r: 0.66, calm: 1 },
    "storyboard-1": { ax: 0, bx: 0, cy: -2.1, r: 1.7, calm: 1 },
    "storyboard-2": { ax: 0.36, bx: 0, cy: -0.55, r: 1.3, calm: 1 },
  },
  mobile: {
    home: { ax: 0, bx: 0, cy: .04, r: .4, calm: 1 },
    listen: { ax: 1.08, bx: 0.02, cy: -1.48, r: 0.8, calm: 0.92 },
    mixes: { ax: 1.12, bx: 0, cy: -1.66, r: 0.82, calm: 0.85 },
    read: { ax: 1.2, bx: 0, cy: -1.62, r: 0.74, calm: 0.75 },
    "storyboard-3": { ax: -.2, bx: 0, cy: -.15, r: .6, calm: 1 },
    "storyboard-4": { ax: .2, bx: 0, cy: -.5, r: .26, calm: .85 },
    "storyboard-0": { ax: 0, bx: 0, cy: 0.04, r: 0.5, calm: 1 },
    "storyboard-1": { ax: 0, bx: 0, cy: -1.7, r: 1.18, calm: 1 },
    "storyboard-2": { ax: 0.3, bx: 0, cy: -0.4, r: 0.95, calm: 1 },
  },
};

export function breakpoint(aspect: number) {
  return aspect < 0.75 ? "mobile" : aspect < 1.25 ? "tablet" : "desktop";
}

export function poseFor(route: string, aspect: number, out?: Pose): Pose {
  const spec = POSES[breakpoint(aspect)][routeGroup(route)];
  const pose = out || { cx: 0, cy: 0, r: 1, calm: 1 };
  pose.cx = aspect * spec.ax + spec.bx;
  pose.cy = spec.cy;
  pose.r = spec.r;
  pose.calm = spec.calm;
  return pose;
}

export function mixPose(a: Pose, b: Pose, t: number, out: Pose) {
  out.cx = a.cx + (b.cx - a.cx) * t;
  out.cy = a.cy + (b.cy - a.cy) * t;
  out.r = a.r + (b.r - a.r) * t;
  out.calm = a.calm + (b.calm - a.calm) * t;
  return out;
}

export const POSE_MOVE_SECONDS = 0.9;
/** Route moves are quick; entering play mode is a glide; shots drift slowly. */
export function poseSecondsFor(from: string, to: string) {
  const a = from.startsWith("storyboard-"),
    b = to.startsWith("storyboard-");
  if (a && b) return 11;
  if (b) return 2.4;
  if (a) return 1.4;
  return POSE_MOVE_SECONDS;
}

// ---------------------------------------------------------------------------
// Quality governor (frame-local only: draw count and DPR)

export class QualityGovernor {
  quality = 1;
  ema = 0;
  cadenceMs = 1000 / 60;
  private overload = 0;
  private resolution = 1;
  private comfortable = 0;
  private recoveryCooldown = 0;
  private recoveryAge = Infinity;
  private recoveryGpu = 0;
  private recoveryCeiling = Infinity;
  private budgetMs: number;
  constructor(budgetMs = 1000 / 55) { this.budgetMs = budgetMs; }
  reset() { this.ema = 0; this.overload = 0; this.comfortable=0; this.recoveryAge=Infinity; this.recoveryCeiling=Infinity; }
  observeCadence(intervalMs: number) {
    if (intervalMs > 4 && intervalMs < 120)
      this.cadenceMs += (intervalMs - this.cadenceMs) * .05;
  }
  sample(frameMs: number, dt: number, gpuMs: number | null = null) {
    const ms = Math.min(250, Math.max(0,frameMs));
    this.ema = this.ema ? this.ema+(ms-this.ema)*.08 : ms;
    const budget = Math.max(this.budgetMs,this.cadenceMs*1.12);
    const elapsed=Math.min(Math.max(0,dt),.25);
    this.recoveryCooldown=Math.max(0,this.recoveryCooldown-elapsed);
    this.recoveryAge+=elapsed;
    const gpuPressure=this.budgetMs*.9;
    const pressured=this.ema>budget*1.08 || (gpuMs!==null && gpuMs>gpuPressure);
    this.overload=pressured?this.overload+elapsed:Math.max(0,this.overload-elapsed*.5);
    // Presentation intervals include vsync, so headroom is measured using
    // GPU time, not 70% of a 16.7ms presentation interval. A 70% recovery
    // threshold and 90% pressure threshold share the same frame budget.
    const comfortable=!pressured && this.ema<=budget && gpuMs!==null
      && gpuMs<Math.min(this.budgetMs*.7,this.recoveryCeiling);
    this.comfortable=comfortable?this.comfortable+elapsed:0;
    if (this.overload >= 1.5) {
      // A failed upgrade earns no periodic retry at the same GPU load.
      // Reconsider it only after the measured cost improves by 25%.
      if(this.recoveryAge<10 && gpuMs!==null && gpuMs>gpuPressure)
        this.recoveryCeiling=this.recoveryGpu*.75;
      this.recoveryAge=Infinity;
      if (this.quality > .125) this.quality = this.quality > .75 ? .75 : this.quality > .5 ? .5 : this.quality > .25 ? .25 : .125;
      else this.resolution = Math.max(.7,this.resolution-.15);
      this.overload=0;this.comfortable=0;this.recoveryCooldown=20;
    } else if(this.comfortable>=20 && this.recoveryCooldown<=0 && (this.resolution<1 || this.quality<1)) {
      // Undo resolution pressure first, then restore one draw-range tier.
      // Every step earns a fresh 20s; hidden/idle time never counts.
      if(this.resolution<1)this.resolution=Math.min(1,Math.round((this.resolution+.15)*100)/100);
      else if(this.quality<1)this.quality=this.quality<.25 ? .25 : this.quality<.5 ? .5 : this.quality<.75 ? .75 : 1;
      this.recoveryAge=0;this.recoveryGpu=gpuMs!;this.recoveryCeiling=Infinity;
      this.comfortable=0;this.recoveryCooldown=20;
    }
    return this.quality;
  }
  dpr(baseDpr: number) { return this.resolution===1 ? baseDpr : Math.max(1,Math.round(baseDpr*this.resolution*4)/4); }
}

// ---------------------------------------------------------------------------
// Tonight's moon: the lit fraction follows the real lunar phase (D-057)

const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/** 0 = new, 0.5 = full, in [0, 1). */
export function lunarPhase(date: Date) {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86400000;
  return (((days / SYNODIC_DAYS) % 1) + 1) % 1;
}

/** Default sun depth (posters, reduced motion before the phase eases in). */
export const DEFAULT_LIGHT_Z = 0.3;

/**
 * Sun depth for a phase: a thin backlit crescent at new moon to a broad
 * gibbous at full. The sun always stays upper right, so the side nearest the
 * content column is never the bright one.
 */
export function moonLightZ(phase: number) {
  return 0.15 + 0.4 * -Math.cos(phase * Math.PI * 2);
}

// Organic visibility. Smoothstep's maximum slope is 1.5 / band. Reserving
// part of the .1/frame budget for density leaves room for exclusion and size fades.
export const CULL_BAND = .08;
export const CULL_THRESHOLD_STEP = .025 * CULL_BAND / 1.5;
export const EXCLUSION_FADE_STEP = .015;
export function softCull(seed:number,threshold:number) {
  const t=Math.max(0,Math.min(1,(threshold-seed+CULL_BAND/2)/CULL_BAND));
  return t*t*(3-2*t);
}
export class CullThreshold {
  value:number;
  constructor(value=.88) {this.value=value;}
  step(target:number) {
    this.value+=Math.max(-CULL_THRESHOLD_STEP,Math.min(CULL_THRESHOLD_STEP,target-this.value));
    return this.value;
  }
}
export const LIFE_PHASE = [79.17,31.73,19.37] as const;
export const LIFE_PERIOD = [43.13,11.73] as const;
export function particleLifeSeeds(x:number,y:number,z:number) {
  const fract=(n:number)=>n-Math.floor(n);
  return {phase:fract(x*LIFE_PHASE[0]+y*LIFE_PHASE[1]+z*LIFE_PHASE[2]),period:fract(z*LIFE_PERIOD[0]+y*LIFE_PERIOD[1])};
}
export const particleLifecycle = (seconds:number,phase:number,periodSeed:number,amplitude=.15) =>
  1+amplitude*Math.sin(seconds*Math.PI*2/(4+8*periodSeed)+phase*Math.PI*2);

/** Draw ranges are changed only at zero opacity for the affected cohort.
 * Requests received mid-fade are queued; buffers are never reallocated. */
export class QualityFade {
  draw=1; low=1; high=1; opacity=1; active=false;
  private from=1; private to=1; private age=0; private finish=false;
  step(target:number,dt:number) {
    target=Math.max(.125,Math.min(1,target));
    if(this.finish) {this.draw=this.to;this.active=false;this.finish=false;}
    if(!this.active && target!==this.draw) {
      this.from=this.draw;this.to=target;this.low=Math.min(this.from,this.to);this.high=Math.max(this.from,this.to);
      this.draw=this.high;this.age=0;this.opacity=this.to>this.from?0:1;this.active=true;
      return;
    }
    if(!this.active)return;
    this.age=Math.min(1.5,this.age+Math.max(0,Math.min(.1,dt)));
    const p=this.age/1.5,e=p*p*(3-2*p);
    this.opacity=this.to>this.from?e:1-e;
    // Keep the zero-opacity down-step frame in the draw range for one render.
    if(this.age>=1.5)this.finish=true;
  }
  alpha(order:number) {if(order>this.draw)return 0;return this.active&&order>this.low&&order<=this.high?this.opacity:1;}
}

export const COLOUR_HISTORY = 16;
/** Constant-size control history. The GPU uses a seeded .6–1.2s window to
 * ease each particle's own front crossing, including reversals and shifts. */
export class ColourFront {
  readonly history=new Float32Array(COLOUR_HISTORY*4);
  value=0;
  private clock=0;private tick=0;private ready=false;
  private samples=Array.from({length:COLOUR_HISTORY},()=>({time:0,front:0,band:0,strength:0}));
  reset(target:number,band=0,strength=0) {
    this.value=target;this.tick=this.clock;
    this.samples.forEach((s,i)=>Object.assign(s,{time:this.clock-Math.max(0,i-1)*.1,front:target,band,strength}));
    this.ready=true;
  }
  step(target:number,dt:number,band=0,strength=0,snap=false) {
    target=Math.max(0,Math.min(1,target));
    if(!this.ready||snap)this.reset(target,band,strength);
    const elapsed=Math.max(0,Math.min(.1,dt)),oldTime=this.clock,oldValue=this.value;
    this.clock+=elapsed;
    this.value+=Math.max(-elapsed*.6,Math.min(elapsed*.6,target-this.value));
    while(this.clock-this.tick>=.1) {
      this.tick+=.1;
      for(let i=COLOUR_HISTORY-1;i>1;i--)Object.assign(this.samples[i],this.samples[i-1]);
      Object.assign(this.samples[1],{time:this.tick,front:oldValue+(this.value-oldValue)*(elapsed?(this.tick-oldTime)/elapsed:1),band,strength});
    }
    Object.assign(this.samples[0],{time:this.clock,front:this.value,band,strength});
    this.samples.forEach((s,i)=>{const k=i*4;this.history[k]=Math.max(0,this.clock-s.time);this.history[k+1]=s.front;this.history[k+2]=s.band;this.history[k+3]=s.strength;});
  }
}
/** CPU reference of the shader's temporal kernel, for continuity tests. */
export function particleColour(history:Float32Array,threshold:number,duration:number,masks:readonly number[]=[0,0,0]) {
  let sum=0;
  for(let i=0;i<COLOUR_HISTORY-1;i++) {
    const a=history[i*4],b=history[(i+1)*4];
    const span=Math.max(0,Math.min(duration,b)-Math.min(duration,a));
    const front=(history[i*4+1]+history[(i+1)*4+1])/2;
    const t=Math.max(0,Math.min(1,(front-threshold+.02)/.04));
    const band=Math.round(history[i*4+2])-1;
    sum+=span*Math.max(t*t*(3-2*t),(masks[band]??0)*history[i*4+3]);
  }
  const x=Math.max(0,Math.min(1,sum/duration));return x*x*(3-2*x);
}
