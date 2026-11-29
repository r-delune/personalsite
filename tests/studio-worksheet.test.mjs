import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rename, rm, utimes } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { updateWorksheet, worksheetStore } from '../scripts/studio-worksheet.mjs';
import { qualityFor, verificationFor, QUALITY_STEPS } from '../scripts/studio-quality.mjs';
const run=promisify(execFile);

test('active and removed recordings of the same tune have distinct stable row keys', async () => {
 const { worksheetRowKey } = await import('../src/lab/worksheet-order.mjs');
 const active={kind:'tune',track:{id:'cloud'},site:{id:1}};
 const other={kind:'tune',track:{id:'eve'},site:{id:2}};
 const removed={kind:'tune',track:{id:'cloud'},site:{id:3,removed:true}};
 const rows=[active,other,removed];
 const keys=rows.map(worksheetRowKey);
 assert.equal(new Set(keys).size,3);
 const positions=new Map(keys.map((key,index)=>[key,index]));
 assert.deepEqual([...rows].sort((a,b)=>positions.get(worksheetRowKey(a))-positions.get(worksheetRowKey(b))),rows);
 assert.equal(worksheetRowKey({...active,track:{id:'cloud',notes:'edited'}}),keys[0]);
});

test('worksheet separates unpublished recordings and restores them to the active order', async () => {
 const { groupTracklist } = await import('../src/lab/worksheet-order.mjs');
 const row=(id,status='site',extra={})=>({kind:'tune',track:{id,siteStatus:status},site:{id,...extra}});
 const a=row('a'), held=row('held','private'), b=row('b','name'), removed=row('removed','site',{removed:true}), hidden=row('hidden','site',{hidden:true});
 const unattached={kind:'tune',track:{id:'unattached',siteStatus:'site'}};
 const rows=[a,held,b,removed,hidden,unattached];
 assert.deepEqual(groupTracklist(rows),[a,b,held,removed,hidden,unattached]);
 held.track.siteStatus='site';
 assert.deepEqual(groupTracklist(rows),[a,held,b,removed,hidden,unattached]);
 held.track.siteStatus='';
 assert.deepEqual(groupTracklist(rows),[a,b,held,removed,hidden,unattached]);
});

test('worksheet reordering crosses unpublished recordings and retains all album IDs', async () => {
 const { moveActiveTrack } = await import('../src/lab/worksheet-order.mjs');
 const all=['a','private','b','removed','c'];
 assert.deepEqual(moveActiveTrack(all,['a','b','c'],0,2),['b','private','c','removed','a']);
 assert.deepEqual(moveActiveTrack(all,['a','b','c'],2,1),['a','private','c','removed','b']);
 assert.equal(moveActiveTrack(all,['a','b','c'],-1,0),null);
 assert.equal(moveActiveTrack(all,['a','b','c'],2,3),null);
 assert.deepEqual(all,['a','private','b','removed','c']);
});

test('worksheet notes and names stay attached to stable tune identities through independent reorders',()=>{
 const lib={revision:3,tracks:[{id:'a',title:'Outhere',project:{name:'Outhere_DN2',path:'/x/Outhere_DN2.als'}},{id:'b',title:'Roundy'}],albums:{Vũ:{trackIds:['b','a']}},history:[]};
 updateWorksheet(lib,{revision:3,action:'edit',id:'a',patch:{notes:'Add a locator at the break',projectName:'Outhere working 3',locatorsDone:false}});
 updateWorksheet(lib,{revision:3,action:'move',id:'a',beforeId:'b',album:'Vũ'});
 assert.deepEqual(lib.albums.Vũ.trackIds,['a','b']);assert.deepEqual(lib.tracks.map(t=>t.id),['a','b']);
 updateWorksheet(lib,{revision:3,action:'move',id:'b',beforeId:'a'});
 assert.deepEqual(lib.tracks.map(t=>t.id),['b','a']);assert.equal(lib.tracks[1].notes,'Add a locator at the break');
 assert.equal(lib.tracks[1].project.path,'/x/Outhere_DN2.als');assert.deepEqual(lib.tracks[1].project.aliases,['Outhere_DN2']);
 assert.throws(()=>updateWorksheet(lib,{revision:2,action:'edit',id:'a',patch:{notes:'stale'}}),/changed elsewhere/);
 assert.throws(()=>updateWorksheet(lib,{revision:3,action:'edit',id:'a',patch:{path:'/arbitrary'}}),/Unsupported/);
});

test('project scan follows physical renames by identity and reads actual Ableton locators without modifying sets',async()=>{
 const root=await mkdtemp(join(tmpdir(),'studio-projects-'));
 try{
  const db=join(root,'test.db'),file=join(root,'Tune_dn.als'),list=join(root,'library.json');
  await run('python3',['-c',"import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute('create table song_projects(song_id integer,project_path text,is_primary integer,is_rejected integer)');c.commit()",db]);
  const bytes=gzipSync('<Ableton><LiveSet><Locators><Locators><Locator><Time Value="32"/><Name Value="A"/></Locator></Locators></Locators></LiveSet></Ableton>');
  await writeFile(file,bytes);await writeFile(list,JSON.stringify({tracks:[{id:'stable',title:'Tune',versions:[{relativePath:'Tune_dn.mp3',selected:true}],notes:'Keep groove'}]}));
  const future=new Date(Date.now()+120000);
  for(const [name,data] of [['Tune_dn2.als',gzipSync('<Ableton/>')],['Tune_dn3.als',bytes],['Other Song.als',gzipSync('<Different/>')]]){const path=join(root,name);await writeFile(path,data);await utimes(path,future,future);}
  const scan=async()=>JSON.parse((await run('python3',['scripts/studio-projects.py','--library',list,'--database',db,'--projects-root',root])).stdout);
  const first=await scan();assert.equal(first[0].project.path,join(root,'Tune_dn3.als'));assert.deepEqual(first[0].project.locators,[{name:'A',beats:32}]);
  assert.equal(first[0].project.freshness.newerCandidates.length,0);
  assert.equal(first[0].project.freshness.newerDatedIdenticalCopies.length,0);
  assert.equal(first[0].project.freshness.otherNewerFilesNearby.length,0);
  await writeFile(list,JSON.stringify({tracks:[{id:'stable',title:'Tune',project:first[0].project,versions:[],notes:'Keep groove'}]}));
  const renamed=join(root,'Completely different name.als');await rename(first[0].project.path,renamed);
  const second=await scan();assert.equal(second[0].project.identity,first[0].project.identity);assert.equal(second[0].project.path,renamed);assert.equal(second[0].project.name,'Completely different name');
  assert(second[0].project.aliases.includes('Tune_dn3'));assert.deepEqual(await readFile(renamed),bytes);
  assert.equal(JSON.parse(await readFile(list)).tracks[0].notes,'Keep groove');
 }finally{await rm(root,{recursive:true,force:true});}
});

