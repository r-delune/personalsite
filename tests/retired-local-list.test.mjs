import test from 'node:test';
import assert from 'node:assert/strict';
import {localTracks} from '../scripts/local-tracks.mjs';
import {worksheetRedirect} from '../src/lab/dev-navigation.mjs';
test('retired local list has no page route; shared audio, studio, worksheet and redirects stay',()=>{
 const routes=[];const plugin=localTracks({directory:null});plugin.hooks['astro:config:setup']({command:'dev',injectRoute:r=>routes.push(r)});
 assert(!routes.some(r=>r.pattern==='/unreleased'));assert(routes.some(r=>r.pattern==='/studio'));assert(routes.some(r=>r.pattern==='/worksheet'));assert(plugin.hooks['astro:server:setup']);
 assert.equal(worksheetRedirect(new URL('http://localhost/unreleased?play=test')),'/worksheet?play=test');
});
