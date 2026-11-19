import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import {
  validateAlbum,
  validateCard,
  proposeCards,
  enforceAlbumRules,
  applyShotCards,
  cardPlacements,
  stillCacheKey,
  atomicStoryboardWrite,
} from "../scripts/album-storyboard.mjs";
import { makeStoryboard } from "../scripts/build-storyboards.mjs";
import {
  rainTextureAt,
  prepareSignature,
  createSignatureFrame,
} from "../src/components/stage/signatures.ts";
import { validStoryboard } from "../src/components/stage/storyboard.ts";
const read = async (file) => JSON.parse(await readFile(file, "utf8"));
const album = await read("tests/fixtures/album-storyboard.json");
const cards = await read("tests/fixtures/shot-cards.json");
const palette = ["#789abc", "#ab9876"];
const track = {
  id: "local:" + "a".repeat(24),
  title: "Synthetic",
  duration: 453,
  bpm: 120,
  boundariesSec: [60, 180, 300],
};
const settings = {
  role: "Closer",
  arc: "rise-fall",
  peak: "soft",
  sig: "rain",
  cap: 3,
  handover: "",
  note: "",
  status: "draft",
};
const story = () =>
  makeStoryboard(track, null, palette, { albumTrack: settings });

test("album and shot-card schemas validate synthetic fixtures and reject unsupported controls", async () => {
  const require = createRequire(import.meta.url);
  const Ajv = createRequire(require.resolve("workbox-build/package.json"))(
    "ajv/dist/2020",
  );
  const ajv = new Ajv({
    strict: false,
    formats: { "date-time": (value) => Number.isFinite(Date.parse(value)) },
  });
  const validate = ajv.compile(
    await read("schemas/album-storyboard-v1.schema.json"),
  );
  assert.equal(validate(album), true, JSON.stringify(validate.errors));
  validateAlbum(album);
  const validateShot = ajv.compile(
    await read("schemas/shot-card-v1.schema.json"),
  );
  for (const card of cards) {
    assert.equal(validateShot(card), true);
    validateCard(card);
  }
  assert.throws(
    () => validateCard({ ...cards[0], paletteEmphasis: { key: 2 } }),
    /cover tone/,
  );
  assert.throws(() => validateCard({ ...cards[0], rung: 6 }), /controls/);
  assert.throws(
    () =>
      validateAlbum({
        ...album,
        album: { ...album.album, ruleOverrides: { 1: "" } },
      }),
    /reason/,
  );
});

test("generator preserves reviewed and redo cards byte-identically, including orphaned cards", () => {
  const s = story(),
    now = "2026-11-19T00:00:00Z";
  const reviewed = {
    ...cards[0],
    anchor: { locator: "theme returns", fallbackT: 580 },
  };
  const redo = { ...cards[1], anchor: { fallbackT: 0 }, status: "redo" };
  const raw = [JSON.stringify(reviewed), JSON.stringify(redo)];
  const next = proposeCards({
    cards: [reviewed, redo],
    story: s,
    structure: null,
    settings,
    now,
  });
  assert.equal(
    JSON.stringify(next.find((card) => card.status === "looks-right")),
    raw[0],
  );
  assert.equal(
    JSON.stringify(next.find((card) => card.status === "redo")),
    raw[1],
  );
  assert.ok(next.some((card) => card.status === "draft"));
  const twice = proposeCards({
    cards: next,
    story: s,
    structure: null,
    settings,
    now,
  });
  assert.deepEqual(twice, next);
  assert.equal(cardPlacements([reviewed], [], 453)[0].active, false);
});

test("the five album rules constrain starts and handovers and expose protected breaches", () => {
  const ids = ["site:1", "site:2", "site:3", "site:4"];
  const a = {
    version: 1,
    slug: "synthetic",
    runningOrder: ids,
    tracks: Object.fromEntries(
      ids.map((id) => [id, { ...settings, peak: "full", sig: "rain" }]),
    ),
    album: { motif: "rain", ruleOverrides: {} },
  };
  const card = (rung, status = "draft") => ({
    ...cards[1],
    rung,
    status,
    rain: "auto",
  });
  const rows = ids.map((id, i) => ({
    id,
    cards: [card(i ? 5 : 4), { ...card(1), anchor: { fallbackT: 200 } }],
    duration: 453,
    majors: [],
    palette,
  }));
  const result = enforceAlbumRules(a, rows);
  assert(result.warnings.some((warning) => warning.rule === 1));
  assert(result.warnings.some((warning) => warning.rule === 2));
  assert(rows[0].cards[0].rung <= 2 && rows.at(-1).cards[0].rung <= 2);
  assert(result.changes.some((change) => change.rule === 3));
  assert(result.changes.some((change) => change.rule === 4));
  assert(result.changes.some((change) => change.rule === 5));
  const protectedRow = { ...rows[0], cards: [card(5, "looks-right")] };
  assert(
    enforceAlbumRules(a, [protectedRow]).warnings.some(
      (warning) => warning.rule === 3,
    ),
  );
  assert.equal(protectedRow.cards[0].rung, 5);
});

