import test from "node:test";
import assert from "node:assert/strict";
import {
  PlayingPresence, beatGrid, tempoProfile, tempoBreath, PhaseEnvelopes, QualityGovernor, activeBoundaries, crossedBoundary, macroEnvelope,
  musicalGains, scoreMatchesDuration, lunarPhase, moonLightZ, poseFor, rippleBudget, sampleEnvelope, sectionEaseSeconds, seeded, hashString,
} from "../src/components/stage/coupling.ts";
import { CAPS, VARIANTS } from "../src/components/stage/params.ts";

test("musical gains never exceed the locked caps for any variant", () => {
  for (const v of Object.values(VARIANTS)) {
    const g = musicalGains(v.params, { breath: 1, arc: 1, high: 1, low: 1, playing: 1 }, v.atmosphereCap);
    assert.ok(g.drift <= 1 + CAPS.drift + 1e-9);
    assert.ok(g.rim <= 1 + CAPS.rim + 1e-9);
    assert.ok(g.sparkle <= 1 + CAPS.sparkle + 1e-9);
    assert.ok(g.atmosphere <= 1 + v.atmosphereCap + 1e-9);
    assert.ok(rippleBudget(g.rim) >= 0);
    const idle = musicalGains(v.params, { breath: 0, arc: 0, high: 0, low: 0, playing: 0 });
    assert.equal(idle.drift, 1);
    assert.equal(idle.rim, 1);
  }
});

test("colour blooms on play within ~3 s and recedes on pause", () => {
  const env = new PhaseEnvelopes(0.1);
  for (let t = 0; t < 3; t += 1 / 60) env.step(1 / 60, "playing", t);
  assert.ok(env.colour > 0.9, `colour ${env.colour}`);
  env.step(1 / 60, "buffering", 0);
  const held = env.coupling;
  for (let t = 0; t < 2; t += 1 / 60) env.step(1 / 60, "buffering", t);
  assert.equal(env.coupling, held);
  for (let t = 0; t < 6; t += 1 / 60) env.step(1 / 60, "paused", t);
  assert.ok(env.colour < 0.2 && env.coupling < 0.01 && env.dim < 0.95);
});

test("loading inhale returns to idle after ~3 s", () => {
  const env = new PhaseEnvelopes(0.1);
  for (let t = 0; t < 2; t += 1 / 60) env.step(1 / 60, "loading", t);
  assert.ok(env.inhale > 0.9);
  for (let t = 3; t < 6; t += 1 / 60) env.step(1 / 60, "loading", t);
  assert.ok(env.inhale < 0.05);
});

test("macro envelope is normalised, smooth and deterministic for position", () => {
  const energy = Array.from({ length: 4 * 600 }, (_, i) => Math.round(128 + 120 * Math.sin(i / 4 / 120)));
  const env = macroEnvelope(energy, 4);
  assert.equal(env.length, 600);
  assert.ok(Math.max(...env) === 1 && Math.min(...env) === 0);
  assert.equal(sampleEnvelope(env, 123.4), sampleEnvelope(env, 123.4));
  for (let i = 1; i < env.length; i++) assert.ok(Math.abs(env[i] - env[i - 1]) < 0.05);
});

test("boundary priority and ripple crossing ignore seeks", () => {
  assert.deepEqual(activeBoundaries([0, 300, 120], [50, 60]), [120, 300]);
  assert.deepEqual(activeBoundaries([], [60, 50]), [50, 60]);
  assert.equal(crossedBoundary([100, 200], 99.9, 100.05, 1), 100);
  assert.equal(crossedBoundary([100, 200], 50, 150, 1), null);
  assert.equal(crossedBoundary([100], 101, 99, 1), null);
  assert.equal(sectionEaseSeconds(10), 3.5);
  assert.equal(sectionEaseSeconds(400), 6);
});

test("governor steps points down before DPR and holds tiers without oscillation", () => {
  const g=new QualityGovernor(); let previous=1;
  for(let i=0;i<160;i++) { g.sample(40,.04); assert.ok(g.quality<=previous); previous=g.quality; }
  assert.equal(g.quality,.125); assert.equal(g.dpr(2),2);
  for(let i=0;i<300;i++)g.sample(16.7,1/60);
  assert.equal(g.quality,.125); assert.equal(g.dpr(2),2);
  for(let i=0;i<150;i++)g.sample(40,.04);
  assert.ok(g.dpr(2)<2); assert.equal(g.quality,.125);
});

test("poses keep the planet clear of the content", () => {
  for (const route of ["music", "mixes", "about"]) {
    // desktop: limb stays right of the left content column
    for (const aspect of [1440 / 900, 1280 / 720]) {
      const p = poseFor(route, aspect);
      assert.ok((p.cx - p.r) / aspect > -0.15, `${route}@${aspect.toFixed(2)}`);
    }
    // phone: full-width content, so the planet stays in the lower 30%
    const m = poseFor(route, 375 / 812);
    assert.ok(m.cy + m.r < -0.4, `${route}@mobile top ${m.cy + m.r}`);
  }
  for(const aspect of [1.6,375/812]) {
    const home=poseFor('home',aspect);
    assert.equal(home.cx,0);
    assert.ok(home.cy<0 && home.cy>-.2);
    assert.ok(home.r<Math.min(1,aspect));
  }
});

test("seeds are stable per item", () => {
  assert.equal(hashString("mix:a"), hashString("mix:a"));
  assert.notEqual(seeded(1, 2), seeded(1, 3));
});

