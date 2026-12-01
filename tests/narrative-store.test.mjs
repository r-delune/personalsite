import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm,writeFile,mkdir} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {saveNarrative,readNarrative} from '../scripts/narrative-store.mjs';
test('narrative controls write only their separate store and reject early/extra reveals or stale locators',async()=>{
 const root=await mkdtemp(join(tmpdir(),'narrative-vu-'));
 try{await mkdir(join(root,'.local-tracks/authoring'),{recursive:true});for(const name of ['worlds-vu','listening-notes-vu'])await writeFile(join(root,`.local-tracks/authoring/${name}.json`),'protected');
 const row={id:'a',title:'Cloud Again',duration:100,story:{sections:[{start:0,end:40},{start:40,end:70},{start:70,end:100}]},majors:[{t:0},{t:40,beauty:true},{t:70,peak:true}],worldKind:{world:'snow',reveal:'frost-inside'}},board={rows:[row]};
 await saveNarrative({trackId:'a',at:40,pulse:false,reveal:'veins-inside'},board,root);await saveNarrative({trackId:'a',snowOnset:[4,27],farGlobe:false},board,root);assert.equal((await readNarrative(root)).a.farGlobe,false);
 await assert.rejects(saveNarrative({trackId:'a',at:1,pulse:true},board,root),/locator changed/);await assert.rejects(saveNarrative({trackId:'a',at:0,reveal:'veins-sky'},board,root),/later section/);await assert.rejects(saveNarrative({trackId:'a',at:40,reveal:'fractal-inside'},board,root),/peak/);await assert.rejects(saveNarrative({trackId:'a',snowOnset:[4,2]},board,root),/12 seconds/);
 for(const name of ['worlds-vu','listening-notes-vu'])assert.equal(await readFile(join(root,`.local-tracks/authoring/${name}.json`),'utf8'),'protected');
 }finally{await rm(root,{recursive:true,force:true});}
});
