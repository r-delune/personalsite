import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {readNotes,changeNotes} from '../scripts/listening-notes.mjs';
test('listening notes add, edit and delete in their own file, keeping time and locator',async()=>{
 const root=await mkdtemp(join(tmpdir(),'notes-'));
 assert.deepEqual(await readNotes(root),[]);
 const {note}=await changeNotes({op:'add',trackId:'site:1',title:'Outhere',t:12.345,section:1,locator:'BUILD',text:'more rain behind',tags:['more','bogus']},root);
 assert.equal(note.t,12.35);assert.deepEqual(note.tags,['more']);assert.equal(note.locator,'BUILD');
 await Promise.all([changeNotes({op:'add',trackId:'site:1',t:20,text:'a'},root),changeNotes({op:'add',trackId:'site:1',t:30,text:'b'},root)]);
 assert.equal((await readNotes(root)).length,3);
 await changeNotes({op:'update',id:note.id,text:'much more rain',tags:['love this']},root);
 assert.equal((await readNotes(root)).find(n=>n.id===note.id).text,'much more rain');
 await changeNotes({op:'delete',id:note.id},root);
 assert.equal((await readNotes(root)).length,2);
 await assert.rejects(changeNotes({op:'add',trackId:'site:1',t:5,text:'  '},root));
 await assert.rejects(changeNotes({op:'add',trackId:'',t:5,text:'x'},root));
});
