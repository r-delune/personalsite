import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareFlares, flaresAt, tripCurve, tripAt, FLARE_SLOTS, FLARE_PRE, FLARE_POST, TRIP_HZ } from '../src/components/stage/flares.ts';

const sections = [
  { start: 0, end: 30, energy: .2, rung: 1, act: 'intro' },
  { start: 30, end: 60, energy: .5, rung: 3, character: 'driving' },
  { start: 60, end: 70, energy: .3, rung: 2, break: true },
  { start: 70, end: 100, energy: .9, rung: 5 },
  { start: 100, end: 120, energy: .3, rung: 2, act: 'outro' },
];
const story = { arc: { peak: 80 }, bpm: 120, beatStartAtSec: 0, hits: [[30, .8, 1, .9], [70, .9, 1, 1], [80, 1, 1, 1]], sections };
const level = Float32Array.from({ length: 480 }, (_, i) => .4 + .4 * Math.sin(i * .05) ** 2);
const opts = { level, rateHz: 4 };
const at = (trip: Float32Array, t: number) => trip[Math.round(t * TRIP_HZ)];

test('trip only climbs outside breaks and the outro', () => {
  const trip = tripCurve(story, 120, opts);
  for (let i = 1; i < trip.length; i++) {
    const t = i / TRIP_HZ, s = sections.find(x => t >= x.start && t < x.end) ?? sections.at(-1)!;
    if (!s.break && t < 60 || t > 75 && t < 100) assert(trip[i] >= trip[i - 1] - 1e-6, `fell at ${t}`);
  }
  assert(at(trip, 25) < .3 && at(trip, 95) > .8);
});
test('a break dips the trip and it recovers afterwards', () => {
  const trip = tripCurve(story, 120, opts);
  assert(at(trip, 68) < at(trip, 58) * .6);
  assert(at(trip, 78) > at(trip, 58));
});
test('the outro unwinds toward half; quiet tracks cap; trip-max and override clamp', () => {
  const trip = tripCurve(story, 120, opts);
  assert(at(trip, 119.9) <= .505 && at(trip, 95) > .8);
  const quiet = { ...story, sections: sections.map(s => ({ ...s, character: undefined })) };
  assert(Math.max(...tripCurve(quiet, 120, opts)) <= .55 + 1e-6);
  assert(Math.max(...tripCurve(story, 120, { ...opts, tripMax: .5 })) <= .5 + 1e-6);
  assert(tripCurve(story, 120, { tripOverride: .3 }).every(v => Math.abs(v - .3) < 1e-6));
});
test('no arc: rung follows relative section energy, so the trip still climbs', () => {
  const trip = tripCurve({ ...story, arc: null, sections: sections.map(({ rung, ...s }) => s) }, 120, opts);
  assert(at(trip, 20) < at(trip, 90));
});
test('slots never overlap and launches start as prominences, open into ejections', () => {
  const plan = prepareFlares(story, 120, opts)!;
  assert(plan.launches > 10);
  for (const S of plan.slots) for (let i = 1; i < S.at.length; i++)
    assert(S.at[i] - FLARE_PRE >= S.at[i - 1] + S.life[i - 1] + FLARE_POST - 1e-9);
  const first = Math.min(...plan.slots.flatMap(s => s.at)), firstSlot = plan.slots.find(s => s.at.includes(first))!;
  assert.equal(firstSlot.eject[firstSlot.at.indexOf(first)], 0);
  assert(plan.slots.some(s => s.eject.some(e => e > .9)));
  const sides = plan.slots.flatMap(s => s.phi.map(p => Math.cos(p) > 0));
  assert(sides.includes(true) && sides.includes(false));
});
test('frames are a pure function of time (seek determinism)', () => {
  const plan = prepareFlares(story, 120, opts)!;
  const a1 = new Float32Array(FLARE_SLOTS * 4), b1 = new Float32Array(FLARE_SLOTS * 4);
  const a2 = new Float32Array(FLARE_SLOTS * 4), b2 = new Float32Array(FLARE_SLOTS * 4);
  flaresAt(plan, 81.37, a1, b1); flaresAt(plan, 12, a2, b2); flaresAt(plan, 81.37, a2, b2);
  assert.deepEqual(a1, a2); assert.deepEqual(b1, b2);
  let active = 0; for (let s = 0; s < FLARE_SLOTS; s++) if (a1[s * 4] > -FLARE_PRE) active++;
  assert(active > 0);
});
test('null and tiny inputs are safe', () => {
  assert.equal(prepareFlares(story, 5, opts), null);
  const a = new Float32Array(48), b = new Float32Array(48); flaresAt(null, 3, a, b);
  assert(a[0] === -99); assert.equal(tripAt(null, 3), 0);
  assert(prepareFlares(null, 60, {})!.trip.length > 0);
});
