// Opt-in native audio checks: FFmpeg/ffprobe and Python with NumPy/SciPy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {fixture} from '../helpers/mix-fixture.ts';
import {ingestMix,run} from '../../scripts/mixes/ingest.mjs';
import {publishMix} from '../../scripts/publish-mix.mjs';
import {mixDelivery} from '../../scripts/mixes/delivery.mjs';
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
test("detector finds synthetic crossfade centres in real decoded audio, and enforces counts and spacing", async () => {
  await run(process.env.MIX_PYTHON || "python3", [
    "tests/mix-detector.test.py",
  ]);
});
