// Provides first impression references tooling.
import {readFile} from 'node:fs/promises';
import {loadAlbumBoard} from './album-storyboard.mjs';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
export async function firstImpressionReferences(){
 const board=await loadAlbumBoard(),refs=board.rows.map(r=>({id:r.selected.localId,title:r.title,slug:r.id.replace(/\W/g,'-'),duration:r.duration,story:r.story,score:r.score,role:'vu'}));
 const story=await read('public/data/storyboards/188754097.json'),score=await read('public/data/tracks/188754097.score.json');
 refs.push({id:'188754097',title:story.title,slug:'ambient-robitussen',duration:story.sections.at(-1).end,story,score,role:'ambient'});
 refs.push({...refs.find(r=>r.title==='Outhere'),slug:'ambient-outhere',role:'ambient'});
 const edits=await read('inputs/catalogue-edits.json'),heart=Object.values(edits.albums??{}).flatMap(a=>a.added??[]).find(t=>t.local?.title?.toLowerCase()==='heartak');
 // Current selected/published render, not the older 167-second feed recording.
 if(!heart)throw Error('Current Heartak selection missing');
 const manifest=await read('.local-tracks/manifest.json'),entry=manifest.entries[heart.local.localId];
 if(!entry?.key)throw Error('Heartak analysis missing');
 const heartStory=await read(`public/data/storyboards/${heart.id}.json`),heartScore=await read(`.local-tracks/data/${entry.key}/score.json`);
 if(Math.abs(heartScore.duration-heart.local.duration)>1)throw Error('Heartak analysis does not match selected render');
 refs.push({id:String(heart.id),title:'Heartak',slug:'ambient-heartak',duration:heart.local.duration,story:heartStory,score:heartScore,role:'ambient'});
 return refs;
}
