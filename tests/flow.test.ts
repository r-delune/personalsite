import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareFlow, flowAt, flowRate, flowRung, flowVolume } from '../src/components/stage/flow.ts';
const frame = () => ({ clock: 0, rate: 0 });
const ember = { level: Float32Array.from({length: 400}, (_, i) => .5 + .5 * Math.sin(i * .07)), rateHz: 4 };
test('flow prefix is monotonic and seeks reconstruct the same clock', () => {
  const plan = prepareFlow(ember, 99.973, null)!;
  let previous = -1;
  for (let i = 0; i < 6000; i++) {
    const f = flowAt(plan, i / 60, false, false, frame());
    assert(f.clock >= previous); previous = f.clock;
  }
  const at = flowAt(plan, 64.731, false, false, frame());
  flowAt(plan, 3, false, false, frame());
  assert.deepEqual(flowAt(plan, 64.731, false, false, frame()), at);
  assert.equal(flowAt(plan, 200, false, false, frame()).clock, plan.clock.at(-1));
});
test('rate follows both music level and rung, and no arc means rung five', () => {
  assert(flowRate(.8, 1) > flowRate(.2, 1));
  assert(flowRate(.8, 5) > flowRate(.8, 1));
  assert.equal(flowRate(1, 5), 2.2);
  assert.equal(flowRung(null, 10), 5);
  const story = {arc: {}, sections: [{start: 0, rung: 1}, {start: 10, rung: 5}]};
  assert.equal(flowRung(story, 10), 1);
  assert.equal(flowRung(story, 11.5), 3);
  assert.equal(flowRung(story, 13), 5);
});
test('browse halves the clock; reduced motion freezes it and the current rate', () => {
  const plan = prepareFlow(ember, 100, null)!;
  const full = flowAt(plan, 30, false, false, frame()), browse = flowAt(plan, 30, true, false, frame());
  assert.equal(browse.clock, full.clock / 2); assert.equal(browse.rate, full.rate / 2);
  assert.equal(flowAt(plan, 80, false, true, frame()).clock, 0);
  assert.equal(flowAt(plan, 80, false, true, frame()).rate, 0);
});
test('fallback and partial final intervals have finite deterministic integrals', () => {
  const plan = prepareFlow(null, .073, null)!;
  assert(Math.abs(flowAt(plan, .073, false, false, frame()).clock - .073 * .275) < 1e-8);
  assert.equal(prepareFlow(null, 0, null), null);
  assert.equal(prepareFlow(null, Infinity, null), null);
});
test('baked weather is deterministic, bounded, with distinct five- and three-octave channels', () => {
  const a=flowVolume(16),b=flowVolume(16);
  assert.deepEqual(a,b);assert.equal(a.length,16**3*2);
  let differences=0;
  for(let i=0;i<a.length;i+=2){assert(a[i]>=0&&a[i]<=255);if(a[i]!==a[i+1])differences++;}
  assert(differences>16**3/2);
});
