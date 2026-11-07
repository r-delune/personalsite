import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEclipse, eclipseAt, createEclipseFrame } from '../src/components/stage/eclipse.ts';

test('eclipse uses the arc peak first and falls back to the loudest point', () => {
  assert.equal(prepareEclipse({ arcPeak: 80, peakAt: 50, duration: 120 })!.peak, 80);
  assert.equal(prepareEclipse({ override: 30, arcPeak: 80, duration: 120 })!.peak, 30);
  const level = new Float32Array(480).map((_, i) => (i === 300 ? 1 : .2));
  assert.equal(prepareEclipse({ level, rateHz: 4, duration: 120 })!.peak, 75);
  assert.equal(prepareEclipse({ duration: 120 }), null);
});

test('envelope builds into the peak, holds, releases, and is clock-pure', () => {
  const plan = prepareEclipse({ arcPeak: 60, duration: 120, bpm: 120 })!; // lead 8 s
  const f = createEclipseFrame();
  assert.equal(eclipseAt(plan, 40, false, f).amount, 0);
  assert.ok(eclipseAt(plan, 56, false, f).amount < .5);
  assert.equal(eclipseAt(plan, 62, false, f).amount, 1);
  assert.equal(eclipseAt(plan, 100, false, f).amount, 0);
  const a = { ...eclipseAt(plan, 60.3, false, createEclipseFrame()) };
  eclipseAt(plan, 10, false, f);
  assert.deepEqual(a, { ...eclipseAt(plan, 60.3, false, createEclipseFrame()) });
  assert.ok(a.bead > .5);
  assert.equal(eclipseAt(plan, 60.3, true, f).bead, 0);
});
