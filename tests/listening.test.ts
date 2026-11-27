import test from "node:test";
import assert from "node:assert/strict";
import {
  parentRoute,
  skyGesture,
  canAutoStoryboard,
  enqueueToast,
} from "../src/lib/listening-state.ts";
test("sky navigation maps only supported parents", () => {
  for (const section of ["music", "mixes", "writing", "work"]) {
    assert.equal(parentRoute(`/${section}/record/`), `/${section}`);
    assert.equal(parentRoute(`/${section}/`), "/");
  }
  for (const path of ["/", "/about", "/music/a/b", "/missing"])
    assert.equal(parentRoute(path), null);
});
test("sky gestures reject content, selection, modifiers, drag and nonprimary buttons", () => {
  const good = {
    excluded: false,
    ownText: false,
    button: 0,
    modified: false,
    distance: 5.99,
    selected: false,
  };
  assert.equal(skyGesture(good), true);
  for (const patch of [
    { excluded: true },
    { ownText: true },
    { button: 1 },
    { button: 2 },
    { modified: true },
    { distance: 6 },
    { distance: 40 },
    { selected: true },
  ])
    assert.equal(skyGesture({ ...good, ...patch }), false);
});
test("auto storyboard requires all readiness conditions and exit cooldown", () => {
  const ready = {
    home: true,
    playing: true,
    focused: true,
    reduced: false,
    overlay: false,
    contentFocused: false,
    hasForm: false,
    idleMs: 10000,
    sinceExitMs: 60000,
  };
  assert.equal(canAutoStoryboard(ready), true);
  for (const patch of [
    { home: false },
    { playing: false },
    { focused: false },
    { reduced: true },
    { overlay: true },
    { contentFocused: true },
    { hasForm: true },
    { idleMs: 9999 },
    { sinceExitMs: 59999 },
  ])
    assert.equal(canAutoStoryboard({ ...ready, ...patch }), false);
});
test("toast queue replaces duplicates and keeps only the latest two", () => {
  let queue = enqueueToast([], { id: "a", text: "A" });
  queue = enqueueToast(queue, { id: "b", text: "B" });
  queue = enqueueToast(queue, { id: "a", text: "Updated" });
  assert.deepEqual(
    queue.map((t) => t.text),
    ["B", "Updated"],
  );
  queue = enqueueToast(queue, { id: "c", text: "C", tone: "error" });
  assert.deepEqual(
    queue.map((t) => t.id),
    ["a", "c"],
  );
});

test("errors remain queued until explicitly dismissed when newer messages arrive", () => {
  let queue = enqueueToast([], { id: "error", text: "Retry", tone: "error" });
  for (let i = 0; i < 4; i++)
    queue = enqueueToast(queue, { id: String(i), text: String(i) });
  assert.equal(queue[0].id, "error");
  assert.equal(queue.slice(-2).length, 2);
});
import { shouldEnterAV } from '../src/lib/listening-state.ts';
test('AV entry handles fresh starts and album switches during uninterrupted playback', () => {
  assert.equal(shouldEnterAV(true, true, false, false, 'audiovisual'), true);
  assert.equal(shouldEnterAV(true, false, true, false, 'audiovisual'), true);
  for (const args of [[true,false,false,false,'audiovisual'],[false,false,true,false,'audiovisual'],[true,false,true,true,'audiovisual'],[true,true,true,false,'audio']] as const)
    assert.equal(shouldEnterAV(args[0],args[1],args[2],args[3],args[4]), false);
});
