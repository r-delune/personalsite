import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {defaultWorld,worldSection,worldRamp,signatureTuning,WORLDS,validWorld} from '../src/components/stage/worlds.ts';
import {varietyWarnings} from '../src/lab/world-controls.ts';
import {PRESETS} from '../src/components/stage/particles/model.ts';
import {readWorlds,chooseWorld} from '../scripts/worlds-store.mjs';
test('the default spread covers Vũ and keeps neighbours apart',()=>{
 const order=['Outhere','Kohnut Charm','Sometimes Rain++','Cloud Again','Roundy DN','Eve','Atlya','AiMB','Sa Pa'];
 const spread=order.map(title=>({title,...defaultWorld(title)}));
 assert.deepEqual(spread.map(s=>s.world),['drift','ember','rain','snow','ocean','drift','storm','ember','rain']);
 assert.deepEqual(varietyWarnings(spread),[]);
 assert.equal(spread.filter(s=>s.reveal==='fractal-sky').length,1);
 assert.equal(defaultWorld('Unknown').world,'drift');
});
test('every world maps to real presets, scales intensity by role and makes a valid ramp',()=>{
 for(const w of WORLDS){
  for(const role of ['normal','break','peak','fadeout','build'] as const){const s=worldSection(w,role);assert.ok(PRESETS[s.preset],`${w}/${role}`);}
  assert.ok((worldSection(w,'break').tuning.density??1)<(worldSection(w,'peak').tuning.density??1));
  for(const tone of worldRamp(w,['#335577','#aa8866']))for(const c of tone)assert.ok(c>=0&&c<=1);
  const sig=signatureTuning(w);assert.ok((sig.density??1)<=2.5&&(sig.flowSpeed??1)<=3);
 }
 assert.ok(!validWorld('mist'));
});
test('variety check flags neighbours, overuse and a second fractal sky',()=>{
 const w=varietyWarnings([{title:'A',world:'rain',reveal:'fractal-sky'},{title:'B',world:'rain',reveal:'veins-sky'},{title:'C',world:'drift',reveal:'veins-sky'},{title:'D',world:'ocean',reveal:'veins-sky'},{title:'E',world:'snow',reveal:'fractal-sky'}] as any);
 assert.ok(w.some(x=>/share the Rain/.test(x)));assert.ok(w.some(x=>/both use Veins, sky/.test(x)));assert.ok(w.some(x=>/used 3 times/.test(x)));assert.ok(w.some(x=>/fractal sky is used 2/.test(x)));
});
test('world choices live in their own file and clear back to the default',async()=>{
 const root=await mkdtemp(join(tmpdir(),'worlds-'));
 assert.deepEqual(await readWorlds(root),{});
 await chooseWorld({trackId:'site:1',world:'snow'},root);await chooseWorld({trackId:'site:1',reveal:'frost-inside'},root);
 assert.deepEqual((await readWorlds(root))['site:1'],{world:'snow',reveal:'frost-inside'});
 await chooseWorld({trackId:'site:1',world:null,reveal:null},root);
 assert.deepEqual(await readWorlds(root),{});
 await assert.rejects(chooseWorld({trackId:'site:1',world:'mist'},root));
});
