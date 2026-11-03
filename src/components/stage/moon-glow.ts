import type { HitFrame } from './section-hits.ts';
/** Thin adapter: the section hit owns approach, landing and release. */
export const sectionGlow=(hit:HitFrame)=>Math.max(hit.inhale,hit.strike,hit.settle*.35);