test("lunar phase matches known dates and stays in a readable light range", () => {
  const newMoon = lunarPhase(new Date(Date.UTC(2024, 3, 8, 18, 21))); // eclipse new moon
  assert.ok(Math.min(newMoon, 1 - newMoon) < 0.03, String(newMoon));
  assert.ok(Math.abs(lunarPhase(new Date(Date.UTC(2024, 8, 18, 2, 34))) - 0.5) < 0.03); // full moon
  for (let p = 0; p < 1; p += 0.05) {
    const z = moonLightZ(p);
    assert.ok(z >= -0.25 - 1e-9 && z <= 0.55 + 1e-9);
  }
});

test("governor treats a browser 30 Hz cap as the cadence, not as overload", () => {
  const g = new QualityGovernor();
  for (let i = 0; i < 200; i++) g.observeCadence(33.3);
  for (let i = 0; i < 120; i++) g.sample(33.4, 1 / 30);
  assert.equal(g.quality, 1);
  for (let i = 0; i < 90; i++) g.sample(66, 1 / 15); // real misses at the cap still drop
  assert.ok(g.quality < 0.8);
});

test("a new item stuck loading releases the previous playing state", () => {
  const env = new PhaseEnvelopes(0.1);
  for (let t=0; t<4; t+=1/60) env.step(1/60, "playing", t);
  for (let t=0; t<7; t+=1/60) env.step(1/60, "loading", t);
  assert.ok(env.coupling < 0.001);
  assert.ok(env.colour < 0.12);
  assert.ok(env.inhale < 0.01);
});

test("buffering is a held idle tier, not a permanently settling envelope", () => {
  const env = new PhaseEnvelopes(0.1);
  for(let t=0;t<2;t+=1/60) env.step(1/60,"playing",t);
  const previous = {colour:env.colour,coupling:env.coupling};
  env.step(1,"buffering",1);
  assert.equal(env.settling("buffering"),false);
  assert.equal(env.colour,previous.colour);
  assert.equal(env.coupling,previous.coupling);
});

test("a different audio master cannot silently use an unrelated score clock", () => {
  assert.equal(scoreMatchesDuration(3626.74,4214.36),false);
  assert.equal(scoreMatchesDuration(3626.74,3626.7),true);
  assert.equal(scoreMatchesDuration(3626.74,null),true);
});


test("tempo folds 40–260 BPM, stays bounded and defaults to 120", () => {
  assert.deepEqual(tempoProfile(null), tempoProfile(120));
  for (const bad of [0, -5, NaN, Infinity]) assert.deepEqual(tempoProfile(bad), tempoProfile(120));
  assert.equal(tempoProfile(175).felt, 87.5);
  let previous = 0;
  for (let bpm = 40; bpm <= 260; bpm++) {
    const t = tempoProfile(bpm);
    assert.ok(t.felt >= 70 && t.felt <= 140);
    assert.ok(t.drive >= previous && t.drive <= 1); previous = t.drive;
    assert.ok(t.breathSec >= 480/140 && t.breathSec <= 480/70);
    assert.ok(t.breathDepth >= .35 && t.breathDepth <= .55);
    assert.ok(t.shimmer >= .12 && t.shimmer <= .4);
    assert.ok(t.twinkleRate >= .6 && t.twinkleRate <= 2);
    assert.ok(t.rippleScale >= .8 && t.rippleScale <= 1.25);
    assert.equal(tempoBreath(t, 0), 0);
    for (let f=0; f<=1; f+=.05) {
      const a=tempoBreath(t,t.breathSec*f);
      assert.ok(a >= 0 && a <= t.breathDepth);
      assert.ok(Math.abs(a-tempoBreath(t,t.breathSec*(f+3))) < 1e-12);
    }
    for (const v of Object.values(VARIANTS)) {
      const g=musicalGains(v.params,{breath:t.breathDepth,high:t.shimmer,low:1,arc:1,playing:1},v.atmosphereCap);
      assert.ok(g.drift <= 1+CAPS.drift && g.rim <= 1+CAPS.rim);
      assert.ok(g.sparkle <= 1+CAPS.sparkle && g.atmosphere <= 1+CAPS.atmosphere);
      assert.ok(g.density <= 1 && g.density >= .88);
    }
    assert.deepEqual(Object.keys(t).sort(), ['felt','drive','barSec','breathSec','breathDepth','shimmer','twinkleRate','rippleScale'].sort());
  }
});


test("approved playing caps, finite entrance/release, seek suppression and tempo grid", () => {
  assert.deepEqual([CAPS.drift,CAPS.rim,CAPS.sparkle,CAPS.density,CAPS.atmosphere], [.6,.4,.35,.25,.35]);
  const p = new PlayingPresence();
  p.step(1.5, "playing");
  assert.equal(p.pulse, 1);
  assert.ok(p.orbits > .8 && p.orbits < 1);
  p.step(.5, "playing"); assert.equal(p.orbits, 1);
  p.seek(); assert.equal(p.pulse, 0);
  p.step(.1, "playing"); assert.ok(p.pulse < .02);
  p.step(1.5, "paused"); assert.equal(p.pulse, 0); assert.equal(p.orbits, 0);
  assert.deepEqual(beatGrid(null, null, 1), beatGrid(120, 0, 1));
  assert.deepEqual(beatGrid(120, .25, .25), {bar:0,beat:0});
  assert.deepEqual(beatGrid(120, .25, 2.25), {bar:0,beat:0});
});


test("GPU pressure steps counts down even when presentation holds 60 fps",()=>{
  const g=new QualityGovernor();
  for(let i=0;i<100;i++)g.sample(16.7,1/60,10);
  assert.equal(g.quality,.75);assert.equal(g.dpr(2),2);
  for(let i=0;i<600;i++)g.sample(16.7,1/60,6);
  assert.equal(g.quality,.75);assert.equal(g.dpr(2),2);
});
