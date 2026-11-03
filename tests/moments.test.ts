import test from "node:test";
import assert from "node:assert/strict";
import { detectMoments, leadsForSections } from "../scripts/moments.mjs";
import { markerAnticipation, markerState, validStoryboard } from "../src/components/stage/storyboard.ts";
import { pickShuffle, rollFace } from "../src/lib/shuffle.ts";

// A 4 Hz score from a per-second level function.
const score = (seconds: number, f: (s: number, band: string) => number) => {
  const data: Record<string, number[]> = {};
  for (const band of ["energy", "low", "mid", "high"]) data[band] = Array.from({ length: seconds * 4 }, (_, i) => Math.round(Math.max(0, Math.min(1, f(i / 4, band))) * 255));
  return { version: 1, rateHz: 4, duration: seconds, bands: ["energy", "low", "mid", "high"], data, boundaries: [] };
};

test("drums entering mid-section produce a high entry near the right time", () => {
  const s = score(120, (t, b) => b === "high" ? (t >= 50 ? .8 : .1) : b === "energy" ? (t >= 50 ? .7 : .4) : .4);
  const m = detectMoments({ score: s, duration: 120 });
  const entry = m.find((x) => x.moment === "entry" && x.band === "high");
  assert(entry && Math.abs(entry.at - 50) <= 2, JSON.stringify(m));
});
test("a sustained rise that lands becomes a build with a lead-in; a fall becomes a breakdown", () => {
  const s = score(150, (t) => t < 40 ? .3 : t < 60 ? .3 + (t - 40) / 20 * .5 : t < 100 ? .8 : .25);
  const m = detectMoments({ score: s, duration: 150 });
  const build = m.find((x) => x.moment === "build");
  assert(build && build.lead! >= 6 && Math.abs(build.at - 60) <= 3, JSON.stringify(m));
  assert(m.some((x) => x.moment === "breakdown" && Math.abs(x.at - 100) <= 4));
});
test("flat or short audio yields no moments; output is deterministic and capped", () => {
  assert.deepEqual(detectMoments({ score: score(120, () => .5), duration: 120 }), []);
  assert.deepEqual(detectMoments({ score: score(20, (t) => t > 10 ? 1 : 0), duration: 20 }), []);
  const busy = score(60, (t) => (Math.floor(t / 7) % 2 ? .9 : .1));
  const a = detectMoments({ score: busy, duration: 60 });
  assert.deepEqual(a, detectMoments({ score: busy, duration: 60 }));
  assert(a.length <= 3);
});
test("moments never sit on top of a section change; the section takes the lead-in", () => {
  const s = score(150, (t) => t < 40 ? .3 : t < 60 ? .3 + (t - 40) / 20 * .5 : .8);
  assert(!detectMoments({ score: s, duration: 150, sectionTimes: [60] }).some((x) => Math.abs(x.at - 60) < 2.5));
  assert((leadsForSections(s, 150, [60]).get(60) ?? 0) >= 6);
});
test("a build's lead-in stretches anticipation across the whole build", () => {
  const marker = { time: 60, at: 60, source: "score", minor: false, kind: "arrival", strength: 1, band: "low", from: "low", moment: "build", lead: 12 } as const;
  assert(markerAnticipation(marker as any, 50, 120) > 0);
  assert.equal(markerAnticipation({ ...marker, lead: undefined } as any, 50, 120), 0);
  const story = { version: 1, title: "t", artist: "a", bpm: 120, palette: ["#aabbcc", "#ccbbaa"], sections: [{ start: 0, end: 100, energy: .5, dominant: "low" }, { start: 100, end: 120, energy: .5, dominant: "low" }], shots: [{ at: 0, pose: 0 }, { at: 100, pose: 1 }], markers: [marker, { ...marker, at: 80, time: 80, kind: "drop", moment: "breakdown", lead: undefined }] };
  assert(validStoryboard(story));
  assert(markerState(story as any, 70).layers > 0 && markerState(story as any, 70).layers < 1, "moments lift gently");
  assert(markerState(story as any, 85).dropped);
});
test("shuffle leaves the album, avoids recent songs, and relaxes when it must", () => {
  const pool = [{ id: "1", href: "/a" }, { id: "2", href: "/a" }, { id: "3", href: "/b" }, { id: "4", href: "/c" }];
  for (let i = 0; i < 20; i++) {
    const pick = pickShuffle(pool, pool[0], ["4"], () => i / 20)!;
    assert.equal(pick.id, "3");
  }
  assert.equal(pickShuffle([pool[0], pool[1]], pool[0], ["2"], () => 0)!.id, "2");
  assert.equal(pickShuffle([pool[0]], pool[0], [], () => 0), undefined);
  for (let f = 0; f < 6; f++) for (let r = 0; r < 1; r += .1) assert.notEqual(rollFace(f, () => r), f);
});