test("local cards own section controls, reviewed cues own the whole edit, and old boards validate", () => {
  const shot = {
    ...cards[1],
    anchor: { fallbackT: 0 },
    rung: 2,
    pose: 4,
    character: "deep",
    paletteEmphasis: { key: 1, air: 0 },
    signature: false,
  };
  const doc = {
    version: 1,
    cardsOnly: true,
    track: { id: track.id, slug: "synthetic", duration: track.duration },
    source: { masterSha256: "a".repeat(64), projectSha256: "b".repeat(64) },
    shotCards: [shot, { ...shot, anchor: { fallbackT: 60 } }],
  };
  const local = makeStoryboard(track, null, palette, {
    authoring: doc,
    albumTrack: settings,
  });
  assert.equal(local.sections[0].rung, 2);
  assert.equal(local.shots[0].pose, 4);
  assert.deepEqual(local.sections[0].paletteEmphasis, { key: 1, air: 0 });
  assert.equal(prepareSignature(local), null);
  assert.deepEqual(applyShotCards(structuredClone(local), [shot]), local);
  assert.equal(validStoryboard(local), true);
  const edited = makeStoryboard(track, null, palette, {
    authoring: doc,
    cues: {
      version: 1,
      markers: [{ at: 100, kind: "peak", strength: 1, source: "edited" }],
    },
  });
  assert.equal(edited.peakAt, 100);
  assert.equal(edited.sections[0].signature, undefined);
  const withoutCards = makeStoryboard(track, null, palette, {
    cues: {
      version: 1,
      markers: [{ at: 100, kind: "peak", strength: 1, source: "edited" }],
    },
  });
  assert.deepEqual(edited.shots, withoutCards.shots);
  const old = story();
  delete old.sections[0].rain;
  assert(validStoryboard(old));
  assert(Buffer.byteLength(JSON.stringify(local)) < 6144);
});

test("rain reuses the signature frame and respects rung, break, card, quality and reduced motion", () => {
  const s = story();
  s.rainTexture = true;
  s.sections[0].rung = 1;
  assert(rainTextureAt(s, 2, createSignatureFrame()).amount > 0);
  s.sections[0].rung = 2;
  const quiet = rainTextureAt(s, 2, createSignatureFrame()).amount;
  assert(quiet > 0 && quiet < 0.32);
  s.sections[0].rung = 3;
  assert.equal(rainTextureAt(s, 2, createSignatureFrame()).amount, 0);
  s.sections[0].rung = 1;
  s.sections[0].break = true;
  assert.equal(rainTextureAt(s, 2, createSignatureFrame()).amount, 0.34);
  s.sections[0].rain = "off";
  assert.equal(rainTextureAt(s, 2, createSignatureFrame()).amount, 0);
  s.sections[0].rain = "auto";
  assert.equal(rainTextureAt(s, 2, createSignatureFrame(), true).amount, 0);
  assert.equal(
    rainTextureAt(s, 2, createSignatureFrame(), false, 0.25).amount,
    0,
  );
  assert.equal(
    rainTextureAt(s, 2, { amount: 0.5, direction: -1, age: 1, spread: 1 })
      .amount,
    0.5,
  );
});

test("still keys include the selected recording, card controls and look recipe, and writes retain last-good", async () => {
  const key = stillCacheKey("a", cards[0], "look-a");
  assert.notEqual(key, stillCacheKey("b", cards[0], "look-a"));
  assert.notEqual(
    key,
    stillCacheKey("a", { ...cards[0], rain: "off" }, "look-a"),
  );
  assert.notEqual(key, stillCacheKey("a", cards[0], "look-b"));
  const root = await mkdtemp(join(tmpdir(), "storyboard-"));
  try {
    const path = join(root, "document.json");
    await atomicStoryboardWrite(path, { a: 1 });
    const old = await readFile(path, "utf8");
    await atomicStoryboardWrite(path, { a: 2 });
    assert.equal(await readFile(path + ".last-good", "utf8"), old);
    assert.equal(await atomicStoryboardWrite(path, { a: 2 }), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
