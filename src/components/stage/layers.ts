import { approach } from './coupling.ts';

export const LAYER_NAMES = ['bass', 'drums', 'pads', 'lead', 'air', 'brightness'] as const;
export type LayerName = typeof LAYER_NAMES[number];
export interface InstrumentLayers {
  version: 1;
  source: 'auto' | 'stems';
  rateHz: 10;
  bass: number[]; drums: number[]; pads: number[]; lead: number[];
  air: number[]; brightness: number[];
  onsets: [number, number][];
  beat: {bpm: number | null; startSec: number | null; confidence: number};
}
export function validLayers(value: unknown, duration?: number): value is InstrumentLayers {
  const l = value as InstrumentLayers;
  if (!l || l.version !== 1 || l.rateHz !== 10 || !['auto', 'stems'].includes(l.source)) return false;
  const n = l.bass?.length;
  if (!n || (duration !== undefined && Math.abs(n / 10 - duration) > 2)) return false;
  return LAYER_NAMES.every(k => Array.isArray(l[k]) && l[k].length === n && l[k].every(v => Number.isInteger(v) && v >= 0 && v <= 255))
    && Array.isArray(l.onsets) && l.onsets.every((o, i, all) => Array.isArray(o) && o.length === 2 && Number.isFinite(o[0]) && o[0] >= 0 && o[0] <= n / 10 && Number.isInteger(o[1]) && o[1] >= 0 && o[1] <= 255 && (i === 0 || o[0] >= all[i - 1][0]))
    && !!l.beat && (l.beat.bpm === null || (Number.isFinite(l.beat.bpm) && l.beat.bpm > 0))
    && (l.beat.startSec === null || Number.isFinite(l.beat.startSec))
    && Number.isFinite(l.beat.confidence) && l.beat.confidence >= 0 && l.beat.confidence <= 1;
}
export function sampleLayer(series: readonly number[], position: number, rateHz = 10) {
  const x = Math.max(0, position) * rateHz, i = Math.floor(x);
  if (i >= series.length) return 0;
  return (series[i] + ((series[i + 1] ?? series[i]) - series[i]) * (x - i)) / 255;
}
/** Four independent onset envelopes keep repeated hits from replacing a glint
 * mid-fade. All work here is per control series/event, never per particle. */
export class LayerEnvelopes {
  values: Record<LayerName, number> = {bass: 0, drums: 0, pads: 0, lead: 0, air: 0, brightness: 0};
  mix = 0;
  events = Array.from({length: 4}, () => ({age: -1, strength: 0, seed: 0}));
  private previous = -1;
  seek(position: number) {
    this.previous = position;
    this.events.forEach(e => {e.age = -1; e.strength = 0;});
  }
  step(layers: InstrumentLayers | null, position: number, dt: number, playing: boolean, hold = false, profile: 'gentle'|'standard'|'driving' = 'standard') {
    if (hold) return;
    this.mix = approach(this.mix, layers ? 1 : 0, dt, .6);
    for (const k of LAYER_NAMES) {
      const raw = layers && playing ? sampleLayer(layers[k], position) : 0;
      const target = Math.min(1,raw*(profile==='gentle'?.75:profile==='driving'?1.1:1));
      const attack = profile==='gentle'?.12:profile==='driving'?.06:k === 'drums' ? .06 : k === 'pads' ? .12 : .1;
      const release = k === 'drums' ? .6 : k === 'pads' ? .85 : .7;
      this.values[k] = approach(this.values[k], target, dt, target > this.values[k] ? attack : release);
    }
    for (const event of this.events) if (event.age >= 0) {
      event.age += dt;
      if (event.age >= 1.5) event.age = -1;
    }
    if (layers && playing && this.previous >= 0 && position > this.previous && position - this.previous <= .75 + dt * 1.5) {
      // Binary search avoids scanning a whole mix's transient list each frame.
      let a = 0, b = layers.onsets.length;
      while (a < b) {const i = (a + b) >>> 1; if (layers.onsets[i][0] <= this.previous) a = i + 1; else b = i;}
      for (let i = a; i < layers.onsets.length && layers.onsets[i][0] <= position; i++) {
        const slot = this.events.find(e => e.age < 0);
        if (!slot) break;
        const [at, strength] = layers.onsets[i];
        slot.age = 0;
        slot.strength = strength / 255 * sampleLayer(layers.drums, at);
        slot.seed = (i + 1) * .61803398875 % 1;
      }
    }
    this.previous = position;
  }
}
