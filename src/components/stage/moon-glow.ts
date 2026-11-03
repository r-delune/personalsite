import type { Storyboard } from './storyboard.ts';

const ease = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};

/** A slow breath around each section boundary, reconstructed from the audio
 * clock. Seeking into a release never fires a new transition. */
export function sectionGlow(story: Storyboard | null, position: number, suppressedAt: number) {
  let glow = 0;
  for (let i = 1; story && i < story.sections.length; i++) {
    const at = story.sections[i].start;
    const age = position - at;
    if (at <= suppressedAt || age < -2.8 || age > 4.2) continue;
    const strength = .65 + .35 * Math.abs(story.sections[i].energy - story.sections[i - 1].energy);
    const envelope = age < 0 ? ease(1 + age / 2.8) : 1 - ease(age / 4.2);
    glow = Math.max(glow, strength * envelope);
  }
  return glow;
}

export const createSurfaceMoment = () => ({ amber: 0, earth: 0, complement: 0 });

/** Sparse, clock-based variations. Ordinary passages remain particle-led;
 * warm washes belong to breaks and later sections, Earth to occasional breaks.
 * The output is reused by the renderer, with no per-particle CPU updates. */
export function surfaceMoment(story: Storyboard | null, position: number, suppressedAt: number, out: ReturnType<typeof createSurfaceMoment>) {
  out.amber = out.earth = out.complement = 0;
  if (!story) return out;
  const duration = story.sections[story.sections.length - 1].end;
  for (let i = 1; i < story.sections.length; i++) {
    const section = story.sections[i], previous = story.sections[i - 1];
    const age = position - section.start;
    const span = Math.min(18, section.end - section.start);
    if (section.start <= suppressedAt || age < -2.8 || age > span) continue;
    const breath = ease((age + 2.8) / 3.8) * (1 - ease((age - span * .55) / Math.max(1, span * .45)));
    const isBreak = section.energy < previous.energy - .12;
    const later = section.start / duration > .55;
    out.amber = Math.max(out.amber, breath * (isBreak ? .75 : later ? .32 : 0));
    out.complement = Math.max(out.complement, breath * (isBreak ? .7 : i % 3 === 2 ? .35 : 0));
    if ((isBreak || later) && i % 3 === 2) out.earth = Math.max(out.earth, breath);
  }
  // Mixes can encode their breaks as markers within a single broad section.
  let breaks = 0;
  for (const marker of story.markers ?? []) {
    if (marker.kind !== 'drop' || marker.minor) continue;
    breaks++;
    const age = position - marker.at;
    if (marker.at <= suppressedAt || age < -2 || age > 16) continue;
    const breath = ease((age + 2) / 3.5) * (1 - ease((age - 8) / 8)) * marker.strength;
    out.amber = Math.max(out.amber, breath * .8);
    out.complement = Math.max(out.complement, breath * .75);
    if (breaks % 2 === 0) out.earth = Math.max(out.earth, breath);
  }
  return out;
}
