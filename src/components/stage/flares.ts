import { hitAmplitude } from './section-hits.ts';
/**
 * Plan H technique 3 — Flares: matter bursting out from the sides of the globe, getting
 * trippier as the song goes. Everything here is precomputed once per item, so any playback
 * time maps to exactly one frame (seeks included). The shader owns the paths; this module
 * owns *when* and *where*: a ratcheting trip level and twelve burst slots of launch windows.
 *
 * Stop 1 (review): prominences and branching ejections (trip ≤ .5). Spirals and the Julia
 * bloom come after Brian's go-ahead.
 */
export const FLARE_SLOTS = 12, FLARE_PRE = .35, FLARE_POST = .5, TRIP_HZ = 10;
const INACTIVE = -99;
type Section = { start: number; end: number; energy: number; rung?: number; break?: boolean; act?: string; character?: string };
export type FlareStory = { arc?: { peak?: number } | null; peakAt?: number; bpm?: number; beatStartAtSec?: number; hits?: number[][]; sections: Section[] } | null;
type Slot = { at: number[]; life: number[]; phi: number[]; energy: number[]; eject: number[]; depth: number[]; heavy: number[]; seed: number[] };
export type FlarePlan = { trip: Float32Array; duration: number; slots: Slot[]; launches: number } | null;
export type FlareOptions = { level?: Float32Array | null; rateHz?: number; tripMax?: number | null; tripOverride?: number | null; bpm?: number | null; beatStart?: number | null };

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const between = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const levelAt = (o: FlareOptions, t: number) => {
  if (!o.level || !o.rateHz) return .5;
  const x = clamp(t * o.rateHz, 0, o.level.length - 1), i = Math.floor(x), f = x - i;
  return o.level[i] * (1 - f) + o.level[Math.min(i + 1, o.level.length - 1)] * f;
};

/** Rung per section: authored when the arc exists, otherwise from relative section energy. */
function rungs(story: NonNullable<FlareStory>) {
  const e = story.sections.map(s => s.energy), lo = Math.min(...e), hi = Math.max(...e);
  return story.sections.map(s => s.rung ?? (story.arc ? 1 : 1 + 4 * (hi > lo ? (s.energy - lo) / (hi - lo) : .5)));
}
const sectionIndex = (sections: Section[], t: number) => { let i = 0; while (i + 1 < sections.length && t >= sections[i + 1].start) i++; return i; };

/** The trip level: climbs with rung and progress toward the peak, never falls on its own. */
export function tripCurve(story: FlareStory, duration: number, o: FlareOptions = {}) {
  const n = Math.max(2, Math.ceil(duration * TRIP_HZ) + 1), trip = new Float32Array(n), dt = 1 / TRIP_HZ;
  if (Number.isFinite(o.tripOverride)) return trip.fill(clamp(o.tripOverride!, 0, o.tripMax ?? 1));
  const sections = story?.sections?.length ? story.sections : [{ start: 0, end: duration, energy: .5 }];
  const rung = story?.sections?.length ? rungs(story) : [3];
  const peak = [story?.arc?.peak, story?.peakAt].find(v => Number.isFinite(v) && v! > 0 && v! < duration) ?? .75 * duration;
  const quiet = !sections.some(s => s.character === 'driving');
  const outroAt = sections.find((s, i) => s.act === 'outro' && i > 0)?.start ?? Infinity;
  const rise = 1 - Math.exp(-dt / 3);
  let held = 0, eased = 0, mult = 1, atOutro = -1;
  for (let i = 0; i < n; i++) {
    const t = Math.min(duration, i * dt), k = sectionIndex(sections, t), s = sections[k];
    const q = k ? smooth((t - s.start) / 3) : 1, r = rung[Math.max(0, k - 1)] * (1 - q) + rung[k] * q;
    const raw = .55 * (r - 1) / 4 + .45 * clamp(t / peak);
    held = Math.max(held, raw);
    eased += (held - eased) * rise;            // eases up toward the running maximum; never down
    const goal = s.break ? .4 : 1;              // a break pauses the trip, it isn't lost
    mult += (goal - mult) * (1 - Math.exp(-dt / (goal < mult ? 1 : 4 / 3)));
    let v = eased * mult;
    if (t >= outroAt) {                         // the outro unwinds toward half
      if (atOutro < 0) atOutro = v;
      const p = clamp((t - outroAt) / Math.max(1, duration - outroAt));
      v = Math.min(v, atOutro + (Math.min(atOutro, .5) - atOutro) * smooth(p));
    }
    trip[i] = Math.min(v, quiet ? .55 : 1, o.tripMax ?? 1);
  }
  return trip;
}
export const tripAt = (plan: FlarePlan, t: number) => {
  if (!plan) return 0;
  const x = clamp(t * TRIP_HZ, 0, plan.trip.length - 1), i = Math.floor(x), f = x - i;
  return plan.trip[i] * (1 - f) + plan.trip[Math.min(i + 1, plan.trip.length - 1)] * f;
};