test('quality gates are manual and working-set confirmation is tied to a fingerprint',()=>{
 const track={id:'a',title:'Tune',project:{sha256:'a'.repeat(64)},locatorsDone:false};
 const lib={revision:0,tracks:[track],albums:{},history:[]};
 assert.equal(Object.values(qualityFor(track)).filter(Boolean).length,0);
 updateWorksheet(lib,{revision:0,action:'edit',id:'a',expectedProjectSha256:track.project.sha256,patch:{qualityChecks:{groove:true,locators:true},projectVerified:true}});
 assert(qualityFor(track).groove);assert(qualityFor(track).locators);assert.equal(QUALITY_STEPS.length,16);
 assert(verificationFor(track).verified);assert(!verificationFor(track,false).verified);
 track.project.sha256='b'.repeat(64);assert(!verificationFor(track).verified);
 assert.throws(()=>updateWorksheet(lib,{revision:0,action:'edit',id:'a',patch:{qualityChecks:{invented:true}}}),/Invalid quality/);
});

test('confirmation refuses an actual set that changed after scanning',async()=>{
 const root=await mkdtemp(join(tmpdir(),'studio-confirm-'));
 try{
  await mkdir(join(root,'.local-tracks/studio'),{recursive:true});
  const path=join(root,'set.als');await writeFile(path,'changed set');
  await writeFile(join(root,'.local-tracks/studio/library.json'),JSON.stringify({revision:0,tracks:[{id:'a',project:{path,sha256:'a'.repeat(64)}}],albums:{},history:[]}));
  await assert.rejects(worksheetStore(root).update({revision:0,action:'edit',id:'a',expectedProjectSha256:'a'.repeat(64),patch:{projectVerified:true}}),/changed since scanning/);
  assert.equal(JSON.parse(await readFile(join(root,'.local-tracks/studio/library.json'))).revision,0);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('skip is a reversible flag, new checks are accepted, hidden checks are not counted',async()=>{
 const { stepsForPass, doneCount, SHOWN_STEPS } = await import('../scripts/studio-quality.mjs');
 const track={id:'a',title:'Sa Pa',qualityChecks:{releasePrep:true}};
 const lib={revision:0,tracks:[track],albums:{},history:[]};
 updateWorksheet(lib,{revision:0,action:'edit',id:'a',patch:{skipped:true}});assert.equal(track.skipped,true);
 updateWorksheet(lib,{revision:0,action:'edit',id:'a',patch:{skipped:false}});assert.equal(track.skipped,false);
 assert.throws(()=>updateWorksheet(lib,{revision:0,action:'edit',id:'a',patch:{skipped:'yes'}}),/Invalid field/);
 updateWorksheet(lib,{revision:0,action:'edit',id:'a',patch:{qualityChecks:{timing:true,gigReady:true}}});
 const q=qualityFor(track);assert(q.timing&&q.gigReady);
 assert.equal(doneCount({qualityChecks:q}),2);assert(!SHOWN_STEPS.some(s=>s.id==='releasePrep'));
 assert(stepsForPass('headphones').every(s=>s.pass!=='speakers'));assert(stepsForPass('speakers').some(s=>s.id==='gigReady'));
});

test('done for now stores a pass timestamp',()=>{
 const track={id:'a',title:'Eve'};const lib={revision:0,tracks:[track],albums:{},history:[]};
 updateWorksheet(lib,{revision:0,action:'edit',id:'a',patch:{parkedAt:'2026-11-14T07:00:00.000Z'}});
 assert.equal(track.parkedAt,'2026-11-14T07:00:00.000Z');
});

test('worksheet keeps stage, skip reason and the one-time finish response on the tune', () => {
  const track = { id: 'draft:test' };
  const library = { tracks: [track], revision: 0, history: [] };
  const edit = patch => updateWorksheet(library, { action: 'edit', id: track.id, patch, revision: 0 });
  edit({ songStage: 'Shaped', visualStage: 'Default visuals', skipped: true, skipReason: 'Revisit arrangement', gigStageAsked: true });
  assert.equal(track.songStage, 'Shaped');
  assert.equal(track.visualStage, 'Default visuals');
  assert.equal(track.skipReason, 'Revisit arrangement');
  assert.ok(Number.isFinite(Date.parse(track.skippedAt)));
  assert.equal(track.gigStageAsked, true);
  assert.throws(() => edit({ visualStage: 'Looks right' }), /Invalid manual visual stage/);
  edit({ skipped: false });
  assert.equal(track.skipReason, undefined);
  assert.equal(track.skippedAt, undefined);
});
