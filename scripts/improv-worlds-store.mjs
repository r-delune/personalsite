// Stores only non-Vũ improv world locks in their own catalogue overlay; protected inputs are never written.
import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {validWorld} from '../src/components/stage/worlds.ts';
import {buildImprovs} from './build-improvs.mjs';
const pathFor=root=>join(root,'inputs/improv-worlds.json');
export async function readImprovWorlds(root=process.cwd()){
  try{return JSON.parse(await readFile(pathFor(root),'utf8'));}catch(error){if(error.code==='ENOENT')return {version:1,tracks:{}};throw error;}
}
let queue=Promise.resolve();
export function chooseImprovWorld(input,root=process.cwd()){
  const task=queue.then(async()=>{
    if(!input||typeof input.trackId!=='string'||input.world!==null&&!validWorld(input.world)||Object.keys(input).some(k=>!['trackId','world'].includes(k)))throw Object.assign(Error('Choose an improv track and world'),{status:400});
    const media=JSON.parse(await readFile(join(root,'src/fixtures/playable-tracks.json'),'utf8'));
    if(!media.some(t=>String(t.id)===input.trackId&&t.experience!=='audiovisual'))throw Object.assign(Error('Only published non-Vũ songs can have an improv lock'),{status:400});
    const data=await readImprovWorlds(root),previous=JSON.stringify(data)+'\n';
    if(input.world===null)delete data.tracks[input.trackId];else data.tracks[input.trackId]={world:input.world};
    const path=pathFor(root),temp=path+'.'+randomUUID()+'.tmp';await mkdir(dirname(path),{recursive:true});
    try{await writeFile(temp,JSON.stringify(data,null,2)+'\n');await rename(temp,path);await buildImprovs(root);}
    catch(error){await rm(temp,{force:true});await writeFile(path,previous);throw error;}
    return data;
  });queue=task.catch(()=>{});return task;
}
