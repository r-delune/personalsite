import {test} from 'node:test';import assert from 'node:assert/strict';
import {TECHNIQUES,defaultTechniquePolicy} from '../src/components/stage/techniques.ts';

test('catalogue has stable unique ids and codes, and every entry has an executable driver',()=>{
 assert.equal(new Set(TECHNIQUES.map(t=>t.id)).size,TECHNIQUES.length);assert.equal(new Set(TECHNIQUES.map(t=>t.code)).size,TECHNIQUES.length);
 for(const t of TECHNIQUES){assert.ok(t.source.length>8);assert.ok(t.description.length>15);assert.equal(typeof t.drive,'function');}
 const p=defaultTechniquePolicy();for(const id of ['ring-shockwave','ring-debris','history-feedback','particle-burst','face-contours'])assert.equal(p[id].status,'off');
 assert.equal(p['sky-glints'].status,'on');assert.equal(p['sky-glow'].status,'moment');
});
