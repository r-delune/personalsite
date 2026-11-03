import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  derivativePolicy,
  ingestMix,
  run,
  requireMatchingSource,
} from "../scripts/mixes/ingest.mjs";
import { publishMix } from "../scripts/publish-mix.mjs";
import { mixDelivery } from "../scripts/mixes/delivery.mjs";
import {
  parseTracklist,
  suggestTracklist,
  chapterAt,
} from "../src/lib/tracklist.mjs";
import {
  readSuggestions,
  confirmSuggestion,
} from "../scripts/mixes/review.mjs";
import {
  MOODS,
  MOOD_NAMES,
  resolveMixMood,
  moodJourney,
  chapterPaletteStep,
} from "../src/components/stage/moods.ts";
import { makeStoryboard } from "../scripts/build-storyboards.mjs";
import { validStoryboard } from "../src/components/stage/storyboard.ts";
const palette = ["#657585", "#856575"];
test("lossy audio is passed unchanged; only lossless sources are encoded with approved encoders", () => {
  assert.equal(
    derivativePolicy({ codec: "mp3", bitrate: 320000, cbr: true }, true).mode,
    "passthrough",
  );
  assert.equal(
    derivativePolicy({ codec: "aac", extension: ".m4a" }, false).mode,
    "passthrough",
  );
  assert.throws(() =>
    derivativePolicy({ codec: "mp3", bitrate: 128000, cbr: true }, true),
  );
  assert.throws(() =>
    derivativePolicy({ codec: "mp3", bitrate: 320000, cbr: false }, true),
  );
  assert.equal(derivativePolicy({ codec: "flac" }, true).encoder, "aac_at");
  assert.equal(
    derivativePolicy({ codec: "pcm_s24le" }, false).encoder,
    "libmp3lame",
  );
  assert.throws(() =>
    requireMatchingSource(
      { sha: "wrong", bytes: 1 },
      { sourceSha256: "right", sourceBytes: 1 },
    ),
  );
});
test("suggestions preserve labels and authored times, and never become player chapters", () => {
  const original = "00:00 A - First [Label]\nTODO B - Second [Other label]\n";
  const text = suggestTracklist(original, [{ at: 125, confidence: 0.62 }]);
  assert.match(text, /~02:05 B - Second \[Other label\].*suggested 0.62/);
  const parsed = parseTracklist(text, 300);
  assert.equal(parsed.chapters.length, 1);
  assert.equal(parsed.suggestions.length, 1);
  assert.equal(chapterAt(parsed.chapters, 200)?.title, "First");
  assert.equal(
    parseTracklist(text.replace("~", ""), 300).chapters[1].title,
    "Second",
  );
  assert.equal(
    parseTracklist("~00:00 TODO - TODO # suggested 1.00", 300).suggestions
      .length,
    1,
  );
  assert.equal(
    parseTracklist("~00:00 TODO - TODO # suggested 1.00", 300).chapters.length,
    0,
  );
});
test("mix chapters trigger balanced poses at exact times; suggestions only make weak minor gestures", () => {
  const tracklist = Array.from({ length: 11 }, (_, i) => ({
    at: i * 125.123,
    artist: "A",
    title: String(i),
  }));
  for (const mood of MOOD_NAMES) {
    const board = makeStoryboard(
      {
        id: "mix:test",
        duration: 1500,
        title: "Test",
        mood,
        tracklist,
        suggestedCues: [{ at: 62, confidence: 1 }],
      },
      null,
      palette,
    );
    assert.ok(validStoryboard(board));
    assert.equal(board.mood, mood);
    assert.deepEqual(
      board.shots.map((s) => s.at),
      tracklist.map((c) => c.at),
    );
    assert.equal(new Set(board.shots.slice(0, 5).map((s) => s.pose)).size, 5);
    assert.equal(
      board.markers.find(
        (m: { source: string; minor?: boolean; strength: number }) =>
          m.source === "suggested",
      )?.minor,
      true,
    );
    assert.ok(
      board.markers.find(
        (m: { source: string; minor?: boolean; strength: number }) =>
          m.source === "suggested",
      )!.strength <= 0.15,
    );
    assert.ok(Buffer.byteLength(JSON.stringify(board)) < 6144);
  }
  const noChapters = makeStoryboard(
    { id: "mix:test", duration: 300, title: "Test" },
    null,
    palette,
  );
  assert.equal(noChapters.shots.length, 1);
  assert.equal(
    makeStoryboard(
      { id: "release", duration: 300, title: "Test" },
      null,
      palette,
    ).mood,
    undefined,
  );
});
test("mood precedence and weights stay within existing visual budgets", () => {
  assert.equal(resolveMixMood({ mood: "drift", tags: ["Techno"] }), "drift");
  assert.equal(resolveMixMood({ tags: ["Jazz", "World"] }), "warm-grain");
  assert.throws(() => resolveMixMood({ mood: "unknown" }));
  for (const mood of Object.values(MOODS)) {
    for (const key of ["palette", "dust", "aurora", "orbit"] as const)
      assert.ok(mood[key] >= 0 && mood[key] <= 1);
    for (const value of [-1, 0, 0.5, 1, 2])
      assert.ok(moodJourney(value, mood) >= 0 && moodJourney(value, mood) <= 1);
    assert.equal(new Set(mood.poses).size, 5);
  }
  assert.notEqual(
    chapterPaletteStep([0, 100], 99),
    chapterPaletteStep([0, 100], 100),
  );
});
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "mix-pipeline-test-"));
  await mkdir(join(root, "src/content"), { recursive: true });
  await mkdir(join(root, "src/fixtures"), { recursive: true });
  await writeFile(
    join(root, "src/content/mixes.json"),
    JSON.stringify([
      {
        id: "mix:test",
        slug: "test",
        title: "Test",
        cover: "/absent.svg",
        duration: 10,
        mood: "dusk",
      },
    ]),
  );
  return root;
}
test("real lossless import is idempotent, leaves audio outside repo, and publication verifies source and assets", async () => {
  const root = await fixture(),
    source = join(root, "master.wav"),
    cache = join(root, "external-cache");
  try {
    await run("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=220:duration=10",
      "-c:a",
      "pcm_s16le",
      source,
    ]);
    const result = await ingestMix("test", source, {
      root,
      cacheDirectory: cache,
      services: { appleAAC: false },
    });
    assert.equal(result.status, "done");
    const content = join(root, "src/content/mixes.json"),
      before = await readFile(content, "utf8"),
      [mix] = JSON.parse(before);
    assert.equal(mix.published, false);
    assert.match(mix.streamFilename, /test\.[a-f0-9]{8}\.mp3/);
    const delivery = mixDelivery(mix);
    assert.notEqual(delivery.sha256, mix.sourceSha256);
    assert.equal(delivery.bytes, mix.streamBytes);
    for (const url of [mix.peaks, mix.score]) {
      const analysis = JSON.parse(await readFile(join(root, "public", url), "utf8"));
      assert.equal(analysis.sourceSha256, delivery.sha256);
      assert.ok(url.includes(delivery.sha256.slice(0, 8)));
    }
    assert.deepEqual(mixDelivery({ sourceSha256: "legacy", sourceBytes: 42 }), { sha256: "legacy", bytes: 42 });
    assert.ok(Number.isFinite(mix.lufs) && Number.isFinite(mix.truePeak));
    assert.equal(
      (await ingestMix("test", source, { root, cacheDirectory: cache })).status,
      "skipped",
    );
    assert.equal(await readFile(content, "utf8"), before);
    let uploaded = 0;
    await assert.rejects(
      publishMix("test", join(root, "src/content/mixes.json"), {
        root,
        upload: async () => {
          uploaded++;
          return "";
        },
      }),
      /Source differs/,
    );
    assert.equal(uploaded, 0);
    await assert.rejects(
      publishMix("test", source, {
        root,
        upload: async () => {
          throw new Error("network failure");
        },
      }),
      /network failure/,
    );
    assert.equal(
      JSON.parse(await readFile(content, "utf8"))[0].published,
      false,
    );
    await publishMix("test", source, {
      root,
      upload: async (command, args) => {
        uploaded++;
        assert.equal(command, "wrangler");
        assert.ok(args.includes("public, max-age=31536000, immutable"));
        return "";
      },
    });
    assert.equal(uploaded, 1);
    assert.equal(
      JSON.parse(await readFile(content, "utf8"))[0].published,
      true,
    );
    const score = join(root, "public", mix.score);
    await writeFile(score, JSON.stringify({ sourceSha256: "wrong" }));
    await assert.rejects(
      publishMix("test", source, {
        root,
        upload: async () => {
          uploaded++;
          return "";
        },
      }),
      /Stale analysis/,
    );
    assert.equal(uploaded, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("failed analysis cannot change metadata or authored tracklists", async () => {
  const root = await fixture(),
    source = join(root, "master.mp3"),
    content = join(root, "src/content/mixes.json");
  try {
    await writeFile(source, "fake input");
    const before = await readFile(content, "utf8");
    await assert.rejects(
      ingestMix("test", source, {
        root,
        cacheDirectory: join(root, "cache"),
        services: {
          appleAAC: false,
          sourceInfo: async () => ({
            sha: "source",
            bytes: 10,
            codec: "mp3",
            duration: 10,
            bitrate: 320000,
            cbr: true,
          }),
          inspect: async () => ({ decodedDuration: 10 }),
          encode: async () => ({ file: source, gainDb: 0 }),
          analyse: async () => {
            throw new Error("analysis failed");
          },
        },
      }),
      /analysis failed/,
    );
    assert.equal(await readFile(content, "utf8"), before);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("chapter confirmation rejects stale drafts and rolls back a failed rebuild", async () => {
  const root = await fixture(),
    file = join(root, "tracklist.txt");
  try {
    const content = join(root, "src/content/mixes.json"),
      items = JSON.parse(await readFile(content, "utf8"));
    items[0].duration = 300;
    items[0].tracklistFile = "tracklist.txt";
    await writeFile(content, JSON.stringify(items));
    const original = "00:00 A - First\n~02:00 B - Second # suggested 0.62\n";
    await writeFile(file, original);
    const [suggestion] = (await readSuggestions("test", { root })).suggestions;
    await assert.rejects(
      confirmSuggestion("test", { ...suggestion, raw: "stale" }, { root }),
      /changed/,
    );
    await assert.rejects(
      confirmSuggestion("test", suggestion, {
        root,
        rebuild: async () => {
          throw new Error("budget");
        },
      }),
      /budget/,
    );
    assert.equal(await readFile(file, "utf8"), original);
    await confirmSuggestion("test", suggestion, { root });
    assert.equal(
      (await readSuggestions("test", { root })).suggestions.length,
      0,
    );
    assert.equal(
      JSON.parse(
        await readFile(join(root, "src/fixtures/mixes.json"), "utf8"),
      )[0].tracklist.length,
      2,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("detector finds synthetic crossfade centres in real decoded audio, and enforces counts and spacing", async () => {
  await run(process.env.MIX_PYTHON || "python3", [
    "tests/mix-detector.test.py",
  ]);
});
