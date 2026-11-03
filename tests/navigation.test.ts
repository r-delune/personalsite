import { backdropDismiss } from '../src/lib/menu-dismiss.ts';
import test from "node:test";
import assert from "node:assert/strict";
import {
  sharedRelease,
  createTransitionCleanup,
} from "../src/lib/navigation-state.ts";

const url = (path: string) => new URL(path, "https://example.com");
test("artwork pairing follows routes for title clicks, return links and history", () => {
  assert.equal(
    sharedRelease(url("/music"), url("/music/anna-doni")),
    "anna-doni",
  );
  assert.equal(
    sharedRelease(url("/music/anna-doni?track=2"), url("/music/#albums")),
    "anna-doni",
  );
  assert.equal(
    sharedRelease(url("/music/"), url("/music/anna-doni/")),
    "anna-doni",
  );
  for (const [from, to] of [
    ["/music/anna-doni", "/work"],
    ["/music/anna-doni", "/music/another-release"],
    ["/music", "/music/anna-doni/extra"],
    ["/music", "https://external.example/music/anna-doni"],
  ])
    assert.equal(sharedRelease(url(from), url(to)), null);
});

test("superseded completion cannot clear the latest transition; abort cleanup is idempotent", () => {
  const scope = createTransitionCleanup();
  const cleaned: string[] = [];
  const finishOld = scope.begin();
  scope.add(() => cleaned.push("old"));
  const finishNew = scope.begin();
  assert.deepEqual(cleaned, ["old"]);
  scope.add(() => cleaned.push("new"));
  finishOld();
  assert.deepEqual(cleaned, ["old"]);
  finishNew();
  finishNew();
  assert.deepEqual(cleaned, ["old", "new"]);
});

test('menu closes for an outside tap, but not panel content, scroll or a drag from inside',()=>{
  const panel={left:200,top:16,right:640,bottom:650};
  assert.equal(backdropDismiss({x:100,y:100},{x:102,y:102},panel),true);
  assert.equal(backdropDismiss({x:300,y:100},{x:300,y:100},panel),false);
  assert.equal(backdropDismiss({x:300,y:100},{x:100,y:100},panel),false);
  assert.equal(backdropDismiss({x:100,y:100},{x:120,y:150},panel),false);
  assert.equal(backdropDismiss(null,{x:100,y:100},panel),false);
});