/** Launch moments: hits, section entries and a bar pulse that quickens with the trip. */
function launchEvents(story: FlareStory, duration: number, trip: Float32Array, o: FlareOptions) {
  const ev: { t: number; amp: number }[] = [];
  for (const h of story?.hits ?? []) { const amp = hitAmplitude(h[1], h[3]); if (amp >= .08 && h[0] > 1) ev.push({ t: h[0], amp }); }
  for (const s of (story?.sections ?? []).slice(1)) ev.push({ t: s.start, amp: .6 });
  const bpm = o.bpm ?? story?.bpm, start = o.beatStart ?? story?.beatStartAtSec ?? 0;
  if (bpm && bpm > 0) {
    const bar = 240 / bpm;
    for (let b = 0, t = start; t < duration - 3; b++, t = start + b * bar) {
      if (t < 2) continue;
      const tr = trip[Math.min(trip.length - 1, Math.round(t * TRIP_HZ))], lvl = levelAt(o, t);
      if (tr >= .25 ? b % 4 === 0 && lvl > .55 : b % 8 === 0 && lvl > .3) ev.push({ t, amp: .3 + .3 * lvl });
    }
  }
  ev.sort((a, b) => a.t - b.t);
  const merged: typeof ev = [];
  for (const e of ev) { const last = merged.at(-1); if (last && e.t - last.t < .4) last.amp = Math.max(last.amp, e.amp); else if (e.t < duration - 2) merged.push({ ...e }); }
  return merged;
}

export function prepareFlares(story: FlareStory, duration: number, o: FlareOptions = {}): FlarePlan {
  if (!(duration > 10)) return null;
  const trip = tripCurve(story, duration, o), events = launchEvents(story, duration, trip, o);
  const rand = rng(Math.round(duration * 1000) ^ 0x5f1a);
  const slots: Slot[] = Array.from({ length: FLARE_SLOTS }, () => ({ at: [], life: [], phi: [], energy: [], eject: [], depth: [], heavy: [], seed: [] }));
  const free = new Float64Array(FLARE_SLOTS).fill(-Infinity);
  let side = 0, launches = 0;
  for (const e of events) {
    const tr = trip[Math.min(trip.length - 1, Math.round(e.t * TRIP_HZ))], lvl = levelAt(o, e.t);
    const count = 1 + Math.round(between(tr, .15, .5) * 2 * (.5 + .5 * clamp(e.amp)));
    for (let j = 0; j < count; j++) {
      const at = e.t + j * .12, energy = clamp(.3 + .7 * Math.max(lvl, e.amp));
      const eject = between(tr, .2, .32), heavy = clamp(rand() * .6 + .4 * lvl);
      const life = (3.4 + 1.6 * energy) * (1 - eject) + (2.6 + 1.4 * energy + .8 * heavy) * eject;
      let slot = -1;                             // the slot free longest, if any is free by the pre-roll
      for (let s = 0; s < FLARE_SLOTS; s++) if (free[s] <= at - FLARE_PRE && (slot < 0 || free[s] < free[slot])) slot = s;
      if (slot < 0) continue;
      const left = side++ % 2 === 1, jitter = (rand() - .5) * 1.22;  // ±35° of horizontal
      const S = slots[slot];
      S.at.push(at); S.life.push(life); S.phi.push((left ? Math.PI : 0) + jitter); S.energy.push(energy);
      S.eject.push(eject); S.depth.push(eject > 0 ? 1 + clamp((tr - .25) / .25) : 0); S.heavy.push(heavy); S.seed.push(rand());
      free[slot] = at + life + FLARE_POST; launches++;
    }
  }
  return { trip, duration, slots, launches };
}

/** Writes 12 × (age, life, phi, energy) and 12 × (eject, depth, heavy, seed); age −99 = idle. */
export function flaresAt(plan: FlarePlan, t: number, a: Float32Array, b: Float32Array) {
  for (let s = 0; s < FLARE_SLOTS; s++) {
    a[s * 4] = INACTIVE; a[s * 4 + 1] = 1; a[s * 4 + 2] = 0; a[s * 4 + 3] = 0; b.fill(0, s * 4, s * 4 + 4);
    const S = plan?.slots[s]; if (!S || !S.at.length) continue;
    let lo = 0, hi = S.at.length;                // last launch whose pre-roll has begun
    while (lo < hi) { const m = (lo + hi) >>> 1; if (S.at[m] - FLARE_PRE <= t) lo = m + 1; else hi = m; }
    const i = lo - 1; if (i < 0) continue;
    const age = t - S.at[i]; if (age >= S.life[i] + FLARE_POST) continue;
    a.set([age, S.life[i], S.phi[i], S.energy[i]], s * 4); b.set([S.eject[i], S.depth[i], S.heavy[i], S.seed[i]], s * 4);
  }
}
