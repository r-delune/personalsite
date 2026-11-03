import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionGlow, surfaceMoment, createSurfaceMoment } from '../src/components/stage/moon-glow.ts';
import type { Storyboard } from '../src/components/stage/storyboard.ts';

const story: Storyboard = {
  version: 1, title: '', artist: '', bpm: null, palette: ['#ffffff', '#ffffff'],
  sections: [
    { start: 0, end: 20, energy: .2, dominant: 'low' },
    { start: 20, end: 40, energy: .8, dominant: 'high' },
    { start: 40, end: 60, energy: .1, dominant: 'low' },
  ],
  shots: [{ at: 0, pose: 0 }, { at: 20, pose: 1 }, { at: 40, pose: 2 }],
};

test('face warmth anticipates a section, peaks at its boundary and releases gently', () => {
  const glow = (t: number) => sectionGlow(story, t, -Infinity);
  assert.equal(glow(0), 0);
  assert.equal(glow(17.2), 0);
  assert.ok(glow(18) > 0 && glow(18) < glow(19));
  assert.ok(glow(19) < glow(20));
  assert.ok(glow(20) > glow(21) && glow(21) > glow(23));
  assert.equal(glow(24.2), 0);
  assert.ok(glow(40) > .6, 'quieter sections also get a warm transition');
  for (let t = 0; t < 60; t += .01) assert.ok(glow(t) >= 0 && glow(t) <= 1);
});

test('seeks suppress passed section glows while preserving future anticipation', () => {
  assert.equal(sectionGlow(story, 21, 21), 0);
  assert.equal(sectionGlow(story, 20, 20), 0);
  assert.ok(sectionGlow(story, 39, 21) > 0);
  assert.equal(sectionGlow(null, 20, -Infinity), 0);
});

test('ordinary early sections stay free of amber; later breaks allow Earth and complementary cohorts', () => {
  const out = createSurfaceMoment();
  assert.equal(surfaceMoment(story, 22, -Infinity, out), out, 'reuse the frame object');
  assert.equal(out.amber, 0);
  assert.equal(out.earth, 0);
  surfaceMoment(story, 44, -Infinity, out);
  assert.ok(out.amber > .5 && out.earth > .8 && out.complement > .5);
  surfaceMoment(story, 59, -Infinity, out);
  assert.equal(out.amber, 0);
  assert.equal(out.earth, 0);
  surfaceMoment(story, 44, 44, out);
  assert.deepEqual(out, createSurfaceMoment(), 'no dramatic effect replayed on seek');
  surfaceMoment(null, 44, -Infinity, out);
  assert.deepEqual(out, createSurfaceMoment());
});

test('mix drop markers support occasional Earth moments even in a single-section score', () => {
  const mix: Storyboard = { ...story, sections: [{start:0,end:180,energy:.5,dominant:'mid'}], shots:[{at:0,pose:0}],
    markers: [30,90].map(at => ({time:at,at,source:'score',minor:false,kind:'drop',strength:1,band:'low',from:'mid'})) };
  const out = createSurfaceMoment();
  surfaceMoment(mix, 34, -Infinity, out);
  assert.ok(out.amber > .7 && out.complement > .7);
  assert.equal(out.earth, 0, 'Earth stays occasional');
  surfaceMoment(mix, 94, -Infinity, out);
  assert.ok(out.earth > .9);
  surfaceMoment(mix, 110, -Infinity, out);
  assert.deepEqual(out, createSurfaceMoment());
});
