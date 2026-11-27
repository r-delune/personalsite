import test from "node:test";
import assert from "node:assert/strict";
import { projectShowcase } from "../scripts/showcase.mjs";
import { albumVersions, albumQueue } from "../src/lib/album-playback.ts";

const track = (id = 1) => ({ id, title: "Track", is_published: true, format: "mp3", r2_url: `https://audio.example/${id}.mp3`, duration_seconds: 90, notes: "Private", filename: "/private/master.wav" });
const album = (name = "Vũ", tracks = [track()]) => ({ name, active: true, artist_name: "Brian Diolún", artwork_url: "https://audio.example/vu.jpg", tracks, credits: "Unreviewed" });
test("publication projection includes every active album, preserves identity, and strips private fields", () => {
  const result = projectShowcase({ albums: [album(), album("Second", [track(2), { ...track(3), is_published: false }]), { ...album("Inactive", [track(4)]), active: false }] });
  assert.equal(result.albums.length, 2);
  assert.deepEqual(result.albums.map(a => a.tracks.map((t: { id: number }) => t.id)), [[1], [2]]);
  assert.equal(result.albums[0].artist_name, "Brían Diolún");
  assert(!JSON.stringify(result).includes("Private"));
  assert(!JSON.stringify(result).includes("Unreviewed"));
  assert(!JSON.stringify(result).includes("master.wav"));
});
test("broken published tracks and colliding public routes block publication instead of silently disappearing", () => {
  for (const change of [{ r2_url: null }, { format: "wav" }, { r2_url: "https://audio.example/file.wav" }, { r2_url: "http://audio.example/1.mp3" }, { duration_seconds: 0 }])
    assert.throws(() => projectShowcase({ albums: [album("Broken", [{ ...track(), ...change } as any])] }));
  assert.throws(() => projectShowcase({ albums: [album(), album("Vu", [track(2)])] }));
  assert.throws(() => projectShowcase({ albums: [album(), album("Other", [{ ...track(), r2_url: "https://audio.example/other.mp3" }])] }));
  assert.throws(() => projectShowcase({ albums: [album("Repeated", [track(), track()])] }));
});
test("a shared published song remains on each album with its original stable ID", () => {
  const result = projectShowcase({ albums: [album(), album("Other")] });
  assert.equal(result.albums.length, 2);
  assert.equal(result.albums[0].tracks[0].id, result.albums[1].tracks[0].id);
});
test("shared-song playback keeps the selected album's artwork, artist and authored queue order", () => {
  const a = { href: "/music/a", artist: "A", artwork: "/a.webp", trackIds: ["1", "2"] };
  const b = { href: "/music/b", artist: "B", artwork: "/b.webp", trackIds: ["3", "2", "1"] };
  const tracks = [
    { id: "1", ...a, albums: [a, b] },
    { id: "2", ...a, albums: [a, b] },
    { id: "3", ...b, albums: [b] },
  ];
  const media = new Map(tracks.map(t => [t.id, t]));
  const versions = albumVersions(tracks);
  const item = versions.get("2|/music/b")!;
  assert.equal(item.artist, "B");
  assert.equal(item.artwork, "/b.webp");
  assert.deepEqual(albumQueue(item, media, versions).map(t => t.id), ["3", "2", "1"]);
  assert.deepEqual(albumQueue(tracks[0], media, versions).map(t => t.id), ["1", "2"]);
  assert.equal(versions.get("2|/music/b"), item);
});

test('a shared track follows the playback format of its selected album', () => {
  const audio={href:'/music/audio',artwork:'/a.webp',artist:'A',trackIds:['shared'],experience:'audio' as const};
  const visual={...audio,href:'/music/vu',experience:'audiovisual' as const};
  const track={id:'shared',...audio,albums:[audio,visual]};
  const versions=albumVersions([track]);
  assert.equal(versions.get('shared|/music/vu')?.experience,'audiovisual');
  assert.equal(versions.get('shared|/music/audio')?.experience,'audio');
  assert.equal(albumQueue(versions.get('shared|/music/vu')!,new Map([['shared',track]]),versions)[0].experience,'audiovisual');
});
