import test from 'node:test';
import assert from 'node:assert/strict';
import {albumManager} from '../scripts/catalogue-edits.mjs';
import {worksheetRedirect} from '../src/lab/dev-navigation.mjs';
test('retired album editor is not registered while its worksheet redirect and shared API remain',()=>{
 const routes=[];const plugin=albumManager();plugin.hooks['astro:config:setup']({command:'dev',injectRoute:r=>routes.push(r),updateConfig(){}});
 assert(!routes.some(r=>r.pattern==='/albums'));assert(plugin.hooks['astro:server:setup']);
 assert.equal(worksheetRedirect(new URL('http://localhost/albums?album=vu')),'/worksheet?album=vu');
});
