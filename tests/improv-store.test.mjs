import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {chooseImprovWorld,readImprovWorlds} from '../scripts/improv-worlds-store.mjs';
import {buildImprovs} from '../scripts/build-improvs.mjs';
test('improv locks rebuild their own overlay/index, preserve protected inputs and exclude authored AV tracks',async()=>{
  const root=await mkdtemp(join(tmpdir(),'improv-store-'));
  const put=async(path,value)=>{const file=join(root,path);await mkdir(dirname(file),{recursive:true});await writeFile(file,JSON.stringify(value));};
  try{
    const story={version:1,title:'Synthetic',artist:'Test',bpm:120,palette:['#112244','#aabbcc'],sections:[{start:0,end:100,energy:.5,dominant:'mid'}],shots:[{at:0,pose:0}]};
    await put('src/fixtures/playable-tracks.json',[{id:'one',href:'/album',duration:100,experience:'audio'},{id:'two',href:'/album',duration:100,experience:'audio'},{id:'vu',href:'/vu',duration:100,experience:'audiovisual'}]);
    await put('public/data/storyboards/one.json',story);await put('public/data/storyboards/two.json',story);
    const protectedPaths=['inputs/catalogue-edits.json','.local-tracks/authoring/listening-notes-vu.json','.local-tracks/authoring/worlds-vu.json'];
    for(const path of protectedPaths)await put(path,{untouched:path});
    const before=await Promise.all(protectedPaths.map(async path=>({bytes:await readFile(join(root,path),'utf8'),mtime:(await stat(join(root,path))).mtimeMs})));
    await chooseImprovWorld({trackId:'one',world:'ocean'},root);
    assert.equal((await readImprovWorlds(root)).tracks.one.world,'ocean');
    const index=await buildImprovs(root);assert.equal(index.tracks.one.world,'ocean');assert.equal(index.tracks.vu,undefined);
    assert.notEqual(index.tracks.one.albums['/album'],index.tracks.two.albums['/album']);
    await assert.rejects(chooseImprovWorld({trackId:'vu',world:'rain'},root),/non-Vũ/);
    await assert.rejects(chooseImprovWorld({trackId:'one',world:'rain',reveal:'fractal-sky'},root),/Choose/);
    await chooseImprovWorld({trackId:'one',world:null},root);assert.equal((await readImprovWorlds(root)).tracks.one,undefined);
    for(const [i,path] of protectedPaths.entries()){assert.equal(await readFile(join(root,path),'utf8'),before[i].bytes);assert.equal((await stat(join(root,path))).mtimeMs,before[i].mtime);}
  }finally{await rm(root,{recursive:true,force:true});}
});
