import {improvWorlds} from '../src/components/stage/technique-plan.ts';
import {readTechniques} from './technique-store.mjs';
// Builds public analysis summaries and album world assignments; never modifies authored Vũ inputs.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {analyzeImprov,selectImprov} from '../src/components/stage/improv.ts';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
export async function buildImprovs(root=process.cwd()){
  const media=await read(join(root,'src/fixtures/playable-tracks.json'));
  let overrides={};try{overrides=(await read(join(root,'inputs/improv-worlds.json'))).tracks??{};}catch(error){if(error.code!=='ENOENT')throw error;}
  const {policy}=await readTechniques(root),allowed=improvWorlds(policy);
  const tracks={},albums=new Map();
  for(const item of media){
    if(item.experience==='audiovisual')continue;
    const key=String(item.id).replace(/[^a-zA-Z0-9_-]/g,'-');let story,score=null;
    try{story=await read(join(root,`public/data/storyboards/${key}.json`));}catch(error){if(error.code==='ENOENT')continue;throw error;}
    if(story.albumArc)continue;
    if(item.scoreUrl?.startsWith('/data/'))try{score=await read(join(root,'public',item.scoreUrl));}catch(error){if(error.code!=='ENOENT')throw error;}
    const choice=analyzeImprov(String(item.id),story,score),locked=overrides[item.id]?.world;
    if(locked){if(!choice.ranks.includes(locked))throw Error(`Invalid improv world for ${item.id}`);choice.world=locked;}
    tracks[item.id]=choice;
    for(const album of item.albums??[])if(album.experience!=='audiovisual'&&album.href&&Array.isArray(album.trackIds))albums.set(album.href,album.trackIds.map(String));
    if(item.href&&!albums.has(item.href))albums.set(item.href,media.filter(t=>t.href===item.href).map(t=>String(t.id)));
  }
  for(const [href,ids] of albums){let history=[];for(const id of ids){const choice=tracks[id];if(!choice)continue;if(!allowed.length)continue;const world=selectImprov(id,href,choice,history,allowed);choice.albums={...choice.albums,[href]:world};history=[...history,{id,href,world}].slice(-2);}}
  const output={version:1,tracks,techniques:policy};await mkdir(join(root,'public/data'),{recursive:true});
  await writeFile(join(root,'public/data/improvs.json'),JSON.stringify(output)+'\n');return output;
}
