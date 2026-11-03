import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { prepareHits, hitAt, createHitFrame, commitCurve, hitMotion, FULL_TIER, MEDIUM_TIER, HIT } from '../src/components/stage/section-hits.ts';
import { prepareDirector, directorAt, createDirectorFrame } from '../src/components/stage/director.ts';
import { validStoryboard, type Storyboard } from '../src/components/stage/storyboard.ts';
// @ts-ignore plain ESM build script
import { onsetFlux, refineFromFlux, scoreChange, computeHits, applyHits, hitAmplitude as buildAmplitude, FULL_TIER as BUILD_FULL, MEDIUM_TIER as BUILD_MEDIUM } from '../scripts/section-hits.mjs';
import { hitAmplitude } from '../src/components/stage/section-hits.ts';

const story = (hits?: number[][]): Storyboard => ({ version: 1, title: 'T', artist: 'Roam', bpm: 120, beatStartAtSec: 0, beatSource: 'metadata', palette: ['#abcdef', '#fedcba'],
  sections: [{ start: 0, end: 40, energy: .2, dominant: 'mid', character: 'still', texture: [.15, .05, .55, .35, .2], act: 'intro' }, { start: 40, end: 100, energy: .8, dominant: 'high', character: 'driving', texture: [.75, .7, .15, .3, .5], act: 'peak' }],
  shots: [{ at: 0, pose: 0 }, { at: 40, pose: 1 }], markers: [], ...(hits ? { hits } : {}) });

/** Synthetic audio: quiet noise, with clicks at known times. */
function clicks(times: number[], seconds = 6, sr = 22050) {
  const pcm = new Float32Array(seconds * sr);
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < pcm.length; i++) pcm[i] = rnd() * .01;
  for (const t of times) { const s = Math.round(t * sr); for (let i = 0; i < 400 && s + i < pcm.length; i++) pcm[s + i] += Math.sin(i * .9) * Math.exp(-i / 80) + rnd() * Math.exp(-i / 60); }
  return pcm;
}

test('build and runtime tiers agree', () => {
  assert.equal(BUILD_FULL, FULL_TIER); assert.equal(BUILD_MEDIUM, MEDIUM_TIER);
  assert.equal(buildAmplitude(.7, .6), hitAmplitude(.7, .6));
});

test('onset refinement finds a clearly offset hit, keeps the original when nothing is clear', () => {
  const { flux, rate, offset } = onsetFlux(clicks([3.18]));
  const r = refineFromFlux(flux, rate, 3.0, null, offset);
  assert.ok(Math.abs(r.at - 3.18) <= .03, `refined ${r.at}`); assert.ok(r.conf > .4);
  const quiet = onsetFlux(clicks([]));
  assert.deepEqual(refineFromFlux(quiet.flux, quiet.rate, 3.0, null, quiet.offset), { at: 3.0, conf: .3 });
  // Never more than 0.5 s, and a trusted beat grid snaps within 60 ms.
  const far = onsetFlux(clicks([3.9]));
  assert.ok(Math.abs(refineFromFlux(far.flux, far.rate, 3.0, null, far.offset).at - 3.0) <= .5);
  const g = onsetFlux(clicks([3.03]));
  assert.equal(refineFromFlux(g.flux, g.rate, 3.0, { bpm: 120, origin: 0, trusted: true }, g.offset).at, 3.0);
});

test('magnitude and direction from the score', () => {
  const energy = [...Array(160).fill(40), ...Array(160).fill(200)], high = [...Array(160).fill(30), ...Array(160).fill(150)];
  const score = { rateHz: 4, data: { energy, high, low: energy, mid: energy } };
  const up = scoreChange(score, 40); assert.equal(up.dir, 1); assert.ok(up.mag > .7);
  const flat = scoreChange(score, 10); assert.equal(flat.dir, 0); assert.ok(flat.mag < .1);
  const down = scoreChange({ ...score, data: { ...score.data, energy: [...energy].reverse(), high: [...high].reverse() } }, 40);
  assert.equal(down.dir, -1);
  assert.ok(scoreChange(score, 40, true).mag <= .6, 'quiet tracks are capped');
  const s = story(); const hits = computeHits(s, { ...score, boundaries: [20, 40.25, 70] });
  assert.equal(hits.filter((h: number[]) => h[5] === 1).length, 1, 'one section hit');
  assert.ok(!hits.some((h: number[]) => !h[5] && Math.abs(h[0] - 40) < 4), 'score boundaries near a section merge into it');
  applyHits(s, hits); assert.ok(validStoryboard(s));
});

