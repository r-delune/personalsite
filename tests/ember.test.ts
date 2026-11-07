import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEmber, emberAt, createEmberFrame } from '../src/components/stage/ember.ts';

const quietThenLoud = Array.from({ length: 240 }, (_, i) => (i < 120 ? .1 : .9));

test('ember level rises fast, falls slowly, and is normalised per track', () => {
  const plan = prepareEmber(quietThenLoud, 4)!;
  const f = createEmberFrame();
  assert.ok(emberAt(plan, 20, 0, 0, 1, false, f).level < .05);
  const rise = emberAt(plan, 31, 0, 0, 1, false, f).level; // 1 s after the loud entry
  assert.ok(rise > .6, `rise ${rise}`);
  const quiet = prepareEmber(Array.from({ length: 240 }, (_, i) => (i < 120 ? .9 : .1)), 4)!;
  const tail = emberAt(quiet, 31, 0, 0, 1, false, f).level; // 1 s after the drop
  assert.ok(tail > .5, `slow release ${tail}`);
});

test('ember is clock-pure and deterministic for seeks', () => {
  const plan = prepareEmber(quietThenLoud, 4);
  const a = { ...emberAt(plan, 47.3, .25, 11, .8, false, createEmberFrame()) };
  emberAt(plan, 5, .9, 2, .8, false, createEmberFrame());
  const b = emberAt(plan, 47.3, .25, 11, .8, false, createEmberFrame());
  assert.deepEqual(a, { ...b });
});

test('breath swells over two bars, deeper when loud, and holds still in reduced motion', () => {
  const plan = prepareEmber(quietThenLoud, 4);
  const f = createEmberFrame();
  const loudTop = emberAt(plan, 50, 0, 1, 1, false, f).breath; // phase .5 of the two-bar cycle
  const loudLow = emberAt(plan, 50, 0, 0, 1, false, f).breath;
  assert.ok(loudTop - loudLow > .8, `${loudTop} ${loudLow}`);
  assert.equal(emberAt(plan, 50, 0, 1, 1, true, f).breath, .5);
});

test('no score or no strength means no ember', () => {
  const f = createEmberFrame();
  assert.equal(emberAt(prepareEmber(null, 4), 10, 0, 0, 1, false, f).amount, 0);
  assert.equal(emberAt(prepareEmber(quietThenLoud, 4), 10, 0, 0, 0, false, f).amount, 0);
});

test('ember colour pulls a cool key toward amber, and pull 0 keeps the palette hue', async () => {
  const { emberColour } = await import('../src/components/stage/ember.ts');
  const out = { r: 0, g: 0, b: 0, set(r: number, g: number, b: number) { this.r = r; this.g = g; this.b = b; } };
  emberColour({ x: .1, y: .45, z: .45 }, .75, .5, out); // teal key
  assert.ok(out.r > out.b && out.r > out.g * .9, `warm ${out.r} ${out.g} ${out.b}`);
  emberColour({ x: .1, y: .45, z: .45 }, 0, .5, out);
  assert.ok(out.b > out.r, `palette hue kept ${out.r} ${out.b}`);
  for (const v of [out.r, out.g, out.b]) assert.ok(v >= 0 && v <= 1);
});