test('applyHits moves a section start and its shot onto a refined hit', () => {
  const s = story(); applyHits(s, [[40.19, .8, 1, .9, 1, 1]]);
  assert.equal(s.sections[1].start, 40.19); assert.equal(s.sections[0].end, 40.19); assert.equal(s.shots[1].at, 40.19);
});

test('envelope: inhale, strike on the beat, long settle; pure and seek deterministic', () => {
  const plan = prepareHits(story([[40, .9, 1, 1, 1, 1]])), f = createHitFrame(), g = createHitFrame();
  assert.equal(hitAt(plan, 38.5, false, f).inhale, 0);
  assert.ok(hitAt(plan, 39.9, false, f).inhale > hitAt(plan, 39.3, false, g).inhale);
  assert.equal(hitAt(plan, 40, false, f).strike, 0);
  assert.ok(hitAt(plan, 40 + HIT.attack, false, f).strike > .85);
  assert.ok(hitAt(plan, 40.6, false, f).strike < .5 && f.settle > .5);
  assert.equal(hitAt(plan, 40 + HIT.strikeEnd, false, f).strike, 0);
  assert.equal(hitAt(plan, 44, false, f).settle, 0);
  hitAt(plan, 40.2, false, f); hitAt(plan, 70, false, g); hitAt(plan, 40.2, false, g);
  assert.deepEqual(f, g);
  assert.equal(f.camera, 1);
});

test('seek suppresses a hit already under way, never replays it', () => {
  const plan = prepareHits(story([[40, .9, 1, 1, 1, 1]])), f = hitAt(plan, 40.2, false, createHitFrame(), 40.1);
  assert.equal(f.strike, 0); assert.equal(f.settle, 0);
  assert.equal(hitAt(plan, 39.9, false, createHitFrame(), 39.5).inhale, 0, 'no partial inhale after a seek into it');
});

test('down hits hush; tiers, cooldown and reduced motion', () => {
  const plan = prepareHits(story([[20, .9, -1, 1, 1, 1], [24, .95, 1, 1, 1, 0], [40, .1, 0, .6, 1, 1]]));
  const hush = hitAt(plan, 20.5, false, createHitFrame());
  assert.equal(hush.inhale, 0); assert.ok(hitMotion(hush) < .6, 'motion drops in the hush');
  assert.ok(plan.amp[1] < FULL_TIER, 'second full hit within 8 s drops a tier');
  assert.equal(plan.camera[0], 0, 'no camera push on a down hit'); assert.ok(plan.camera[1] < 1, 'demoted hit gets a smaller push');
  assert.ok(plan.amp[2] < MEDIUM_TIER, 'small changes whisper');
  const r = hitAt(plan, 24.1, true, createHitFrame());
  assert.equal(r.inhale, 0); assert.equal(r.settle, 0); assert.equal(r.camera, 0); assert.ok(r.strike > 0 && r.strike <= .5);
});

test('director commits section texture on the hit instead of a centred crossfade', () => {
  const plain = prepareDirector(story()), hit = prepareDirector(story([[40, .9, 1, 1, 1, 1]]));
  const a = directorAt(plain, 40.2, false, createDirectorFrame()).texture[0], b = directorAt(hit, 40.2, false, createDirectorFrame()).texture[0];
  assert.ok(b - .15 > (a - .15) * 3, `committed ${b} vs crossfade ${a}`);
  assert.ok(commitCurve(HIT.commitAttack, 6) >= .69 && commitCurve(0, 6) === 0 && commitCurve(20, 6) === 1);
  // Accents within 2 s of a hit merge into it; landing gusts too.
  const s = story([[40, .9, 1, 1, 1, 1]]);
  s.markers = [{ time: 41, at: 41, source: 'score', minor: false, kind: 'arrival', strength: 1, band: 'high', from: 'mid', moment: 'entry', confidence: 1 }];
  assert.equal(prepareDirector(s).windows.filter(w => w.kind === 0).length, 0);
});

test('published storyboards with hits validate and stay under 6 KiB', () => {
  for (const f of readdirSync('public/data/storyboards')) {
    const raw = readFileSync(`public/data/storyboards/${f}`, 'utf8');
    assert.ok(Buffer.byteLength(raw) < 6144, f);
    assert.ok(validStoryboard(JSON.parse(raw)), f);
  }
  const bad = story([[40, 2, 1, 1, 1, 1]]); assert.equal(validStoryboard(bad), false);
});
